import * as THREE from "three";
import { FLUTTER, SLOTS } from "./glsl";
import type { Mood } from "./paint";
import type { Floor } from "./floor";
import type { V2, V3 } from "./place";

// Live shadows of people and moving things. The place itself has its light and shadow baked in, so only the
// two strongest lamps near the player are drawn from: once a frame each looks at the people from where it hangs.

/** A lamp as the bake knew it (kit.py writes them out with the place). */
export type Lamp = { at: V3; color: V3; power: number; size: number; kind: "point" | "spot" | "area" | "sun"; angle?: number; area?: V2; aim: V3; group?: string };

/** Which cameras see what, besides the ordinary picture (0) and things without a mirror image (1). look: what belongs into reflections of the place. */
export const LAYER = { depth: 2, caster: 3, still: 4, look: 5 } as const;

const PI2 = Math.PI * Math.PI;
/** How strongly a lamp lights something that faces it at p: the same number the bake would give. */
export function reach(l: Lamp, x: number, y: number, z: number): number {
  if (l.kind === "sun") return l.power / Math.PI; const dx = x - l.at[0], dy = y - l.at[1], dz = z - l.at[2], r2 = Math.max(.09, dx * dx + dy * dy + dz * dz), r = Math.sqrt(r2), c = (dx * l.aim[0] + dy * l.aim[1] + dz * l.aim[2]) / r / (Math.hypot(...l.aim) || 1);
  if (l.kind === "area") return (l.power * Math.max(0, c)) / (PI2 * r2); let k = 1; if (l.kind === "spot") { const half = ((l.angle ?? 70) * Math.PI) / 360, e = Math.cos(half), i = Math.cos(half * .4); k = THREE.MathUtils.smoothstep(c, e, Math.max(i, e + .01)); } return (l.power * k) / (4 * PI2 * r2);
}

/** What the walls leave of every lamp at one spot. It holds while somebody stands there; now and then it is looked up afresh, because doors open. */
export class Walls {
  private x = 1e9; private z = 0; private floor: Floor | null = null; private left = 0; readonly k: number[] = [];
  at(p: THREE.Vector3, floor: Floor | null) { if (this.left-- > 0 && floor === this.floor && Math.abs(p.x - this.x) + Math.abs(p.z - this.z) < .12) return this.k; this.k.length = 0; this.x = p.x; this.z = p.z; this.floor = floor; this.left = 6 + Math.floor(Math.random() * 5); return this.k; }
}
/** How bright each lamp is on somebody at p right now, walls in between taken into account. level: brightness of a light group. */
export function weigh(lamps: Lamp[], p: THREE.Vector3, floor: Floor | null, level: (g: string | undefined) => number, out: number[], walls: Walls): number[] {
  const W = walls.at(p, floor); out.length = lamps.length; lamps.forEach((l, i) => { let k = reach(l, p.x, p.y + 1, p.z) * level(l.group) * (l.color[0] * .3 + l.color[1] * .5 + l.color[2] * .2); if (k > .004 && floor && l.kind !== "sun") k *= W[i] ??= floor.sight(p.x, p.z, l.at[0], l.at[2], Math.min(2.2, (l.at[1] + p.y + 1) / 2), .02) < .97 ? .08 : 1; out[i] = k; }); return out;
}

const VERT = /* glsl */ `
#ifdef SKIN
#include <skinning_pars_vertex>
#endif
varying vec3 vW, vNr; varying vec2 vUv; uniform float uSway; invariant gl_Position;
#ifdef CUT
attribute vec4 made; flat varying float vLayer;
#endif
#ifdef WIND
attribute float blend;
${FLUTTER}
#endif
void main(){
  vUv = uv; vec3 objectNormal = normal, transformed = position;
  #ifdef SKIN
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #endif
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
  M = modelMatrix * instanceMatrix;
  #endif
  vec4 p = M * vec4(transformed, 1.);
  #ifdef CUT
  vLayer = floor(made.x * 255. + .5); float free = made.w > .75 ? uv.y : made.w > .25 ? 1. - uv.y : 0.; free *= free; p.x += sin(uSway * 1.1 + p.z * .7 + p.y * .5) * free * .10; p.z += sin(uSway * .8 + p.x) * free * .06;
  #endif
  vNr = mat3(M) * objectNormal;
  #ifdef WIND
  vNr = normalize(vNr); flutter(p.xyz, vNr, blend, uSway);
  #endif
  vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p;
}`;
const FRAG = /* glsl */ `
varying vec3 vW, vNr; varying vec2 vUv; uniform vec4 uPhase; uniform float uFade; // phase: 0 surfaces for the camera, 1 distance from a lamp at xyz, 2 depth for a far light of range x
#ifdef CUT
precision highp sampler2DArray; uniform sampler2DArray uPics; flat varying float vLayer;
#endif
void main(){
  #ifdef CUT
  if (texture(uPics, vec3(vUv, vLayer)).a < .5) discard;
  #endif
  if (uFade < .5) discard;
  if (uPhase.w < .5) { vec3 n = normalize(mat3(viewMatrix) * vNr) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = vec4(n * .5 + .5, 1.); }
  else gl_FragColor = vec4(uPhase.w < 1.5 ? distance(vW, uPhase.xyz) : gl_FragCoord.z * uPhase.x, 1., 0., 1.);
}`;
/** Shared by every depth material: what is being drawn right now. */
export const phase = { value: new THREE.Vector4(0, 0, 0, 0) };
/** Depth of a solid thing and nothing else, drawn first so that nothing hidden is ever painted. */
export const firstMaterial = () => new THREE.ShaderMaterial({ name: "first", vertexShader: "invariant gl_Position; void main(){ vec4 p = modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * p; }", fragmentShader: "void main(){ gl_FragColor = vec4(1.); }", colorWrite: false });
/** pics: painted pictures with holes; wind: cloth that hangs in it; sway: how far the wind has got. */
export function depthMaterial(o: { skin?: boolean; pics?: THREE.Texture; sway?: { value: number }; wind?: boolean; fade?: { value: number }; double?: boolean } = {}): THREE.ShaderMaterial {
  const d: Record<string, string> = {}; if (o.skin) d.SKIN = ""; if (o.pics) d.CUT = ""; if (o.wind) d.WIND = "";
  return new THREE.ShaderMaterial({ name: "depth", defines: d, vertexShader: VERT, fragmentShader: FRAG, side: o.double || o.skin || o.pics ? THREE.DoubleSide : THREE.FrontSide, uniforms: { uPhase: phase, uFade: o.fade ?? { value: 1 }, uSway: o.sway ?? { value: 0 }, uPics: { value: o.pics ?? null } }, blending: THREE.NoBlending });
}

type Slot = { lamp: number; on: number; near: THREE.PerspectiveCamera; far: THREE.OrthographicCamera };
export class Shadows {
  readonly map: THREE.WebGLRenderTarget; private slots: Slot[]; private want: number[] = []; private wait = 0; lamps: Lamp[] = []; private groups: string[] = []; private power: number[] = []; private walls = new Walls(); private size: number;
  constructor(private r: THREE.WebGLRenderer, private mood: Mood, size = 1024) {
    this.size = size; this.map = new THREE.WebGLRenderTarget(size * SLOTS, size, { type: THREE.HalfFloatType, format: THREE.RGFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false });
    const d = new THREE.DepthTexture(size * SLOTS, size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.map.depthTexture = d;
    this.slots = Array.from({ length: SLOTS }, () => { const near = new THREE.PerspectiveCamera(60, 1, .3, 40), far = new THREE.OrthographicCamera(-8, 8, 8, -8, .1, 40); near.layers.set(LAYER.caster); far.layers.set(LAYER.caster); return { lamp: -1, on: 0, near, far }; });
    r.initRenderTarget(this.map); mood.u.uShade.value = this.map.texture; mood.u.uShadeD.value = d;
  }
  open(lamps: Lamp[], groups: string[]) { this.lamps = lamps; this.groups = groups; this.power = lamps.map(() => 0); this.want = []; this.wait = 0; for (const s of this.slots) { s.lamp = -1; s.on = 0; } }
  /** Which picture shows this lamp, or -1. */ slot(lamp: number) { return this.slots.findIndex((s) => s.lamp === lamp && s.on > 0); }
  /** Draw the shadow pictures for this frame. at: the player; ahead: where the camera looks over the ground. */
  draw(scene: THREE.Scene, at: THREE.Vector3, ahead: THREE.Vector3, floor: Floor | null, level: (g: string | undefined) => number, dt: number, quick = false) {
    const u = this.mood.u; if (!this.lamps.length) { for (let i = 0; i < SLOTS; i++) u.uShadeK.value[i].x = 0; return; }
    if ((this.wait -= dt) <= 0) { this.wait = .12; const w = weigh(this.lamps, at, floor, level, this.power, this.walls); const held = this.slots.map((s) => s.lamp); this.want = w.map((k, i) => i).filter((i) => w[i] > .004).sort((a, b) => w[b] * (held.includes(b) ? 1.15 : 1) - w[a] * (held.includes(a) ? 1.15 : 1)); }
    const best = this.want.slice(0, SLOTS), next = this.power[this.want[SLOTS]] ?? 0, r = this.r; let any = false;
    this.slots.forEach((s, i) => {
      const keep = best.includes(s.lamp); s.on = keep ? Math.min(1, s.on + dt * (quick ? 99 : 3)) : Math.max(0, s.on - dt * (quick ? 99 : 4)); if (s.on <= 0) { const free = best.find((b) => !this.slots.some((q) => q.lamp === b)); s.lamp = free ?? -1; const g = free === undefined ? undefined : this.lamps[free].group, at = g ? this.groups.indexOf(g) : -1; u.uShadeFix.value[i] = at < 0 ? 1 : 0; for (let k = 0; k < 3; k++) u.uShadeMask.value[i * 3 + k].set(at === k * 3 ? 1 : 0, at === k * 3 + 1 ? 1 : 0, at === k * 3 + 2 ? 1 : 0); }
      const K = u.uShadeK.value[i]; if (s.lamp < 0) { K.x = 0; return; } const l = this.lamps[s.lamp], mine = this.power[s.lamp] || 1e-4, lead = THREE.MathUtils.clamp((mine - next) / mine * 2.2, 0, 1); K.x = s.on * lead; if (K.x <= .001) return;
      const A = u.uShadeAt.value[i], n = this.size; let cam: THREE.Camera; { const tone = l.group ? 1 : l.color[0] * .3 + l.color[1] * .5 + l.color[2] * .2, away = Math.hypot(...l.aim) || 1; if (l.kind === "area") u.uShadeP.value[i].set(l.aim[0] / away, l.aim[1] / away, l.aim[2] / away, (l.power * tone) / PI2); else u.uShadeP.value[i].set(0, 0, 0, l.kind === "sun" ? (l.power * tone) / Math.PI : (l.power * tone) / (4 * PI2)); }
      if (l.kind === "sun") {
        const c = s.far, d = new THREE.Vector3(...l.aim).normalize(), e = 9, mid = at.clone().addScaledVector(ahead, 4); mid.y += .8; c.position.copy(mid).addScaledVector(d, -18); c.up.set(0, 1, 0); if (Math.abs(d.y) > .99) c.up.set(0, 0, 1); c.lookAt(mid); c.updateMatrixWorld();
        // Move in whole steps of the picture, or edges would crawl while the player walks.
        const st = (2 * e) / n, v = new THREE.Vector3().applyMatrix4(c.matrixWorldInverse), dx = v.x - Math.round(v.x / st) * st, dy = v.y - Math.round(v.y / st) * st; c.left = -e + dx; c.right = e + dx; c.bottom = -e + dy; c.top = e + dy; c.near = .1; c.far = 36; c.updateProjectionMatrix(); A.set(-d.x, -d.y, -d.z, 0); K.y = (Math.tan(((l.size || 2) * Math.PI) / 180) * n) / (2 * e) * 1.6; K.z = .0011; K.w = 35.9; phase.value.set(K.w, 0, 0, 2); cam = c;
      } else {
        const c = s.near, p = new THREE.Vector3(...l.at), q = new THREE.Vector3(at.x, at.y + .7, at.z), d = p.distanceTo(q), R = THREE.MathUtils.clamp(d * .85, 2.4, 6.5), half = Math.min(1.0, Math.atan(R / Math.max(d, .6))); c.position.copy(p); c.up.set(0, 1, 0); if (Math.hypot(q.x - p.x, q.z - p.z) < .25 * Math.abs(q.y - p.y)) c.up.set(0, 0, 1); c.lookAt(q); c.fov = (half * 360) / Math.PI; c.near = Math.min(.45, d * .25); c.far = d + 14; c.updateProjectionMatrix(); c.updateMatrixWorld(); A.set(...l.at, 1); K.y = ((Math.max(.06, l.size) * n) / (2 * Math.tan(half) * d * d)) * 2.2; K.z = .0006; K.w = 1; phase.value.set(...l.at, 1); cam = c;
      }
      const M = u.uShadeM.value[i]; M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply((cam as THREE.PerspectiveCamera).projectionMatrix).multiply(cam.matrixWorldInverse);
      this.map.viewport.set(i * n, 0, n, n); this.map.scissor.set(i * n, 0, n, n); this.map.scissorTest = true; this.map.texture.generateMipmaps = i === SLOTS - 1 || !best[i + 1]; r.setRenderTarget(this.map); r.setClearColor(0, 0); r.clear(true, true, false); r.render(scene, cam); any = true;
    });
    if (any && !this.map.texture.generateMipmaps) { this.map.texture.generateMipmaps = true; } phase.value.set(0, 0, 0, 0);
  }
  dispose() { this.map.depthTexture?.dispose(); this.map.dispose(); }
}

/** The shadow the place itself throws in moonlight or sunlight, drawn once: for beams in the mist, and for people who walk from light into shade. */
export class Still {
  readonly map: THREE.WebGLRenderTarget; private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 200); readonly m = new THREE.Matrix4();
  constructor(private r: THREE.WebGLRenderer, size = 2048) { this.map = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false, generateMipmaps: false }); const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.map.depthTexture = d; this.cam.layers.set(LAYER.still); }
  draw(scene: THREE.Object3D, aim: V3, box: THREE.Box3) {
    const c = this.cam, d = new THREE.Vector3(...aim).normalize(), mid = box.getCenter(new THREE.Vector3()); c.up.set(0, 1, 0); if (Math.abs(d.y) > .99) c.up.set(0, 0, 1); c.position.copy(mid).addScaledVector(d, -90); c.lookAt(mid); c.updateMatrixWorld(); const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < 8; i++) b.expandByPoint(v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(c.matrixWorldInverse));
    c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = Math.max(.1, -b.max.z - 1); c.far = -b.min.z + 1; c.updateProjectionMatrix(); phase.value.set(1, 0, 0, 2); const r = this.r; r.setRenderTarget(this.map); r.setClearColor(0, 0); r.clear(); r.render(scene, c); r.setRenderTarget(null); phase.value.set(0, 0, 0, 0); this.m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); return this.m;
  }
  dispose() { this.map.depthTexture?.dispose(); this.map.dispose(); }
}
