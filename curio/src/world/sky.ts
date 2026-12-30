import * as THREE from "three";
import { PIPE, pipe, COMMON, QUAD } from "./glsl";
import { texture, type Mood } from "./paint";
import type { PlaceInfo, V3 } from "./place";

// The sky of every outdoor place. Clouds are real volumes: a layer of the air some hundred metres thick, walked
// through step by step and lit by the moon or the sun. That is far too much work to do afresh for every picture, so a
// whole sky is painted a narrow strip a frame into a map of the dome; two finished skies are moved by the wind and
// melted into each other. Stars, the moon, the sun, the painted far land and open water with waves are drawn at full
// sharpness on top. Weak devices keep the painted sky (paint.ts).

/** What a sky looks like. Colours are linear light. */
export type SkyLook = {
  /** Clear sky at the horizon, half way up and overhead, and how soon one turns into the next. */ low: V3; mid: V3; high: V3; rise: [number, number];
  /** Moon or sun: how high it stands (degrees), how wide it is, its own light, the glow round it, and the band of light it leaves on the horizon. */ up: number; wide: number; disc: V3; halo: V3; band: V3; moon?: boolean;
  /** Clouds: how much of the sky, how patchy, height of their underside and how deep they are (km), how dense, how frayed. */ cover: number; patchy: number; base: number; deep: number; mass: number; fray: number;
  /** Light on them: from the moon or sun, from the sky above, from the ground; how far one sees (km). */ key: V3; top: V3; under: V3; far: number;
  /** Thin ice clouds high up; stars; the Milky Way; wind (km a second). */ ice: number; stars: number; milk?: number; wind: [number, number]; storm?: boolean;
  /** The far land: its picture, its horizon and upper edge (0..1 of the painting), how often it goes round, which part of it lies under the moon or sun, how much haze lies on it, how light it is. */ land: { pic: string; line: number; top: number; round: number; at: number; haze: number; light: number };
  /** Open country under the horizon, for places seen from high up: its colour, and how far one sees (m). */ plain?: { tone: V3; far: number };
  /** Open water under the horizon: metres below the eye, height of the waves, its own colour, how much foam. */ sea?: { down: number; high: number; deep: V3; foam: number; far: number };
};

export const SKIES: Record<string, SkyLook> = {
  "sky-village": { low: [.105, .16, .315], mid: [.030, .058, .165], high: [.0045, .015, .072], rise: [5, 1.6], up: 17, wide: 1.6, disc: [.86, .94, 1.05], halo: [.27, .36, .55], band: [.03, .04, .06], moon: true, cover: 0.62, patchy: .75, base: .95, deep: .6, mass: 12, fray: 0.58, key: [.40, .54, .80], top: [.014, .030, .085], under: [.026, .040, .085], far: 22, ice: 0.1, stars: 1.0, wind: [.0075, .003], land: { pic: "land-village", line: .875, top: .84, round: 4, at: .7, haze: .35, light: 1 } },
  "sky-london": { low: [.40, .33, .27], mid: [.21, .21, .21], high: [.09, .11, .14], rise: [6, 2], up: 9, wide: 1.2, disc: [5, 3, 1.4], halo: [1.1, .62, .30], band: [.50, .26, .10], cover: 1.22, patchy: 0.7, base: .75, deep: 0.5, mass: 10, fray: 0.5, key: [1.25, .72, .38], top: [.22, .24, .28], under: [.085, .085, .092], far: 13, ice: 0, stars: 0, wind: [.006, -.002], land: { pic: "land-london", line: .875, top: .68, round: 4, at: .33, haze: .55, light: 1 } },
  "sky-bombay": { low: [.03, .055, .125], mid: [.010, .030, .10], high: [.002, .009, .045], rise: [5, 1.8], up: 15, wide: 1.5, disc: [1.0, 1.1, 1.25], halo: [.16, .23, .38], band: [.02, .03, .045], moon: true, cover: 1.0, patchy: 0.85, base: 0.75, deep: 1.3, mass: 11, fray: 0.55, key: [.28, .38, .60], top: [.007, .015, .042], under: [.030, .023, .023], far: 20, ice: 0, stars: 0.25, wind: [.012, .005], storm: true, land: { pic: "land-bombay", line: .742, top: .68, round: 4, at: .60, haze: .22, light: 1 }, sea: { down: 17, high: 1, deep: [.004, .018, .036], foam: .5, far: 900 } },
  "sky-dawn": { low: [.74, .27, .075], mid: [.52, .195, .16], high: [.115, .13, .33], rise: [4.2, 2.4], up: 6.5, wide: 1.3, disc: [16, 9, 3.4], halo: [1.0, .46, .15], band: [.50, .20, .03], cover: .44, patchy: .9, base: 2.0, deep: .45, mass: 9, fray: 0.6, key: [1.5, .62, .24], top: [.17, .14, .27], under: [.27, .115, .11], far: 34, ice: 0.6, stars: 0, wind: [.007, .004], land: { pic: "land-dawn", line: .895, top: .74, round: 4, at: .60, haze: .30, light: 1.05 }, sea: { down: 5, high: .55, deep: [.05, .075, .085], foam: .15, far: 700 } },
  "sky-mela": { low: [.050, .046, .080], mid: [.015, .023, .060], high: [.004, .008, .026], rise: [6, 1.6], up: 31, wide: 1.4, disc: [1.2, 1.2, 1.15], halo: [.22, .25, .36], band: [.050, .028, .014], moon: true, cover: .36, patchy: .9, base: 1.8, deep: .5, mass: 9, fray: 0.6, key: [.32, .37, .50], top: [.015, .021, .044], under: [.055, .036, .030], far: 26, ice: 0.32, stars: .8, milk: 1, wind: [.005, .003], land: { pic: "land-mela", line: .93, top: .70, round: 4, at: .4, haze: .25, light: 1 }, plain: { tone: [.058, .070, .040], far: 420 } },
};

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`, CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/** A block of cloud stuff that repeats in every direction. r: billows, g: puffs, b: small puffs, a: slow changes. */
const STUFF = /* glsl */ `
precision highp float; varying vec2 vUv; uniform float uZ;
vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float puffs(vec3 p, float f){ p *= f; vec3 i = floor(p), u = p - i; float m = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 o = vec3(x, y, z), q = o + h3(mod(i + o, f) + f * 7.) - u; m = min(m, dot(q, q)); } return clamp(1. - sqrt(m), 0., 1.); }
float wave(vec3 p, float f){ p *= f; vec3 i = floor(p), u = p - i, w = u * u * u * (u * (u * 6. - 15.) + 10.); float r = 0.;
  for (int k = 0; k < 8; k++) { vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2), g = h3(mod(i + o, f) + f * 3.) * 2. - 1.; vec3 b = mix(1. - w, w, o); r += dot(g, u - o) * b.x * b.y * b.z; } return r; }
void main(){ vec3 p = vec3(vUv, uZ);
  float w = (wave(p, 4.) + wave(p, 8.) * .5 + wave(p, 16.) * .25 + wave(p, 32.) * .125) * .62 + .5, a = puffs(p, 4.) * .625 + puffs(p, 8.) * .25 + puffs(p, 16.) * .125, b = puffs(p, 8.) * .55 + puffs(p, 16.) * .3 + puffs(p, 32.) * .15, slow = (wave(p, 2.) + wave(p, 4.) * .5 + wave(p, 8.) * .25) * .8 + .5;
  gl_FragColor = clamp(vec4(mix(a, 1., w) * .5 + a * .5, a, b, slow), 0., 1.); gl_FragColor.r = clamp((w - (1. - a)) / a * .6 + a * .4, 0., 1.); }`;

/** The clear sky behind everything, and the way the dome is laid out on its map: more room near the horizon. */
const CLEAR = /* glsl */ `
uniform vec3 uLow, uMid, uHigh, uSun, uHalo, uBand; uniform vec2 uRise;
vec3 clear_(vec3 d){
  float y = max(d.y, 0.), m = clamp(dot(d, uSun) * .5 + .5, 0., 1.); vec3 c = mix(uLow, uMid, 1. - exp(-y * uRise.x)); c = mix(c, uHigh, 1. - exp(-y * y * uRise.y - y * .35));
  return c + uBand * exp(-y * 8.) * m * m * (.35 + .65 * m * m) + uHalo * (pow(m, 14.) * .10 + pow(m, 90.) * .16 + pow(m, 900.) * .24);
}
vec2 lay(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + .5, sqrt(max(d.y, 0.))); }`;

/** Clouds: the light they send this way (rgb) and how much of what lies behind them they let through (a). */
const CLOUDS = /* glsl */ `
precision highp float; precision highp sampler3D; varying vec2 vUv; uniform sampler3D tStuff; uniform vec4 uForm, uGone, uMass; uniform vec3 uKey, uTop, uUnder; ${CLEAR}
const float R = 900.;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
/** How far off the shell at height h is in a direction that climbs by y. */
float shell(float y, float h){ float b = R * y; return (2. * R * h + h * h) / (b + sqrt(b * b + 2. * R * h + h * h)); }
float stuff(vec3 p, float h, float lod, bool fine){
  vec3 q = p + vec3(uGone.x, 0., uGone.y); float slow = textureLod(tStuff, vec3(q.xz * .031, .37 + uGone.z * .05).xzy, 0.).a, cover = uForm.x + (slow - .5) * uForm.y * 1.6; if (cover < .02) return 0.;
  vec4 n = textureLod(tStuff, q * vec3(.115, .17, .115) + vec3(0., uGone.z * .11, 0.), lod); float body = smoothstep(0., .14, h) * (1. - smoothstep(.35 + .3 * slow, 1., h)), d = clamp((n.r * body - (1. - cover)) / max(cover, .05), 0., 1.) * min(1., body * 5.); if (d <= 0. || !fine) return d;
  float f = textureLod(tStuff, q * .62 + vec3(uGone.z * .3, n.g * .12, 0.), lod + .5).b; f = mix(1. - f, f, clamp(h * 4., 0., 1.)); return clamp((d - f * uMass.y) / (1. - f * uMass.y), 0., 1.);
}
float hg(float c, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5); }
void main(){
  float y = vUv.y * vUv.y, az = (vUv.x - .5) * 6.2831853, s = sqrt(max(0., 1. - y * y)); vec3 d = vec3(sin(az) * s, y, -cos(az) * s); float a = shell(y, uForm.z), b = shell(y, uForm.z + uForm.w), st = (b - a) / float(STEPS), t = a + st * (.25 + .5 * ign(gl_FragCoord.xy)), T = 1., first = -1.; vec3 L = vec3(0);
  float c = dot(d, uSun), lod = clamp(log2(st / .1), 0., 3.), p1 = min(hg(c, .80), 14.) * .45 + hg(c, .25) * .55, p2 = hg(c, .45), p3 = hg(c, .15);
  for (int i = 0; i < STEPS; i++) {
    vec3 p = d * t; float h = (p.y + t * t / (2. * R) - uForm.z) / uForm.w, m = stuff(p, h, lod, true);
    if (m > .002) {
      if (first < 0.) first = t; float o = 0., l = uForm.w * .07; vec3 q = p; for (int k = 0; k < 5; k++) { q += uSun * l; float hh = h + (q.y - p.y) / uForm.w; if (hh > 1.) break; o += stuff(q, hh, lod + float(k) * .5, k < 2) * l; l *= 1.9; }
      o *= uMass.x; vec3 e = uKey * (exp(-o) * p1 + .42 * exp(-o * .36) * p2 + .13 * exp(-o * .11) * p3) * (1. - .55 * exp(-m * 5.)) + mix(uUnder, uTop, smoothstep(0., .9, h)) * (.5 + .7 * h) * (1. - .45 * m);
      float k = exp(-m * uMass.x * st); L += e * (T * (1. - k)); T *= k; if (T < .012) { T = 0.; break; } }
    t += st; }
  // Far clouds melt into the haze, and into nothing at the edge of the world.
  float f = first < 0. ? 0. : exp(-pow(first / uGone.w, 2.)); L *= f; T = 1. - (1. - T) * f;
  // Ice, much higher: threads drawn out by the wind.
  if (uMass.z > 0.) { float r = shell(y, 7.5); vec2 q = (d.xz * r + uGone.xy * 1.6) * .021, w = vec2(q.x * .32 + q.y * .1, q.y * 1.5 - q.x * .5); float n = textureLod(tStuff, vec3(w, .62 + uGone.z * .02), 0.).a, v = textureLod(tStuff, vec3(w * 2.7 + n * .25, .21), 0.).a * .5 + textureLod(tStuff, vec3(w * 7.1 + n * .4, .83), 0.).a * .28, q2 = smoothstep(.40, .92, n * .62 + v) * uMass.z * .55 * exp(-pow(r / (uGone.w * 3.2), 2.));
    L += T * q2 * (uKey * (.30 + .10 * min(hg(c, .7), 9.)) + uTop * .8); T *= 1. - q2; }
  gl_FragColor = vec4(L, T);
}`;

const DOME = /* glsl */ `${COMMON}
varying vec3 vD; uniform sampler2D tOld, tNew, tLand; uniform highp sampler3D tStuff; uniform vec4 uMelt, uDrift, uDisc3, uFlash; uniform vec3 uDisc; uniform vec4 uLand, uLand2; uniform vec3 uStars; ${CLEAR}
vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
/** The clouds, moved on by the wind since each of the two skies was painted. */
vec4 over(vec3 d){
  if (d.y < .001) d.y = .001; float r = uDrift.w / (d.y + .05); vec3 p = d * r, a = vec3(p.x - uDrift.x * uMelt.y, p.y, p.z - uDrift.y * uMelt.y), b = vec3(p.x - uDrift.x * uMelt.z, p.y, p.z - uDrift.y * uMelt.z);
  return mix(textureLod(tOld, lay(normalize(a)), 0.), textureLod(tNew, lay(normalize(b)), 0.), uMelt.x);
}
float stars(vec3 d, float n, float size){ vec3 q = d * n, i = floor(q), r = h3(i); if (r.x > .16) return 0.; vec3 s = normalize(i + .25 + .5 * h3(i + 9.1)); float a = length(d - s) / size, b = pow(r.y, 11.) * 2.2 + pow(r.y, 2.) * .07; return b * exp(-a * a) * (.78 + .22 * sin(uTime * (1.5 + r.z * 4.) + r.z * 60.)); }
vec3 night(vec3 d){
  float px = uStars.z, k = smoothstep(.01, .30, d.y); vec3 c = vec3(0); float a = stars(d, 46., px * .66) * 3.2, b = stars(d.zxy, 90., px * .6) * 1.2; c += a * mix(vec3(1., .82, .62), vec3(.72, .85, 1.25), hash(floor(d.xz * 46.))) + b * vec3(.85, .92, 1.1);
  // The Milky Way: a band of light with dark lanes of dust in it.
  if (uStars.y > 0.) { vec3 ax = normalize(vec3(.62, .38, -.68)); float m = dot(d, ax), g = exp(-m * m * 20.); if (g > .01) { float n = textureLod(tStuff, d * .55, 0.).a * .55 + textureLod(tStuff, d * 1.9, 0.).a * .30 + textureLod(tStuff, d * 5.3, 0.).b * .28, dust = smoothstep(.46, .66, textureLod(tStuff, d * .8 + .4, 0.).a * .7 + textureLod(tStuff, d * 3.1, 0.).a * .32) * exp(-m * m * 120.);
    c += uStars.y * g * smoothstep(.34, .95, n + g * .22) * (1. - .8 * dust) * vec3(.052, .050, .085) + stars(d.yzx, 170., px * .62) * g * uStars.y * 1.2; } }
  return c * k * uStars.x;
}
vec4 disc(vec3 d){
  float c = dot(d, uSun), w = uDisc3.x; if (c < 1. - w * w * 1.2) return vec4(0); vec3 x = normalize(cross(vec3(0, 1, 0), uSun)), y = cross(uSun, x); vec2 q = vec2(dot(d, x), dot(d, y)) / w; float r = length(q), e = 1. - smoothstep(1. - uStars.z / w, 1. + uStars.z / w, r); if (e <= 0.) return vec4(0);
  if (uDisc3.y < .5) return vec4(uDisc, e); float z = sqrt(max(0., 1. - r * r)); vec2 p = q * (1.35 - .35 * z) * 1.5 + 4.3; float sea = smoothstep(.42, .60, textureLod(tStuff, vec3(p * .115, .3), 0.).a * .75 + textureLod(tStuff, vec3(p * .36, .7), 0.).a * .25), pit = noise(p * 9.) * .5 + noise(p * 19.) * .5; return vec4(uDisc * (1. - .5 * sea) * (.84 + .24 * pit) * (.7 + .3 * z), e);
}
vec3 whole(vec3 d){ vec4 k = over(d); vec3 c = clear_(d); if (uStars.x > 0. && k.a > .03) c += night(d); vec4 m_ = disc(d); c = mix(c, m_.rgb, m_.a); if (uFlash.w > 0.) { float m = max(0., dot(d, uFlash.xyz)); k.rgb += (1. - k.a) * uFlash.w * (pow(m, 60.) * .9 + pow(m, 9.) * .16) * vec3(.62, .75, 1.15); } return c * k.a + k.rgb; }
#ifdef SEA
uniform vec4 uSea; uniform vec3 uDeep; uniform float uSeaFar;
vec3 sea(vec3 d){
  float down = uSea.x + cameraPosition.y, t = down / max(-d.y, 1e-4); vec2 p = cameraPosition.xz + d.xz * t, dir = normalize(d.xz); float foot = t * uStars.z, far_ = foot / max(-d.y, .004), f = .16, w = 1., amp = 0., sum = 0., lost = 0., hh = 0., time = uTime * 1.1; vec2 s = vec2(0), q = p; float an = .6;
  // Waves of many lengths and directions, sharp on top; those too small to be seen from here only make the water rougher.
  for (int i = 0; i < 15; i++) { vec2 v = vec2(cos(an), sin(an)); float x = dot(v, q) * f + time * (sqrt(f * 9.8) * .62), e = exp(sin(x) - 1.), g = e * cos(x), l = foot * (1. - abs(dot(v, dir))) + far_ * abs(dot(v, dir)), see = exp(-l * l * f * f * .35); s += v * g * w * f * see * uSea.y; hh += e * w * see; lost += w * w * f * f * (1. - see) * .16 * uSea.y * uSea.y; amp += w; q -= v * g * w * .35; w *= .80; f *= 1.31; an += 2.39996 * .62; }
  hh /= amp; vec3 n = normalize(vec3(-s.x, 1., -s.y)), v = -d; float nv = max(dot(n, v), .0), rough = sqrt(clamp(lost + .0022, 0., .20)); nv = max(nv, rough * .35); vec3 r = reflect(d, n); r.y = abs(r.y) + rough * .22; r = normalize(r); float F = .02 + .98 * pow(1. - nv, 5.) * (1. - .55 * rough);
  vec4 k = over(r); vec3 up = clear_(r) * k.a + k.rgb; vec3 l = uSun, H = normalize(v + l); float a2 = rough * rough * rough * rough + 4e-5, nh = max(dot(n, H), 0.), D = a2 / (3.14159 * pow(nh * nh * (a2 - 1.) + 1., 2.)), open = over(l).a, G = min(D * .25 / max(nv * .6 + .1, .1), 260.);
  vec3 c = mix(uDeep * (.7 + .9 * hh), up, F) + uDisc * uDisc3.z * G * (.02 + .98 * pow(1. - max(dot(v, H), 0.), 5.)) * (.15 + .85 * open);
  // White tops, torn by the wind.
  float foam = smoothstep(.60 - uSea.z * .14, .80, hh + (noise(p * 1.7 + time * .4) - .5) * .28) * smoothstep(.35, .75, noise(p * .11 - time * .06)) * exp(-t / 160.); c = mix(c, (clear_(vec3(0, 1, 0)) + uHalo * .22 + uFog * .5) * .9, foam * uSea.z);
  return c;
}
#endif
#ifdef PLAIN
uniform vec4 uPlain;
/** Fields down there, each with a tone of its own, hedges between them, and far off the lamps of a village. */
vec3 plain(vec3 d, vec3 haze){
  float t = max(cameraPosition.y, .5) / max(-d.y, 1e-4), wide = t * uStars.z, deep = wide / max(-d.y, .01), near = 1. - smoothstep(1.5, 14., deep); vec2 dir = normalize(d.xz), p = cameraPosition.xz + d.xz * t;
  vec2 q = vec2(p.x * .94 - p.y * .34, p.x * .34 + p.y * .94); q += (vec2(noise(q * .012), noise(q * .012 + 7.)) - .5) * 46.; vec2 s = vec2(78., 44.); q.x += hash(vec2(floor(q.y / s.y), 4.7)) * 60.; vec2 i = floor(q / s), f = (q / s - i) * s; float h = hash(i), k = hash(i + 3.1), edge = min(min(f.x, s.x - f.x), min(f.y, s.y - f.y));
  vec3 c = uPlain.rgb * (.62 + .70 * h) * mix(vec3(.88, 1.04, 1.02), vec3(1.22, 1., .74), k); c *= mix(1., .72 + .56 * (noise(p * .9) * .6 + noise(p * .23) * .4), near); if (h > .55) c *= mix(1., .86 + .28 * smoothstep(.2, .8, abs(fract(f.y * .45) - .5) * 2.), 1. - smoothstep(.3, 1.6, deep));
  c *= 1. - .62 * (1. - smoothstep(1.2 + noise(q * .31) * 2.6, 3.4 + deep * .4 + noise(q * .31) * 2.6, edge)) / (1. + deep * .12); c = mix(c, haze, 1. - exp(-t / uPlain.a));
  vec2 g = floor(p / 37.), e = (g + .2 + .6 * vec2(hash(g + 1.7), hash(g + 5.3))) * 37. - p; float a = dot(e, dir) / max(deep, .1), b = dot(e, vec2(-dir.y, dir.x)) / max(wide, .1); if (t > 100. && hash(g + 9.) > .84) c += vec3(1., .56, .20) * (.7 + .3 * sin(uTime * (1.3 + h) + h * 40.)) * exp(-(a * a + b * b) * .30) * exp(-t / 700.) * 1.8;
  return c;
}
#endif
void main(){
  vec3 d = normalize(vD), flat_ = normalize(vec3(d.x, .012, d.z)), haze = mix(uFog, clear_(flat_), .5), c; float y = d.y;
  if (y > -.004) { c = whole(d); c = mix(haze, c, smoothstep(-.004, .075, y) * .75 + .25); } else c = haze;
  #ifdef PLAIN
  if (y < 0.) c = plain(d, haze);
  #endif
  #ifdef SEA
  if (y < 0.) { float t = (uSea.x + cameraPosition.y) / max(-y, 1e-4); c = mix(sea(d), haze, 1. - exp(-t / uSeaFar)); }
  #endif
  // The far land, painted, in its haze.
  float up = asin(clamp(y, -1., 1.)), v = (up - uLand.x) / (uLand.y - uLand.x);
  if (v < 1.) { float a = atan(d.x, -d.z), x = (a - uLand.z) * uLand.w + uLand2.x, u = 1. - abs(mod(x, 2.) - 1.); vec4 g = textureGrad(tLand, vec2(u, clamp(v, .004, .996)), vec2(uStars.z * uLand.w, 0.), vec2(0., uStars.z / (uLand.y - uLand.x))); vec3 q = g.rgb * uLand2.z, lamp = max(q - .16, 0.) * step(1.25, q.r / max(q.b, .02)); q = mix(q, haze, uLand2.y) + lamp * uLand2.w; 
    #ifdef PLAIN
    g.a *= smoothstep(.0, .22, v); // its foot melts into the fields
    #else
    q = mix(q, haze, smoothstep(.12, -.06, v));
    #endif
    c = mix(c, q, g.a); }
  #if !defined(SEA) && !defined(PLAIN)
  c *= mix(1., .10, smoothstep(-.06, -.30, y)); // under the world: dark ground, should a gap ever show
  #endif
  gl_FragColor = vec4(finish(c, 0., 0.), 1.);
}`;

type U = Record<string, { value: unknown }>;
const vec = (v: V3) => new THREE.Vector3(...v);

/** The block of cloud stuff is made once and shared by all skies of a page. */
const made = new WeakMap<THREE.WebGLRenderer, { t: THREE.WebGL3DRenderTarget; ready: Promise<unknown> }>();
function stuff(r: THREE.WebGLRenderer) {
  const old = made.get(r); if (old) return old; const n = 64, t = new THREE.WebGL3DRenderTarget(n, n, n, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }); const x = t.texture; x.wrapS = x.wrapT = x.wrapR = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({ name: "cloud-stuff", vertexShader: VERT, fragmentShader: STUFF, uniforms: { uZ: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending }), s = new THREE.Scene(), q = new THREE.Mesh(QUAD, m); q.frustumCulled = false; s.add(q);
  const fill = () => { if (r.getContext().isContextLost()) return; for (let i = 0; i < n; i++) { x.generateMipmaps = i === n - 1; m.uniforms.uZ.value = (i + .5) / n; r.setRenderTarget(t, i); r.render(s, CAM); } r.setRenderTarget(null); m.dispose(); };
  const now = { t, ready: r.compileAsync(s, CAM).then(fill, fill) }; made.set(r, now); return now;
}

export class Sky {
  readonly dome: THREE.Mesh; private scene = new THREE.Scene(); private paint: THREE.ShaderMaterial; private maps: THREE.WebGLRenderTarget[]; private at = [0, 1, 2].map((k) => k * Sky.TERM); private done = 0; private u: U; private c: U; private w: number; private h: number; private t0 = 0; private ready: Promise<unknown>; private bolt = 8; private still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Seconds from one painted sky to the next. */ static readonly TERM = 5;
  /** sun: direction to the moon or sun of the place, as its light has it. */
  constructor(private r: THREE.WebGLRenderer, mood: Mood, readonly look: SkyLook, sun: V3, rich: boolean) {
    const L = look, cloud = stuff(r), e = (L.up * Math.PI) / 180, a = Math.atan2(sun[0], -sun[2]), S = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)), clear: U = { uLow: { value: vec(L.low) }, uMid: { value: vec(L.mid) }, uHigh: { value: vec(L.high) }, uSun: { value: S }, uHalo: { value: vec(L.halo) }, uBand: { value: vec(L.band) }, uRise: { value: new THREE.Vector2(...L.rise) } };
    this.w = rich ? 2048 : 1024; this.h = rich ? 512 : 256; this.maps = [0, 1, 2].map(() => { const t = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }); t.texture.wrapS = THREE.RepeatWrapping; t.scissorTest = true; return t; });
    this.c = { ...clear, tStuff: { value: cloud.t.texture }, uForm: { value: new THREE.Vector4(L.cover, L.patchy, L.base, L.deep) }, uGone: { value: new THREE.Vector4(0, 0, 0, L.far) }, uMass: { value: new THREE.Vector4(L.mass, L.fray, L.ice, 0) }, uKey: { value: vec(L.key) }, uTop: { value: vec(L.top) }, uUnder: { value: vec(L.under) } };
    this.paint = new THREE.ShaderMaterial({ name: "clouds", vertexShader: VERT, fragmentShader: CLOUDS, uniforms: this.c, defines: { STEPS: rich ? 72 : 44 }, depthTest: false, depthWrite: false, blending: THREE.NoBlending }); const q = new THREE.Mesh(QUAD, this.paint); q.frustumCulled = false; this.scene.add(q); this.ready = Promise.all([cloud.ready, r.compileAsync(this.scene, CAM).catch(() => undefined)]);
    const l = L.land, round = (2 * Math.PI) / l.round, tall = .5625 * round, land = texture(`tex/${l.pic}`, false), sea = L.sea;
    this.u = { ...mood.pics, ...clear, tOld: { value: null }, tNew: { value: null }, tLand: { value: land }, tStuff: this.c.tStuff, uMelt: { value: new THREE.Vector4() }, uDrift: { value: new THREE.Vector4(L.wind[0], L.wind[1], 0, L.base + L.deep * .35) }, uDisc: { value: vec(L.disc) }, uDisc3: { value: new THREE.Vector4((L.wide * Math.PI) / 180, L.moon ? 1 : 0, L.moon ? .055 : .02, 0) }, uFlash: { value: new THREE.Vector4(0, .3, -1, 0) }, uStars: { value: new THREE.Vector3(L.stars, L.milk ?? 0, .0012) },
      uLand: { value: new THREE.Vector4(-(1 - l.line) * tall, (l.line - l.top) * tall, a, 1 / round) }, uLand2: { value: new THREE.Vector4(l.at, l.haze, l.light, .8) }, ...(sea ? { uSea: { value: new THREE.Vector4(sea.down, sea.high, sea.foam, 0) }, uDeep: { value: vec(sea.deep) }, uSeaFar: { value: sea.far } } : {}), ...(L.plain ? { uPlain: { value: new THREE.Vector4(...L.plain.tone, L.plain.far) } } : {}) };
    const m = new THREE.ShaderMaterial({ name: "sky", side: THREE.BackSide, depthWrite: false, defines: { ...pipe(), ...(sea ? { SEA: "" } : {}), ...(L.plain ? { PLAIN: "" } : {}) }, uniformsGroups: [mood.parcel.group], uniforms: this.u as Record<string, THREE.IUniform>, fragmentShader: DOME,
      vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), m); this.dome.frustumCulled = false; this.dome.renderOrder = 5;
  }
  /** Clouds as they are at a moment, from one column of the map to another. */
  private draw(k: number, time: number, from: number, to: number) { const g = this.c.uGone.value as THREE.Vector4, W = this.look.wind, t = this.maps[k]; g.x = -W[0] * time; g.y = -W[1] * time; g.z = time * .012; t.scissor.set(from, 0, to - from, this.h); this.r.setRenderTarget(t); this.r.render(this.scene, CAM); this.r.setRenderTarget(null); }
  /** Before the place is seen: two whole skies, in pieces, so that no single one keeps the graphics card for long. */
  async open() {
    await this.ready; const n = 16; for (const k of [0, 1]) for (let i = 0; i < n; i++) this.draw(k, this.at[k], (this.w / n) * i, (this.w / n) * (i + 1));
  }
  /** From this moment on its time passes. */
  start(time: number) { this.t0 = time; this.show(time); }
  private show(time: number) {
    const T = time - this.t0, m = this.u.uMelt.value as THREE.Vector4, x = Math.min(1, Math.max(0, (T - this.at[0]) / Sky.TERM)); m.set(x * x * (3 - 2 * x), T - this.at[0], T - this.at[1], 0); this.u.tOld.value = this.maps[0].texture; this.u.tNew.value = this.maps[1].texture;
  }
  /** Every frame: a strip more of the next sky. px: how wide a point of the screen is, in radians. */
  tick(time: number, dt: number, px: number) {
    const C = Sky.TERM; let T = time - this.t0; (this.u.uStars.value as THREE.Vector3).z = Math.max(.0006, px); if (T > this.at[2]) { this.t0 = time - this.at[1]; T = this.at[1]; }
    // The two on show belong to the moments before and after this one; the third is ready by the time it is needed.
    if (T >= this.at[1]) { if (this.done < this.w) this.draw(2, this.at[2], this.done, this.w); this.maps.push(this.maps.shift()!); this.at = [this.at[1], this.at[2], this.at[2] + C]; this.done = 0; }
    const want = Math.min(this.w, Math.ceil(((T - this.at[0]) / (C * .8)) * this.w)); if (want > this.done) { this.draw(2, this.at[2], this.done, want); this.done = want; } this.show(time);
    if (this.look.storm && !this.still) { const f = this.u.uFlash.value as THREE.Vector4; this.bolt -= dt; if (this.bolt < 0) { const a = Math.random() * 6.283, e = .12 + Math.random() * .25; f.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e), 0); this.bolt = 9 + Math.random() * 16; this.lit = .9; this.force = .35 + Math.random() * .5; } this.lit = Math.max(0, this.lit - dt); const q = .9 - this.lit; f.w = this.lit > 0 ? this.force * (Math.exp(-((q - .1) ** 2) / .003) * .6 + Math.exp(-((q - .46) ** 2) / .008)) : 0; }
  }
  private lit = 0; private force = 0;
  dispose() { for (const t of this.maps) t.dispose(); this.paint.dispose(); (this.dome.material as THREE.Material).dispose(); this.dome.geometry.dispose(); }
}
/** Where the light of a place comes from, as long as its file does not say so itself. */
const AIMS: Record<string, V3> = { village: [-.45, -1, -.35], gate: [-.4, -1, -.35], rooftop: [.45, -1, .3], mela: [.45, -1, -.35], getaway: [-1, -.42, -.32], "london-street": [1, -.36, -.5], "burnt-house": [.9, -.4, -.55] };
/** The living sky of a place, or nothing where the machine or the place has none. */
export function skyOf(r: THREE.WebGLRenderer, mood: Mood, info: PlaceInfo, rich: boolean): Sky | null {
  const L = info.sky?.pic ? SKIES[info.sky.pic] : null; if (!L || PIPE.direct) return null; const a = info.lamps?.find((l) => l.kind === "sun")?.aim ?? AIMS[info.name] ?? [-.5, -1, -.3]; return new Sky(r, mood, L, [-a[0], -a[1], -a[2]], rich);
}
