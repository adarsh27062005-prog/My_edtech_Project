import * as THREE from "three";
import { FILM, HALOS, QUAD } from "./glsl";
import type { Mood } from "./paint";
import type { V3 } from "./place";

// The camera of the game. The world is drawn in linear light with room for very bright things; this turns that
// into a picture: contact shading, light hanging in the air, glow round lamps, the wide streak of a cinema lens,
// soft focus while somebody talks, and the colour grade of the place.

/** How the picture of a place is finished. */
export type Grade = {
  exposure: number; lift: V3; gamma: V3; gain: V3; sat: number; contrast: number;
  /** Glow, wide streaks and darker corners. */ bloom: number; streak: number; vignette: number;
  /** Contact shading; how much light the air catches from lamps, and from the moon or sun. */ ao: number; air: number; shaft: number;
};
export const PLAIN_GRADE: Grade = { exposure: 1, lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], sat: 1, contrast: .1, bloom: .06, streak: .12, vignette: .3, ao: 1, air: 1, shaft: 1 };

/** Lamps whose light hangs in the air at the same time. */
const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

type U = Record<string, { value: unknown }>;
class Pass {
  private scene = new THREE.Scene(); readonly mat: THREE.ShaderMaterial;
  constructor(name: string, frag: string, readonly u: U, defines: Record<string, string | number> = {}) {
    this.mat = new THREE.ShaderMaterial({ name, vertexShader: VERT, fragmentShader: `precision highp sampler2DShadow; varying vec2 vUv;\n${frag}`, uniforms: u, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const m = new THREE.Mesh(QUAD, this.mat); m.frustumCulled = false; this.scene.add(m); this.scene.matrixWorldAutoUpdate = false;
  }
  run(r: THREE.WebGLRenderer, to: THREE.WebGLRenderTarget | null) { r.setRenderTarget(to); r.render(this.scene, CAM); }
  /** Get the shader ready without drawing. */ ready(r: THREE.WebGLRenderer) { return r.compileAsync(this.scene, CAM).catch(() => undefined); }
  dispose() { this.mat.dispose(); }
}
const target = (o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, ...o });

/** Colour with room for bright light in half the space: for pictures that need no fourth number. */
const light = (o: THREE.RenderTargetOptions = {}) => target({ type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, ...o });

/** Distance from the eye out of a depth picture, and the point it belongs to. uP: the four numbers of the lens that matter. */
const LENS = /* glsl */ `uniform vec4 uP; float lin(float d){ return uP.w / (d * 2. - 1. + uP.z); } vec3 spot(vec2 uv, float z){ return vec3((uv * 2. - 1.) / uP.xy * z, -z); }`;

/** Horizon-based contact shading (GTAO): how much of the sky over each point is open, seen in two slices. */
const AO = /* glsl */ `
uniform sampler2D tDepth, tNormal; uniform vec4 uAo; ${LENS} // radius in metres, strength, frame, -
float at(ivec2 p, ivec2 m){ return lin(texelFetch(tDepth, clamp(p, ivec2(0), m), 0).r); }
void main(){
  ivec2 size = textureSize(tDepth, 0), m = size - 1, px = ivec2(gl_FragCoord.xy); vec2 s = vec2(size); float d = texelFetch(tDepth, px, 0).r; if (d >= .99999) { gl_FragColor = vec4(1., 500., 0., 1.); return; }
  float z = lin(d); vec2 uv = gl_FragCoord.xy / s; vec3 P = spot(uv, z), V = normalize(-P), N = normalize(texelFetch(tNormal, px, 0).xyz * 2. - 1.); P += N * z * .002;
  float R = uAo.x * (1. + z * .04), rad = min(R * uP.y * .5 * s.y / z, s.y * .16); if (rad < 1.5) { gl_FragColor = vec4(1., z, 0., 1.); return; }
  float n1 = fract(float((px.x + px.y * 2) & 3) * .25 + .125), n2 = fract(52.9829189 * fract(dot(vec2(px), vec2(.06711056, .00583715)))), vis = 0.;
  for (int k = 0; k < 2; k++) {
    float a = (float(k) + n2) * 1.5707963; vec2 dir = vec2(cos(a), sin(a)); vec3 D = vec3(dir, 0.), O = D - dot(D, V) * V, A = normalize(cross(D, V)), pn = N - A * dot(N, A); float ln = max(length(pn), 1e-4), cn = clamp(dot(pn, V) / ln, 0., 1.), n = sign(dot(O, pn)) * acos(cn);
    float h1 = cos(n - 1.5707963), h2 = cos(n + 1.5707963), l1 = h1, l2 = h2;
    for (int j = 0; j < 5; j++) {
      float t = (float(j) + n1) / 5.; vec2 o = dir * (t * t * rad + 1.); ivec2 io = ivec2(round(o)); vec2 fo = vec2(io) / s;
      vec3 S = spot(uv - fo, at(px - io, m)) - P, T = spot(uv + fo, at(px + io, m)) - P; float ds = dot(S, S), dt = dot(T, T);
      h1 = max(h1, mix(l1, dot(S, V) * inversesqrt(ds), clamp(1.6 * (1. - ds / (R * R)), 0., 1.))); h2 = max(h2, mix(l2, dot(T, V) * inversesqrt(dt), clamp(1.6 * (1. - dt / (R * R)), 0., 1.)));
    }
    float a1 = n + max(-acos(clamp(h1, -1., 1.)) - n, -1.5707963), a2 = n + min(acos(clamp(h2, -1., 1.)) - n, 1.5707963), sn = sin(n);
    vis += ln * .25 * ((cn + 2. * a1 * sn - cos(2. * a1 - n)) + (cn + 2. * a2 * sn - cos(2. * a2 - n)));
  }
  gl_FragColor = vec4(mix(1., clamp(vis * .5, 0., 1.), uAo.y), z, 0., 1.);
}`;
const AO_BLUR = /* glsl */ `
uniform sampler2D tAo; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tAo, 0) - 1; vec2 c = texelFetch(tAo, p, 0).rg; float a = 0., w = 0.;
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 v = texelFetch(tAo, clamp(p + ivec2(x, y), ivec2(0), m), 0).rg; float q = 1. / (.03 + abs(v.g - c.g) / c.g * 6.); a += v.r * q; w += q; } gl_FragColor = vec4(a / w, c.g, 0., 1.); }`;

/** Light caught by mist and dust: halos of lamps by formula, beams of the moon or sun by marching through a shadow picture. */
const AIR = /* glsl */ `
uniform sampler2D tDepth; uniform mat4 uCam, uSunM; uniform vec4 uLampP[${HALOS}], uLampD[${HALOS}]; uniform vec3 uLampC[${HALOS}]; uniform int uLamps; uniform float uAirK, uTime, uDrift; uniform vec3 uSunDir, uSunC; uniform sampler2DShadow uSunD; uniform vec4 uTorchAt; uniform vec3 uTorchDir, uTorchColor; uniform vec2 uTorchCone; ${LENS}
float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main(){
  ivec2 s = textureSize(tDepth, 0); vec2 uv = vUv; float d = texelFetch(tDepth, clamp(ivec2(uv * vec2(s)), ivec2(0), s - 1), 0).r, z = min(lin(d), 140.);
  vec3 v = spot(uv, 1.), dir = mat3(uCam) * v; float far = length(dir), T = min(z * far, 60.); dir /= far; vec3 o = uCam[3].xyz, sum = vec3(0);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < ${HALOS}; i++) { if (i >= uLamps) break; vec4 L = uLampP[i], A = uLampD[i]; vec3 q = L.xyz - o; float b = dot(q, dir), h = sqrt(max(dot(q, q) - b * b, .0)) + L.w, g;
    if (A.w <= -1.) g = (atan((T - b) / h) + atan(b / h)) / h;
    else { g = 0.; float lo = max(0., b - 5.), hi = min(T, b + 5.), dt = (hi - lo) / 10.; if (dt > 0.) for (int k = 0; k < 10; k++) { vec3 p = o + dir * (lo + (float(k) + j) * dt) - L.xyz; float r2 = dot(p, p); g += smoothstep(A.w, mix(A.w, 1., .45), dot(p, A.xyz) * inversesqrt(r2)) / (r2 + L.w) * dt; } }
    sum += uLampC[i] * g * smoothstep(7., 2., h) / (1. + .55 * h * h) * min(1., .12 + dot(q, q) * .22); }
  if (uSunC.r + uSunC.g + uSunC.b > 0.) { float mu = dot(dir, uSunDir), g = .62, ph = (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5) * .25, a = 0., far2 = min(T, 34.), dt = far2 / 18.; for (int k = 0; k < 18; k++) { vec3 p = o + dir * (float(k) + j) * dt; vec4 q = uSunM * vec4(p, 1.); a += (max(max(q.x, q.y), max(1. - q.x, 1. - q.y)) > 1. ? 1. : textureGrad(uSunD, q.xyz - vec3(0., 0., .0012), vec2(0), vec2(0))) * (.55 + .9 * n3(p * .55 + vec3(uTime * .12, 0., uTime * .05))) * exp(-max(p.y, 0.) * .10) * dt; } sum += uSunC * ph * a; }
  if (uTorchAt.w > 0.) { float a = 0., far2 = min(T, 12.), dt = far2 / 12.; for (int k = 0; k < 12; k++) { vec3 p = o + dir * (float(k) + j) * dt - uTorchAt.xyz; float r2 = dot(p, p); a += smoothstep(uTorchCone.x, uTorchCone.y, dot(p, uTorchDir) * inversesqrt(r2)) / (r2 + .5) * dt; } sum += uTorchColor * a * .35; }
  sum *= uAirK * mix(1., .55 + .9 * n3(o * .3 + dir * min(T, 7.) * .55 + vec3(uTime * .1, uTime * -.03, 0.)), uDrift);
  gl_FragColor = vec4(min(sum, 24.), z);
}`;
const AIR_BLUR = /* glsl */ `
uniform sampler2D tAir; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tAir, 0) - 1; vec4 c = texelFetch(tAir, p, 0); vec4 a = vec4(0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec4 v = texelFetch(tAir, clamp(p + ivec2(x, y), ivec2(0), m), 0); float q = (1. - float(x * x + y * y) * .1) / (.05 + abs(v.a - c.a) / c.a); a += vec4(v.rgb, 1.) * q; } gl_FragColor = vec4(a.rgb / a.a, c.a); }`;

/** To half size; single glaring dots count less, or they would flicker in the glow. */
const HALVE = /* glsl */ `
uniform sampler2D tIn; vec4 w(vec2 o, vec2 p){ vec3 c = min(textureLod(tIn, vUv + o * p, 0.).rgb, 60.); return vec4(c, 1.) / (1. + max(c.r, max(c.g, c.b)) * uSoft); }
void main(){ vec2 p = 1. / vec2(textureSize(tIn, 0)); vec4 a = w(vec2(0), p) * .125 + (w(vec2(-2, -2), p) + w(vec2(2, -2), p) + w(vec2(-2, 2), p) + w(vec2(2, 2), p)) * .03125 + (w(vec2(0, -2), p) + w(vec2(0, 2), p) + w(vec2(-2, 0), p) + w(vec2(2, 0), p)) * .0625 + (w(vec2(-1, -1), p) + w(vec2(1, -1), p) + w(vec2(-1, 1), p) + w(vec2(1, 1), p)) * .125; gl_FragColor = vec4(a.rgb / a.a, 1.); }`;
const GROW = /* glsl */ `
uniform sampler2D tIn, tAdd; uniform float uKeep; vec3 t(vec2 o, vec2 p){ return textureLod(tIn, vUv + o * p, 0.).rgb; }
void main(){ vec2 p = 1. / vec2(textureSize(tIn, 0)); vec3 a = t(vec2(0), p) * .25 + (t(vec2(-1, 0), p) + t(vec2(1, 0), p) + t(vec2(0, -1), p) + t(vec2(0, 1), p)) * .125 + (t(vec2(-1, -1), p) + t(vec2(1, -1), p) + t(vec2(-1, 1), p) + t(vec2(1, 1), p)) * .0625; gl_FragColor = vec4(mix(textureLod(tAdd, vUv, 0.).rgb, a, uKeep), 1.); }`;
/** The streak: only the brightest spots, squeezed sideways again and again and drawn out on the way back. */
const STREAK = /* glsl */ `
uniform sampler2D tIn, tAdd; uniform float uStep; void main(){ float p = 1. / float(textureSize(tIn, 0).x);
  if (uStep < .5) { vec2 q = 1. / vec2(textureSize(tIn, 0)); vec3 c = vec3(0); for (int k = 0; k < 4; k++) c += textureLod(tIn, vUv + (vec2(k & 1, k >> 1) - .5) * 2. * q, 0.).rgb * .25; float m = max(c.r, max(c.g, c.b));
    // A lamp close to the lens draws a line through its middle, not a bar as tall as itself.
    vec3 hi = textureLod(tIn, vUv + vec2(0., .024), 0.).rgb, lo = textureLod(tIn, vUv - vec2(0., .024), 0.).rgb; float one = abs(smoothstep(1.6, 5., max(hi.r, max(hi.g, hi.b))) - smoothstep(1.6, 5., max(lo.r, max(lo.g, lo.b))));
    gl_FragColor = vec4(c * smoothstep(1.6, 5., m) * min(1., 7. / m) * (1. - .92 * one), 1.); }
  else if (uStep < 1.5) gl_FragColor = vec4((textureLod(tIn, vUv + vec2(-2.5 * p, 0.), 0.).rgb + textureLod(tIn, vUv + vec2(-1.5 * p, 0.), 0.).rgb * 2. + textureLod(tIn, vUv + vec2(-.5 * p, 0.), 0.).rgb * 3. + textureLod(tIn, vUv + vec2(.5 * p, 0.), 0.).rgb * 3. + textureLod(tIn, vUv + vec2(1.5 * p, 0.), 0.).rgb * 2. + textureLod(tIn, vUv + vec2(2.5 * p, 0.), 0.).rgb) / 12., 1.);
  else { float r = 1.5 / float(textureSize(tIn, 0).y); vec3 c = vec3(0); for (int k = -1; k < 2; k++) { vec2 v = vUv + vec2(0., float(k) * r); c += (textureLod(tIn, v + vec2(-1.5 * p, 0.), 0.).rgb + textureLod(tIn, v, 0.).rgb * 2. + textureLod(tIn, v + vec2(1.5 * p, 0.), 0.).rgb) * (k == 0 ? .125 : .0625); } gl_FragColor = vec4(textureLod(tAdd, vUv, 0.).rgb * .38 + c, 1.); } }`;

/** Soft focus: how far out of focus each point is, then a gathering of its neighbours over an upright oval, as a cinema lens does. */
const FOCUS = /* glsl */ `
uniform sampler2D tIn, tDepth; uniform vec4 uFocus; ${LENS} // distance, strength, how deep the sharp part is
void main(){ vec2 uv = vUv; float z = lin(textureLod(tDepth, uv, 0.).r), off = z - uFocus.x, c = clamp(sign(off) * max(0., abs(off) - uFocus.z) / z * uFocus.y, -1., 1.); c = sign(c) * max(0., abs(c) - .06) / .94; gl_FragColor = vec4(textureLod(tIn, uv, 0.).rgb, c); }`;
const GATHER = /* glsl */ `
uniform sampler2D tIn; uniform vec4 uFocus; void main(){ vec2 px = 1. / vec2(textureSize(tIn, 0)); vec4 c = textureLod(tIn, vUv, 0.); float R = uFocus.z, me = abs(c.a) * R; vec3 sum = c.rgb; float w = 1., most = me;
  for (int i = 1; i < 34; i++) { float r = sqrt(float(i) / 34.) * R, a = float(i) * 2.39996323; vec4 s = textureLod(tIn, vUv + vec2(cos(a) * .66, sin(a)) * r * px, 0.); float k = abs(s.a) * R; if (s.a > c.a) k = min(k, me * 1.6); float q = smoothstep(r - 1.5, r + 1.5, k) * (1. + min(max(s.r, max(s.g, s.b)), 6.) * .6); sum += s.rgb * q; w += q; if (s.a < 0.) most = max(most, k * smoothstep(r - 1.5, r + 1.5, k)); }
  gl_FragColor = vec4(sum / w, smoothstep(.4, 2.2, most)); }`;

const LAST = /* glsl */ `
uniform float uExposure, uSepia, uDark; uniform vec3 uLift, uGamma, uGain; uniform vec4 uLook; // look: exposure, saturation, contrast, spare
${FILM}
uniform sampler2D tHdr, tBloom, tStreak, tSoft; uniform vec4 uMix, uLens; uniform float uTime, uAspect; // mix: glow, streak, soft focus, sharpen; lens: corners, grain, fringe, -
vec3 tap(vec2 uv){ return textureLod(tHdr, uv, 0.).rgb; }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// The samples of a pixel were averaged as light, before the picture is developed: where a lamp touches a pixel at all, the whole pixel comes out
// white, and the lamp gets an edge of steps. The neighbours tell what share of the pixel it covers; that share is mixed again as the eye sees it.
vec3 edge(vec2 uv, vec2 px, out vec3 n){
  vec3 c = tap(uv), a = tap(uv + vec2(px.x, 0.)), b = tap(uv - vec2(px.x, 0.)), e = tap(uv + vec2(0., px.y)), f = tap(uv - vec2(0., px.y)); n = (a + b + e + f) * .25; const vec3 W = vec3(.3, .55, .15); float E = uExposure * uLook.x, m = dot(c, W) * E;
  vec4 q = vec4(dot(a, W), dot(b, W), dot(e, W), dot(f, W)) * E; float hi = max(m, max(max(q.x, q.y), max(q.z, q.w))), lo = min(m, min(min(q.x, q.y), min(q.z, q.w)));
  if (hi > .9 && hi > lo * 1.2 && m > 1e-4) { float t = mix(lo / (lo + .3), hi / (hi + .3), (m - lo) / (hi - lo)); c *= mix(1., .3 * t / (1. - t) / m, smoothstep(.9, 2.2, hi)); }
  return c; }
void main(){
  vec2 uv = vUv, d = uv - .5, px = 1. / vec2(textureSize(tHdr, 0)); float r2 = dot(d, d) * 2.; vec3 n, no, c = edge(uv, px, n);
  if (uMix.w > 0.) c = max(c + (c - n) * uMix.w / (1. + 2. * max(n.r, max(n.g, n.b))), c * .4);
  if (uLens.z > 0. && r2 > .12) { vec2 o = d * uLens.z * (r2 - .12); c.r = mix(c.r, edge(uv + o, px, no).r, .85); c.b = mix(c.b, edge(uv - o, px, no).b, .85); }
  if (uMix.z > 0.) { vec4 s = textureLod(tSoft, uv, 0.); c = mix(c, s.rgb, s.a * uMix.z); }
  c = mix(c, textureLod(tBloom, uv, 0.).rgb, uMix.x); vec3 k = textureLod(tStreak, uv, 0.).rgb; c += mix(k, vec3(.55, .75, 1.15) * dot(k, vec3(.3, .5, .2)), .35) * uMix.y;
  c *= 1. - uLens.x * smoothstep(.10, .95, r2);
  c = film(c); float l = dot(c, vec3(.3, .55, .15)); vec2 g = gl_FragCoord.xy + fract(uTime * 7.13) * vec2(61.7, 113.1); float gr = hash(g) + hash(g + 17.3) - 1.;
  gl_FragColor = vec4(c + gr * (uLens.y * (1. - .7 * l) * smoothstep(0., .06, l) + 1. / 255.), 1.);
}`;

export class Film {
  /** The picture in linear light, with four samples to every pixel. It keeps the last frame until the next is finished, so floors can reflect it. */
  readonly hdr: THREE.WebGLRenderTarget; /** Half size: which way surfaces face, and how far they are. */ readonly pre: THREE.WebGLRenderTarget; /** The last frame at half size, with softer and softer copies. */ readonly half: THREE.WebGLRenderTarget;
  grade: Grade = { ...PLAIN_GRADE }; /** What the camera is sharp on, and how strongly the rest blurs (0: not at all). */ readonly focus = { at: 3, k: 0 };
  readonly sun = { m: { value: new THREE.Matrix4() }, d: { value: null as THREE.Texture | null }, dir: { value: new THREE.Vector3(0, 1, 0) }, c: { value: new THREE.Vector3() } };
  private ao = target({ format: THREE.RGFormat }); private aoRaw = target({ format: THREE.RGFormat }); private airRaw = target(); private airT = target(); private down: THREE.WebGLRenderTarget[]; private up: THREE.WebGLRenderTarget[]; private sd: THREE.WebGLRenderTarget[]; private su: THREE.WebGLRenderTarget[]; private soft = [target(), target()];
  private lens = { value: new THREE.Vector4() }; private p: Record<"ao" | "aoBlur" | "air" | "airBlur" | "halve" | "down" | "grow" | "streak" | "focus" | "gather" | "last", Pass>; private w = 2; private h = 2; private clear1: THREE.Texture;
  /** Parts that can be left out when the machine is slow. */ readonly on = { ao: true, air: true, bloom: true, streak: true, soft: true };
  constructor(private r: THREE.WebGLRenderer, private mood: Mood, readonly rich: boolean, samples = 4) {
    this.hdr = light({ samples, depthBuffer: true, resolveDepthBuffer: false }); this.pre = target({ type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }); this.pre.depthTexture = new THREE.DepthTexture(2, 2, THREE.UnsignedIntType); this.half = light({ generateMipmaps: rich, minFilter: rich ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
    this.down = Array.from({ length: rich ? 6 : 4 }, () => light()); this.up = this.down.slice(1).map(() => light()); this.sd = Array.from({ length: 6 }, () => light()); this.su = this.sd.slice(1).map(() => light());
    const u = mood.u, L = this.lens, D = { value: this.pre.depthTexture }, inn = () => ({ tIn: { value: null as THREE.Texture | null } });
    this.p = {
      ao: new Pass("ao", AO, { tDepth: D, tNormal: { value: this.pre.texture }, uP: L, uAo: { value: new THREE.Vector4(.55, 1, 0, 0) } }), aoBlur: new Pass("ao-blur", AO_BLUR, { tAo: { value: this.aoRaw.texture } }),
      air: new Pass("air", AIR, { tDepth: D, uP: L, uCam: { value: new THREE.Matrix4() }, uLampP: mood.near.uLampP, uLampD: mood.near.uLampD, uLampC: mood.near.uLampC, uLamps: mood.near.uLamps, uAirK: { value: .02 }, uDrift: { value: 1 }, uTime: u.uTime, uSunM: this.sun.m, uSunD: this.sun.d, uSunDir: this.sun.dir, uSunC: this.sun.c, uTorchAt: u.uTorchAt, uTorchDir: u.uTorchDir, uTorchColor: u.uTorchColor, uTorchCone: u.uTorchCone }), airBlur: new Pass("air-blur", AIR_BLUR, { tAir: { value: this.airRaw.texture } }),
      halve: new Pass("halve", HALVE.replace("uSoft", ".35"), inn()), down: new Pass("smaller", HALVE.replace("uSoft", "0."), inn()), grow: new Pass("bigger", GROW, { ...inn(), tAdd: { value: null }, uKeep: { value: .6 } }), streak: new Pass("streak", STREAK, { ...inn(), tAdd: { value: null }, uStep: { value: 0 } }),
      focus: new Pass("focus", FOCUS, { ...inn(), tDepth: D, uP: L, uFocus: { value: new THREE.Vector4() } }), gather: new Pass("gather", GATHER, { ...inn(), uFocus: { value: new THREE.Vector4() } }),
      last: new Pass("last", LAST, { tHdr: { value: this.hdr.texture }, tBloom: { value: null }, tStreak: { value: null }, tSoft: { value: null }, uMix: { value: new THREE.Vector4() }, uLens: { value: new THREE.Vector4() }, uAspect: { value: 1 }, uTime: u.uTime, uExposure: u.uExposure, uSepia: u.uSepia, uDark: u.uDark, uLift: u.uLift, uGamma: u.uGamma, uGain: u.uGain, uLook: u.uLook }),
    };
    this.clear1 = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.clear1.needsUpdate = true;
    u.uAO.value = this.ao.texture; u.uAir.value = this.airT.texture; u.uLast.value = this.half.texture; u.uDepth.value = this.pre.depthTexture;
  }
  /** Resolves when every step can be drawn without a pause. */
  ready() { return Promise.all(Object.values(this.p).map((q) => q.ready(this.r))).then(() => undefined); }
  size(w: number, h: number) {
    this.w = w; this.h = h; const at = (t: THREE.WebGLRenderTarget, a: number, b = a) => t.setSize(Math.max(1, Math.ceil(w / a)), Math.max(1, Math.ceil(h / b)));
    this.hdr.setSize(w, h); at(this.half, 2); if (this.rich) { at(this.pre, 2); at(this.ao, 2); at(this.aoRaw, 2); at(this.airRaw, 4); at(this.airT, 4); this.soft.forEach((t) => at(t, 2)); }
    this.down.forEach((t, i) => at(t, 4 << i)); this.up.forEach((t, i) => at(t, 4 << i)); if (this.rich) { this.sd.forEach((t, i) => at(t, 4 << i, 4)); this.su.forEach((t, i) => at(t, 4 << i, 4)); }
    // Surfaces may be drawn (into the pictures for reflections) before the first of these has been filled.
    for (const t of [this.pre, this.half, this.ao, this.airT]) this.r.initRenderTarget(t);
  }
  /** Contact shading and light in the air, from the depth picture just drawn into `pre`. */
  early(cam: THREE.PerspectiveCamera) {
    const e = cam.projectionMatrix.elements, r = this.r; this.lens.value.set(e[0], e[5], e[10], e[14]); const p = this.p, q = p.ao.u.uAo.value as THREE.Vector4; q.y = this.on.ao ? this.grade.ao : 0;
    if (this.on.ao) { p.ao.run(r, this.aoRaw); p.aoBlur.run(r, this.ao); } else p.ao.run(r, this.ao);
    (p.air.u.uCam.value as THREE.Matrix4).copy(cam.matrixWorld); p.air.u.uAirK.value = this.on.air ? .02 * this.grade.air : 0; p.air.run(r, this.airRaw); p.airBlur.run(r, this.airT);
  }
  /** Everything after the picture itself has been drawn into `hdr`. */
  finish(cam: THREE.PerspectiveCamera) {
    const r = this.r, p = this.p, G = this.grade, run = (q: Pass, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, add?: THREE.WebGLRenderTarget) => { q.u.tIn.value = from.texture; if (q.u.tAdd) q.u.tAdd.value = add?.texture ?? this.clear1; q.run(r, to); };
    const bloom = this.on.bloom && G.bloom > 0, streak = this.rich && this.on.streak && G.streak > 0, soft = this.rich && this.on.soft && this.focus.k > .01; if (this.rich || bloom) run(p.halve, this.hdr, this.half);
    if (bloom) { this.down.forEach((t, i) => run(p.down, i ? this.down[i - 1] : this.half, t)); for (let i = this.up.length - 1; i >= 0; i--) { p.grow.u.uKeep.value = .62; run(p.grow, i === this.up.length - 1 ? this.down[i + 1] : this.up[i + 1], this.up[i], this.down[i]); } }
    if (streak) { p.streak.u.uStep.value = 0; run(p.streak, this.half, this.sd[0]); p.streak.u.uStep.value = 1; for (let i = 1; i < this.sd.length; i++) run(p.streak, this.sd[i - 1], this.sd[i]); p.streak.u.uStep.value = 2; for (let i = this.su.length - 1; i >= 0; i--) run(p.streak, i === this.su.length - 1 ? this.sd[i + 1] : this.su[i + 1], this.su[i], this.sd[i]); }
    if (soft) { const e = cam.projectionMatrix.elements; this.lens.value.set(e[0], e[5], e[10], e[14]); (p.focus.u.uFocus.value as THREE.Vector4).set(this.focus.at, 2.1 * this.focus.k * Math.min(1, 3 / this.focus.at)/* what a lens blurs behind a face stays sharp in a wide view */, .16 + .07 * this.focus.at, 0); run(p.focus, this.half, this.soft[0]); (p.gather.u.uFocus.value as THREE.Vector4).set(0, 0, this.h * .5 * .017, 0); run(p.gather, this.soft[0], this.soft[1]); }
    const u = p.last.u, none = this.clear1; u.tBloom.value = bloom ? this.up[0].texture : none; u.tStreak.value = streak ? this.su[0].texture : none; u.tSoft.value = soft ? this.soft[1].texture : none; const size = r.getDrawingBufferSize(new THREE.Vector2()), small = this.w / size.x;
    (u.uMix.value as THREE.Vector4).set(bloom ? G.bloom : 0, streak ? G.streak : 0, soft ? 1 : 0, this.rich ? (small > .95 ? .16 : .42) : 0); (u.uLens.value as THREE.Vector4).set(G.vignette, .02, this.rich ? .0024 : 0, 0); p.last.run(r, null);
  }
  dispose() { for (const t of [this.hdr, this.pre, this.half, this.ao, this.aoRaw, this.airRaw, this.airT, ...this.down, ...this.up, ...this.sd, ...this.su, ...this.soft]) { t.depthTexture?.dispose(); t.dispose(); } for (const q of Object.values(this.p)) q.dispose(); this.clear1.dispose(); }
}
