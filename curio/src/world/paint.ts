import * as THREE from "three";
import { AROUND, COMMON, LIVE, Parcel, pipe, PIPE, SLOTS } from "./glsl";
import type { Part } from "./place";
import { SURFACES, WALLS, type Pics, type Tiles } from "./tiles";

// The surfaces of the world. Light was traced in Blender and stored with the direction it comes from, so relief
// and shine answer to it; people's shadows, contact shading, reflections and a hand-held torch are worked out live.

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
    /** Colour grade of the place (see film.ts). */
    uLift: { value: new THREE.Vector3() }, uGamma: { value: new THREE.Vector3(1, 1, 1) }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uLook: { value: new THREE.Vector4(1, 1, .1, 0) },
    /** What was worked out for this frame: 1 in the picture itself, 0 while mirrors and surroundings are drawn. */
    uLive: { value: 0 }, /** Reflections found on the screen, hollows that really lie deeper: given up on slow machines. */ uRich: { value: new THREE.Vector2(1, 1) }, uView: { value: new THREE.Vector4(1, 1, 1, 1) }, uLens: { value: new THREE.Vector4(1, 1, -1, -.2) }, uPrevVP: { value: new THREE.Matrix4() },
    uAO: { value: null as THREE.Texture | null }, uAir: { value: null as THREE.Texture | null }, uLast: { value: null as THREE.Texture | null }, uDepth: { value: null as THREE.Texture | null },
    uShade: { value: null as THREE.Texture | null }, uShadeD: { value: null as THREE.Texture | null }, uShadeM: { value: Array.from({ length: SLOTS }, () => new THREE.Matrix4()) }, uShadeAt: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) }, uShadeK: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) },
    /** Which light a shadow belongs to: 1 the fixed light, or a mask over the nine changing ones. */ uShadeFix: { value: Array.from({ length: SLOTS }, () => 0) }, uShadeMask: { value: Array.from({ length: SLOTS * 3 }, () => new THREE.Vector3()) },
    uEnv: { value: null as THREE.Texture | null }, uEnvAt: { value: new THREE.Vector4() }, uEnvLo: { value: new THREE.Vector3(-60, -2, -60) }, uEnvHi: { value: new THREE.Vector3(60, 40, 60) }, uEnvLum: { value: .3 },
    /** Dirt that climbs up the foot of walls. */ uGrime: { value: new THREE.Color(.55, .48, .42) }, /** How hard the wind blows, 0 to 1. */ uWind: { value: .3 },
  };
  /** The numbers above, sent once for each picture. */ readonly parcel = new Parcel(this.u);
  /** The pictures above: only these are handed to every material. */ readonly pics = { uPool: this.u.uPool, uAO: this.u.uAO, uAir: this.u.uAir, uLast: this.u.uLast, uDepth: this.u.uDepth, uShade: this.u.uShade, uShadeD: this.u.uShadeD, uEnv: this.u.uEnv };
}

const WORLD_V = /* glsl */ `
invariant gl_Position;
#ifndef GROUND
attribute vec4 look, made; flat varying vec4 vLook, vMade;
#endif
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
#ifdef DIR
attribute vec4 dir; varying vec3 vDir;
#if GLOW_MAPS > 0
attribute vec4 gdir; varying vec3 vGdir;
#endif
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
  #ifdef DIR
  vDir = dir.xyz;
  #if GLOW_MAPS > 0
  vGdir = gdir.xyz;
  #endif
  #endif
  #endif
  #ifdef GROUND
  vBlend = blend;
  #else
  vLook = look; vMade = made;
  #endif
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

/** Light that was stored with its direction (see docs/upgrade-look.md). */
const LIGHT = /* glsl */ `
uniform float uLightMax; uniform vec3 uGlowMax[3];
#ifdef LIGHTMAP
uniform sampler2DArray uLights; varying vec2 vUv2;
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
#ifdef DIR
varying vec3 vDir;
#if GLOW_MAPS > 0
varying vec3 vGdir;
#endif
#endif
#endif
/** Where the fixed light and the changing light mostly come from, and how bright: for highlights. */
vec3 gDir = vec3(0), gCol = vec3(0), hDir = vec3(0), hCol = vec3(0);
/** Three numbers to a direction (xyz, as a share of the light) and the share that comes from all sides (w). */
vec4 side(vec3 q){ vec3 e = 3. * q * q; float z = (e.x + e.y + e.z) * .5773503, t = clamp((z - 1.) / .367, 0., 1.); return vec4(e.z * .8164966 - (e.x + e.y) * .4082483, (e.y - e.x) * .7071068, 1. - t, t); }
vec3 lit(vec3 N, vec3 n, vec3 amb, float near){
  #ifdef LIGHTMAP
  vec3 b = texture(uLights, vec3(vUv2, 0.)).rgb;
  #if GLOW_MAPS > 0
  vec3 g0 = texture(uLights, vec3(vUv2, 1.)).rgb;
  #endif
  #if GLOW_MAPS > 1
  vec3 g1 = texture(uLights, vec3(vUv2, 2.)).rgb;
  #endif
  #if GLOW_MAPS > 2
  vec3 g2 = texture(uLights, vec3(vUv2, 3.)).rgb;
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
  b *= b * uLightMax;
  vec3 T = abs(N.y) > .6 ? normalize(vec3(1., 0., 0.) - N * N.x) : normalize(vec3(N.z, 0., -N.x)); mat3 F = mat3(T, cross(N, T), N); vec3 m = n * F;
  #ifdef DIR
  #ifdef LIGHTMAP
  vec4 S = side(texture(uLights, vec3(vUv2, float(GLOW_MAPS + 1))).rgb);
  #else
  vec4 S = side(vDir);
  #endif
  #else
  vec4 S = vec4(0., 0., .5, .5);
  #endif
  float k = 1.;
  #ifdef CAST
  float dark[${SLOTS}]; vec3 toward[${SLOTS}]; for (int i = 0; i < ${SLOTS}; i++) { toward[i] = toLamp(i, vP); dark[i] = dot(toward[i], N) > -.05 ? 1. - shade(i, vP, N) : 0.; toward[i] = toward[i] * F; }
  #ifdef DIR
  vec3 sd = normalize(S.xyz + 1e-4); for (int i = 0; i < ${SLOTS}; i++) k *= 1. - dark[i] * uShadeFix[i] * smoothstep(.45, .88, dot(sd, toward[i]));
  #else
  for (int i = 0; i < ${SLOTS}; i++) k *= 1. - dark[i] * uShadeFix[i] * smoothstep(0., .3, toward[i].z);
  #endif
  #endif
  vec3 sum = b * (S.w * amb + max(0., dot(m, S.xyz)) * k * near); gDir = F * S.xyz; gCol = b * k;
  #if GLOW_MAPS > 0
  #ifdef DIR
  #ifdef LIGHTMAP
  vec4 G = side(texture(uLights, vec3(vUv2, float(GLOW_MAPS + 2))).rgb);
  #else
  vec4 G = side(vGdir);
  #endif
  #else
  vec4 G = vec4(0., 0., .5, .5);
  #endif
  vec3 all = vec3(0), left = vec3(0); g0 *= g0 * uGlowMax[0]; all += g0.r * uGlow[0] + g0.g * uGlow[1] + g0.b * uGlow[2];
  #if GLOW_MAPS > 1
  g1 *= g1 * uGlowMax[1]; all += g1.r * uGlow[3] + g1.g * uGlow[4] + g1.b * uGlow[5];
  #endif
  #if GLOW_MAPS > 2
  g2 *= g2 * uGlowMax[2]; all += g2.r * uGlow[6] + g2.g * uGlow[7] + g2.b * uGlow[8];
  #endif
  left = all;
  #ifdef CAST
  vec3 gd = normalize(G.xyz + 1e-4); for (int i = 0; i < ${SLOTS}; i++) if (dark[i] > .001) {
    #ifdef DIR
    float w = dark[i] * smoothstep(.3, .8, dot(gd, toward[i]));
    #else
    float w = dark[i] * smoothstep(0., .3, toward[i].z);
    #endif
    vec3 h0 = g0 * uShadeMask[i * 3]; left -= w * (h0.r * uGlow[0] + h0.g * uGlow[1] + h0.b * uGlow[2]);
    #if GLOW_MAPS > 1
    vec3 h1 = g1 * uShadeMask[i * 3 + 1]; left -= w * (h1.r * uGlow[3] + h1.g * uGlow[4] + h1.b * uGlow[5]);
    #endif
    #if GLOW_MAPS > 2
    vec3 h2 = g2 * uShadeMask[i * 3 + 2]; left -= w * (h2.r * uGlow[6] + h2.g * uGlow[7] + h2.b * uGlow[8]);
    #endif
  }
  left = max(left, 0.);
  #endif
  sum += all * G.w * amb + left * max(0., dot(m, G.xyz)) * near; hDir = F * G.xyz; hCol = left;
  #endif
  return sum;
}`;

const WORLD_F = /* glsl */ `
${COMMON}
${LIVE}
${AROUND}
uniform sampler2DArray uTiles, uRelief, uPics; varying vec2 vUv; varying vec3 vP, vN;
#ifdef GROUND
uniform vec4 uS[3]; uniform vec3 uTile; // S: layer, depth of hollows (in repeats), roughness, how it varies
#else
// What a surface is made of travels with its corners (see trait() below).
flat varying vec4 vLook, vMade;
#endif
${LIGHT}
#ifdef GROUND
varying float vBlend;
#endif
/** Which way the picture runs over the surface. */
mat3 along(vec3 N, vec3 p, vec2 uv){ vec3 a = dFdx(p), b = dFdy(p); vec2 c = dFdx(uv), d = dFdy(uv); vec3 e = cross(b, N), f = cross(N, a), T = e * c.x + f * d.x, B = e * c.y + f * d.y; float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); return mat3(T * k, B * k, N); }
/** Look into the hollows: follow the eye's ray down until it meets the ground of the relief. */
vec2 sink(vec2 uv, float layer, vec3 v, float deep, float lod, float dist){
  float k = deep * (1. - smoothstep(5., 9., dist));
  #ifdef LIVE
  if (uLive < .5 || uRich.y < .5) return uv;
  #endif
  if (k < 1e-5) return uv; float n = floor(mix(16., 7., abs(v.z))), s = 1. / n, h = 1., was = 1., now = textureLod(uRelief, vec3(uv, layer), lod).a; vec2 d = -v.xy / max(abs(v.z), .28) * k * s, p = uv;
  for (int i = 0; i < 16; i++) { if (now >= h || h <= 0.) break; h -= s; p += d; was = now; now = textureLod(uRelief, vec3(p, layer), lod).a; }
  float a = now - h, b = h + s - was; return a + b > 1e-4 ? p - d * clamp(a / (a + b), 0., 1.) : p;
}
#ifdef WET
uniform sampler2D uPool;
// Rings where drops fall: one cell at a time, each on its own clock.
vec2 rings(vec2 p){
  vec2 o = vec2(0); for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 2.6 : 3.7) + float(k) * 17., i = floor(q), f = fract(q) - .5; float r = hash(i), t = fract(uTime * (.7 + r * .5) + r * 9.); vec2 c = (vec2(hash(i + 3.), hash(i + 7.)) - .5) * .5, d = f - c; float l = length(d); o += d / max(l, .02) * sin((l - t * .5) * 60.) * smoothstep(.06, .0, abs(l - t * .5)) * (1. - t); }
  return o;
}
/** Wind over a puddle: three sets of small waves crossing each other. */
vec2 waves(vec2 p){ vec2 o = vec2(0); float t = uTime; for (int i = 0; i < 3; i++) { float a = float(i) * 2.1 + .4, f = 5.5 + float(i) * 4.7; vec2 d = vec2(cos(a), sin(a)); float n = noise(p * 1.3 + float(i) * 7. + t * .13); o += d * cos(dot(p, d) * f + t * (1.6 + float(i) * .7) + n * 6.) * (.5 + n) / (1. + float(i) * .6); } return o; }
#endif
void main(){
  vec3 eye = cameraPosition - vP; float dist = length(eye), alpha = 1., metal = 0., rough = .9, cav = .5, high = 1.; vec3 V = eye / dist, N = normalize(vN), n = N; vec4 t = vec4(1.);
  #ifndef GROUND
  float layer = floor(vMade.x * 255. + .5); rough = vLook.a;
  #endif
  #if defined(GROUND)
  // Three grounds run into each other; where they meet, the higher one wins, so mud fills the joints of a pavement first.
  #ifdef UPRIGHT
  mat3 F = along(N, vP, vUv); vec2 q0 = vUv / uTile.x, q1 = vUv / uTile.y + .13, q2 = vUv / uTile.z + .25;
  #else
  mat3 F = mat3(normalize(vec3(1., 0., 0.) - N * N.x), normalize(vec3(0., 0., -1.) + N * N.z), N); vec2 q0 = vP.xz * vec2(1., -1.) / uTile.x, q1 = vP.xz * vec2(1., -1.) / uTile.y + .13;
  #ifdef ALONG_Z
  vec2 q2 = vP.xz * vec2(1., -1.) / uTile.z + vec2(0., .25);
  #else
  vec2 q2 = vP.zx * vec2(-1., 1.) / uTile.z + vec2(0., .25);
  #endif
  #endif
  vec2 gp = vP.xz + vP.y * vec2(.7, .4), ax = dFdx(q0), ay = dFdy(q0), bx = dFdx(q1), by = dFdy(q1), cx = dFdx(q2), cy = dFdy(q2); float n0 = noise(gp * 1.7) * .6 + noise(gp * 5.3) * .4, m = vBlend + (n0 - .5) * .55;
  #ifdef DEEP
  if (m < .5) { float lod = .5 * log2(max(dot(ax, ax), dot(ay, ay)) * float(textureSize(uRelief, 0).x) * float(textureSize(uRelief, 0).x)); q0 = sink(q0, uS[0].x, V * F, uS[0].y, lod, dist); }
  #endif
  vec4 r0 = textureGrad(uRelief, vec3(q0, uS[0].x), ax, ay), r1 = textureGrad(uRelief, vec3(q1, uS[1].x), bx, by), r2 = textureGrad(uRelief, vec3(q2, uS[2].x), cx, cy);
  float a = smoothstep(.12, .42, m), b = smoothstep(.52, .86, m); a = smoothstep(.25, .75, a + (r1.a - r0.a) * .55 * (1. - abs(a * 2. - 1.)) ); b = smoothstep(.25, .75, b + (r2.a - r1.a) * .55 * (1. - abs(b * 2. - 1.)));
  t = vec4(mix(mix(textureGrad(uTiles, vec3(q0, uS[0].x), ax, ay).rgb, textureGrad(uTiles, vec3(q1, uS[1].x), bx, by).rgb, a), textureGrad(uTiles, vec3(q2, uS[2].x), cx, cy).rgb, b), 1.);
  #ifndef UPRIGHT
  #ifndef ALONG_Z
  r2.xy = vec2(r2.y, 1. - r2.x);
  #endif
  #endif
  vec4 r = mix(mix(r0, r1, a), r2, b); vec4 s = mix(mix(uS[0], uS[1], a), uS[2], b); vec2 l2 = r.xy * 2. - 1.; n = normalize(F * vec3(l2, sqrt(max(.05, 1. - dot(l2, l2))))); cav = r.z; high = r.a; rough = s.z + s.w * (.5 - cav);
  #elif defined(PLAIN)
  t.rgb = vLook.rgb * vLook.rgb; metal = vMade.y;
  { vec2 uv = vUv * vMade.w * 8., ax = dFdx(uv), ay = dFdy(uv); mat3 F = along(N, vP, vUv);
    if (vMade.w > 0.) { vec4 r = textureGrad(uRelief, vec3(uv, layer), ax, ay); vec2 l2 = r.xy * 2. - 1.; n = normalize(F * vec3(l2, sqrt(max(.05, 1. - dot(l2, l2))))); cav = r.z; rough += vMade.z * (.5 - cav); t.rgb *= textureGrad(uTiles, vec3(uv, layer), ax, ay).rgb * 2.; } }
  #elif defined(PIC)
  { t = texture(uPics, vec3(vUv, layer));
    #ifdef EMBOSS
    // A painted panel gets some relief from its own light and dark, and up close the grain of what it is painted on.
    vec2 px = 1.5 / vec2(textureSize(uPics, 0).xy), ax = dFdx(vUv), ay = dFdy(vUv); mat3 F = along(N, vP, vUv); vec3 T = normalize(vec3(N.z, 0., -N.x) + vec3(1e-4, 0., 0.)); vec2 g = vec2(dot(vP, T), vP.y) * 2., gx = dFdx(g), gy = dFdy(g); vec3 w = vec3(.3, .5, .2);
    if (vLook.r > .5) { float c0 = dot(t.rgb, w), hx = dot(textureGrad(uPics, vec3(vUv + vec2(px.x, 0.), layer), ax, ay).rgb, w) - c0, hy = dot(textureGrad(uPics, vec3(vUv + vec2(0., px.y), layer), ax, ay).rgb, w) - c0; n = normalize(N - (F[0] * hx + F[1] * hy) * EMBOSS); rough = rough + .12 - c0 * .3; }
    if (vMade.y < .99) { float l = floor(vMade.y * 255. + .5); vec4 r = textureGrad(uRelief, vec3(g, l), gx, gy); vec2 l2 = (r.xy * 2. - 1.) * .8; n = normalize(n + T * l2.x + cross(N, T) * l2.y); t.rgb *= mix(vec3(1.), textureGrad(uTiles, vec3(g, l), gx, gy).rgb * 2., .6); }
    #endif
  }
  #elif defined(TILE)
  metal = vMade.y;
  { vec2 uv = vUv, ax = dFdx(uv), ay = dFdy(uv); mat3 F = along(N, vP, uv);
    #ifdef DEEP
    float lod = .5 * log2(max(dot(ax, ax), dot(ay, ay)) * float(textureSize(uRelief, 0).x) * float(textureSize(uRelief, 0).x)); if (vMade.w > 0.) uv = sink(uv, layer, V * F, vMade.w * .1, lod, dist);
    #endif
    vec4 r = textureGrad(uRelief, vec3(uv, layer), ax, ay); vec2 l2 = r.xy * 2. - 1.; n = normalize(F * vec3(l2, sqrt(max(.05, 1. - dot(l2, l2))))); cav = r.z; high = r.a; rough += vMade.z * (.5 - cav); t = vec4(textureGrad(uTiles, vec3(uv, layer), ax, ay).rgb, 1.); }
  #endif
  #ifdef CUT
  // Far away the small copies of a picture blur fine twigs to nothing: thicken them again.
  vec2 ts = vUv * vec2(textureSize(uPics, 0).xy), tx = dFdx(ts), ty = dFdy(ts); t.a *= 1. + max(0., .5 * log2(max(dot(tx, tx), dot(ty, ty)))) * .28;
  alpha = (t.a - .5) / max(fwidth(t.a), 1e-3) + .5; if (alpha < .02) discard; alpha = clamp(alpha, 0., 1.);
  #endif
  if (!gl_FrontFacing) { N = -N; n = -n; }
  #ifdef BROAD
  // No two square metres are alike: big soft patches over the repeats.
  { vec2 g = vP.xz + vP.y * vec2(.83, .61); float w = noise(g * .27) * .6 + noise(g * .93 + 7.) * .4; t.rgb *= .82 + .36 * w; rough += (w - .5) * .12; }
  #endif
  #ifdef GRIMY
  #ifndef UPRIGHT
  if (vLook.r > .5)
  #endif
  { float w = (1. - abs(N.y)) * smoothstep(1.3, 0., vP.y + noise(vP.xz * 1.9 + vP.y) * .8 - .1); t.rgb *= mix(vec3(1.), uGrime, w * .75); rough += w * .1; }
  #endif
  #ifdef WET
  float pool = 0., soak = 0.; vec2 bend = vec2(0);
  if (uWet > 0.) {
    float up = smoothstep(.88, .98, N.y), w = noise(vP.xz * .42 + 3.) * .62 + noise(vP.xz * 1.35 + 11.) * .38; pool = smoothstep(.52, .60, w + (.5 - high) * .30) * up; soak = uWet * up; pool *= smoothstep(0., .5, uWet);
    bend = waves(vP.xz) * .010; if (uRain > 0.) bend += rings(vP.xz) * .16 * uRain; t.rgb *= mix(1., mix(.62, .34, pool), soak); rough = mix(mix(rough, rough * .55, soak), .03, pool); n = normalize(mix(n, N, max(pool, soak * .45)) + vec3(bend.x, 0., bend.y) * pool); }
  #endif
  rough = clamp(rough, .03, 1.);
  float ao = 1.;
  #ifdef LIVE
  ao = open();
  #endif
  // Light bounced between pale walls fills corners again; dark ones stay dark.
  float corner = ao * mix(1., clamp(cav * 2., 0., 1.), .55); vec3 amb = max(vec3(corner), ((corner * (2.0404 * t.rgb - .3324) + (-4.7951 * t.rgb + .6417)) * corner + (2.7552 * t.rgb + .6903)) * corner);
  vec3 E = lit(N, n, amb, mix(1., ao, .35)), beam = torch(vP, n), f0 = mix(vec3(.04), min(t.rgb * 1.9, 1.), metal), c = t.rgb * (1. - metal * .85) * (E + beam);
  #ifdef GLOSS
  { float nv = max(dot(n, V), .02), l1 = length(gDir), l2 = length(hDir); vec2 mir = mirrored(rough, nv); vec3 F = f0 * mir.x + mir.y, back = vec3(0); float wide = sqrt(rough * rough + .03);
    if (l1 > .05) c += glint(n, V, gDir / l1, wide) * 3.1416 * l1 * gCol * f0 * (1. + 4. * pow(1. - nv, 5.));
    #if GLOW_MAPS > 0
    if (l2 > .05) c += glint(n, V, hDir / l2, wide) * 3.1416 * l2 * hCol * f0 * (1. + 4. * pow(1. - nv, 5.));
    #endif
    if (uTorchAt.w > 0.) c += glint(n, V, normalize(uTorchAt.xyz - vP), wide) * 3.1416 * beam * f0;
    #ifdef MIRROR
    if (uWet > 0. && soak > .01) {
      vec4 m = uPoolAt * vec4(vP.x, 0., vP.z, 1.); vec2 at = m.xy / m.w + (n.xz - N.xz) * mix(.10, .55, pool) / (1. + dist * .12); float lod = mix(3.6, .4, pool), dy = mix(.045, .002, pool); vec3 k = textureLod(uPool, at, lod).rgb * .4 + textureLod(uPool, at + vec2(0., dy), lod).rgb * .3 + textureLod(uPool, at - vec2(0., dy), lod).rgb * .3;
      float f = 1. - max(dot(normalize(mix(N, n, .5)), V), 0.); c = c * (1. - pool * .3) + k * mix(mix(.05, .55, f * f * f) * (1. - rough * .6), .06 + .86 * f * f * f * f, pool) * soak; F *= 1. - soak; }
    #endif
    vec3 R = reflect(-V, n); float seen = clamp(1. + dot(R, N) * 1.4, 0., 1.), much = max(F.r, max(F.g, F.b));
    if (much * seen > .004) {
      back = around(vP, R, rough) * clamp(dot(E, vec3(.3, .5, .2)) / max(uEnvLum, .01) * 1.1 + .06, 0., 1.5) * mix(1., ao, .8);
      #ifdef LIVE
      #ifdef POLISH
      if (rough < .5) { vec4 s = onScreen(vP + N * .012, R, rough); back = mix(back, s.rgb, s.a * smoothstep(.5, .34, rough)); }
      #endif
      #endif
      c += back * F * seen; } }
  #endif
  #ifdef PIC
  // The warm panes of a lit window shine by themselves; the frame round them doesn't. A painted view beyond a window keeps its own light.
  if (vMade.z > .9) c = mix(c, t.rgb * vec3(1.1, .95, .8) * 3.4, smoothstep(.10, .42, t.r - t.b) * smoothstep(.22, .6, t.r)); else if (vMade.z > .4) c = t.rgb * .92;
  #endif
  #ifdef SHINE
  // A bulb that belongs to a light the game controls is grey glass until it is switched on; the others always burn.
  { int g = int(layer) - 1; vec3 l = g < 0 ? vec3(0) : uGlow[g]; float k = max(l.r, max(l.g, l.b)); c = g < 0 ? vec3(1.9, 1.05, .38) * 3.2 * vLook.a * mix(1., 1.2, noise(vec2(uTime * 7., vP.x * 3.))) : mix(vec3(.10, .11, .12) * (E + .15), l * 6. * vLook.a, clamp(k * 1.6, 0., 1.)); }
  #endif
  #ifdef SPARKLE
  // Loose snow crystals catch the light as the eye moves.
  { vec2 g = vP.xz * 46., cell = floor(g), o = fract(g) - .5; float h = hash(cell), tw = sin(h * 90. + dot(V, vec3(37., 23., 41.)) * 3.); c += (1. - a) * step(.985, h) * smoothstep(.72, 1., tw) * smoothstep(.42, .1, length(o)) * E * 7. * (1. - smoothstep(4., 15., dist)); }
  #endif
  gl_FragColor = vec4(finish(c, dist, vP.y), alpha);
}`;

/** Plain colours for things too small to need a tile of their own. */
const PLAIN: Record<string, [number, number, number]> = {
  iron: [.035, .036, .045], brass: [.42, .27, .08], glass: [.10, .16, .16], white: [.8, .78, .72], black: [.012, .012, .014], red: [.42, .05, .035], green: [.05, .16, .09],
  blue: [.05, .1, .26], cream: [.66, .56, .38], wax: [.75, .68, .5], linen: [.62, .57, .47], ember: [.5, .12, .03], ash: [.12, .11, .11], paper: [.66, .58, .42], silver: [.4, .41, .42],
  pink: [.62, .16, .28], yellow: [.7, .45, .06], purple: [.22, .06, .28], copper: [.4, .16, .07], ironwork: [.09, .15, .18], skin: [.3, .15, .08], steel: [.2, .22, .25], rope: [.36, .26, .14], teal: [.05, .24, .24], orange: [.62, .2, .03], brown: [.12, .06, .03],
  lead: [.04, .042, .05], oak: [.17, .085, .036], walnut: [.085, .042, .022], soot: [.018, .016, .016], bark: [.1, .065, .04], bottle: [.035, .075, .03], amber: [.2, .085, .015], pewter: [.23, .25, .28], enamel: [.42, .33, .16], maroon: [.16, .022, .03], navy: [.03, .045, .11], tan: [.36, .24, .12], ink: [.015, .018, .05], felt: [.13, .08, .045], greatcoat: [.085, .085, .07], charcoal: [.05, .05, .055], flesh: [.52, .27, .17], slab: [.3, .3, .29], water: [.05, .09, .13], moss: [.09, .13, .04], steam: [.24, .28, .30],
};
/** What plain things are made of: grain, roughness, metal. */
const MADE: Record<string, [grain: string, rough: number, metal: number]> = {
  iron: ["d-metal", .46, .75], brass: ["d-metal", .24, 1], copper: ["d-metal", .28, 1], silver: ["d-metal", .2, 1], pewter: ["d-metal", .36, 1], steel: ["d-metal", .3, 1], lead: ["d-metal", .55, .8], ironwork: ["d-metal", .44, .6],
  oak: ["d-wood", .4, 0], walnut: ["d-wood", .28, 0], brown: ["d-wood", .5, 0], bark: ["d-wood", .95, 0], linen: ["d-cloth", .95, 0], rope: ["d-cloth", .95, 0], felt: ["d-cloth", 1, 0], greatcoat: ["d-cloth", .95, 0], charcoal: ["d-cloth", .9, 0], navy: ["d-cloth", .85, 0], maroon: ["d-cloth", .8, 0], tan: ["d-cloth", .7, 0],
  glass: ["", .06, 0], bottle: ["", .07, 0], amber: ["", .1, 0], ink: ["", .1, 0], water: ["", .04, 0], ember: ["", 1, 0], steam: ["", 1, 0], enamel: ["d-grain", .2, 0], white: ["d-grain", .3, 0], cream: ["d-grain", .42, 0], wax: ["d-grain", .4, 0], paper: ["d-grain", .92, 0], ash: ["d-grain", 1, 0], soot: ["d-grain", 1, 0], moss: ["d-grain", 1, 0], slab: ["d-grain", .5, 0], flesh: ["d-grain", .5, 0], skin: ["d-grain", .5, 0], black: ["d-grain", .34, 0],
};
const MADE_OF = (n: string) => MADE[n] ?? (["d-grain", .4, 0] as [string, number, number]);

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

/** The light of a place, stacked: fixed light, changing lights three by three, then where each of the two comes from. */
export type Lightmaps = { layers: THREE.Texture; max: number; glowMax: number[]; dir: boolean };

/** "setts~wet" is the tile "setts" after rain; "glow@2" a bulb of the third light group, "coal@2" a coil that only glows red. */
function read(kind: string) {
  const wet = kind.endsWith("~wet"); if (wet) kind = kind.slice(0, -4);
  const coal = kind.startsWith("coal@"), at = coal || kind.startsWith("glow@") ? Number(kind.slice(5)) : -1; if (at >= 0) kind = "glow";
  const [type, name] = kind.includes(":") ? (kind.split(":") as [string, string]) : ["tile", kind], shine = name === "glow", plain = type === "tile" && name in PLAIN;
  return { kind, wet, coal, at, type, name, shine, plain, mix: name.split("|") };
}
const bare = (n: string) => (n.endsWith("~wet") ? n.slice(0, -4) : n);
const WOODEN = /^(door|shelf|tool|switch|fuse|crate|front|shop|arcade|frame|sign|clock|dresser|cab)/, WOVEN = /^(curtain|pup-curtain|carpet|rug|flag|garland|pennant|bunting|quilt|tapestry)/;
/** The surfaces a list of materials is made of. */
export function tilesOf(kinds: Iterable<string>): string[] {
  const out = new Set<string>(); for (const k of kinds) { const q = read(k); if (q.type === "pic") { if (!q.name.startsWith("view-")) out.add(WOODEN.test(q.name) ? "d-wood" : WOVEN.test(q.name) ? "d-cloth" : "d-grain"); } else if (q.type === "mix") q.mix.slice(0, 3).forEach((n) => out.add(bare(n))); else if (q.plain) { if (MADE_OF(q.name)[0]) out.add(MADE_OF(q.name)[0]); } else if (q.type === "tile" && !q.shine) out.add(q.name); } return [...out].sort();
}

/** The painted pictures among them. */
export function picsOf(kinds: Iterable<string>): string[] { const out = new Set<string>(); for (const k of kinds) { const q = read(k); if (q.type === "pic" || q.type === "cut") out.add(q.name); } return [...out].sort(); }

const HARD = /^(door|safe|vault|strongbox|deposit|fuse|switch|knife|gate|shutter|taxi|van|generator|gauge|clock|frame|shop|win|sash|tool|front|flats|arcade)/, GLASSY = /^(win|sash|shop|door-shop|clock|gauge|taxi|van|frame|lock-screen|flats|arcade)/;

/** What the shader has to know about one material: which version of the shader paints it (key, defines), and the eight numbers its corners carry.
 *  plain: look = colour (square root), roughness; made = grain, metal, how the roughness varies, repeats of the grain.
 *  tile:  look = dirty foot, -, -, roughness; made = tile, metal, how the roughness varies, depth of its hollows.
 *  pic:   look = raised, -, -, roughness; made = picture, grain, 1 lit panes or .5 a view, moves in the wind.
 *  shine: look.a = strength; made.x = light group + 1. */
type Trait = { key: string; defines: Record<string, string | number>; look: number[]; made: number[]; hole: boolean; mix?: string[] };
function trait(raw: string, lit: boolean, tiles: Tiles, pics: Pics, mirror: boolean): Trait {
  const { type, name, plain, shine, mix, wet, at, coal } = read(raw), rich = PIPE.live, d: Trait["defines"] = {}, b = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255))), look = [0, 0, 0, 255], made = [0, 0, 0, 0]; let hole = false;
  const gloss = (rough: number, metal: number, wets: boolean) => { if (PIPE.direct || !(wets || metal > 0 || rough < .8)) return; d.GLOSS = ""; if (rich && !wets && rough < .47) d.POLISH = ""; };
  if (type === "mix") {
    const names = mix.slice(0, 3).map(bare), rough = SURFACES[names[0]]?.rough ?? 1, wets = mix.some((n) => n.endsWith("~wet")); d.GROUND = ""; if (mix[3] === "z") d.ALONG_Z = ""; if (mix[3] === "w") d.UPRIGHT = ""; if (mix[0] === "snow") d.SPARKLE = ""; if (wets) { d.WET = ""; if (mirror) d.MIRROR = ""; } if (rich && SURFACES[names[0]]?.sunk) d.DEEP = ""; if (lit) d.BROAD = ""; if (lit && mix[3] === "w") d.GRIMY = ""; gloss(rough, 0, wets);
    return { key: raw, defines: d, look, made, hole, mix: names };
  }
  if (shine) { d.SHINE = ""; look[3] = coal ? 82 : 255; made[0] = at + 1; }
  else if (plain) { const c = PLAIN[name], [grain, rough, metal] = MADE_OF(name), g = SURFACES[grain]; d.PLAIN = ""; for (let i = 0; i < 3; i++) look[i] = b(Math.sqrt(c[i])); look[3] = b(rough); if (g) { made[0] = tiles.at.get(grain) ?? 0; made[2] = b(g.vary); made[3] = b(1 / g.size / 8); } made[1] = b(metal); gloss(rough, metal, false); }
  else if (type === "pic" || type === "cut") { hole = true; const view = name.startsWith("view-"), rough = GLASSY.test(name) ? .3 : .6; d.PIC = d.CUT = ""; look[3] = b(rough); made[0] = pics.at.get(name) ?? 0; made[2] = view ? 128 : /-lit$/.test(name) || name === "door-inn" ? 255 : 0; if (type === "cut") { d.SWAY = ""; made[3] = 255; } else if (!PIPE.direct) { d.EMBOSS = "2.2"; d.GLOSS = ""; look[0] = HARD.test(name) ? 255 : 0; made[1] = view ? 255 : tiles.at.get(WOODEN.test(name) ? "d-wood" : WOVEN.test(name) ? "d-cloth" : "d-grain") ?? 255; } }
  else { const f = SURFACES[name] ?? SURFACES.plaster; d.TILE = ""; if (lit) { d.BROAD = d.GRIMY = ""; look[0] = WALLS.has(name) ? 255 : 0; } look[3] = b(f.rough); made[0] = tiles.at.get(name) ?? 0; made[1] = b(f.metal); made[2] = b(f.vary); made[3] = rich && f.sunk ? b((f.deep / f.size) * 10) : 0; if (rich) d.DEEP = ""; if (wet) { d.WET = ""; if (mirror) d.MIRROR = ""; } gloss(f.rough, f.metal, wet); }
  return { key: Object.keys(d).sort().join(" "), defines: d, look, made, hole };
}

export type Joined = { traits: Trait[]; /** The same shape without paint, for depth pictures: all that is solid (group 0), then things with holes (group 1). */ plain: THREE.BufferGeometry };
/** Everything in a part that one shader can paint gets joined, so a street is drawn in a dozen strokes instead of a hundred. Done once for each place. */
export function join(part: Part, tiles: Tiles, pics: Pics, mirror: boolean): Joined {
  if (part.sets) return part.sets as Joined; const g = part.geometry, was = g.index!, n = g.getAttribute("position").count, now = n > 65535 ? new Uint32Array(was.count) : new Uint16Array(was.count), look = new Uint8Array(n * 4), made = new Uint8Array(n * 4), T = part.materials.map((k) => trait(k, part.lit, tiles, pics, mirror)), old = g.groups.map((q) => ({ ...q })), traits: Trait[] = []; let at = 0, solid = 0; g.clearGroups();
  for (const i of old.map((_, i) => i).sort((a, b) => Number(T[a].hole) - Number(T[b].hole) || (T[a].key < T[b].key ? -1 : T[a].key > T[b].key ? 1 : a - b))) {
    const t = T[i], { start, count } = old[i], last = g.groups[g.groups.length - 1]; for (let k = 0; k < count; k++) { const v = was.getX(start + k); now[at + k] = v; look.set(t.look, v * 4); made.set(t.made, v * 4); }
    if (last && traits[traits.length - 1].key === t.key) last.count += count; else { traits.push(t); g.addGroup(at, count, traits.length - 1); } at += count; if (!t.hole) solid = at;
  }
  g.setIndex(new THREE.BufferAttribute(now, 1)); g.setAttribute("look", new THREE.BufferAttribute(look, 4, true)); g.setAttribute("made", new THREE.BufferAttribute(made, 4, true));
  const plain = new THREE.BufferGeometry(); plain.setIndex(g.index); for (const k of ["position", "normal", "uv", "made"]) plain.setAttribute(k, g.getAttribute(k)); if (solid) plain.addGroup(0, solid, 0); if (at > solid) plain.addGroup(solid, at - solid, 1); plain.boundingSphere = g.boundingSphere;
  part.sets = { traits, plain } satisfies Joined; return part.sets as Joined;
}

export function worldMaterial(t: Trait, mood: Mood, light: Lightmaps, lit: boolean, sway: { value: number }, tiles: Tiles, pics: Pics): THREE.ShaderMaterial {
  const defines: Record<string, string | number> = { GLOW_MAPS: Math.ceil(light.glowMax.length / 3), ...pipe(), ...t.defines }, gm = [0, 1, 2].map((i) => new THREE.Vector3(...[0, 1, 2].map((k) => light.glowMax[i * 3 + k] ?? 0))); if (lit) defines.LIGHTMAP = ""; if (light.dir) defines.DIR = "";
  const own: Record<string, { value: unknown }> = {}; if (t.mix) { const f = t.mix.map((n) => SURFACES[n] ?? SURFACES.plaster); own.uTile = { value: new THREE.Vector3(f[0].size, f[1].size, f[2].size) }; own.uS = { value: f.map((q, i) => new THREE.Vector4(tiles.at.get(t.mix![i]) ?? 0, q.sunk ? q.deep / q.size : 0, q.rough, q.vary)) }; }
  return new THREE.ShaderMaterial({
    name: t.mix ? t.key : `world ${t.key}`, defines, vertexShader: WORLD_V, fragmentShader: WORLD_F, alphaToCoverage: t.hole, side: "SWAY" in t.defines ? THREE.DoubleSide : THREE.FrontSide, uniformsGroups: [mood.parcel.group],
    uniforms: { ...mood.pics, ...own, uSway: sway, uTiles: { value: tiles.colour.texture }, uRelief: { value: tiles.relief.texture }, uPics: { value: pics.layers.texture }, uLights: { value: light.layers }, uLightMax: { value: light.max }, uGlowMax: { value: gm } },
  });
}

// ------------------------------------------------------------------ people

export type SkinLight = { uCube: { value: THREE.Vector3[] }; uFade: { value: number }; uTintBody: { value: THREE.Color }; uGhost: { value: number }; uBlink: { value: number }; uEyes: { value: THREE.Vector4[] }; uMouth: { value: THREE.Vector4 }; uTalk: { value: number } };
export const skinLight = (): SkinLight => ({
  uCube: { value: Array.from({ length: 6 }, () => new THREE.Vector3(.5, .5, .5)) }, uFade: { value: 1 }, uTintBody: { value: new THREE.Color(1, 1, 1) }, uGhost: { value: 0 }, uBlink: { value: 0 },
  uEyes: { value: [new THREE.Vector4(-1, -1, 1, 1), new THREE.Vector4(-1, -1, 1, 1)] }, uMouth: { value: new THREE.Vector4(-1, -1, 1, 1) }, uTalk: { value: 0 },
});

const SKIN_V = /* glsl */ `
#include <skinning_pars_vertex>
varying vec2 vUv; varying vec3 vP, vN;
void main(){
  vUv = uv; vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  vN = normalize(mat3(modelMatrix) * objectNormal); vec4 p = modelMatrix * vec4(transformed, 1.); vP = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
const SKIN_F = /* glsl */ `
${COMMON}
${LIVE}
uniform sampler2D map; uniform vec3 uCube[6]; uniform vec3 uTintBody; uniform float uFade, uGhost, uBlink, uTalk; uniform vec4 uEyes[2]; uniform vec4 uMouth;
varying vec2 vUv; varying vec3 vP, vN;
float bayer(vec2 p){ vec2 q = floor(mod(p, 4.)); float a = mod(q.x + q.y * 2., 4.) * .25; return fract(a + hash(q) * .999); }
void main(){
  float dist = distance(vP, cameraPosition);
  if (uFade < 1. && bayer(gl_FragCoord.xy) >= uFade) discard;
  vec2 uv = vUv; float lid = 0.;
  for (int i = 0; i < 2; i++) { vec4 e = uEyes[i]; vec2 q = (uv - e.xy) / e.zw; float in_ = step(max(abs(q.x), abs(q.y)), 1.); if (in_ > 0. && uBlink > .01) { float y = q.y * .5 + .5; if (y < uBlink) { uv.y = e.y - e.w * 1.15; lid = smoothstep(.12, 0., uBlink - y) * (1. - q.x * q.x); } } }
  vec3 t = texture2D(map, uv).rgb * uTintBody; t = mix(t, vec3(.03, .015, .012), lid * .85);
  if (uTalk > .01) { vec2 q = (vUv - uMouth.xy) / uMouth.zw; q.y = (q.y - uTalk * .5) / max(uTalk, .05); float m = 1. - smoothstep(.75, 1., length(q)); t = mix(t, mix(vec3(.05, .012, .012), vec3(.32, .06, .06), smoothstep(-.1, .9, q.y)), m); }
  float outer = gl_FrontFacing ? 1. : .40; vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), s = n * n, v = normalize(cameraPosition - vP);
  vec3 l = s.x * (n.x > 0. ? uCube[0] : uCube[1]) + s.y * (n.y > 0. ? uCube[2] : uCube[3]) + s.z * (n.z > 0. ? uCube[4] : uCube[5]);
  vec3 all = (uCube[0] + uCube[1] + uCube[2] + uCube[4] + uCube[5]) * .2;
  // A person has to read against the scenery: a little lift in the shadows and a cool edge from behind.
  l = max(l * 1.22, all * .55) + all * .10; 
  #ifdef LIVE
  l *= mix(1., open(), .7);
  #endif
  float rim = pow(1. - max(dot(n, v), 0.), 3.2); l += torch(vP, n);
  vec3 c = (t * l + rim * (.35 + .65 * max(n.y, 0.)) * all * vec3(.55, .68, .95) * .55 * step(.5, outer)) * outer;
  if (uGhost > 0.) { float w = noise(vP.xy * 7. + uTime * .9) * .5 + noise(vP.zy * 15. - uTime * 1.3) * .5; c = mix(c, vec3(.62, .8, 1.) * (.15 + rim * 1.3 + smoothstep(.58, .8, w) * .14), uGhost); }
  gl_FragColor = vec4(finish(c, dist, vP.y), uGhost > 0. ? mix(1., clamp(.07 + rim * .85, 0., .75), uGhost) : 1.);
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

export function skinMaterial(map: THREE.Texture, mood: Mood, light: SkinLight): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ name: "person", defines: pipe(), vertexShader: SKIN_V, fragmentShader: SKIN_F, side: THREE.DoubleSide, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, ...light, map: { value: map } } });
}
export function shadowMaterial(mood: Mood, light: SkinLight, toLight: { value: THREE.Vector3 }, strength: { value: number }, drop: { value: number } = { value: 0 }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: "shadow", transparent: true, depthWrite: false, defines: pipe(), vertexShader: SHADOW_V, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, uFade: light.uFade, uGhost: light.uGhost, uToLight: toLight, uStrength: strength, uDrop: drop },
    fragmentShader: /* glsl */ `${COMMON} uniform float uStrength, uFade, uGhost; varying float vH; varying vec3 vP; void main(){ float d = distance(vP, cameraPosition); gl_FragColor = vec4(uFog * .10, uStrength * uFade * (1. - uGhost * .8) * (1. - smoothstep(uFogAt.x, uFogAt.y * .7, d))); }`,
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
}

// ------------------------------------------------------------------ sky

export function sky(mood: Mood, pic: THREE.Texture | null, top: THREE.Color): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    name: "sky", side: THREE.BackSide, depthWrite: false, defines: { ...pipe(), ...(pic ? { PIC: "" } : {}) }, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, map: { value: pic }, uTop: { value: top } },
    vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `${COMMON} uniform sampler2D map; uniform vec3 uTop; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float e = d.y; vec3 c = mix(uFog, uTop, smoothstep(-.02, .75, e));
        #ifdef PIC
        float a = atan(d.x, -d.z) / 6.2831853; vec2 uv = vec2(a * 2., clamp((e + .06) / .62, .002, .998)); uv.x = abs(fract(uv.x * .5 + .5) * 2. - 1.);
        vec3 t = texture2D(map, uv).rgb; c = mix(mix(uFog, t, smoothstep(-.03, .10, e)), uTop, smoothstep(.30, .55, e));
        #endif
        gl_FragColor = vec4(finish(c, 0., 0.), 1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); s.frustumCulled = false; s.renderOrder = 5;
  return s;
}
