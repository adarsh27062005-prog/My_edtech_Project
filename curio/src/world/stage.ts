import * as THREE from "three";
import { Eye } from "./camera";
import { effects, Glints, PRINT, Prints, Puffs, weather } from "./fx";
import { Floor } from "./floor";
import { Input } from "./input";
import { inkLines, Mood, sky, texture, texturesReady, worldMaterial, type Lightmaps } from "./paint";
import { damp, ease, Person, wrap, type StepEvent } from "./person";
import { loadPlace, probeLight, type PlaceFile, type V2 } from "./place";

// One stage runs all three chapters: it holds the place, the people in it, the camera and the clock.
// The chapters tell it where to go and who stands where; it tells them what the player is near.

export type Tier = "high" | "mid" | "low";
/** Something that can be walked up to and used. */
export type Thing = { id: string; label: string; kind: "look" | "talk" | "go" | "use"; stand: V2; look: THREE.Vector3; reach?: number; use: () => void; quiet?: boolean; turn?: boolean };
export type Near = { thing: Thing; x: number; y: number } | null;

type Loaded = { file: PlaceFile; group: THREE.Group; floor: Floor; levels: THREE.Color[]; movers: Record<string, THREE.Object3D>; sway: { value: number }; snow: THREE.Object3D | null };
const files = new Map<string, Promise<PlaceFile>>();
/** Every spot the game sends somebody to must be one a body can stand on: ease those that touch a wall or a table out of it. */
function reachable(o: unknown, floor: Floor) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return; const q = o as Record<string, unknown>; for (const k of Object.keys(q)) { const at = q[k]; if ((k === "stand" || k === "talk") && Array.isArray(at) && at.length === 2) { const p = { x: at[0] as number, z: at[1] as number }; floor.settle(p); at[0] = p.x; at[1] = p.z; } else reachable(at, floor); }
}
export const fetchPlace = (n: string) => { let p = files.get(n); if (!p) { p = loadPlace(n); p.catch(() => files.delete(n)); files.set(n, p); } return p; };

export class Stage {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly mood = new Mood(); readonly eye = new Eye(); readonly input: Input; readonly prints = new Prints(this.mood); readonly glints = new Glints(this.mood); readonly puffs = new Puffs(this.mood); /** What lies under people's feet here. */ underfoot: "snow" | "dust" | "wet" | "floor" = "floor";
  place: Loaded | null = null; player: Person | null = null; people = new Map<string, Person>(); things: Thing[] = []; tier: Tier = "high"; paused = false; time = 0; frames = 0;
  /** Light groups the game has changed: name to brightness. */
  readonly levels: Record<string, number> = {};
  onNear: ((n: Near) => void) | null = null; onFrame: ((dt: number) => void) | null = null; onStep: ((e: StepEvent & { who: Person }) => void) | null = null; onArrive: ((what: string) => void) | null = null; onJump: (() => void) | null = null; onHop: ((who: Person, what: "up" | "down", hard: number) => void) | null = null; onHover: ((t: Thing | null, x: number, y: number) => void) | null = null;
  /** Keep the player out of the picture (title screens, scenes about somebody else). */ hidden = false; /** Metres a second. */ readonly speeds = { hush: 1.25, walk: 1.75, jog: 3.2, sprint: 5.6 }; /** Creep instead of jogging: somebody might hear. */ quiet = false; private raf = 0; private last = 0; private usual = .017; private route: V2[] = []; private then: (() => void) | null = null; private routeRun = false; private nearId = ""; private cube = Array.from({ length: 6 }, () => new THREE.Vector3()); private slow = 0; private ratio = 1; private ro: ResizeObserver; private dark = 0; private darkTo = 0; private hover: V2 | null = null; private stuck = 0;

  constructor(private host: HTMLElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: "high-performance", alpha: false })); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x0b0d14); r.info.autoReset = true;
    const c = r.domElement; c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none"; host.append(c); this.input = new Input(c); this.eye.cam.layers.enable(1); this.prints.mesh.layers.set(1); this.glints.mesh.layers.set(1); this.puffs.mesh.layers.set(1); this.prints.floor = this.high; this.scene.add(this.prints.mesh, this.glints.mesh, this.puffs.mesh); this.scene.matrixWorldAutoUpdate = true;
    const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, touch = matchMedia("(pointer: coarse)").matches; this.tier = mem <= 3 ? "low" : touch ? "mid" : "high"; this.ratio = Math.min(devicePixelRatio || 1, this.tier === "high" ? 2 : 1.5);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
    this.input.onLook = (x, y) => this.eye.turn(x, y); this.input.onZoom = (k) => this.eye.zoom(k); this.input.onTap = (x, y, d) => this.tap(x, y, d); this.input.onHover = (x, y) => { this.hover = [x, y]; }; this.input.onJump = () => { if (!this.eye.busy && this.player?.jump()) this.onJump?.(); };
    this.last = performance.now(); const loop = (now: number) => { this.raf = requestAnimationFrame(loop); const took = Math.min(.1, (now - this.last) / 1000); this.last = now; if (this.paused || document.hidden) return;
      // One slow frame must not throw everybody forward: time runs a little slow for it instead.
      this.usual += (took - this.usual) * .12; this.tick(Math.min(took, Math.max(.03, this.usual * 1.7))); }; this.raf = requestAnimationFrame(loop);
  }

  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.input.dispose(); this.clearPlace(); for (const p of this.people.values()) p.dispose(); this.player?.dispose(); this.pool?.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); }
  resize() { const w = Math.max(2, this.host.clientWidth), h = Math.max(2, this.host.clientHeight); this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.eye.cam.aspect = w / h; this.eye.cam.updateProjectionMatrix(); this.mood.u.uRes.value.set(w * this.ratio, h * this.ratio); }
  get size() { return { w: this.host.clientWidth, h: this.host.clientHeight }; }

  // ------------------------------------------------------------ places
  /** Open a place. Its people and things are the chapter's business. */
  async open(name: string, opts: { snow?: boolean; rain?: boolean } = {}) {
    const f = await fetchPlace(name), L: Lightmaps = { base: texture(`${name}-light`, false, false), glow: [], max: f.light.max, glowMax: f.light.glow }; for (let i = 0; i * 3 < f.light.glow.length; i++) L.glow.push(texture(`${name}-glow${i}`, false, false));
    const group = new THREE.Group(), sway = { value: 0 }, movers: Record<string, THREE.Object3D> = {}, info = f.info;
    for (const p of f.parts) {
      const mats = p.materials.map((k) => worldMaterial(k, this.mood, L, p.lit, sway, this.tier !== "low")), mesh = new THREE.Mesh(p.geometry, mats), box = new THREE.Group(); box.add(mesh); if (p.ink && this.tier !== "low") { const ink = inkLines(p.ink, this.mood); ink.layers.set(1); box.add(ink); }
      const m = p.name.startsWith("mover:") ? info.movers[p.name.slice(6)] : null; if (m) { box.position.set(...m.at); box.rotation.y = (m.ry * Math.PI) / 180; movers[p.name.slice(6)] = box; } else mesh.frustumCulled = false; group.add(box);
    }
    const S = info.sky; if (S) { this.mood.u.uFog.value.setRGB(...S.fog); this.mood.u.uFogAt.value.set(S.near, S.far); group.add(sky(this.mood, S.pic ? texture(`tex/${S.pic}`, false) : null, new THREE.Color(...(S.top ?? [.05, .08, .2])))); } else { this.mood.u.uFog.value.setRGB(.02, .02, .03); this.mood.u.uFogAt.value.set(30, 90); }
    const groups = Object.keys(info.groups); effects(info.fx.filter((x) => !x.on), groups, this.mood).forEach((o) => group.add(o)); for (const n in movers) { const own = info.fx.filter((x) => x.on === n); if (own.length) effects(own, groups, this.mood).forEach((o) => movers[n].add(o)); } const many = this.tier === "high" ? 1 : .55; let snow: THREE.Object3D | null = null;
    if (opts.snow ?? info.fx.some((x) => x.kind === "snowfall")) group.add((snow = weather("snow", this.mood, Math.round(1900 * many)))); if (opts.rain ?? info.fx.some((x) => x.kind === "rain")) group.add((snow = weather("rain", this.mood, Math.round(1500 * many)))); if (info.fx.some((x) => x.kind === "dust")) group.add(weather("dust", this.mood, Math.round(260 * many))); if (info.fx.some((x) => x.kind === "sparks")) group.add(weather("embers", this.mood, Math.round(160 * many)));
    await texturesReady(); await this.renderer.compileAsync(group, this.eye.cam, this.scene).catch(() => undefined);
    const floor = new Floor(info); reachable(info, floor); this.clearPlace(); this.scene.add(group); this.place = { file: f, group, floor, levels: groups.map(() => new THREE.Color()), movers, sway, snow }; for (const k of Object.keys(this.levels)) delete this.levels[k];
    this.prints.clear(); this.puffs.clear(); this.underfoot = info.wet ? "wet" : info.indoor ? "floor" : snow && info.fx.some((x) => x.kind === "snowfall") ? "snow" : "dust"; this.things = []; this.nearId = ""; const C = info.camera; this.eye.indoor = !!info.indoor; this.eye.top = info.ceiling ? info.ceiling - .22 : 99; this.eye.far = this.eye.dist = C?.dist ?? (info.indoor ? 2.7 : 3.4); this.eye.fov = C?.fov ?? 50; this.eye.pitch = C?.pitch ?? (info.indoor ? .2 : .13); this.lights(0);
  }
  private clearPlace() { const p = this.place; if (!p) return; this.scene.remove(p.group); p.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { for (const k of Array.isArray(m.material) ? m.material : [m.material]) k.dispose(); if (!p.file.parts.some((q) => q.geometry === m.geometry)) m.geometry.dispose(); } }); this.place = null; }

  async add(id: string, body: string, x: number, z: number, yaw: number, opts: { scale?: number; tint?: THREE.ColorRepresentation; solid?: boolean } = {}): Promise<Person> {
    const p = new Person(body, opts.scale ?? 1); p.floor = this.high; p.pos.set(x, this.high(x, z), z); p.yaw = yaw; this.people.get(id)?.dispose(); this.people.set(id, p); p.onStep = (e) => this.tread(p, e); this.scene.add(p.root); await p.load(this.mood, opts.tint); this.lit(p, true); return p;
  }
  /** A foot has come down: powder, dust or drops, by how fast they go. */
  private tread(p: Person, e: StepEvent) { const v = p.speed, k = v > 4.2 ? 1 : v > 2.2 ? .62 : this.underfoot === "snow" || this.underfoot === "wet" ? .24 : 0; if (k && p.seen && p.fade > .5 && this.tier !== "low" && (this.underfoot !== "floor" || v > 4.2)) this.puffs.kick(this.underfoot, e.x, p.pos.y, e.z, -Math.sin(p.yaw) * k, -Math.cos(p.yaw) * k, k, p.light.uCube.value[2]); this.onStep?.({ ...e, who: p }); }
  private bumped = 0;
  /** The player walks into somebody: both feel it. */
  private bumps(dt: number) { const p = this.player!; this.bumped = Math.max(0, this.bumped - dt); if (this.bumped || p.speed < .5 || p.airborne) return; const w = Math.hypot(p.want.x, p.want.z); if (w < 1) return; for (const q of this.people.values()) { const r = q.radius || q.soft; if (r <= 0 || q.fade < .5) continue; const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > r + .36 || (dx * p.want.x + dz * p.want.z) / (d * w) < .55) continue; const k = Math.min(1.5, .5 + w * .22); q.nudge(dx / d, dz / d, k, p.headAt(new THREE.Vector3())); p.nudge(-dx / d, -dz / d, k * .6); this.bumped = .9; return; } }
  /** Friends make way: whoever the player walks into steps aside. */
  private yield_(dt: number) {
    const p = this.player!, F = this.place!.floor; if (this.hidden || p.pose.sit) return; for (const q of this.people.values()) {
      if (!q.soft || q.fade < .5 || q.pose.sit) continue; const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz), room = q.soft + .28 - d; if (room <= 0 || Math.abs(q.pos.y - p.pos.y) > .6) continue;
      const ux = d > .02 ? dx / d : Math.cos(p.yaw), uz = d > .02 ? dz / d : -Math.sin(p.yaw), on = Math.hypot(p.want.x, p.want.z), own = Math.hypot(q.want.x, q.want.z) > .3, side = (on > .5 ? p.want.z * ux - p.want.x * uz : own ? q.want.x * uz - q.want.z * ux : 1) < 0 ? -1 : 1, k = Math.min(room, dt * Math.max(1.5, p.speed * .9)), turn = on > .5 || own ? .6 : 0;
      q.pos.x += (ux + uz * side * turn) * k; q.pos.z += (uz - ux * side * turn) * k; F.settle(q.pos, .22);
    }
  }
  /** The view turns freely, so friends end up in front of the lens: let the player be seen through them. */
  private unveil(dt: number) {
    const p = this.player!, c = this.eye.cam.position, dx = p.pos.x - c.x, dz = p.pos.z - c.z, L2 = dx * dx + dz * dz || 1, on = !this.hidden && !this.eye.busy; for (const q of this.people.values()) {
      let want = 1; if (on) { const x = q.pos.x - c.x, z = q.pos.z - c.z, t = (x * dx + z * dz) / L2; if (t > -.1 && t < .88 && c.y + (p.pos.y + 1.3 - c.y) * t < q.pos.y + q.height * q.scale + .1) want = .16 + .84 * ease(.26, .48, Math.abs(x * dz - z * dx) / Math.sqrt(L2)); }
      q.veil += (want - q.veil) * Math.min(1, dt * (want < q.veil ? 9 : 5));
    }
  }
  remove(id: string) { this.people.get(id)?.dispose(); this.people.delete(id); }
  /** Height of the ground at a point of the place that is open now. */
  readonly high = (x: number, z: number) => this.place?.floor.y(x, z) ?? 0;
  async cast(body: string, scale = 1): Promise<Person> { const p = new Person(body, scale); p.floor = this.high; this.scene.add(p.root); p.onStep = (e) => this.tread(p, e); await p.load(this.mood); p.onHop = (w, h) => { if (w === "down") this.eye.land(h); this.puffs.kick(this.underfoot, p.pos.x, p.pos.y, p.pos.z, 0, 0, w === "down" ? .55 + h * .4 : .4, p.light.uCube.value[2], w === "down"); this.onHop?.(p, w, h); }; this.player?.dispose(); this.player = p; return p; }
  private lit(p: Person, now = false) { if (!this.place) return; probeLight(this.place.file, this.place.levels, p.pos.x, p.pos.z, this.cube); if (now) for (let i = 0; i < 25; i++) p.shine(this.cube); else p.shine(this.cube); }

  // ------------------------------------------------------------ getting about
  /** Send the player somewhere; done runs on arrival. */
  go(to: V2, done?: () => void, run?: boolean) { const p = this.player, f = this.place?.floor; if (!p || !f) return; const way = f.path(p.pos.x, p.pos.z, to[0], to[1], f.extra); if (!way) { done?.(); return; } const far = way.reduce((s, w, i) => s + Math.hypot(w[0] - (i ? way[i - 1][0] : p.pos.x), w[1] - (i ? way[i - 1][1] : p.pos.z)), 0); this.route = way; this.bound = ""; this.then = done ?? null; this.routeRun = run ?? far > (this.place!.file.info.indoor ? 9 : 4); this.stuck = 0; }
  stop() { this.route = []; this.then = null; if (this.player) this.player.want.x = this.player.want.z = 0; }
  get walking() { return this.route.length > 0; }
  /** How a story scene moves the player's own body: said afresh every frame. */ led: { x: number; z: number } | null = null;
  /** Walk up to a thing, face it and use it. */
  approach(t: Thing) { if (this.walking && this.bound === t.id) return; this.go(t.stand, () => { const p = this.player; if (p && t.turn !== false) p.turnTo(t.look.x, t.look.z); t.use(); }); this.bound = this.walking ? t.id : ""; }
  /** What they are walking up to: asking for it twice must not start the walk again. */ private bound = "";
  private tap(x: number, y: number, double: boolean) {
    const t = this.pick(x, y); if (t) { this.approach(t); return; } const at = this.ground(x, y); if (at) { this.go(this.place!.floor.nearest(...at), undefined, double || undefined); this.marker(at); }
  }
  onMarker: ((at: V2) => void) | null = null; private marker(at: V2) { this.onMarker?.(at); }
  /** Where a point on the screen meets the floor. */
  ground(x: number, y: number): V2 | null { const { w, h } = this.size, v = new THREE.Vector3((x / w) * 2 - 1, 1 - (y / h) * 2, .5).unproject(this.eye.cam).sub(this.eye.cam.position).normalize(); if (v.y > -.02) return null; const t = ((this.player?.pos.y ?? 0) - this.eye.cam.position.y) / v.y; if (t > 45) return null; return [this.eye.cam.position.x + v.x * t, this.eye.cam.position.z + v.z * t]; }
  project(p: THREE.Vector3): { x: number; y: number; z: number } { const v = p.clone().project(this.eye.cam); return { x: v.x * .5 + .5, y: .5 - v.y * .5, z: v.z }; }
  /** The thing under a point on the screen, if any. */
  pick(x: number, y: number): Thing | null { const { w, h } = this.size; let best: Thing | null = null, d = 1; for (const t of this.things) { const s = this.project(t.look); if (s.z > 1) continue; const dist = this.eye.cam.position.distanceTo(t.look); if (dist > 22) continue; const r = Math.max(26, Math.min(90, (h * (t.kind === "talk" ? .62 : .42)) / dist)), q = Math.hypot(s.x * w - x, (s.y * h - y) * (t.kind === "talk" ? .55 : 1)) / r; if (q < d) { d = q; best = t; } } return best; }
  fadeTo(k: number) { this.darkTo = k; } get darkness() { return this.dark; }

  // ------------------------------------------------------------ every frame
  private lights(dt: number) { const P = this.place; if (!P) return; void dt; const names = Object.keys(P.file.info.groups); names.forEach((n, i) => { const g = P.file.info.groups[n], t = this.time; let k = this.levels[n] ?? g.level; if (g.flicker) k *= 1 + g.flicker * (Math.sin(t * 11.3 + i) * .35 + Math.sin(t * 17.9 + i * 3) * .25 + Math.sin(t * 5.1 + i * 7) * .4) * .5; P.levels[i].setRGB(g.color[0] * k, g.color[1] * k, g.color[2] * k); this.mood.u.uGlow.value[i].copy(P.levels[i]); }); for (let i = names.length; i < 9; i++) this.mood.u.uGlow.value[i].setRGB(0, 0, 0); }

  private view = new THREE.Frustum(); private vp = new THREE.Matrix4(); private ball = new THREE.Sphere();
  tick(dt: number) {
    this.time += dt; this.frames++; this.mood.u.uTime.value = this.time; this.dark = this.darkTo > this.dark ? Math.min(this.darkTo, this.dark + dt * 3.4) : Math.max(this.darkTo, this.dark - dt * 1.9); this.mood.u.uDark.value = ease(0, 1, this.dark); const P = this.place, p = this.player; this.lights(dt);
    if (P) { P.sway.value = this.time; const s = P.movers; for (const n in s) { const m = P.file.info.movers[n]; if (m.swing === "sign") s[n].rotation.x = Math.sin(this.time * 1.25) * .07 + Math.sin(this.time * .53) * .06; } }
    this.input.poll(dt);
    if (p && P) {
      const i = this.input.move, m = Math.hypot(i.x, i.y); p.want.x = this.led?.x ?? 0; p.want.z = this.led?.z ?? 0; this.led = null;
      if (m > .08) {
        this.route = []; this.then = null; const y = this.eye.yaw, fx = Math.sin(y), fz = Math.cos(y); let dx = fx * i.y - fz * i.x, dz = fz * i.y + fx * i.x; const l = Math.hypot(dx, dz); dx /= l; dz /= l; const G = this.speeds, slow = this.quiet || P.file.info.indoor, run = this.input.run; const v = run ? (slow ? G.jog : G.sprint) : this.quiet ? G.hush * Math.min(1, .35 + m * .7) : this.input.thumb && !slow && m > .66 ? G.jog : G.walk * Math.min(1, .3 + m * 1.1); p.want.x = dx * v; p.want.z = dz * v;
      } else {
        if (this.route.length) {
          const [tx, tz] = this.route[0], dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz), end = this.route.length === 1; const total = d + this.route.slice(1).reduce((s, w, k) => s + Math.hypot(w[0] - this.route[k][0], w[1] - this.route[k][1]), 0); this.stuck = p.speed < .25 ? this.stuck + dt : 0;
          if (d < (end ? .10 : p.speed > 2 ? .42 : .3) || (end && this.stuck > .8) || this.stuck > 2.2) { this.route.shift(); if (!this.route.length) { const f = this.then; this.then = null; f?.(); } } else { const v = Math.min(this.routeRun && !this.quiet ? this.speeds.jog : this.quiet ? this.speeds.hush : this.speeds.walk, Math.max(.5, Math.sqrt(11 * Math.max(0, total - .06)))); p.want.x = (dx / d) * v; p.want.z = (dz / d) * v; }
        }
      }
      P.floor.extra = [...this.people.values()].filter((q) => q.fade > .5 && q.radius > 0).map((q) => ({ x: q.pos.x, z: q.pos.z, r: q.radius })); p.glance = this.eye.busy ? null : this.eye.yaw; p.update(dt, (v) => P.floor.settle(v)); this.lit(p); this.bumps(dt); this.yield_(dt); if (p.skids && this.tier !== "low" && this.frames % 3 === 0 && this.underfoot !== "floor") this.puffs.kick(this.underfoot, p.pos.x + Math.sin(p.yaw) * .2, p.pos.y, p.pos.z + Math.cos(p.yaw) * .2, Math.sin(p.yaw) * .7, Math.cos(p.yaw) * .7, .5, p.light.uCube.value[2]);
    }
    let n = 0; for (const q of this.people.values()) {
      // Nobody is worked out while out of sight, and those far off move every second or fourth frame.
      n++; if (q.fade < .01 && !q.root.visible) continue; const c = this.eye.cam.position, d = Math.hypot(q.pos.x - c.x, q.pos.z - c.z), every = d > 30 || (!q.seen && d > 6) ? 4 : d > 15 ? 2 : 1; if ((this.frames + n) % every) continue;
      q.update(dt * every, q.bound && P ? (v) => P.floor.settle(v, .22) : undefined); if ((this.frames + n) % (3 * every) === 0) this.lit(q);
    }
    this.onFrame?.(dt); const cam = this.eye; if (p) { const { w, h } = this.size; cam.update(dt, { pos: p.pos, yaw: p.yaw, speed: p.speed, scale: p.scale, crouch: p.low, phase: p.moment, up: p.height0 }, P?.floor ?? null, w / h < 1.05 ? 1 : 0); this.unveil(dt); const close = cam.cam.position.distanceTo(new THREE.Vector3(p.pos.x, p.pos.y + 1.35 * p.scale, p.pos.z)); p.fade = this.hidden ? 0 : cam.busy ? Math.max(p.fade, .999) : ease(.45, 1.0, close); }
    this.nearest(); if (this.hover && this.onHover && this.frames % 4 === 0) { const t = this.input.enabled ? this.pick(...this.hover) : null; this.onHover(t, ...this.hover); this.renderer.domElement.style.cursor = t ? "pointer" : ""; }
    { const c = cam.cam; c.updateMatrixWorld(); this.view.setFromProjectionMatrix(this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const see = (q: Person) => { this.ball.center.set(q.root.position.x, q.root.position.y + .9, q.root.position.z); this.ball.radius = 1.7; q.detail(this.view.intersectsSphere(this.ball), c.position.distanceTo(this.ball.center)); }; for (const q of this.people.values()) see(q); if (this.player) see(this.player); }
    this.reflect(cam.cam); this.renderer.render(this.scene, cam.cam); this.pace(dt);
  }
  private nearest() {
    const p = this.player; if (!p || !this.onNear) return; let best: Thing | null = null, d = 1; if (this.input.enabled && !this.eye.busy) for (const t of this.things) { if (t.quiet) continue; const r = t.reach ?? (t.kind === "go" ? 1.5 : 1.7), dx = t.stand[0] - p.pos.x, dz = t.stand[1] - p.pos.z, q = Math.min(Math.hypot(dx, dz), Math.hypot(t.look.x - p.pos.x, t.look.z - p.pos.z)); if (q > r) continue; const facing = Math.abs(wrap(Math.atan2(t.look.x - p.pos.x, t.look.z - p.pos.z) - p.yaw)), score = q / r + facing * .22 - (t.id === this.nearId ? .12 : 0); if (score < d) { d = score; best = t; } }
    this.nearId = best?.id ?? ""; if (!best) return this.onNear(null); const s = this.project(best.look);
    // Something close behind the camera can still be used: its name waits at the foot of the picture.
    this.onNear(s.z > 1 ? { thing: best, x: .5, y: .86 } : { thing: best, x: s.x, y: s.y });
  }
  // ------------------------------------------------------------ wet ground
  private pool: THREE.WebGLRenderTarget | null = null; private under = new THREE.PerspectiveCamera();
  /** Before the picture itself: the same scene from below the ground, for puddles and wet stone to look up. Lines, prints and rain are left out. */
  private reflect(cam: THREE.PerspectiveCamera) {
    const wet = this.place?.file.info.wet; if (!wet || this.tier === "low") return; const { w, h } = this.size, tw = Math.min(768, Math.round(w * .6)), th = Math.max(2, Math.round((tw * h) / w));
    if (!this.pool) { this.pool = new THREE.WebGLRenderTarget(tw, th, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: true }); this.mood.u.uPool.value = this.pool.texture; } else if (this.pool.width !== tw || this.pool.height !== th) this.pool.setSize(tw, th);
    cam.updateMatrixWorld(); const v = this.under, p = cam.position, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    v.position.set(p.x, -p.y, p.z); v.up.set(-up.x, up.y, -up.z); v.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
    this.mood.u.uPoolAt.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // Cut away what lies under the ground: bend the near plane onto it.
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.01).applyMatrix4(v.matrixWorldInverse), c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), e = v.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const res = this.mood.u.uRes.value.clone(), dark = this.mood.u.uDark.value; this.mood.u.uRes.value.set(tw, th); this.mood.u.uDark.value = 0; this.mood.u.uWet.value = 0; this.mood.u.uPool.value = null; this.renderer.setRenderTarget(this.pool); this.renderer.clear(); this.renderer.render(this.scene, v); this.renderer.setRenderTarget(null); this.mood.u.uRes.value.copy(res); this.mood.u.uDark.value = dark; this.mood.u.uWet.value = wet; this.mood.u.uPool.value = this.pool.texture;
  }

  /** Give up sharpness, never smoothness: if frames come slowly, draw fewer pixels. */
  private pace(dt: number) { if (this.frames < 40) return; this.slow = damp(this.slow, dt > .024 ? 1 : dt < .0175 ? -1 : 0, .8, dt); if (this.slow > .55 && this.ratio > .62) { this.ratio = Math.max(.62, this.ratio * .86); this.slow = 0; this.resize(); } else if (this.slow < -.9 && this.ratio < Math.min(devicePixelRatio || 1, this.tier === "high" ? 2 : 1.5) * .98 && this.frames % 240 === 0) { this.ratio = Math.min(this.ratio * 1.08, Math.min(devicePixelRatio || 1, 2)); this.resize(); } }
}
export { PRINT };
