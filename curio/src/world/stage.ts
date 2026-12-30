import * as THREE from "three";
import { Beat } from "./beat";
import { Eye } from "./camera";
import { Drift, type Drifting } from "./drift";
import { effects, Glints, PRINT, Prints, Puffs } from "./fx";
import { Floor } from "./floor";
import { PIPE } from "./glsl";
import { Input } from "./input";
import { join, leaveTextures, Mood, picsOf, sky, texture, texturesReady, tilesOf, worldMaterial, type Joined, type Lightmaps } from "./paint";
import { LOOKS, OUTSIDE } from "./looks";
import { ease, leaveBodies, Person, wrap, type StepEvent } from "./person";
import { gauge, Picture, type Tier } from "./picture";
import { loadPlace, peek, probeLight, type PlaceFile, type V2 } from "./place";
import { dressing, Plants } from "./plants";
import { depthMaterial, firstMaterial, LAYER } from "./shadow";
import { skyOf, type Sky } from "./sky";
import { Cut, reach, watch } from "./squares";
import { Takeover } from "./ready";
import { early, leaveTools, lightLayers, Pics, tileFiles, Tiles, toolsReady, type Layers } from "./tiles";

// One stage runs all three chapters: it holds the place, the people in it, the camera and the clock.
// The chapters tell it where to go and who stands where; it tells them what the player is near.

/** Something that can be walked up to and used. */
export type Thing = { id: string; label: string; kind: "look" | "talk" | "go" | "use"; stand: V2; look: THREE.Vector3; reach?: number; use: () => void; quiet?: boolean; turn?: boolean };
export type Near = { thing: Thing; x: number; y: number } | null;

type Loaded = { file: PlaceFile; group: THREE.Group; floor: Floor; levels: THREE.Color[]; movers: Record<string, THREE.Object3D>; sway: { value: number }; drift: Drift; /** So cold that breath shows. */ cold: boolean; tiles: Tiles; lights: Layers; pics: Pics; materials: THREE.Material[]; sky: Sky | null; plants: Plants | null };
const files = new Map<string, Promise<PlaceFile>>();
/** Every spot the game sends somebody to must be one a body can stand on: ease those that touch a wall or a table out of it. */
function reachable(o: unknown, floor: Floor) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return; const q = o as Record<string, unknown>; for (const k of Object.keys(q)) { const at = q[k]; if ((k === "stand" || k === "talk") && Array.isArray(at) && at.length === 2) { const p = { x: at[0] as number, z: at[1] as number }; floor.settle(p); at[0] = p.x; at[1] = p.z; } else reachable(at, floor); }
}
export const fetchPlace = (n: string) => { let p = files.get(n); if (!p) { p = loadPlace(n); p.catch(() => files.delete(n)); files.set(n, p); } return p; };

export class Stage {
  /** What this machine can be asked for: settled first, everything else is made for it. */ readonly tier: Tier = gauge();
  /** Keeps time with the screen. */ readonly beat = new Beat(); readonly renderer: THREE.WebGLRenderer; readonly picture: Picture; readonly scene = new THREE.Scene(); readonly mood = new Mood(); readonly eye = new Eye(); readonly input: Input; readonly prints = new Prints(this.mood); readonly glints = new Glints(this.mood); readonly puffs = new Puffs(this.mood); /** What lies under people's feet here. */ underfoot: "snow" | "dust" | "wet" | "floor" = "floor";
  place: Loaded | null = null; player: Person | null = null; people = new Map<string, Person>(); things: Thing[] = []; paused = false; time = 0; frames = 0;
  /** Light groups the game has changed: name to brightness. */
  readonly levels: Record<string, number> = {};
  onNear: ((n: Near) => void) | null = null; onFrame: ((dt: number) => void) | null = null; onStep: ((e: StepEvent & { who: Person }) => void) | null = null; onArrive: ((what: string) => void) | null = null; onJump: (() => void) | null = null; onHop: ((who: Person, what: "up" | "down", hard: number) => void) | null = null; onHover: ((t: Thing | null, x: number, y: number) => void) | null = null;
  /** Keep the player out of the picture (title screens, scenes about somebody else). */ hidden = false; /** Metres a second. */ readonly speeds = { hush: 1.25, walk: 1.75, jog: 3.2, sprint: 5.6 }; /** Creep instead of jogging: somebody might hear. */ quiet = false; private raf = 0; private last = 0; private usual = .017; private route: V2[] = []; private then: (() => void) | null = null; private routeRun = false; private nearId = ""; private cube = Array.from({ length: 6 }, () => new THREE.Vector3()); /** How light it is where the player stands, and how bright the changing lights are together. */ private lum = .3; private sum = 0; private ro: ResizeObserver; private dark = 0; private darkTo = 0; private hover: V2 | null = null; private stuck = 0;

  constructor(private host: HTMLElement) {
    const low = this.tier === "low", r = (this.renderer = new THREE.WebGLRenderer({ antialias: low, stencil: low, depth: low, powerPreference: "high-performance", alpha: false })); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; this.picture = new Picture(r, this.scene, this.mood, this.tier, this.beat);
    const c = r.domElement; c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none"; host.append(c); this.input = new Input(c); this.eye.cam.layers.enable(1); this.prints.mesh.layers.set(1); this.glints.mesh.layers.set(1); this.puffs.mesh.layers.set(1); this.prints.floor = this.high; this.scene.add(this.prints.mesh, this.glints.mesh, this.puffs.mesh); this.scene.matrixWorldAutoUpdate = true; this.scene.onBeforeRender = (_r, _s, cam) => watch(cam);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize(); this.take = new Takeover(r); void this.take.during(Promise.all([this.picture.ready(), toolsReady(r)]));
    this.input.onLook = (x, y) => this.eye.turn(x, y); this.input.onZoom = (k) => this.eye.zoom(k); this.input.onTap = (x, y, d) => this.tap(x, y, d); this.input.onHover = (x, y) => { this.hover = [x, y]; }; this.input.onJump = () => { if (!this.eye.busy && this.player?.jump()) this.onJump?.(); };
    this.last = performance.now(); const loop = (now: number) => { this.raf = requestAnimationFrame(loop); if (!this.beat.due(now)) return; const took = Math.min(.1, (now - this.last) / 1000); this.last = now; if (this.paused || document.hidden) return;
      // One slow frame must not throw everybody forward: time runs a little slow for it instead.
      this.usual += (took - this.usual) * .12; const start = performance.now(); this.tick(Math.min(took, Math.max(.03, this.usual * 1.7))); this.picture.work += (performance.now() - start - this.picture.work) * .08; }; this.raf = requestAnimationFrame(loop);
  }

  /** Closed. What is still on its way for this world is not wanted any more. */ private gone = false;
  /**
   * Close the world. Models, places and pictures are kept in memory for the next visit, but each of them has a thread to every world it was drawn in:
   * unless those are cut, a closed world stays on the graphics card for good. Giving up the context then frees the card at once and not some time later.
   */
  dispose() {
    this.gone = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.input.dispose(); this.clearPlace(); for (const p of this.people.values()) p.dispose(); this.player?.dispose(); this.picture.dispose();
    for (const f of files.values()) f.then((q) => q.parts.forEach((p) => { p.geometry.dispose(); (p.sets as Joined | undefined)?.plain.dispose(); }), () => undefined); leaveBodies(); leaveTextures(); leaveTools(); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
  /** The picture may reach beyond the 16:9 stage it belongs to: then the camera sees more, and what it sees inside the stage stays the same. */
  resize() { const w = Math.max(2, this.host.clientWidth), h = Math.max(2, this.host.clientHeight), inner = this.host.closest(".stage")?.clientHeight; this.eye.tall = inner ? h / inner : 0; this.eye.cam.aspect = w / h; this.eye.cam.updateProjectionMatrix(); this.size = { w, h }; this.picture.resize(w, h); }
  /** How large the picture is on the page. */ size = { w: 2, h: 2 };

  // ------------------------------------------------------------ places
  /** The pictures a place is painted and lit with, and how large this machine wants its surfaces. */
  private async needs(name: string, f: Pick<PlaceFile, "info" | "light">, kinds: string[]) {
    const n = Math.ceil(f.light.glow.length / 3), grown = await dressing(f); return { tiles: [...new Set([...tilesOf(kinds), ...grown.tiles])], size: PIPE.fine ? 1024 : 512, pics: [...new Set([...picsOf(kinds), ...grown.pics, ...(kinds.some((k) => k.startsWith("room:out")) ? (OUTSIDE[name] ?? []).slice(1) as string[] : [])])], lights: [`${name}-light`, ...Array.from({ length: n }, (_, i) => `${name}-glow${i}`), ...(f.light.dir ? [`${name}-dir`, ...(n ? [`${name}-gdir`] : [])] : [])] };
  }
  private fetched = new Set<string>();
  /** Fetch a place before anybody goes there, with what the line has to spare: going in then takes a moment and not a download. */
  async ahead(name: string) {
    if (this.fetched.has(name) || files.has(name) || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; this.fetched.add(name);
    try {
      const { head } = await peek(name, true), need = await this.needs(name, { info: head.place, light: head.light }, (head.parts as { groups: [string][] }[]).flatMap((p) => p.groups.map((g) => g[0])));
      const list = [...need.lights, ...tileFiles(need.tiles, need.size), ...need.pics.map((n) => `tex/${n}`)]; for (let i = 0; i < list.length && this.renderer.domElement.isConnected; i += 4) await Promise.all(list.slice(i, i + 4).map(early));
    } catch { this.fetched.delete(name); }
  }
  /** Told when a place takes so long that the player should see that something is happening. */
  onWait: ((on: boolean) => void) | null = null;

  /** Open a place. Its people and things are the chapter's business. */
  async open(name: string, opts: { snow?: boolean; rain?: boolean } = {}) {
    const f = await fetchPlace(name), info = f.info, rich = this.tier === "high", low = this.tier === "low", need = await this.needs(name, f, f.parts.flatMap((p) => p.materials)); if (this.gone) return;
    // The pictures come in while the place is put together and its shaders are prepared: all of it side by side.
    const tiles = Tiles.make(this.renderer, need.tiles, need.size), pictures = Pics.make(this.renderer, need.pics, low), lights = lightLayers(this.renderer, need.lights, rich ? f.light.size : Math.min(1024, f.light.size)), full = Promise.all([tiles.ready, pictures.ready, lights.ready]); full.catch(() => undefined); const L: Lightmaps = { layers: lights.texture, max: f.light.max, glowMax: f.light.glow, dir: !!f.light.dir }; pictures.outside = OUTSIDE[name];
    const group = new THREE.Group(), sway = { value: 0 }, movers: Record<string, THREE.Object3D> = {}, all = new THREE.Box3();
    // One material for each kind of paint and one for each kind of depth, shared by every part of the place.
    const paints = new Map<string, THREE.ShaderMaterial>(), firsts = [firstMaterial()], darks = [depthMaterial(), depthMaterial({ pics: pictures.layers.texture, sway }), depthMaterial({ wind: true, sway })];
    for (const p of f.parts) {
      const m = p.name.startsWith("mover:") ? info.movers[p.name.slice(6)] : null, box = new THREE.Group(), { traits, plain, field, runs, bare } = join(p, tiles, pictures, !low), mesh = new Cut(p.geometry, traits.map((t) => { const k = `${p.lit} ${t.key}`; let w = paints.get(k); if (!w) paints.set(k, (w = worldMaterial(t, this.mood, L, p.lit, sway, tiles, pictures))); return w; }), field, runs); mesh.layers.enable(LAYER.look); mesh.frustumCulled = !!m; box.add(mesh);
      if (!low) {
        // The same shape twice more without paint: first of all in the picture, so nothing hidden is painted, and for depth pictures.
        const first = new Cut(plain, firsts, field, bare), dark = new Cut(plain, darks, field, bare); first.renderOrder = -20; first.layers.set(1); dark.layers.set(LAYER.depth); dark.layers.enable(m?.ghost ? LAYER.caster : LAYER.still); first.frustumCulled = dark.frustumCulled = !!m; box.add(first, dark);
      }
      if (m) { box.position.set(...m.at); box.rotation.y = (m.ry * Math.PI) / 180; movers[p.name.slice(6)] = box; } else { if (!p.geometry.boundingBox) p.geometry.computeBoundingBox(); all.union(p.geometry.boundingBox!); } group.add(box);
    }
    const plants = await Plants.make(f, this.mood, tiles, pictures, this.tier); if (this.gone) return; if (plants) { group.add(plants.group); for (const p of info.plants ?? []) if (p.near) all.expandByPoint(new THREE.Vector3(p.at[0], p.at[1] + p.s[1] * 9, p.at[2])); }
    const S = info.sky, heaven = skyOf(this.renderer, this.mood, info, rich); if (S) { const F = LOOKS[name]?.fog; this.mood.u.uFog.value.setRGB(...(F?.color ?? S.fog)); this.mood.u.uFogAt.value.set(F?.near ?? S.near, F?.far ?? S.far); const dome = heaven?.dome ?? sky(this.mood, S.pic ? texture(`tex/${S.pic}`, false) : null, new THREE.Color(...(S.top ?? [.05, .08, .2]))); dome.layers.enable(LAYER.look); group.add(dome); } else { this.mood.u.uFog.value.setRGB(.02, .02, .03); this.mood.u.uFogAt.value.set(30, 90); }
    const groups = Object.keys(info.groups); effects(info.fx.filter((x) => !x.on), groups, this.mood).forEach((o) => group.add(o)); for (const n in movers) { const own = info.fx.filter((x) => x.on === n); if (own.length) effects(own, groups, this.mood).forEach((o) => movers[n].add(o)); } 
    const Q = LOOKS[name] ?? {}, has = (k: string) => info.fx.some((x) => x.kind === k), snow = opts.snow ?? has("snowfall"), rain = opts.rain ?? has("rain"), kinds2: Drifting[] = [...(snow ? ["snow", "powder"] as const : []), ...(rain ? ["rain", ...(low ? [] : ["splash"] as const)] as const : []), ...(has("dust") && !rain && !snow ? ["dust"] as const : []), ...(has("sparks") ? ["sparks"] as const : [])];
    const drift = new Drift(this.mood, { kinds: kinds2, flies: Q.flies, leaves: Q.leaves, lamps: Q.moths ? (info.lamps ?? []).filter((l) => (l.kind === "point" || l.kind === "spot") && l.at[1] > 1.3 && l.at[1] < 8 && l.size < .4).slice(0, 16).map((l) => l.at) : undefined }, { high: 1, mid: .5, low: .35 }[this.tier]); group.add(drift.group);
    const floor = new Floor(info, f.solid), leaves = f.parts.flatMap((p) => { const o = movers[p.name.slice(6)]; if (!p.name.startsWith("mover:") || !o) return []; if (!p.geometry.boundingBox) p.geometry.computeBoundingBox(); const { min, max } = p.geometry.boundingBox!, s = [max.x - min.x, max.y - min.y, max.z - min.z].sort((a, b) => b - a); return s[0] > .7 && s[1] > .3 && s[1] < 3 ? [{ o, on: true, inv: new THREE.Matrix4(), m: [] as ArrayLike<number>, lo: min.toArray(), hi: max.toArray() }] : []; }); floor.leaves = leaves; reachable(info, floor);
    // What the chapter itself has put into the world (a torch, fireworks) waits there unseen: ready now, or the first time it shows everything stops for a fifth of a second.
    await this.take.during(Promise.all([full, texturesReady(), ...[group, this.scene].map((o) => this.renderer.compileAsync(o, this.eye.cam, this.scene).catch(() => undefined)), this.picture.ready(), heaven?.open()])); if (this.gone) return;
    heaven?.start(this.time); this.leaves = leaves; this.clearPlace(); this.scene.add(group); this.place = { file: f, group, floor, levels: groups.map(() => new THREE.Color()), movers, sway, drift, cold: !!Q.cold, tiles, lights, pics: pictures, materials: [...paints.values(), ...firsts, ...darks], sky: heaven, plants }; this.picture.open(info, all); this.picture.first = (r, scene, box, bounds) => drift.look(r, scene, box, bounds, rich ? 1024 : 512); for (const k of Object.keys(this.levels)) delete this.levels[k];
    this.prints.clear(); this.puffs.clear(); this.underfoot = info.wet && !info.puddles ? "wet" : info.indoor ? "floor" : has("snowfall") ? "snow" : "dust"; this.things = []; this.nearId = ""; const C = info.camera; this.eye.indoor = !!info.indoor; this.eye.top = info.ceiling ? info.ceiling - .22 : 99; this.eye.far = this.eye.dist = C?.dist ?? (info.indoor ? 2.7 : 3.4); this.eye.fov = C?.fov ?? 50; this.eye.pitch = C?.pitch ?? (info.indoor ? .2 : .13); this.lights(0); this.show(0);
  }
  /** Draw what the camera sees. The first picture of a place, which has the most to prepare, is drawn while the screen is still dark. */
  private show(dt: number) { if (!this.place) return; const cam = this.eye, p = this.player; this.place?.sky?.tick(this.time, dt, (2 * Math.tan((cam.cam.fov * Math.PI) / 360)) / this.mood.u.uRes.value.y); this.picture.draw({ cam: cam.cam, dt, at: p?.pos ?? cam.cam.position.clone().setY(0), floor: this.place?.floor ?? null, lum: this.lum, sum: this.sum, aim: cam.aim, cuts: cam.cuts, people: this.all(), glass: this.unseen() }); }
  /** People nobody can see, as far as they are in the picture. */
  private all() { return this.player ? [this.player, ...this.people.values()] : [...this.people.values()]; }
  private unseen() { return this.all().filter((p) => p.seen && p.root.visible && p.light.uGhost.value > .01 && p.fade > .02); }
  /** Shaders take a moment to prepare the first time: before people and things appear, not while. */
  prepare(o: THREE.Object3D) { return this.gone ? undefined : this.take.during(this.renderer.compileAsync(o, this.eye.cam, this.scene).then(() => undefined, () => undefined)); }
  private casts = 0; private take: Takeover;
  /** Nobody is drawn before their shaders are ready, or the browser stops and waits for them. */
  private async dress(p: Person, tint?: THREE.ColorRepresentation) { p.waits = true; await p.load(this.mood, tint); if (this.gone) return; for (const t of p.paints) this.renderer.initTexture(t); await Promise.all([true, false].map((thin) => { p.seeThrough(thin); return this.prepare(p.root); })); p.waits = false; p.root.visible = p.fade > .01; }
  private clearPlace() { const p = this.place; if (!p) return; this.scene.remove(p.group); p.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { if (!Array.isArray(m.material)) m.material.dispose(); if (!p.file.parts.some((q) => q.geometry === m.geometry || (q.sets as Joined | undefined)?.plain === m.geometry)) m.geometry.dispose(); } }); for (const k of p.materials) k.dispose(); p.tiles.dispose(); p.lights.dispose(); p.pics.dispose(); p.sky?.dispose(); p.plants?.dispose(); p.drift.dispose(); this.picture.first = null; this.place = null; }

  async add(id: string, body: string, x: number, z: number, yaw: number, opts: { scale?: number; tint?: THREE.ColorRepresentation; solid?: boolean } = {}): Promise<Person> {
    const p = new Person(body, opts.scale ?? 1); p.floor = this.high; p.pos.set(x, this.high(x, z), z); p.yaw = yaw; this.people.get(id)?.dispose(); this.people.set(id, p); p.onStep = (e) => this.tread(p, e); this.scene.add(p.root); await this.dress(p, opts.tint); this.lit(p, 0, true); return p;
  }
  /** A foot has come down: powder, dust or drops, by how fast they go. */
  /** What lies at one spot: a puddle on dry ground is wet too. */
  private under(x: number, z: number) { const P = this.place?.file.info.puddles; return P?.some((o) => Math.hypot(x - o[0], (z - o[1]) * 1.3) < o[2] * .85) ? "wet" : this.underfoot; }
  private tread(p: Person, e: StepEvent) { const under = this.under(e.x, e.z), v = p.speed, k = v > 4.2 ? 1 : v > 2.2 ? .62 : under === "snow" || under === "wet" ? .24 : 0; if (k && p.seen && p.fade > .5 && this.tier !== "low" && (under !== "floor" || v > 4.2)) this.puffs.kick(under, e.x, p.pos.y, e.z, -Math.sin(p.yaw) * k, -Math.cos(p.yaw) * k, k, p.light.uCube.value[2]); this.onStep?.({ ...e, who: p }); }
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
  private cuts = 0;
  /**
   * The view turns freely, so friends end up in front of the lens, and in a talk before the one it looks at: they leave the picture for as long as they stand there.
   * They are there or they are out of the way, nothing between: somebody half there looks like the man this story is about. Only whoever the player could talk to right now
   * stays as a faint shape. After a cut it holds from the first picture.
   */
  private unveil(dt: number) {
    const jump = this.cuts !== this.eye.cuts, near = this.nearId ? this.things.find((t) => t.id === this.nearId)?.look : undefined; this.cuts = this.eye.cuts;
    const p = this.player!, c = this.eye.cam.position, dx = p.pos.x - c.x, dz = p.pos.z - c.z, L2 = dx * dx + dz * dz || 1, on = !this.hidden && !this.eye.busy, aim = this.eye.aim, ax = aim ? aim.x - c.x : 0, az = aim ? aim.z - c.z : 0, A = Math.hypot(ax, az); for (const q of this.people.values()) {
      let open = 1; if (aim && A > .3 && A < 5) { const x = q.pos.x - c.x, z = q.pos.z - c.z, t = (x * ax + z * az) / (A * A), tall = q.pos.y + q.height * q.scale + .1; if (Math.hypot(q.pos.x - aim.x, q.pos.z - aim.z) > .4) { if (t > 0 && t < .92 && c.y + (aim.y - c.y) * t < tall) open = ease(.18, .32, Math.abs(x * az - z * ax) / A); if (c.y < tall) open = Math.min(open, ease(.45, .72, Math.hypot(x, z))); } }
      if (on) { const x = q.pos.x - c.x, z = q.pos.z - c.z, t = (x * dx + z * dz) / L2; if (t > -.1 && t < .88 && c.y + (p.pos.y + 1.3 - c.y) * t < q.pos.y + q.height * q.scale + .1) open = Math.min(open, ease(.26, .48, Math.abs(x * dz - z * dx) / Math.sqrt(L2))); if (c.y < q.pos.y + q.height * q.scale + .12) open = Math.min(open, ease(.34, .68, Math.hypot(x, z))); /* beside the lens a face would fill the picture */ }
      const want = open > (jump ? .5 : q.veil > .5 ? .35 : .65) ? 1 : on && near && Math.hypot(q.pos.x - near.x, q.pos.z - near.z) < .5 ? .16 : 0; q.veil = jump ? want : q.veil + (want - q.veil) * Math.min(1, dt * (want < q.veil ? 9 : 5) * (on ? 1 : 1.7));
    }
  }
  remove(id: string) { this.people.get(id)?.dispose(); this.people.delete(id); }
  /** Height of the ground at a point of the place that is open now. */
  readonly high = (x: number, z: number) => this.place?.floor.y(x, z) ?? 0;
  /** Who the player is. The last one asked for stays, whoever is ready first. */
  async cast(body: string, scale = 1): Promise<Person> { const my = ++this.casts; if (this.player?.name === body && this.player.scale === scale) return this.player; const p = new Person(body, scale); p.floor = this.high; this.scene.add(p.root); p.onStep = (e) => this.tread(p, e); await this.dress(p); if (my !== this.casts || this.gone) { p.dispose(); return p; } p.onHop = (w, h) => { if (w === "down") this.eye.land(h); this.puffs.kick(this.under(p.pos.x, p.pos.z), p.pos.x, p.pos.y, p.pos.z, 0, 0, w === "down" ? .55 + h * .4 : .4, p.light.uCube.value[2], w === "down"); this.onHop?.(p, w, h); }; this.player?.dispose(); this.player = p; return p; }
  private lit(p: Person, dt: number, now = false) { if (!this.place) return; probeLight(this.place.file, this.place.levels, p.pos.x, p.pos.z, this.cube); for (const q of this.cube) q.add(this.mood.u.uFill.value); const L = this.picture.lit; L.floor = this.place.floor; p.shine(this.cube, L, dt, now); }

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
  /** Dark at once, for when another screen covers this one: the next time it shows, nothing old flashes up. */ blackout() { this.dark = this.darkTo = 1; this.mood.u.uDark.value = 1; if (this.place) this.show(0); }
  /** A place has come out of the dark. */ onReady: (() => void) | null = null;

  // ------------------------------------------------------------ every frame
  private lights(dt: number) { const P = this.place; if (!P) return; void dt; const names = Object.keys(P.file.info.groups); this.sum = 0; this.mood.u.uDay.value = P.file.info.groups.day ? Math.min(1, this.levels.day ?? P.file.info.groups.day.level) : 0; names.forEach((n, i) => { const g = P.file.info.groups[n], t = this.time; let k = this.levels[n] ?? g.level; this.sum += k * (g.color[0] * .3 + g.color[1] * .5 + g.color[2] * .2); if (g.flicker) k *= 1 + g.flicker * (Math.sin(t * 11.3 + i) * .35 + Math.sin(t * 17.9 + i * 3) * .25 + Math.sin(t * 5.1 + i * 7) * .4) * .5; P.levels[i].setRGB(g.color[0] * k, g.color[1] * k, g.color[2] * k); this.mood.u.uGlow.value[i].copy(P.levels[i]); }); for (let i = names.length; i < 9; i++) this.mood.u.uGlow.value[i].setRGB(0, 0, 0); }

  /** Doors and cars that the camera has to mind (see Floor.leaves). */ private leaves: { o: THREE.Object3D; on: boolean; inv: THREE.Matrix4; m: ArrayLike<number> }[] = [];
  private brow = new THREE.Vector3(); private view = new THREE.Frustum(); private vp = new THREE.Matrix4(); private ball = new THREE.Sphere();
  tick(dt: number) {
    this.time += dt; this.frames++; this.mood.u.uTime.value = this.time; this.dark = this.darkTo > this.dark ? Math.min(this.darkTo, this.dark + dt * 3.4) : Math.max(this.darkTo, this.dark - dt * 1.9); this.mood.u.uDark.value = ease(0, 1, this.dark); const P = this.place, p = this.player; this.lights(dt);
    if (P) { P.sway.value = this.time; P.plants?.tick(this.time, P.levels); const s = P.movers; for (const n in s) { const m = P.file.info.movers[n]; if (m.swing === "sign") s[n].rotation.x = Math.sin(this.time * 1.25) * .07 + Math.sin(this.time * .53) * .06; } }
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
      P.floor.extra = [...this.people.values()].filter((q) => q.fade > .5 && q.radius > 0).map((q) => ({ x: q.pos.x, z: q.pos.z, r: q.radius })); p.glance = this.eye.busy ? null : this.eye.yaw; p.update(dt, (v) => P.floor.settle(v)); this.lit(p, dt); this.lum = this.cube.reduce((a, q) => a + q.x * .3 + q.y * .5 + q.z * .2, 0) / 6; { const h = this.mood.near.uHere.value; h.set(0, 0, 0); for (const q of this.cube) h.addScaledVector(q, 1 / 6); } this.bumps(dt); this.yield_(dt); if (p.skids && this.tier !== "low" && this.frames % 3 === 0 && this.underfoot !== "floor") this.puffs.kick(this.underfoot, p.pos.x + Math.sin(p.yaw) * .2, p.pos.y, p.pos.z + Math.cos(p.yaw) * .2, Math.sin(p.yaw) * .7, Math.cos(p.yaw) * .7, .5, p.light.uCube.value[2]);
    }
    let n = 0; const K = this.picture.strain, far = [30, 16, 12, 10][K], mid = [15, 8, 6, 5][K]; for (const q of this.people.values()) {
      // Nobody is worked out while out of sight, and those far off move every second or fourth frame.
      n++; if (q.fade < .01 && !q.root.visible) continue; const c = this.eye.cam.position, d = Math.hypot(q.pos.x - c.x, q.pos.z - c.z), every = d > far || (!q.seen && d > 6) ? 4 : d > mid ? 2 : 1; if ((this.frames + n) % every) continue;
      q.update(dt * every, q.bound && P ? (v) => P.floor.settle(v, .22) : undefined); if ((this.frames + n) % (3 * every) === 0) this.lit(q, dt * 3 * every);
    }
    this.onFrame?.(dt); for (const l of this.leaves) { l.on = l.o.visible; if (!l.on) continue; l.o.updateWorldMatrix(true, false); l.m = l.inv.copy(l.o.matrixWorld).invert().elements; }
    const cam = this.eye; if (p) { const { w, h } = this.size; cam.update(dt, { pos: p.pos, yaw: p.yaw, speed: p.speed, scale: p.scale, crouch: p.low, phase: p.moment, up: p.height0 }, P?.floor ?? null, w / h < 1.05 ? 1 : 0); this.unveil(dt); const close = cam.cam.position.distanceTo(p.headAt(this.brow)); p.fade = this.hidden ? 0 : cam.busy ? Math.max(p.fade, .999) : ease(.34, .7, close); }
    this.nearest(); if (this.hover && this.onHover && this.frames % 4 === 0) { const t = this.input.enabled ? this.pick(...this.hover) : null; this.onHover(t, ...this.hover); this.renderer.domElement.style.cursor = t ? "pointer" : ""; }
    { const c = cam.cam; c.updateMatrixWorld(); this.view.setFromProjectionMatrix(this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const far = reach(c, this.picture.rows), see = (q: Person) => { this.ball.center.set(q.root.position.x, q.root.position.y + .9, q.root.position.z); this.ball.radius = 1.7; q.detail(this.view.intersectsSphere(this.ball), c.position.distanceTo(this.ball.center), far); }; for (const q of this.people.values()) see(q); if (this.player) see(this.player); }
    this.breaths(dt); this.show(dt);
  }
  /** A puff of exhaust from a car that starts. fx, fz: where the pipe points. */
  fume(x: number, y: number, z: number, fx: number, fz: number, hard: number) { const l = this.player?.light.uCube.value[2]; if (l && this.tier !== "low") this.puffs.breathe(new THREE.Vector3(x, y, z), fx, fz, hard, l); }
  /** In the cold breath shows: one every few seconds, quick and heavy after a run, and little ones with the words. */
  private breaths(dt: number) {
    if (!this.place?.cold || this.tier === "low") return; const c = this.eye.cam.position, m = this.mouth, w = this.way; for (const p of this.player ? [this.player, ...this.people.values()] : this.people.values()) {
      const L = p.lungs; L.hard += (Math.max(0, Math.min(1, (p.speed - 1.6) / 3.2)) - L.hard) * Math.min(1, dt * (p.speed > 2 ? .35 : .12)); L.t += dt * (p.talking ? 1.5 : 1); const long = 3.7 - 2.5 * L.hard, out = p.talking ? .9 : .62; if (L.t > long) { L.t = 0; L.n = 0; }
      if (L.t > out || !p.seen || p.fade < .9 || p.veil < .9 || p.light.uGhost.value > 0 || L.t < L.n * .075) continue; L.n++; p.mouthAt(m, w); if (m.distanceToSquared(c) > 200) continue; this.puffs.breathe(m, w.x, w.z, L.hard, p.light.uCube.value[2], Math.sin(p.yaw) * p.speed * .9, Math.cos(p.yaw) * p.speed * .9);
    }
  }
  private mouth = new THREE.Vector3(); private way = new THREE.Vector3();
  private nearest() {
    const p = this.player; if (!p || !this.onNear) return; let best: Thing | null = null, d = 1; if (this.input.enabled && !this.eye.busy) for (const t of this.things) { if (t.quiet) continue; const r = t.reach ?? (t.kind === "go" ? 1.5 : 1.7), dx = t.stand[0] - p.pos.x, dz = t.stand[1] - p.pos.z, q = Math.min(Math.hypot(dx, dz), Math.hypot(t.look.x - p.pos.x, t.look.z - p.pos.z)); if (q > r) continue; const facing = Math.abs(wrap(Math.atan2(t.look.x - p.pos.x, t.look.z - p.pos.z) - p.yaw)), score = q / r + facing * .22 - (t.id === this.nearId ? .12 : 0); if (score < d) { d = score; best = t; } }
    this.nearId = best?.id ?? ""; if (!best) return this.onNear(null); const s = this.project(best.look);
    // Something close behind the camera can still be used: its name waits at the foot of the picture.
    this.onNear(s.z > 1 ? { thing: best, x: .5, y: .86 } : { thing: best, x: s.x, y: s.y });
  }
}
export { PRINT };
export type { Tier };
