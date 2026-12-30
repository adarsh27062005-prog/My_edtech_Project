import * as THREE from "three";
import { AROUND, COMMON, LIVE, pipe, PIPE } from "./glsl";
import type { Mood } from "./paint";
import type { PlaceFile, V3 } from "./place";
import { LAYER, phase } from "./shadow";
import type { Pics, Tiles } from "./tiles";

// Everything that grows. The shapes come from art-source/3d/plants.py, one file for each kind of plant, near and far.
// A place says where they stand and how light it is there from six sides; moonlight and sunlight are worked out live,
// with the shadow the tree throws on itself, light shining through leaves, snow on boughs, and the wind.
// Grass and fallen leaves take the light of the ground they stand on.

/** As pack.py writes it. */
export type Growth = { kind: string; at: V3; ry: number; s: V3; near: boolean };
export type Tufts = { kind: string; n: number };

type Shape = { n: number; tris: number; groups: [string, number, number][]; pos: Float32Array; nor: Int8Array; uv: Float32Array; x: Uint8Array; index: Uint16Array | Uint32Array };
const shapes = new Map<string, Promise<Shape[]>>();
async function load(kind: string): Promise<Shape[]> {
  const r = await fetch(`/game/3d/plants/${kind}.plant`); if (!r.ok) throw new Error(`plant ${kind}: ${r.status}`); let raw = new Uint8Array(await r.arrayBuffer()); if (raw[0] === 0x1f && raw[1] === 0x8b) raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const h = new DataView(raw.buffer).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(8, 8 + h))), b = raw.subarray(8 + h);
  type Raw = { n: number; tris: number; lo: V3; span: V3; ulo: number[]; uspan: number[]; groups: [string, number, number][]; pos: number; uv: number; nor: number; x: number; index: number };
  return (head.kinds as Raw[]).map((p) => {
    const steps = (at: number, comps: number, count: number, each: (c: number, i: number, v: number) => void) => { const all = comps * count; for (let c = 0; c < comps; c++) { let v = 0; for (let i = 0; i < count; i++) { const k = c * count + i, z = b[at + k] | (b[at + all + k] << 8); v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & 65535; each(c, i, v); } } };
    const n = p.n, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), nor = new Int8Array(n * 4), x = new Uint8Array(n * 4), index = new Uint16Array(p.tris * 3); steps(p.pos, 3, n, (c, i, v) => { pos[i * 3 + c] = p.lo[c] + (v / 65535) * p.span[c]; }); steps(p.uv, 2, n, (c, i, v) => { uv[i * 2 + c] = p.ulo[c] + (v / 65535) * p.uspan[c]; }); steps(p.index, 1, p.tris * 3, (_, i, v) => { index[i] = v; });
    for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) nor[i * 4 + c] = (b[p.nor + c * n + i] << 24) >> 24; for (let c = 0; c < 4; c++) for (let i = 0; i < n; i++) x[i * 4 + c] = b[p.x + c * n + i]; return { n, tris: p.tris, groups: p.groups, pos, nor, uv, x, index };
  });
}
const shape = (k: string) => { let p = shapes.get(k); if (!p) { p = load(k); p.catch(() => shapes.delete(k)); shapes.set(k, p); } return p; };

/** Which picture dresses a plant: some have one for winter. The same rule is in kit.py. */
const picture = (name: string, snow: boolean) => (name === "leaf-fir-under" ? "leaf-fir" : snow && (name === "leaf-twig" || name === "leaf-fir") ? `${name}-snow` : name);
const kinds = (f: Pick<PlaceFile, "info">) => [...new Set([...(f.info.plants ?? []).map((p) => p.kind), ...(f.info.tufts ?? []).map((t) => t.kind)])];
/** What has to be on the graphics card before anything can grow here. */
export async function dressing(f: Pick<PlaceFile, "info">): Promise<{ tiles: string[]; pics: string[] }> {
  const snow = !!f.info.snowy, tiles = new Set<string>(), pics = new Set<string>(); for (const s of await Promise.all(kinds(f).map(shape))) for (const [m] of s[0].groups) if (m.startsWith("bark")) tiles.add(m); else pics.add(picture(m, snow)); return { tiles: [...tiles], pics: [...pics] };
}

/** How far the wind moves the tips (metres), and how fast they flutter. */
const BEND: Record<string, [sway: number, flutter: number, beat: number]> = { oak: [.10, .05, 1], ash: [.14, .06, 1.1], plane: [.11, .05, 1], lime: [.13, .06, 1.1], fir: [.10, .035, 1], rain: [.12, .08, 1.2], banyan: [.08, .07, 1.1], palm: [.34, .10, .9], boug: [.03, .05, 1.8], areca: [.03, .02, 1.3], bed: [.03, .03, 1.9], ivy: [.01, .02, 1.6], grass: [.07, .03, 1.9], dry: [.08, .03, 1.7], weed: [.04, .02, 1.8], litter: [0, 0, 1] };

const WIND = /* glsl */ `
attribute vec4 x; attribute float layer; uniform vec3 uBend; uniform float uBlow;
/** x: how far the wind moves this corner, its own beat, age, how open it is. */
vec3 blow(vec3 p, vec3 root){
  float t = uBlow * uBend.z, g = uWind * (.75 + .5 * sin(uBlow * .31 + root.x * .21 + root.z * .13) + .25 * sin(uBlow * .83 + root.z * .4)), a = .45 + .35 * sin(t * .95 + root.x * .37 + root.z * .21) + .20 * sin(t * 1.83 + root.x); float w = x.y * 6.2832;
  p.xz += vec2(.83, .56) * a * g * x.x * uBend.x * 2.4; p += vec3(sin(t * 2.3 + w * 3. + p.y), .6 * sin(t * 2.9 + w * 5. + p.x), cos(t * 2.1 + w * 4. + p.z)) * g * x.x * uBend.y * 2.; return p;
}`;

const VERT = /* glsl */ `
#include <common>
uniform highp sampler2D uPlaceLight; uniform float uLightMax; uniform vec3 uGlowMax[3]; invariant gl_Position;
${COMMON.slice(COMMON.indexOf("layout(std140)"), COMMON.indexOf("};") + 2)}
${WIND}
varying vec2 vUv; varying vec3 vP; centroid varying vec3 vN, vE, vBack, vLead; flat varying vec4 vX; flat varying float vLayer;
#ifdef TUFT
attribute vec4 base;
#if GLOW_MAPS > 0
attribute vec4 glow0;
#endif
#if GLOW_MAPS > 1
attribute vec4 glow1;
#endif
#if GLOW_MAPS > 2
attribute vec4 glow2;
#endif
#else
attribute float row;
vec3 six[6];
vec3 from(vec3 n){ vec3 s = n * n; return s.x * (n.x > 0. ? six[0] : six[1]) + s.y * (n.y > 0. ? six[2] : six[3]) + s.z * (n.z > 0. ? six[4] : six[5]); }
#endif
void main(){
  vUv = uv; vX = vec4(x.xy, x.z * 2. - 1.0039, x.w); vLayer = layer; mat3 M = mat3(instanceMatrix); vec3 root = instanceMatrix[3].xyz; vec4 p = instanceMatrix * vec4(position, 1.); p.xyz = blow(p.xyz, root); vP = p.xyz; vN = normalize(M * normal);
  #ifdef TUFT
  // The light of the ground reaches up into the blades; between them it gets darker towards the root.
  vec3 e = base.rgb * base.rgb * uLightMax;
  #if GLOW_MAPS > 0
  { vec3 g = glow0.rgb * glow0.rgb * uGlowMax[0]; e += g.r * uGlow[0] + g.g * uGlow[1] + g.b * uGlow[2]; }
  #endif
  #if GLOW_MAPS > 1
  { vec3 g = glow1.rgb * glow1.rgb * uGlowMax[1]; e += g.r * uGlow[3] + g.g * uGlow[4] + g.b * uGlow[5]; }
  #endif
  #if GLOW_MAPS > 2
  { vec3 g = glow2.rgb * glow2.rgb * uGlowMax[2]; e += g.r * uGlow[6] + g.g * uGlow[7] + g.b * uGlow[8]; }
  #endif
  vE = e * mix(.42, 1.05, x.x); vBack = e * .25; vLead = vec3(0.);
  #else
  int r = int(row + .5); float k = clamp(position.y * instanceMatrix[1].y / max(texelFetch(uPlaceLight, ivec2(0, r), 0).a, .1), 0., 1.);
  for (int i = 0; i < 6; i++) six[i] = mix(texelFetch(uPlaceLight, ivec2(i, r), 0).rgb, texelFetch(uPlaceLight, ivec2(i + 6, r), 0).rgb, k) + uFill;
  vec3 w = vec3(.3, .5, .2); vE = from(vN); vBack = from(-vN); vLead = vec3(dot(six[0] - six[1], w), dot(six[2] - six[3], w), dot(six[4] - six[5], w)) / max(.02, dot(six[0] + six[1] + six[2] + six[3] + six[4] + six[5], w) * .33);
  #endif
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

const FRAG = /* glsl */ `
${COMMON}
${LIVE}
${AROUND}
uniform sampler2DArray uTiles, uRelief, uPics; uniform vec3 uFar, uFarC; uniform float uSnow; varying vec2 vUv; varying vec3 vP; centroid varying vec3 vN, vE, vBack, vLead; flat varying vec4 vX; flat varying float vLayer;
#ifdef LIVE
uniform sampler2DShadow uStill; uniform mat4 uStillM; uniform float uStillOn;
/** What stands between this spot and the moon. */
float still(vec3 p){
  if (uStillOn < .5) return -1.; vec3 q = (uStillM * vec4(p, 1.)).xyz; if (max(abs(q.x - .5), abs(q.y - .5)) > .5 || q.z > 1.) return 1.; float s = 0., px = 1.5 / float(textureSize(uStill, 0).x);
  for (int k = 0; k < 6; k++) { float r = sqrt((float(k) + .5) / 6.), t = float(k) * 2.39996; s += textureGrad(uStill, vec3(q.xy + vec2(cos(t), sin(t)) * r * px, q.z - .0008), vec2(0), vec2(0)); } return s / 6.;
}
#endif
void main(){
  vec3 eye = cameraPosition - vP; float dist = length(eye), alpha = 1., rough, open_ = vX.w, cav = .5; vec3 V = eye / dist, N = normalize(vN), n = N, t;
  #ifdef LEAF
  vec4 q = texture(uPics, vec3(vUv, vLayer)); vec2 ts = vUv * vec2(textureSize(uPics, 0).xy), tx = dFdx(ts), ty = dFdy(ts); q.a *= 1. + max(0., .5 * log2(max(dot(tx, tx), dot(ty, ty)))) * .22; alpha = (q.a - .45) / max(fwidth(q.a), 1e-3) + .5; if (alpha < .02) discard; alpha = clamp(alpha, 0., 1.); t = q.rgb; rough = .46;
  // No two sprays have quite the same green; old leaves turn brown.
  float age = max(vX.z, 0.); t *= .84 + .32 * fract(vX.y * 7.3); t = mix(t, dot(t, vec3(.3, .5, .2)) * vec3(1.75, 1.08, .52), age * .85);
  #else
  vec2 ax = dFdx(vUv), ay = dFdy(vUv); vec3 a = dFdx(vP), b = dFdy(vP), e = cross(b, N), f = cross(N, a), T = e * ax.x + f * ay.x, B = e * ax.y + f * ay.y; float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); vec4 r = textureGrad(uRelief, vec3(vUv, vLayer), ax, ay); vec2 l2 = (r.xy * 2. - 1.) * 1.3; n = normalize(T * k * l2.x + B * k * l2.y + N * sqrt(max(.05, 1. - dot(l2, l2)))); cav = r.z;
  t = textureGrad(uTiles, vec3(vUv, vLayer), ax, ay).rgb; rough = .86; if (vX.z < -.05) t = mix(t, dot(t, vec3(.3, .5, .2)) * vec3(.95, 1.5, .42), -vX.z);
  // Snow stays where the bark lies flat enough, and is blown against one side of the trunk.
  if (uSnow > 0.) { float w = noise(vP.xy * 5.) * .5 + noise(vP.zy * 13.) * .3 + noise(vP.xz * 23.) * .2, s = smoothstep(.30, .52, n.y * .85 + max(0., dot(n, normalize(vec3(-.7, .2, .55)))) * .48 + (w - .5) * .75 + (r.a - .5) * .22) * uSnow; t = mix(t, vec3(.80, .86, .95), s); rough = mix(rough, .62, s); cav = mix(cav, .5, s); }
  #endif
  if (uRain > .5) { t *= mix(.66, .86, float(uSnow > 0.)); rough *= .55; }
  #ifdef LIVE
  #ifndef LEAF
  open_ *= mix(1., open(), .7);
  #endif
  #endif
  float ao = open_ * mix(1., clamp(cav * 2., 0., 1.), .5); vec3 E = vE * ao * clamp(1. + dot(n - N, vLead), .25, 2.);
  #ifdef LEAF
  E += vBack * ao * .32;
  #endif
  vec3 c = t * (E + torch(vP, n));
  // The moon or the sun, with the tree's own shadow. Leaves let some of it through.
  if (uFarC.r + uFarC.g + uFarC.b > 0.) {
    float s = -1.;
    #ifdef LIVE
    if (uLive > .1) s = still(vP + N * .04);
    #endif
    if (s < 0.) s = smoothstep(.35, 1., vX.w); float l = dot(n, uFar);
    #ifdef TUFT
    s = 0.;
    #endif
    #ifdef LEAF
    float through = max(-l, 0.) * .45 + .12 + pow(max(dot(-V, uFar), 0.), 4.) * .9; c += uFarC * s * (t * (max(l, 0.) * .85 + .1) + t * t * vec3(1.5, 1.7, .7) * through);
    #else
    c += uFarC * s * t * max(l, 0.);
    #endif
    #ifndef DIRECT
    c += uFarC * s * glint(n, V, uFar, max(rough, .22)) * 3.1416 * .04;
    #endif
  }
  #ifndef DIRECT
  { vec3 R = reflect(-V, n); vec2 m = mirrored(rough, max(dot(n, V), .02)); c += around(vP, R, rough) * (.04 * m.x + m.y) * ao * clamp(dot(vE, vec3(.3, .5, .2)) / max(uEnvLum, .01) * 1.1 + .06, 0., 1.5) * .8; }
  #endif
  gl_FragColor = vec4(finish(c, dist, vP.y), alpha);
}`;

const DARK_V = /* glsl */ `
invariant gl_Position; ${COMMON.slice(COMMON.indexOf("layout(std140)"), COMMON.indexOf("};") + 2)}
${WIND}
varying vec3 vW, vNr; varying vec2 vUv; flat varying float vLayer;
void main(){ vUv = uv; vLayer = layer; vec4 p = instanceMatrix * vec4(position, 1.); p.xyz = blow(p.xyz, instanceMatrix[3].xyz); vW = p.xyz; vNr = mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`;
const DARK_F = /* glsl */ `
precision highp sampler2DArray; uniform sampler2DArray uPics; varying vec3 vW, vNr; varying vec2 vUv; uniform vec4 uPhase; flat varying float vLayer;
void main(){
  #ifdef LEAF
  vec2 ts = vUv * vec2(textureSize(uPics, 0).xy), tx = dFdx(ts), ty = dFdy(ts); if (texture(uPics, vec3(vUv, vLayer)).a * (1. + max(0., .5 * log2(max(dot(tx, tx), dot(ty, ty)))) * .3) < .3) discard;
  #endif
  if (uPhase.w < .5) { vec3 n = normalize(mat3(viewMatrix) * vNr); if (n.z < 0.) n = -n; gl_FragColor = vec4(n * .5 + .5, 1.); } else gl_FragColor = vec4(uPhase.w < 1.5 ? distance(vW, uPhase.xyz) : gl_FragCoord.z * uPhase.x, 1., 0., 1.);
}`;

export class Plants {
  readonly group = new THREE.Group(); private light: THREE.DataTexture | null = null; private far = { value: new THREE.Vector3(0, 1, 0) }; private farC = { value: new THREE.Color(0, 0, 0) }; private materials: THREE.Material[] = []; private time = { value: 0 }; private was = "";
  private constructor(private f: PlaceFile) {}

  static async make(f: PlaceFile, mood: Mood, tiles: Tiles, pics: Pics, tier: "high" | "mid" | "low"): Promise<Plants | null> {
    const list = f.info.plants ?? [], tufts = f.info.tufts ?? []; if (!list.length && !tufts.length) return null; const P = new Plants(f), got = new Map(await Promise.all(kinds(f).map(async (k) => [k, await shape(k)] as const))), snow = !!f.info.snowy, glows = Math.ceil(f.light.glow.length / 3);
    const sun = f.info.lamps?.find((l) => l.kind === "sun"); if (sun) { P.far.value.set(-sun.aim[0], -sun.aim[1], -sun.aim[2]).normalize(); const e = sun.power / Math.PI; P.farC.value.setRGB(sun.color[0] * e, sun.color[1] * e, sun.color[2] * e); }
    const n = list.length; if (n) { P.light = new THREE.DataTexture(new Float32Array(12 * n * 4), 12, n, THREE.RGBAFormat, THREE.FloatType); P.light.needsUpdate = true; }
    const gm = [0, 1, 2].map((i) => new THREE.Vector3(...[0, 1, 2].map((k) => f.light.glow[i * 3 + k] ?? 0))), still: Record<string, THREE.IUniform> = PIPE.live ? { uStill: mood.still.d, uStillM: mood.still.m, uStillOn: mood.still.on } : {};
    const paint = (leaf: boolean, tuft: boolean, bend: THREE.Vector3) => { const m = new THREE.ShaderMaterial({ name: leaf ? "leaves" : "bark", vertexShader: VERT, fragmentShader: FRAG, side: leaf ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: leaf, uniformsGroups: [mood.parcel.group], defines: { ...pipe(), GLOW_MAPS: glows, ...(leaf ? { LEAF: "" } : {}), ...(tuft ? { TUFT: "" } : {}) }, uniforms: { ...mood.pics, ...still, uTiles: { value: tiles.colour.texture }, uRelief: { value: tiles.relief.texture }, uPics: { value: pics.layers.texture }, uPlaceLight: { value: P.light }, uLightMax: { value: f.light.max }, uGlowMax: { value: gm }, uFar: P.far, uFarC: P.farC, uSnow: { value: snow ? 1 : 0 }, uBend: { value: bend }, uBlow: P.time } }); P.materials.push(m); return m; };
    const dark = (leaf: boolean, bend: THREE.Vector3) => { const m = new THREE.ShaderMaterial({ name: "plant depth", vertexShader: DARK_V, fragmentShader: DARK_F, side: THREE.DoubleSide, blending: THREE.NoBlending, uniformsGroups: [mood.parcel.group], defines: leaf ? { LEAF: "" } : {}, uniforms: { uPhase: phase, uPics: { value: pics.layers.texture }, uBend: { value: bend }, uBlow: P.time } }); P.materials.push(m); return m; };
    const geometry = (kind: string, near: boolean) => {
      const s = got.get(kind)![near ? 0 : 1], g = new THREE.BufferGeometry(), layer = new Uint8Array(s.n); g.setAttribute("position", new THREE.BufferAttribute(s.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(s.nor, 4, true)); g.setAttribute("uv", new THREE.BufferAttribute(s.uv, 2)); g.setAttribute("x", new THREE.BufferAttribute(s.x, 4, true)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); const sorted = [...s.groups].sort((a, b) => Number(b[0].startsWith("bark")) - Number(a[0].startsWith("bark"))), index = new Uint16Array(s.tris * 3); let at = 0, solid = 0;
      for (const [m, from, count] of sorted) { const bark = m.startsWith("bark"), l = (bark ? tiles.at.get(m) : pics.at.get(picture(m, snow))) ?? 0; for (let i = 0; i < count; i++) { const v = s.index[from + i]; index[at + i] = v; layer[v] = l; } at += count; if (bark) solid = at; }
      g.setIndex(new THREE.BufferAttribute(index, 1)); g.setAttribute("layer", new THREE.BufferAttribute(layer, 1)); if (solid) g.addGroup(0, solid, 0); if (at > solid) g.addGroup(solid, at - solid, 1); return g;
    };
    const dress = (kind: string, tuft: boolean) => { const bend = new THREE.Vector3(...(BEND[kind] ?? [.05, .03, 1])); return { paint: [paint(false, tuft, bend), paint(true, tuft, bend)], dark: tier !== "low" && !tuft ? [dark(false, bend), dark(true, bend)] : null }; };
    const place = (g: THREE.BufferGeometry, looks: ReturnType<typeof dress>, many: number, tuft: boolean, matrix: (i: number, m: THREE.Matrix4) => void) => {
      const m = new THREE.InstancedMesh(g, looks.paint, many), M = new THREE.Matrix4(); for (let i = 0; i < many; i++) { matrix(i, M); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.boundingSphere!.radius += 1; m.layers.enable(tuft ? 1 : LAYER.look); if (tuft) m.layers.set(1); P.group.add(m);
      if (looks.dark) { const d = new THREE.InstancedMesh(g, looks.dark, many); d.instanceMatrix = m.instanceMatrix; d.boundingSphere = m.boundingSphere; d.layers.set(LAYER.depth); d.layers.enable(LAYER.still); P.group.add(d); } return m;
    };
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    for (const near of [true, false]) for (const kind of new Set(list.map((p) => p.kind))) {
      const mine = list.map((p, i) => ({ p, i })).filter(({ p }) => p.kind === kind && (p.near && tier !== "low") === near); if (!mine.length) continue; const all = geometry(kind, near), looks = dress(kind, false);
      // Each tree by itself, so that those behind the camera cost nothing. They share their shape and their materials.
      for (const { p, i } of mine) { const g = new THREE.BufferGeometry(); for (const n in all.attributes) g.setAttribute(n, all.attributes[n]); g.setIndex(all.index); for (const { start, count, materialIndex } of all.groups) g.addGroup(start, count, materialIndex); g.setAttribute("row", new THREE.InstancedBufferAttribute(new Float32Array([i]), 1)); place(g, looks, 1, false, (_, M) => M.compose(v.set(...p.at), q.setFromAxisAngle(up, (p.ry * Math.PI) / 180), s3.set(...p.s))); }
    }
    const T = f.tufts; if (T) { let from = 0; for (const { kind, n: all } of tufts) { const first = from; from += all; const many = Math.ceil(all * (tier === "high" ? 1 : tier === "mid" ? .55 : .3)); if (!many) continue; const g = geometry(kind, tier === "high"), pick = (i: number) => first + Math.floor((i * all) / many), byte = (a: Uint8Array, w: number, o: number) => { const b = new Uint8Array(many * 4); for (let i = 0; i < many; i++) for (let c = 0; c < 3; c++) if (o + c < w) b[i * 4 + c] = a[pick(i) * w + o + c]; return new THREE.InstancedBufferAttribute(b, 4, true); };
      g.setAttribute("base", byte(T.base, 3, 0)); for (let k = 0; k < glows; k++) g.setAttribute(`glow${k}`, byte(T.glow!, f.light.glow.length, k * 3)); place(g, dress(kind, true), many, true, (i, M) => { const k = pick(i); M.compose(v.set(T.at[k * 3], T.at[k * 3 + 1], T.at[k * 3 + 2]), q.setFromAxisAngle(up, (T.turn[k * 2] / 256) * Math.PI * 2), s3.setScalar((T.turn[k * 2 + 1] / 255) * 2)); }); } }
    return P;
  }
  /** Lamps change, the wind blows. */
  tick(time: number, levels: readonly THREE.Color[]) {
    this.time.value = time; const f = this.f, L = f.plantLight, t = this.light; if (!L || !t) return; const key = levels.map((c) => `${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)}`).join(";"); if (key === this.was && this.was !== "") return; this.was = key || "-";
    const d = t.image.data as unknown as Float32Array, m = f.light.max / 65025, G = f.light.glow; for (let i = 0; i < d.length / 4; i++) { let r = L.base[i * 3] ** 2 * m, g = L.base[i * 3 + 1] ** 2 * m, b = L.base[i * 3 + 2] ** 2 * m; if (L.glow) for (let k = 0; k < G.length; k++) { const v = (L.glow[i * G.length + k] ** 2 / 65025) * G[k], c = levels[k]; r += v * c.r; g += v * c.g; b += v * c.b; } d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = L.top[Math.floor(i / 12)]; } t.needsUpdate = true;
  }
  dispose() { this.light?.dispose(); this.group.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh) { m.geometry.dispose(); m.dispose(); } }); for (const m of this.materials) m.dispose(); }
}
