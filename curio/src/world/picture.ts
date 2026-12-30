import * as THREE from "three";
import { Around } from "./around";
import { Beat } from "./beat";
import { Film, PLAIN_GRADE, type Grade } from "./film";
import type { Floor } from "./floor";
import { HALOS, PIPE } from "./glsl";
import { LOOKS } from "./looks";
import type { Mood } from "./paint";
import type { Person } from "./person";
import type { PlaceInfo, V3 } from "./place";
import { LAYER, Shadows, Still, type Lamp } from "./shadow";
import type { Lit } from "./skin";
import { frame, type Pane } from "./squares";

// One frame, from start to finish: shadows of people, the world upside down for puddles, a quick depth picture
// for contact shading and light in the air, then the world itself in linear light, then the film (film.ts).
// It watches how long the graphics card takes and gives up the dearest things first when that is too long.

export type Tier = "high" | "mid" | "low";

/** Old graphics chips built into the processor. On them the pipeline made for phones, in full sharpness, looks better than the large one in a blur. */
const WEAK = /Intel.*(HD|UHD) Graphics|Intel.*GMA|Microsoft Basic|SwiftShader|llvmpipe/i;
/** What was learned about this computer on the last visit: "1" the light pipeline serves it better, "0" it has plenty to spare for the large one. */
const LIGHTER = "curio-picture-lighter", learn = (v: "0" | "1") => { try { localStorage.setItem(LIGHTER, v); } catch { /* private window */ } };

const COARSE = () => matchMedia("(pointer: coarse)").matches;

let card: { ok: boolean; hdr: boolean; weak: boolean } | null = null;
/** What the graphics card can do. Asked once for as long as the page lives: every time takes a tenth of a second. */
export function tryCard() {
  if (card) return card; card = { ok: false, hdr: false, weak: false };
  try { const g = document.createElement("canvas").getContext("webgl2"); if (g) { const x = g.getExtension("WEBGL_debug_renderer_info"); card = { ok: true, hdr: !!g.getExtension("EXT_color_buffer_float"), weak: WEAK.test(String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER))) }; g.getExtension("WEBGL_lose_context")?.loseContext(); } } catch { /* no WebGL2: the page says so itself */ }
  return card;
}
/** What this machine can be asked for. Settled before anything is made, because every material is written for it. */
export function gauge(): Tier {
  const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, touch = COARSE(), ask = new URLSearchParams(location.search).get("look"), { hdr } = tryCard(); let { weak } = tryCard();
  try { const k = localStorage.getItem(LIGHTER); if (k) weak = k === "1"; } catch { /* private window */ }
  const t: Tier = !hdr ? "low" : ask === "low" || ask === "mid" || ask === "high" ? ask : mem <= 3 ? "low" : touch || weak ? "mid" : "high"; PIPE.direct = t === "low"; PIPE.cast = t !== "low"; PIPE.live = t === "high"; PIPE.fine = t === "high" && mem >= 8; return t;
}

/** What is given up, step by step, when a machine cannot keep up: a little sharpness first, then the extras nobody misses while playing. */
type Level = { size: number; seen?: 0; sunk?: 0; streak?: 0; ao?: 0; air?: 0 };
const LEVELS: Record<Tier, Level[]> = {
  high: [{ size: 1 }, { size: .86 }, { size: .74 }, { size: .70, seen: 0 }, { size: .62, seen: 0, streak: 0 }, { size: .56, seen: 0, streak: 0, sunk: 0 }, { size: .5, seen: 0, streak: 0, sunk: 0, ao: 0 }, { size: .42, seen: 0, streak: 0, sunk: 0, ao: 0, air: 0 }],
  mid: [{ size: 1 }, { size: .85 }, { size: .72 }, { size: .6 }, { size: .5 }], low: [{ size: 1 }, { size: .86 }, { size: .74 }, { size: .62 }, { size: .5 }],
};
/** Points on the screen worth working out, at most, whatever the display. */
const MOST: Record<Tier, number> = { high: 2.3e6, mid: 1.15e6, low: 1.2e6 }, KEEP = "curio-picture-2";

/** Time the graphics card needs for a frame, where the browser tells. */
class Meter {
  private gl: WebGL2RenderingContext; private ext: unknown; private open: WebGLQuery | null = null; private wait: WebGLQuery[] = []; ms = 0;
  constructor(r: THREE.WebGLRenderer) { this.gl = r.getContext() as WebGL2RenderingContext; this.ext = this.gl.getExtension("EXT_disjoint_timer_query_webgl2"); }
  get works() { return !!this.ext && this.ms > 0; }
  begin() { if (!this.ext || this.wait.length > 3) return; this.open = this.gl.createQuery(); if (this.open) this.gl.beginQuery(0x88bf, this.open); }
  end() {
    const g = this.gl; if (this.open) { g.endQuery(0x88bf); this.wait.push(this.open); this.open = null; } const q = this.wait[0]; if (!q || !g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) return; this.wait.shift();
    if (!g.getParameter(0x8fbb)) { const t = (g.getQueryParameter(q, g.QUERY_RESULT) as number) / 1e6; if (t > 0 && t < 400) this.ms = this.ms ? this.ms + (t - this.ms) * .08 : t; } g.deleteQuery(q);
  }
}

export type Shot = { cam: THREE.PerspectiveCamera; dt: number; /** Where the player stands. */ at: THREE.Vector3; floor: Floor | null; /** How light it is there. */ lum: number; /** How bright all changing lights are together, without their flicker. */ sum: number; /** What a story scene looks at. */ aim: THREE.Vector3 | null; /** How often the camera has jumped. */ cuts: number; /** Everybody there. */ people: Person[]; /** People nobody can see, who are in the picture all the same. */ glass: Person[] };

const HALF = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), INK = new THREE.Color(0x0b0d14);
type Full = Grade & { fill: V3; fog: V3 };
const M4 = new THREE.Matrix4(), DIR = new THREE.Vector3();

export class Picture {
  readonly film: Film | null; readonly shadows: Shadows | null; private around: Around | null; private still: Still | null; readonly meter: Meter; level = 0; private levels: Level[]; private w = 2; private h = 2; private ratio = 1; private inner = 1;
  private info: PlaceInfo | null = null; private box = new THREE.Box3(); private names: string[] = []; private lamps: Lamp[] = []; private fresh = false; private vp = new THREE.Matrix4(); private frames = 0; private slow = 0; private rest = 4; private wait = 0;
  constructor(readonly r: THREE.WebGLRenderer, private scene: THREE.Scene, private mood: Mood, readonly tier: Tier, readonly beat: Beat) {
    const rich = tier === "high"; this.film = tier === "low" ? null : new Film(r, mood, rich, rich ? 4 : 2); this.shadows = tier === "low" ? null : new Shadows(r, mood, rich ? 1024 : 512); this.around = tier === "low" ? null : new Around(r, mood, rich ? 128 : 64); this.still = rich ? new Still(r) : null; this.meter = new Meter(r); this.levels = LEVELS[tier];
    try { const k = JSON.parse(localStorage.getItem(KEEP) ?? "null") as { tier: Tier; level: number; strain?: number } | null; if (k?.tier === tier) { this.level = Math.max(0, Math.min(this.levels.length - 1, k.level | 0)); this.strain = Math.max(0, Math.min(3, (k.strain ?? 0) | 0)); } } catch { /* private window */ }
  }
  /** Size of the picture on the page, in CSS pixels. */
  resize(w: number, h: number) {
    this.w = w; this.h = h; const L = this.levels[this.level], full = Math.min(devicePixelRatio || 1, this.tier === "high" ? 2 : 1.5), k = Math.min(1, Math.sqrt(MOST[this.tier] / (w * h * full * full))) * L.size; this.ratio = this.film ? full : full * k; this.inner = this.film ? k : 1;
    this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); const s = this.r.getDrawingBufferSize(new THREE.Vector2()), u = this.mood.u, a = Math.max(2, Math.round(s.x * this.inner)), b = Math.max(2, Math.round(s.y * this.inner)); u.uRes.value.set(a, b); u.uView.value.set(a, b, 1 / a, 1 / b);
    if (this.film) { this.film.size(a, b); const on = this.film.on; on.ao = L.ao !== 0; on.air = L.air !== 0; on.streak = L.streak !== 0; } u.uRich.value.set(L.seen !== 0 ? 1 : 0, L.sunk !== 0 ? 1 : 0);
  }
  /** A place has been opened. box: everything that stands in it. */
  open(info: PlaceInfo, box: THREE.Box3) {
    this.info = info; if (this.around) this.around.full = !!info.indoor; { const s = info.lamps?.find((l) => l.kind === "sun"), N = this.mood.near, q = s ? Math.hypot(...s.aim) || 1 : 1; N.uLamps.value = 0; if (s) N.uMoonD.value.set(-s.aim[0] / q, -s.aim[1] / q, -s.aim[2] / q); N.uMoonC.value.set(...(s ? s.color : ([0, 0, 0] as V3))).multiplyScalar(s ? s.power / Math.PI : 0); } this.names = Object.keys(info.groups); this.lamps = info.lamps ?? []; this.fresh = true; this.frames = 0; this.rest = this.calm = 4; this.slow = 0; this.up = this.eased = false; this.mirrored = false; const u = this.mood.u, L = LOOKS[info.name] ?? {}, G = { ...PLAIN_GRADE, ...(info.indoor ? { air: .42 } : {}), ...L.grade }; u.uGrime.value.setRGB(...(L.grime ?? [.6, .52, .45])); { const fill = L.fill ?? ([0, 0, 0] as V3); const fog = L.fog?.color ?? info.sky?.fog ?? (u.uFog.value.toArray() as V3), a: Full = { ...G, fill, fog }, b: Full = { ...a, ...L.then }; this.moods = [a, b, { ...b, ...L.high }]; this.now = -1; this.shade(0); } this.mood.puddles.value.forEach((p, i) => p.set(...(info.puddles?.[i] ?? ([0, 0, 0] as V3))));
    const xs = info.bounds.map((p) => p[0]), zs = info.bounds.map((p) => p[1]); this.box.copy(box); if (info.indoor) this.box.set(new THREE.Vector3(Math.min(...xs) - .3, 0, Math.min(...zs) - .3), new THREE.Vector3(Math.max(...xs) + .3, info.ceiling ?? 3, Math.max(...zs) + .3)); this.shadows?.open(this.lamps, this.names);
    this.mood.still.d.value = null; this.mood.still.on.value = 0; const F = this.film; if (F) { F.sun.d.value = null; F.sun.c.value.set(0, 0, 0); } this.lit = { lamps: this.lamps, floor: null, level: this.glow, tone: (g) => (g ? u.uGlow.value[this.names.indexOf(g)] ?? null : null), slot: (n) => this.shadows?.slot(n) ?? -1, still: !!this.still && this.lamps.some((l) => l.kind === "sun") };
  }
  private moods: Full[] = []; private now = -1;
  /** From the place's first mood (0) to its second (1), and from there to the one for views from high above: colours, exposure, fill light and mist in between. */
  shade(k: number, high = 0) {
    if (!this.moods.length || Math.abs(k + high * 9 - this.now) < .002) return; this.now = k + high * 9; const u = this.mood.u;
    const mix = (a: Full, b: Full, t: number): Full => { if (t <= 0) return a; const g = {} as Record<string, number | V3>; for (const n of Object.keys(a) as (keyof Full)[]) { const x = a[n], y = b[n]; g[n] = typeof x === "number" ? x + ((y as number) - x) * t : (x.map((q, i) => q + ((y as V3)[i] - q) * t) as V3); } return g as unknown as Full; };
    const G = mix(mix(this.moods[0], this.moods[1], k), this.moods[2], high); u.uLift.value.set(...G.lift); u.uGamma.value.set(...G.gamma); u.uGain.value.set(...G.gain); u.uLook.value.set(G.exposure, G.sat, G.contrast, 0); u.uFog.value.setRGB(...G.fog); this.fill.set(...G.fill); u.uFill.value.copy(this.fill).add(this.flash); if (this.film) this.film.grade = G;
  }
  private fill = new THREE.Vector3(); private flash = new THREE.Vector3();
  /** A short extra light on everything: fireworks, for one. */
  flare(c: THREE.Vector3) { if (this.flash.equals(c)) return; this.flash.copy(c); this.mood.u.uFill.value.copy(this.fill).add(c); }
  private cuts = 0;
  /** Called before the first picture of a place, when everything stands where it belongs. */ first: ((r: THREE.WebGLRenderer, scene: THREE.Scene, box: THREE.Box3, bounds: PlaceInfo["bounds"]) => void) | null = null;
  /** What people need to know about the lamps here. */ lit: Lit = { lamps: [], floor: null, level: () => 1, tone: () => null, slot: () => -1, still: false };
  private glow = (g: string | undefined) => { if (!g) return 1; const c = this.mood.u.uGlow.value[this.names.indexOf(g)]; return c ? c.r * .3 + c.g * .5 + c.b * .2 : 0; };

  /** The lamps whose light hangs in the air: the ten that count most from here. The eleventh fades to nothing, so none of them ever pops. */
  private halos(eye: THREE.Vector3) {
    const N = this.mood.near, L = { P: N.uLampP.value, D: N.uLampD.value, C: N.uLampC.value }, u = this.mood.u, all = this.lamps.filter((l) => l.kind !== "sun").map((l) => { const k = this.glow(l.group), d = eye.distanceToSquared(new THREE.Vector3(...l.at)); return { l, k, b: (l.power * k) / (30 + d) }; }).filter((q) => q.b > 1e-3).sort((a, b) => b.b - a.b), rest = all[HALOS]?.b ?? 0, n = Math.min(HALOS, all.length);
    for (let i = 0; i < n; i++) {
      const { l, b } = all[i], f = Math.min(1, ((b - rest) / b) * 3), c = l.group ? u.uGlow.value[this.names.indexOf(l.group)] : null, wide = l.kind === "area" && l.area ? Math.sqrt(l.area[0] * l.area[1]) * .7 : 0, p = (l.power * f) / (Math.PI * Math.PI * (wide ? 6 : 4)); L.P[i].set(l.at[0], l.at[1], l.at[2], Math.max(.10, l.size * 1.2, wide));
      const a = l.aim, q = Math.hypot(...a) || 1; if (l.kind === "point") L.D[i].set(0, -1, 0, -2); else L.D[i].set(a[0] / q, a[1] / q, a[2] / q, l.kind === "spot" ? Math.cos(((l.angle ?? 70) * Math.PI) / 360) : .04); L.C[i].set(p * (c?.r ?? l.color[0]), p * (c?.g ?? l.color[1]), p * (c?.b ?? l.color[2]));
    }
    N.uLamps.value = n;
  }

  /** How many points high the picture is drawn, before it is stretched over the screen. */
  get rows() { return this.film?.hdr.height ?? this.r.domElement.height; }

  draw(s: Shot) {
    const r = this.r, u = this.mood.u, F = this.film, cam = s.cam, scene = this.scene, info = this.info; this.frames++; scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; r.setClearColor(INK, 1); if (!F || !info) { r.setRenderTarget(null); r.render(scene, cam); scene.matrixWorldAutoUpdate = true; this.pace(s.dt); return; }
    this.meter.begin(); cam.updateMatrixWorld(); this.halos(cam.position); const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); ahead.y = 0; ahead.normalize();
    if (this.fresh) {
      this.first?.(r, scene, this.box, info.bounds);
      const sun = this.lamps.find((l) => l.kind === "sun"); if (sun && this.still) { F.sun.m.value.copy(this.still.draw(scene, sun.aim, this.box)); F.sun.d.value = this.still.map.depthTexture; const M = this.mood.still; M.d.value = F.sun.d.value; M.m.value.copy(F.sun.m.value); M.on.value = 1; const q = Math.hypot(...sun.aim) || 1, p = (sun.power / Math.PI) * F.grade.shaft; F.sun.dir.value.set(-sun.aim[0] / q, -sun.aim[1] / q, -sun.aim[2] / q); F.sun.c.value.set(sun.color[0] * p, sun.color[1] * p, sun.color[2] * p); }
      this.around?.open(scene, new THREE.Vector3(s.at.x, s.at.y + 1.5, s.at.z), this.box.min, this.box.max, s.lum, s.sum);
    }
    this.shadows?.draw(scene, s.at, ahead, s.floor, this.glow, s.dt, this.fresh); this.fresh = false; this.around?.tick(scene, new THREE.Vector3(s.at.x, s.at.y + 1.5, s.at.z), s.lum, s.sum); this.reflect(cam, info.wet ?? 0, s.people);
    // Without the depth picture nothing knows what lies behind it: no shade in corners, no light in the air. Soft focus cannot do without: in talks it stays.
    const deep = this.tier === "high" && (this.strain < 3 || (!!s.aim && F.focus.at < 6)); F.on.soft = deep; u.uLive.value = this.tier === "high" ? .25 : 0; if (deep) { u.uLive.value = 0; const m = cam.layers.mask; cam.layers.set(LAYER.depth); r.setRenderTarget(F.pre); r.setClearColor(0x8080ff, 1); r.render(scene, cam); cam.layers.mask = m; F.early(cam); u.uLive.value = 1; const e = cam.projectionMatrix.elements; u.uLens.value.set(e[0], e[5], e[10], e[14]); }
    if (this.tier === "high" && s.glass.length) this.behind(cam, s.glass);
    r.setClearColor(INK, 1); r.setRenderTarget(F.hdr); r.render(scene, cam); u.uLive.value = 0;
    const f = F.focus, k = s.aim ? 1 : 0, cut = s.cuts !== this.cuts; this.cuts = s.cuts; f.k += (k - f.k) * Math.min(1, s.dt * 2.6); if (s.aim) { const d = Math.max(.6, s.aim.distanceTo(cam.position)); f.at += (d - f.at) * (cut || f.k < .08 ? 1 : Math.min(1, s.dt * 5));/* a new shot starts out sharp */ } F.finish(cam);
    u.uPrevVP.value.copy(this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); scene.matrixWorldAutoUpdate = true; this.meter.end(); this.pace(s.dt);
  }

  // ------------------------------------------------------------ a man of glass
  private bare: THREE.WebGLRenderTarget | null = null;
  /** The part of the picture around people nobody can see, without them. Their bodies show it bent (skin.ts, `glass`). */
  private behind(cam: THREE.PerspectiveCamera, who: Person[]) {
    const r = this.r, u = this.mood.u, w = Math.ceil(u.uView.value.x / 2), h = Math.ceil(u.uView.value.y / 2), V = new THREE.Vector3(); let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
    for (const p of who) for (let i = 0; i < 8; i++) { V.set(p.pos.x + (i & 1 ? .8 : -.8), p.root.position.y + (i & 2 ? 2.1 * p.scale : -.1), p.pos.z + (i & 4 ? .8 : -.8)).applyMatrix4(cam.matrixWorldInverse); if (V.z > -.15) { x0 = y0 = 0; x1 = y1 = 1; break; } V.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, V.x * .5 + .5); x1 = Math.max(x1, V.x * .5 + .5); y0 = Math.min(y0, V.y * .5 + .5); y1 = Math.max(y1, V.y * .5 + .5); }
    x0 = Math.max(0, x0 - .10); y0 = Math.max(0, y0 - .16); x1 = Math.min(1, x1 + .10); y1 = Math.min(1, y1 + .16); if (x1 <= x0 || y1 <= y0) return;
    const T = (this.bare ??= new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, stencilBuffer: false })); if (T.width !== w || T.height !== h) T.setSize(w, h); T.scissorTest = true; T.scissor.set(Math.floor(x0 * w), Math.floor(y0 * h), Math.ceil((x1 - x0) * w), Math.ceil((y1 - y0) * h));
    const full = u.uView.value.clone(), res = u.uRes.value.clone(); u.uView.value.set(w, h, 1 / w, 1 / h); u.uRes.value.set(w, h); this.mood.bare.value = null; for (const p of who) p.bare(true);
    r.setClearColor(INK, 1); r.setRenderTarget(T); r.render(this.scene, cam); for (const p of who) p.bare(false); this.mood.bare.value = T.texture; u.uView.value.copy(full); u.uRes.value.copy(res);
  }

  // ------------------------------------------------------------ wet ground
  private pool: THREE.WebGLRenderTarget | null = null; private under = new THREE.PerspectiveCamera();
  /** Which parts of the picture show wet ground. Puddles on dry ground only need their mirror where one of them is in view, and only that much of it. */
  private pooled(cam: THREE.PerspectiveCamera): Pane[] | null {
    const P = this.info?.puddles; if (!P) return [[-1, -1, 1, 1]]; const m = M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, out: Pane[] = [], rain = this.mood.u.uRain.value > 0 ? .2 : 0, more = this.strain ? .4 : 0 /* the mirror may be a few pictures old */;
    for (const [x, z, r] of P) {
      if (Math.hypot(x - cam.position.x, cam.position.y, z - cam.position.z) > 34) continue; let x0 = 9, y0 = 9, x1 = -9, y1 = -9, behind = 0;
      for (let i = 0; i < 8; i++) { const a = x + Math.cos(i * Math.PI / 4) * r * 2.5, b = z + Math.sin(i * Math.PI / 4) * r * 2, w = m[3] * a + m[11] * b + m[15]; if (w < .2) { behind++; continue; } const p = (m[0] * a + m[8] * b + m[12]) / w, q = (m[1] * a + m[9] * b + m[13]) / w; x0 = Math.min(x0, p); x1 = Math.max(x1, p); y0 = Math.min(y0, q); y1 = Math.max(y1, q); }
      if (behind === 8) continue; if (behind) { x0 = y0 = -1; x1 = 1; } /* waves bend what they mirror, and damp earth blurs it: a little more on every side */ x0 = Math.max(-1, x0 - .1 - rain - more); x1 = Math.min(1, x1 + .1 + rain + more); y0 = Math.max(-1, y0 - .18 - rain - more); y1 = Math.min(1, y1 + .18 + rain + more); if (x1 > x0 && y1 > y0) out.push([x0, -y1, x1, -y0]); // the mirror's picture is upside down
    }
    return out.length ? out : null;
  }
  /** Puddles are small: only somebody whose image can fall on one is drawn upside down. It lies on the ground, from their feet towards the eye. */
  private twins(eye: THREE.Vector3, who: Person[]) {
    const P = this.info?.puddles, up = Math.max(.1, eye.y); for (const q of who) {
      if (!P) { q.twin = true; continue; } const y = Math.max(0, q.root.position.y), top = y + 2 * q.scale, a = y / (y + up), b = top / (top + up), dx = eye.x - q.pos.x, dz = eye.z - q.pos.z, x0 = q.pos.x + dx * a, z0 = q.pos.z + dz * a, ex = dx * (b - a), ez = dz * (b - a), l = ex * ex + ez * ez || 1e-6;
      q.twin = P.some(([x, z, r]) => { const t = THREE.MathUtils.clamp(((x - x0) * ex + (z - z0) * ez) / l, 0, 1); return Math.hypot(x - x0 - ex * t, z - z0 - ez * t) < r * 1.5 + 1.1; });
    }
  }
  /** Before the picture itself: the same scene from below the ground, for puddles and wet stone to look up. Prints and rain are left out. */
  private reflect(cam: THREE.PerspectiveCamera, wet: number, who: Person[]) {
    const u = this.mood.u; u.uWet.value = wet; const wetAt = wet ? this.pooled(cam) : null; if (!wetAt) { this.mirrored = false; return; } const way = cam.getWorldDirection(DIR); if (this.mirrored && this.frames % (1 << this.strain) && this.seenFrom.distanceTo(cam.position) < .35 && this.seenTo.dot(way) > .985) return; /* it remembers from where it was taken */ this.mirrored = true; this.seenFrom.copy(cam.position); this.seenTo.copy(way); this.twins(cam.position, who); if (this.strain) for (const q of who) if (q.pos.distanceTo(cam.position) > 8) q.twin = false; const tw = Math.min(this.tier === "high" ? 900 : 512, Math.round(this.w * .6)), th = Math.max(2, Math.round((tw * this.h) / this.w));
    if (!this.pool) this.pool = new THREE.WebGLRenderTarget(tw, th, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: false }); else if (this.pool.width !== tw || this.pool.height !== th) this.pool.setSize(tw, th);
    const v = this.under, p = cam.position, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    v.position.set(p.x, -p.y, p.z); v.up.set(-up.x, up.y, -up.z); v.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix); u.uPoolAt.value.copy(HALF).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // Cut away what lies under the ground: bend the near plane onto it.
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.01).applyMatrix4(v.matrixWorldInverse), c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), e = v.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const r = this.r; u.uWet.value = 0; u.uPool.value = null; r.setClearColor(INK, 1); const T = this.pool, X = wetAt.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[2]), Math.max(a[3], p[3])]), px = Math.floor((X[0] * .5 + .5) * tw), py = Math.floor((X[1] * .5 + .5) * th); T.scissorTest = true; T.scissor.set(px, py, Math.ceil((X[2] * .5 + .5) * tw) - px, Math.ceil((X[3] * .5 + .5) * th) - py); frame(this.info?.indoor ? 0 : th, wetAt);
    r.setRenderTarget(T); r.render(this.scene, v); r.setRenderTarget(null); u.uWet.value = wet; u.uPool.value = this.pool.texture;
  }

  private mirrored = false; private seenFrom = new THREE.Vector3(); private seenTo = new THREE.Vector3();

  /** The program's own work for a picture, in ms, lately. */ work = 0;
  /** What a processor that cannot keep up is spared; sharpness is no help to it. 1: people farther off move every second picture, puddles are mirrored every second one and without far people; 2: more of both; 3: no depth picture either. */ strain = 0;
  private calm = 4; private hold = 0; private eased = false;
  /** Quality is given up only when pictures really come late and the graphics card is what holds them up, and only for as long as that lasts. Going back up is tried
   *  again later and later each time it fails; every new place starts with a fresh chance. A sharper picture costs less than its points say: part of the work stays the same. */
  private pace(dt: number) {
    if (this.frames < 120) return; this.wait += dt; this.hold += dt; this.weigh(dt); const B = this.beat, M = this.meter, gpu = M.works ? M.ms : 0, room = B.room; if (B.judge(Math.max(gpu, gpu ? this.work : 0), this.level === 0, dt)) { this.slow = 0; return; }
    this.slow = B.late > .22 ? this.slow + dt : Math.max(0, this.slow - dt * .5); const program = this.work > Math.max(room * .5, gpu * 1.05), late = this.slow > .9, heavy = late && (!program || this.strain === 3) && (!gpu || gpu > room * .7), step = this.levels[Math.max(0, this.level - 1)].size / this.levels[this.level].size, light = B.late < .05 && (gpu ? gpu * (1 + (step * step - 1) * .8) < room * .9 : true);
    if (late && program && this.strain < 3) { if (this.hold > .9) { if (this.eased) this.calm = Math.min(600, this.calm * 2.5); this.ease(this.strain + 1); this.eased = false; } return; }
    if (this.strain && B.late < .05 && this.work * 1.35 < room * .75 && this.hold > this.calm) { this.ease(this.strain - 1); this.eased = true; return; } if (this.hold > 30) this.eased = false;
    if (heavy && this.level < this.levels.length - 1 && this.wait > .9) { if (this.up) this.rest = Math.min(600, this.rest * 2.5); this.set(this.level + 1); this.up = false; } else if (light && this.level > 0 && this.wait > this.rest) { this.set(this.level - 1); this.up = true; } else if (this.wait > 30) this.up = false;
  }
  private odd = 0;
  /** Is this the right pipeline for this computer? What twenty seconds say counts from the next visit on. */
  private weigh(dt: number) {
    const gpu = this.meter.works ? this.meter.ms : 0, room = this.beat.room, wrong = this.tier === "high" ? this.level >= 4 || (this.strain === 3 && this.beat.late > .15) : this.tier === "mid" && !COARSE() && this.level === 0 && !this.strain && gpu > 0 && gpu < room * .26 && this.work < room * .3;
    this.odd = wrong ? this.odd + dt : 0; if (this.odd > 20) { this.odd = -1e9; learn(this.tier === "high" ? "1" : "0"); }
  }
  private keep() { try { localStorage.setItem(KEEP, JSON.stringify({ tier: this.tier, level: this.level, strain: this.strain })); } catch { /* private window */ } }
  private ease(n: number) { this.strain = n; this.hold = 0; this.slow = 0; this.beat.late = 0; this.keep(); }
  private up = false; private set(n: number) { this.level = n; this.wait = 0; this.slow = 0; this.beat.late = 0; this.meter.ms = 0; this.resize(this.w, this.h); this.keep(); }
  /** The shaders the picture itself needs, whatever is in it. */
  ready() { return Promise.all([this.film?.ready(), this.around?.ready()]); }
  dispose() { this.film?.dispose(); this.shadows?.dispose(); this.around?.dispose(); this.still?.dispose(); this.pool?.dispose(); this.bare?.dispose(); }
}
