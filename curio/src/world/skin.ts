import { LIDS_GRID } from "./lids";
import * as THREE from "three";
import type { Floor } from "./floor";
import { AROUND, COMMON, LIVE, PIPE, pipe } from "./glsl";
import type { Mood } from "./paint";
import { reach, Walls, weigh, type Lamp } from "./shadow";

// How light falls on people. The place knows how light it is at every spot, from six sides. The two lamps that
// count most there are taken out of that soft light again and shine for themselves: with a bright and a dark
// side, highlights, and the shadow an arm throws on a coat. A second picture of everybody says what they are
// made of (matter.py): light soaks into skin, runs along hair, lies flat on cloth and shines on leather.

export type SkinLight = {
  uCube: { value: THREE.Vector3[] }; uFade: { value: number }; uTintBody: { value: THREE.Color }; uGhost: { value: number }; uBlink: { value: number }; /** Where the closed lids belong, the eyeballs under them, and which cell of the picture of lids is theirs. */ uEyes: { value: THREE.Vector4[] }; uBalls: { value: THREE.Vector4[] }; uLid: { value: number }; uMouth: { value: THREE.Vector4 }; uTalk: { value: number };
  /** Two lamps: where each hangs and the square of how far that is (0: from very far, then it is a direction), and its light right here with the number of its live shadow. */ uKey: { value: THREE.Vector4[] }; uKeyC: { value: THREE.Vector4[] }; /** Half as wide as each lamp is: a window gives a broad, soft highlight, a candle a small one. */ uKeyS: { value: number[] };
};
export const skinLight = (): SkinLight => ({
  uCube: { value: Array.from({ length: 6 }, () => new THREE.Vector3(.5, .5, .5)) }, uFade: { value: 1 }, uTintBody: { value: new THREE.Color(1, 1, 1) }, uGhost: { value: 0 }, uBlink: { value: 0 },
  uEyes: { value: [new THREE.Vector4(-9, -9, 1, 1), new THREE.Vector4(-9, -9, 1, 1)] }, uBalls: { value: [new THREE.Vector4(-9, -9, 1, 1), new THREE.Vector4(-9, -9, 1, 1)] }, uLid: { value: 0 }, uMouth: { value: new THREE.Vector4(-1, -1, 1, 1) }, uTalk: { value: 0 },
  uKey: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0)] }, uKeyC: { value: [new THREE.Vector4(0, 0, 0, -1), new THREE.Vector4(0, 0, 0, -1)] }, uKeyS: { value: [.05, .05] },
});

/** Everybody's closed eyelids in one picture: colour, and in its alpha the moment at which the edge of the lid comes past (lids.py). */
export const shut: { value: THREE.Texture | null } = { value: null };

/** All of the above in one row of numbers, as the shader below reads it: one parcel for each body instead of a dozen letters, every time it is drawn. */
export const OWN_F = /* glsl */ `uniform vec4 uOwn[16];
#define uCube(i) uOwn[i].xyz
#define uFade uOwn[0].w
#define uGhost uOwn[1].w
#define uBlink uOwn[2].w
#define uTalk uOwn[3].w
#define uKeyS(i) uOwn[4 + (i)].w
#define uKey(i) uOwn[6 + (i)]
#define uKeyC(i) uOwn[8 + (i)]
#define uEyes(i) uOwn[10 + (i)]
#define uMouth uOwn[12]
#define uTintBody uOwn[13].xyz
#define uLid uOwn[13].w
#define uBalls(i) uOwn[14 + (i)]
`;
export function parcelOf(L: SkinLight, o: Float32Array) {
  for (let i = 0; i < 6; i++) { const c = L.uCube.value[i], k = i * 4; o[k] = c.x; o[k + 1] = c.y; o[k + 2] = c.z; } o[3] = L.uFade.value; o[7] = L.uGhost.value; o[11] = L.uBlink.value; o[15] = L.uTalk.value; o[19] = L.uKeyS.value[0]; o[23] = L.uKeyS.value[1];
  for (let i = 0; i < 2; i++) { L.uKey.value[i].toArray(o, 24 + i * 4); L.uKeyC.value[i].toArray(o, 32 + i * 4); L.uEyes.value[i].toArray(o, 40 + i * 4); L.uBalls.value[i].toArray(o, 56 + i * 4); } L.uMouth.value.toArray(o, 48); const t = L.uTintBody.value; o[52] = t.r; o[53] = t.g; o[54] = t.b; o[55] = L.uLid.value;
}

/** What the stage knows about the lamps of the place that is open. */
export type Lit = { lamps: Lamp[]; floor: Floor | null; /** Brightness of a light group. */ level: (g: string | undefined) => number; /** Its colour. */ tone: (g: string | undefined) => THREE.Color | null; /** Which live shadow picture shows this lamp, or -1. */ slot: (lamp: number) => number; /** The place's own shadow in moonlight is known everywhere. */ still: boolean };

const lum = (v: { x: number; y: number; z: number }) => v.x * .3 + v.y * .5 + v.z * .2;
/** Picks somebody's two lamps and takes their share out of the soft light. */
export class Keys {
  private power: number[] = []; private walls = new Walls(); private slots = [{ lamp: -1, on: 0 }, { lamp: -1, on: 0 }]; private wait = 0; private soft = Array.from({ length: 6 }, () => new THREE.Vector3()); private from: Lamp[] | null = null;
  update(light: SkinLight, cube: THREE.Vector3[], at: THREE.Vector3, dt: number, W: Lit, now: boolean) {
    const k = now || this.from !== W.lamps ? 1 : 1 - Math.exp(-9 * dt), C = light.uCube.value; if (this.from !== W.lamps) { this.from = W.lamps; this.wait = 0; for (const s of this.slots) { s.lamp = -1; s.on = 0; } now = true; }
    this.soft.forEach((v, i) => { v.lerp(cube[i], k); C[i].copy(v); }); if (!W.lamps.length) { for (const c of light.uKeyC.value) c.set(0, 0, 0, -1); return; }
    if ((this.wait -= dt) <= 0) { this.wait = .22; weigh(W.lamps, at, W.floor, W.level, this.power, this.walls); }
    const P = this.power, held = this.slots.map((s) => s.lamp); let a = -1, b = -1; const v = (i: number) => (i < 0 ? .004 : P[i] * (held.includes(i) ? 1.2 : 1)); for (let i = 0; i < P.length; i++) if (v(i) > v(a)) { b = a; a = i; } else if (v(i) > v(b)) b = i;
    this.slots.forEach((s, n) => {
      const stays = s.lamp >= 0 && (s.lamp === a || s.lamp === b); s.on = stays ? Math.min(1, s.on + (now ? 1 : dt * 3.5)) : Math.max(0, s.on - (now ? 1 : dt * 3.5)); const other = this.slots[1 - n].lamp; if (s.on <= 0) { s.lamp = a >= 0 && other !== a ? a : b >= 0 && other !== b ? b : -1; if (now && s.lamp >= 0) s.on = 1; }
      const K = light.uKey.value[n], c = light.uKeyC.value[n]; if (s.lamp < 0 || s.on <= 0) { c.set(0, 0, 0, -1); return; } const l = W.lamps[s.lamp], far = l.kind === "sun"; light.uKeyS.value[n] = l.kind === "area" && l.area ? Math.sqrt(l.area[0] * l.area[1]) * .55 : Math.max(.03, l.size * .5); const y = at.y + 1.05, d = far ? new THREE.Vector3(-l.aim[0], -l.aim[1], -l.aim[2]) : new THREE.Vector3(l.at[0] - at.x, l.at[1] - y, l.at[2] - at.z), r2 = Math.max(.12, d.lengthSq()); if (far) { d.normalize(); K.set(d.x, d.y, d.z, 0); } else { K.set(l.at[0], l.at[1], l.at[2], r2); d.normalize(); }
      const e = reach(l, at.x, y, at.z), tone = W.tone(l.group), E = new THREE.Vector3((tone?.r ?? l.color[0]) * e, (tone?.g ?? l.color[1]) * e, (tone?.b ?? l.color[2]) * e), all = lum(E); if (all < 1e-4) { c.set(0, 0, 0, -1); return; }
      // How much of the lamp gets here at all is written in the soft light: a side it should light, but does not, lies in shade.
      let seen = 1; const face = [d.x, -d.x, d.y, -d.y, d.z, -d.z]; for (let i = 0; i < 6; i++) if (face[i] > .32) seen = Math.min(seen, lum(C[i]) / (all * face[i])); seen = Math.max(0, seen);
      const share = seen * s.on; for (let i = 0; i < 6; i++) { const f = face[i]; if (f <= 0) continue; const q = C[i]; q.x = Math.max(q.x * .10, q.x - E.x * share * f); q.y = Math.max(q.y * .10, q.y - E.y * share * f); q.z = Math.max(q.z * .10, q.z - E.z * share * f); }
      const give = far && W.still ? s.on : share; c.set(E.x * give, E.y * give, E.z * give, W.slot(s.lamp));
    });
  }
}

const SKIN_V = /* glsl */ `
#include <skinning_pars_vertex>
varying vec2 vUv; varying vec3 vP; centroid varying vec3 vN;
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
precision highp sampler2DShadow;
#define OWN
${COMMON}
${LIVE}
#ifndef DIRECT
${AROUND}
#endif
uniform sampler2D map, uMade, uLids; ${OWN_F}#ifdef LIVE
uniform sampler2DShadow uStill; uniform sampler2D uBare; uniform mat4 uStillM; uniform float uStillOn;
/** What the house and the trees leave of the moonlight here. */
float still(vec3 p){
  if (uStillOn < .5) return 1.; vec3 q = (uStillM * vec4(p, 1.)).xyz; if (max(abs(q.x - .5), abs(q.y - .5)) > .5 || q.z > 1.) return 1.; float s = 0., px = 1.7 / float(textureSize(uStill, 0).x);
  for (int k = 0; k < 12; k++) { float r = sqrt((float(k) + .5) / 12.), t = float(k) * 2.39996; s += textureGrad(uStill, vec3(q.xy + vec2(cos(t), sin(t)) * r * px, q.z - .0012), vec2(0), vec2(0)); } return s / 12.;
}
#endif
varying vec2 vUv; varying vec3 vP; centroid varying vec3 vN;
/** A wide lamp close by smears its highlight. */
float broad(float rough, float wide){ return sqrt(min(rough * rough + wide, 1.)); }
vec3 side(vec3 n){ vec3 s = n * n; return s.x * (n.x > 0. ? uCube(0) : uCube(1)) + s.y * (n.y > 0. ? uCube(2) : uCube(3)) + s.z * (n.z > 0. ? uCube(4) : uCube(5)); }
float grey(vec2 uv){ return dot(texture2D(map, uv).rgb, vec3(.3, .55, .15)); }
#ifdef LIVE
/** Somebody nobody can see: the room behind them, bent by their body as by a pane of old glass that never stands quite still, each colour a little differently. */
vec3 glass(vec3 n, float slant, float dist){
  vec2 at = gl_FragCoord.xy * uView.zw; vec3 m = mat3(viewMatrix) * n; float t = uTime, a = noise(vP.xy * 5. + vec2(t * .25, -t * .8)) * .65 + noise(vP.xy * 13. - vec2(0., t * 1.1)) * .35, b = noise(vP.zy * 5. + vec2(t * .3, -t * .7)) * .65 + noise(vP.zy * 13. + vec2(t * .4, -t)) * .35;
  vec2 bend = (-m.xy * (.30 + .70 * slant) * .16 + (vec2(a, b) - .5) * .045) * min(1.4, 1.7 / dist) * vec2(uView.y * uView.z, 1.);
  return vec3(textureLod(uBare, at + bend * .88, 0.).r, textureLod(uBare, at + bend, 0.).g, textureLod(uBare, at + bend * 1.14, 0.).b);
}
#endif
void main(){
  float dist = distance(vP, cameraPosition);
  vec2 uv = vUv, ball = vec2(0); float lid = 0., lash = 0., eye = 0.; vec3 cover = vec3(0);
  for (int i = 0; i < 2; i++) {
    vec4 b = uBalls(i); vec2 p = (uv - b.xy) / b.zw; if (max(abs(p.x), abs(p.y)) < 1.1) { ball = p * .42; eye = 1.; }
    // A lid comes down: its own skin, its edge with the lashes, and the ball under it.
    if (uBlink > .01) { vec4 e = uEyes(i); vec2 q = (uv - e.xy) / e.zw; if (max(abs(q.x), abs(q.y)) < 1.) {
      float c = uLid + float(i); vec4 l = textureLod(uLids, (vec2(mod(c, ${LIDS_GRID.cols}.), floor(c / ${LIDS_GRID.cols}. + .001)) + clamp(q * .5 + .5, .006, .994)) / vec2(${LIDS_GRID.cols}., ${LIDS_GRID.rows}.), 0.); float m = (l.a - .35) * 3.077 - .5;
      lid = smoothstep(-.03, .03, uBlink - m) * smoothstep(-.5, -.3, m); lash = smoothstep(.15, .02, abs(m - uBlink + .02)) * smoothstep(.765, .59, abs(q.x)); cover = l.rgb; vec2 d = q * vec2(1.3, 1.5); ball = mix(ball, d * max(1. - dot(d, d), 0.) * .8, lid);
    } }
  }
  vec3 t = mix(mix(texture2D(map, uv).rgb, cover, lid) * uTintBody, vec3(.011, .005, .003), lash * .88);
  vec3 made = mix(texture2D(uMade, uv).rgb, vec3(1., .5, 0.), lid); float skin = made.r, rough = made.g, hair = made.b; eye *= smoothstep(.3, .1, rough);
  if (uTalk > .01) { vec2 q = (vUv - uMouth.xy) / uMouth.zw; q.y = (q.y - uTalk * .5) / max(uTalk, .05); float m = 1. - smoothstep(.75, 1., length(q)); t = mix(t, mix(vec3(.05, .012, .012), vec3(.32, .06, .06), smoothstep(-.1, .9, q.y)), m); skin *= 1. - m; hair *= 1. - m; rough = mix(rough, .35, m); }
  t = mix(t, vec3(dot(t, vec3(.3, .55, .15))) * vec3(1.05, 1., .95), skin * .16);
  float outer = gl_FrontFacing ? 1. : .40; vec3 g = normalize(vN) * (gl_FrontFacing ? 1. : -1.), n = g, v = normalize(cameraPosition - vP); float cloth = (1. - skin) * (1. - hair) * (1. - eye) * smoothstep(.55, .8, rough);
  #ifdef LIVE
  { float k = 1. - uGhost; skin *= k; hair *= k; cloth *= k; eye *= k; rough = mix(.17, rough, k); }
  #endif
  #ifndef DIRECT
  // The painter's folds, seams and wrinkles stand out a little, cloth shows its threads and the eye is a ball.
  float near = 1. - smoothstep(6., 15., dist); if (near > 0.) {
    vec3 px = dFdx(vP), py = dFdy(vP); vec2 ux = dFdx(vUv), uy = dFdy(vUv), one = 1. / vec2(textureSize(map, 0)); float step_ = max(1., 1.3 * one.x / max(max(length(ux), length(uy)), 1e-6)), h0 = grey(uv), hx = grey(uv + ux * step_) - h0, hy = grey(uv + uy * step_) - h0;
    vec3 a = cross(py, g), b = cross(g, px); float det = dot(px, a), turn = sign(det), deep = mix(mix(.0075, .0022, skin), .006, hair) * (1. - max(eye, lid)) * near / step_; vec3 bump = clamp(turn * (hx * a + hy * b) * deep / max(abs(det), 1e-9), -1.2, 1.2);
    float way = sign(ux.x * uy.y - ux.y * uy.x); vec3 T = normalize(px * uy.y - py * ux.y) * way, B = normalize(py * ux.x - px * uy.x) * way; vec2 w = vUv * 4700.; float fine = 1. - smoothstep(.35, .95, max(length(ux), length(uy)) * 1500.); if (fine > 0. && cloth > .1) { vec2 s = sin(w), c = cos(w); bump += (T * c.x * s.y + B * s.x * c.y) * .20 * fine * cloth; t *= 1. + s.x * s.y * .10 * fine * cloth; }
    n = normalize(g - bump + (T * ball.x + B * ball.y) * max(eye, lid));
  }
  // Rain on their shoulders.
  if (uRain > .5) { float wet = smoothstep(.05, .9, g.y) * (1. - hair * .3); t *= 1. - .30 * wet * (1. - skin); rough = mix(rough, .34, wet * .55); }
  #endif
  float open_ = 1.;
  #ifdef LIVE
  open_ = open();
  #endif
  // A person has to read against the scenery: a little lift in the shadows.
  vec3 all = (uCube(0) + uCube(1) + uCube(2) + uCube(4) + uCube(5)) * .2; for (int i = 0; i < 2; i++) all += uKeyC(i).rgb * .16; vec3 soft = max(side(n) * 1.18, all * .42) + all * .10; soft = mix(soft, max(side(g) * 1.18, all * .5) + all * .10, skin * vec3(.6, .3, .2));
  float nv = max(dot(n, v), .02), slant = 1. - max(dot(g, v), 0.); soft *= mix(vec3(1.), mix(vec3(open_), pow(vec3(open_), vec3(.7, 1., 1.1)), skin), .85);
  vec3 lit = soft, shine = vec3(0); float f0 = mix(mix(mix(.022, .045, smoothstep(.6, .4, rough)), .028, skin), .032, eye);
  vec3 down = normalize(vec3(0., -1., 0.) + g * g.y + vec3(1e-4)); float strand = grey(uv) - .12;
  for (int i = 0; i < 2; i++) {
    vec3 c = uKeyC(i).rgb; if (c.r + c.g + c.b <= 0.) continue; vec4 K = uKey(i); vec3 l = K.w > 0. ? K.xyz - vP : K.xyz; float r2 = dot(l, l), wide = K.w > 0. ? min(uKeyS(i) * inversesqrt(r2) * .5, .5) : .01; l /= sqrt(r2); if (K.w > 0.) c *= min(K.w / r2, 2.6);
    float s = 1.;
    #ifdef CAST
    if (uKeyC(i).a > -.5) s = shade(int(uKeyC(i).a + .5), vP, g * 1.6);
    #endif
    #ifdef LIVE
    if (K.w <= 0.) s *= still(vP + g * .05);
    #endif
    float gl = dot(g, l); vec3 w = skin * vec3(.34, .18, .12) + vec3(hair * .22 + cloth * .06), d = clamp((dot(n, l) + w) / ((1. + w) * (1. + w)), 0., 1.); vec3 S = mix(vec3(s), pow(vec3(max(s, 0.)), vec3(.62, .95, 1.12)), skin); lit += c * d * S;
    float face = s * smoothstep(0., .14, gl);
    #ifndef DIRECT
    vec3 hv = normalize(l + v), T1 = normalize(down + n * (.10 + clamp(strand, -.1, .16) * .7)), T2 = normalize(down + n * (-.16 + clamp(strand, -.1, .16) * .5)); float a1 = dot(T1, hv), a2 = dot(T2, hv);
    float round_ = max(dot(g, hv), 0.); round_ *= round_ * round_; vec3 run = (vec3(.026 * pow(max(1. - a1 * a1, 0.), 60.)) + t * .45 * pow(max(1. - a2 * a2, 0.), 14.)) * round_ * round_; float spot = glint(n, v, l, broad(max(mix(rough, .56, skin * .7), .10), wide)) * (f0 + (1. - f0) * pow(1. - max(dot(hv, v), 0.), 5.)); if (skin > .01) spot += skin * .16 * glint(g, v, l, broad(.36, wide)) * f0;
    shine += c * 3.14159 * face * mix(vec3(spot), run * max(gl, 0.), hair);
    // Wool and cotton catch the light at their edge.
    lit += c * cloth * s * pow(slant, 3.) * (.35 + .65 * clamp(gl + .4, 0., 1.)) * .55;
    #endif
  }
  #ifdef DIRECT
  float rim = pow(slant, 3.2); vec3 c = (t * (lit + torch(vP, n)) + rim * (.35 + .65 * max(n.y, 0.)) * all * vec3(.55, .68, .95) * .45 * step(.5, outer)) * outer;
  #else
  lit += cloth * pow(slant, 3.) * all * .5; vec3 hand = torch(vP, n); lit += hand; float rim = pow(slant, 3.2);
  vec2 e = mirrored(rough, nv); vec3 r = reflect(-v, n); shine += around(vP, r, rough) * (f0 * e.x + e.y * (1. - hair * .85)) * open_ * (1. - hair * .5) * (1. - cloth * .6) * mix(1., .35, smoothstep(.15, -.35, r.y)) + hand * .06 * (1. - rough);
  vec3 c = (t * lit + shine + rim * (.35 + .65 * max(n.y, 0.)) * all * vec3(.55, .68, .95) * .22 * step(.5, outer)) * outer;
  #endif
  #ifndef LIVE
  if (uGhost > 0.) { float w = noise(vP.xy * 7. + uTime * .9) * .5 + noise(vP.zy * 15. - uTime * 1.3) * .5; c = mix(c, vec3(.62, .8, 1.) * (.15 + rim * 1.3 + smoothstep(.58, .8, w) * .14), uGhost); }
  #endif
  #ifdef LIVE
  c = finish(c, dist, vP.y);
  if (uGhost > 0.) { float w = noise(vP.xy * 3.1 + vec2(uTime * .22, -uTime * .5)) * .6 + noise(vP.zy * 7.3 - uTime * .4) * .4, vein = smoothstep(.030, 0., abs(w - .5)) * (.25 + .75 * slant); vec3 cool = vec3(.50, .78, 1.) * (dot(all, vec3(.3, .5, .2)) * .6 + .026);
    c = mix(c, glass(normalize(mix(g, n, .5)), slant, dist) * mix(vec3(1.), vec3(.74, .86, .94), .25 + .75 * slant) + shine * outer + cool * (rim * 1.5 + pow(slant, 1.4) * .22 + vein * .55), smoothstep(0., 1., uGhost)); }
  gl_FragColor = vec4(c, uFade);
  #else
  gl_FragColor = vec4(finish(c, dist, vP.y), uFade * (uGhost > 0. ? mix(1., clamp(.07 + rim * .85, 0., .75), uGhost) : 1.));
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

export function skinMaterial(map: THREE.Texture, made: THREE.Texture, mood: Mood, own: Float32Array): THREE.ShaderMaterial {
  const still: Record<string, THREE.IUniform> = PIPE.live ? { uStill: mood.still.d, uStillM: mood.still.m, uStillOn: mood.still.on, uBare: mood.bare } : {};
  return new THREE.ShaderMaterial({ name: "person", defines: pipe(), vertexShader: SKIN_V, fragmentShader: SKIN_F, side: THREE.DoubleSide, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, ...still, uOwn: { value: own }, map: { value: map }, uMade: { value: made }, uLids: shut } });
}
/** Drawn just before somebody who is see-through: it only notes how near their nearest surface is, so that their far side never shows through them. */
export function frontOf(skin: THREE.ShaderMaterial): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ name: "front", defines: pipe(), vertexShader: SKIN_V, fragmentShader: "void main(){ gl_FragColor = vec4(0.); }", side: THREE.DoubleSide, transparent: true, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4, uniforms: skin.uniforms });
}
/** A flat shadow on the ground, for machines without live shadows. */
export function shadowMaterial(mood: Mood, light: SkinLight, toLight: { value: THREE.Vector3 }, strength: { value: number }, drop: { value: number } = { value: 0 }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: "shadow", transparent: true, depthWrite: false, defines: pipe(), vertexShader: SHADOW_V, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, uFade: light.uFade, uGhost: light.uGhost, uToLight: toLight, uStrength: strength, uDrop: drop },
    fragmentShader: /* glsl */ `${COMMON} uniform float uStrength, uFade, uGhost; varying float vH; varying vec3 vP; void main(){ float d = distance(vP, cameraPosition); gl_FragColor = vec4(uFog * .10, uStrength * uFade * (1. - uGhost * .8) * (1. - smoothstep(uFogAt.x, uFogAt.y * .7, d))); }`,
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
}
