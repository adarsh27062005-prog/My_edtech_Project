import * as THREE from "three";

// Everything on screen is painted by these few shaders. There are no live lamps: light was baked into
// the places, people read it from the spot they stand on, and one hand-held torch is worked out per pixel.

export const GLOWS = 9;

/** Settings shared by every surface in a place. */
export class Mood {
  readonly u = {
    uTime: { value: 0 },
    uFog: { value: new THREE.Color(.2, .28, .45) },
    uFogAt: { value: new THREE.Vector2(14, 70) },
    uExposure: { value: 1 },
    uSepia: { value: 0 },
    uDark: { value: 0 },
    uGlow: { value: Array.from({ length: GLOWS }, () => new THREE.Color(0, 0, 0)) },
    uTorchAt: { value: new THREE.Vector4(0, 1.2, 0, 0) },
    uTorchDir: { value: new THREE.Vector3(0, 0, -1) },
    uTorchColor: { value: new THREE.Color(1, .8, .5) },
    uTorchCone: { value: new THREE.Vector2(.55, .92) },
    uRes: { value: new THREE.Vector2(1280, 720) },
    /** Wet ground: how wet, the picture of the world upside down, and where to find it. */
    uWet: { value: 0 },
    uPool: { value: null as THREE.Texture | null },
    uPoolAt: { value: new THREE.Matrix4() },
    uRain: { value: 0 },
  };
}

const COMMON = /* glsl */ `
uniform vec3 uFog; uniform vec2 uFogAt; uniform float uTime, uExposure, uSepia, uDark;
uniform vec4 uTorchAt; uniform vec3 uTorchDir, uTorchColor; uniform vec2 uTorchCone;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
vec3 torch(vec3 p, vec3 n){
  if (uTorchAt.w <= 0.) return vec3(0);
  vec3 d = p - uTorchAt.xyz; float r = length(d); d /= max(r, 1e-3);
  float c = dot(d, uTorchDir), cone = smoothstep(uTorchCone.x, uTorchCone.y, c);
  float fall = 1. / (1. + r * r * .11) * (1. - smoothstep(uTorchAt.w * .6, uTorchAt.w, r));
  return uTorchColor * (cone * (.8 + .35 * smoothstep(uTorchCone.y, 1., c)) + .07) * fall * (.3 + .7 * max(0., -dot(n, d)));
}
vec3 finish(vec3 c, float dist, float y){
  float f = smoothstep(uFogAt.x, uFogAt.y, dist); f = f * f * .35 + f * .65; f *= 1. - .35 * smoothstep(2., 16., y);
  c = mix(c, uFog, f * .96);
  c *= uExposure * (1. - uDark);
  c = mix(c, vec3(1.02, .8, .55) * dot(c, vec3(.35, .5, .15)) * 1.05, uSepia);
  // Bright colours ease towards white instead of clipping.
  vec3 k = max(c - .62, 0.); c = min(c, .62) + .38 * tanh(k / .38);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  return c + (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 255.;
}`;

const WORLD_V = /* glsl */ `
#ifdef LIGHTMAP
attribute vec2 uv2; varying vec2 vUv2;
#else
attribute vec4 base; varying vec3 vBase;
#if GLOW_MAPS > 0
attribute vec4 glow0; varying vec3 vG0;
#endif
#if GLOW_MAPS > 1
attribute vec4 glow1; varying vec3 vG1;
#endif
#if GLOW_MAPS > 2
attribute vec4 glow2; varying vec3 vG2;
#endif
#endif
#ifdef GROUND
attribute float blend; varying float vBlend;
#endif
varying vec2 vUv; varying vec3 vP, vN;
uniform float uSway;
void main(){
  vUv = uv; vec4 p = modelMatrix * vec4(position, 1.);
  #ifdef SWAY
  p.x += sin(uSway * 1.1 + p.z * .7 + p.y * .5) * uv.y * uv.y * .10; p.z += sin(uSway * .8 + p.x) * uv.y * uv.y * .06;
  #endif
  vP = p.xyz; vN = normalize(mat3(modelMatrix) * normal);
  #ifdef LIGHTMAP
  vUv2 = uv2;
  #else
  vBase = base.rgb;
  #if GLOW_MAPS > 0
  vG0 = glow0.rgb;
  #endif
  #if GLOW_MAPS > 1
  vG1 = glow1.rgb;
  #endif
  #if GLOW_MAPS > 2
  vG2 = glow2.rgb;
  #endif
  #endif
  #ifdef GROUND
  vBlend = blend;
  #endif
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

const WORLD_F = /* glsl */ `
${COMMON}
uniform sampler2D map; uniform float uLightMax; uniform vec3 uGlowMax[3]; uniform vec3 uGlow[9]; uniform vec3 uColor; uniform float uSelf;
varying vec2 vUv; varying vec3 vP, vN;
#ifdef LIGHTMAP
uniform sampler2D uLight, uGlow0, uGlow1, uGlow2; varying vec2 vUv2;
#else
varying vec3 vBase;
#if GLOW_MAPS > 0
varying vec3 vG0;
#endif
#if GLOW_MAPS > 1
varying vec3 vG1;
#endif
#if GLOW_MAPS > 2
varying vec3 vG2;
#endif
#endif
#ifdef GROUND
uniform sampler2D map2, map3; uniform vec3 uTile; varying float vBlend;
#endif
#ifdef WET
uniform sampler2D uPool; uniform mat4 uPoolAt; uniform float uWet, uRain;
// Rings where drops fall: one cell at a time, each on its own clock.
vec2 rings(vec2 p){
  vec2 o = vec2(0); for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 2.6 : 3.7) + float(k) * 17., i = floor(q), f = fract(q) - .5; float r = hash(i), t = fract(uTime * (.7 + r * .5) + r * 9.); vec2 c = (vec2(hash(i + 3.), hash(i + 7.)) - .5) * .5, d = f - c; float l = length(d); o += d / max(l, .02) * sin((l - t * .5) * 60.) * smoothstep(.06, .0, abs(l - t * .5)) * (1. - t); }
  return o;
}
vec3 wetted(vec3 c, vec3 tex, float dist){
  vec3 V = normalize(vP - cameraPosition); float lum = dot(tex, vec3(.3, .5, .2)), up = smoothstep(.9, .985, vN.y);
  float n = noise(vP.xz * .42 + 3.) * .62 + noise(vP.xz * 1.35 + 11.) * .38, pool = smoothstep(.53, .66, n + (.16 - lum) * .8) * up, film = uWet * up;
  vec2 rough = vec2(noise(vP.xz * 13.), noise(vP.zx * 13. + 5.)) - .5, bend = rough * mix(vec2(.012, .034), vec2(.004, .006), pool); if (uRain > 0.) bend += rings(vP.xz) * .02 * pool * uRain;
  #ifdef MIRROR
  vec4 m = uPoolAt * vec4(vP.x, 0., vP.z, 1.); vec2 at = m.xy / m.w; float lod = mix(3.4, .7, pool), dy = mix(.045, .004, pool); vec3 r = textureLod(uPool, at + bend, lod).rgb * .4 + textureLod(uPool, at + bend + vec2(0., dy), lod).rgb * .3 + textureLod(uPool, at + bend - vec2(0., dy), lod).rgb * .3; r = r * r * (.3 + .7 * r);
  #else
  vec3 r = uFog * .9;
  #endif
  float f = 1. - max(-V.y, 0.), fres = mix(.05, .12, pool) + mix(.6, .8, pool) * f * f * f * f; 
  return c * mix(1., mix(.62, .36, pool), film) + r * fres * film * mix(.8 + lum, 1.25, pool);
}
#endif
vec3 lit(){
  #ifdef LIGHTMAP
  vec3 b = texture2D(uLight, vUv2).rgb;
  #if GLOW_MAPS > 0
  vec3 g0 = texture2D(uGlow0, vUv2).rgb;
  #endif
  #if GLOW_MAPS > 1
  vec3 g1 = texture2D(uGlow1, vUv2).rgb;
  #endif
  #if GLOW_MAPS > 2
  vec3 g2 = texture2D(uGlow2, vUv2).rgb;
  #endif
  #else
  vec3 b = vBase;
  #if GLOW_MAPS > 0
  vec3 g0 = vG0;
  #endif
  #if GLOW_MAPS > 1
  vec3 g1 = vG1;
  #endif
  #if GLOW_MAPS > 2
  vec3 g2 = vG2;
  #endif
  #endif
  vec3 l = b * b * uLightMax;
  #if GLOW_MAPS > 0
  g0 *= g0 * uGlowMax[0]; l += g0.r * uGlow[0] + g0.g * uGlow[1] + g0.b * uGlow[2];
  #endif
  #if GLOW_MAPS > 1
  g1 *= g1 * uGlowMax[1]; l += g1.r * uGlow[3] + g1.g * uGlow[4] + g1.b * uGlow[5];
  #endif
  #if GLOW_MAPS > 2
  g2 *= g2 * uGlowMax[2]; l += g2.r * uGlow[6] + g2.g * uGlow[7] + g2.b * uGlow[8];
  #endif
  return l;
}
void main(){
  float dist = distance(vP, cameraPosition), alpha = 1.;
  #ifdef PLAIN
  vec4 t = vec4(uColor, 1.);
  #elif defined(GROUND)
  #ifdef UPRIGHT
  vec2 gp = vUv; vec3 snow = texture2D(map, gp / uTile.x).rgb, trod = texture2D(map2, gp / uTile.y).rgb;
  #else
  vec2 gp = vP.xz; vec3 snow = texture2D(map, gp * vec2(1., -1.) / uTile.x).rgb, trod = texture2D(map2, gp * vec2(1., -1.) / uTile.y + .13).rgb;
  #endif
  #ifdef UPRIGHT
  vec3 road = texture2D(map3, gp / uTile.z + .25).rgb;
  #elif defined(ALONG_Z)
  vec3 road = texture2D(map3, vP.xz / uTile.z + vec2(.0, .25)).rgb;
  #else
  vec3 road = texture2D(map3, vP.zx / uTile.z + vec2(.0, .25)).rgb;
  #endif
  float n = noise(gp * 1.7) * .6 + noise(gp * 5.3) * .4, m = vBlend + (n - .5) * .55;
  float a = smoothstep(.12, .42, m), b = smoothstep(.52, .86, m);
  vec4 t = vec4(mix(mix(snow, trod, a), road, b), 1.);
  #else
  vec4 t = texture2D(map, vUv);
  #endif
  #ifdef CUT
  // Far away the small copies of a picture blur fine twigs to nothing: thicken them again.
  vec2 ts = vUv * vec2(textureSize(map, 0)), tx = dFdx(ts), ty = dFdy(ts); t.a *= 1. + max(0., .5 * log2(max(dot(tx, tx), dot(ty, ty)))) * .28;
  alpha = (t.a - .5) / max(fwidth(t.a), 1e-3) + .5; if (alpha < .02) discard; alpha = clamp(alpha, 0., 1.);
  #endif
  vec3 l = lit() + torch(vP, normalize(vN)), c = t.rgb * l;
  #ifdef PANES
  // The warm panes of a lit window shine by themselves; the frame round them doesn't.
  float hot = smoothstep(.10, .42, t.r - t.b) * smoothstep(.22, .6, t.r); c = mix(c, t.rgb * 1.7 * uSelf, hot);
  #endif
  #ifdef VIEW
  c = t.rgb * uSelf * .92;
  #endif
  #ifdef SHINE
  c = uColor * uSelf * mix(1., 1.25, noise(vec2(uTime * 7., vP.x * 3.)));
  #ifdef SHINE_OF
  // A bulb that belongs to a light the game controls: grey glass until it is switched on.
  { vec3 g = uGlow[SHINE_OF]; float k = max(g.r, max(g.g, g.b)); c = mix(vec3(.10, .11, .12) * (l + .15), g * 1.9 * uSelf, clamp(k * 1.6, 0., 1.)); }
  #endif
  #endif
  #ifdef SPARKLE
  // Loose snow crystals catch the light as the eye moves.
  vec3 v = normalize(cameraPosition - vP); vec2 g = vP.xz * 46., cell = floor(g), o = fract(g) - .5; float h = hash(cell); float tw = sin(h * 90. + dot(v, vec3(37., 23., 41.)) * 3.);
  c += (1. - a) * step(.985, h) * smoothstep(.72, 1., tw) * smoothstep(.42, .1, length(o)) * l * 2.2 * (1. - smoothstep(4., 15., dist));
  #endif
  #ifdef WET
  if (uWet > 0.) c = wetted(c, t.rgb, dist);
  #endif
  gl_FragColor = vec4(finish(c, dist, vP.y), alpha);
}`;

/** Metres covered by one repeat of the painted grounds. */
const TILE: Record<string, number> = { snow: 6, trodden: 4.5, road: 4.2, setts: 1.7, paving: 2.3, mud: 4.5, flag: 1.9, plaster: 3, floor: 1.9, brick: 1.12, stock: 1.12, sootbrick: 1.12, charred: 2.4, concrete: 2.4, stucco: 3.2, leaves: 1.3, asphalt: 3.2, fairground: 2.3 };

/** Plain colours for things too small to need a painted tile. */
const PLAIN: Record<string, [number, number, number]> = {
  iron: [.035, .036, .045], brass: [.42, .27, .08], glass: [.10, .16, .16], white: [.8, .78, .72], black: [.012, .012, .014], red: [.42, .05, .035], green: [.05, .16, .09],
  blue: [.05, .1, .26], cream: [.66, .56, .38], wax: [.75, .68, .5], linen: [.62, .57, .47], ember: [.5, .12, .03], ash: [.12, .11, .11], paper: [.66, .58, .42], silver: [.4, .41, .42],
  pink: [.62, .16, .28], yellow: [.7, .45, .06], purple: [.22, .06, .28], copper: [.4, .16, .07], ironwork: [.09, .15, .18], skin: [.3, .15, .08], steel: [.2, .22, .25], rope: [.36, .26, .14], teal: [.05, .24, .24], orange: [.62, .2, .03], brown: [.12, .06, .03],
  lead: [.04, .042, .05], oak: [.17, .085, .036], walnut: [.085, .042, .022], soot: [.018, .016, .016], bark: [.1, .065, .04], bottle: [.035, .075, .03], amber: [.2, .085, .015], pewter: [.23, .25, .28], enamel: [.42, .33, .16], maroon: [.16, .022, .03], navy: [.03, .045, .11], tan: [.36, .24, .12], ink: [.015, .018, .05], felt: [.13, .08, .045], greatcoat: [.085, .085, .07], charcoal: [.05, .05, .055], flesh: [.52, .27, .17], slab: [.3, .3, .29], water: [.05, .09, .13], moss: [.09, .13, .04], steam: [.24, .28, .30],
};

const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();
export function texture(name: string, repeat = true, colour = true): THREE.Texture {
  const key = `${name}|${repeat}|${colour}`; let t = cache.get(key);
  if (!t) {
    t = loader.load(`/game/3d/${name}.webp`); t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
}
/** Resolves once every texture asked for so far has arrived (or failed). */
export function texturesReady(): Promise<void> {
  return Promise.all([...cache.values()].map((t) => new Promise<void>((ok) => {
    const im = t.image as HTMLImageElement | undefined; if (im?.complete) return ok();
    let n = 0; const id = setInterval(() => { if ((t.image as HTMLImageElement | undefined)?.width || ++n > 400) { clearInterval(id); ok(); } }, 30);
  }))).then(() => undefined);
}

export type Lightmaps = { base: THREE.Texture; glow: THREE.Texture[]; max: number; glowMax: number[] };

export function worldMaterial(kind: string, mood: Mood, light: Lightmaps, lit: boolean, sway: { value: number }, mirror = true): THREE.ShaderMaterial {
  // "setts~wet" is the painted tile "setts" after rain.
  const wet = kind.endsWith("~wet"); if (wet) kind = kind.slice(0, -4);
  // "glow@2" is a bulb of the third light group, "coal@2" a coil that only glows red.
  const coal = kind.startsWith("coal@"), at = coal || kind.startsWith("glow@") ? Number(kind.slice(5)) : -1; if (at >= 0) kind = "glow";
  const [type, name] = kind.includes(":") ? (kind.split(":") as [string, string]) : ["tile", kind];
  const plain = type === "tile" && name in PLAIN, shine = name === "glow", ground = type === "mix", mix = name.split("|");
  const defines: Record<string, string | number> = { GLOW_MAPS: Math.ceil(light.glowMax.length / 3) };
  if (lit) defines.LIGHTMAP = "";
  if (plain || shine) defines.PLAIN = "";
  if (shine) defines.SHINE = "";
  if (at >= 0) defines.SHINE_OF = at;
  if (wet) defines.WET = "";
  if (wet && mirror) defines.MIRROR = "";
  if (ground) defines.GROUND = "";
  if (ground && mix[3] === "z") defines.ALONG_Z = "";
  if (ground && mix[3] === "w") defines.UPRIGHT = "";
  if (ground && mix[0] === "snow") defines.SPARKLE = "";
  if (type === "pic" || type === "cut") defines.CUT = "";
  if (type === "cut") defines.SWAY = "";
  if (name.startsWith("view-")) defines.VIEW = "";
  if (/-lit$/.test(name) || name === "door-inn") defines.PANES = "";
  const gm = [0, 1, 2].map((i) => new THREE.Vector3(...[0, 1, 2].map((k) => light.glowMax[i * 3 + k] ?? 0)));
  return new THREE.ShaderMaterial({
    name: kind, defines, vertexShader: WORLD_V, fragmentShader: WORLD_F, alphaToCoverage: type === "pic" || type === "cut", side: type === "cut" ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: {
      ...mood.u, uSway: sway, uSelf: { value: coal ? .32 : 1 }, uColor: { value: new THREE.Color(...(PLAIN[name] ?? [1.9, 1.05, .38])) },
      map: { value: plain || shine ? null : texture(`tex/${ground ? mix[0] : name}`, type === "tile" || ground) },
      ...(ground ? { map2: { value: texture(`tex/${mix[1]}`) }, map3: { value: texture(`tex/${mix[2]}`) }, uTile: { value: new THREE.Vector3(...[0, 1, 2].map((i) => TILE[mix[i]] ?? 3)) } } : {}),
      uLight: { value: light.base }, uGlow0: { value: light.glow[0] ?? null }, uGlow1: { value: light.glow[1] ?? null }, uGlow2: { value: light.glow[2] ?? null }, uLightMax: { value: light.max }, uGlowMax: { value: gm },
    },
  });
}

// ------------------------------------------------------------------ ink

/** The painter's contour lines: every sharp edge of the place as a thin ribbon that always faces the eye. */
export function inkLines(points: Float32Array, mood: Mood, width = .017): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const b = new THREE.InstancedInterleavedBuffer(points, 6); g.setAttribute("a", new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute("b", new THREE.InterleavedBufferAttribute(b, 3, 3)); g.instanceCount = points.length / 6;
  const m = new THREE.ShaderMaterial({
    name: "ink", transparent: true, depthWrite: false, uniforms: { ...mood.u, uWidth: { value: width } },
    vertexShader: /* glsl */ `
      attribute vec3 a, b; uniform vec2 uRes; uniform float uWidth; varying float vA; varying float vD; varying float vY;
      void main(){
        vec4 p = viewMatrix * modelMatrix * vec4(a, 1.), q = viewMatrix * modelMatrix * vec4(b, 1.); float near = -.12;
        if (p.z > near && q.z > near) { gl_Position = vec4(2., 2., 2., 1.); return; }
        if (p.z > near) p = mix(p, q, (near - p.z) / (q.z - p.z)); else if (q.z > near) q = mix(q, p, (near - q.z) / (p.z - q.z));
        // Lift the line a finger's breadth towards the eye: enough to clear its own walls, too little to show through others.
        p.xyz *= 1. - (.014 + .0014 * -p.z) / max(-p.z, .15); q.xyz *= 1. - (.014 + .0014 * -q.z) / max(-q.z, .15);
        vec4 P = projectionMatrix * p, Q = projectionMatrix * q; vec2 s = P.xy / P.w * uRes * .5, t = Q.xy / Q.w * uRes * .5, d = t - s; float len = length(d); d = len > 1e-4 ? d / len : vec2(1., 0.);
        vec4 c = position.x < .5 ? P : Q; float r = fract(sin(dot(a.xz + b.yx, vec2(12.9898, 78.233))) * 43758.5453);
        float px = uWidth * projectionMatrix[1][1] * uRes.y * .5 / c.w * (.62 + .7 * r), w = clamp(px, .55, 5.); vA = clamp(px / .55, 0., 1.);
        c.xy += (vec2(-d.y, d.x) * position.y + d * (position.x < .5 ? -1. : 1.) * .6) * w * .5 / (uRes * .5) * c.w;
        vD = c.w; vY = mix(a.y, b.y, position.x); gl_Position = c;
      }`,
    fragmentShader: /* glsl */ `${COMMON} varying float vA, vD, vY; void main(){ gl_FragColor = vec4(finish(vec3(.0055, .005, .0075), vD, vY), vA * .9 * (1. - smoothstep(uFogAt.y * .55, uFogAt.y * .95, vD))); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2;
  return mesh;
}

// ------------------------------------------------------------------ people

export type SkinLight = { uCube: { value: THREE.Vector3[] }; uFade: { value: number }; uTintBody: { value: THREE.Color }; uGhost: { value: number }; uBlink: { value: number }; uEyes: { value: THREE.Vector4[] }; uMouth: { value: THREE.Vector4 }; uTalk: { value: number } };
export const skinLight = (): SkinLight => ({
  uCube: { value: Array.from({ length: 6 }, () => new THREE.Vector3(.5, .5, .5)) }, uFade: { value: 1 }, uTintBody: { value: new THREE.Color(1, 1, 1) }, uGhost: { value: 0 }, uBlink: { value: 0 },
  uEyes: { value: [new THREE.Vector4(-1, -1, 1, 1), new THREE.Vector4(-1, -1, 1, 1)] }, uMouth: { value: new THREE.Vector4(-1, -1, 1, 1) }, uTalk: { value: 0 },
});

const SKIN_V = /* glsl */ `
#include <skinning_pars_vertex>
uniform float uHull, uHalf; uniform vec2 uRes; varying vec2 vUv; varying vec3 vP, vN;
void main(){
  vUv = uv; vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  vN = normalize(mat3(modelMatrix) * objectNormal); vec4 p = modelMatrix * vec4(transformed, 1.); vP = p.xyz;
  vec4 v = viewMatrix * p;
  #ifdef HULL
  // Swell the body along its normals; from inside only the rim shows, as an ink line of steady width.
  float w = clamp(uHull, 1.1 * -v.z / (projectionMatrix[1][1] * uRes.y * .5), 2.6 * -v.z / (projectionMatrix[1][1] * uRes.y * .5));
  v.xyz += normalize(mat3(viewMatrix) * vN) * w;
  #endif
  gl_Position = projectionMatrix * v;
}`;
const SKIN_F = /* glsl */ `
${COMMON}
uniform sampler2D map; uniform vec3 uCube[6]; uniform vec3 uTintBody; uniform float uFade, uGhost, uBlink, uTalk; uniform vec4 uEyes[2]; uniform vec4 uMouth;
varying vec2 vUv; varying vec3 vP, vN;
float bayer(vec2 p){ vec2 q = floor(mod(p, 4.)); float a = mod(q.x + q.y * 2., 4.) * .25; return fract(a + hash(q) * .999); }
void main(){
  float dist = distance(vP, cameraPosition);
  if (uFade < 1. && bayer(gl_FragCoord.xy) >= uFade) discard;
  #ifdef HULL
  gl_FragColor = vec4(finish(vec3(.016, .014, .02), dist, vP.y), 1.);
  #else
  vec2 uv = vUv; float lid = 0.;
  for (int i = 0; i < 2; i++) { vec4 e = uEyes[i]; vec2 q = (uv - e.xy) / e.zw; float in_ = step(max(abs(q.x), abs(q.y)), 1.); if (in_ > 0. && uBlink > .01) { float y = q.y * .5 + .5; if (y < uBlink) { uv.y = e.y - e.w * 1.15; lid = smoothstep(.12, 0., uBlink - y) * (1. - q.x * q.x); } } }
  vec3 t = texture2D(map, uv).rgb * uTintBody; t = mix(t, vec3(.03, .015, .012), lid * .85);
  if (uTalk > .01) { vec2 q = (vUv - uMouth.xy) / uMouth.zw; q.y = (q.y - uTalk * .5) / max(uTalk, .05); float m = 1. - smoothstep(.75, 1., length(q)); t = mix(t, mix(vec3(.05, .012, .012), vec3(.32, .06, .06), smoothstep(-.1, .9, q.y)), m); }
  float outer = gl_FrontFacing ? 1. : .40; vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), s = n * n, v = normalize(cameraPosition - vP);
  vec3 l = s.x * (n.x > 0. ? uCube[0] : uCube[1]) + s.y * (n.y > 0. ? uCube[2] : uCube[3]) + s.z * (n.z > 0. ? uCube[4] : uCube[5]);
  vec3 all = (uCube[0] + uCube[1] + uCube[2] + uCube[4] + uCube[5]) * .2;
  // A person has to read against the scenery: a little lift in the shadows and a cool edge from behind.
  l = max(l * 1.22, all * .55) + all * .10; float rim = pow(1. - max(dot(n, v), 0.), 3.2); l += torch(vP, n);
  vec3 c = (t * l + rim * (.35 + .65 * max(n.y, 0.)) * all * vec3(.55, .68, .95) * .55 * step(.5, outer)) * outer;
  if (uGhost > 0.) { float w = noise(vP.xy * 7. + uTime * .9) * .5 + noise(vP.zy * 15. - uTime * 1.3) * .5; c = mix(c, vec3(.62, .8, 1.) * (.15 + rim * 1.3 + smoothstep(.58, .8, w) * .14), uGhost); }
  gl_FragColor = vec4(finish(c, dist, vP.y), uGhost > 0. ? mix(1., clamp(.07 + rim * .85, 0., .75), uGhost) : 1.);
  #endif
}`;
const SHADOW_V = /* glsl */ `
#include <skinning_pars_vertex>
uniform vec3 uToLight; uniform float uDrop; varying float vH; varying vec3 vP;
void main(){
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  float g = modelMatrix[3].y - uDrop; vec4 p = modelMatrix * vec4(transformed, 1.); vH = p.y - g; p.xz -= uToLight.xz * (max(vH, 0.) / max(uToLight.y, .35)); p.y = g + .012; vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p;
}`;

export function skinMaterial(map: THREE.Texture, mood: Mood, light: SkinLight, hull: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: hull ? "outline" : "person", defines: hull ? { HULL: "" } : {}, vertexShader: SKIN_V, fragmentShader: SKIN_F, side: hull ? THREE.BackSide : THREE.DoubleSide,
    uniforms: { ...mood.u, ...light, map: { value: map }, uHull: { value: .0042 }, uHalf: { value: 1 } },
  });
}
export function shadowMaterial(mood: Mood, light: SkinLight, toLight: { value: THREE.Vector3 }, strength: { value: number }, drop: { value: number } = { value: 0 }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: "shadow", transparent: true, depthWrite: false, vertexShader: SHADOW_V, uniforms: { ...mood.u, uFade: light.uFade, uGhost: light.uGhost, uToLight: toLight, uStrength: strength, uDrop: drop },
    fragmentShader: /* glsl */ `${COMMON} uniform float uStrength, uFade, uGhost; varying float vH; varying vec3 vP; void main(){ float d = distance(vP, cameraPosition); gl_FragColor = vec4(uFog * .10, uStrength * uFade * (1. - uGhost * .8) * (1. - smoothstep(uFogAt.x, uFogAt.y * .7, d))); }`,
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
}

// ------------------------------------------------------------------ sky

export function sky(mood: Mood, pic: THREE.Texture | null, top: THREE.Color): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    name: "sky", side: THREE.BackSide, depthWrite: false, depthTest: false, defines: pic ? { PIC: "" } : {}, uniforms: { ...mood.u, map: { value: pic }, uTop: { value: top } },
    vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `${COMMON} uniform sampler2D map; uniform vec3 uTop; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float e = d.y; vec3 c = mix(uFog, uTop, smoothstep(-.02, .75, e));
        #ifdef PIC
        float a = atan(d.x, -d.z) / 6.2831853; vec2 uv = vec2(a * 2., clamp((e + .06) / .62, .002, .998)); uv.x = abs(fract(uv.x * .5 + .5) * 2. - 1.);
        vec3 t = texture2D(map, uv).rgb; c = mix(mix(uFog, t, smoothstep(-.03, .10, e)), uTop, smoothstep(.30, .55, e));
        #endif
        gl_FragColor = vec4(finish(c, 0., 0.), 1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10;
  return s;
}
export { COMMON };
