import * as THREE from "three";
import { sfx } from "@/game/audio/sound";
import { speakingNow } from "@/game/audio/voice";
import { Director, type View } from "@/world/director";
import { Fireworks } from "@/world/fx";
import { Torch } from "@/world/held";
import { ease, POSES, wrap, type Person } from "@/world/person";
import type { V2, V3 } from "@/world/place";
import { fetchPlace, type Near, type Stage, type Thing } from "@/world/stage";
import { JOB, useWorkshop } from "../store";
import { SETS, SHOTS, TIPS, type Station, type Who } from "./staging";
import { useWalk } from "./state";

// The winter mela on the 3D stage: one fairground, walked freely. Bua and Pinky lead the way from stall
// to stall, the player's torch lights the dark, and every switch pulled brings back light, people and noise.

const v = (a: V3 | readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const at0 = new THREE.Vector3(), at1 = new THREE.Vector3();
type Actor = { p: Person; way: V2[]; goal: V2; yaw: number; face: THREE.Vector3 | null; pose: string; leads: boolean; /** Hurrying along just now. */ trot: boolean };
type Extra = { p: Person; shows: number; strolls: boolean; way: V2[]; rest: number };
type Wheel = { x: number; z: number; hub: number; r: number; n: number };
/** The light groups, in the order the stalls are mended. */
const LIGHTS = ["torch", "puppets", "bangles", "gate", "food", "jalebi", "mainbox", "wheel"];
const CAST: Who[] = ["bua", "pinky", "babu", "chachi", "halwai"];
const CLOTHES = ["#ffffff", "#ffd9c2", "#cfe0ff", "#ffe9a8", "#e2c8ff", "#c9f0d2", "#ffc6d4", "#d9d2c4"];
const SWITCH = JOB.stalls.map((s) => s.beats.findIndex((b) => b.kind === "switch"));

export class MelaWorld extends Director {
  onFail: ((e: unknown) => void) | null = null;
  private subs: (() => void)[] = [];
  private actors = new Map<Who, Actor>(); private crowd: Extra[] = []; private riders: { p: Person; car: number; side: number }[] = [];
  private station = ""; private target: Station | null = null; private nearThing: Thing | null = null; private lastNear = ""; private speaker: Person | null = null;
  private idle = 0; private led = false;
  /** Lights coming on just now: when each began. */ private waking: Record<string, number> = {};
  /** The first minute: the fair is still running, and then it isn't. */ private dusk = -1; private snapped = false; private turnAt = 0; private spin = 0; private angle = .55; private faced = 0;
  private torch: Torch; private beam = 0; private fill_ = 0; private riding = false; private ended = false; private aim: THREE.Vector3 | null = null; /** The switch whose lever the player has in hand, and for how long they still step into it. */ private hold = ""; private into = 0; private readonly shoulder = new THREE.Vector3(); private readonly grip = { at: new THREE.Vector3(), side: 1 as const }; private readonly fireworks: Fireworks;
  /** The opening screen is up; from above it is graded like the finale. */ private title = false; private high = false;

  constructor(stage: Stage) {
    super(stage); this.torch = new Torch(stage.mood); stage.scene.add(this.torch.root); this.fireworks = new Fireworks(stage.mood); stage.scene.add(this.fireworks.mesh);
    stage.onNear = (n) => this.near(n); stage.onStep = (e) => { const p = stage.player; if (e.who === p || (p && Math.hypot(e.x - p.pos.x, e.z - p.pos.z) < 4 && Math.random() < .4)) this.footfall(e.who.speed); };
    stage.onHover = (t, x, y) => { const { w, h } = stage.size, W = useWalk.getState(); if (!t || this.busy) { if (W.hover) useWalk.setState({ hover: null }); return; } const H = { label: t.label, kind: t.kind, x: (x / w) * 100, y: (y / h) * 100 }; if (W.hover?.label !== H.label || W.hover.x !== H.x || W.hover.y !== H.y) useWalk.setState({ hover: { ...H, use: () => undefined } }); };
    stage.input.onUse = () => this.use(true);
    this.subs.push(useWorkshop.subscribe((s, p) => { if (s.screen === p.screen && s.stall === p.stall && s.beat === p.beat && s.taunt === p.taunt) return; if (s.screen === "title") return; if (p.screen === "title") return void this.show(); if (s.stall < p.stall || (p.screen === "end" && s.screen === "stall")) void this.show(); else if (!this.entering) this.sync(); }));
    this.subs.push(useWalk.subscribe((s, p) => { if (s.line !== p.line && s.line) this.line(s.line); if (s.pulled !== p.pulled && s.pulled) this.pull(); if (s.open !== p.open || s.tip !== p.tip || s.controls !== p.controls) this.lock(); if (!s.tip && p.tip && !s.open) { this.stage.eye.show(null); this.aim = null; this.idle = 0; } }));
    window.addEventListener("keydown", this.onKey); useWalk.setState({ open: false, simple: false, task: null, near: null, hover: null, line: null, tip: null, pulled: "", controls: false }); if (this.st.screen === "title") void this.opening(); else void this.show();
  }
  dispose() { this.subs.forEach((f) => f()); window.removeEventListener("keydown", this.onKey); this.fireworks.dispose(); this.torch.dispose(); useWalk.setState({ near: null, hover: null, tip: null }); super.dispose(); }
  private get st() { return useWorkshop.getState(); }
  private get id() { return JOB.stalls[this.st.stall].id; }
  private get info() { return this.stage.place!.file.info; }
  private get busy() { const w = useWalk.getState(), s = this.st; return w.open || !!w.tip || w.controls || this.entering || this.title || this.riding || s.taunt !== null || s.screen === "bench" || s.screen === "end"; }
  private lock() { this.stage.input.enabled = !this.busy; if (this.busy) { this.stage.stop(); this.near(null); } }

  // ------------------------------------------------------------ the opening screen
  /** The fair as the player will know it: in full light before the first repair, and afterwards with as many lamps as they have brought back. */
  private async opening() {
    const set = (loaded: number) => useWalk.setState({ loaded }), st = this.st; this.title = true; set(.04); this.spin = st.lit === 0 || st.lit >= 8 ? .15 : 0;
    const eye = (high: boolean) => () => { this.high = high; };
    const V: View[] = [
      { from: [-3.4, 2, 24.5], at: [-2.6, 4.5, 8], drift: .1, then: eye(false) },
      { from: [4.2, 9.5, 15], at: [-6.6, 5, -12], fov: 54, then: eye(true) },
      { from: [3, .52, 9.6], at: [-5.5, 1.7, -8.5], fov: 56, drift: -.04, then: eye(false) },
      { from: [-9, 3, 3], at: [-.5, 6.2, -22], fov: 50, then: eye(false) },
    ];
    try {
      await fetchPlace("mela"); if (this.gone || !this.title) return; set(.45);
      const ok = await this.enter("mela", { from: "start", player: "apprentice", walkIn: false, fill: async () => { this.stage.hidden = true; await this.fill(); if (!this.title) return; for (const c of this.crowd) if (this.full || st.lit >= c.shows) c.p.fade = 1; this.stage.things = []; this.stage.glints.set([]); this.eyes = this.full || st.lit >= 5 ? 1 : st.lit / 5; this.fireworks.on = st.lit >= 8; this.tour(V); } }); if (ok && !this.gone) set(1);
    } catch (e) { if (!this.gone) this.onFail?.(e); }
  }
  /** Nothing has been mended yet, and the opening screen shows what is at stake. */
  private get full() { return this.title && this.st.lit === 0 && this.st.beat === 0; }

  // ------------------------------------------------------------ setting out the fair
  private async show() {
    this.title = this.high = false; this.station = this.hold = ""; this.target = null; this.speaker = null; this.riding = this.ended = this.snapped = false; this.fireworks.on = false; this.waking = {}; this.thrown = []; this.actors.clear(); this.crowd = []; this.riders = []; useWalk.setState({ open: false, task: null, near: null, pulled: "" });
    if (this.stage.player) { this.stage.player.floor = this.stage.high; this.stage.player.pose = POSES.stand; }
    const st = this.st, opening = st.lit === 0 && st.stall === 0 && st.beat === 0; this.dusk = opening ? 0 : -1; this.spin = opening ? .2 : this.on(7) ? .15 : 0; this.faced = this.on(1) ? 1 : 0;
    try {
      const ok = await this.enter("mela", { from: "start", player: "apprentice", walkIn: false, fill: () => { this.stage.hidden = false; this.fireworks.clear(); return this.fill(); } }); if (!ok || this.gone) return;
      // Coming back: stand by the last thing that was worked on.
      const S = SETS[this.id], was = Object.keys(S.at).map(Number).filter((b) => b <= st.beat).pop(), from = st.beat > 0 && was !== undefined ? S.at[was].spot : st.stall > 0 ? Object.values(SETS[JOB.stalls[st.stall - 1].id].at).at(-1)!.spot : "", w = from ? this.where(from) : null;
      if (w) { const yaw = Math.atan2(w.look.x - w.stand[0], w.look.z - w.stand[1]); this.stage.player!.place(w.stand[0], w.stand[1], yaw); this.stage.eye.behind(yaw); this.stage.eye.snap(); if (st.beat > 0) this.station = this.id + from; }
      if (st.screen === "map" && st.beat > 0) this.st.enter(); else this.sync(true);
    } catch (e) { if (!this.gone) this.onFail?.(e); }
  }
  /** Everybody who is at the mela tonight. */
  private async fill() {
    const I = this.info.people, s = this.stage, st = this.st, jobs: Promise<unknown>[] = [], stand = (id: string, body: string, mark: string, o: { scale?: number; tint?: string; solid?: boolean } = {}) => { const a = I[mark]; return s.add(id, body, a.at[0], a.at[1], (a.ry * Math.PI) / 180, o).then((p) => { p.pose = POSES[a.pose ?? "stand"] ?? POSES.stand; return p; }); };
    for (const who of CAST) jobs.push(stand(who, who, this.markOf(who)).then((p) => { p.radius = 0; p.soft = .3; const a = I[this.markOf(who)]; this.actors.set(who, { p, way: [], goal: a.at, yaw: (a.ry * Math.PI) / 180, face: null, pose: "stand", leads: false, trot: false }); }));
    ["chaiwala", "chaatwala", "lassiwala", "wheelman", "balloons"].forEach((n, i) => jobs.push(stand(n, "villager", n, { tint: CLOTHES[i * 2 + 1 - (i > 3 ? 6 : 0)] })));
    const kids = s.tier === "low" ? 3 : 6; for (let i = 0; i < kids; i++) jobs.push(stand(`kid${i}`, i % 3 === 1 ? "bunty" : "pinky", `kid${i}`, { scale: .7 + (i % 3) * .04, tint: CLOTHES[(i + 2) % 8] }).then((p) => { p.radius = 0; p.soft = .2; }));
    const many = s.tier === "high" ? 15 : s.tier === "mid" ? 9 : 4; for (let i = 0; i < many; i++) jobs.push(stand(`crowd${i}`, i % 7 === 5 ? "bunty" : i % 2 ? "villager-f" : "villager", `crowd${i}`, { scale: .94 + ((i * 7) % 5) * .025, tint: CLOTHES[(i * 3) % 8] }).then((p) => { p.fade = 0; this.crowd.push({ p, shows: 1 + Math.floor(i / 2.2), strolls: i % 3 === 2, way: [], rest: 2 + i }); }));
    if (s.tier === "high") [[2, "villager-f"], [4, "villager"], [7, "villager-f"], [9, "pinky"]].forEach(([car, body], i) => jobs.push(s.add(`rider${i}`, body as string, 0, 0, 0, { tint: CLOTHES[(i + 3) % 8] }).then((p) => { p.pose = POSES.sit; p.radius = 0; this.riders.push({ p, car: car as number, side: i % 2 ? .28 : -.28 }); })));
    await Promise.all(jobs); this.torch.drop(); for (const g of LIGHTS) s.levels[g] = this.want(g); s.levels.strings = this.want("strings"); if (this.faced) this.turnPuppets(1); this.wheel(0); this.refresh(); void st;
  }
  /** Where somebody waits while this stall is being mended. */
  private markOf(who: Who, stall = this.st.stall): string { const c = SETS[JOB.stalls[stall].id].cast[who]; if (c) return c; return { bua: "bua", pinky: "pinky", babu: "babu-p", chachi: "chachi", halwai: stall === 4 ? "halwai-f" : "halwai" }[who]; }

  // ------------------------------------------------------------ what comes next
  /** The story moved on: walk somewhere, or open what is here. */
  private sync(first = false) {
    const st = this.st, S = SETS[this.id]; this.speaker = null; this.aim = null; useWalk.setState({ line: null }); if (st.screen === "title") return; if (st.screen === "end") return this.finale(); if (this.ended) { this.ended = false; this.stage.hidden = false; }
    if (st.screen === "bench") { const w = this.where("board"); this.target = null; this.clearLead(); useWalk.setState({ open: true, task: null }); if (w) this.thingShot(w.look, { near: 1.7 }); return this.lock(); }
    if (st.taunt !== null) return this.heckle();
    let at: Station | undefined = S.at[st.beat]; if (!at && st.screen === "map" && st.beat > 0) at = S.at[Object.keys(S.at).map(Number).filter((b) => b < st.beat).pop() ?? 1];
    if (!at || (st.screen === "stall" && this.station === this.id + at.spot)) return this.openBeat(first);
    this.target = at; this.idle = 0; this.led = false; this.stage.eye.show(null); useWalk.setState({ open: false, task: at.task }); this.refresh(); this.lock(); this.mark(at.spot);
    const w = this.where(at.spot); if (!w) return this.openBeat(); this.face(w.stand, first); const marks = at.kind === "talk" || st.beat === 0; for (const [who, a] of this.actors) if (marks || !["bua", "pinky"].includes(who)) this.send(a, this.markOf(who), marks && st.beat === 0 && who === "bua"); if (!marks && !at.stay) this.gather(w.stand, w.look);
  }
  private arrive() { const at = this.target; if (!at) return; sfx.select(); this.station = this.id + at.spot; if (this.st.screen === "map") this.st.enter(); else this.openBeat(); }
  /** The lesson, the bench or the talk begins here. */
  private openBeat(first = false) {
    const at = this.target; if (at) this.station = this.id + at.spot; this.target = null; this.clearLead(); this.stage.stop(); const st = this.st, b = JOB.stalls[st.stall].beats[st.beat]; if (!b) return; this.refresh();
    if (b.kind === "say" && b.place === "ride") return this.ride();
    // Whoever is still on the way is here by the time anybody speaks.
    const opens = b.kind === "say" ? b.lines[0]?.who : null; for (const [who, a] of this.actors) { const left = Math.hypot(a.goal[0] - a.p.pos.x, a.goal[1] - a.p.pos.z); if (left > 1.1 && (first || who === opens || left > 3.2 || !a.way.length)) { if (!first) a.p.fade = 0; a.p.place(a.goal[0], a.goal[1], a.face ? Math.atan2(a.face.x - a.goal[0], a.face.z - a.goal[1]) : a.yaw); a.way = []; } }
    const spot = this.station.slice(this.id.length), w = spot ? this.where(spot) : null; this.aim = w && b.kind !== "say" ? w.look : null; this.hold = b.kind === "switch" ? LIGHTS[st.stall] : ""; if (b.kind === "showdown") { const q = this.actors.get("babu")!.p; this.faceShot(q, this.stage.player!.pos, { close: true }); } else if (b.kind !== "say" && w) this.thingShot(w.look, { near: b.kind === "switch" ? 2.1 : 1.7, cut: first });
    useWalk.setState({ open: true, task: null }); this.lock();
  }
  /** Babu comes over to look at his watch. */
  private heckle() {
    const p = this.stage.player!, F = this.stage.place!.floor, a = this.actors.get("babu")!; this.target = null; let best: V2 | null = null; for (const d of [2.4, -2.4, 1.9, -1.9, 2.9, 1.4, -1.4]) { const yaw = p.yaw + d, c: V2 = [p.pos.x + Math.sin(yaw) * 1.55, p.pos.z + Math.cos(yaw) * 1.55]; if (F.free(c[0], c[1], .3)) { best = c; break; } }
    if (best) { a.p.place(best[0], best[1], Math.atan2(p.pos.x - best[0], p.pos.z - best[1])); a.goal = best; a.way = []; } this.lock();
  }
  private where(spot: string): { stand: V2; look: THREE.Vector3 } | null { const I = this.info, a = I.spots[spot]; if (a) return { stand: a.stand, look: v(a.look) }; const p = I.people[spot]; if (!p) return null; const yaw = (p.ry * Math.PI) / 180; return { stand: p.talk ?? [p.at[0] + Math.sin(yaw), p.at[1] + Math.cos(yaw)], look: v([p.at[0], this.stage.high(p.at[0], p.at[1]) + 1.5, p.at[1]]) }; }
  private mark(spot: string) { const w = this.where(spot); if (!w) return; const at = w.look.clone(); at.y = Math.min(at.y + .5, 3.2); this.beacon.show(at, w.stand); }

  /** Everything worth walking up to just now. */
  private refresh() {
    const s = this.stage, out: Thing[] = []; if (!s.place) return; const t = this.target, st = this.st, dark = this.blackout; if (t) { const w = this.where(t.spot); if (w) out.push({ id: t.spot, label: t.label, kind: t.kind ?? "look", stand: w.stand, look: w.look, reach: 1.9, use: () => this.arrive() }); }
    if (st.lit >= 2 && !dark && t?.spot !== "board") { const w = this.where("board")!; out.push({ id: "own-bench", label: "Bua’s own bench: build anything", kind: "use", stand: w.stand, look: w.look, use: () => { sfx.select(); this.st.tinker(true); } }); }
    for (const tip of TIPS) { if (t?.spot === tip.spot) continue; const w = this.where(tip.spot); if (w) out.push({ id: `tip:${tip.id}`, label: tip.label, kind: "look", stand: w.stand, look: w.look, use: () => this.tip(tip.id) }); }
    s.things = out; s.glints.set(TIPS.filter((q) => !st.tips.includes(q.id)).map((q) => this.where(q.spot)!.look).map((l) => [l.x, l.y, l.z] as V3), 1);
  }
  private tip(id: string) { const tip = TIPS.find((q) => q.id === id)!, w = this.where(tip.spot); sfx.page(); if (w) { this.thingShot(w.look); this.aim = w.look; } this.st.foundTip(id); useWalk.setState({ tip }); this.refresh(); }

  // ------------------------------------------------------------ light
  private get blackout() { return (this.st.stall === 6 && !this.on(6)) || this.snapped; }
  private on(i: number) { const s = this.st; return i < s.lit || (i === s.stall && (s.beat > SWITCH[i] || useWalk.getState().pulled === `${s.stall}-${s.beat}`)); }
  /** How bright a group of lamps ought to be. */
  private want(g: string): number {
    if (this.full) return 1;
    if (this.dusk >= 0) { const i = g === "strings" ? 3.5 : LIGHTS.indexOf(g); return this.dusk < 2.2 + (7 - i) * .42 ? 1 : 0; } if (this.blackout) return 0;
    if (g === "strings") { let n = 0; for (let i = 0; i < 7; i++) if (this.on(i)) n++; return n < 2 ? 0 : .3 + (.7 * (n - 2)) / 5; } return this.on(LIGHTS.indexOf(g)) ? 1 : 0;
  }
  private eyes = 0;
  private light(dt: number) {
    const L = this.stage.levels, now = this.stage.time; if (this.dusk >= 0 && this.st.beat === 0) { const was = this.dusk; if (useWalk.getState().line) this.dusk += dt; for (let i = 0; i < 8; i++) { const t = 2.2 + i * .42; if (was < t && this.dusk >= t) sfx.tick(); } if (this.dusk > 6) this.dusk = -1; } else this.dusk = -1;
    for (const g of [...LIGHTS, "strings"]) {
      const to = this.want(g), from = this.waking[g]; if (from !== undefined) { const t = now - from; if (t < 0) { L[g] = 0; continue; } if (t > 1.3) delete this.waking[g]; else { L[g] = to * (t < .07 ? .85 : t < .16 ? .08 : t < .26 ? .6 : t < .36 ? .15 : t < .44 ? .9 : t < .5 ? .5 : .5 + .5 * ease(.5, 1.3, t)); continue; } }
      const slow = g === "jalebi" && to > (L[g] ?? 0) ? .9 : to < (L[g] ?? 0) ? 14 : 5; L[g] = (L[g] ?? 0) + (to - (L[g] ?? 0)) * Math.min(1, dt * slow);
    }
    let sum = 0; for (const g of LIGHTS) sum += L[g]; this.eyes += (Math.min(1, sum / 5) - this.eyes) * Math.min(1, dt * 1.2); this.stage.picture.shade(this.eyes, this.riding || this.ended || this.high ? this.eyes : 0); // the eye gets used to the lamps
  }
  /** The switch goes down. */
  private pull() {
    const st = this.st, g = LIGHTS[st.stall], now = this.stage.time, S = SETS[this.id]; this.aim = null; this.after(.55, () => this.stage.eye.show({ from: v(S.wake.from), at: v(S.wake.at), fov: S.wake.fov ?? 52, time: 1.1, drift: .05 }));
    if (g === "mainbox") ["mainbox", "jalebi", "food", "strings", "gate", "puppets", "bangles", "torch"].forEach((k, i) => { this.waking[k] = now + .9 + i * .32; this.after(.9 + i * .32, () => sfx.tick()); });
    else if (g !== "jalebi") this.waking[g] = now + .95; if (g === "wheel") this.turnAt = now + 2.4; const p = this.stage.player; if (p) p.nudge(Math.sin(p.yaw), Math.cos(p.yaw), 1.8); this.into = .7; this.after(.8, () => { this.hold = ""; });
    this.after(1.7, () => { for (const a of this.actors.values()) if (Math.hypot(a.p.pos.x - S.wake.at[0], a.p.pos.z - S.wake.at[2]) < 9) { const [fx, , fz] = S.wake.from, [tx, , tz] = S.wake.at, front = (a.p.pos.x - tx) * (fx - tx) + (a.p.pos.z - tz) * (fz - tz) > 1.2 * Math.hypot(fx - tx, fz - tz); if (front) a.p.turnTo(tx, tz); else a.p.turnTo(fx, fz); a.p.play(a.p.name === "babu" ? "shrug" : "wave"); } for (const c of this.crowd) if (c.p.fade > .5 && Math.random() < .6) c.p.play("wave"); if (g === "puppets") this.over(1.8, (k) => { this.faced = k; }); });
  }
  private thrown: number[] = [];
  /** How high on a lever its red handle is, from where it turns. */
  private handle(m: THREE.Object3D) { const known = m.userData.handle as number | undefined; if (known) return known; let top = 0; m.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (!g) return; if (!g.boundingBox) g.computeBoundingBox(); top = Math.max(top, g.boundingBox!.max.y); }); return (m.userData.handle = (top || .47) * .8); }
  /** Small things that move by themselves: the lever of every stall's switch (up when the stall has current, else leaning out), and the balloons in the wind. */
  private stir(dt: number) {
    const M = this.stage.place!.movers, c = this.stage.eye.cam.position, t = this.stage.time, b = M.balloons; if (b) b.rotation.set(Math.sin(t * .7 + 2) * .045, b.rotation.y, Math.sin(t * .9) * .05 + Math.sin(t * 1.7 + 1) * .02);
    LIGHTS.forEach((g, i) => { const m = M[`lever-${g}`]; if (!m) return; const to = this.full || this.dusk >= 0 || this.on(i) ? 1 : 0, was = this.thrown[i] ?? to, k = (this.thrown[i] = was + Math.max(-dt * 3, Math.min(dt * 4.6, to - was))); m.rotation.order = "YXZ"; m.rotation.x = 1.152 * (1 - k * k); m.visible = (m.position.x - c.x) ** 2 + (m.position.z - c.z) ** 2 < 480; });
    const p = this.stage.player, m = this.hold ? M[`lever-${this.hold}`] : null; if (p) { p.grip = null; if (m) { m.updateWorldMatrix(true, false); this.grip.at.set(0, this.handle(m), 0).applyMatrix4(m.matrixWorld); p.grip = this.grip; } if (this.into > 0) { this.into -= dt; if (m && p.joint("upperArmL", this.shoulder)) { const x = m.position.x - this.shoulder.x, z = m.position.z - this.shoulder.z, far = Math.hypot(x, z), high = m.position.y + this.handle(m) - this.shoulder.y, more = far - Math.sqrt(Math.max(.02, .5 * .5 - high * high)); if (more > .03) { const k = Math.min(1.3, Math.max(.5, more * 4)) / far; this.stage.led = { x: x * k, z: z * k }; } } } }
  }
  private turnPuppets(k: number) { const M = this.stage.place!.movers, t = this.stage.time; ["pup-king", "pup-queen", "pup-drummer"].forEach((n, i) => { const m = M[n]; if (!m) return; m.rotation.y = (this.info.movers[n].ry * Math.PI) / 180 + Math.PI * ease(0, 1, k) + k * Math.sin(t * 1.7 + i * 2) * .22; m.rotation.z = k * Math.sin(t * 2.3 + i) * .06; m.position.y = this.info.movers[n].at[1] + k * Math.abs(Math.sin(t * 2.3 + i * 1.3)) * .05; }); }

  // ------------------------------------------------------------ the wheel
  private wheel(dt: number) {
    const W = this.info as unknown as { wheel: Wheel }, w = W.wheel, M = this.stage.place!.movers; if (!w) return; const go = this.riding ? .05 : this.dusk >= 0 ? (this.dusk < 1.4 ? .2 : 0) : (this.on(7) && this.stage.time > this.turnAt) || this.full ? .15 : 0; this.spin += (go - this.spin) * Math.min(1, dt * (go ? .7 : 1.6)); this.angle = wrap(this.angle + this.spin * dt); M.wheel.rotation.z = this.angle;
    for (let i = 0; i < w.n; i++) { const c = M[`car${i}`], a = (i / w.n) * Math.PI * 2 - this.angle; if (!c) continue; c.position.x = w.x + Math.sin(a) * w.r; c.position.y = w.hub + Math.cos(a) * w.r; c.rotation.z = Math.sin(this.stage.time * 1.1 + i) * (.02 + this.spin * .12); }
    for (const r of this.riders) this.seat(r.p, r.car, r.side); if (this.riding && this.stage.player!.pose === POSES.sit) { this.seat(this.stage.player!, 0, -.29); this.seat(this.actors.get("pinky")!.p, 0, .29, .2); }
  }
  private seat(p: Person, car: number, side: number, lift = 0) { const c = this.stage.place!.movers[`car${car}`]; if (!c) return; const x = c.position.x + side, y = c.position.y - 1.87 + lift, z = c.position.z + .22; p.floor = () => y; if (!this.seated.has(p)) { this.seated.add(p); p.place(x, z, 0); } p.carry(x, y, z); }
  private seated = new WeakSet<Person>();
  private unseat(p: Person) { this.seated.delete(p); p.floor = this.stage.high; p.pose = POSES.stand; }
  private ride() {
    this.riding = true; this.lock(); this.stage.fadeTo(1); useWalk.setState({ open: false, task: null }); const turn = this.turn; this.after(.8, () => { if (turn !== this.turn) return; this.angle = .42; this.spin = .05; const pinky = this.actors.get("pinky")!, babu = this.actors.get("babu")!; this.stage.player!.pose = pinky.p.pose = POSES.sit; pinky.way = []; this.actors.get("bua")!.way = []; babu.p.pose = POSES.carry; babu.p.place(-3.5, -13, .25); babu.goal = [-4.6, 9.8]; babu.way = this.stage.place!.floor.path(-3.5, -13, -4.6, 9.8) ?? []; this.fireworks.on = false; this.wheel(0); this.view(0); this.stage.fadeTo(0); useWalk.setState({ open: true }); });
  }
  private rideT = 0;
  /** From the top: out over the fair for the story, back at the two of them when they speak. */
  private view(dt: number) {
    this.rideT += dt; const c = this.stage.place!.movers.car0.position, l = useWalk.getState().line, faces = l && l.who !== "narration", sway = Math.sin(this.rideT * .13); if (l && l.i >= 3) this.fireworks.on = true;
    this.stage.eye.show(faces ? { from: v([c.x + .25 + sway * .15, c.y - .6, c.z + 1.75]), at: v([c.x, c.y - .8, c.z + .1]), fov: 46, cut: true } : { from: v([c.x + .1, c.y - .15, c.z + 1.15]), at: v([c.x + 1.5 + sway * 7, c.y - 9.5, c.z + 26]), fov: 62, cut: true });
  }
  private endT = 0;
  private finale() { if (this.riding) { this.riding = false; this.unseat(this.stage.player!); const a = this.actors.get("pinky")!; this.unseat(a.p); a.p.place(...(this.info.people["pinky-w"].at as V2), 0); } this.ended = true; this.stage.hidden = true; this.fireworks.on = true; this.target = null; this.clearLead(); this.refresh(); useWalk.setState({ open: true, task: null }); this.lock(); this.over_(0); }
  private over_(dt: number) { this.endT += dt; const a = 1.25 + Math.sin(this.endT * .045) * .5; this.stage.eye.show({ from: v([Math.cos(a) * 19 - 1, 9.5, Math.sin(a) * 19 - 3]), at: v([-1, 5.2, -12]), fov: 54, cut: true }); }

  // ------------------------------------------------------------ people
  private send(a: Actor, mark: string, leads = false) { const m = this.info.people[mark], p = a.p; if (!m) return; a.goal = m.at; a.yaw = (m.ry * Math.PI) / 180; a.face = null; a.leads = leads; a.way = Math.hypot(m.at[0] - p.pos.x, m.at[1] - p.pos.z) > .25 ? (this.stage.place!.floor.path(p.pos.x, p.pos.z, m.at[0], m.at[1]) ?? []) : []; if (!a.way.length) p.faceYaw(a.yaw); }
  /** Bua and Pinky come and look: one on either side of where the player will stand. */
  private gather(stand: V2, look: THREE.Vector3) {
    const F = this.stage.place!.floor; let dx = look.x - stand[0], dz = look.z - stand[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const taken: V2[] = [stand]; for (const [n, q] of this.stage.people) if (n !== "bua" && n !== "pinky" && q.fade > .5) taken.push([q.pos.x, q.pos.z]);
    (["bua", "pinky"] as Who[]).forEach((who, i) => { const a = this.actors.get(who)!, s = i ? -1 : 1; let best: V2 | null = null; for (const [w, f] of [[1.05, .1], [1.25, -.4], [-1.05, .1], [-1.3, -.45], [.8, -1.1], [-.8, -1.1], [1.6, -.9], [-1.6, -.9]]) { const c: V2 = [stand[0] - dz * w * s + dx * f, stand[1] + dx * w * s + dz * f]; if (F.free(c[0], c[1], .28) && taken.every((t) => Math.hypot(t[0] - c[0], t[1] - c[1]) > .75)) { best = c; break; } } if (!best) return; taken.push(best); a.goal = best; a.face = look.clone(); a.leads = false; a.way = F.path(a.p.pos.x, a.p.pos.z, best[0], best[1]) ?? []; });
  }
  /** How far they still have to walk. */
  private togo(p: Person, way: V2[]) { let x = p.pos.x, z = p.pos.z, s = 0; for (const [a, b] of way) { s += Math.hypot(a - x, b - z); x = a; z = b; } return s; }
  private step(p: Person, way: V2[], speed: number): boolean { p.want.x = p.want.z = 0; const w = way[0]; if (!w) return false; const dx = w[0] - p.pos.x, dz = w[1] - p.pos.z, d = Math.hypot(dx, dz); if (d < (way.length > 1 ? .3 : .15)) { way.shift(); return way.length > 0; } const left = d + way.slice(1).reduce((q, a, i) => q + Math.hypot(a[0] - way[i][0], a[1] - way[i][1]), 0), s = Math.min(speed, Math.max(.45, Math.sqrt(8 * Math.max(0, left - .05)))); p.want.x = (dx / d) * s; p.want.z = (dz / d) * s; return true; }
  private walkers(dt: number) {
    const pl = this.stage.player!, cam = this.stage.eye.cam.position; for (const [who, a] of this.actors) {
      const p = a.p, had = a.way.length > 0; if (this.riding && who === "pinky") continue; const far = Math.hypot(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z);
      // Bua shows the way, and waits when the player falls behind.
      if (had && a.leads && far > 7.5 && a.way.length > 1 && !this.busy) { p.want.x = p.want.z = 0; p.turnTo(pl.pos.x, pl.pos.z); continue; }
      // Bua walks briskly, and trots when the player is at her heels or she has fallen a long way behind.
      a.trot = a.trot ? far < 4.2 || far > 9 : (pl.speed > 2.4 && far < 2.6) || far > 14; let pace = this.riding ? .75 : who === "pinky" ? 2.5 : who === "bua" ? (a.leads && a.trot ? 2.9 : far > 14 ? 3 : 1.6) : far > 14 ? 3 : 1.6;
      // They mean to be there when the player is: whoever runs makes them run.
      if (had && !this.riding && (who === "bua" || who === "pinky")) { const w = this.busy ? null : this.target && this.where(this.target.spot), mine = this.togo(p, a.way), time = w ? Math.hypot(w.stand[0] - pl.pos.x, w.stand[1] - pl.pos.z) * 1.12 / Math.max(1.4, pl.speed) : .8; const need = mine / Math.max(.4, time); if (need > 2.2) pace = Math.max(pace, Math.min(who === "bua" ? 4.1 : 4.8, need)); }
      // Somebody stands where they were going: near enough.
      const end = a.way[a.way.length - 1]; if (end && far < .85 && Math.hypot(end[0] - pl.pos.x, end[1] - pl.pos.z) < .55) a.way = []; if (!this.step(p, a.way, pace) && had) { if (a.face) p.turnTo(a.face.x, a.face.z); else p.faceYaw(a.yaw); }
    }
    let n = 0; for (let i = 0; i < 8; i++) if (this.on(i)) n++; n = Math.max(n, this.st.lit); for (const c of this.crowd) {
      const p = c.p, here = this.dusk >= 0 || this.full || n >= c.shows, near = Math.hypot(p.pos.x - cam.x, p.pos.z - cam.z) < .85 && this.stage.eye.busy; p.fade += ((here && !near ? 1 : 0) - p.fade) * Math.min(1, dt * (near ? 9 : 1.6)); if (p.fade < .01) p.fade = 0; p.radius = here ? .3 : 0; if (!here || !c.strolls || (n < 2 && !this.full)) continue;
      if (!this.step(p, c.way, .95) && (c.rest -= dt) < 0) { c.rest = 4 + Math.random() * 9; const all = this.info.people, to = all[`crowd${Math.floor(Math.random() * 16)}`], F = this.stage.place!.floor, g = F.nearest(to.at[0] + Math.random() * 1.6 - .8, to.at[1] + Math.random() * 1.6 - .8); const free = this.crowd.every((o) => { const e = o.way[o.way.length - 1] ?? [o.p.pos.x, o.p.pos.z]; return o === c || Math.hypot(e[0] - g[0], e[1] - g[1]) > .85; }); if (free && Math.hypot(g[0] - pl.pos.x, g[1] - pl.pos.z) > 2) c.way = F.path(p.pos.x, p.pos.z, g[0], g[1], F.extra) ?? []; }
      if (c.way.length && Math.hypot(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z) < .9) { p.want.x = p.want.z = 0; p.turnTo(pl.pos.x, pl.pos.z); }
    }
  }

  // ------------------------------------------------------------ the torch in the player's hand
  private shine(dt: number) {
    const p = this.stage.player!, st = this.st, T = this.stage.mood.u, L = this.stage.levels; const mine = (st.stall > 0 || st.lit > 0 || st.beat > 4) && !this.riding && !this.ended; let bright = (L.strings ?? 0) * .75; LIGHTS.forEach((g, i) => { const a = SETS[JOB.stalls[i].id].wake.at; bright = Math.max(bright, (L[g] ?? 0) * ease(12, 5, Math.hypot(p.pos.x - a[0], p.pos.z - a[2]))); });
    const want = mine ? 1 - Math.min(1, bright) : 0; this.beam += ((want < .12 ? 0 : want) - this.beam) * Math.min(1, dt * 4); const k = this.beam; const held = k > .1; if (!this.riding) p.pose = held ? POSES.torch : POSES.stand; if (!held) this.torch.drop();
    // Before there is a torch, whoever speaks in the dark gets a little lamplight from where we stand.
    const near = !mine && !this.riding && !this.ended && this.speaker && this.dusk < 0 ? 1 - Math.min(1, bright + (L.torch ?? 0)) : 0; this.fill_ += (near - this.fill_) * Math.min(1, dt * 3);
    if (!held) { T.uTorchAt.value.w = 0; if (this.fill_ > .02 && this.speaker) { const c = this.stage.eye.cam.position; at1.set(this.speaker.pos.x, this.speaker.pos.y + 1.4, this.speaker.pos.z).sub(c).normalize(); T.uTorchAt.value.set(c.x, c.y + .25, c.z, 7); T.uTorchDir.value.copy(at1); T.uTorchColor.value.setRGB(.85 * this.fill_, .6 * this.fill_, .36 * this.fill_); T.uTorchCone.value.set(.72, .98); } return; }
    if (!p.joint("handR", at0)) at0.set(p.pos.x, p.pos.y + 1.1, p.pos.z); let yaw = p.yaw + THREE.MathUtils.clamp(wrap(this.stage.eye.yaw - p.yaw), -.8, .8), pitch = -.12 - this.stage.eye.pitch * .35; if (this.aim) { at1.copy(this.aim).sub(at0); yaw = Math.atan2(at1.x, at1.z); pitch = Math.atan2(at1.y, Math.hypot(at1.x, at1.z)); } else if (this.speaker) { yaw = Math.atan2(this.speaker.pos.x - at0.x, this.speaker.pos.z - at0.z); pitch = -.05; }
    const now = this.torch.root.userData as { yaw?: number; pitch?: number }; now.yaw = (now.yaw ?? yaw) + wrap(yaw - (now.yaw ?? yaw)) * Math.min(1, dt * 9); now.pitch = (now.pitch ?? pitch) + (pitch - (now.pitch ?? pitch)) * Math.min(1, dt * 9); const c = Math.cos(now.pitch), d = T.uTorchDir.value; d.set(Math.sin(now.yaw) * c, Math.sin(now.pitch), Math.cos(now.yaw) * c); this.torch.hold(p, d, Math.min(1, k * 1.4), at0);
    const s = k * (this.speaker ? .5 : 1); T.uTorchAt.value.set(at0.x, at0.y, at0.z, 15); T.uTorchColor.value.setRGB(1.5 * s, 1.16 * s, .68 * s); T.uTorchCone.value.set(.8, .97);
  }

  // ------------------------------------------------------------ prompts and keys
  private near(n: Near) {
    if (!n || this.busy) { if (this.lastNear) { this.lastNear = ""; this.nearThing = null; useWalk.setState({ near: null }); } return; }
    const x = THREE.MathUtils.clamp(n.x * 100, 9, 91), y = THREE.MathUtils.clamp(n.y * 100, x < 42 ? 29 : 19, 88), key = `${n.thing.id}|${x.toFixed(1)}|${y.toFixed(1)}`; if (key === this.lastNear) return; this.lastNear = key; this.nearThing = n.thing; const done = n.thing.id.startsWith("tip:") && this.st.tips.includes(n.thing.id.slice(4)); useWalk.setState({ near: { label: n.thing.label, kind: n.thing.kind, x, y, use: () => this.use(false), done } });
  }
  private use(pad: boolean) { if (this.busy) { if (pad) window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); return; } if (this.nearThing) this.stage.approach(this.nearThing); }
  private onKey = (e: KeyboardEvent) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === "KeyE" && !this.busy && !this.st.notebook && !this.st.log) this.use(false); };

  // ------------------------------------------------------------ who the camera looks at
  private line(l: { who: string; i: number; of: number }) {
    if (this.riding) return; const st = this.st, p = this.stage.player, q = this.actors.get(l.who as Who)?.p ?? null; this.speaker = q; if (!p) return; const key = `${this.id}:${st.beat}:${l.i}`;
    if (st.taunt === null) {
      if (key === "jalebi:13:3") { this.snapped = true; sfx.lever(); this.stage.eye.bump(.7); } if (this.dusk >= 0 && l.i > 0) this.dusk = 99; if (key === "food:14:0") this.after(2.6, () => { const m = this.stage.people.get("chaatwala"); if (m) this.over(1.2, (k) => { m.fade = 1 - k; }); });
      if (key === "torch:19:0") { const a = this.actors.get("pinky")!; this.send(a, "pinky-p"); } const s = SHOTS[key]; if (s) return void this.stage.eye.show({ from: v(s.from), at: v(s.at), fov: s.fov ?? 50, time: 1.3, drift: .05 });
    }
    if (!q) { const spot = this.station.slice(this.id.length), w = spot ? this.where(spot) : null; if (w) this.thingShot(w.look); else this.stage.eye.show(null); return; }
    const far = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z); q.turnTo(p.pos.x, p.pos.z); if (far < 5) p.turnTo(q.pos.x, q.pos.z); this.faceShot(q, p.pos, { listener: far < 3 ? p : null, close: far >= 3 || l.i % 3 === 2 }); if (l.i % 2 === 0) q.play(l.i % 4 ? "show" : "talk");
  }

  protected frame(dt: number) {
    super.frame(dt); const s = this.stage, p = s.player; if (!s.place || !p || this.entering) return; if (this.title) { this.light(dt); this.walkers(dt); this.stir(dt); this.wheel(dt); this.fireworks.frame(dt); s.picture.flare(this.fireworks.light); this.haze(); return; } const W = useWalk.getState(); if (this.snapped && this.st.stall === 6) this.snapped = false; this.light(dt); this.walkers(dt); if (this.faced) this.turnPuppets(this.faced); this.stir(dt); this.wheel(dt); this.shine(dt); this.fireworks.frame(dt); s.picture.flare(this.fireworks.light); this.haze(); if (this.riding && W.open) this.view(dt); if (this.ended) this.over_(dt);
    const talk = speakingNow(), cam = s.eye.cam.position; for (const a of this.actors.values()) { const q = a.p, on = q === this.speaker && !!W.line; q.talking += ((on && talk ? 1 : 0) - q.talking) * Math.min(1, dt * 12); const d = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z); q.look = this.riding ? null : this.speaker && this.speaker !== q && d < 5 ? this.speaker.headAt(this.heads[0]) : d < 4 ? p.headAt(this.heads[1]) : null; const hide = !this.riding && q !== this.speaker && s.eye.busy && Math.hypot(q.pos.x - cam.x, q.pos.z - cam.z) < .85; q.fade += ((hide ? 0 : 1) - q.fade) * Math.min(1, dt * 8); }
    if (this.riding) { const who = W.line?.who; for (const a of this.actors.values()) if (a.p.name === who) a.p.talking = talk ? 1 : 0; } p.look = this.speaker && W.line && !this.riding ? this.speaker.headAt(this.heads[2]) : null; s.glints.mesh.visible = !this.busy;
    // Stand still for a moment, and the way lights up.
    if (this.target && !this.busy) { if (p.speed > .4) { this.idle = 0; if (this.led && !s.walking) { this.led = false; this.clearLead(); this.mark(this.target.spot); } } else if (!this.led && (this.idle += dt) > 6) { this.led = true; const w = this.where(this.target.spot); if (w) { const m = w.look.clone(); m.y = Math.min(m.y + .5, 3.2); this.drawLead(w.stand, m); } } }
  }
  /** From above one sees further. */
  private haze() { const high = this.riding || this.ended || this.high || this.dusk >= 0; this.stage.mood.u.uFogAt.value.set(high ? 40 : 20, high ? 150 : 85); }
  private heads = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
}
