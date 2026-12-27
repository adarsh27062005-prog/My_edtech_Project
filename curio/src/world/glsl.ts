import * as THREE from "three";

// The bits of shader code everything shares: noise, the torch, fog, and what a surface may ask of the current
// frame (contact shadow, light hanging in the air, shadows of people, the surroundings to reflect).
// Materials write linear light; the film step (film.ts) turns it into the picture on the screen.

/** How the picture is made. direct: no film step, each material puts display colours on the screen (weak devices). cast: live shadows of people. live: contact shading, light in the air and reflections are worked out every frame. */
export const PIPE = { direct: false, cast: true, live: true };
export const pipe = (): Record<string, string> => ({ ...(PIPE.direct ? { DIRECT: "" } : {}), ...(PIPE.cast ? { CAST: "" } : {}), ...(PIPE.live ? { LIVE: "" } : {}) });

/** Lamps that throw live shadows at the same time. */
export const SLOTS = 2;

/** Numbers every material needs. They are sent to the graphics card in one parcel, once for each picture, instead of again for every surface. Names and order here are names and order in the shaders. */
type Kind = "float" | "vec2" | "vec3" | "vec4" | "mat4";
const TABLE: [name: string, kind: Kind, many?: number][] = [
  ["uFog", "vec3"], ["uTime", "float"], ["uTorchAt", "vec4"], ["uTorchDir", "vec3"], ["uDark", "float"], ["uTorchColor", "vec3"], ["uExposure", "float"], ["uFogAt", "vec2"], ["uTorchCone", "vec2"],
  ["uLift", "vec3"], ["uSepia", "float"], ["uGamma", "vec3"], ["uWet", "float"], ["uGain", "vec3"], ["uRain", "float"], ["uLook", "vec4"], ["uGrime", "vec3"], ["uLive", "float"], ["uRes", "vec2"], ["uRich", "vec2"],
  ["uView", "vec4"], ["uLens", "vec4"], ["uEnvAt", "vec4"], ["uEnvLo", "vec3"], ["uEnvLum", "float"], ["uEnvHi", "vec3"], ["uWind", "float"], ["uGlow", "vec3", 9], ["uPoolAt", "mat4"], ["uPrevVP", "mat4"],
  ["uShadeM", "mat4", SLOTS], ["uShadeAt", "vec4", SLOTS], ["uShadeK", "vec4", SLOTS], ["uShadeP", "vec4", SLOTS], ["uShadeFix", "float", SLOTS], ["uShadeMask", "vec3", SLOTS * 3],
];
export const SHARED = `layout(std140) uniform Shared { ${TABLE.map(([n, k, m]) => `${k} ${n}${m ? `[${m}]` : ""};`).join(" ")} };\n`;
type Pack = { toArray(a: Float32Array, at: number): unknown };
/** Lays the shared numbers out the way the graphics card expects them (std140). */
export class Parcel {
  readonly group = new THREE.UniformsGroup(); private list: { of: { value: unknown }; at: number; step: number }[] = []; private data: Float32Array<ArrayBuffer>;
  constructor(u: Record<string, { value: unknown }>) {
    let at = 0; for (const [name, kind, many] of TABLE) { const size = { float: 1, vec2: 2, vec3: 3, vec4: 4, mat4: 16 }[kind], step = many ? Math.max(4, size) : size, edge = many || size > 2 ? 4 : size; at = Math.ceil(at / edge) * edge; if (!(name in u)) throw new Error(`no shared number ${name}`); this.list.push({ of: u[name], at, step }); at += step * (many ?? 1); }
    this.data = new Float32Array(Math.ceil(at / 4) * 4); const one = new THREE.Uniform(this.data); Object.defineProperty(one, "value", { get: () => this.fill() }); this.group.setName("Shared"); this.group.setUsage(THREE.DynamicDrawUsage); this.group.add(one);
  }
  private fill() { const d = this.data; for (const { of, at, step } of this.list) { const v = of.value; if (typeof v === "number") d[at] = v; else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) { const q = v[i]; if (typeof q === "number") d[at + i * step] = q; else (q as Pack).toArray(d, at + i * step); } else (v as Pack).toArray(d, at); } return d; }
}

/** Film curve and colour grade. Used by the film step, or by each material when there is none. */
export const FILM = /* glsl */ `
vec3 aces(vec3 c){
  c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c;
  c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
  return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.);
}
vec3 encode(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 film(vec3 c){
  c *= uExposure * uLook.x * uGain;
  c = mix(c, vec3(1.02, .8, .55) * dot(c, vec3(.35, .5, .15)) * 1.05, uSepia);
  c = aces(c * 1.6667);
  c = pow(max(c + uLift * (1. - c), 0.), uGamma);
  c = max(mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uLook.y), 0.);
  c = encode(c); c = mix(c, c * c * (3. - 2. * c), uLook.z);
  return c * (1. - uDark);
}`;

export const COMMON = /* glsl */ `
precision highp sampler2DArray; precision highp sampler2DShadow;
${SHARED}
#ifdef DIRECT
${FILM}
#endif
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
/** Even noise over the screen: neighbours differ as much as they can. */
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 torch(vec3 p, vec3 n){
  if (uTorchAt.w <= 0.) return vec3(0);
  vec3 d = p - uTorchAt.xyz; float r = length(d); d /= max(r, 1e-3);
  float c = dot(d, uTorchDir), cone = smoothstep(uTorchCone.x, uTorchCone.y, c);
  float fall = 1. / (1. + r * r * .11) * (1. - smoothstep(uTorchAt.w * .6, uTorchAt.w, r));
  return uTorchColor * (cone * (.8 + .35 * smoothstep(uTorchCone.y, 1., c)) + .07) * fall * (.3 + .7 * max(0., -dot(n, d)));
}
#ifdef LIVE
uniform sampler2D uAir;
/** Light hanging in the air between the eye and this point, from a small picture: values at another depth count less. */
vec3 air(){
  if (uLive < .5) return vec3(0); float z = 1. / gl_FragCoord.w; vec2 s = vec2(textureSize(uAir, 0)), p = gl_FragCoord.xy * uView.zw * s - .5, f = fract(p); ivec2 i = ivec2(floor(p)), m = ivec2(s) - 1; vec4 a = vec4(0);
  for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec4 v = texelFetch(uAir, clamp(i + o, ivec2(0), m), 0); vec2 b = mix(1. - f, f, vec2(o)); float w = (b.x * b.y + .01) / (.04 + abs(v.a - z) / z); a += vec4(v.rgb, 1.) * w; }
  return a.rgb / a.a;
}
#endif
/** Last step of every surface: fog by distance, light in the air, and (without a film step) the way to the screen. */
vec3 finish(vec3 c, float dist, float y){
  float f = smoothstep(uFogAt.x, uFogAt.y, dist); f = f * f * .35 + f * .65; f *= 1. - .35 * smoothstep(2., 16., y);
  c = mix(c, uFog, f * .96);
  #ifdef LIVE
  c += air();
  #endif
  #ifdef DIRECT
  c = film(c) + (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 255.;
  #else
  // The picture is kept in few bits for each colour: a grain smaller than one step hides the steps.
  c *= 1. + (ign(gl_FragCoord.xy + fract(uTime * 3.) * 47.) - .5) * vec3(.0156, .0156, .0312);
  #endif
  return c;
}`;

/** Things that are added to the picture: light of flames and sparks (ray), and marks of the game itself, which keep their colour on the screen whatever the exposure (mark). */
export const ADDED = /* glsl */ `
#ifdef DIRECT
vec3 ray(vec3 c){ return pow(max(c * .3, 0.), vec3(1. / 1.8)) * (1. - uDark); }
vec3 mark(vec3 c){ return c * (1. - uDark); }
#else
vec3 ray(vec3 c){ return c; }
vec3 mark(vec3 c){ return pow(max(c, 0.), vec3(2.2)) * 1.3 / max(uExposure * uLook.x, .12); }
#endif`;

/** Contact shading, live shadows and mirror images found on the screen, for surfaces that receive them. */
export const LIVE = /* glsl */ `
#ifdef LIVE
uniform sampler2D uAO, uLast, uDepth;
/** How open the spot is to its surroundings: 1 in the clear, less in corners and under things. */
float open(){
  if (uLive < .5) return 1.; float z = 1. / gl_FragCoord.w; vec2 s = vec2(textureSize(uAO, 0)), p = gl_FragCoord.xy * uView.zw * s - .5, f = fract(p); ivec2 i = ivec2(floor(p)), m = ivec2(s) - 1; vec2 a = vec2(0);
  for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec2 v = texelFetch(uAO, clamp(i + o, ivec2(0), m), 0).rg; vec2 b = mix(1. - f, f, vec2(o)); float w = (b.x * b.y + .01) / (.02 + abs(v.g - z) / z * 4.); a += vec2(v.r, 1.) * w; }
  return a.x / a.y;
}
/** What a smooth surface at p sees in direction r, looked up in the last picture. a: how sure. */
vec4 onScreen(vec3 p, vec3 r, float rough){
  if (uLive < .5 || uRich.x < .5) return vec4(0); vec3 o = (viewMatrix * vec4(p, 1.)).xyz, d = mat3(viewMatrix) * r; float j = ign(gl_FragCoord.xy + fract(uTime * 7.) * 51.), t = .02, st = .07, was = 0.;
  for (int i = 0; i < 22; i++) {
    float q = t + st * j; vec3 s = o + d * q; if (s.z > -.12) break; vec2 uv = s.xy * uLens.xy / -s.z * .5 + .5; if (max(abs(uv.x - .5), abs(uv.y - .5)) > .5) break;
    float dz = -s.z - uLens.w / (textureLod(uDepth, uv, 0.).r * 2. - 1. + uLens.z);
    if (dz > 0. && dz < st * 1.6 + .08) {
      float lo = was, hi = q; for (int k = 0; k < 4; k++) { float m = (lo + hi) * .5; s = o + d * m; uv = s.xy * uLens.xy / -s.z * .5 + .5; if (-s.z > uLens.w / (textureLod(uDepth, uv, 0.).r * 2. - 1. + uLens.z)) hi = m; else lo = m; }
      vec4 w = uPrevVP * vec4(p + r * hi, 1.); vec2 at = w.xy / w.w * .5 + .5, e = abs(at - .5) * 2.; float sure = (1. - smoothstep(.72, .98, max(e.x, e.y))) * (1. - smoothstep(6., 12., hi)) * smoothstep(-.1, .25, -d.z + .15); return vec4(min(textureLod(uLast, at, rough * 9. * min(1., .25 + hi * .3)).rgb, 12.), sure); }
    was = q; t += st; st *= 1.2; }
  return vec4(0);
}
#endif
#ifdef CAST
uniform sampler2D uShade; uniform sampler2DShadow uShadeD;
/** Direction to lamp i from p. */
vec3 toLamp(int i, vec3 p){ vec4 a = uShadeAt[i]; return a.w > .5 ? normalize(a.xyz - p) : a.xyz; }
/** The light lamp i sends to p if nothing stands in the way, on a surface that faces it. */
float given(int i, vec3 p){ vec4 a = uShadeAt[i], q = uShadeP[i]; if (a.w < .5) return q.w; vec3 d = p - a.xyz; float r = max(.09, dot(d, d)); return q.w / r * (dot(q.xyz, q.xyz) > .1 ? max(0., dot(d, q.xyz)) * inversesqrt(r) : 1.); }
/** What part of lamp i people and moving things leave at p: 1 all of it, 0 none. n lifts the point off its own surface. */
float shade(int i, vec3 p, vec3 n){
  vec4 K = uShadeK[i]; if (K.x <= .001) return 1.;
  vec4 q = uShadeM[i] * vec4(p + n * .018, 1.); if (q.w <= 0.) return 1.; q.xyz /= q.w; if (q.z >= 1. || q.z <= 0. || max(abs(q.x - .5), abs(q.y - .5)) > .49) return 1.;
  vec2 at = vec2((q.x + float(i)) / float(${SLOTS}), q.y), px = 1. / vec2(textureSize(uShade, 0));
  // First a coarse look: is anybody in the way at all, and how far off? The further, the softer.
  vec2 c = textureLod(uShade, at, 4.).rg * .5 + textureLod(uShade, at, 2.5).rg * .5; if (c.g < .002) return 1.;
  float block = c.r / c.g, here = uShadeAt[i].w > .5 ? distance(uShadeAt[i].xyz, p) : q.z * K.w, wide = clamp((here - block) * K.y, 1., 26.);
  float a = ign(gl_FragCoord.xy) * 6.2832, s = 0.; for (int k = 0; k < 9; k++) { float r = sqrt((float(k) + .5) / 9.), t = float(k) * 2.39996 + a; s += textureGrad(uShadeD, vec3(at + vec2(cos(t), sin(t)) * r * wide * px, q.z - K.z), vec2(0), vec2(0)); }
  vec2 e = abs(q.xy - .5) * 2.; return mix(1., s / 9., K.x * (1. - smoothstep(.8, .98, max(e.x, e.y))));
}
#endif`;

/** The surroundings, for reflections: a cube picture taken from inside the place, sharp for smooth things and soft for rough ones. */
export const AROUND = /* glsl */ `
uniform samplerCube uEnv;
vec3 around(vec3 p, vec3 r, float rough){
  if (uEnvAt.w <= 0.) return uFog * .5;
  // Bend the ray to where it meets the walls of the place, so reflections stay put as the eye moves.
  vec3 k = max((uEnvHi - p) / r, (uEnvLo - p) / r); float t = min(min(k.x, k.y), k.z); vec3 d = t > 0. ? p + r * t - uEnvAt.xyz : r;
  return textureLod(uEnv, d, sqrt(rough) * 6.5).rgb * uEnvAt.w;
}
/** How much of the surroundings a surface throws back, head on (x, times its own colour) and at a slant (y). */
vec2 mirrored(float rough, float nv){ vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; return vec2(-1.04, 1.04) * a + r.zw; }
/** Highlight of a light from direction l (GGX). */
float glint(vec3 n, vec3 v, vec3 l, float rough){
  vec3 h = normalize(v + l); float a = max(rough * rough, .004), a2 = a * a, nh = max(dot(n, h), 0.), nv = max(dot(n, v), .02), nl = max(dot(n, l), 0.), d = nh * nh * (a2 - 1.) + 1.;
  return a2 / (3.14159 * d * d) * .5 / mix(2. * nl * nv, nl + nv, a) * nl;
}`;

export const QUAD = new THREE.BufferGeometry(); QUAD.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
