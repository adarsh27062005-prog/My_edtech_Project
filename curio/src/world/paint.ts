import * as THREE from "three";
import { FLUTTER, HALOS, AROUND, COMMON, LIVE, Parcel, pipe, PIPE, SLOTS } from "./glsl";
import type { Part } from "./place";
import { Field, type Run } from "./squares";
import { LOOSE, SURFACES, WALLS, type Pics, type Tiles } from "./tiles";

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
    uShade: { value: null as THREE.Texture | null }, uShadeD: { value: null as THREE.Texture | null }, uShadeP: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) }, uShadeM: { value: Array.from({ length: SLOTS }, () => new THREE.Matrix4()) }, uShadeAt: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) }, uShadeK: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) },
    /** Which light a shadow belongs to: 1 the fixed light, or a mask over the nine changing ones. */ uShadeFix: { value: Array.from({ length: SLOTS }, () => 0) }, uShadeMask: { value: Array.from({ length: SLOTS * 3 }, () => new THREE.Vector3()) },
    uEnv: { value: null as THREE.Texture | null }, uEnvAt: { value: new THREE.Vector4() }, uEnvLo: { value: new THREE.Vector3(-60, -2, -60) }, uEnvHi: { value: new THREE.Vector3(60, 40, 60) }, uEnvLum: { value: .3 },
    /** Soft light from nowhere in particular, for corners that would be black (a film crew's fill light). */ uFill: { value: new THREE.Vector3() }, /** 1 while there is daylight outside a room that knows day and night. */ uDay: { value: 0 }, /** Dirt that climbs up the foot of walls. */ uGrime: { value: new THREE.Color(.55, .48, .42) }, /** How hard the wind blows, 0 to 1. */ uWind: { value: .3 },
  };
  /** What floats in the air is lit by the lamps nearby: where they are, which way they shine, how brightly (picture.ts fills this in), and the light from all sides where the player stands. */
  readonly near = { uLampP: { value: Array.from({ length: HALOS }, () => new THREE.Vector4()) }, uLampD: { value: Array.from({ length: HALOS }, () => new THREE.Vector4(0, -1, 0, -2)) }, uLampC: { value: Array.from({ length: HALOS }, () => new THREE.Vector3()) }, uLamps: { value: 0 }, uHere: { value: new THREE.Vector3(.1, .1, .1) }, uMoonD: { value: new THREE.Vector3(0, 1, 0) }, uMoonC: { value: new THREE.Vector3() } };
  /** The shadow the place itself throws in moonlight: the picture, how to look things up in it, and whether there is one. */ readonly still = { d: { value: null as THREE.Texture | null }, m: { value: new THREE.Matrix4() }, on: { value: 0 } };
  /** The numbers above, sent once for each picture. */ readonly parcel = new Parcel(this.u);
  /** The place without the people nobody can see, for their bodies to bend. */ readonly bare = { value: null as THREE.Texture | null };
  /** Where puddles lie on ground that is dry elsewhere: x, z, size. */ readonly puddles = { value: Array.from({ length: 8 }, () => new THREE.Vector3()) };
  /** The pictures above: only these are handed to every material. */ readonly pics = { uPool: this.u.uPool, uAO: this.u.uAO, uAir: this.u.uAir, uLast: this.u.uLast, uDepth: this.u.uDepth, uShade: this.u.uShade, uShadeD: this.u.uShadeD, uEnv: this.u.uEnv };
}

const WORLD_V = /* glsl */ `
invariant gl_Position;
#ifndef GROUND
attribute vec4 look, made; flat varying vec4 vLook, vMade;
#endif
#ifdef LIGHTMAP
attribute vec2 uv2; centroid varying vec2 vUv2;
#else
attribute vec4 base; centroid varying vec3 vBase;
#if GLOW_MAPS > 0
attribute vec4 glow0; centroid varying vec3 vG0;
#endif
#if GLOW_MAPS > 1
attribute vec4 glow1; centroid varying vec3 vG1;
#endif
#if GLOW_MAPS > 2
attribute vec4 glow2; centroid varying vec3 vG2;
#endif
#ifdef DIR
attribute vec4 dir; centroid varying vec3 vDir;
#if GLOW_MAPS > 0
attribute vec4 gdir; centroid varying vec3 vGdir;
#endif
#endif
#endif
#ifdef GROUND
attribute float blend; varying float vBlend;
#endif
#ifdef WIND
attribute float blend;
${FLUTTER}
#endif
varying vec2 vUv; varying vec3 vP; centroid varying vec3 vN;
uniform float uSway;
void main(){
  vUv = uv; vec4 p = modelMatrix * vec4(position, 1.);
  #ifdef SWAY
  float free = SWAY == 2 ? 1. - uv.y : SWAY == 1 ? uv.y : 0.; free *= free; p.x += sin(uSway * 1.1 + p.z * .7 + p.y * .5) * free * .10; p.z += sin(uSway * .8 + p.x) * free * .06;
  #endif
  vN = normalize(mat3(modelMatrix) * normal);
  #ifdef WIND
  flutter(p.xyz, vN, blend, uSway);
  #endif
  vP = p.xyz;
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
uniform sampler2DArray uLights; centroid varying vec2 vUv2;
#else
centroid varying vec3 vBase;
#if GLOW_MAPS > 0
centroid varying vec3 vG0;
#endif
#if GLOW_MAPS > 1
centroid varying vec3 vG1;
#endif
#if GLOW_MAPS > 2
centroid varying vec3 vG2;
#endif
#ifdef DIR
centroid varying vec3 vDir;
#if GLOW_MAPS > 0
centroid varying vec3 vGdir;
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
  vec3 sd = normalize(S.xyz + 1e-4); for (int i = 0; i < ${SLOTS}; i++) if (dark[i] * uShadeFix[i] > .001) k *= 1. - dark[i] * smoothstep(.45, .88, dot(sd, toward[i])) * min(1., given(i, vP) * max(toward[i].z, 0.) * 1.1 / max(dot(b, vec3(.3, .5, .2)) * S.z, 1e-4));
  #else
  for (int i = 0; i < ${SLOTS}; i++) k *= 1. - dark[i] * uShadeFix[i] * smoothstep(0., .3, toward[i].z) * min(1., given(i, vP) * max(toward[i].z, 0.) * 1.1 / max(dot(b, vec3(.3, .5, .2)) * .5, 1e-4));
  #endif
  #endif
  vec3 sum = b * (S.w * amb + max(0., dot(m, S.xyz)) * k * near) + uFill * amb * (.8 + .2 * n.y); gDir = F * S.xyz; gCol = b * k;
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
    vec3 h0 = g0 * uShadeMask[i * 3]; float own = h0.r + h0.g + h0.b;
    #if GLOW_MAPS > 1
    vec3 h1 = g1 * uShadeMask[i * 3 + 1]; own += h1.r + h1.g + h1.b;
    #endif
    #if GLOW_MAPS > 2
    vec3 h2 = g2 * uShadeMask[i * 3 + 2]; own += h2.r + h2.g + h2.b;
    #endif
    w *= min(1., given(i, vP) * max(toward[i].z, 0.) * 1.1 / max(own * max(G.z, .1), 1e-4)); left -= w * (h0.r * uGlow[0] + h0.g * uGlow[1] + h0.b * uGlow[2]);
    #if GLOW_MAPS > 1
    left -= w * (h1.r * uGlow[3] + h1.g * uGlow[4] + h1.b * uGlow[5]);
    #endif
    #if GLOW_MAPS > 2
    left -= w * (h2.r * uGlow[6] + h2.g * uGlow[7] + h2.b * uGlow[8]);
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
uniform sampler2DArray uTiles, uRelief, uPics; varying vec2 vUv; varying vec3 vP; centroid varying vec3 vN;
#ifdef GROUND
#ifdef PUDDLES
uniform vec3 uPuddles[8]; // x, z, size
#endif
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
  vec3 eye = cameraPosition - vP; float dist = length(eye), alpha = 1., metal = 0., rough = .9, cav = .5, high = 1., gleam = 1.; vec3 V = eye / dist, N = normalize(vN), n = N; vec4 t = vec4(1.);
  #ifdef ROOM
  vec3 glow = vec3(0);
  #endif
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
  #ifdef UPRIGHT
  vec2 gp = vUv * vec2(1.25, .5); // soot climbs
  #else
  vec2 gp = vP.xz + vP.y * vec2(.7, .4);
  #endif
  vec2 ax = dFdx(q0), ay = dFdy(q0), bx = dFdx(q1), by = dFdy(q1), cx = dFdx(q2), cy = dFdy(q2); float n0 = noise(gp * 1.7) * .6 + noise(gp * 5.3) * .4, m = vBlend + (n0 - .5) * .55;
  #ifdef DEEP
  if (m < .5) { float lod = .5 * log2(max(dot(ax, ax), dot(ay, ay)) * float(textureSize(uRelief, 0).x) * float(textureSize(uRelief, 0).x)); q0 = sink(q0, uS[0].x, V * F, uS[0].y, lod, dist); }
  #endif
  // Where one of the three hides the others completely, only that one is looked up.
  bool in0 = m < .42, in1 = m > .12 && m < .86, in2 = m > .52; vec4 r0 = vec4(.5), r1 = r0, r2 = r0; vec3 t0 = vec3(0), t1 = t0, t2 = t0;
  if (in0) { r0 = textureGrad(uRelief, vec3(q0, uS[0].x), ax, ay); t0 = textureGrad(uTiles, vec3(q0, uS[0].x), ax, ay).rgb; }
  if (in1) { r1 = textureGrad(uRelief, vec3(q1, uS[1].x), bx, by); t1 = textureGrad(uTiles, vec3(q1, uS[1].x), bx, by).rgb; }
  if (in2) { r2 = textureGrad(uRelief, vec3(q2, uS[2].x), cx, cy); t2 = textureGrad(uTiles, vec3(q2, uS[2].x), cx, cy).rgb; }
  float a = smoothstep(.12, .42, m), b = smoothstep(.52, .86, m); a = smoothstep(.25, .75, a + (r1.a - r0.a) * .55 * (1. - abs(a * 2. - 1.)) ); b = smoothstep(.25, .75, b + (r2.a - r1.a) * .55 * (1. - abs(b * 2. - 1.)));
  t = vec4(mix(mix(t0, t1, a), t2, b), 1.);
  #ifndef UPRIGHT
  #ifndef ALONG_Z
  r2.xy = vec2(r2.y, 1. - r2.x);
  #endif
  #endif
  vec4 r = mix(mix(r0, r1, a), r2, b); vec4 s = mix(mix(uS[0], uS[1], a), uS[2], b); vec2 l2 = r.xy * 2. - 1.; n = normalize(F * vec3(l2, sqrt(max(.05, 1. - dot(l2, l2))))); cav = r.z; high = r.a; rough = s.z + s.w * (.5 - cav);
  #elif defined(PLAIN)
  t.rgb = vLook.rgb * vLook.rgb; metal = vMade.y;
  { vec2 uv = vUv * vMade.w * 24., ax = dFdx(uv), ay = dFdy(uv); mat3 F = along(N, vP, vUv);
    if (vMade.w > 0.) { vec4 r = textureGrad(uRelief, vec3(uv, layer), ax, ay); vec2 l2 = r.xy * 2. - 1.; n = normalize(F * vec3(l2, sqrt(max(.05, 1. - dot(l2, l2))))); cav = r.z; rough += vMade.z * (.5 - cav); t.rgb *= textureGrad(uTiles, vec3(uv, layer), ax, ay).rgb * 2.; } }
  #elif defined(ROOM)
  // Behind the glass lies a room that nobody built: the eye's ray is followed into a box with walls, a lamp, a shelf and
  // curtains, so it shifts as you walk past. look: lit, frost, kind (0 home, .25 Bombay, .5 seen from inside: the night outdoors, .75 a shop, 1 burnt out); made.y: panes across and up.
  { vec2 id = floor(vUv), f = vUv - id, ux = dFdx(vUv), uy = dFdy(vUv); vec3 px = dFdx(vP), py = dFdy(vP); float det = ux.x * uy.y - ux.y * uy.x; det = abs(det) < 1e-12 ? 1e-12 : det;
    vec3 U = (px * uy.y - py * ux.y) / det, W = (py * ux.x - px * uy.x) / det; vec2 size = clamp(vec2(length(U), length(W)), .15, 8.); U = normalize(U); W = normalize(W);
    // Which way the pane lies comes from its own face: worked out from neighbouring pixels it trembles, and what is far behind the glass gets teeth.
    vec3 W0 = normalize(vec3(0., 1., 0.) - N * N.y + vec3(0., 1e-5, 0.)), U0 = cross(W0, N); if (abs(dot(W, W0)) > .98) { W = W0 * sign(dot(W, W0)); U = U0 * sign(dot(U, U0)); }
    float h0 = hash(id.xx + 1.7), h1 = hash(id.xx + 9.2), h2 = hash(id.xx + 4.4), h3 = hash(id.xx + 6.1), code = floor(vMade.y * 255. + .5), kind = vLook.b, on = vLook.r; vec2 grid = vec2(floor(code / 16.), mod(code, 16.));
    vec3 r = vec3(dot(-V, U), dot(-V, W), min(dot(-V, N), -.03)), p = vec3(f * size, 0.); r = mix(r, vec3(1e-4), lessThan(abs(r), vec3(1e-4))); vec3 lamp = kind > .2 && kind < .3 ? mix(vec3(.78, .95, 1.), vec3(1., .62, .30), step(.45, h1)) : vec3(1., .60, .28);
    gleam = 0.; // a smooth pane shows the lamp itself, small and sharp, in what it mirrors; only drops and frost catch a broad gleam
    if (kind > .4 && kind < .6) {
      // From inside: our own houses across the way, photographed by art-source/3d/views.py, with mist and the ground in front of them.
      // made: the night's picture, panes, whose street it is (0 London, .5 the village, 1 Bombay), the day's picture. B: metres across and up, how far away, where the picture begins.
      float whose = vMade.z; bool town = whose < .25, snowy = !town && whose < .75; vec4 B = town ? vec4(14., 12.8, 9., .4) : snowy ? vec4(16., 12.8, 15., .4) : vec4(20., 16., 17., 1.3);
      vec3 R = normalize(vec3(N.z, 0., -N.x) + vec3(1e-5, 0., 0.)), d = -V; float go = max(-dot(d, N), .03), tg = vP.y / max(-d.y, 1e-3), s = tg * go; vec3 a = vP + d * (B.z / go), g = vP + d * min(tg, 60.);
      vec2 q = vec2(dot(a, R), a.y), gx = dFdx(q) / B.xy, gy = dFdy(q) / B.xy; float under = smoothstep(.5, -.5, q.y / max(fwidth(q.y), 1e-4)), edge = fwidth(s) + .01, bead = 0.; gx = vec2(-gx.y, gx.x); gy = vec2(-gy.y, gy.x);
      if (!town && !snowy) {
        // It rains in Bombay: beads on the panes, each with the street upside down in it. Now and then one runs, sticks for a moment, runs on, and wipes a trail through the others.
        vec2 P = vec2(dot(vP, R), vP.y); float fine = length(fwidth(P)), wiped = 0.;
        { vec2 c = P / vec2(.075, .70); float col = floor(c.x), h = hash(vec2(col, 7.3)), tt = uTime * (.035 + .05 * h) + h * 9.; c.y += tt + .045 * sin(tt * 31.); vec2 o = vec2(col, floor(c.y)), e = (fract(c) - .5) * vec2(.075, .70); e.x += (hash(o + 2.1) - .5) * .045 + sin(P.y * 34. + h * 20.) * .0022;
          float there = step(.45, hash(o + 4.7)) * smoothstep(.0050, .0022, fine), in_ = smoothstep(.0066, .0046, length(e * vec2(1., .74 + 12. * max(e.y, 0.)))) * there; wiped = smoothstep(.0052, .0030, abs(e.x)) * smoothstep(-.002, .012, e.y) * smoothstep(.34, .10, e.y) * there;
          q = mix(q, vec2(q.x, 5.) - e / .0066 * vec2(5., 4.), in_); bead = in_; n = normalize(n + (R * e.x + vec3(0., e.y, 0.)) / .0066 * in_ * .55 + R * e.x / .0052 * wiped * .12); gleam = max(in_, wiped * .5); wiped = max(wiped, in_); q.x -= e.x / .0052 * wiped * (1. - in_) * .5; }
        for (int i = 0; i < 2; i++) { float cell = i == 0 ? .034 : .019; vec2 c = P / cell + float(i) * 7.3, o = floor(c), e = fract(c) - .5; float k = hash(o + 1.3), rad = .13 + .23 * k * k; e -= (vec2(hash(o + 5.1), hash(o + 9.7)) - .5) * (.9 - 2. * rad); float in_ = smoothstep(rad, rad * .72, length(e * vec2(1., .82))) * step(.38, hash(o + 3.9)) * smoothstep(.30, .10, fine / cell) * (1. - wiped); q = mix(q, vec2(q.x, 5.) - e / rad * vec2(5., 4.), in_); bead = max(bead, in_); gleam = max(gleam, in_); n = normalize(n + (R * e.x + vec3(0., e.y, 0.)) / rad * in_ * .55); } }
      vec3 lo = town ? vec3(.066, .052, .043) : snowy ? vec3(.045, .075, .150) : vec3(.022, .035, .062), hi = town ? vec3(.019, .019, .027) : snowy ? vec3(.012, .022, .060) : vec3(.006, .011, .028), mist = town ? vec3(.060, .047, .037) : snowy ? vec3(.05, .08, .15) : vec3(.017, .027, .044);
      vec2 at = vec2(1. - clamp((q.y - B.w) / B.y, .002, .998), 1. - abs(mod(q.x / B.x + .5, 2.) - 1.)), my = vec2(1. - clamp((-q.y - B.w) / B.y, .002, .998), at.y); float top = smoothstep(1., .985, (q.y - B.w) / B.y);
      vec4 far = textureGrad(uPics, vec3(at, layer), gx, gy); glow = mix(mix(lo, hi, smoothstep(0., 16., q.y)), mix(far.rgb / max(1. - far.rgb, .15), mist, town ? .34 : .2), far.a * top);
      float shine = .03 + .97 * pow(1. - min(abs(d.y), 1.), 5.), grit = .7 + .6 * noise(g.xz * 2.6); vec3 k = vec3(0);
      if (town && under > 0.) { far = textureGrad(uPics, vec3(my, layer), gx * 6., gy * 6.); k = far.rgb / max(1. - far.rgb, .15) * far.a; }
      if (town) { float road = smoothstep(2.1 - edge, 2.1 + edge, s) * smoothstep(6.7 + edge, 6.7 - edge, s); glow = mix(glow, mix(vec3(.050, .040, .031), vec3(.024, .020, .017), road) * grit + k * shine * mix(.5, .9, road), under); }
      else if (snowy) glow = mix(glow, vec3(.070, .105, .185) * (.75 + .5 * noise(g.xz * 1.1)), under);
      else { float w = vP.y + d.y * 8.5 / go, e = fwidth(w) + .005; vec2 wp = vec2(dot(vP + d * (8.5 / go), R), w); vec3 wall = vec3(.013, .016, .022) * (.6 + .8 * noise(wp * vec2(.9, 1.7))) * (1. + 1.1 * smoothstep(2.36 - e, 2.36 + e, w)); wall = mix(wall, vec3(.006, .011, .010) * grit, smoothstep(e, -e, w)); glow = mix(glow, wall, smoothstep(2.5 + e, 2.5 - e, w) * (1. - bead)); }
      if (uDay > 0.) { float l = floor(vMade.w * 255. + .5); far = textureGrad(uPics, vec3(at, l), gx, gy); vec3 day = mix(mix(vec3(1.0, 1.02, 1.0), vec3(.72, .82, .95), smoothstep(0., 16., q.y)), mix(far.rgb / max(1. - far.rgb, .15) * 1.7, vec3(.78, .81, .82), .26), far.a * top); float road = smoothstep(2.1 - edge, 2.1 + edge, s) * smoothstep(6.7 + edge, 6.7 - edge, s); glow = mix(glow, mix(day, mix(vec3(.46, .47, .46), vec3(.33, .34, .34), road) * (.85 + .3 * grit), under) * .82, uDay); } }
    else {
      vec3 lo = vec3(-.6 - h0 * .8, -.8, -2.4 - h1 * 1.3), hi = vec3(size.x + .6 + h2 * .8, size.y + .4, 0.), tt = (mix(lo, hi, step(0., r)) - p) / r; tt.z = (lo.z - p.z) / r.z; float tm = min(tt.x, min(tt.y, tt.z)); vec3 q = p + r * tm, nq = tm == tt.z ? vec3(0., 0., 1.) : tm == tt.y ? vec3(0., -sign(r.y), 0.) : vec3(-sign(r.x), 0., 0.);
      vec3 wall = kind > .2 && kind < .3 ? mix(vec3(.34, .52, .46), vec3(.60, .50, .34), h0) : mix(vec3(.58, .40, .25), vec3(.40, .34, .28), h0), sf = wall * (q.y < .05 ? .55 : 1.); if (nq.y > .5) sf = vec3(.16, .09, .05); else if (nq.y < -.5) sf = vec3(.62, .56, .48);
      else if (nq.z > .5) { vec2 g = q.xy - vec2(mix(lo.x, hi.x, .5 + (h2 - .5) * .5), 0.); if (abs(g.x) < .62 && g.y < size.y * .56) { vec2 k = vec2(g.x * 13., (g.y + .8) * 2.9), ki = floor(k), kf = fract(k); sf = kf.y < .12 || abs(g.x) > .57 ? vec3(.10, .055, .03) : kf.y < .55 + .35 * hash(ki) ? mix(vec3(.26, .075, .04), vec3(.07, .10, .075), hash(ki + 3.)) * (.45 + .9 * hash(ki + 5.)) : vec3(.05, .03, .02); }
        else { g = q.xy - vec2(mix(lo.x, hi.x, .5 - (h2 - .5) * .9), size.y * .62); vec2 e = abs(g) - vec2(.24, .18); if (max(e.x, e.y) < 0.) sf = max(e.x, e.y) > -.035 ? vec3(.30, .18, .06) : vec3(.30, .30, .22) * (.6 + .8 * noise(g * 14. + h0 * 20.)); } }
      vec3 L = vec3(mix(.25, .75, h3) * size.x, size.y * mix(.86, .42, step(.5, h0)), -1. - h1 * .7), to = L - q; float d2 = dot(to, to), e = max(dot(nq, to), 0.) * inversesqrt(d2) / (d2 + .3); vec3 a = L - p; float b = dot(a, r), m = length(a - r * b);
      glow = sf * (lamp * (e * 3.6 + .20) * on + .010); if (b > 0. && b < tm) glow += lamp * on * (smoothstep(.13, .09, m) * 5. + exp(-m * 4.5) * .55);
      if (kind > .9) glow = vec3(.004);
      else {
        vec2 cp = p.xy + r.xy * (.07 / -r.z), g = cp / size; float sd = abs(g.x - .5) * 2., cover = h2 < .62 ? smoothstep(0., .03, sd - .66 + .5 * abs(g.y - .34)) : h2 < .84 ? smoothstep(.02, .05, sd - .05) : smoothstep(.60, .62, g.y); if (kind > .7) cover = 0.; float fold = h2 < .84 ? .70 + .30 * sin(cp.x * 44. + sin(cp.y * 4. + h0 * 6.) * 1.2) : .80 + .2 * step(.12, fract(cp.y * 9.));
        vec3 cc = mix(mix(vec3(.66, .52, .37), vec3(.46, .21, .15), step(.6, h1)), vec3(.62, .60, .52), step(.84, h2)); vec2 lc = cp - L.xy; glow = mix(glow, cc * lamp * on * fold * (1.15 / (1. + dot(lc, lc) * .9)), cover * .92); t.rgb = cc * fold * cover * .45; } }
    if (kind > .4 && kind < .6) t.rgb = vec3(.02);
    if (vLook.g > 0.) { vec2 pn = f * grid, pf = fract(pn), pm = size / grid; vec2 ed = min(pf, 1. - pf) * pm, pc = floor(pn); float hp = hash(pc + id.x * 7. + 2.3), hq = hash(pc.yx + id.x * 3. + 8.1);
      // Frost grows out of the corners, in each pane its own way: feathers of ice, thickest low down.
      vec2 co = vec2(hq < .5 ? pf.x : 1. - pf.x, pf.y) * pm; float w = noise(p.xy * 34. + id.x * 5.) * .55 + noise(p.xy * 90.) * .3 + noise(vec2(atan(co.y, co.x) * 11., length(co) * 5.) + hp * 30.) * .55, fr = smoothstep(.055, -.015, min(min(ed.x, ed.y * .8), length(co) * .7 - .10 * hq) - w * (.03 + .05 * hp)) * vLook.g; fr = max(fr, vLook.g * (.16 + .22 * noise(p.xy * 21. + 3.)) * (1. - .5 * pf.y)); t.rgb = mix(t.rgb, vec3(.62, .70, .82) * (.75 + .5 * w), fr); glow = glow * (1. - fr * .8) + lamp * on * fr * .30; rough = mix(rough, .7, fr); gleam = max(gleam, fr); }
    if (kind > .9) t.rgb = vec3(.01); vec2 wav = vec2(noise(p.xy * vec2(2.3, 1.7) + id.x * 7.) - .5, noise(p.xy * vec2(1.9, 2.6) + id.x * 3. + 5.) - .5); n = normalize(n + (U * wav.x + W * wav.y) * .05); }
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
    // Plaster, snow and mud wander: each patch shows another part of the picture, so no stain comes back in rows.
    float k = 0., mv = 0.; vec2 go = vec2(0); if (vLook.g > .5) { k = noise(uv * .85 + 3.) * 5.; go = sin(vec2(3., 7.) * floor(k)); mv = smoothstep(.72, .98, fract(k)); }
    vec4 r = textureGrad(uRelief, vec3(uv + go, layer), ax, ay); vec3 co = textureGrad(uTiles, vec3(uv + go, layer), ax, ay).rgb;
    if (mv > 0.) { vec2 on = uv + sin(vec2(3., 7.) * (floor(k) + 1.)); r = mix(r, textureGrad(uRelief, vec3(on, layer), ax, ay), mv); co = mix(co, textureGrad(uTiles, vec3(on, layer), ax, ay).rgb, mv); }
    vec2 l2 = r.xy * 2. - 1.; n = normalize(F * vec3(l2, sqrt(max(.05, 1. - dot(l2, l2))))); cav = r.z; high = r.a; rough += vMade.z * (.5 - cav); t = vec4(co, 1.); }
  #endif
  #ifdef CUT
  // Far away the small copies of a picture blur fine twigs to nothing: thicken them again.
  vec2 ts = vUv * vec2(textureSize(uPics, 0).xy), tx = dFdx(ts), ty = dFdy(ts); t.a *= 1. + max(0., .5 * log2(max(dot(tx, tx), dot(ty, ty)))) * .28;
  alpha = (t.a - .5) / max(fwidth(t.a), 1e-3) + .5; if (alpha < .02) discard; alpha = clamp(alpha, 0., 1.);
  #endif
  if (!gl_FrontFacing) { N = -N; n = -n; }
  #ifdef BROAD
  // No two square metres are alike: big soft patches over the repeats.
  { vec2 g = abs(N.y) > .6 ? vP.xz + vP.y : vec2(dot(vP.xz, normalize(vec2(N.z, -N.x) + 1e-4)), vP.y * .8); float w = noise(g * .27) * .6 + noise(g * .93 + 7.) * .4; t.rgb *= .82 + .36 * w; rough += (w - .5) * .12; }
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
    float up = smoothstep(.88, .98, N.y);
    #ifdef PUDDLES
    // Dry ground with a few puddles at chosen spots, each in a ring of damp earth.
    float w = 9.; for (int i = 0; i < 8; i++) if (uPuddles[i].z > 0.) w = min(w, length((vP.xz - uPuddles[i].xy) * vec2(1., 1.3)) / uPuddles[i].z);
    if (w < 3.) w += (noise(vP.xz * 1.1 + 3.) - .5) * .8 + (noise(vP.xz * 3.7) - .5) * .3 + (high - .5) * .35; pool = smoothstep(.86, .78, w) * up; soak = smoothstep(1.7, .85, w) * uWet * up; t.rgb = mix(t.rgb, vec3(.19, .14, .09), pool * .85); // brown water hides what lies under it
    #else
    float w = noise(vP.xz * .42 + 3.) * .62 + noise(vP.xz * 1.35 + 11.) * .38; pool = smoothstep(.52, .60, w + (.5 - high) * .30) * up; soak = uWet * up;
    #endif
    pool *= smoothstep(0., .5, uWet);
    if (pool > .002) { bend = waves(vP.xz) * .010; if (uRain > 0.) bend += rings(vP.xz) * .16 * uRain; }
    #ifdef PUDDLES
    const float deep_ = .74; // muddy rain water: seen from above it is as brown as the ground, not black
    #else
    const float deep_ = .34;
    #endif
    t.rgb *= mix(1., mix(.62, deep_, pool), soak); rough = mix(mix(rough, rough * .55, soak), .03, pool); n = normalize(mix(n, N, max(pool, soak * .45)) + vec3(bend.x, 0., bend.y) * pool); }
  #endif
  rough = clamp(rough, .03, 1.);
  #ifdef GLOSS
  rough = calm(rough, N);
  #endif
  float ao = 1.;
  #ifdef LIVE
  ao = open();
  #endif
  // Light bounced between pale walls fills corners again; dark ones stay dark.
  float corner = ao * mix(1., clamp(cav * 2., 0., 1.), .55); vec3 amb = max(vec3(corner), ((corner * (2.0404 * t.rgb - .3324) + (-4.7951 * t.rgb + .6417)) * corner + (2.7552 * t.rgb + .6903)) * corner);
  vec3 E = lit(N, n, amb, mix(1., ao, .35)), beam = torch(vP, n), f0 = mix(vec3(.04), min(t.rgb * 1.9, 1.), metal), c = t.rgb * (1. - metal * .85) * (E + beam);
  #ifdef GLOSS
  { float nv = max(dot(n, V), .02), l1 = length(gDir), l2 = length(hDir); vec2 mir = mirrored(rough, nv); vec3 F = f0 * mir.x + mir.y, back = vec3(0); float wide = sqrt(rough * rough + .03);
    if (l1 > .05) c += gleam * glint(n, V, gDir / l1, wide) * 3.1416 * l1 * gCol * f0 * (1. + 4. * pow(1. - nv, 5.));
    #if GLOW_MAPS > 0
    if (l2 > .05) c += gleam * glint(n, V, hDir / l2, wide) * 3.1416 * l2 * hCol * f0 * (1. + 4. * pow(1. - nv, 5.));
    #endif
    if (uTorchAt.w > 0.) c += glint(n, V, normalize(uTorchAt.xyz - vP), wide) * 3.1416 * beam * f0;
    #ifdef MIRROR
    if (uWet > 0. && soak > .01) {
      vec4 m = uPoolAt * vec4(vP.x, 0., vP.z, 1.); vec2 at = m.xy / m.w + (n.xz - N.xz) * mix(.10, .55, pool) / (1. + dist * .12); float lod = mix(3.6, .4, pool), dy = mix(.045, .002, pool); vec3 k = textureLod(uPool, at, lod).rgb * .4 + textureLod(uPool, at + vec2(0., dy), lod).rgb * .3 + textureLod(uPool, at - vec2(0., dy), lod).rgb * .3;
      float f = 1. - max(dot(normalize(mix(N, n, .5)), V), 0.); c = c * (1. - pool * mix(.2, .74, smoothstep(.45, .85, f))) + k * mix(mix(.05, .55, f * f * f) * (1. - rough * .6), .06 + .86 * f * f * f * f, pool) * soak; F *= 1. - soak; }
    #endif
    vec3 R = reflect(-V, n); float seen = clamp(1. + dot(R, N) * 1.4, 0., 1.), much = max(F.r, max(F.g, F.b));
    if (much * seen > .004) {
      back = around(vP, R, rough) * clamp(dot(E, vec3(.3, .5, .2)) / max(uEnvLum, .01) * 1.1 + .06, 0., 1.5) * mix(1., ao, .8);
      #ifdef LIVE
      #ifdef POLISH
      #ifdef PLAIN
      float by = smoothstep(12., 8., dist); // on a brass pot twelve metres off nobody can tell what it mirrors: the pictures of the place will do
      #else
      const float by = 1.;
      #endif
      if (rough < .5 && by > 0.) { vec4 s = onScreen(vP + N * .012, R, rough); back = mix(back, s.rgb, s.a * by * smoothstep(.5, .34, rough)); }
      #endif
      #endif
      c += back * F * seen; } }
  #endif
  #ifdef ROOM
  c += glow;
  #endif
  #ifdef PIC
  // The warm panes of a lit window shine by themselves; the frame round them doesn't. A painted view beyond a window keeps its own light.
  if (vMade.z > .9) c = mix(c, t.rgb * vec3(1.1, .95, .8) * 3.4, smoothstep(.10, .42, t.r - t.b) * smoothstep(.22, .6, t.r)); else if (vMade.z > .7) c = c * .4 + t.rgb * vec3(1.1, .95, .78) * (.75 + 2.3 * smoothstep(.10, .42, t.r - t.b) * smoothstep(.22, .6, t.r)); else if (vMade.z > .4) c = t.rgb / max(1. - t.rgb, .15);
  #endif
  #ifdef SHINE
  // A bulb that belongs to a light the game controls is grey glass until it is switched on; the others always burn.
  { int g = int(layer) - 1; vec3 l = g < 0 ? vec3(0) : uGlow[g]; float k = max(l.r, max(l.g, l.b));
    // A heating coil: dull red while it warms up, orange when it is hot, never white.
    if (vLook.a < .25) {
      // Burning coal. vUv.x: 0 on the underside of a lump, 1 on its top; vUv.y: which lump. It glows from below and through a few cracks, the top is black with a little ash, and the heat wanders through the bed.
      vec2 p = vP.xz + vP.y * vec2(.6, -.8); float a0 = noise(p * 34.), a1 = noise(p * 61. + 3.), up = vUv.x + (a0 - .5) * .42, draught = .5 + .35 * noise(p * 6. + uTime * vec2(.25, -.18)) + .28 * sin(uTime * (.7 + 1.1 * vUv.y) + vUv.y * 40.) * vUv.y;
      float heat = clamp((1. - smoothstep(.06, .74, up)) * (.42 + .75 * draught) * (.62 + .38 * smoothstep(.22, .62, a1)) + (1. - smoothstep(.015, .06, abs(a1 - .5))) * smoothstep(.95, .35, up) * .38 * draught, 0., 1.) * (g < 0 ? 1. : clamp(k * 1.1, 0., 1.15));
      c = mix(vec3(.020, .018, .017), vec3(.20, .19, .18), smoothstep(.62, 1., up) * smoothstep(.42, .7, a0)) * min(E, vec3(.7)) + vec3(1., .055 + .27 * heat, .005 + .035 * heat * heat) * heat * heat * 1.7;
    } else if (g >= 0 && vLook.a < .5) c = mix(vec3(.05, .045, .045) * (E + .1), vec3(2.5, .12 + .22 * k * k, .02 + .02 * k), min(1., k * 1.4)) * (.86 + .2 * noise(vP.xz * 34. + uTime * .6)); else c = g < 0 ? vec3(1.9, 1.05, .38) * 3.2 * vLook.a * mix(1., 1.2, noise(vec2(uTime * 7., vP.x * 3.))) : mix(vec3(.10, .11, .12) * (E + .15), l * 6. * vLook.a, clamp(k * 1.6, 0., 1.));
    // Glass round a light: white where you look straight in, amber towards its edge.
    if (vLook.a > .9) { float w = 1. - abs(dot(normalize(vN), V)); w *= w; c *= mix(vec3(1.12), vec3(.62, .42, .24), w * w); } }
  #endif
  #ifdef SPARKLE
  // Loose snow crystals catch the light as the eye moves.
  { vec2 g = vP.xz * 46., cell = floor(g), o = fract(g) - .5; float h = hash(cell), tw = sin(h * 90. + dot(V, vec3(37., 23., 41.)) * 3.); c += (1. - a) * step(.985, h) * smoothstep(.72, 1., tw) * smoothstep(.42, .1, length(o)) * E * 7. * (1. - smoothstep(4., 15., dist)); }
  #endif
  gl_FragColor = vec4(finish(c, dist, vP.y), alpha);
}`;

/** Plain colours for things too small to need a tile of their own. */
const PLAIN: Record<string, [number, number, number]> = {
  lacquer: [.012, .012, .014], cab: [.70, .40, .035], tyre: [.022, .022, .023], lens: [.62, .62, .58], tail: [.30, .012, .01],
  iron: [.035, .036, .045], brass: [.42, .27, .08], glass: [.10, .16, .16], white: [.8, .78, .72], black: [.012, .012, .014], red: [.42, .05, .035], green: [.05, .16, .09],
  blue: [.05, .1, .26], cream: [.66, .56, .38], wax: [.75, .68, .5], linen: [.62, .57, .47], ember: [.5, .12, .03], ash: [.12, .11, .11], paper: [.66, .58, .42], silver: [.4, .41, .42],
  pink: [.62, .16, .28], yellow: [.7, .45, .06], purple: [.22, .06, .28], copper: [.4, .16, .07], ironwork: [.09, .15, .18], skin: [.3, .15, .08], steel: [.2, .22, .25], rope: [.36, .26, .14], teal: [.05, .24, .24], orange: [.62, .2, .03], brown: [.12, .06, .03],
  lead: [.04, .042, .05], oak: [.17, .085, .036], walnut: [.085, .042, .022], soot: [.018, .016, .016], bark: [.1, .065, .04], bottle: [.035, .075, .03], amber: [.2, .085, .015], pewter: [.23, .25, .28], enamel: [.42, .33, .16], maroon: [.16, .022, .03], navy: [.03, .045, .11], tan: [.36, .24, .12], ink: [.015, .018, .05], felt: [.13, .08, .045], greatcoat: [.085, .085, .07], charcoal: [.05, .05, .055], flesh: [.52, .27, .17], slab: [.3, .3, .29], water: [.05, .09, .13], moss: [.09, .13, .04], steam: [.24, .28, .30], clay: [.34, .135, .06],
  "gloss-red": [.52, .035, .025], "gloss-yellow": [.80, .47, .03], "gloss-blue": [.03, .12, .46], "gloss-green": [.03, .28, .09], "gloss-pink": [.70, .09, .25], "gloss-orange": [.78, .20, .02], "gloss-purple": [.20, .035, .34], "paint-green": [.055, .165, .10], "paint-cream": [.66, .55, .36], "paint-blue": [.035, .125, .29], rust: [.155, .062, .032], syrup: [.72, .235, .02],
  gown: [.045, .115, .25], hide: [.36, .2, .1], antler: [.44, .32, .19], biscuit: [.6, .34, .11], "cloth-red": [.42, .045, .03], "cloth-purple": [.16, .045, .24], "cloth-gold": [.58, .35, .07], "cloth-teal": [.05, .22, .22], "cloth-orange": [.56, .18, .03], "cloth-green": [.045, .2, .06], "cloth-pink": [.5, .05, .17], doll: [.56, .3, .115], "ash-hair": [.36, .35, .33], ginger: [.36, .115, .025], "leather-black": [.020, .017, .016], "leather-brown": [.10, .043, .018], "leather-tan": [.24, .115, .045], ribbon: [.014, .013, .015],
};
/** What plain things are made of: grain, roughness, metal. */
const MADE: Record<string, [grain: string, rough: number, metal: number, /** how much finer than usual its grain is */ fine?: number]> = {
  iron: ["d-metal", .46, .75], brass: ["d-metal", .24, 1], copper: ["d-metal", .28, 1], silver: ["d-metal", .2, 1], pewter: ["d-metal", .36, 1], steel: ["d-metal", .3, 1], lead: ["d-metal", .55, .8], ironwork: ["d-metal", .44, .6],
  oak: ["d-wood", .4, 0], walnut: ["d-wood", .28, 0], brown: ["d-wood", .5, 0], bark: ["d-wood", .95, 0], linen: ["d-cloth", .95, 0, 2], rope: ["d-cloth", .95, 0], felt: ["d-cloth", 1, 0, 1.5], greatcoat: ["d-cloth", .95, 0, 1.4], charcoal: ["d-cloth", .9, 0, 1.5], navy: ["d-cloth", .85, 0, 1.5], maroon: ["d-cloth", .8, 0, 1.5], tan: ["d-cloth", .7, 0, 1.5],
  lacquer: ["", .08, 0], cab: ["", .13, 0], tyre: ["d-grain", .8, 0], lens: ["", .07, 0], tail: ["", .09, 0],
  "gloss-red": ["", .16, 0], "gloss-yellow": ["", .16, 0], "gloss-blue": ["", .16, 0], "gloss-green": ["", .16, 0], "gloss-pink": ["", .16, 0], "gloss-orange": ["", .16, 0], "gloss-purple": ["", .16, 0], "paint-green": ["d-grain", .36, 0], "paint-cream": ["", .17, 0], "paint-blue": ["", .17, 0], rust: ["d-grain", .88, .2], syrup: ["", .11, 0],
  gown: ["d-cloth", .72, 0, 2.4], hide: ["d-grain", .9, 0, 2.5], antler: ["d-wood", .5, 0], biscuit: ["d-grain", .62, 0], "cloth-red": ["d-cloth", .78, 0, 2], "cloth-purple": ["d-cloth", .74, 0, 2.4], "cloth-gold": ["d-cloth", .5, .2, 2], "cloth-teal": ["d-cloth", .72, 0, 2], "cloth-orange": ["d-cloth", .72, 0, 2], "cloth-green": ["d-cloth", .7, 0, 2.4], "cloth-pink": ["d-cloth", .72, 0, 2], doll: ["d-wood", .3, 0], "ash-hair": ["d-cloth", .55, 0, 2.5], ginger: ["d-cloth", .5, 0, 2.5], "leather-black": ["d-grain", .28, 0, 2], "leather-brown": ["d-grain", .3, 0, 2], "leather-tan": ["d-grain", .36, 0, 2], ribbon: ["d-cloth", .66, 0, 3],
  glass: ["", .06, 0], bottle: ["", .07, 0], amber: ["", .1, 0], ink: ["", .1, 0], water: ["", .04, 0], ember: ["", 1, 0], steam: ["", 1, 0], enamel: ["d-grain", .2, 0], white: ["d-grain", .3, 0], cream: ["d-grain", .42, 0], wax: ["d-grain", .4, 0], paper: ["d-grain", .92, 0], ash: ["d-grain", 1, 0], soot: ["d-grain", 1, 0], moss: ["d-grain", 1, 0], clay: ["d-grain", .72, 0], slab: ["d-grain", .5, 0], flesh: ["d-grain", .5, 0], skin: ["d-grain", .5, 0], black: ["d-grain", .34, 0],
};
const MADE_OF = (n: string) => MADE[n] ?? (["d-grain", .4, 0] as (typeof MADE)[string]);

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
/** A world closes: its graphics card lets go of these. They stay in memory for the next one. */
export const leaveTextures = () => cache.forEach((t) => t.dispose());
/** Resolves once every texture asked for so far has arrived (or failed). */
export function texturesReady(): Promise<void> {
  return Promise.all([...cache.values()].map((t) => new Promise<void>((ok) => {
    const im = t.image as HTMLImageElement | undefined; if (im?.complete) return ok();
    let n = 0; const id = setInterval(() => { if ((t.image as HTMLImageElement | undefined)?.width || ++n > 400) { clearInterval(id); ok(); } }, 30);
  }))).then(() => undefined);
}

/** The light of a place, stacked: fixed light, changing lights three by three, then where each of the two comes from. */
export type Lightmaps = { layers: THREE.Texture; max: number; glowMax: number[]; dir: boolean };

/** "setts~wet" is the tile "setts" after rain; "linen~wind" is cloth that hangs in the wind; "glow@2" a bulb of the third light group, "coal@2" a coil that only glows red, "ember" or "ember@2" burning coal. */
function read(kind: string) {
  const wind = kind.endsWith("~wind"); if (wind) kind = kind.slice(0, -5); const wet = kind.endsWith("~wet"); if (wet) kind = kind.slice(0, -4);
  const coal = kind.startsWith("coal@"), ember = kind.startsWith("ember"), at = /^(glow|coal|ember)@/.test(kind) ? Number(kind.split("@")[1]) : -1; if (at >= 0 || ember) kind = "glow";
  const [type, name] = kind.includes(":") ? (kind.split(":") as [string, string]) : ["tile", kind], shine = name === "glow", plain = type === "tile" && name in PLAIN;
  return { kind, wet, wind, coal, ember, at, type, name, shine, plain, mix: name.split("|") };
}
const bare = (n: string) => (n.endsWith("~wet") ? n.slice(0, -4) : n);
const WOODEN = /^(door|shelf|tool|switch|fuse|crate|front|shop|arcade|frame|sign|clock|dresser|cab)/, WOVEN = /^(curtain|pup-curtain|carpet|rug|flag|garland|pennant|bunting|quilt|tapestry)/;
/** The surfaces a list of materials is made of. */
export function tilesOf(kinds: Iterable<string>): string[] {
  const out = new Set<string>(); for (const k of kinds) { const q = read(k); if (q.type === "pic") { if (!q.name.startsWith("view-")) out.add(WOODEN.test(q.name) ? "d-wood" : WOVEN.test(q.name) ? "d-cloth" : "d-grain"); } else if (q.type === "mix") q.mix.slice(0, 3).forEach((n) => out.add(bare(n))); else if (q.plain) { if (MADE_OF(q.name)[0]) out.add(MADE_OF(q.name)[0]); } else if (q.type === "tile" && !q.shine) out.add(q.name); } return [...out].sort();
}

/** The painted pictures among them. */
export function picsOf(kinds: Iterable<string>): string[] { const out = new Set<string>(); for (const k of kinds) { const q = read(k); if (q.type === "pic" || q.type === "cut") out.add(q.name); } return [...out].sort(); }

const HARD = /^(door|safe|vault|strongbox|deposit|fuse|switch|knife|gate|shutter|number|van|generator|gauge|clock|frame|shop|win|sash|tool|front|flats|arcade)/, GLASSY = /^(win|sash|shop|door-shop|clock|gauge|van|frame|lock-screen|flats|arcade)/;

/** Rooms behind windows, "room:warm|3x4" with three panes across and four up: how brightly lit, frost on the glass, and what kind of room (see ROOM in the shader). */
const ROOMS: Record<string, [on: number, frost: number, sort: number]> = { warm: [1, 0, 0], dim: [0, 0, 0], "warm-frost": [1, 1, 0], "dim-frost": [0, 1, 0], bombay: [1, 0, .25], "bombay-dim": [0, 0, .25], out: [0, 0, .5], "out-frost": [0, 1, .5], shop: [1, 0, .75], burnt: [0, 0, 1] };

/** What the shader has to know about one material: which version of the shader paints it (key, defines), and the eight numbers its corners carry.
 *  plain: look = colour (square root), roughness; made = grain, metal, how the roughness varies, repeats of the grain.
 *  tile:  look = dirty foot, -, -, roughness; made = tile, metal, how the roughness varies, depth of its hollows.
 *  pic:   look = raised, -, -, roughness; made = picture, grain, 1 lit panes or .5 a view, moves in the wind.
 *  shine: look.a = strength; made.x = light group + 1. */
type Trait = { key: string; defines: Record<string, string | number>; look: number[]; made: number[]; /** Has gaps: a cut-out picture. */ hole: boolean; /** Moves in the wind. */ wind?: boolean; mix?: string[] };
function trait(raw: string, lit: boolean, tiles: Tiles, pics: Pics, mirror: boolean): Trait {
  const { type, name, plain, shine, mix, wet, wind, at, coal, ember } = read(raw), rich = PIPE.live, d: Trait["defines"] = {}, b = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255))), look = [0, 0, 0, 255], made = [0, 0, 0, 0]; let hole = false;
  const gloss = (rough: number, metal: number, wets: boolean) => { if (PIPE.direct || !(wets || metal > 0 || rough < .8)) return; d.GLOSS = ""; if (rich && !wets && rough < .47) d.POLISH = ""; };
  if (type === "mix") {
    const names = mix.slice(0, 3).map(bare), rough = SURFACES[names[0]]?.rough ?? 1, wets = wet || mix[3] === "p" || mix.some((n) => n.endsWith("~wet")); d.GROUND = ""; if (mix[3] === "p") d.PUDDLES = ""; if (mix[3] === "z") d.ALONG_Z = ""; if (mix[3] === "w") d.UPRIGHT = ""; if (mix[0] === "snow") d.SPARKLE = ""; if (wets) { d.WET = ""; if (mirror) d.MIRROR = ""; } if (rich && SURFACES[names[0]]?.sunk) d.DEEP = ""; if (lit) d.BROAD = ""; if (lit && mix[3] === "w") d.GRIMY = ""; gloss(rough, 0, wets);
    return { key: raw, defines: d, look, made, hole, mix: names };
  }
  if (shine) { d.SHINE = ""; look[3] = ember ? 40 : coal ? 82 : 255; made[0] = at + 1; }
  else if (plain) { const c = PLAIN[name], [grain, rough, metal, fine = 1] = MADE_OF(name), g = SURFACES[grain]; d.PLAIN = ""; for (let i = 0; i < 3; i++) look[i] = b(Math.sqrt(c[i])); look[3] = b(rough); if (g) { made[0] = tiles.at.get(grain) ?? 0; made[2] = b(g.vary); made[3] = b(fine / g.size / 24); } made[1] = b(metal); gloss(rough, metal, false); }
  else if (type === "pic" || type === "cut") { hole = true; const view = name.startsWith("view-"), rough = GLASSY.test(name) ? .3 : .6; d.PIC = d.CUT = ""; look[3] = b(rough); made[0] = pics.at.get(name) ?? 0; made[2] = view ? 128 : name.startsWith("shop-") ? 192 : /-lit$/.test(name) || name === "door-inn" ? 255 : 0; if (type === "cut") { d.SWAY = /garland|curtain/.test(name) ? "2" : name === "gondola" ? "0" : "1"; made[3] = { 0: 0, 1: 255, 2: 128 }[d.SWAY] ?? 0; } else if (!PIPE.direct) { d.EMBOSS = "2.2"; d.GLOSS = ""; look[0] = HARD.test(name) ? 255 : 0; made[1] = view ? 255 : tiles.at.get(WOODEN.test(name) ? "d-wood" : WOVEN.test(name) ? "d-cloth" : "d-grain") ?? 255; } }
  else if (type === "room") { const [kind, grid] = name.split("|"), [on, frost, sort] = ROOMS[kind] ?? ROOMS.dim, [nx, ny] = (grid ?? "1x1").split("x").map(Number); d.ROOM = ""; if (sort === .5 && pics.outside) { const [whose, night, day] = pics.outside; made[0] = pics.at.get(night) ?? 0; made[2] = b(whose); made[3] = pics.at.get(day ?? night) ?? 0; } look[0] = b(on); look[1] = b(frost); look[2] = b(sort); look[3] = b(.05); made[1] = nx * 16 + ny; if (!PIPE.direct) d.GLOSS = ""; }
  else { const f = SURFACES[name] ?? SURFACES.plaster; d.TILE = ""; if (lit) { d.BROAD = d.GRIMY = ""; look[0] = WALLS.has(name) ? 255 : 0; look[1] = LOOSE.has(name) ? 255 : 0; } look[3] = b(f.rough); made[0] = tiles.at.get(name) ?? 0; made[1] = b(f.metal); made[2] = b(f.vary); made[3] = rich && f.sunk ? b((f.deep / f.size) * 10) : 0; if (rich) d.DEEP = ""; if (wet) { d.WET = ""; if (mirror) d.MIRROR = ""; } gloss(f.rough, f.metal, wet); }
  if (wind) d.WIND = "";
  return { key: Object.keys(d).sort().join(" "), defines: d, look, made, hole, wind };
}

export type Joined = { traits: Trait[]; /** The same shape without paint, for depth pictures: all that is solid (group 0), then things with holes (group 1), then cloth (group 2). */ plain: THREE.BufferGeometry; /** The squares it is cut into, and where each kind of paint, and each group of `plain`, has its triangles of every square. */ field: Field; runs: Run[]; bare: Run[] };
/** Everything in a part that one shader can paint gets joined, so a street is drawn in a dozen strokes instead of a hundred. Done once for each place. */
export function join(part: Part, tiles: Tiles, pics: Pics, mirror: boolean): Joined {
  if (part.sets) return part.sets as Joined; const g = part.geometry, was = g.index!, n = g.getAttribute("position").count, list = () => (n > 65535 ? new Uint32Array(was.count) : new Uint16Array(was.count)), look = new Uint8Array(n * 4), made = new Uint8Array(n * 4), T = part.materials.map((k) => trait(k, part.lit, tiles, pics, mirror)), old = g.groups.map((q) => ({ ...q })), S = part.squares, field = new Field(S?.box ?? null, S?.off ?? []), shapes = S?.tris.length ?? 1, rank = (i: number) => (T[i].wind ? 2 : T[i].hole ? 1 : 0);
  old.forEach(({ start, count }, i) => { for (let k = start; k < start + count; k++) { const v = was.getX(k) * 4; look.set(T[i].look, v); made.set(T[i].made, v); } });
  const much = (l: number, i: number, c: number) => (S ? S.tris[l][i][c] * 3 : old[i].count); let next = 0; const from = Array.from({ length: shapes }, (_, l) => old.map((_q, i) => Array.from({ length: field.n }, (_c, c) => { const a = next; next += much(l, i, c); return a; })));
  // Shape after shape, square after square, and in each of them everything that is drawn together.
  const sort = (to: THREE.BufferGeometry, sets: number[][], groups: number[]) => { const now = list(), runs: Run[] = []; let at = 0; to.clearGroups(); for (let l = 0; l < shapes; l++) sets.forEach((set, k) => { const run = (runs[groups[k]] ??= new Uint32Array(field.n * shapes * 2)), first = at; for (let c = 0; c < field.n; c++) { const o = (l * field.n + c) * 2; run[o] = at; for (const i of set) for (let q = from[l][i][c], end = q + much(l, i, c); q < end; q++) now[at++] = was.getX(q); run[o + 1] = at - run[o]; } if (!l) to.addGroup(first, at - first, groups[k]); }); to.setIndex(new THREE.BufferAttribute(now, 1)); return runs; };
  const order = old.map((_, i) => i).sort((a, b) => rank(a) - rank(b) || (T[a].key < T[b].key ? -1 : T[a].key > T[b].key ? 1 : a - b)), sets: number[][] = []; for (const i of order) { const last = sets[sets.length - 1]; if (last && T[last[0]].key === T[i].key) last.push(i); else sets.push([i]); }
  const runs = sort(g, sets, sets.map((_, k) => k)); g.setAttribute("look", new THREE.BufferAttribute(look, 4, true)); g.setAttribute("made", new THREE.BufferAttribute(made, 4, true));
  const plain = new THREE.BufferGeometry(), kinds = [0, 1, 2].filter((k) => order.some((i) => rank(i) === k)); for (const k of ["position", "normal", "uv", "made", ...(kinds.includes(2) && g.getAttribute("blend") ? ["blend"] : [])]) plain.setAttribute(k, g.getAttribute(k)); const bare = sort(plain, kinds.map((k) => order.filter((i) => rank(i) === k)), kinds); plain.boundingSphere = g.boundingSphere;
  part.sets = { traits: sets.map((q) => T[q[0]]), plain, field, runs, bare } satisfies Joined; return part.sets as Joined;
}

export function worldMaterial(t: Trait, mood: Mood, light: Lightmaps, lit: boolean, sway: { value: number }, tiles: Tiles, pics: Pics): THREE.ShaderMaterial {
  const defines: Record<string, string | number> = { GLOW_MAPS: Math.ceil(light.glowMax.length / 3), ...pipe(), ...t.defines }, gm = [0, 1, 2].map((i) => new THREE.Vector3(...[0, 1, 2].map((k) => light.glowMax[i * 3 + k] ?? 0))); if (lit) defines.LIGHTMAP = ""; if (light.dir) defines.DIR = "";
  const own: Record<string, { value: unknown }> = {}; if (t.mix) { const f = t.mix.map((n) => SURFACES[n] ?? SURFACES.plaster); own.uTile = { value: new THREE.Vector3(f[0].size, f[1].size, f[2].size) }; if ("PUDDLES" in t.defines) own.uPuddles = mood.puddles; own.uS = { value: f.map((q, i) => new THREE.Vector4(tiles.at.get(t.mix![i]) ?? 0, q.sunk ? q.deep / q.size : 0, q.rough, q.vary)) }; }
  return new THREE.ShaderMaterial({
    name: t.mix ? t.key : `world ${t.key}`, defines, vertexShader: WORLD_V, fragmentShader: WORLD_F, alphaToCoverage: t.hole, side: "SWAY" in t.defines ? THREE.DoubleSide : THREE.FrontSide, uniformsGroups: [mood.parcel.group],
    uniforms: { ...mood.pics, ...own, uSway: sway, uTiles: { value: tiles.colour.texture }, uRelief: { value: tiles.relief.texture }, uPics: { value: pics.layers.texture }, uLights: { value: light.layers }, uLightMax: { value: light.max }, uGlowMax: { value: gm } },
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
