import * as THREE from "three";
import { sfx } from "@/game/audio/sound";
import { Beacon } from "./fx";
import type { Floor } from "./floor";
import type { Person } from "./person";
import { damp, ease, wrap } from "./person";
import { fetchPlace, PRINT, Stage } from "./stage";
import type { V2, V3 } from "./place";

// What a chapter's own director is built on: going from place to place, a companion who keeps up,
// doors that open, the camera work of a conversation, timed scenes, and the glowing way to the next lead.

/** One view of a place on an opening screen. */
export type View = { from: V3; at: V3; fov?: number; /** Sideways, metres a second. */ drift?: number; sec?: number; /** What else changes with this view. */ then?: () => void };
type Move = { t: number; over: number; f: (k: number) => void; done?: () => void };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class Director {
  /** Someone who walks along with the player. */
  mate: Person | null = null;
  protected gone = false;
  /** Counts places opened, so a slow one that is no longer wanted gives up. */
  protected turn = 0;
  protected entering = false;
  readonly beacon: Beacon;
  private timers: { t: number; f: () => void }[] = [];
  private moves: Move[] = [];
  private lead: number[] = [];
  private way: V2[] = []; private wayAt = 0; private mateSide: 1 | -1 = -1; private mateIdle = 0; private mateWait = 0; private mateV = 0; private mateHurry = false; private mateAway: V2 | null = null; private mateHid = 0; private mateView = 0;
  /** Where the companion should stand during a talk, or null to follow. */
  protected matePlace: V2 | null = null;

  constructor(readonly stage: Stage) {
    this.beacon = new Beacon(stage.mood); stage.scene.add(this.beacon.mesh);
    stage.onFrame = (dt) => this.frame(dt); stage.onHop = (_, what, hard) => { if (what === "up") sfx.hop(); else sfx.land(this.surface, hard); };
  }
  /** How the ground sounds underfoot. */ protected get surface(): "snow" | "wood" | "stone" | "wet" { const g = this.stage.underfoot; return g === "floor" ? "wood" : g === "dust" ? "stone" : g; }
  /** The sound of one step, by how fast they go. */ protected footfall(speed: number) { sfx.step(this.surface, speed > 4.2 ? 1.05 : speed > 2.2 ? .85 : .6); }
  dispose() { this.gone = true; this.turn++; this.timers = []; this.moves = []; this.stage.onFrame = null; this.stage.dispose(); }

  // ------------------------------------------------------------ time
  /** Do something after some seconds on the stage's clock (it stops while the stage is paused). */
  after(sec: number, f: () => void) { const o = { t: this.stage.time + sec, f }; this.timers.push(o); return () => { this.timers = this.timers.filter((q) => q !== o); }; }
  /** Change something smoothly: f gets 0 to 1. */
  over(sec: number, f: (k: number) => void, done?: () => void) { this.moves.push({ t: 0, over: sec, f, done }); }
  protected clearTime() { this.timers = []; for (const m of this.moves) m.f(1); this.moves = []; }

  protected frame(dt: number) {
    const now = this.stage.time; if (this.timers.length) { const due = this.timers.filter((q) => q.t <= now); if (due.length) { this.timers = this.timers.filter((q) => q.t > now); due.forEach((q) => q.f()); } }
    if (this.moves.length) { const all = this.moves; this.moves = []; for (const m of all) { m.t += dt; const k = Math.min(1, m.t / m.over); m.f(k); if (k < 1) this.moves.push(m); else m.done?.(); } }
    if (this.views.length && now > this.viewEnd) { this.viewAt++; this.look(); }
    this.follow(dt);
  }

  // ------------------------------------------------------------ opening screens
  protected views: View[] = []; private viewAt = 0; private viewEnd = 0;
  /** Show the place from one spot after another, slowly, with a breath of dark in between. */
  protected tour(views: View[]) { this.views = views; this.viewAt = 0; this.look(true); }
  private look(first = false) {
    const w = this.views[this.viewAt % this.views.length], sec = w.sec ?? 13, turn = this.turn; this.viewEnd = this.stage.time + sec;
    const go = () => { w.then?.(); this.stage.eye.show({ from: v3(...w.from), at: v3(...w.at), fov: w.fov ?? 46, drift: w.drift ?? .13, reach: 3, cut: true, time: .01 }); };
    if (first) return go(); this.stage.fadeTo(1); this.after(.5, () => { if (turn === this.turn && this.views.length) { go(); this.stage.fadeTo(0); } });
  }

  // ------------------------------------------------------------ places
  private dark(): Promise<void> { return new Promise((ok) => { const from = performance.now(), id = setInterval(() => { if (this.gone || this.stage.darkness >= .995 || performance.now() - from > 900) { clearInterval(id); ok(); } }, 25); }); }

  /**
   * Fade out, build the place, put everyone in it, fade in. `fill` adds the people and things.
   * Returns false when something else was opened in the meantime.
   */
  async enter(name: string, o: { from: string; player: string; mate?: string | null; again?: boolean; walkIn?: boolean; fill?: () => Promise<void> | void; quiet?: boolean }): Promise<boolean> {
    const my = ++this.turn, s = this.stage; this.entering = true; this.views = []; s.input.enabled = false; s.stop(); s.onNear?.(null); this.clearLead(); s.fadeTo(1); const file = fetchPlace(name), sign = setTimeout(() => { if (my === this.turn && !this.gone) s.onWait?.(true); }, 1200);
    try {
      await Promise.all([this.dark(), file]); if (my !== this.turn || this.gone) return false;
      this.clearTime(); this.matePlace = this.mateAway = null; s.eye.show(null); for (const [id, p] of [...s.people]) if (p !== this.mate || !o.mate || p.name !== o.mate) { s.remove(id); if (p === this.mate) this.mate = null; }
      // The player gets ready while the place does: both together take no longer than the place alone.
      const body = s.cast(o.player); body.catch(() => undefined);
      if (s.place?.file.info.name !== name || o.again) await s.open(name); if (my !== this.turn || this.gone) return false;
      s.prints.clear(); s.things = [];
      await body; if (my !== this.turn || this.gone) return false;
      const starts = s.place!.file.info.starts, a = starts[o.from] ?? starts.start ?? Object.values(starts)[0] ?? [0, 0, 0], yaw = (a[2] * Math.PI) / 180, p = s.player!; p.place(a[0], a[1], yaw); p.look = null; p.talking = 0; s.eye.behind(yaw); s.eye.pitch = s.place!.file.info.camera?.pitch ?? .15; s.eye.snap();
      if (o.mate) { const b = s.place!.floor.nearest(a[0] - Math.sin(yaw) * .5 + Math.cos(yaw) * .85, a[1] - Math.cos(yaw) * .5 - Math.sin(yaw) * .85); if (!this.mate) this.mate = await s.add("mate", o.mate, b[0], b[1], yaw); if (my !== this.turn || this.gone) return false; this.mate.bound = true; this.mate.radius = 0; this.mate.place(b[0], b[1], yaw); this.mateSide = 1; }
      await o.fill?.(); if (my !== this.turn || this.gone) return false;
      this.entering = false; clearTimeout(sign); s.onWait?.(false); s.tick(1 / 60); s.fadeTo(0); this.after(.6, () => s.onReady?.());
      if (o.walkIn !== false && !o.quiet) { const to = s.place!.floor.nearest(a[0] + Math.sin(yaw) * .9, a[1] + Math.cos(yaw) * .9); s.go(to); }
      return true;
    } finally { clearTimeout(sign); if (my === this.turn) { this.entering = false; s.onWait?.(false); } }
  }

  /** Swing a door leaf (a mover) to so many degrees from shut. */
  door(name: string, deg: number, sec = .55) {
    const m = this.stage.place?.movers[name], info = this.stage.place?.file.info.movers[name]; if (!m || !info) return; const a = m.rotation.y, b = ((info.ry + deg) * Math.PI) / 180; this.over(sec, (k) => { m.rotation.y = a + (b - a) * ease(0, 1, k); });
  }

  /** Swing a leaf with people standing in front of it: whoever it would hit steps aside first. Gives back for how many seconds it waits for them. */
  protected swing(name: string, deg: number, sec = .55): number {
    const P = this.stage.place, m = P?.movers[name], info = P?.file.info.movers[name]; if (!P || !m || !info || sec < .1) { this.door(name, deg, sec); return 0; }
    const F = P.floor, a = m.rotation.y, b = ((info.ry + deg) * Math.PI) / 180, o = m.position; m.rotation.y = 0; const B = new THREE.Box3().setFromObject(m); m.rotation.y = a; m.updateMatrixWorld(true); B.min.sub(o); B.max.sub(o);
    /** A spot as the leaf sees it when it stands at this angle. */ const seen = (x: number, z: number, q: number): V2 => { const c = Math.cos(q), s = Math.sin(q); return [c * (x - o.x) - s * (z - o.z), s * (x - o.x) + c * (z - o.z)]; };
    /** How far into its swing (0 to 1) the leaf comes within a body's width of this spot; 2: never. */
    const hit = (x: number, z: number) => { for (let i = 0; i <= 20; i++) { const [X, Z] = seen(x, z, a + ((b - a) * i) / 20); if (X > B.min.x - .3 && X < B.max.x + .3 && Z > B.min.z - .3 && Z < B.max.z + .3) return i / 20; } return 2; };
    const mx = (B.min.x + B.max.x) / 2, mz = (B.min.z + B.max.z) / 2, way = v3(o.x + Math.cos(a) * mx + Math.sin(a) * mz, 1, o.z - Math.sin(a) * mx + Math.cos(a) * mz), side = Math.sign(seen(way.x, way.z, b)[1]);
    /** Shut in behind the open leaf. */ const caught = (x: number, z: number) => { const [X, Z] = seen(x, z, b); return X > B.min.x - .3 && X < B.max.x + .3 && Z * side < 0; };
    const all = [this.stage.player, ...this.stage.people.values()].filter((q): q is Person => !!q && q.fade > .3), at = new Map(all.map((q) => [q, [q.pos.x, q.pos.z] as V2])); let wait = 0;
    for (const q of all) {
      const [x0, z0] = at.get(q)!, when = q.pos.y + q.height * q.scale < o.y + B.min.y || q.pos.y > o.y + B.max.y ? 2 : hit(x0, z0); if (when > 1) continue; let to: V2 | null = null, room = 0;
      for (let r = .3; r < 2.8 && !to; r += .2) for (let i = 0; i < 16; i++) { const x = x0 + Math.cos((i * Math.PI) / 8) * r, z = z0 + Math.sin((i * Math.PI) / 8) * r, near = Math.min(1.5, ...all.filter((p) => p !== q).map((p) => Math.hypot(at.get(p)![0] - x, at.get(p)![1] - z))); if (near > Math.max(.6, room) && F.free(x, z, .27) && hit(x, z) > 1 && !caught(x, z) && F.sight(x0, z0, x, z, .9) >= 1) { to = [x, z]; room = near; } }
      if (to && this.aside(q, to, way)) { at.set(q, to); wait = Math.max(wait, .35, Math.hypot(to[0] - x0, to[1] - z0) / 1.35 + .45 - (.5 - Math.sin(Math.asin(1 - 2 * when) / 3)) * sec); }
    }
    if (wait) this.after(wait, () => this.door(name, deg, sec)); else this.door(name, deg, sec); return wait;
  }
  /** Send somebody a few steps away, to look at something from there. */
  protected aside(q: Person, to: V2, look: THREE.Vector3): boolean { if (q !== this.stage.player) return false; this.stage.go(to, () => q.turnTo(look.x, look.z), false); return true; }

  // ------------------------------------------------------------ the companion
  /** The player stands and turns the view, and the companion ends up between them and the lens: a moment later they step to the side of the picture, and stay there until the player walks on. */
  private stepOut(dt: number, m: Person, p: Person, floor: Floor) {
    const s = this.stage, c = s.eye.cam.position, turned = Math.abs(wrap(s.eye.yaw - this.mateView)) > dt * .5; this.mateView = s.eye.yaw;
    if (this.matePlace) { this.mateAway = null; this.mateHid = 0; return; } if (p.speed > .6) { if (this.mateAway) this.mateSide = (m.pos.x - p.pos.x) * Math.cos(p.yaw) - (m.pos.z - p.pos.z) * Math.sin(p.yaw) < 0 ? -1 : 1; this.mateAway = null; }
    this.mateHid = p.speed < .3 && m.speed < .3 && m.veil < .5 && !turned && !s.hidden && !s.eye.busy ? this.mateHid + dt : 0; if (this.mateHid < .35) return; this.mateHid = 0;
    let ux = p.pos.x - c.x, uz = p.pos.z - c.z; const L = Math.hypot(ux, uz) || 1; ux /= L; uz /= L; const now = (m.pos.x - p.pos.x) * uz - (m.pos.z - p.pos.z) * ux < 0 ? -1 : 1;
    for (const side of [now, -now]) for (const [wide, far] of [[.95, .25], [1.15, -.05], [.85, .6], [1.35, .5]]) {
      const x = p.pos.x + uz * side * wide + ux * far, z = p.pos.z - ux * side * wide + uz * far; if (!floor.free(x, z, .3) || floor.sight(p.pos.x, p.pos.z, x, z, .9) < 1) continue;
      if ([...s.people.values()].some((q) => q !== m && q.fade > .3 && Math.hypot(q.pos.x - x, q.pos.z - z) < .7)) continue; this.mateAway = [x, z]; return;
    }
  }
  private follow(dt: number) {
    const m = this.mate, p = this.stage.player, floor = this.stage.place?.floor; if (!m || !p || !floor || this.entering) return; this.stepOut(dt, m, p, floor); m.want.x = m.want.z = 0; const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw); let tx: number, tz: number;
    const stand = this.matePlace ?? this.mateAway; if (stand) [tx, tz] = stand;
    else { const back = p.speed > .5 ? .75 : .25, wide = .82; if (this.wayAt <= 0) for (const side of [this.mateSide, -this.mateSide] as (1 | -1)[]) { if (floor.free(p.pos.x - sy * back + cy * wide * side, p.pos.z - cy * back - sy * wide * side, .3)) { this.mateSide = side; break; } } tx = p.pos.x - sy * back + cy * wide * this.mateSide; tz = p.pos.z - cy * back - sy * wide * this.mateSide; }
    let dx = tx - m.pos.x, dz = tz - m.pos.z, d = Math.hypot(dx, dz); const near = Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z), along = dx * sy + dz * cy, moving = p.speed > .6 && !this.matePlace;
    // Stand still until there is a reason to move, and then a moment longer: nobody sets off at the same instant as somebody else.
    const wish = m.speed > .3 ? moving || d > .2 : d > (stand ? .3 : p.speed > .3 ? .5 : near > 1.75 || near < .5 ? .3 : 9); this.mateWait = wish && m.speed < .3 ? this.mateWait + dt : 0; const go = wish && (m.speed >= .3 || this.mateWait > .16 || d > 1.7); this.wayAt -= dt;
    if (go) {
      const end = d; this.mateIdle = 0; if (moving && near < 3.2) { tx += sy * p.speed * .5; tz += cy * p.speed * .5; } if (this.wayAt <= 0 || !this.way.length) { this.wayAt = .45; const w = floor.path(m.pos.x, m.pos.z, tx, tz, floor.extra); this.way = w ?? [[tx, tz]]; } while (this.way.length > 1 && Math.hypot(this.way[0][0] - m.pos.x, this.way[0][1] - m.pos.z) < .3) this.way.shift();
      const w = this.way.length > 1 ? this.way[0] : ([tx, tz] as V2); dx = w[0] - m.pos.x; dz = w[1] - m.pos.z; d = Math.hypot(dx, dz) || 1;
      // Beside someone who walks: their speed, a bit more when behind, a bit less when ahead. Otherwise go there and slow down in good time.
      this.mateHurry = this.mateHurry ? along > .35 || near > 2.2 : near > 2.7;
      const v = moving ? (p.speed < 2.2 ? (this.mateHurry ? 2.8 : THREE.MathUtils.clamp(p.speed + along * .9, p.speed * .6, 1.93)) : THREE.MathUtils.clamp(p.speed + (near > 3.2 ? 1.6 : along * 1.2), p.speed * .7, 6.3)) : Math.min(end > 3.5 ? 3.4 : 1.7, Math.max(.5, Math.sqrt(8 * Math.max(0, end - .08)))); this.mateV = damp(m.speed < .3 ? 1 : this.mateV, v, moving ? 5 : 12, dt); m.want.x = (dx / d) * this.mateV; m.want.z = (dz / d) * this.mateV;
      // Never through the player.
      const ax = m.pos.x - p.pos.x, az = m.pos.z - p.pos.z, q = Math.hypot(ax, az); if (q < .62) { const k = (.62 - q) * 5; m.want.x += (ax / (q || 1)) * k; m.want.z += (az / (q || 1)) * k; }
    } else { this.mateIdle += dt; if (!this.matePlace && this.mateIdle > .5 && Math.abs(wrap(Math.atan2(p.pos.x - m.pos.x, p.pos.z - m.pos.z) - m.yaw)) > 1.3 && this.mateIdle < .6) m.turnTo(p.pos.x + sy * 2, p.pos.z + cy * 2); }
  }

  // ------------------------------------------------------------ the camera in a talk
  private tall(floor: Floor, x: number, z: number, h = 1.35) { return !floor.inside(x, z) || floor.sight(x, z, x + .001, z, h, .12) < 1 || floor.within(x, z, h, .16); }
  /** Doors, lids and cars move, so the floor doesn't know them: is one of them between the camera and what it looks at? */
  private shut(from: THREE.Vector3, at: THREE.Vector3): boolean {
    const M = this.stage.place?.movers; if (!M) return false; const solid: THREE.Object3D[] = []; for (const m of Object.values(M)) if (m.visible) m.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && !(q.material as THREE.Material).transparent) solid.push(q); }); if (!solid.length) return false;
    const to = v3(at.x, Math.min(at.y, from.y), at.z), way = to.clone().sub(from), L = way.length(); if (L < .1) return false; way.divideScalar(L); const ray = new THREE.Raycaster(from, way, 0, L * .95); for (const off of [0, .2, -.2]) { ray.ray.origin.set(from.x - way.z * off, from.y, from.z + way.x * off); if (ray.intersectObjects(solid, false).length) return true; } return false;
  }
  private open(from: THREE.Vector3, at: THREE.Vector3, but: (Person | null)[]): number {
    const f = this.stage.place?.floor; if (!f) return 1; if (this.tall(f, from.x, from.z, from.y - .25)) return 0; let k = f.sight(from.x, from.z, at.x, at.z, 1.3, .06); const far = Math.max(.1, from.distanceTo(at)), clear = (f.screened(at.x, at.z, from.x, from.z, true) ? .4 : 1) /* a post before the face */ * ([[0, .5], [.3, .65], [.6, .8]].find(([m]) => f.solid(from.x + ((at.x - from.x) * m) / far, from.y + ((at.y - from.y) * m) / far, from.z + ((at.z - from.z) * m) / far))?.[1] ?? 1) /* a post, a branch or a shelf right before the lens */; if (k < .97) return k * .5 * clear; if (this.shut(from, at)) return .2 * clear;
    for (const q of [...this.stage.people.values(), this.stage.player]) { if (!q || but.includes(q) || q.fade < .3) continue; const dx = at.x - from.x, dz = at.z - from.z, L = Math.hypot(dx, dz) || 1, t = ((q.pos.x - from.x) * dx + (q.pos.z - from.z) * dz) / (L * L); if (t < -.05 || t > .92) continue; const off = Math.abs((q.pos.x - from.x) * dz - (q.pos.z - from.z) * dx) / L; if (off < .4) k = Math.min(k, (.35 + off) * (.12 + .88 * ease(.3, 1.5, t * L))); /* a head right before the lens hides everything */ } return k * clear;
  }
  /** Turn player and camera to the way they are about to walk. */
  protected face(to: V2, now = false) { const p = this.stage.player!, way = this.stage.place!.floor.path(p.pos.x, p.pos.z, to[0], to[1]); if (!way?.length) return; let x = p.pos.x, z = p.pos.z, left = 2.6; for (const [a, b] of way) { const d = Math.hypot(a - x, b - z); if (d >= left) { x += ((a - x) / d) * left; z += ((b - z) / d) * left; break; } left -= d; x = a; z = b; } if (Math.hypot(x - p.pos.x, z - p.pos.z) < .7) return; const yaw = Math.atan2(x - p.pos.x, z - p.pos.z); if (now) { p.place(p.pos.x, p.pos.z, yaw); this.stage.eye.behind(yaw); this.stage.eye.snap(); } else { p.faceYaw(yaw); this.stage.eye.behind(yaw); } }
  /** On the way from here to the next shot, would somebody's back slide across the picture, close to the lens? Then it cuts, as a film would. */
  private wiped(from: THREE.Vector3, at: THREE.Vector3, seen: Person[]): boolean {
    const mix = THREE.MathUtils.lerp, a = this.stage.eye.cam.position, b = this.stage.eye.cam.getWorldDirection(v3(0, 0, 0)).multiplyScalar(from.distanceTo(at)).add(a);
    for (const q of [...this.stage.people.values(), this.stage.player]) {
      if (!q || q.fade < .3) continue; const top = q.pos.y + q.height * q.scale + .05;
      for (let k = .1; k < .95; k += .1) { if (mix(a.y, from.y, k) > top) continue; const x = mix(a.x, from.x, k), z = mix(a.z, from.z, k), vx = mix(b.x, at.x, k) - x, vz = mix(b.z, at.z, k) - z, V = Math.hypot(vx, vz) || 1, dx = q.pos.x - x, dz = q.pos.z - z, t = (dx * vx + dz * vz) / V, off = Math.abs(dx * vz - dz * vx) / V; if (seen.includes(q) ? Math.hypot(dx, dz) < .5 : t > -.1 && t < 1.2 && off < .23 + t * .1) return true; }
    }
    return false;
  }
  /** Look at someone who speaks: over the listener's shoulder if there is room, from close by if not. */
  faceShot(who: Person, to: { x: number; z: number } | null, o: { listener?: Person | null; close?: boolean; cut?: boolean; side?: 1 | -1; time?: number; fov?: number } = {}) {
    const head = who.headAt(v3(0, 0, 0)), t = to ?? { x: who.pos.x + Math.sin(who.yaw), z: who.pos.z + Math.cos(who.yaw) }, dx = t.x - who.pos.x, dz = t.z - who.pos.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, first = o.side ?? this.camSide; let best: { from: THREE.Vector3; k: number; side: 1 | -1 } | null = null;
    const near = Math.max(.92, Math.min(1.35, L - .12)); const tries: [number, number, number][] = o.listener && !o.close ? [[L + 1.0, .74, 1], [L + .8, .7, .96], [L + .55, .66, .9], [1.45, .72, .8], [1.15, .62, .72], [.95, .5, .62]] : [[near, .58, 1], [near * .9, .62, .92], [near * .8, .5, .8], [1.3, 1.0, .74], [1.0, 1.0, .7]];
    for (const side of [first, -first] as (1 | -1)[]) for (const [d, w0, q] of tries) { const w = o.listener && !o.close ? Math.min(1.6, Math.max(w0, (.42 * d) / Math.max(L, .3))) : w0 /* the closer they stand, the further to the side: a back must not hide the face */, from = v3(who.pos.x + ux * d - uz * w * side, head.y + .05, who.pos.z + uz * d + ux * w * side), k = this.open(from, head, [who, o.listener ?? null]) * q * (side === first ? 1 : .97); if (!best || k > best.k + .001) best = { from, k, side }; }
    if (!best) return; this.camSide = best.side; const d = Math.hypot(best.from.x - who.pos.x, best.from.z - who.pos.z), fov = o.fov ?? (d > 1.9 ? 30 : d > 1.6 ? 34 : 38), tall = Math.tan((fov * Math.PI) / 360) * d; const at = v3(head.x, head.y - tall * .42, head.z); this.stage.eye.show({ from: best.from, at, fov, time: o.time ?? 1, drift: .012, cut: o.cut || this.wiped(best.from, at, [who]) });
  }
  protected camSide: 1 | -1 = 1;
  /** Look at a thing: past the player at something high or far, from close by at anything else. */
  thingShot(look: THREE.Vector3, o: { cut?: boolean; fov?: number; near?: number; time?: number } = {}) {
    const p = this.stage.player; if (!p) return; const dx = p.pos.x - look.x, dz = p.pos.z - look.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, high = look.y > 2.4 || L > 3.2; let best: { from: THREE.Vector3; k: number } | null = null;
    if (high) { p.turnTo(look.x, look.z); for (const side of [1, -1] as const) for (const [b, w, q] of [[1.5, .62, 1], [1.2, .85, .9], [1.9, .5, .85], [.8, .7, .75]] as const) { const from = v3(p.pos.x + ux * b - uz * w * side, 1.45, p.pos.z + uz * b + ux * w * side), k = this.open(from, v3(p.pos.x - ux * .5, 0, p.pos.z - uz * .5), [p]) * q; if (!best || k > best.k + .001) best = { from, k }; } }
    else {
      const base = Math.atan2(dx, dz), want = o.near ?? THREE.MathUtils.clamp(1.2 + L * .45, 1.45, 2.3), y = THREE.MathUtils.clamp(look.y + .62, 1.05, 1.8), aim = v3(0, 0, 0);
      for (const side of [1, -1] as const) for (const [deg, d, q] of [[42, 1, 1], [58, 1, .97], [30, 1.15, .92], [75, .95, .88], [42, .78, .86], [58, .75, .84], [95, .85, .7], [16, 1.45, .66], [0, .62, .5]] as const) { const an = base + (side * deg * Math.PI) / 180, from = v3(look.x + Math.sin(an) * want * d, y, look.z + Math.cos(an) * want * d); aim.lerpVectors(from, look, .8); const k = this.open(from, aim, []) * q; if (!best || k > best.k + .001) best = { from, k }; }
    }
    if (!best) return; const d = best.from.distanceTo(look), fov = o.fov ?? (high ? 52 : 44); this.stage.eye.show({ from: best.from, at: v3(look.x, look.y - Math.tan((fov * Math.PI) / 360) * d * (high ? .1 : .3), look.z), fov, time: o.time ?? 1.15, drift: .018, cut: o.cut });
  }
  /** During a shot the companion steps out of it rather than being cut off at the edge of the picture. */
  protected tidyMate(dt: number, speaking: boolean) {
    const m = this.mate, s = this.stage; if (!m || this.entering) return; let want = 1; if (s.eye.busy && !speaking) { const c = s.eye.cam.position, d = Math.hypot(m.pos.x - c.x, m.pos.z - c.z), q = s.project(m.headAt(v3(0, 0, 0))); if (d < .95 || (q.z < 1 && (q.x < .13 || q.x > .87) && q.x > -.35 && q.x < 1.35 && d < 3)) want = 0; } m.fade += (want - m.fade) * Math.min(1, dt * 9);
  }
  /** Both people in the frame, from the side. */
  pairShot(a: Person, b: Person, o: { cut?: boolean } = {}) {
    const mx = (a.pos.x + b.pos.x) / 2, mz = (a.pos.z + b.pos.z) / 2, dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, L = Math.hypot(dx, dz) || 1, at = v3(mx, 1.05, mz); let best: { from: THREE.Vector3; k: number } | null = null;
    for (const side of [this.camSide, -this.camSide]) for (const [d, q] of [[2.7, 1], [2.2, .9], [1.8, .8]]) { const from = v3(mx - (dz / L) * d * side + (dx / L) * .4, 1.6, mz + (dx / L) * d * side + (dz / L) * .4), k = this.open(from, at, [a, b]) * q; if (!best || k > best.k) best = { from, k }; }
    if (best) this.stage.eye.show({ from: best.from, at, fov: 42, time: 1.1, drift: .02, cut: o.cut || this.wiped(best.from, at, [a, b]) });
  }

  // ------------------------------------------------------------ the way to the next lead
  clearLead() { this.lead.forEach((i) => this.stage.prints.drop(i)); this.lead = []; this.beacon.hide(); }
  /** Glowing boot prints from the player's feet to a spot, and a marker over the thing itself. */
  drawLead(to: V2, mark: THREE.Vector3 | null) {
    this.clearLead(); const s = this.stage, p = s.player, f = s.place?.floor; if (!p || !f) return; const way = f.path(p.pos.x, p.pos.z, to[0], to[1]); if (!way) return; const pts: V2[] = [[p.pos.x, p.pos.z], ...way]; let left = .75, side: 1 | -1 = 1, n = 0;
    for (let i = 1; i < pts.length && n < 80; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); let d = left; while (d < L && n < 80) { const x = ax + ((bx - ax) * d) / L + Math.cos(yaw) * .1 * side, z = az + ((bz - az) * d) / L - Math.sin(yaw) * .1 * side; this.lead.push(s.prints.add(x, z, yaw, side, PRINT.gold, 9e4, n * .05, 1.08)); side = -side as 1 | -1; d += .56; n++; } left = d - L; }
    if (mark) this.beacon.show(mark, to);
  }
  get leading() { return this.lead.length > 0 || this.beacon.mesh.visible; }
}
