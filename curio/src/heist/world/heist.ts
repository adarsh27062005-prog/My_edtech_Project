import * as THREE from "three";
import { sfx } from "@/game/audio/sound";
import { speakingNow } from "@/game/audio/voice";
import { JOB, useHeist } from "../store";
import { SETS, TIPS, type Station } from "./staging";
import { useWalk } from "./state";
import { Director, type View } from "@/world/director";
import { headlamps } from "@/world/fx";
import { Torch } from "@/world/held";
import { ease, POSES, type Person } from "@/world/person";
import { fetchPlace, type Near, type Stage, type Thing } from "@/world/stage";
import type { V2, V3 } from "@/world/place";

// The Two-Line Job on the 3D stage: the player walks to each lock, Nani and Bunty keep up,
// and what the algebra opens really opens.

/** The middle of each barred doorway. */
const BARS = { gate: [0, 0], study: [4.6, 0], vault: [0, -3.3], cage: [0, -6.3] } as const satisfies Record<string, V2>;
const v = (a: V3 | readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
type Party = { p: Person; way: V2[]; face: THREE.Vector3 | null; goal: V2 | null; quick: boolean };
type Grid = { x: number; z: number; unit: number };
type Here = { patrol?: V2[]; grid?: Grid };
const RED = new THREE.Color(1.5, .16, .08), AMBER = new THREE.Color(1.4, .72, .12);
/** Where Door C's beams meet, from the job file's own pair: x + y = 5 and 2x - y = 1. */
const CUT: V2 = [2, 3];

/** The hideout on the roof, for the opening screen. */
const VIEWS: View[] = [
  { from: [3.4, 1.7, 3.2], at: [-2.9, 1.5, -1.7], drift: .1 },
  { from: [.9, 1.6, .9], at: [-3.6, 1.3, -1.6], fov: 44, drift: -.05 },
  { from: [-1.6, 2.5, -3.9], at: [-5.4, -4.2, -14], fov: 50, drift: .08 },
  { from: [-.4, 1.5, .5], at: [.1, 1.7, -3], fov: 44, drift: .05 },
];

export class HeistWorld extends Director {
  onFail: ((e: unknown) => void) | null = null;
  private room = -1; private beat = -1; private station = ""; private target: Station | null = null;
  private subs: (() => void)[] = [];
  private party: Party[] = [];
  private guard: Person | null = null; /** What the guard holds, and where its light begins. */ private lamp: Torch; private readonly lens = new THREE.Vector3(); private round = 0; private exposure = 0; private caughtTimes = 0; private catching = false; private sneaking = false;
  private beams: Record<string, THREE.Mesh[]> = {}; private graph: THREE.Group | null = null; private cutting = false; private point: V2 = [0, 0];
  private idle = 0; private led = false; private siren = 0; private nearThing: Thing | null = null; private lastNear = ""; private speaker: Person | null = null; private riding = false; /** The lamps of the taxi, out of sight until it drives. */ private lamps: THREE.Group | null = null;
  /** The opening screen is up: nobody walks. */ private title = false; /** The place has been played in: open it afresh for the next room. */ private used = false;

  constructor(stage: Stage) {
    super(stage); this.lamp = new Torch(stage.mood); stage.scene.add(this.lamp.root);
    stage.onNear = (n) => this.near(n); stage.onStep = (e) => { const p = stage.player; if (e.who === p || (p && Math.hypot(e.x - p.pos.x, e.z - p.pos.z) < 5 && Math.random() < .5)) this.footfall(e.who.speed); };
    stage.onHover = (t, x, y) => { const { w, h } = stage.size, W = useWalk.getState(); if (!t || W.open || W.tip) { if (W.hover) useWalk.setState({ hover: null }); return; } const H = { label: t.label, kind: t.kind, x: (x / w) * 100, y: (y / h) * 100 }; if (W.hover?.label !== H.label || W.hover.x !== H.x || W.hover.y !== H.y) useWalk.setState({ hover: { ...H, use: () => undefined } }); };
    stage.input.onUse = () => this.use(true);
    this.subs.push(useHeist.subscribe((s, p) => { if (s.sweepTick !== p.sweepTick) this.sweep(); if (s.screen !== p.screen) { if (s.screen === "room") void this.show(); else if (p.screen !== "map") this.leave(); return; } if (s.screen !== "room") return; if (s.room !== this.room) void this.show(); else if (s.beat !== p.beat) this.moved(p.beat, s.beat); }));
    this.subs.push(useWalk.subscribe((s, p) => { if (s.line !== p.line && s.line) this.line(s.line); if (s.open !== p.open || s.tip !== p.tip || s.controls !== p.controls) this.lock(); if (!s.tip && p.tip) this.rest(); }));
    const land = stage.onHop; stage.onHop = (w, what, hard) => { land?.(w, what, hard); if (what === "down") this.noise = .7; };
    window.addEventListener("keydown", this.onKey); useWalk.setState({ open: false, simple: false, task: null, near: null, hover: null, line: null, tip: null, seen: null, toast: null, controls: false }); if (useHeist.getState().screen === "room") void this.show(); else void this.opening();
  }
  dispose() { this.subs.forEach((f) => f()); window.removeEventListener("keydown", this.onKey); this.dropGraph(); this.lamp.dispose(); useWalk.setState({ near: null, hover: null, seen: null, tip: null, toast: null }); super.dispose(); }
  protected get surface() { return this.stage.underfoot === "wet" ? "wet" as const : this.room === 4 ? "wood" as const : "stone" as const; }
  /** Past the guard they go bent low and slowly; running or jumping makes a noise. */
  private creep(on: boolean) { this.sneaking = this.stage.quiet = on; this.noise = 0; const p = this.stage.player; if (p) p.pose = on ? POSES.sneak : POSES.stand; }
  private noise = 0;
  private get busy() { const w = useWalk.getState(); return w.open || !!w.tip || w.controls || this.entering || this.catching || this.title; }
  private lock() { this.stage.input.enabled = !this.busy; if (this.busy) { this.stage.stop(); this.near(null); } }
  private get info() { return this.stage.place!.file.info; }
  private get here() { return this.info as unknown as Here; }

  // ------------------------------------------------------------ the opening screen
  /** The rooftop where it all begins, with the crew round the plan, seen from one corner after another. */
  private async opening() {
    const set = (loaded: number) => useWalk.setState({ loaded }); this.title = true; this.room = -1; set(.04);
    try {
      await fetchPlace("rooftop"); if (this.gone || !this.title) return; set(.45);
      const ok = await this.enter("rooftop", { from: "start", player: "brain", walkIn: false, fill: async () => { this.stage.hidden = true; await Promise.all(["nani", "bunty"].map(async (n) => { const a = this.info.people[n]; if (a) (await this.stage.add(n, n, a.at[0], a.at[1], (a.ry * Math.PI) / 180)).pose = POSES[a.pose ?? "stand"] ?? POSES.stand; })); this.tour(VIEWS); } }); if (ok && !this.gone) { set(1); this.ahead(useHeist.getState().room); }
    } catch (e) { if (!this.gone) this.onFail?.(e); }
  }
  /** Fetch a room while the player is busy with something else. */
  private ahead(room: number) { const r = JOB.rooms[room]; if (r) void this.stage.ahead(SETS[r.id].place); }
  /** Off to the plan of the house, before a room. */
  private leave() { this.turn++; this.views = []; this.title = false; this.room = -1; this.stage.stop(); this.stage.input.enabled = false; this.clearTime(); this.stage.blackout(); this.ahead(useHeist.getState().room); useWalk.setState({ open: false, task: null, near: null, hover: null, line: null, tip: null, seen: null, toast: null }); }

  // ------------------------------------------------------------ the rooms
  private async show() {
    const st = useHeist.getState(), r = JOB.rooms[st.room], S = SETS[r.id], again = this.used; this.title = false; this.used = true; this.round = this.exposure = this.caughtTimes = this.siren = this.idle = 0; this.catching = this.led = false; this.beams = {}; this.stage.mood.u.uTorchAt.value.w = 0; this.room = st.room; this.beat = st.beat; this.station = ""; this.target = null; this.riding = false; this.creep(false); this.cutting = false; this.guard = null; this.party = []; this.speaker = null; this.veiled = true; this.dropGraph();
    useWalk.setState({ open: false, task: null, near: null, hover: null, line: null, tip: null, seen: null, toast: null }); let from = "start"; for (const [b, s] of S.from ?? []) if (st.beat >= b) from = s;
    try {
      const ok = await this.enter(S.place, {
        from, player: "brain", again, walkIn: from === "start", fill: async () => {
          const cars = this.stage.place!.movers; if (r.id === "hideout") cars.car?.add(headlamps(this.stage.mood)); this.lamps = null; if (cars.taxi) { cars.taxi.add((this.lamps = headlamps(this.stage.mood, .3))); this.lamps.position.y = -40; }
          this.stage.hidden = false; const P = this.info.people, inside = from === "inside", spot = (n: string) => (inside && P[`${n}-in`]) || P[n];
          await Promise.all(["nani", "bunty"].map(async (n) => { const a = spot(n); if (!a) return; const at: V2 = inside && !P[`${n}-in`] ? this.stage.place!.floor.nearest(this.stage.player!.pos.x + (n === "nani" ? .95 : -.95), this.stage.player!.pos.z + .5) : a.at, q = await this.stage.add(n, n, at[0], at[1], (a.ry * Math.PI) / 180); q.pose = POSES[a.pose ?? "stand"] ?? POSES.stand; q.radius = 0; q.soft = n === "nani" ? .3 : .24; this.party.push({ p: q, way: [], face: null, goal: null, quick: false }); }));
          if (r.id === "gate") { const g = P.guard; this.guard = await this.stage.add("guard", "guard", g.at[0], g.at[1], (g.ry * Math.PI) / 180, { solid: true }); this.round = 2; this.guard.place(this.here.patrol![1][0], this.here.patrol![1][1], Math.PI / 2); }
          if (r.id === "hall") this.hall(st.beat); for (let b = 0; b < st.beat; b++) this.effect(b, true); if (r.id === "box") { this.door("vault", 105, .01); this.door("cage", 100, .01); this.unbar("vault", "cage"); } this.refresh();
        },
      });
      if (!ok || this.gone) return; this.stage.mood.u.uExposure.value = 1; this.after(6, () => this.ahead(st.room + 1));
      // Coming back to the middle of a room: stand where that puzzle is.
      if (!S.at[st.beat] && st.beat) { const last = Object.keys(S.at).map(Number).filter((b) => b < st.beat).pop(), w = last === undefined ? null : this.where(S.at[last].spot); if (w) { const p = this.stage.player!, yaw = Math.atan2(w.look.x - w.stand[0], w.look.z - w.stand[1]); this.station = S.at[last!].spot; p.place(w.stand[0], w.stand[1], yaw); this.stage.eye.behind(yaw); this.gather(w.stand, w.look); } }
      this.go(st.beat, true);
    } catch (e) { if (!this.gone) this.onFail?.(e); }
  }

  /** The beat changed: let what was solved happen, then point at what comes next. */
  private moved(was: number, now: number) {
    this.beat = now; useWalk.setState({ line: null }); const t = now === was + 1 ? this.effect(was, false) : 0;
    if (!t) return this.go(now); useWalk.setState({ open: false, task: null }); this.stage.input.enabled = false; const turn = this.turn; this.after(t, () => { if (turn === this.turn) this.go(now); });
  }

  private go(beat: number, first = false) {
    const S = SETS[JOB.rooms[this.room].id], at = S.at[beat]; this.beat = beat;
    if (!at || at.spot === this.station) return this.openBeat(first);
    this.target = at; this.idle = 0; this.led = false; this.stage.eye.show(null); useWalk.setState({ open: false, task: at.task }); this.refresh(); this.lock();
    const w = this.where(at.spot); if (!w) return this.openBeat(); this.mark(at.spot); if (!first) this.face(at.spot === "floor" ? [this.here.grid!.x + 1, this.here.grid!.z - 1] : w.stand);
    if (at.spot === "side-door") { this.creep(true); this.exposure = 0; useWalk.setState({ seen: 0 }); if (this.party[0]?.p.pos.z > -.3) this.gather([0, -1.4], v([0, 1, -8]), true); }
    else if (at.spot === "floor") { this.cutting = true; this.drawGraph(); if (this.graph) this.graph.visible = true; sfx.laser(); this.gather([this.here.grid!.x - .9, this.here.grid!.z - 1], v([this.here.grid!.x + 2, 0, this.here.grid!.z - 2])); }
    else if (at.kind !== "talk") this.gather(w.stand, w.look);
  }
  /** The puzzle or the talk begins here. */
  private openBeat(first = false) {
    if (this.target) this.station = this.target.spot; this.target = null; this.clearLead(); this.stage.stop(); const b = JOB.rooms[this.room].beats[this.beat]; if (!b) return; this.refresh();
    const w = this.station ? this.where(this.station) : null; if (this.station === "side-door") { this.creep(false); useWalk.setState({ seen: null }); this.party.forEach((q, i) => { const f = this.stage.place!.floor.nearest(w!.stand[0] - .9 + i * -.8, w!.stand[1] + .35 + i * .3); q.p.place(f[0], f[1], Math.PI); q.way = []; }); }
    if (b.kind !== "say" && w) this.thingShot(w.look, { near: 1.7, cut: first }); if (first) this.camSide = 1; useWalk.setState({ open: true, task: null }); this.lock(); if (this.room === 7 && b.kind === "say" && this.station === "taxi") this.ride();
  }

  private where(spot: string): { stand: V2; look: THREE.Vector3 } | null {
    const I = this.info, a = I.spots[spot] ?? I.exits[spot]; if (a) return { stand: a.stand, look: v(a.look) }; const p = I.people[spot], q = this.stage.people.get(spot); if (!p || !q) return null;
    const h = q.headAt(new THREE.Vector3()); return { stand: p.talk ?? [q.pos.x + Math.sin(q.yaw), q.pos.z + Math.cos(q.yaw)], look: h };
  }
  private mark(spot: string) { const w = this.where(spot); if (!w) return; const at = w.look.clone(); at.y += this.stage.people.has(spot) ? .32 : .5; if (spot === "floor") at.set(this.here.grid!.x, 1.1, this.here.grid!.z); this.beacon.show(at, w.stand); }

  /** Everything worth walking up to just now. */
  private refresh() {
    const s = this.stage, out: Thing[] = []; if (!s.place) return; const t = this.target, id = JOB.rooms[this.room].id;
    if (t && t.spot !== "floor") { const w = this.where(t.spot); if (w) out.push({ id: t.spot, label: t.label, kind: t.kind ?? "look", stand: w.stand, look: w.look, use: () => { sfx.select(); this.openBeat(); } }); }
    for (const tip of TIPS) { if (tip.room !== id || t?.spot === tip.spot || this.cutting) continue; const w = this.where(tip.spot); if (w) out.push({ id: `tip:${tip.id}`, label: tip.label, kind: "look", stand: w.stand, look: w.look, use: () => this.tip(tip.id) }); }
    s.things = out; const found = useHeist.getState().tips; s.glints.set(TIPS.filter((q) => q.room === id && !found.includes(q.id)).map((q) => this.where(q.spot)!).filter(Boolean).map((w) => [w.look.x, w.look.y, w.look.z] as V3), 1);
  }
  private tip(id: string) { const tip = TIPS.find((q) => q.id === id)!, w = this.where(tip.spot); sfx.page(); if (w) this.thingShot(w.look); useHeist.getState().foundTip(id); useWalk.setState({ tip }); this.refresh(); }
  private rest() { if (!useWalk.getState().open) { this.stage.eye.show(null); this.idle = 0; } }

  // ------------------------------------------------------------ what solving does
  /** The low block that kept a shut door shut goes with it. */
  private unbar(...names: (keyof typeof BARS)[]) { for (const n of names) this.stage.place!.floor.unbar(BARS[n][0], BARS[n][1]); }
  private effect(b: number, now: boolean): number {
    const L = this.stage.levels, id = JOB.rooms[this.room].id, sec = now ? .01 : 1.2, shot = (from: V3, at: V3, fov = 46) => { if (!now) this.stage.eye.show({ from: v(from), at: v(at), fov, time: .8, drift: .02 }); };
    const dim = (g: string, to: number) => { const a = L[g] ?? 1; if (now) L[g] = to; else this.over(.7, (k) => { L[g] = a + (to - a) * k; }); };
    if (id === "gate" && b === 10) { this.door("leaf-l", 78, sec * 1.4); this.door("leaf-r", -78, sec * 1.4); this.unbar("gate"); shot([-1.2, 1.9, 4.6], [.2, 1.4, -1], 50); if (!now) { sfx.dial(); this.after(.3, () => sfx.door()); } return now ? 0 : 2.1; }
    if (id === "hall" && b === 3) { this.dropGraph(); this.beamsOff("c"); dim("c", 0); return 0; }
    if (id === "fuses" && b === 2) { dim("cams", 0); dim("live", .12); if (!now) { sfx.lever(); shot([1.4, 1.75, 1.3], [4.1, 1.25, .2], 44); } return now ? 0 : 1.7; }
    if (id === "study") {
      if (b === 1) { const w = this.swing("door", -96, sec); this.unbar("study"); dim("screen", .35); if (!now) { sfx.dial(); this.after(w + .25, () => sfx.door()); shot([6.7, 1.8, 1.7], [4.6, 1.25, 0], 50); } return now ? 0 : 1.7 + w; }
      if (b === 2) { this.unveil(now); return 0; }
      if (b === 10) { this.door("safe", -150, sec); if (!now) { sfx.dial(); this.after(.3, () => sfx.lever()); shot([1.25, 1.75, -1.6], [.5, 1.4, -3.4], 44); } return now ? 0 : 1.6; }
      if (b === 14) { const m = this.stage.place!.movers.drawer, z = this.info.movers.drawer.at[2]; if (m) this.over(sec, (k) => { m.position.z = z + .26 * ease(0, 1, k); }); if (!now) sfx.door(); return now ? 0 : 1.1; }
    }
    if (id === "vault") {
      if (b === 7) { const w = this.swing("vault", 105, now ? .01 : 2.4); this.unbar("vault"); if (!now) { sfx.dial(); this.after(w + .4, () => { sfx.motor(); this.stage.eye.bump(.8); }); shot([-2.6, 1.9, .6], [.2, 1.2, -3.6], 50); } return now ? 0 : 3 + w; }
      if (b === 10 && now) { this.door("cage", 100, sec); this.unbar("cage"); }
    }
    if (id === "box" && b === 11) { this.door("lid", -150, sec); if (!now) { sfx.lever(); shot([.75, 1.75, -7.5], [0, 1.1, -9.3], 42); } return now ? 0 : 1.6; }
    return 0;
  }

  private veiled = true;
  /** Seth's portrait swings off his safe. */
  private unveil(now: boolean) { if (!this.veiled && !now) return; this.veiled = false; const w = this.swing("portrait", -172, now ? .01 : 1.1); if (!now) { this.after(w, () => sfx.door()); this.stage.eye.show({ from: v([1.7, 1.7, -1.1]), at: v([.4, 1.45, -3.3]), fov: 46, time: .8, drift: .02 }); } }

  // ------------------------------------------------------------ lasers, and the graph on the floor
  private strip(a: THREE.Vector3, b: THREE.Vector3, w: number, color: THREE.Color, flat = false) {
    const L = a.distanceTo(b), g = flat ? new THREE.PlaneGeometry(L, w) : new THREE.BoxGeometry(L, w, w), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.lerpVectors(a, b, .5);
    if (flat) m.rotation.set(-Math.PI / 2, 0, Math.atan2(-(b.z - a.z), b.x - a.x)); else m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize()); m.renderOrder = 6; return m;
  }
  private hall(beat: number) {
    const P = this.stage.place!, z = P.file.info.spots["door-a"].look[2] + .05, X = (k: string) => P.file.info.spots[`door-${k}`].look[0]; this.beams = {};
    // Each door shows its own pair: one beam on another, side by side, crossing.
    const lines: Record<string, [number, number, number, number][]> = { a: [[-.85, .7, .85, 2.1], [-.85, .715, .85, 2.115]], b: [[-.85, 1.5, .85, .5], [-.85, 2.3, .85, 1.3]], c: [[-.85, 2.0, .85, .6], [-.85, .6, .85, 2.3]] };
    for (const k of Object.keys(lines)) this.beams[k] = lines[k].map(([x0, y0, x1, y1], i) => { const g = [this.strip(v([X(k) + x0, y0, z + i * .04]), v([X(k) + x1, y1, z + i * .04]), .022, i ? AMBER : RED), this.strip(v([X(k) + x0, y0, z + i * .04]), v([X(k) + x1, y1, z + i * .04]), .075, (i ? AMBER : RED).clone().multiplyScalar(.22))]; g.forEach((m) => P.group.add(m)); return g; }).flat();
    if (beat > 3) this.beamsOff("c"); else { this.drawGraph(); if (this.graph) void this.stage.prepare(this.graph); }
  }
  private beamsOff(k: string) { for (const m of this.beams[k] ?? []) m.visible = false; }
  private digit(n: string): THREE.Mesh { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!; x.font = "600 46px Georgia, serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#ffe2a8"; x.fillText(n, 32, 34); const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 7; return m; }
  /** It lies there unseen from the start and only has to be shown. */
  private drawGraph() {
    const G = this.here.grid, P = this.stage.place; if (!G || !P || this.graph) return; const g = new THREE.Group(), at = (x: number, y: number, h = .02) => v([G.x + x * G.unit, h, G.z - y * G.unit]), faint = new THREE.Color(.16, .24, .3), axis = new THREE.Color(.6, .52, .36);
    for (let i = 0; i <= 8; i++) { g.add(this.strip(at(i, 0), at(i, 8), i ? .018 : .05, i ? faint : axis, true), this.strip(at(0, i), at(8, i), i ? .018 : .05, i ? faint : axis, true)); const a = this.digit(String(i)), b = this.digit(String(i)); a.position.copy(at(i, -.45)); g.add(a); if (i) { b.position.copy(at(-.42, i)); g.add(b); } }
    const lx = this.digit("x"), ly = this.digit("y"); lx.position.copy(at(8.6, 0)); ly.position.copy(at(0, 8.6)); g.add(lx, ly);
    g.add(this.strip(at(0, 5, .03), at(5, 0, .03), .07, RED, true), this.strip(at(.5, 0, .034), at(4.5, 8, .034), .07, AMBER, true)); g.visible = false; this.graph = g; P.group.add(g);
  }
  private dropGraph() { if (!this.graph) return; this.graph.removeFromParent(); this.graph.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const k = m.material as THREE.MeshBasicMaterial; k.map?.dispose(); k.dispose(); } }); this.graph = null; }
  /** Which corner of the floor graph the player stands on, if any. */
  private gridAt(): V2 | null { const G = this.here.grid, p = this.stage.player; if (!G || !p) return null; const x = (p.pos.x - G.x) / G.unit, y = (G.z - p.pos.z) / G.unit; if (x < -.6 || y < -.6 || x > 8.6 || y > 8.6) return null; return [Math.min(8, Math.max(0, Math.round(x))), Math.min(8, Math.max(0, Math.round(y)))]; }
  private cut() {
    const at = this.gridAt(), p = this.stage.player; if (!at || !p || !this.cutting) return; const [x, y] = at, a = x + y === 5, b = 2 * x - y === 1; sfx.laser(); p.play("reach");
    if (x === CUT[0] && y === CUT[1]) { this.cutting = false; this.near(null); sfx.solved(); this.stage.eye.bump(.6); this.beamsOff("c"); const L = this.stage.levels; this.over(.5, (k) => { L.c = 1 - k; }); useWalk.setState({ toast: null }); this.after(.9, () => { this.dropGraph(); this.openBeat(); }); return; }
    sfx.wrong(); const say = a ? `(${x}, ${y}) is on the red beam only. Put it into 2x − y: you get ${2 * x - y}, and it should be 1.` : b ? `(${x}, ${y}) is on the amber beam only. Put it into x + y: you get ${x + y}, and it should be 5.` : `(${x}, ${y}) is on neither beam. Find the point where they cross.`; this.toast(say.replace("-", "−"));
  }
  private toastId = 0; private toast(t: string, sec = 6) { const id = ++this.toastId; useWalk.setState({ toast: t }); this.after(sec, () => { if (id === this.toastId) useWalk.setState({ toast: null }); }); }

  // ------------------------------------------------------------ Nani and Bunty
  /** They walk ahead and wait on either side of where the player will stand. */
  private gather(stand: V2, look: THREE.Vector3, behind = false) {
    const F = this.stage.place?.floor; if (!F) return; let dx = look.x - stand[0], dz = look.z - stand[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const taken: V2[] = [stand];
    this.party.forEach((q, i) => { const s = i ? -1 : 1; let best: V2 = [q.p.pos.x, q.p.pos.z]; for (const [w, f] of behind ? [[.6, -.4], [1, .2]] : [[1.05, .15], [1.25, -.35], [-1.05, .15], [-1.3, -.4], [.8, -1.0], [-.8, -1.0]]) { const c: V2 = [stand[0] - dz * w * s + dx * f, stand[1] + dx * w * s + dz * f]; if (F.free(c[0], c[1], .28) && taken.every((t) => Math.hypot(t[0] - c[0], t[1] - c[1]) > .75)) { best = c; break; } } taken.push(best); q.goal = best; q.face = look.clone(); q.way = F.path(q.p.pos.x, q.p.pos.z, best[0], best[1], [{ x: stand[0], z: stand[1], r: .3 }]) ?? []; q.quick = i === 1; q.p.pose = POSES.stand; });
  }
  protected aside(q: Person, to: V2, look: THREE.Vector3) { const e = this.party.find((o) => o.p === q); if (!e) return super.aside(q, to, look); e.way = [to]; e.goal = to; e.face = look.clone(); return true; }
  private walkParty() {
    for (const q of this.party) {
      const p = q.p; p.want.x = p.want.z = 0; const w = q.way[0]; if (!w) continue; const dx = w[0] - p.pos.x, dz = w[1] - p.pos.z, d = Math.hypot(dx, dz); if (d < (q.way.length > 1 ? .3 : .12)) { q.way.shift(); if (!q.way.length && q.face) p.turnTo(q.face.x, q.face.z); continue; }
      // Bunty runs ahead when it's far; Nani never hurries.
      const left = d + q.way.slice(1).reduce((s, a, i) => s + Math.hypot(a[0] - q.way[i][0], a[1] - q.way[i][1]), 0), s = Math.min(q.quick ? (left > 2.6 && !this.sneaking ? 2.8 : 1.5) : 1.35, Math.max(.45, Math.sqrt(8 * Math.max(0, left - .05)))); p.want.x = (dx / d) * s; p.want.z = (dz / d) * s;
    }
  }

  // ------------------------------------------------------------ the guard in the garden
  private patrol(dt: number) {
    const g = this.guard, p = this.stage.player, way = this.here.patrol, T = this.stage.mood.u; if (!g || !way || !p) { T.uTorchAt.value.w = 0; this.lamp.drop(); return; }
    const easy = Math.min(this.caughtTimes, 4), t = this.stage.time; g.want.x = g.want.z = 0;
    if (!this.catching && easy < 4) { const w = way[this.round % way.length], dx = w[0] - g.pos.x, dz = w[1] - g.pos.z, d = Math.hypot(dx, dz); if (d < .25) this.round++; else { const s = .95 - easy * .12; g.want.x = (dx / d) * s; g.want.z = (dz / d) * s; } }
    const swing = this.catching ? 0 : Math.sin(t * .9) * .42, yaw = g.yaw + swing, dir = new THREE.Vector3(Math.sin(yaw), -.2, Math.cos(yaw)).normalize(), reach = 7.2 - easy * .8; g.pose = POSES.torch; const o = this.lens; if (!this.lamp.hold(g, dir, 1, o)) o.set(g.pos.x + Math.sin(yaw) * .35, g.pos.y + 1.15, g.pos.z + Math.cos(yaw) * .35); T.uTorchAt.value.set(o.x, o.y, o.z, reach); T.uTorchDir.value.copy(dir); T.uTorchColor.value.setRGB(1.5, 1.2, .72); T.uTorchCone.value.set(.86, .97);
    if (!this.sneaking || this.busy) return; const dx = p.pos.x - g.pos.x, dz = p.pos.z - g.pos.z, d = Math.hypot(dx, dz), inYard = p.pos.z < -.5, cos = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1), clear = this.stage.place!.floor.sight(g.pos.x, g.pos.z, p.pos.x, p.pos.z, .7, .05) > .96;
    const lit = inYard && clear && ((cos > .87 && d < reach * .8) || d < .95), loud = inYard && ((p.speed > 2.2 && d < 4.2) || (this.noise > 0 && d < 5)); this.noise = Math.max(0, this.noise - dt); this.exposure = Math.max(0, Math.min(1, this.exposure + dt * (lit ? (d < 2.6 ? 2.4 : 1.35) : loud ? .8 : -.55))); const shown = Math.round(this.exposure * 20) / 20; if (useWalk.getState().seen !== shown) useWalk.setState({ seen: shown }); if (this.exposure >= 1) this.caught();
  }
  private caught() {
    const g = this.guard!, p = this.stage.player!; this.catching = true; this.caughtTimes++; this.stage.stop(); this.lock(); g.turnTo(p.pos.x, p.pos.z); g.play("point"); sfx.alarm(); this.stage.eye.bump(1); this.after(.9, () => this.stage.fadeTo(1));
    this.after(1.7, () => { const a = this.info.starts.inside; p.place(a[0], a[1], (a[2] * Math.PI) / 180); this.stage.eye.behind((a[2] * Math.PI) / 180); this.exposure = 0; this.round = 2; g.place(this.here.patrol![1][0], this.here.patrol![1][1], Math.PI / 2); this.catching = false; this.stage.fadeTo(0); useWalk.setState({ seen: 0 }); this.lock(); this.idle = 0; this.toast(this.caughtTimes >= 4 ? "The guard has sat down for a smoke. Go now." : "The guard saw you, and you slipped back to the gate. Keep a flower bed or the fountain between you and his torch.", 7); });
  }
  private sweep() { this.siren = 1; this.stage.eye.bump(1.4); sfx.alarm(); for (const q of this.party) q.p.play("shrug"); }

  // ------------------------------------------------------------ driving away
  private ride() {
    const P = this.stage.place, car = P?.movers.taxi, p = this.stage.player; if (!P || !car || !p) return; this.riding = true; sfx.door(); const M = this.info.movers, [x, , z] = M.taxi.at, wheels = [0, 1, 2, 3].flatMap((i) => (P.movers[`taxi-w${i}`] ? [{ o: P.movers[`taxi-w${i}`], x: M[`taxi-w${i}`].at[0] }] : []));
    for (const o of [car, ...wheels.map((w) => w.o)]) o.rotation.order = "YXZ"; this.over(.5, (k) => { p.fade = 1 - k; for (const q of this.party) q.p.fade = 1 - k; }, () => { this.stage.hidden = true; }); this.stage.eye.show({ from: v([x + 5.6, 1.5, z + 3.0]), at: v([x + .6, 1.0, z]), fov: 44, time: 1.1, drift: .03 });
    // It pulls away sitting back on its springs, rolls to the end of the street and nods as it stops.
    this.after(1.6, () => {
      sfx.motor(); if (this.lamps) this.lamps.position.y = 0; let d = 0, speed = 0, lean = 0, last = 0, puff = 0; this.over(26, (k) => {
        const t = k * 26, dt = Math.max(1e-4, t - last); last = t; const was = speed; speed += THREE.MathUtils.clamp((d > 16.4 ? Math.max(0, (19 - d) * .95) : 2.45) - speed, -1.4 * dt, .62 * dt); d += speed * dt; lean += ((speed - was) / dt * .02 - lean) * Math.min(1, dt * 4.5);
        car.position.x = x + d; car.rotation.x = -lean; car.rotation.z = Math.sin(t * 41) * .0011 * Math.min(1, .5 + speed * .3) + Math.sin(d * 1.9) * .003 * Math.min(1, speed); for (const w of wheels) { w.o.position.x = w.x + d; w.o.rotation.x = d / .325; }
        if (t < 5 && t > puff) { puff = t + .09; this.stage.fume(x + d - 2.2, .25, z + .46, -1, 0, 1.6 - t * .2); } this.stage.eye.show({ from: v([x + d - 6.4 + k * 4, 1.75 + k * .8, z + 2.7]), at: v([x + d + .6, 1.0, z]), fov: 46, time: .01 });
      });
    });
  }

  // ------------------------------------------------------------ prompts and keys
  private near(n: Near) {
    if (this.cutting && !this.busy) return; if (!n || this.busy) { if (this.lastNear) { this.lastNear = ""; this.nearThing = null; useWalk.setState({ near: null }); } return; }
    const x = THREE.MathUtils.clamp(n.x * 100, 9, 91), y = THREE.MathUtils.clamp(n.y * 100, x < 42 ? 29 : 19, 88), key = `${n.thing.id}|${x.toFixed(1)}|${y.toFixed(1)}`; if (key === this.lastNear) return; this.lastNear = key; this.nearThing = n.thing; const tip = n.thing.id.startsWith("tip:") && useHeist.getState().tips.includes(n.thing.id.slice(4)); useWalk.setState({ near: { label: n.thing.label, kind: n.thing.kind, x, y, use: () => this.use(false), done: tip } });
  }
  private use(pad: boolean) { if (this.cutting && !this.busy) return this.cut(); if (this.busy) { if (pad) window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); return; } if (this.nearThing) this.stage.approach(this.nearThing); }
  private onKey = (e: KeyboardEvent) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === "KeyE" && !this.busy && !useHeist.getState().notebook && !useHeist.getState().log) this.use(false); };

  // ------------------------------------------------------------ who the camera looks at
  private line(l: { who: string; i: number; of: number }) {
    if (this.riding) return; if (this.room === 4 && this.beat === 2 && l.i >= 2 && this.veiled) return this.unveil(false); if (this.room === 5 && this.beat === 10 && l.i === 2) { this.door("cage", 100, 1.1); this.unbar("cage"); sfx.lever(); } const p = this.stage.player, q = this.stage.people.get(l.who) ?? null; this.speaker = q; if (!p) return;
    if (this.room === 0 && this.beat === 0) { const text = JOB.rooms[0].beats[0].kind === "say" ? JOB.rooms[0].beats[0].lines[l.i].text : ""; if (l.i === 0) return void this.stage.eye.show({ from: v([2.2, 3, 4.7]), at: v([-2.2, 1.6, -5]), fov: 50, time: 1.4, drift: .06 }); if (/Ambassador/.test(text)) return this.passing(); if (/plan|house|mansion|board/i.test(text) && !/deed/i.test(text)) { const w = this.where("board"); if (w && l.i > 2) return void this.stage.eye.show({ from: v([.9, 1.75, -.2]), at: w.look, fov: 44, time: 1.1, drift: .02 }); } }
    if (!q && this.room === 5 && this.beat === 8) return void this.stage.eye.show({ from: v([-2.6, 1.9, .6]), at: v([.2, 1.2, -3.6]), fov: 50, time: .8, drift: .03 });
    if (!q) { const w = this.station === "side-door" ? null : this.where(this.station === "floor" ? "door-c" : this.station); if (w) this.thingShot(w.look); else this.stage.eye.show(null); return; }
    const far = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) >= 3.4; q.turnTo(p.pos.x, p.pos.z); if (!far) p.turnTo(q.pos.x, q.pos.z); this.faceShot(q, p.pos, { listener: far ? null : p, close: far || l.i % 3 === 2 }); if (l.i % 2 === 0) q.play(l.i % 4 ? "show" : "talk");
  }
  /** The black Ambassador goes by in the street below. */
  private passing() {
    const car = this.stage.place?.movers.car; if (!car) return; const x = this.info.movers.car.at[0], from = v([-4, 2.6, -5.95]), at = v([-7, -14.4, -9.9]); this.stage.eye.show({ from, at, fov: 34, time: 1.3, drift: 0 });
    this.over(7.5, (k) => { const c = car.position.x = -10.5 + 18.5 * k; from.x = .8 + c * .5; at.x = -.2 + c * .76; /* the camera glides along the edge of the roof with it */ }); this.after(7.6, () => { car.position.x = x; });
  }

  protected frame(dt: number) {
    super.frame(dt); const s = this.stage, p = s.player; if (!s.place || !p || this.entering || this.title) return; this.walkParty(); if (this.room === 1) this.patrol(dt); else s.mood.u.uTorchAt.value.w = 0;
    const st = useHeist.getState(), L = s.levels; this.siren = Math.max(0, this.siren - dt / 3.2); if (s.place.file.info.groups.alarm) { const base = st.alarm >= 2 ? (st.alarm / 5) * .8 : 0, beat = .5 + .5 * Math.sin(s.time * (4 + st.alarm)); L.alarm = Math.max(base * (.35 + .65 * beat), this.siren * (.5 + beat)); }
    if (this.cutting && !this.busy) { const at = this.gridAt(), was = useWalk.getState().near; if (!at) { if (was) useWalk.setState({ near: null }); } else { const q = s.project(new THREE.Vector3(p.pos.x, p.pos.y + 1.95, p.pos.z)), x = THREE.MathUtils.clamp(q.x * 100, 12, 88), y = THREE.MathUtils.clamp(q.y * 100, 20, 85), label = `Cut at (${at[0]}, ${at[1]})`; this.point = at; if (!was || was.label !== label || Math.abs(was.x - x) > .4 || Math.abs(was.y - y) > .4) useWalk.setState({ near: { label, kind: "use", x, y, use: () => this.cut() } }); } }
    const talk = speakingNow(), W = useWalk.getState(); for (const q of [...this.party.map((o) => o.p)]) { const on = q === this.speaker && W.open && !!W.line; q.talking += ((on ? Math.max(talk ? 1 : 0, 0) : 0) - q.talking) * Math.min(1, dt * 12); q.look = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < 3.6 && !this.riding ? p.headAt(this.heads[0]) : null; }
    p.look = this.speaker && W.open && W.line ? this.speaker.headAt(this.heads[1]) : null; if (s.eye.busy && !W.line && !this.riding) for (const q of this.party) { const c = s.eye.cam.position; q.p.fade += ((Math.hypot(q.p.pos.x - c.x, q.p.pos.z - c.z) < .8 ? 0 : 1) - q.p.fade) * Math.min(1, dt * 8); } else if (!this.riding) for (const q of this.party) q.p.fade += (1 - q.p.fade) * Math.min(1, dt * 8);
    s.glints.mesh.visible = !this.busy;
    // Stand still for a moment, and the way lights up.
    if (this.target && !this.busy) { if (p.speed > .4) { this.idle = 0; if (this.led && !s.walking) { this.led = false; this.clearLead(); this.mark(this.target.spot); } } else if (!this.led && (this.idle += dt) > 6) { this.led = true; const w = this.where(this.target.spot); if (w) { const m = w.look.clone(); m.y += .5; this.drawLead(w.stand, m); } } }
  }
  private heads = [new THREE.Vector3(), new THREE.Vector3()];
}
