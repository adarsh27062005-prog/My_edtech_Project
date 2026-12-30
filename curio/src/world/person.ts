import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { PIPE } from "./glsl";
import type { Mood } from "./paint";
import { depthMaterial, LAYER } from "./shadow";
import { LIDS } from "./lids";
import { Keys, parcelOf, shut, shadowMaterial, skinLight, frontOf, skinMaterial, type Lit } from "./skin";
import { dutyAt, leg, strideAt, type Leg } from "./gait";
import type { V2, V3 } from "./place";
import { whole } from "./tiles";

// A walking, talking body. The legs follow measured human joint angles (gait.ts); on top of that each foot is
// planted in the world while it carries weight, the body has momentum and leans against it, and arms, head and
// cloth come along late. So nobody slides, and nobody starts, turns or stops like a machine.

/** Every body file holds two simpler ones for farther away (art-source/3d/mesh.mjs), and this is how many metres each may lie from the full one. */
const OFF = [.0022, .006];
type Rest = { names: string[]; parent: number[]; at: THREE.Vector3[]; off: THREE.Vector3[]; /** The full body, then the simpler ones. */ shapes: THREE.BufferGeometry[]; map: THREE.Texture; made: THREE.Texture; extras: Record<string, unknown>; hem: number; /** The middle of the lips. */ lips: THREE.Vector3 };
const shelf = new Map<string, Promise<Rest>>();
const gltf = new GLTFLoader();
/** A picture of somebody, unpacked away from the main thread (50 ms each on it). Once the graphics card has it, this copy is let go. */
async function picture(name: string, colour: boolean, small = true): Promise<THREE.Texture> {
  const r = await fetch(`/game/3d/people/${name}.webp`); if (!r.ok) throw new Error(`${name}: ${r.status}`); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = whole(new THREE.Texture(b), colour);
  t.flipY = false; t.generateMipmaps = small; if (!small) t.minFilter = THREE.LinearFilter; t.onUpdate = () => { t.onUpdate = null; b.close(); }; t.needsUpdate = true; return t;
}
let lids: Promise<void> | null = null;
/** Everybody's closed eyelids come in one small picture. Without it they stare. */
const loadLids = () => (lids ??= picture("lids", true, false).then((t) => { shut.value = t; }, () => { lids = null; }));

function loadBody(name: string): Promise<Rest> {
  let p = shelf.get(name);
  if (!p) {
    const pic = (n: string, colour: boolean) => picture(`${name}-${n}`, colour).then((t) => { t.anisotropy = colour ? 8 : 2; return t; });
    p = Promise.all([gltf.loadAsync(`/game/3d/people/${name}.glb`), pic("m", false), PIPE.fine ? pic("x", true) : null, loadLids()]).then(async ([g, made, large]) => {
      let mesh: THREE.SkinnedMesh | null = null; g.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) mesh = o as THREE.SkinnedMesh; });
      if (!mesh) throw new Error(`${name}: no body`); const m = mesh as THREE.SkinnedMesh, bones = m.skeleton.bones; g.scene.updateMatrixWorld(true);
      const at = bones.map((b) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld)), parent = bones.map((b) => bones.indexOf(b.parent as THREE.Bone)), small = (m.material as THREE.MeshStandardMaterial).map!, map = large ?? small; if (large) small.dispose(); else { whole(map, true); map.anisotropy = 8; }
      // how low the skirt or coat hangs
      let hem = 9; const J = m.geometry.getAttribute("skinIndex"), W = m.geometry.getAttribute("skinWeight"), Y = m.geometry.getAttribute("position"), low = new Set(bones.map((b, i) => (/^skirt\db$/.test(b.name) ? i : -1)));
      for (let i = 0; i < Y.count; i++) if (low.has(J.getX(i)) && W.getX(i) > .5) hem = Math.min(hem, Y.getY(i));
      // where the painter put the mouth
      const U = m.geometry.getAttribute("uv"), mo = (g.scene.userData ?? {}).mouth as number[] | undefined, lips = new THREE.Vector3(), head = at[bones.findIndex((b) => b.name === "head")]; let n = 0; if (mo) for (let i = 0; i < Y.count; i++) if (Math.abs(U.getX(i) - mo[0]) < mo[2] && Math.abs(U.getY(i) - mo[1]) < mo[3]) { lips.x += Y.getX(i); lips.y += Y.getY(i); lips.z += Y.getZ(i); n++; } if (n) lips.divideScalar(n); else lips.copy(head).add(ax.set(0, .05, .11));
      const lists = ((g.scene.userData ?? {}).simpler ?? []) as number[], shapes = [m.geometry, ...(await Promise.all(lists.map(async (i) => { const f = new THREE.BufferGeometry(); for (const n in m.geometry.attributes) f.setAttribute(n, m.geometry.attributes[n]); f.setIndex((await g.parser.getDependency("accessor", i)) as THREE.BufferAttribute); return f; })))];
      return { names: bones.map((b) => b.name), parent, lips, at, off: at.map((v, i) => (parent[i] < 0 ? v.clone() : v.clone().sub(at[parent[i]]))), shapes, map, made, extras: (g.scene.userData ?? {}) as Record<string, unknown>, hem };
    });
    shelf.set(name, p);
  }
  return p;
}

/** A world closes. Everybody's model stays in memory for the next one; what its graphics card had of them goes. */
export const leaveBodies = () => { shut.value?.dispose(); shut.value = null; lids = null; for (const p of shelf.values()) p.then((r) => { for (const o of [...r.shapes, r.map, r.made]) o.dispose(); }, () => undefined); shelf.clear(); };

const X = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);
const LEG: Leg = { x: 0, len: 1, pitch: 0 };
const m4 = new THREE.Matrix4(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3();
/** Orientation of a limb that points along dir and bends about hinge. */
function limb(dir: THREE.Vector3, hinge: THREE.Vector3, out: THREE.Quaternion) { ay.copy(dir).normalize().negate(); ax.copy(hinge).addScaledVector(ay, -hinge.dot(ay)).normalize(); az.crossVectors(ax, ay); return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); }
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

class Spring { x = 0; v = 0; step(target: number, k: number, c: number, dt: number) { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (k * (target - this.x) - c * this.v) * h; this.x += this.v * h; } return this.x; } }

/** Room for one body's bones while they are worked out: three columns of turning and one of shifting for each. */
const ROOM = new Float64Array(80 * 12);
/**
 * A body's bones as the card reads them, sixteen numbers each in a small picture. The library would keep an object for every bone and carry it
 * through the whole scene; here the pose has already worked out how each one is turned, and the rest is a page of sums, measured from the body itself.
 */
class Frame extends THREE.Skeleton {
  /** The pose has changed, and the card has not got it yet. */ stale = true;
  constructor(private rest: Rest, private turns: THREE.Quaternion[], private driven: boolean[], private hips: number, private hipsAt: THREE.Vector3) {
    super([], []); const n = rest.names.length, size = Math.max(4, Math.ceil(Math.sqrt(n * 4) / 4) * 4); this.boneMatrices = new Float32Array(size * size * 4); this.boneTexture = new THREE.DataTexture(this.boneMatrices as Float32Array<ArrayBuffer>, size, size, THREE.RGBAFormat, THREE.FloatType); this.boneTexture.needsUpdate = true;
  }
  /** Called by the library whenever the body is about to be drawn: for shadows, depth, mirrors and the picture itself. Only the first of them has work to do. */
  update() {
    if (!this.stale) return; this.stale = false; const { parent, at, off } = this.rest, M = ROOM, out = this.boneMatrices as Float32Array;
    for (let i = 0; i < parent.length; i++) {
      const p = parent[i], q = this.turns[i], a = at[i], k = i * 12, u = p * 12, o = i * 16; if (!this.driven[i]) { if (p < 0) q.identity(); else q.copy(this.turns[p]); }
      const x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2; let x, y, z;
      // Where the joint is: carried along by the bone it hangs on. Only the hips move by themselves.
      if (p < 0) { const l = i === this.hips ? this.hipsAt : off[i]; x = l.x; y = l.y; z = l.z; } else { const b = at[p], l = this.hipsAt, h = i === this.hips, ox = h ? l.x + b.x : a.x, oy = h ? l.y + b.y : a.y, oz = h ? l.z + b.z : a.z; x = M[u] * ox + M[u + 3] * oy + M[u + 6] * oz + M[u + 9]; y = M[u + 1] * ox + M[u + 4] * oy + M[u + 7] * oz + M[u + 10]; z = M[u + 2] * ox + M[u + 5] * oy + M[u + 8] * oz + M[u + 11]; }
      const a0 = (M[k] = 1 - yy - zz), a1 = (M[k + 1] = xy + wz), a2 = (M[k + 2] = xz - wy), b0 = (M[k + 3] = xy - wz), b1 = (M[k + 4] = 1 - xx - zz), b2 = (M[k + 5] = yz + wx), c0 = (M[k + 6] = xz + wy), c1 = (M[k + 7] = yz - wx), c2 = (M[k + 8] = 1 - xx - yy);
      out[o] = a0; out[o + 1] = a1; out[o + 2] = a2; out[o + 4] = b0; out[o + 5] = b1; out[o + 6] = b2; out[o + 8] = c0; out[o + 9] = c1; out[o + 10] = c2; out[o + 15] = 1;
      out[o + 12] = M[k + 9] = x - a0 * a.x - b0 * a.y - c0 * a.z; out[o + 13] = M[k + 10] = y - a1 * a.x - b1 * a.y - c1 * a.z; out[o + 14] = M[k + 11] = z - a2 * a.x - b2 * a.y - c2 * a.z;
    }
    this.boneTexture!.needsUpdate = true;
  }
}

type Foot = {
  side: 1 | -1; toe: number; heel: number;
  /** Where the flat sole stands in the world, and which way it points. */ x: number; z: number; y: number; yaw: number; down: boolean;
  /** Ankle seen from the body, and tilt of the sole (toes up positive). */ ankle: THREE.Vector3; pitch: number;
  /** What was left over when the foot came off the ground; fades out during the swing. */ off: THREE.Vector3; offPitch: number; offYaw: number;
  /** A step to stand comfortably again: 0 to 1, or -1 when there is none. */ step: number; over: number; from: THREE.Vector3; fromPitch: number; fromYaw: number; ahead: number;
  knee: THREE.Vector3;
};
/** How somebody carries themselves. 1 is ordinary. */
export type Manner = { stride?: number; arms?: number; bounce?: number; stoop?: number; sway?: number };
const MANNERS: Record<string, Manner> = {
  nani: { stride: .86, arms: .7, bounce: .8, stoop: .07 }, bua: { stride: .94, arms: .85, sway: 1.3 }, chachi: { stride: .92, arms: .8, sway: 1.3 }, "mrs-hall": { stride: .92, arms: .8, sway: 1.15 }, "clergy-wife": { stride: .9, arms: .7 },
  landlord: { arms: 1.1, sway: 1.35, bounce: .9 }, halwai: { stride: .94, sway: 1.4, bounce: .9 }, babu: { stride: .92, arms: .75, stoop: .03 }, clergyman: { stride: .92, arms: .7, stoop: .04 }, guard: { arms: .85, sway: 1.25 }, jaffers: { arms: 1.05, sway: 1.1 },
  pinky: { arms: 1.3, bounce: 1.35 }, bunty: { arms: 1.25, bounce: 1.25 }, boy: { arms: 1.25, bounce: 1.3 }, wren: { arms: 1.1, bounce: 1.12 }, griffin: { stride: 1.04, stoop: .03 },
};
/** Where a hand should be, seen from the chest (x = out to that side, y = up from the hips, z = forward). */
export type Reach = { at: V3; elbow?: V3; twist?: number; /** Fingers closed round something. */ fist?: number };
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
  torch: { right: { at: [.17, .19, .36], elbow: [.7, -.9, -.45], fist: 1 } },
  /** Bent low, going quietly. */
  sneak: { crouch: .42, lean: .18, hunch: .1 },
  sit: { sit: 1, left: { at: [.12, .05, .33], elbow: [.8, -.6, -.5] }, right: { at: [.12, .05, .33], elbow: [.8, -.6, -.5] } },
  cane: { right: { at: [.16, .06, .27], elbow: [1, -.6, -.4] }, left: { at: [.02, .05, -.15], elbow: [1, -.3, -.6], twist: 1 } },
};

export type StepEvent = { x: number; z: number; yaw: number; side: 1 | -1; run: number };

export class Person {
  readonly root = new THREE.Group(); readonly name: string; ready = false; /** Loaded, but its shaders are still being prepared: not drawn yet. */ waits = false;
  readonly pos = new THREE.Vector3(); yaw = 0;
  /** Wanted movement over the ground, metres a second. */
  want = { x: 0, z: 0 };
  /** What the eyes follow (a point in the world), or null. */
  look: THREE.Vector3 | null = null; pose: Pose = POSES.stand; talking = 0; fade = 1; /** Thinned out while they stand between the camera and the player. */ veil = 1; /** Kept out of walls as it walks. */ bound = false;
  onStep: ((e: StepEvent) => void) | null = null;
  /** How high the ground is where they stand. */ floor: ((x: number, z: number) => number) | null = null;
  speed = 0; readonly light = skinLight(); private own = new Float32Array(64); /** The light on them just now, for what they carry. */ get parcel() { return this.own; } private keys = new Keys(); readonly scale: number; radius = .3; /** Nobody walks through them, but they step aside: how much room they take. */ soft = 0; height = 1.74; private spread = 0; private belly = 0;
  private rest!: Rest; private frame!: Frame; /** Bones the pose turns by itself; the others follow whatever they hang on. */ private driven: boolean[] = []; private hipsAt = new THREE.Vector3(); private chains: Record<string, number[]> = {}; private id: Record<string, number> = {}; private W: Record<string, THREE.Quaternion> = {}; private restQ: Record<string, THREE.Quaternion> = {};
  private meshes: THREE.SkinnedMesh[] = []; private toLight = { value: new THREE.Vector3(.4, 1, .3) }; private shade = { value: .4 };
  /** Speed the way they are heading, the heading itself, and a slow shuffle that needs no turning. */ private v = 0; private course = 0; private slip = { x: 0, z: 0 }; private wall = { x: 0, z: 0 }; private yawV = 0; private face = 0; private push = 0;
  /** Where the stride is (0 to 1, from the left heel strike), and how much of it is walking at all, jogging, sprinting. */ private phase = 0; private w = 0; private run = 0; private sprint = 0; private cycling = false; private k = 0; private duty = .61; private hipGait = 0; private feet: Foot[] = []; private manner: Required<Manner>; private leg = .86; /** Hip height on straight legs. */ private tall = .95;
  /** A jump: seconds since it began (or -1), height off the ground, speed upwards, and how much of it is a leap forward rather than a hop on the spot. */ private hopAt = -1; private hop = 0; private hopV = 0; private hopTop = 3.8; private leap = 0; private leadLeg = 0; private airW = 0; private squat = 0; private armJ = new Spring(); private again = 0; private org = new THREE.Vector3(); private drop = { value: 0 };
  /** Something that just caught their eye, and for how long. */ private notice = { at: new THREE.Vector3(), t: 0 };
  /** Braking hard enough to scrape the ground. */ get skids() { return this.push < -5.5 && this.speed > 1.8 && !this.airborne; }
  /** Somebody walked into them, coming this way over the ground. */
  nudge(x: number, z: number, k: number, from?: THREE.Vector3) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.leanS.v += (x * s + z * c) * k; this.rollS.v -= (x * c - z * s) * k * .8; this.armS[0].v += k * .7; this.armS[1].v += k * .7; if (from) { this.notice.at.copy(from); this.notice.t = 1.6; } }
  onHop: ((what: "up" | "down", hard: number) => void) | null = null;
  private leanS = new Spring(); private rollS = new Spring(); private dip = new Spring(); private armS = [new Spring(), new Spring()]; private sag = 0; private hipX = 0; private onLeg = 1; private legAt = 3; private weight = 0; private headYaw = 0; private headPitch = 0; private clock = Math.random() * 40;
  /** Where they glance when nothing else holds their eye: an angle over the ground, or null. */ glance: number | null = null;
  private skirt: { a: number; n: THREE.Vector3; out: Spring; side: Spring; low: Spring; la: number; lb: number; ra: number; rb: number; ya: number; yb: number }[] = [];
  private strands: { names: string[]; p: THREE.Vector3[]; q: THREE.Vector3[]; len: number[]; front: number }[] = [];
  private armW = [0, 0]; private armAt = [new THREE.Vector3(), new THREE.Vector3()]; private armTwist = [0, 0]; /** Something in the world a hand holds: where it is just now (1 = the left hand, -1 = the right). */ grip: { at: THREE.Vector3; side: 1 | -1 } | null = null; private gripW = [0, 0]; private fist = [0, 0]; private gripAt = [new THREE.Vector3(), new THREE.Vector3()]; private gesture: Gesture = "none"; private gestureT = 0; private poseNow = { sit: 0, crouch: 0, lean: 0, hunch: 0 };
  private blinkAt = 1; private mouth = 0;

  /** Whether they stop light and stand in the depth picture: not while they are thinned out or unseen. */ private solid = { value: 1 };
  /** Draw only what can be seen from here: nothing off screen, far away a simpler body (from where that is less than half a point off), no shadow beyond that. */
  seen = true;
  /** Seconds into a breath, how much out of breath they are, and which puff of it comes next. */ readonly lungs = { t: Math.random() * 3, hard: 0, n: 0 };
  /** They took a new pose or place. */ private stirred = true;
  /** d: how far from the camera; reach: from how many metres on something one metre big is half a point. */
  detail(seen: boolean, d: number, reach: number) {
    this.seen = seen; const [skin, shade, front] = this.meshes; if (!skin || !this.rest) return; const out = this.fade * this.veil, ghost = this.light.uGhost.value, S = this.rest.shapes; let l = 0; while (l < S.length - 1 && d - .7 > OFF[l] * this.scale * reach) l++; const g = S[l];
    // See-through: painted after everything else, their nearest surface only (`front` finds it).
    this.light.uFade.value = out; this.thin = out < .995 || (!PIPE.live && ghost > .01); (skin.material as THREE.Material).transparent = this.thin; skin.renderOrder = this.thin ? 13 : 4; const there = seen && out > .01; skin.visible = there; front.visible = there && (this.thin || this.fresh > 0); if (seen && this.fresh > 0) this.fresh--;
    shade.visible = PIPE.cast ? seen || d < 9 : seen && d < 28; this.solid.value = Math.min(1, this.fade * 2);
    if (PIPE.cast) { if (ghost > .45) shade.layers.disable(LAYER.caster); else shade.layers.enable(LAYER.caster); /* glass throws no shadow */ if (out < .5) shade.layers.disable(LAYER.depth); else shade.layers.enable(LAYER.depth); }
    if (skin.geometry !== g) for (const m of this.meshes) m.geometry = g;
    if (there) parcelOf(this.light, this.own);
    if (this.warm > 0 && shade.visible && --this.warm === 0) for (const m of this.meshes) m.frustumCulled = true;
  }
  /** See-through just now; and for how many frames `front` is still drawn anyway, so that the card has its program ready. */ private thin = false; private fresh = 2;
  /** Pictures in which the body is drawn wherever it stands, so that the card has got it; from then on a lamp's shadow picture leaves out whoever is not in it. */ private warm = 3;
  /** Whether they are drawn upside down for puddles and wet stone. */
  set twin(on: boolean) { const [skin, , front] = this.meshes; if (!skin || skin.layers.isEnabled(0) === on) return; skin.layers.set(on ? 0 : 1); front.layers.set(on ? 0 : 1); }
  /** The card has a program of its own for see-through people. It asks for it when somebody is thin the first time they are drawn, so both get ready beforehand. */
  seeThrough(on: boolean) { const skin = this.meshes[0]; if (skin) (skin.material as THREE.Material).transparent = on; }
  /** Left out of the picture for a moment (they are glass, and this is what stands behind them). */
  bare(gone: boolean) { const [skin, , front] = this.meshes; if (skin) { skin.visible = !gone && this.seen; front.visible = skin.visible && this.thin; } }
  constructor(name: string, scale = 1) { this.name = name; this.scale = scale; this.root.visible = false; this.manner = { stride: 1, arms: 1, bounce: 1, stoop: 0, sway: 1, ...MANNERS[name] }; }

  async load(mood: Mood, tint?: THREE.ColorRepresentation): Promise<this> {
    const r = (this.rest = await loadBody(this.name)), s = this.scale;
    r.names.forEach((n, i) => { this.id[n] = i; this.W[n] = new THREE.Quaternion(); }); this.hipsAt.copy(r.off[this.id.hips]); for (const n of r.names) { const c: number[] = []; for (let i = this.id[n]; i >= 0; i = r.parent[i]) c.unshift(i); this.chains[n] = c; }
    const skeleton = (this.frame = new Frame(r, r.names.map((n) => this.W[n]), this.driven, this.id.hips, this.hipsAt)), root = this.root;
    root.updateMatrixWorld = () => { if (this.stirred) { this.stirred = false; THREE.Object3D.prototype.updateMatrixWorld.call(root, true); } };
    if (tint) this.light.uTintBody.value.set(tint);
    const skin = skinMaterial(r.map, r.made, mood, this.own), mats = [skin, PIPE.cast ? depthMaterial({ skin: true, fade: this.solid }) : shadowMaterial(mood, this.light, this.toLight, this.shade, this.drop), frontOf(skin)];
    mats.forEach((m, i) => { const k = new THREE.SkinnedMesh(r.shapes[0], m); k.bindMode = THREE.DetachedBindMode; k.bind(skeleton, new THREE.Matrix4()); k.frustumCulled = false; k.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9 / s, 0), 1.7 / s); k.renderOrder = [4, 1, 12][i]; if (i === 1 && PIPE.cast) { k.layers.set(LAYER.depth); k.layers.enable(LAYER.caster); } this.root.add(k); this.meshes.push(k); });
    this.root.scale.setScalar(s); this.height = (r.extras.height as number | undefined) ?? 1.74; this.spread = (r.extras.arm as number | undefined) ?? 0; this.belly = Math.max(0, ((r.extras.front as number | undefined) ?? .115) - .115);
    // Rest directions, so every limb can be aimed by where it should point.
    const dir = (a: string, b: string) => r.at[this.id[b]].clone().sub(r.at[this.id[a]]);
    for (const S of ["L", "R"]) {
      for (const [a, b] of [["thigh", "shin"], ["shin", "foot"], ["upperArm", "foreArm"], ["foreArm", "hand"]]) if (this.id[a + S] !== undefined) this.restQ[a + S] = limb(dir(a + S, b + S), X, new THREE.Quaternion()).invert();
    }
    for (const side of [1, -1] as const) { const S = side > 0 ? "L" : "R", a = r.at[this.id["foot" + S]], t = r.at[this.id["toe" + S]]; this.feet.push({ side, toe: Math.hypot(t.x - a.x, t.z - a.z), heel: .07, x: 0, z: 0, y: 0, yaw: 0, down: true, ankle: new THREE.Vector3(), pitch: 0, off: new THREE.Vector3(), offPitch: 0, offYaw: 0, step: -1, over: .3, from: new THREE.Vector3(), fromPitch: 0, fromYaw: 0, ahead: 0, knee: new THREE.Vector3() }); }
    this.leg = r.off[this.id.shinL].length() + r.off[this.id.footL].length(); this.tall = r.at[this.id.footL].y + this.leg - r.off[this.id.thighL].y;
    // Coat panels: eight strings of two bones, numbered from the back round by the character's left.
    for (let k = 0; k < 12; k++) {
      const i = this.id[`skirt${k}a`], j = this.id[`skirt${k}b`]; if (i === undefined || j === undefined) continue; const A = r.at[i], B = r.at[j], h = r.at[this.id.hips]; const n = new THREE.Vector3(B.x, 0, B.z - h.z * .6).normalize(), lb = Math.max(.05, B.y - r.hem), grow = new THREE.Vector3(B.x - A.x, 0, B.z - A.z).multiplyScalar(lb / Math.max(.05, A.y - B.y));
      this.skirt.push({ a: k, n, out: new Spring(), side: new Spring(), low: new Spring(), la: A.y - B.y, lb, ra: Math.abs(B.x * n.x + (B.z - h.z) * n.z), rb: Math.abs((B.x + grow.x) * n.x + (B.z + grow.z - h.z) * n.z), ya: B.y, yb: r.hem });
    }
    for (const base of ["scarf", "scarfR", "braid", "braidL", "braidR", "veil"]) { const names: string[] = []; for (let k = 1; this.id[base + k] !== undefined; k++) names.push(base + k); if (names.length > 1) { const pts = names.map((n) => r.at[this.id[n]]), len = pts.slice(1).map((p, i) => p.distanceTo(pts[i])); len.push(len[len.length - 1]); this.strands.push({ names, p: [], q: [], len, front: Math.sign(pts[0].z - r.at[this.id.chest].z) || 1 }); } }
    const l = LIDS[this.name]; if (l) { this.light.uLid.value = l.cell; for (let i = 0; i < 2; i++) { this.light.uEyes.value[i].fromArray(l.at[i]); this.light.uBalls.value[i].fromArray(l.ball[i]); } } const mo = r.extras.mouth as number[] | undefined; if (mo) this.light.uMouth.value.set(mo[0], mo[1], mo[2], mo[3]);
    this.ready = true; this.root.visible = !this.waits; this.place(this.pos.x, this.pos.z, this.yaw);
    return this;
  }

  /** What this body is painted with. */ get paints(): THREE.Texture[] { return this.ready ? [this.rest.map, this.rest.made] : []; }
  dispose() { this.root.removeFromParent(); for (const m of this.meshes) (m.material as THREE.Material).dispose(); this.frame?.dispose(); }

  /** Put the person somewhere at once, standing still. */
  place(x: number, z: number, yaw: number) {
    this.pos.set(x, this.floor?.(x, z) ?? 0, z); this.yaw = this.face = this.course = yaw; this.yawV = this.v = this.speed = this.push = this.w = this.run = this.sprint = this.k = this.sag = 0; this.cycling = false; this.hopAt = -1; this.hop = this.hopV = this.airW = this.squat = this.leap = 0; this.want.x = this.want.z = this.slip.x = this.slip.z = this.wall.x = this.wall.z = 0;
    if (this.ready) { this.poseNow.sit = this.pose.sit ?? 0; for (const f of this.feet) this.stand(f); } for (const s of this.strands) s.p = [];
    this.root.position.copy(this.pos); this.root.rotation.y = yaw; if (this.ready) this.update(1e-4);
  }
  turnTo(x: number, z: number) { this.face = Math.atan2(x - this.pos.x, z - this.pos.z); }
  faceYaw(y: number) { this.face = y; }
  play(g: Gesture) { this.gesture = g; this.gestureT = 0; }
  /** Where a joint is in the world, as they stand now. */
  joint(name: string, out: THREE.Vector3): boolean { if (!this.ready || this.id[name] === undefined) return false; const S = this.scale, c = Math.cos(this.yaw) * S, s = Math.sin(this.yaw) * S, a = this.jointAt(name, out), x = a.x, z = a.z; out.set(this.org.x + x * c + z * s, this.org.y + a.y * S, this.org.z - x * s + z * c); return true; }
  /** Carried along by what they sit in: everything about them goes with it, and nothing needs posing again. */
  carry(x: number, y: number, z: number) {
    const dx = x - this.pos.x, dy = y - this.pos.y, dz = z - this.pos.z; this.pos.set(x, y, z); this.org.set(x, y + this.hop, z); this.root.position.copy(this.org); this.stirred = true;
    for (const f of this.feet) { f.x += dx; f.y += dy; f.z += dz; } for (const s of this.strands) for (const l of [s.p, s.q]) for (const q of l) { q.x += dx; q.y += dy; q.z += dz; }
  }
  /** Where their lips are in the world, and which way over the ground the face points. */
  mouthAt(out: THREE.Vector3, way: THREE.Vector3) {
    if (!this.ready) { way.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); return this.headAt(out); } const R = this.rest, S = this.scale, c = Math.cos(this.yaw), s = Math.sin(this.yaw), q = this.W.head; this.jointAt("head", out).add(way.copy(R.lips).sub(R.at[this.id.head]).applyQuaternion(q)); const { x, z } = out; out.set(this.org.x + (x * c + z * s) * S, this.org.y + out.y * S, this.org.z + (z * c - x * s) * S);
    way.set(0, 0, 1).applyQuaternion(q); const a = way.x, b = way.z, l = Math.hypot(a, b) || 1; way.set((a * c + b * s) / l, 0, (b * c - a * s) / l); return out;
  }
  headAt(out: THREE.Vector3) { return out.set(this.pos.x, this.root.position.y + (this.height - .16 - this.poseNow.sit * .42 - this.poseNow.crouch * .45) * this.scale, this.pos.z); }

  /** Where a foot rests when they just stand, seen from the body. */
  private home(f: Foot, out: THREE.Vector3) { return out.set(f.side * (.098 + this.poseNow.crouch * .05), this.rest.at[this.id["foot" + (f.side > 0 ? "L" : "R")]].y, -.022 + f.side * .02 * (1 - this.poseNow.sit) + this.poseNow.sit * .42); }
  /** Put a foot down in its resting place at once. */
  private stand(f: Foot) { const h = this.toWorld(this.home(f, ax)); f.x = h.x; f.z = h.z; f.y = this.floor?.(h.x, h.z) ?? 0; f.yaw = this.yaw + f.side * .09; f.down = true; f.step = -1; f.pitch = 0; }

  /** Ankle place when the flat sole's spot is at (0,0) and the foot tilts: on the heel for toes up, on the ball for toes down. */
  private roll(f: Foot, pitch: number, out: THREE.Vector3) {
    const h = this.rest.at[this.id["foot" + (f.side > 0 ? "L" : "R")]].y; if (pitch >= 0) { const c = Math.cos(pitch), s = Math.sin(pitch); return out.set(0, h * c + f.heel * s, -f.heel + f.heel * c - h * s); }
    const b = -pitch, c = Math.cos(b), s = Math.sin(b); return out.set(0, h * c + f.toe * s, f.toe + h * s - f.toe * c);
  }

  /** Move and pose for this frame. settle keeps the body out of walls. */
  update(dt: number, settle?: (p: THREE.Vector3) => void) {
    if (!this.ready) return; dt = Math.min(dt, .08); this.clock += dt; this.move(dt, settle); this.leaping(dt); this.org.set(this.pos.x, this.pos.y + this.hop, this.pos.z); if (this.airborne) this.fly(dt); else this.tread(dt); this.pose_(dt);
    this.root.position.copy(this.org); this.drop.value = this.hop; this.root.rotation.y = this.yaw; this.light.uFade.value = this.fade * this.veil; this.root.visible = !this.waits && this.fade > .01; this.stirred = this.frame.stale = true;
  }

  /** Off the ground just now. */ get airborne() { return this.hopAt >= 0 && this.hop > 0; } get height0() { return this.hop; }
  /** Jump: bend, push off, tuck, land on bent knees. On the run it becomes a leap, one leg in front. */
  jump(): boolean { if (!this.ready || this.poseNow.sit > .1 || this.pose.sit) return false; if (this.hopAt >= 0) { if (this.hopV < 0) this.again = .16; return false; } this.hopAt = 0; return true; }
  private leaping(dt: number) {
    this.again = Math.max(0, this.again - dt); const load = lerp(.12, .055, ease(.4, 3, this.v)), G = 15.5; if (this.hopAt < 0) { this.squat = damp(this.squat, 0, 16, dt); this.airW = damp(this.airW, 0, 11, dt); return; }
    this.hopAt += dt; if (this.hop <= 0 && this.hopV === 0) {
      this.squat = ease(0, 1, this.hopAt / load) * lerp(.17, .07, ease(.4, 3, this.v)); if (this.hopAt < load) return;
      const size = this.leg / .86; this.hopV = this.hopTop = Math.sqrt(2 * G * lerp(.44, .52, ease(1, 4.5, this.v)) * size * this.scale); this.hop = 1e-4; this.leap = ease(.7, 2.4, this.v);
      const f = this.feet, back = f[0].down !== f[1].down ? (f[0].down ? 0 : 1) : f[0].ankle.z < f[1].ankle.z ? 0 : 1; this.leadLeg = 1 - back; this.cycling = false;
      for (const q of f) { q.down = false; q.step = -1; q.from.copy(q.ankle); q.fromPitch = q.pitch; q.fromYaw = wrap(q.yaw - this.yaw); } this.onHop?.("up", this.leap);
    }
    this.squat = damp(this.squat, 0, 26, dt); this.airW = damp(this.airW, 1, 16, dt); this.hop += (this.hopV - G * dt * .5) * dt; this.hopV -= G * dt; if (this.hop > 0) return;
    // Down again: the knees take it.
    const hit = -this.hopV; this.hop = 0; this.hopV = 0; this.hopAt = -1; this.dip.v += hit * lerp(.95, .5, this.leap); this.leanS.v += lerp(1.5, .9, this.leap); this.v *= .93;
    if (this.leap > .35 && this.v > .6) { const i = this.leadLeg, p = Math.max(.004, this.duty - .488); this.cycling = true; this.phase = (p - i * .5 + 2) % 1; this.hipGait = this.tall + this.ride(this.k); this.land(this.feet[i], 1); this.lift(this.feet[1 - i], p + .5); }
    else for (const f of this.feet) this.land(f, 1);
    this.onHop?.("down", hit / 3.8); if (this.again > 0) { this.again = 0; this.hopAt = 0; }
  }
  /** The legs while nothing holds them: pushed straight, drawn up, then reaching for the ground. */
  private fly(dt: number) {
    void dt; const L = this.leg, t = clamp((this.hopTop - this.hopV) / (2 * this.hopTop), 0, 1), up = Math.sin(Math.PI * t), take = ease(0, .38, t), k = this.leap;
    this.feet.forEach((f, i) => {
      const lead = i === this.leadLeg, h = this.home(f, ax), y0 = h.y, z0 = h.z;
      // straight up and down
      const y1 = y0 + L * .30 * up ** 1.3, z1 = z0 + L * .13 * up, p1 = -.75 * (1 - ease(0, .3, t)) - .42 * up + .12 * ease(.8, 1, t);
      // a leap: the front knee drives up and the leg reaches out, the back leg trails with its heel high
      const y2 = lead ? y0 + L * (.40 * Math.sin(Math.PI * Math.min(1, t * 1.02) ** .85) + .012) : y0 + L * (.13 + .30 * ease(.05, .6, t)), z2 = lead ? L * (.40 * ease(-.1, .45, t) - .10 * ease(.7, 1, t)) : -L * (.42 - .12 * ease(.55, 1, t)), p2 = lead ? lerp(-.35, .24, ease(.2, .85, t)) : -1.25;
      ay.set(lerp(h.x, f.side * .055, k), lerp(y1, y2, k), lerp(z1, z2, k)); f.ankle.lerpVectors(f.from, ay, take); f.pitch = lerp(f.fromPitch, lerp(p1, p2, k), ease(0, .3, t)); f.yaw = this.yaw + lerp(f.fromYaw, f.side * lerp(.12, .05, k), take);
      const low = this.roll(f, f.pitch, ax).y - this.hop / this.scale; f.ankle.y = Math.max(f.ankle.y, low);
    });
    this.w = damp(this.w, k * .55, 8, dt);
  }

  /** Momentum. They turn into the way they want to go, pick up speed over a step or two, and need a moment to stop. */
  private move(dt: number, settle?: (p: THREE.Vector3) => void) {
    const { pos, wall: W, slip } = this; let wx = this.want.x, wz = this.want.z, goal = Math.hypot(wx, wz);
    // Something in the way: go along it. Straight at it, and they stop rather than walk on the spot.
    if (goal > .05 && settle && dt > 1e-3) {
      const probe = ax.set(pos.x + (wx / goal) * .07, pos.y, pos.z + (wz / goal) * .07), qx = probe.x, qz = probe.z; settle(probe); const nx = probe.x - qx, nz = probe.z - qz, hit = Math.hypot(nx, nz), on = hit > .006; W.x = damp(W.x, on ? nx / hit : 0, on ? 30 : 9, dt); W.z = damp(W.z, on ? nz / hit : 0, on ? 30 : 9, dt);
      const n = Math.hypot(W.x, W.z); if (n > .25) { const ux = W.x / n, uz = W.z / n, into = wx * ux + wz * uz; if (into < 0) { wx -= ux * into; wz -= uz * into; const l = Math.hypot(wx, wz); if (l < goal * .32) { goal = 0; } else { goal = Math.max(l, goal * .7); wx *= goal / l; wz *= goal / l; } } }
    } else W.x = W.z = 0;
    // Between a brisk walk and a jog there is a speed nobody likes: take one or the other.
    const size = Math.sqrt(this.leg / .86) * this.scale, g = goal / size; if (g > 1.95 && g < 2.55) { const to = (this.run > .5 ? 2.55 : 1.95) * size; wx *= to / goal; wz *= to / goal; goal = to; }
    const going = goal > .4, fast = ease(.8, 4.4, this.v); if (going) this.face = Math.atan2(wx, wz);
    const turn = wrap(this.face - this.yaw), most = (going ? lerp(10, 4.8, fast) : 5.2) * (this.airborne ? .3 : 1); this.yawV = damp(this.yawV, clamp(turn * (going ? lerp(11, 7.5, fast) : 6), -most, most), lerp(20, 11, fast), dt); if (Math.abs(turn) < .004 && Math.abs(this.yawV) < .02) this.yawV = 0; this.yaw = wrap(this.yaw + this.yawV * dt);
    // Turning sharply costs speed; turning right round means stopping first.
    const aim = going ? goal * ease(-.62, .48, Math.cos(turn)) : 0, was = this.v, air = this.hopAt >= 0 && this.airborne, up = air ? 1.6 : lerp(7.4, 5.4, ease(0, 3, this.v)); this.v = Math.max(0, this.v + clamp((aim - this.v) * 9, air ? -1.2 : -9.5, up) * dt); if (aim < .01 && this.v < .06) this.v = 0;
    this.course = this.v < .3 ? this.yaw : wrap(this.course + wrap(this.yaw - this.course) * (1 - Math.exp(-lerp(26, 9, fast) * dt))); slip.x = damp(slip.x, going ? 0 : wx, 9, dt); slip.z = damp(slip.z, going ? 0 : wz, 9, dt);
    const px = pos.x, pz = pos.z; pos.x += (Math.sin(this.course) * this.v + slip.x) * dt; pos.z += (Math.cos(this.course) * this.v + slip.z) * dt; 
    // Whatever they ran into eases them out rather than throwing them clear in one frame.
    if (settle && (goal > .01 || this.v > .02)) { const ix = pos.x, iz = pos.z; settle(pos); const ox = pos.x - ix, oz = pos.z - iz, out = Math.hypot(ox, oz), most = (this.v + 2.4) * dt; if (out > most) { pos.x = ix + (ox / out) * most; pos.z = iz + (oz / out) * most; } }
    const real = dt < 1e-3 ? 0 : Math.min(8, Math.hypot(pos.x - px, pos.z - pz) / dt); if (real < this.v - .1) this.v = damp(this.v, real, 16, dt); this.speed = real; this.push = dt < 1e-3 ? 0 : damp(this.push, clamp((this.v - was) / dt, -11, 11), 18, dt);
    if (this.floor) { const y = this.floor(pos.x, pos.z); pos.y = Math.abs(y - pos.y) > 1.2 ? y : damp(pos.y, y, 13, dt); }
  }

  /**
   * How high the hips are over the stride, against standing: lowest just after a foot lands, up over the straight leg;
   * in a run, down on the bent leg and up in the air. Fitted so that knees bend as much as real ones do.
   */
  private ride(k: number, phase = this.phase) {
    const c = (drop: number, up: number, at: number, up2: number, at2: number) => -drop + this.manner.bounce * (up * Math.cos((phase - at) * Math.PI * 4) + up2 * Math.cos((phase - at2) * Math.PI * 8)), a = Math.min(1.35, .3 + .7 * k * k), r = this.run, s = this.sprint;
    return this.leg * (c(.021, .0145, .31, .0058, .197) * a * (1 - r) + c(.039, .029, .356, .012, .072) * r * (1 - s) + c(.062, .034, .32, .004, .04) * r * s);
  }
  /** The ankle as the gait curves have it, seen from the body. */
  private onCurve(f: Foot, p: number, out: THREE.Vector3, hipAt = this.hipGait): number {
    leg(p, this.duty, this.run, this.sprint, this.share, LEG); const L = this.leg, k = this.k, much = Math.min(1, .4 + .6 * k), x = LEG.x * k, len = 1 - (1 - LEG.len) * much, hip = this.rest.at[this.id.hips]; out.set(f.side * lerp(.06, .047, this.run), hipAt + this.rest.off[this.id["thigh" + (f.side > 0 ? "L" : "R")]].y - L * Math.sqrt(Math.max(.04, len * len - x * x)), hip.z + L * x); return LEG.pitch * Math.min(1, .3 + .7 * k);
  }
  private get share() { const R = this.rest; return R.off[this.id.shinL].length() / this.leg; }
  private lift(f: Foot, p: number) { f.down = false; f.step = -1; const pitch = this.onCurve(f, p, ay); f.off.copy(f.ankle).sub(ay); f.offPitch = f.pitch - pitch; f.offYaw = wrap(f.yaw - this.yaw - f.side * lerp(.09, .05, this.run)); }
  private land(f: Foot, run: number) { const a = f.yaw - this.yaw, r = this.roll(f, f.pitch, ax).z, h = this.toWorld(ay.set(f.ankle.x - Math.sin(a) * r, 0, f.ankle.z - Math.cos(a) * r)); f.x = h.x; f.z = h.z; f.y = this.floor?.(h.x, h.z) ?? this.pos.y; f.down = true; f.step = -1; this.onStep?.({ x: f.x, z: f.z, yaw: f.yaw, side: f.side, run }); }
  private settle(f: Foot, over: number, ahead = 0) { f.down = false; f.step = 0; f.over = over; f.ahead = ahead; f.from.copy(f.ankle); f.fromPitch = f.pitch; f.fromYaw = wrap(f.yaw - this.yaw); }

  /** Which foot is where. */
  private tread(dt: number) {
    const S = this.scale, L = this.leg, size = Math.sqrt(L / .86), u = this.speed / S / size, wish = Math.hypot(this.want.x, this.want.z) / S / size, moving = this.v > .3 || (wish > .4 && this.speed + Math.abs(this.yawV) * .1 > .12);
    this.run = damp(this.run, ease(2.0, 2.55, u), 9, dt); this.sprint = damp(this.sprint, ease(3.6, 4.9, u), 6, dt); this.w = damp(this.w, moving ? 1 : 0, moving ? 12 : 8, dt); const { run, sprint } = this, turn = wrap(this.face - this.yaw);
    const stride = strideAt(Math.max(u, .35), run) * (L / .86) * this.manner.stride * (this.rest.hem < .4 ? .9 : 1), T = clamp(stride / Math.max(u * size, wish * size * .62, .3), .5, 1.15), duty = (this.duty = dutyAt(u, run));
    // How far the legs must open so that the planted foot covers just the ground the body does.
    { const f = this.feet[0], m = Math.min(1, .3 + .7 * this.k); leg(0, duty, run, sprint, this.share, LEG); const x0 = LEG.x, z0 = this.roll(f, LEG.pitch * m, ax).z; leg(duty - .002, duty, run, sprint, this.share, LEG); const x1 = LEG.x, z1 = this.roll(f, LEG.pitch * m, ax).z; this.k = damp(this.k, clamp((u * size * T * duty - z1 + z0) / (L * (x0 - x1)), 0, 1.3), 16, dt); }
    if (moving && !this.cycling) {
      this.cycling = true; let i = this.feet.findIndex((f) => !f.down); const air = i >= 0; if (!air) { const z = this.feet.map((f) => { const l = this.toLocal(f.x, f.z, ax); return l.z; }); i = turn > .5 ? 0 : turn < -.5 ? 1 : z[0] <= z[1] ? 0 : 1; }
      const p = duty + (air ? clamp(this.feet[i].step, 0, .7) * (1 - duty) : 0) + .002; this.phase = (p - i * .5 + 1) % 1; this.hipGait = this.tall + this.ride(this.k); this.lift(this.feet[i], p);
    } else if (!moving && this.cycling && !this.feet.some((f, i) => !f.down && (this.phase + i * .5) % 1 > duty + (1 - duty) * .5)) { this.cycling = false; for (const f of this.feet) if (!f.down) this.settle(f, lerp(.24, .2, run), this.v * .13 / S); }
    if (this.cycling) this.phase = (this.phase + dt / T) % 1; this.hipGait = this.tall + this.ride(this.k);
    if (!this.cycling && this.poseNow.sit < .5 && this.feet.every((f) => f.down)) { let bad: Foot | null = null, most = 1; for (const f of this.feet) { const h = this.home(f, ax), l = this.toLocal(f.x, f.z, ay), e = Math.max(Math.hypot(h.x - l.x, h.z - l.z) / .07, Math.abs(wrap(f.yaw - this.yaw - f.side * .09)) / .4); if (e > most) { most = e; bad = f; } } if (bad) this.settle(bad, Math.abs(this.yawV) > 2 ? .24 : .32); }
    this.feet.forEach((f, i) => {
      const p = (this.phase + i * .5) % 1, down = p < duty, rest = this.rest.at[this.id["foot" + (f.side > 0 ? "L" : "R")]].y;
      if (this.cycling) { if (down && !f.down) this.land(f, run); else if (!down && f.down) this.lift(f, p); }
      if (f.down) {
        if (this.cycling) { leg(p, duty, run, sprint, this.share, LEG); f.pitch = damp(f.pitch, LEG.pitch * Math.min(1, .3 + .7 * this.k), 60, dt); } else { const to = -clamp((-.15 - this.toLocal(f.x, f.z, ay).z / this.leg) * 2.6, 0, .8); f.pitch += clamp((to - f.pitch) * 12, -3.2, 5) * dt; }
        // A foot that carries weight stays where it is; if the body turns a long way over it, it swivels on the ball.
        const over = wrap(f.yaw - this.yaw), most = this.cycling ? .62 : .9; if (Math.abs(over) > most) f.yaw = this.yaw + Math.sign(over) * lerp(Math.abs(over), most, 1 - Math.exp(-18 * dt));
        const a = f.yaw - this.yaw, r = this.roll(f, f.pitch, ax), y = r.y, z = r.z, l = this.toLocal(f.x, f.z, ay); f.ankle.set(l.x + z * Math.sin(a), y + (f.y - this.pos.y) / S, l.z + z * Math.cos(a)); return;
      }
      if (f.step >= 0) {
        f.step += dt / f.over; const t = Math.min(1, f.step), e = t * t * (3 - 2 * t), h = this.home(f, ax); f.ankle.lerpVectors(f.from, h.setZ(h.z + f.ahead), e); f.pitch = lerp(f.fromPitch, 0, ease(0, .8, t)) - .3 * Math.sin(Math.PI * t) * (1 - t); f.yaw = this.yaw + lerp(f.fromYaw, f.side * .09, e);
        const at = this.toWorld(f.ankle), g = ((this.floor?.(at.x, at.z) ?? this.pos.y) - this.pos.y) / S; f.ankle.y = lerp(f.from.y, rest + g, e) + .045 * Math.sin(Math.PI * t) ** 1.3; f.ankle.y = Math.max(f.ankle.y, g + this.roll(f, f.pitch, ax).y); if (t >= 1) { f.pitch = 0; this.land(f, 0); } return;
      }
      const t = (p - duty) / (1 - duty), left = 1 - ease(0, .85, t), pitch = this.onCurve(f, p, ay); f.ankle.copy(ay).addScaledVector(f.off, left); f.pitch = pitch + f.offPitch * left; f.yaw = this.yaw + f.side * lerp(.09, .05, run) + f.offYaw * left + this.yawV * .05 * t;
      // Just before it lands the foot already swings back to meet the ground, as runners' feet do; a foot that lands at full speed looks like a stamp.
      if (t > .68) { leg(.9995, duty, run, sprint, this.share, LEG); const x1 = LEG.x; leg(.9795, duty, run, sprint, this.share, LEG); const miss = -u * size * T * (1 - duty) - ((x1 - LEG.x) / .02) * (1 - duty) * L * this.k; f.ankle.z += Math.min(0, miss) * .75 * (t - 1) * ((t - .68) / .32) ** 2; }
      const at = this.toWorld(f.ankle), g = ((this.floor?.(at.x, at.z) ?? this.pos.y) - this.pos.y) / S, low = g + this.roll(f, f.pitch, ax).y;
      // Where the curve would put the foot down is not quite the ground: close that gap over the whole swing, so the knee never has to jump.
      const end = this.roll(f, this.onCurve(f, .0005, ay, this.tall + this.ride(this.k, 0)), ax).y - ay.y; f.ankle.y = Math.max(f.ankle.y + (end + g) * ease(.1, 1, t), low + .014 * Math.sin(Math.PI * t));
    });
  }
  private toLocal(x: number, z: number, out: THREE.Vector3) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), dx = x - this.pos.x, dz = z - this.pos.z; return out.set((dx * c - dz * s) / this.scale, 0, (dx * s + dz * c) / this.scale); }
  private toWorld(a: THREE.Vector3) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), x = a.x * this.scale, z = a.z * this.scale; return { x: this.pos.x + x * c + z * s, z: this.pos.z - x * s + z * c }; }

  private set(name: string, world: THREE.Quaternion) { const i = this.id[name]; if (i === undefined) return; this.driven[i] = true; this.W[name].copy(world); }
  /** Turn a bone by turn, measured from the bone it hangs on. */
  private inherit(name: string, turn?: THREE.Quaternion) {
    const i = this.id[name]; if (i === undefined) return; const p = this.rest.parent[i], q = this.W[name]; this.driven[i] = true;
    if (p < 0) { if (turn) q.copy(turn); else q.identity(); } else { q.copy(this.W[this.rest.names[p]]); if (turn) q.multiply(turn); }
  }
  private jointAt(name: string, out: THREE.Vector3): THREE.Vector3 { const R = this.rest; out.set(0, 0, 0); for (const i of this.chains[name]) { const p = R.parent[i]; ax.copy(i === this.id.hips ? this.hipsAt : R.off[i]); if (p >= 0) ax.applyQuaternion(this.W[R.names[p]]); out.add(ax); } return out; }

  private pose_(dt: number) {
    const { rest: R, id, clock: t, w, run, sprint, manner: M } = this, P = this.pose, N = this.poseNow, tau = Math.PI * 2, still = 1 - w; for (const k of ["sit", "crouch", "lean", "hunch"] as const) N[k] = dt < 1e-3 ? P[k] ?? 0 : damp(N[k], P[k] ?? 0, 5, dt);
    const e = new THREE.Euler(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), h = new THREE.Vector3(), hip0 = R.at[id.hips], ph = this.phase * tau, big = Math.min(1.15, .35 + .65 * this.k) * w;
    // ---------------- standing: the weight rests on one leg, and every now and then goes over to the other
    this.legAt -= dt; if (this.legAt < 0) { this.legAt = 4 + Math.random() * 6; this.onLeg = this.onLeg > 0 ? -1 : 1; } this.weight = damp(this.weight, this.onLeg * (P.sway ?? 1) * M.sway, 1.7, dt); const lazy = this.weight * still * (1 - N.sit) * (1 - N.crouch) * (1 - .4 * N.lean), breathe = Math.sin(t * 1.55), idle = still * (Math.sin(t * .43) * .6 + Math.sin(t * .19 + 2) * .7);
    // ---------------- momentum: they lean into speed and corners, sink as they brake, and arms swing on when they stop
    const v = this.v, lean = this.leanS.step(w * lerp(.035, lerp(.12, .33, sprint), run) + clamp(this.push * .021, -.13, .15) + N.lean * .5 + N.crouch * .5 + this.squat * 1.7 + this.airW * lerp(clamp(-this.hopV * .035, -.10, .16), .12, this.leap), 85, 15, dt), roll = this.rollS.step(clamp(-this.yawV * v * .05, -.21, .21), 75, 13, dt), sink = this.dip.step(this.airborne ? 0 : clamp(-this.push * .006, -.004, .05), 150, 17, dt) + this.squat + this.airW * this.leap * .05 * this.leg, fl = this.airW;
    // ---------------- hips
    const twist = -big * lerp(.075, .105, run) * Math.cos(ph), obliq = big * lerp(.066, .08, run) * M.sway * Math.cos(ph - tau * lerp(.17, .15, run)) + lazy * .055; this.hipX = damp(this.hipX, big * lerp(.021, .012, run) * M.sway * Math.cos(ph - tau * lerp(.31, .17, run)) + lazy * .032 + idle * .006 - roll * .34, 26, dt);
    const base = lerp(this.tall - .012 - Math.abs(lazy) * .008, this.hipGait, w), hz = hip0.z - N.crouch * .10 - N.sit * .02 - N.lean * .13 + clamp(this.push * .004, -.03, .03); let y = base - N.crouch * .34 - sink + breathe * .002 * still;
    let short = 0; this.feet.forEach((f, i) => { if (!f.down) return; const load = this.cycling ? 1 - ease(.62, .92, ((this.phase + i * .5) % 1) / this.duty) : ease(-.27, -.12, f.ankle.z / this.leg); if (load < .01) return; const o = R.off[id["thigh" + (f.side > 0 ? "L" : "R")]], hx = this.hipX + o.x - f.ankle.x, dz = hz + o.z - f.ankle.z, reach = this.leg * .996; short = Math.max(short, load * (y - (f.ankle.y + Math.sqrt(Math.max(.05, reach * reach - hx * hx - dz * dz)) - o.y))); });
    this.sag = dt < 1e-3 ? short : damp(this.sag, short, short > this.sag ? 34 : 9, dt); y = lerp(y - this.sag, hip0.y - .40, N.sit); this.hipsAt.set(this.hipX, y, hz); if (R.parent[id.hips] >= 0) this.hipsAt.sub(R.at[R.parent[id.hips]]);
    if (id.root !== undefined) this.inherit("root"); this.set("hips", q.setFromEuler(e.set(lean * .5 + .02 * w + .016 * big * Math.cos(2 * ph - 1), twist, obliq + roll * .7 + idle * .012, "YXZ")));
    // ---------------- legs
    for (const f of this.feet) {
      const S = f.side > 0 ? "L" : "R", l1 = R.off[id["shin" + S]].length(), l2 = R.off[id["foot" + S]].length(), all = l1 + l2; this.jointAt("thigh" + S, h); d.copy(f.ankle).sub(h); let len = d.length(); const soft = all * .985; if (len > soft) { const to = soft + (all * .9985 - soft) * (1 - Math.exp(-(len - soft) / (all * .0135))); d.multiplyScalar(to / len); if (len > all * 1.004) f.ankle.copy(h).add(d); len = to; } len = Math.max(len, Math.abs(l1 - l2) + .02); d.normalize();
      const fy = wrap(f.yaw - this.yaw) * .6 + f.side * (.04 * still + N.sit * .12 + N.crouch * .22), pole = a.set(Math.sin(fy), 0, Math.cos(fy)); pole.addScaledVector(d, -pole.dot(d)).normalize(); const ca = clamp((l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), -1, 1), sa = Math.sqrt(1 - ca * ca); b.copy(d).multiplyScalar(ca).addScaledVector(pole, sa); const hinge = new THREE.Vector3(Math.cos(fy), 0, -Math.sin(fy));
      this.set("thigh" + S, limb(b, hinge, q).multiply(this.restQ["thigh" + S])); f.knee.copy(h).addScaledVector(b, l1); d.multiplyScalar(len).add(h).sub(f.knee).normalize(); this.set("shin" + S, limb(d, hinge, q).multiply(this.restQ["shin" + S]));
      q.setFromEuler(e.set(-f.pitch, f.yaw - this.yaw, 0, "YXZ")); this.set("foot" + S, q); if (id["toe" + S] !== undefined) this.inherit("toe" + S, q2.setFromAxisAngle(X, clamp(f.pitch, -1.05, 0) * (f.down ? .95 : .3)));
    }
    // ---------------- where they look
    this.notice.t = Math.max(0, this.notice.t - dt); const look = this.look ?? (this.notice.t > 0 ? this.notice.at : null); let ty = 0, tp = 0; if (look) { const dx = look.x - this.pos.x, dz = look.z - this.pos.z, to = wrap(Math.atan2(dx, dz) - this.yaw); ty = Math.abs(to) > 2.3 ? 0 : clamp(to, -1.25, 1.25); tp = clamp(Math.atan2(this.headAt(a).y - look.y, Math.max(.4, Math.hypot(dx, dz))), -.45, .6); }
    else if (w > .5) { ty = clamp(wrap(this.face - this.yaw) * .7 + this.yawV * .06, -.85, .85); tp = .02; } else if (this.glance !== null) { const to = wrap(this.glance - this.yaw); ty = Math.abs(to) > 1.9 ? 0 : clamp(to * .75, -.95, .95); } else { ty = Math.sin(t * .23 + 1) > .55 ? .4 : Math.sin(t * .17) < -.7 ? -.45 : 0; tp = Math.sin(t * .31) * .05; }
    this.headYaw = damp(this.headYaw, ty, w > .5 ? 8 : 5, dt); this.headPitch = damp(this.headPitch, tp, 5.5, dt); const hy = this.headYaw;
    // ---------------- back, neck and head: shoulders turn against the hips, the head stays level
    const turn = big * lerp(.085, lerp(.16, .27, sprint), run) * M.arms * Math.cos(ph - .22), chestX = lean + N.hunch + M.stoop + breathe * .012 * (1 + run) + big * lerp(.008, .03, run) * Math.cos(2 * ph - tau * .36); const hq = this.W.hips, cq = new THREE.Quaternion().setFromEuler(e.set(chestX, turn + hy * .24, -obliq * .35 - lazy * .035 + roll * 1.15 - big * run * lerp(.02, .075, sprint) * Math.cos(ph - .5), "YXZ"));
    this.set("spine", q.copy(hq).slerp(cq, .48)); this.set("chest", cq); const nod = this.talking * (Math.sin(t * 3.1) * .03 + Math.sin(t * 1.3) * .035), head = new THREE.Quaternion().setFromEuler(e.set(this.headPitch + nod + .18 * lean + N.hunch * .35 + M.stoop * .3, hy, roll * .3 - lazy * .02 + Math.sin(t * .37) * .025 * still + this.talking * Math.sin(t * 1.7) * .03, "YXZ")); this.set("neck", q.copy(cq).slerp(head, .46)); this.set("head", head);
    // ---------------- arms: they swing against the legs, or reach for something
    this.gestureT += dt; const G = this.gesture, gt = this.gestureT, shrug = G === "shrug" ? ease(0, .25, gt) * (1 - ease(1.1, 1.5, gt)) : 0;
    this.feet.forEach((f, i) => {
      const S = f.side > 0 ? "L" : "R", sd = f.side; if (id["upperArm" + S] === undefined) return; const now = -Math.cos(ph + i * Math.PI - .12) * w, late = -Math.cos(ph + i * Math.PI - .75) * w;
      if (id["shoulder" + S] !== undefined) this.inherit("shoulder" + S, q.setFromEuler(e.set(0, -sd * now * lerp(.05, .12, run), sd * (breathe * .012 + shrug * .22 - .02 + run * .03 * Math.cos(2 * ph - tau * .3)), "YXZ"))); let want: Reach | null | undefined = i ? P.right : P.left; if (w > .5 && run > .4) want = i && (P === POSES.lantern || P === POSES.torch) ? want : null;
      if (this.talking > .1 && still > .5) { const tt = t * 1.15 + i * 1.7, on = Math.sin(tt * .71 + i * 2.1) > (want ? .35 : -.2); if (on) want = { at: [.13 + .05 * Math.sin(tt * 1.9), .24 + .06 * Math.sin(tt * 2.7 + 1), .27 + .05 * Math.sin(tt * 2.2)], elbow: [1, -.9, -.3], twist: -.5 - .3 * Math.sin(tt * 1.6) }; }
      if (G === "point" && i && gt < 2.4) want = { at: [.10, .40, .52], elbow: [.7, -1, 0] }; if (G === "think" && i && gt < 3.4) want = { at: [-.03, .47, .20], elbow: [.5, -1, .2], twist: .8 }; if (G === "wave" && i && gt < 1.8) want = { at: [.26 + .06 * Math.sin(gt * 13), .66, .16], elbow: [1, -.5, -.1] }; if (G === "show" && gt < 1.7) want = { at: [.24, .22, .33], elbow: [1, -.8, -.4], twist: -.9 }; if (G === "reach" && i && gt < 1.3) want = { at: [.04, .30, .46], elbow: [.8, -1, -.1] }; if (shrug > .05) want = { at: [.27, .20, .22], elbow: [1, -.9, -.5], twist: -1 };
      const Wt = want ? 1 : 0; this.armW[i] = damp(this.armW[i], Wt, want ? 6.5 : 5, dt); if (want) { const k = this.armW[i] < .05 ? 1 : 1 - Math.exp(-9 * dt), hs = this.height / 1.74; this.armAt[i].lerp(a.set(want.at[0] * sd * hs, want.at[1] * hs, want.at[2] * hs + (want.at[2] > .02 ? this.belly : -this.belly * .3)), k); this.armTwist[i] += ((want.twist ?? 0) - this.armTwist[i]) * k; }
      const la = R.off[id["foreArm" + S]].length(), lb = R.off[id["hand" + S]].length(), chest = this.W.chest; this.jointAt("upperArm" + S, h);
      // free swing: the elbow follows the shoulder a little late
      const aj = i ? this.armJ.x : this.armJ.step(this.hopAt < 0 ? 0 : !this.airborne ? -.75 : this.hopV > 0 ? .5 : .2, 190, 18, dt), across = i === this.leadLeg ? -.85 : .75, hang = this.armS[i].step(clamp(-this.push * .028, -.3, .3) * (1 - .55 * run), 52, 6.5, dt), wide = this.spread, amp = Math.min(1.1, .4 + .6 * this.k) * M.arms, swing = lerp(-.02 + now * .31 * amp, lerp(-.24 + now * .56, -.16 + now * 1.02, sprint), run) + hang + .045 + chestX * .55 + still * .02 * Math.sin(t * .7 + i) + aj * (1 - this.leap * fl) + across * this.leap * fl, out = lerp(.13, lerp(.2, .36, sprint) + .14 * Math.max(0, -now), run) + shrug * .2 + (N.sit ? .1 : 0) + wide - sd * roll * .5 + fl * lerp(.5, .34, this.leap);
      const bend = lerp(.2 + .05 * w + .13 * amp * (w + late), lerp(1.5 + .26 * late, 1.62 + .5 * late, sprint), run) + Math.max(0, hang) * .5 + fl * lerp(1.15, .8, this.leap); a.set(Math.sin(out) * sd, -Math.cos(out) * Math.cos(swing), Math.cos(out) * Math.sin(swing)); const inward = lerp(.12, .30 + .16 * now, run) * sd * clamp(1 - wide * 5, .2, 1); b.set(Math.sin((out - wide) * .55 + wide * 1.15) * sd - inward * Math.sin(bend), -Math.cos(swing + bend), Math.sin(swing + bend)).normalize(); a.applyQuaternion(chest); b.applyQuaternion(chest);
      const aw = this.armW[i], bow = (v: THREE.Vector3, ex: number, ey: number, ez: number, k: number) => {
        let len = clamp(v.length(), .12, (la + lb) * .995); v.normalize(); const el = new THREE.Vector3(ex * sd, ey, ez).applyQuaternion(chest); el.addScaledVector(v, -el.dot(v)).normalize(); len = Math.max(len, Math.abs(la - lb) + .01);
        const ca = clamp((la * la + len * len - lb * lb) / (2 * la * len), -1, 1), sa = Math.sqrt(1 - ca * ca), u1 = v.clone().multiplyScalar(ca).addScaledVector(el, sa), u2 = v.multiplyScalar(len).addScaledVector(u1, -la).normalize(); a.lerp(u1, k).normalize(); b.lerp(u2, k).normalize();
      };
      if (aw > .003) {
        // reach: the wrist goes to a point measured from the hips' height, in front of the chest
        const c0 = R.at[id.hips], tgt = new THREE.Vector3(this.armAt[i].x, c0.y + this.armAt[i].y - R.at[id.chest].y, this.armAt[i].z).applyQuaternion(chest).add(this.jointAt("chest", d.clone())); bow(tgt.sub(h), want?.elbow?.[0] ?? 1, want?.elbow?.[1] ?? -.8, want?.elbow?.[2] ?? -.3, ease(0, 1, aw));
      }
      // a hand on something in the world: the palm goes there, as far as the arm reaches
      const palm = (id["fingers" + S] === undefined ? .07 : R.off[id["fingers" + S]].length()) + .012, G3 = this.gripAt[i], held = this.grip?.side === sd ? this.grip.at : null; if (held) { const co = Math.cos(this.yaw) / this.scale, si = Math.sin(this.yaw) / this.scale, o = this.root.position, gx = held.x - o.x, gz = held.z - o.z; G3.set(gx * co - gz * si, (held.y - o.y) / this.scale, gx * si + gz * co); }
      const span = held ? G3.distanceTo(h) : 9, gw = (this.gripW[i] = damp(this.gripW[i], held && G3.z > .05 && span < (la + lb + palm) * 1.4 ? 1 : 0, 7, dt)); if (gw > .003) { const v = G3.clone().sub(h); bow(v.multiplyScalar(Math.max(.1, 1 - palm / Math.max(.01, v.length()))), .5, -1, -.1, ease(0, 1, gw)); }
      const hinge = new THREE.Vector3().crossVectors(a, b).negate(); const cx = X.clone().applyQuaternion(chest); if (hinge.length() < .12) hinge.copy(cx); else { hinge.normalize(); if (hinge.dot(cx) < -.2) hinge.lerp(cx, .4); } const mild = cx.clone().lerp(hinge, .75).normalize();
      this.set("upperArm" + S, limb(a, mild, q).multiply(this.restQ["upperArm" + S])); this.set("foreArm" + S, limb(b, mild, q).multiply(this.restQ["foreArm" + S])); this.inherit("hand" + S, q.setFromAxisAngle(d.copy(R.off[id["hand" + S]]).normalize(), this.armTwist[i] * aw * (1 - gw) * sd).multiply(q2.setFromAxisAngle(X, -.08 - .10 * w + late * .1 * (1 - run)))); if (id["fingers" + S] !== undefined) this.inherit("fingers" + S, q.setFromEuler(e.set(-.10, 0, -sd * lerp(lerp(lerp(.32, .75, run * w), .42, aw), 1.2, Math.max(gw, (this.fist[i] = damp(this.fist[i], want?.fist ?? 0, 7, dt)))))));
    });
    this.cloth(dt, w, run, this.push, v * this.yawV); this.hair(dt);
    // ---------------- face
    // Lids drop fast and rise slower; now and then they do it twice.
    this.blinkAt -= dt; const z = -this.blinkAt / .25; if (z > 1) this.blinkAt = Math.random() < .14 ? .08 : 1.6 + Math.random() * 3.6; this.light.uBlink.value = z <= 0 || z > 1 ? 0 : (z < .42 ? ease(0, .28, z) : 1 - ease(.42, 1, z)) * 1.06; this.mouth = damp(this.mouth, this.talking * Math.max(0, Math.sin(t * 13) * .5 + Math.sin(t * 7.3) * .5 + .25), 24, dt); this.light.uTalk.value = this.mouth;
  }

  /** Skirts and coat tails: pushed out by the legs under them, late to start and late to stop. */
  private cloth(dt: number, w: number, run: number, fwd: number, side: number) {
    if (!this.skirt.length) return; const { rest: R, id } = this, hw = this.W.hips, inv = hw.clone().invert(), hp = this.jointAt("hips", new THREE.Vector3()), h0 = R.at[id.hips], q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3();
    const legs = this.feet.map((f) => { const S = f.side > 0 ? "L" : "R", top = this.jointAt("thigh" + S, new THREE.Vector3()).sub(hp).applyQuaternion(inv), knee = f.knee.clone().sub(hp).applyQuaternion(inv), ank = f.ankle.clone().sub(hp).applyQuaternion(inv); return [top, knee, ank]; });
    const at = (leg: THREE.Vector3[], y: number, out: THREE.Vector3) => { const [a, b, c] = leg; if (y > b.y) return out.copy(a).lerp(b, clamp((a.y - y) / Math.max(.01, a.y - b.y), 0, 1)); return out.copy(b).lerp(c, clamp((b.y - y) / Math.max(.01, b.y - c.y), 0, 1)); };
    for (const k of this.skirt) {
      const push = (y: number, r: number, wide: number, thick: number) => { let m = 0; for (const l of legs) { at(l, y - h0.y, p); const along = p.x * k.n.x + p.z * k.n.z, across = Math.abs(-p.x * k.n.z + p.z * k.n.x), g = Math.exp(-((across / wide) ** 2)); m = Math.max(m, (along + thick - r + .012) * g); } return m; };
      const pa = push(k.ya, k.ra, .15, .085), pb = push(k.yb, k.rb, .17, .075), inert = clamp(-(fwd * k.n.z + side * k.n.x) * .012, -.14, .16), wind = Math.sin(this.clock * (2.1 + run * 5) + k.a * 1.7) * (.008 + .03 * w), flare = run * w * .07 + clamp(-k.n.z, 0, 1) * Math.min(.8, (this.v / 5.6) ** 2 * .72) * (1 + .22 * Math.sin(this.clock * 13 + k.a)) + clamp(-this.hopV * .07, -.1, .34) * this.airW; const ta = Math.atan2(Math.max(0, pa), k.la), A = k.out.step(Math.max(ta, inert + wind + flare), 130, 13, dt), a1 = Math.max(A, ta * .92); const carried = Math.tan(a1) * (k.la + k.lb), tb = Math.atan2(Math.max(-.02, pb - carried), k.lb), B = Math.max(k.low.step(tb + inert * .8 + wind * 1.2 - (a1 - ta) * .3, 90, 9, dt), tb * .85); const sd = k.side.step(clamp(-(side * k.n.z - fwd * k.n.x) * .008 - this.yawV * .03, -.14, .14), 80, 10, dt);
      const tan = p.set(-k.n.z, 0, k.n.x); q.setFromAxisAngle(tan, a1).multiply(q2.setFromAxisAngle(k.n, sd)); this.inherit(`skirt${k.a}a`, q.clone()); this.inherit(`skirt${k.a}b`, q.setFromAxisAngle(tan, clamp(B, -.5, .8)).multiply(q2.setFromAxisAngle(k.n, sd * .7)).clone());
    }
  }

  /** Scarf ends and plaits: little ropes hung from the chest. */
  private hair(dt: number) {
    const { rest: R, id } = this, yawQ = new THREE.Quaternion().setFromAxisAngle(UP, this.yaw), back = yawQ.clone().invert(), a = new THREE.Vector3(), b = new THREE.Vector3(), S = this.scale;
    for (const s of this.strands) {
      const par = R.names[R.parent[id[s.names[0]]]], pw = this.W[par], base = this.jointAt(s.names[0], new THREE.Vector3()).multiplyScalar(S).applyQuaternion(yawQ).add(this.org), n = s.names.length; const restDir = (i: number) => a.copy(R.off[id[s.names[Math.min(i + 1, n - 1)]]]).normalize();
      if (s.p.length !== n + 1) { s.p = [base.clone()]; for (let i = 0; i < n; i++) s.p.push(s.p[i].clone().add(restDir(i).clone().applyQuaternion(pw).applyQuaternion(yawQ).multiplyScalar(s.len[i] * S))); s.q = s.p.map((v) => v.clone()); }
      const steps = Math.max(1, Math.round(dt / .0084)), h = dt / steps, wind = Math.sin(this.clock * 1.3) * .5 + Math.sin(this.clock * 3.1) * .3, c0 = R.at[id.chest], cw = this.W.chest, cp = this.jointAt("chest", new THREE.Vector3()), ci = cw.clone().invert(); const t = clamp(1, 0, 1); void t;
      for (let k = 0; k < steps; k++) {
        s.p[0].copy(base);
        for (let i = 1; i <= n; i++) { const p = s.p[i], q = s.q[i]; b.copy(p).sub(q).multiplyScalar(.965); q.copy(p); p.add(b); p.y -= 9.8 * h * h; p.x += wind * .25 * h * h; }
        for (let it = 0; it < 3; it++) for (let i = 1; i <= n; i++) {
          b.copy(s.p[i]).sub(s.p[i - 1]); const L = b.length() || 1e-4, over = (L - s.len[i - 1] * S) / L; if (i === 1) s.p[i].addScaledVector(b, -over); else { s.p[i].addScaledVector(b, -over * .5); s.p[i - 1].addScaledVector(b, over * .5); }
          // stay outside the coat: never deeper than where the painter hung it
          const l = b.copy(s.p[i]).sub(this.org).applyQuaternion(back).multiplyScalar(1 / S).sub(cp).applyQuaternion(ci), r = R.at[id[s.names[Math.min(i, n - 1)]]], keep = (r.z - c0.z) * 1.0; if (s.front > 0 ? l.z < keep : l.z > keep) { l.z = keep; } l.x = clamp(l.x, r.x - c0.x - .09, r.x - c0.x + .09); s.p[i].copy(l.applyQuaternion(cw).add(cp).multiplyScalar(S).applyQuaternion(yawQ).add(this.org));
        }
      }
      for (let i = 0; i < n; i++) { b.copy(s.p[i + 1]).sub(s.p[i]).applyQuaternion(back).normalize(); const pq = pw.clone().invert(); b.applyQuaternion(pq); const q = new THREE.Quaternion().setFromUnitVectors(restDir(i).clone(), b); this.set(s.names[i], pw.clone().multiply(q)); }
    }
  }

  /** Take the light of the spot: six directions, and a shadow that falls away from the brightest side. */
  shine(cube: THREE.Vector3[], lit: Lit, dt: number, now = false) {
    const lum = (v: THREE.Vector3) => v.x * .35 + v.y * .5 + v.z * .15, L = cube.map(lum); this.keys.update(this.light, cube, this.pos, dt, lit, now);
    const x = L[0] - L[1], z = L[4] - L[5], h = Math.hypot(x, z), all = L[0] + L[1] + L[4] + L[5] + 1e-3; const k = Math.min(1.25, (h / Math.max(L[2], .02)) * .95) / Math.max(h, 1e-4); this.toLight.value.lerp(new THREE.Vector3(x * k, 1, z * k), .12); this.shade.value = .22 + .34 * Math.min(1, (h / all) * 2.4);
  }
  /** Moment of the stride, 0 to 1, and how far they crouch: the camera moves in step. */ get moment() { return this.phase; } get low() { return this.poseNow.crouch; }
  at2(): V2 { return [this.pos.x, this.pos.z]; }
}
export { damp, ease, wrap };
