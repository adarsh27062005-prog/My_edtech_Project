import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { shadowMaterial, skinLight, skinMaterial, type Mood } from "./paint";
import type { V2, V3 } from "./place";

// A walking, talking body. No recorded animation: each foot is planted in the world and stays put while it
// carries weight, the hips ride over it, and the rest of the body follows. So nobody slides, ever.

/** The same body with far fewer triangles: corners within a few centimetres of each other become one. */
function coarse(g: THREE.BufferGeometry, cell = .032): THREE.BufferGeometry {
  const P = g.getAttribute("position"), U = g.getAttribute("uv"), I = g.getIndex(); if (!I) return g; const own = new Map<string, number>(), to = new Uint32Array(P.count), k = (n: number, s: number) => Math.round(n / s);
  for (let i = 0; i < P.count; i++) { const key = `${k(P.getX(i), cell)},${k(P.getY(i), cell)},${k(P.getZ(i), cell)},${U ? `${k(U.getX(i), .06)},${k(U.getY(i), .06)}` : ""}`, o = own.get(key); if (o === undefined) { own.set(key, i); to[i] = i; } else to[i] = o; }
  const out: number[] = []; for (let i = 0; i < I.count; i += 3) { const a = to[I.getX(i)], b = to[I.getX(i + 1)], c = to[I.getX(i + 2)]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const f = new THREE.BufferGeometry(); for (const n in g.attributes) f.setAttribute(n, g.attributes[n]); f.setIndex(out); return f;
}
type Rest = { names: string[]; parent: number[]; at: THREE.Vector3[]; off: THREE.Vector3[]; geometry: THREE.BufferGeometry; far: THREE.BufferGeometry; map: THREE.Texture; extras: Record<string, unknown>; hem: number };
const shelf = new Map<string, Promise<Rest>>();
const gltf = new GLTFLoader();

function loadBody(name: string): Promise<Rest> {
  let p = shelf.get(name);
  if (!p) {
    p = gltf.loadAsync(`/game/3d/people/${name}.glb`).then((g) => {
      let mesh: THREE.SkinnedMesh | null = null; g.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) mesh = o as THREE.SkinnedMesh; });
      if (!mesh) throw new Error(`${name}: no body`); const m = mesh as THREE.SkinnedMesh, bones = m.skeleton.bones; g.scene.updateMatrixWorld(true);
      const at = bones.map((b) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld)), parent = bones.map((b) => bones.indexOf(b.parent as THREE.Bone)), map = (m.material as THREE.MeshStandardMaterial).map!; map.anisotropy = 8; map.colorSpace = THREE.SRGBColorSpace;
      // how low the skirt or coat hangs
      let hem = 9; const J = m.geometry.getAttribute("skinIndex"), W = m.geometry.getAttribute("skinWeight"), Y = m.geometry.getAttribute("position"), low = new Set(bones.map((b, i) => (/^skirt\db$/.test(b.name) ? i : -1)));
      for (let i = 0; i < Y.count; i++) if (low.has(J.getX(i)) && W.getX(i) > .5) hem = Math.min(hem, Y.getY(i));
      return { names: bones.map((b) => b.name), parent, at, off: at.map((v, i) => (parent[i] < 0 ? v.clone() : v.clone().sub(at[parent[i]]))), geometry: m.geometry, far: coarse(m.geometry), map, extras: (g.scene.userData ?? {}) as Record<string, unknown>, hem };
    });
    shelf.set(name, p);
  }
  return p;
}

const X = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);
const m4 = new THREE.Matrix4(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3();
/** Orientation of a limb that points along dir and bends about hinge. */
function limb(dir: THREE.Vector3, hinge: THREE.Vector3, out: THREE.Quaternion) { ay.copy(dir).normalize().negate(); ax.copy(hinge).addScaledVector(ay, -hinge.dot(ay)).normalize(); az.crossVectors(ax, ay); return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); }
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

class Spring { x = 0; v = 0; step(target: number, k: number, c: number, dt: number) { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (k * (target - this.x) - c * this.v) * h; this.x += this.v * h; } return this.x; } }

type Foot = { side: 1 | -1; x: number; z: number; yaw: number; fx: number; fz: number; fyaw: number; fp: number; fy: number; down: boolean; ankle: THREE.Vector3; pitch: number; toe: number; heel: number };
/** Where a hand should be, seen from the chest (x = out to that side, y = up from the hips, z = forward). */
export type Reach = { at: V3; elbow?: V3; twist?: number };
export type Pose = { sit?: number; crouch?: number; lean?: number; left?: Reach | null; right?: Reach | null; sway?: number; hunch?: number };
export type Gesture = "none" | "talk" | "point" | "shrug" | "think" | "wave" | "show" | "reach";

export const POSES: Record<string, Pose> = {
  stand: {},
  folded: { left: { at: [-.05, .16, .22], elbow: [1, -.6, -.3], twist: .5 }, right: { at: [-.03, .14, .245], elbow: [1, -.6, -.3], twist: .5 } },
  hips: { left: { at: [.17, .06, .05], elbow: [1, .1, -.4], twist: -.4 }, right: { at: [.17, .06, .05], elbow: [1, .1, -.4], twist: -.4 } },
  behind: { left: { at: [.0, .05, -.17], elbow: [1, -.3, -.6], twist: 1 }, right: { at: [.02, .07, -.19], elbow: [1, -.3, -.6], twist: 1 } },
  carry: { left: { at: [.09, .25, .30], elbow: [1, -.8, -.2] }, right: { at: [.09, .25, .30], elbow: [1, -.8, -.2] } },
  lantern: { right: { at: [.17, .37, .33], elbow: [.8, -1, -.2], twist: .2 } },
  notebook: { left: { at: [.03, .27, .27], elbow: [1, -.8, -.2], twist: .9 }, right: { at: [.0, .33, .25], elbow: [1, -.7, -.2], twist: .3 }, hunch: .18 },
  belt: { left: { at: [.12, .09, .17], elbow: [1, -.1, -.5], twist: .2 }, right: { at: [.12, .09, .17], elbow: [1, -.1, -.5], twist: .2 } },
  arms: { left: { at: [-.11, .27, .19], elbow: [1, -.7, .1], twist: .3 }, right: { at: [-.09, .24, .23], elbow: [1, -.7, .1], twist: .3 } },
  lean: { lean: .3, left: { at: [.2, .12, .34], elbow: [1, -.2, -.6] }, right: { at: [.2, .12, .34], elbow: [1, -.2, -.6] } },
  /** A torch held out in the right hand. */
  torch: { right: { at: [.17, .19, .36], elbow: [.7, -.9, -.45] } },
  sit: { sit: 1, left: { at: [.12, .05, .33], elbow: [.8, -.6, -.5] }, right: { at: [.12, .05, .33], elbow: [.8, -.6, -.5] } },
  cane: { right: { at: [.16, .06, .27], elbow: [1, -.6, -.4] }, left: { at: [.02, .05, -.15], elbow: [1, -.3, -.6], twist: 1 } },
};

export type StepEvent = { x: number; z: number; yaw: number; side: 1 | -1; run: number };

export class Person {
  readonly root = new THREE.Group(); readonly name: string; ready = false;
  readonly pos = new THREE.Vector3(); yaw = 0;
  /** Wanted movement over the ground, metres a second. */
  want = { x: 0, z: 0 };
  /** What the eyes follow (a point in the world), or null. */
  look: THREE.Vector3 | null = null; pose: Pose = POSES.stand; talking = 0; fade = 1; /** Kept out of walls as it walks. */ bound = false;
  onStep: ((e: StepEvent) => void) | null = null;
  /** How high the ground is where they stand. */ floor: ((x: number, z: number) => number) | null = null;
  speed = 0; readonly light = skinLight(); readonly scale: number; radius = .3; height = 1.74; private spread = 0; private belly = 0;
  private rest!: Rest; private bones: Record<string, THREE.Bone> = {}; private id: Record<string, number> = {}; private W: Record<string, THREE.Quaternion> = {}; private restQ: Record<string, THREE.Quaternion> = {};
  private meshes: THREE.SkinnedMesh[] = []; private toLight = { value: new THREE.Vector3(.4, 1, .3) }; private shade = { value: .4 };
  private phase = 0; private gait = 0; private stride = 1; private yawV = 0; private face = 0; private feet: Foot[] = []; private accel = new THREE.Vector3(); private lastV = new THREE.Vector3();
  private hipY = new Spring(); private hipX = 0; private leanS = new Spring(); private rollS = new Spring(); private headYaw = 0; private headPitch = 0; private clock = Math.random() * 40;
  private skirt: { a: number; n: THREE.Vector3; out: Spring; side: Spring; low: Spring; la: number; lb: number; ra: number; rb: number; ya: number; yb: number }[] = [];
  private strands: { names: string[]; p: THREE.Vector3[]; q: THREE.Vector3[]; len: number[]; front: number }[] = [];
  private armW = [0, 0]; private armAt = [new THREE.Vector3(), new THREE.Vector3()]; private armTwist = [0, 0]; private gesture: Gesture = "none"; private gestureT = 0; private poseNow = { sit: 0, crouch: 0, lean: 0, hunch: 0 };
  private blinkAt = 1; private mouth = 0; private held: { hand: string; obj: THREE.Object3D }[] = []; private frozen = false;

  /** Draw only what can be seen from here: nothing off screen, a simpler body far away, no line or shadow beyond that. */
  seen = true;
  detail(seen: boolean, d: number) { this.seen = seen; const [skin, line, shade] = this.meshes; if (!skin || !this.rest) return; skin.visible = seen; line.visible = seen && d < 24; shade.visible = seen && d < 28; const g = d > 13 ? this.rest.far : this.rest.geometry; if (skin.geometry !== g) for (const m of this.meshes) m.geometry = g; }
  constructor(name: string, scale = 1) { this.name = name; this.scale = scale; this.root.visible = false; }

  async load(mood: Mood, tint?: THREE.ColorRepresentation): Promise<this> {
    const r = (this.rest = await loadBody(this.name)), s = this.scale;
    const bones = r.names.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
    bones.forEach((b, i) => { b.position.copy(r.off[i]); if (r.parent[i] >= 0) bones[r.parent[i]].add(b); else this.root.add(b); this.bones[b.name] = b; this.id[b.name] = i; this.W[b.name] = new THREE.Quaternion(); });
    const inv = r.at.map((v) => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z)), skeleton = new THREE.Skeleton(bones, inv);
    if (tint) this.light.uTintBody.value.set(tint);
    const mats = [skinMaterial(r.map, mood, this.light, false), skinMaterial(r.map, mood, this.light, true), shadowMaterial(mood, this.light, this.toLight, this.shade)];
    mats.forEach((m, i) => { const k = new THREE.SkinnedMesh(r.geometry, m); k.bind(skeleton, new THREE.Matrix4()); k.frustumCulled = false; k.renderOrder = i === 2 ? 1 : i === 1 ? 3 : 4; this.root.add(k); this.meshes.push(k); });
    this.root.scale.setScalar(s); this.height = (r.extras.height as number | undefined) ?? 1.74; this.spread = (r.extras.arm as number | undefined) ?? 0; this.belly = Math.max(0, ((r.extras.front as number | undefined) ?? .115) - .115);
    // Rest directions, so every limb can be aimed by where it should point.
    const dir = (a: string, b: string) => r.at[this.id[b]].clone().sub(r.at[this.id[a]]);
    for (const S of ["L", "R"]) {
      for (const [a, b] of [["thigh", "shin"], ["shin", "foot"], ["upperArm", "foreArm"], ["foreArm", "hand"]]) if (this.id[a + S] !== undefined) this.restQ[a + S] = limb(dir(a + S, b + S), X, new THREE.Quaternion()).invert();
    }
    for (const side of [1, -1] as const) { const S = side > 0 ? "L" : "R", a = r.at[this.id["foot" + S]], t = r.at[this.id["toe" + S]]; this.feet.push({ side, x: 0, z: 0, yaw: 0, fx: 0, fz: 0, fyaw: 0, fp: 0, fy: a.y, down: true, ankle: new THREE.Vector3(), pitch: 0, toe: Math.hypot(t.x - a.x, t.z - a.z), heel: .07 }); }
    // Coat panels: eight strings of two bones, numbered from the back round by the character's left.
    for (let k = 0; k < 12; k++) {
      const i = this.id[`skirt${k}a`], j = this.id[`skirt${k}b`]; if (i === undefined || j === undefined) continue; const A = r.at[i], B = r.at[j], h = r.at[this.id.hips]; const n = new THREE.Vector3(B.x, 0, B.z - h.z * .6).normalize(), lb = Math.max(.05, B.y - r.hem), grow = new THREE.Vector3(B.x - A.x, 0, B.z - A.z).multiplyScalar(lb / Math.max(.05, A.y - B.y));
      this.skirt.push({ a: k, n, out: new Spring(), side: new Spring(), low: new Spring(), la: A.y - B.y, lb, ra: Math.abs(B.x * n.x + (B.z - h.z) * n.z), rb: Math.abs((B.x + grow.x) * n.x + (B.z + grow.z - h.z) * n.z), ya: B.y, yb: r.hem });
    }
    for (const base of ["scarf", "scarfR", "braid", "braidL", "braidR", "veil"]) { const names: string[] = []; for (let k = 1; this.id[base + k] !== undefined; k++) names.push(base + k); if (names.length > 1) { const pts = names.map((n) => r.at[this.id[n]]), len = pts.slice(1).map((p, i) => p.distanceTo(pts[i])); len.push(len[len.length - 1]); this.strands.push({ names, p: [], q: [], len, front: Math.sign(pts[0].z - r.at[this.id.chest].z) || 1 }); } }
    const e = r.extras.eyes as number[][] | undefined; if (e) e.forEach((v, i) => this.light.uEyes.value[i]?.set(v[0], v[1], v[2], v[3])); const mo = r.extras.mouth as number[] | undefined; if (mo) this.light.uMouth.value.set(mo[0], mo[1], mo[2], mo[3]);
    this.ready = true; this.root.visible = true; this.place(this.pos.x, this.pos.z, this.yaw);
    return this;
  }

  dispose() { this.root.removeFromParent(); for (const m of this.meshes) (m.material as THREE.Material).dispose(); }

  /** Put the person somewhere at once, standing still. */
  place(x: number, z: number, yaw: number) {
    this.pos.set(x, this.floor?.(x, z) ?? 0, z); this.yaw = yaw; this.face = yaw; this.yawV = 0; this.speed = 0; this.gait = 0; this.want.x = this.want.z = 0; this.lastV.set(0, 0, 0);
    for (const f of this.feet) { const h = this.home(f, 0); f.x = h.x; f.z = h.z; f.yaw = yaw; f.down = true; } for (const s of this.strands) s.p = [];
    this.root.position.copy(this.pos); this.root.rotation.y = yaw; if (this.ready) this.update(1e-4);
  }
  turnTo(x: number, z: number) { this.face = Math.atan2(x - this.pos.x, z - this.pos.z); }
  faceYaw(y: number) { this.face = y; }
  play(g: Gesture) { this.gesture = g; this.gestureT = 0; }
  hold(hand: "L" | "R", obj: THREE.Object3D | null) { this.held = this.held.filter((h) => { if (h.hand === hand) { h.obj.removeFromParent(); return false; } return true; }); if (obj) { this.bones["hand" + hand]?.add(obj); this.held.push({ hand, obj }); } }
  bone(n: string) { return this.bones[n]; }
  headAt(out: THREE.Vector3) { return out.set(this.pos.x, this.root.position.y + (this.height - .16 - this.poseNow.sit * .42 - this.poseNow.crouch * .45) * this.scale, this.pos.z); }

  private home(f: Foot, w: number, yaw = this.yaw) { const half = lerp(.105, .062, w) * this.scale, c = Math.cos(yaw), s = Math.sin(yaw), sit = this.poseNow.sit * .40 * this.scale, st = (1 - w) * f.side * .018; return { x: this.pos.x + c * half * f.side + s * (sit + st), z: this.pos.z - s * half * f.side + c * (sit + st) }; }

  /** Ankle place and foot tilt when the sole's flat spot is at (0,0): positive pitch lifts the toes, negative lifts the heel. */
  private rollFoot(f: Foot, pitch: number, out: THREE.Vector3) {
    const h = this.rest.at[this.id["foot" + (f.side > 0 ? "L" : "R")]].y; if (pitch >= 0) { const c = Math.cos(pitch), s = Math.sin(pitch); return out.set(0, h * c + f.heel * s, -f.heel + f.heel * c - h * s); }
    const b = -pitch, c = Math.cos(b), s = Math.sin(b); return out.set(0, h * c + f.toe * s, f.toe + h * s - f.toe * c);
  }

  /** Move and pose for this frame. settle keeps the body out of walls. */
  update(dt: number, settle?: (p: THREE.Vector3) => void) {
    if (!this.ready) return; dt = Math.min(dt, .05); const { pos, scale: S } = this; this.clock += dt;
    // ---------------- over the ground
    const wx = this.want.x, wz = this.want.z, wv = Math.hypot(wx, wz), v0 = this.lastV; const rate = wv > Math.hypot(v0.x, v0.z) ? 7 : 11; const vx = damp(v0.x, wx, rate, dt), vz = damp(v0.z, wz, rate, dt); const px = pos.x, pz = pos.z;
    pos.x += vx * dt; pos.z += vz * dt; if (wv > .01 || Math.hypot(vx, vz) > .02) settle?.(pos); const rx = (pos.x - px) / dt, rz = (pos.z - pz) / dt; this.accel.set((rx - v0.x) / dt, 0, (rz - v0.z) / dt); if (this.accel.length() > 14) this.accel.setLength(14); v0.set(dt < 1e-3 ? 0 : rx, 0, dt < 1e-3 ? 0 : rz); if (v0.length() > 7) v0.setLength(7); const v = (this.speed = v0.length());
    if (this.floor) { const y = this.floor(pos.x, pos.z); pos.y = Math.abs(y - pos.y) > 1.2 ? y : damp(pos.y, y, 15, dt); }
    if (wv > .15) this.face = Math.atan2(wx, wz); const turn = wrap(this.face - this.yaw), maxT = 7.5; this.yawV = damp(this.yawV, clamp(turn * 9, -maxT, maxT), 16, dt); if (Math.abs(turn) < .004 && Math.abs(this.yawV) < .02) this.yawV = 0; this.yaw = wrap(this.yaw + this.yawV * dt);
    // ---------------- footwork
    const u = v / S, run = ease(2.5, 3.4, u), w = (this.gait = damp(this.gait, ease(.05, .8, u), 9, dt)); this.stride = (.84 + .52 * u) * (this.rest.hem < .4 ? .74 : 1); const T = clamp(this.stride / Math.max(u, .05), .5, 1.05), duty = lerp(.62, .37, run); const c = Math.cos(this.yaw), s = Math.sin(this.yaw), dirx = v > .05 ? v0.x / v : s, dirz = v > .05 ? v0.z / v : c;
    let off = false; for (const f of this.feet) { const h = this.home(f, 0); if (Math.hypot(h.x - f.x, h.z - f.z) > .085 * S || Math.abs(wrap(f.yaw - this.yaw)) > .32) off = true; }
    const inAir = this.feet.some((f) => !f.down), go = u > .08 || inAir || (off && this.poseNow.sit < .5); if (!this.frozen && go) { this.frozen = true; const far = this.feet.map((f) => Math.hypot(this.home(f, 0).x + dirx * .2 - f.x, this.home(f, 0).z + dirz * .2 - f.z)); const first = this.yawV > .4 ? 0 : this.yawV < -.4 ? 1 : far[0] >= far[1] ? 0 : 1; this.phase = duty - .02 - first * .5; } if (!go) this.frozen = false;
    if (go) this.phase = (this.phase + dt / (u > .08 ? T : .62) + 1) % 1; const TT = u > .08 ? T : .62;
    this.feet.forEach((f, i) => {
      const p = (this.phase + i * .5) % 1, down = !go || p < duty; const rest = this.rollFoot(f, 0, ax.set(0, 0, 0)).y;
      if (down && !f.down) { f.x = f.fx + 0; f.z = f.fz + 0; f.yaw = f.fyaw; f.down = true; this.onStep?.({ x: f.x, z: f.z, yaw: f.yaw, side: f.side, run }); }
      if (!down && f.down) { f.down = false; f.fp = f.pitch; f.fy = f.ankle.y; const k = this.toWorld(f.ankle); f.x = k.x; f.z = k.z; }
      const strike = lerp(.30, .16, run) * w, push = lerp(.72, .95, run) * w;
      if (f.down) {
        const q = go ? p / duty : .3; f.pitch = q < .14 ? strike * (1 - q / .14) : q > .5 ? -push * Math.pow((q - .5) / .5, 1.7) : 0; this.rollFoot(f, f.pitch, f.ankle);
        const fy = f.yaw - this.yaw, dx = f.x - pos.x, dz = f.z - pos.z, lx = dx * c - dz * s, lz = dx * s + dz * c; const a = f.ankle.z; f.ankle.set(lx / S + a * Math.sin(fy), f.ankle.y, lz / S + a * Math.cos(fy)); f.fyaw = f.yaw;
      } else {
        const t = (p - duty) / (1 - duty), left = (1 - t) * (1 - duty) * TT, ahead = v * (left + duty * TT * .5) - .055 * S * w, ny = this.yaw + this.yawV * left * .8 - f.side * lerp(0, .10, w), h = this.home(f, w, this.yaw + this.yawV * left * .6), tx = h.x + dirx * ahead, tz = h.z + dirz * ahead; f.fx = tx; f.fz = tz; f.fyaw = ny;
        const land = this.rollFoot(f, strike, new THREE.Vector3()), e = t * t * t * (t * (t * 6 - 15) + 10), e2 = lerp(e, t, .22), g = land.z * S; const ex = tx + Math.sin(ny) * g, ez = tz + Math.cos(ny) * g, wxp = lerp(f.x, ex, e2), wzp = lerp(f.z, ez, e2); const lift = lerp(lerp(.05, .055, w), .30, run) * Math.pow(Math.sin(Math.PI * Math.pow(t, lerp(.85, .62, run))), 1.25);
        const y = lerp(f.fy, land.y, ease(.05, .95, t)) + lift; const dx = wxp - pos.x, dz = wzp - pos.z; f.ankle.set((dx * c - dz * s) / S, Math.max(y, rest * .9), (dx * s + dz * c) / S); const drop = -lerp(.55, 1.25, run) * w; f.pitch = t < .22 ? lerp(f.fp, drop, ease(0, .22, t)) : t < .7 ? lerp(drop, .06 * w, ease(.22, .7, t)) : lerp(.06 * w, strike, ease(.7, 1, t)); f.yaw = f.yaw + wrap(ny - f.yaw) * Math.min(1, dt * 9);
      }
    });
    this.pose_(dt, w, run, duty, go); this.root.position.copy(pos); this.root.rotation.y = this.yaw; this.light.uFade.value = this.fade; this.root.visible = this.fade > .01;
  }
  private toWorld(a: THREE.Vector3) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), x = a.x * this.scale, z = a.z * this.scale; return { x: this.pos.x + x * c + z * s, z: this.pos.z - x * s + z * c }; }

  private set(name: string, world: THREE.Quaternion) { const b = this.bones[name]; if (!b) return; this.W[name].copy(world); const p = this.rest.parent[this.id[name]]; if (p < 0) b.quaternion.copy(world); else b.quaternion.copy(this.W[this.rest.names[p]]).invert().multiply(world); }
  /** Turn a bone by turn, measured from the bone it hangs on. */
  private inherit(name: string, turn?: THREE.Quaternion) {
    const i = this.id[name]; if (i === undefined) return; const p = this.rest.parent[i], q = this.W[name], b = this.bones[name];
    if (turn) b.quaternion.copy(turn); else b.quaternion.identity(); if (p < 0) q.copy(b.quaternion); else q.copy(this.W[this.rest.names[p]]).multiply(b.quaternion);
  }
  private jointAt(name: string, out: THREE.Vector3): THREE.Vector3 { const chain: number[] = []; for (let i = this.id[name]; i >= 0; i = this.rest.parent[i]) chain.push(i); out.set(0, 0, 0); for (let k = chain.length - 1; k >= 0; k--) { const i = chain[k], p = this.rest.parent[i]; ax.copy(this.bones[this.rest.names[i]].position); if (p >= 0) ax.applyQuaternion(this.W[this.rest.names[p]]); out.add(ax); } return out; }

  private pose_(dt: number, w: number, run: number, duty: number, go: boolean) {
    const { rest: R, id, clock: t } = this, P = this.pose, N = this.poseNow, tau = Math.PI * 2; for (const k of ["sit", "crouch", "lean", "hunch"] as const) N[k] = damp(N[k], P[k] ?? 0, 5, dt); if (dt < 1e-3) { N.sit = P.sit ?? 0; N.crouch = P.crouch ?? 0; N.lean = P.lean ?? 0; N.hunch = P.hunch ?? 0; }
    const still = 1 - w, e = new THREE.Euler(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), h = new THREE.Vector3(); const hip0 = R.at[id.hips], ph = this.phase * tau;
    // ---------------- hips: ride over the planted leg, dip as the feet land
    const sway = still * (P.sway ?? 1) * (Math.sin(t * .43) * .6 + Math.sin(t * .19 + 2) * .7) * .017 * (1 - N.sit); this.hipX = damp(this.hipX, sway + w * (1 - run * .6) * .022 * Math.sin(ph - .35), 14, dt);
    const twist = go ? w * lerp(.10, .17, run) * Math.cos(ph) : 0, drop = go ? w * lerp(.055, .07, run) * Math.sin(ph - .2) : 0; const cl = Math.cos(this.yaw), sl = Math.sin(this.yaw), fwdA = (this.accel.x * sl + this.accel.z * cl), sideA = (this.accel.x * cl - this.accel.z * sl);
    const lean = this.leanS.step(lerp(.035, .17, run) * w + clamp(fwdA * .018, -.12, .14) + N.lean * .5 + N.crouch * .55, 70, 14, dt), roll = this.rollS.step(clamp(-this.yawV * this.speed * .028 - sideA * .006, -.16, .16), 60, 13, dt);
    let y = hip0.y - .014 - run * .055 * w - N.crouch * .34; const L1 = (S: string) => R.off[id["shin" + S]].length() + R.off[id["foot" + S]].length();
    for (const f of this.feet) { const S = f.side > 0 ? "L" : "R", o = R.off[id["thigh" + S]], hx = this.hipX + o.x - f.ankle.x, hz = hip0.z + o.z - f.ankle.z, reach = L1(S) * lerp(.994, .985, run); if (f.down || !run) { const lim = f.ankle.y + Math.sqrt(Math.max(.05, reach * reach - hx * hx - hz * hz)) - o.y; if (f.down) y = Math.min(y, lim); } }
    y += run * w * .036 * Math.cos(2 * ph - tau * (duty + .06)); y = lerp(y, hip0.y - .40, N.sit); const hy = dt < 1e-3 ? ((this.hipY.x = y), y) : this.hipY.step(y, 900, 58, dt);
    const hips = this.bones.hips; hips.position.set(this.hipX, hy + Math.sin(t * 1.55) * .0022 * still, hip0.z - lean * .10 - N.crouch * .10 - N.sit * .02 - N.lean * .08); if (R.parent[id.hips] >= 0) hips.position.sub(R.at[R.parent[id.hips]]);
    if (id.root !== undefined) this.inherit("root"); this.set("hips", q.setFromEuler(e.set(lean * .45 + .02 * w, twist, drop + roll * .5 + sway * 1.6, "YXZ")));
    // ---------------- legs
    for (const f of this.feet) {
      const S = f.side > 0 ? "L" : "R", l1 = R.off[id["shin" + S]].length(), l2 = R.off[id["foot" + S]].length(); this.jointAt("thigh" + S, h); d.copy(f.ankle).sub(h); let len = d.length(); const max = (l1 + l2) * .9985; if (len > max) { d.multiplyScalar(max / len); len = max; f.ankle.copy(h).add(d); } len = Math.max(len, Math.abs(l1 - l2) + .02); d.normalize();
      const fy = wrap(f.yaw - this.yaw) * .6 + f.side * (.05 * still + N.sit * .12 + N.crouch * .22), pole = a.set(Math.sin(fy), 0, Math.cos(fy)); pole.addScaledVector(d, -pole.dot(d)).normalize(); const ca = clamp((l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), -1, 1), sa = Math.sqrt(1 - ca * ca); b.copy(d).multiplyScalar(ca).addScaledVector(pole, sa); const hinge = new THREE.Vector3(Math.cos(fy), 0, -Math.sin(fy));
      this.set("thigh" + S, limb(b, hinge, q).multiply(this.restQ["thigh" + S])); const knee = h.clone().addScaledVector(b, l1); (f as Foot & { knee?: THREE.Vector3 }).knee = knee; d.copy(f.ankle).sub(knee).normalize(); this.set("shin" + S, limb(d, hinge, q).multiply(this.restQ["shin" + S]));
      q.setFromEuler(e.set(-f.pitch, f.yaw - this.yaw, 0, "YXZ")); this.set("foot" + S, q); if (id["toe" + S] !== undefined) this.inherit("toe" + S, q2.setFromAxisAngle(X, clamp(f.pitch, -.9, 0) * (f.down ? .92 : .35)));
    }
    // ---------------- back, neck and head
    const breathe = Math.sin(t * 1.55), look = this.look; let ty = 0, tp = 0; if (look) { const dx = look.x - this.pos.x, dz = look.z - this.pos.z; ty = clamp(wrap(Math.atan2(dx, dz) - this.yaw), -1.25, 1.25); if (Math.abs(wrap(Math.atan2(dx, dz) - this.yaw)) > 2.3) ty = 0; tp = clamp(Math.atan2(this.headAt(a).y - look.y, Math.max(.4, Math.hypot(dx, dz))), -.45, .6); } else if (still > .5) { ty = (Math.sin(t * .23 + 1) > .55 ? .4 : Math.sin(t * .17) < -.7 ? -.45 : 0) * still; tp = Math.sin(t * .31) * .05; } else ty = clamp(this.yawV * .12, -.4, .4);
    this.headYaw = damp(this.headYaw, ty, 5.5, dt); this.headPitch = damp(this.headPitch, tp, 5.5, dt); const opp = -twist * lerp(1.25, 1.5, run), ty3 = this.headYaw;
    this.inherit("spine", q.setFromEuler(e.set(lean * .28 + N.hunch * .4 - .01, opp * .8 + ty3 * .10, -drop * .7 - sway * .9 + roll * .3, "YXZ"))); this.inherit("chest", q.setFromEuler(e.set(lean * .22 + N.hunch * .6 + breathe * .012 * (1 + run), opp * 1.1 + ty3 * .14, -drop * .4 - sway * .8, "YXZ")));
    const bodyYaw = twist + opp * 1.9 + ty3 * .24; this.inherit("neck", q.setFromEuler(e.set(-lean * .45 - N.hunch * .3 + this.headPitch * .35 + .03, (ty3 - bodyYaw) * .42, 0, "YXZ"))); const nod = this.talking * (Math.sin(t * 3.1) * .03 + Math.sin(t * 1.3) * .035); this.inherit("head", q.setFromEuler(e.set(-lean * .42 - N.hunch * .35 + this.headPitch * .65 + nod - .02, (ty3 - bodyYaw) * .58, Math.sin(t * .37) * .025 * still - roll * .5 + this.talking * Math.sin(t * 1.7) * .03, "YXZ")));
    // ---------------- arms: they swing against the legs, or reach for something
    this.gestureT += dt; const G = this.gesture, gt = this.gestureT, shrug = G === "shrug" ? ease(0, .25, gt) * (1 - ease(1.1, 1.5, gt)) : 0;
    this.feet.forEach((f, i) => {
      const S = f.side > 0 ? "L" : "R", sd = f.side; if (id["upperArm" + S] === undefined) return; if (id["shoulder" + S] !== undefined) this.inherit("shoulder" + S, q.setFromEuler(e.set(0, 0, sd * (breathe * .012 + shrug * .22 - .02)))); let want: Reach | null | undefined = i ? P.right : P.left; if (w > .5 && run > .4) want = i && P === POSES.lantern ? want : null;
      if (this.talking > .1 && still > .5) { const tt = t * 1.15 + i * 1.7, on = Math.sin(tt * .71 + i * 2.1) > (want ? .35 : -.2); if (on) want = { at: [.13 + .05 * Math.sin(tt * 1.9), .24 + .06 * Math.sin(tt * 2.7 + 1), .27 + .05 * Math.sin(tt * 2.2)], elbow: [1, -.9, -.3], twist: -.5 - .3 * Math.sin(tt * 1.6) }; }
      if (G === "point" && i && gt < 2.4) want = { at: [.10, .40, .52], elbow: [.7, -1, 0] }; if (G === "think" && i && gt < 3.4) want = { at: [-.03, .47, .20], elbow: [.5, -1, .2], twist: .8 }; if (G === "wave" && i && gt < 1.8) want = { at: [.26 + .06 * Math.sin(gt * 13), .66, .16], elbow: [1, -.5, -.1] }; if (G === "show" && gt < 1.7) want = { at: [.24, .22, .33], elbow: [1, -.8, -.4], twist: -.9 }; if (G === "reach" && i && gt < 1.3) want = { at: [.04, .30, .46], elbow: [.8, -1, -.1] }; if (shrug > .05) want = { at: [.27, .20, .22], elbow: [1, -.9, -.5], twist: -1 };
      const Wt = want ? 1 : 0; this.armW[i] = damp(this.armW[i], Wt, want ? 6.5 : 5, dt); if (want) { const k = this.armW[i] < .05 ? 1 : 1 - Math.exp(-9 * dt), hs = this.height / 1.74; this.armAt[i].lerp(a.set(want.at[0] * sd * hs, want.at[1] * hs, want.at[2] * hs + (want.at[2] > .02 ? this.belly : -this.belly * .3)), k); this.armTwist[i] += ((want.twist ?? 0) - this.armTwist[i]) * k; }
      const la = R.off[id["foreArm" + S]].length(), lb = R.off[id["hand" + S]].length(), chest = this.W.chest; this.jointAt("upperArm" + S, h);
      // free swing
      const sw = go ? -Math.cos(ph + (sd > 0 ? 0 : Math.PI)) : 0, amp = w * lerp(.40, .72, run), swing = sw * amp + .05 + still * .02 * Math.sin(t * .7 + i), wide = this.spread, out = lerp(.15, .20, run) + shrug * .2 + (N.sit ? .1 : 0) + wide, bend = lerp(.20 + .16 * w * (.5 + .5 * sw), 1.42 + .22 * sw, run * w); a.set(Math.sin(out) * sd, -Math.cos(out) * Math.cos(swing), Math.cos(out) * Math.sin(swing)); const inward = lerp(.10, .34, run * w) * sd * clamp(1 - wide * 5, .2, 1); b.set(Math.sin((out - wide) * .55 + wide * 1.15) * sd - inward * Math.sin(bend), -Math.cos(swing + bend), Math.sin(swing + bend)).normalize(); a.applyQuaternion(chest); b.applyQuaternion(chest);
      const aw = this.armW[i];
      if (aw > .003) {
        // reach: the wrist goes to a point measured from the hips' height, in front of the chest
        const c0 = R.at[id.hips], tgt = new THREE.Vector3(this.armAt[i].x, c0.y + this.armAt[i].y - R.at[id.chest].y, this.armAt[i].z).applyQuaternion(chest).add(this.jointAt("chest", d.clone())); const v = tgt.sub(h); let len = clamp(v.length(), .12, (la + lb) * .995); v.normalize(); const el = new THREE.Vector3((want?.elbow?.[0] ?? 1) * sd, want?.elbow?.[1] ?? -.8, want?.elbow?.[2] ?? -.3).applyQuaternion(chest); el.addScaledVector(v, -el.dot(v)).normalize(); len = Math.max(len, Math.abs(la - lb) + .01);
        const ca = clamp((la * la + len * len - lb * lb) / (2 * la * len), -1, 1), sa = Math.sqrt(1 - ca * ca), u1 = v.clone().multiplyScalar(ca).addScaledVector(el, sa), u2 = v.multiplyScalar(len).addScaledVector(u1, -la).normalize(); const s1 = ease(0, 1, aw); a.lerp(u1, s1).normalize(); b.lerp(u2, s1).normalize();
      }
      const hinge = new THREE.Vector3().crossVectors(a, b).negate(); const cx = X.clone().applyQuaternion(chest); if (hinge.length() < .12) hinge.copy(cx); else { hinge.normalize(); if (hinge.dot(cx) < -.2) hinge.lerp(cx, .4); } const mild = cx.clone().lerp(hinge, .75).normalize();
      this.set("upperArm" + S, limb(a, mild, q).multiply(this.restQ["upperArm" + S])); this.set("foreArm" + S, limb(b, mild, q).multiply(this.restQ["foreArm" + S])); this.inherit("hand" + S, q.setFromAxisAngle(d.copy(R.off[id["hand" + S]]).normalize(), this.armTwist[i] * aw * sd).multiply(q2.setFromAxisAngle(X, -.08 - .12 * w))); if (id["fingers" + S] !== undefined) this.inherit("fingers" + S, q.setFromEuler(e.set(-.10, 0, -sd * lerp(lerp(.32, .75, run * w), .42, aw))));
    });
    this.cloth(dt, w, run, fwdA, sideA); this.hair(dt);
    // ---------------- face
    this.blinkAt -= dt; if (this.blinkAt < -.16) this.blinkAt = 1.6 + Math.random() * 3.6; this.light.uBlink.value = this.blinkAt < 0 ? Math.sin((-this.blinkAt / .16) * Math.PI) * 1.05 : 0; this.mouth = damp(this.mouth, this.talking * Math.max(0, Math.sin(t * 13) * .5 + Math.sin(t * 7.3) * .5 + .25), 24, dt); this.light.uTalk.value = this.mouth;
  }

  /** Skirts and coat tails: pushed out by the legs under them, late to start and late to stop. */
  private cloth(dt: number, w: number, run: number, fwd: number, side: number) {
    if (!this.skirt.length) return; const { rest: R, id } = this, hip = this.bones.hips, hw = this.W.hips, inv = hw.clone().invert(), hp = this.jointAt("hips", new THREE.Vector3()), h0 = R.at[id.hips], q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3(); void hip;
    const legs = this.feet.map((f) => { const S = f.side > 0 ? "L" : "R", top = this.jointAt("thigh" + S, new THREE.Vector3()).sub(hp).applyQuaternion(inv), knee = (f as Foot & { knee?: THREE.Vector3 }).knee!.clone().sub(hp).applyQuaternion(inv), ank = f.ankle.clone().sub(hp).applyQuaternion(inv); return [top, knee, ank]; });
    const at = (leg: THREE.Vector3[], y: number, out: THREE.Vector3) => { const [a, b, c] = leg; if (y > b.y) return out.copy(a).lerp(b, clamp((a.y - y) / Math.max(.01, a.y - b.y), 0, 1)); return out.copy(b).lerp(c, clamp((b.y - y) / Math.max(.01, b.y - c.y), 0, 1)); };
    for (const k of this.skirt) {
      const push = (y: number, r: number, wide: number, thick: number) => { let m = 0; for (const l of legs) { at(l, y - h0.y, p); const along = p.x * k.n.x + p.z * k.n.z, across = Math.abs(-p.x * k.n.z + p.z * k.n.x), g = Math.exp(-((across / wide) ** 2)); m = Math.max(m, (along + thick - r + .012) * g); } return m; };
      const pa = push(k.ya, k.ra, .15, .085), pb = push(k.yb, k.rb, .17, .075), inert = clamp(-(fwd * k.n.z + side * k.n.x) * .012, -.14, .16), wind = Math.sin(this.clock * (2.1 + run * 5) + k.a * 1.7) * (.008 + .03 * w), flare = run * w * .07; const ta = Math.atan2(Math.max(0, pa), k.la), A = k.out.step(Math.max(ta, inert + wind + flare), 130, 13, dt), a1 = Math.max(A, ta * .92); const carried = Math.tan(a1) * (k.la + k.lb), tb = Math.atan2(Math.max(-.02, pb - carried), k.lb), B = Math.max(k.low.step(tb + inert * .8 + wind * 1.2 - (a1 - ta) * .3, 90, 9, dt), tb * .85); const sd = k.side.step(clamp(-(side * k.n.z - fwd * k.n.x) * .008 - this.yawV * .03, -.14, .14), 80, 10, dt);
      const tan = p.set(-k.n.z, 0, k.n.x); q.setFromAxisAngle(tan, a1).multiply(q2.setFromAxisAngle(k.n, sd)); this.inherit(`skirt${k.a}a`, q.clone()); this.inherit(`skirt${k.a}b`, q.setFromAxisAngle(tan, clamp(B, -.5, .8)).multiply(q2.setFromAxisAngle(k.n, sd * .7)).clone());
    }
  }

  /** Scarf ends and plaits: little ropes hung from the chest. */
  private hair(dt: number) {
    const { rest: R, id } = this, yawQ = new THREE.Quaternion().setFromAxisAngle(UP, this.yaw), back = yawQ.clone().invert(), a = new THREE.Vector3(), b = new THREE.Vector3(), S = this.scale;
    for (const s of this.strands) {
      const par = R.names[R.parent[id[s.names[0]]]], pw = this.W[par], base = this.jointAt(s.names[0], new THREE.Vector3()).multiplyScalar(S).applyQuaternion(yawQ).add(this.pos), n = s.names.length; const restDir = (i: number) => a.copy(R.off[id[s.names[Math.min(i + 1, n - 1)]]]).normalize();
      if (s.p.length !== n + 1) { s.p = [base.clone()]; for (let i = 0; i < n; i++) s.p.push(s.p[i].clone().add(restDir(i).clone().applyQuaternion(pw).applyQuaternion(yawQ).multiplyScalar(s.len[i] * S))); s.q = s.p.map((v) => v.clone()); }
      const steps = Math.max(1, Math.round(dt / .0084)), h = dt / steps, wind = Math.sin(this.clock * 1.3) * .5 + Math.sin(this.clock * 3.1) * .3, c0 = R.at[id.chest], cw = this.W.chest, cp = this.jointAt("chest", new THREE.Vector3()), ci = cw.clone().invert(); const t = clamp(1, 0, 1); void t;
      for (let k = 0; k < steps; k++) {
        s.p[0].copy(base);
        for (let i = 1; i <= n; i++) { const p = s.p[i], q = s.q[i]; b.copy(p).sub(q).multiplyScalar(.965); q.copy(p); p.add(b); p.y -= 9.8 * h * h; p.x += wind * .25 * h * h; }
        for (let it = 0; it < 3; it++) for (let i = 1; i <= n; i++) {
          b.copy(s.p[i]).sub(s.p[i - 1]); const L = b.length() || 1e-4, over = (L - s.len[i - 1] * S) / L; if (i === 1) s.p[i].addScaledVector(b, -over); else { s.p[i].addScaledVector(b, -over * .5); s.p[i - 1].addScaledVector(b, over * .5); }
          // stay outside the coat: never deeper than where the painter hung it
          const l = b.copy(s.p[i]).sub(this.pos).applyQuaternion(back).multiplyScalar(1 / S).sub(cp).applyQuaternion(ci), r = R.at[id[s.names[Math.min(i, n - 1)]]], keep = (r.z - c0.z) * 1.0; if (s.front > 0 ? l.z < keep : l.z > keep) { l.z = keep; } l.x = clamp(l.x, r.x - c0.x - .09, r.x - c0.x + .09); s.p[i].copy(l.applyQuaternion(cw).add(cp).multiplyScalar(S).applyQuaternion(yawQ).add(this.pos));
        }
      }
      for (let i = 0; i < n; i++) { b.copy(s.p[i + 1]).sub(s.p[i]).applyQuaternion(back).normalize(); const pq = pw.clone().invert(); b.applyQuaternion(pq); const q = new THREE.Quaternion().setFromUnitVectors(restDir(i).clone(), b); this.set(s.names[i], pw.clone().multiply(q)); }
    }
  }

  /** Take the light of the spot: six directions, and a shadow that falls away from the brightest side. */
  shine(cube: THREE.Vector3[]) {
    const lum = (v: THREE.Vector3) => v.x * .35 + v.y * .5 + v.z * .15, L = cube.map(lum); for (let i = 0; i < 6; i++) this.light.uCube.value[i].copy(cube[i]);
    const x = L[0] - L[1], z = L[4] - L[5], h = Math.hypot(x, z), all = L[0] + L[1] + L[4] + L[5] + 1e-3; const k = Math.min(1.25, (h / Math.max(L[2], .02)) * .95) / Math.max(h, 1e-4); this.toLight.value.lerp(new THREE.Vector3(x * k, 1, z * k), .12); this.shade.value = .22 + .34 * Math.min(1, (h / all) * 2.4);
  }
  at2(): V2 { return [this.pos.x, this.pos.z]; }
}
export { damp, ease, wrap };
