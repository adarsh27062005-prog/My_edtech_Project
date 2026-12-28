import * as THREE from "three";
import type { Floor } from "./floor";
import { damp, ease, wrap } from "./person";

const calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// The eye behind the player's shoulder. It swings round by itself while you walk, lets go when you take
// over with the mouse, finger or stick, comes closer when a wall is in the way, and can be handed a shot.

export type Shot = { from: THREE.Vector3; at: THREE.Vector3; fov?: number; time?: number; /** Sideways, metres a second. */ drift?: number; /** How far it may go that way. */ reach?: number; cut?: boolean; /** Whom or what the lens stays sharp on, when that isn't the point it looks at. May move. */ sharp?: THREE.Vector3 };

/** Room between the camera and a wall, so that its nearest plane never cuts into it. */ const CLEAR = .15;
/** Places over the shoulders, and how many metres of distance each has to win to be taken. */ const SHOULDERS = [[1, 0], [.35, .35], [-1, .9], [-.35, 1.1]] as const;
/** Turns to either side, in radians, and moments ahead, in seconds, that are tried before they come. */ const ASIDE = [.05, .11, .18, .27, .38, .52, .68] as const, AHEAD = [.05, .12, .2, .3, .42] as const;
/** How many metres further off the camera may still be for every radian that a wall is off to the side, and for every second until it gets in the way. */ const EASY = 3.8, SOON = 9;
/** With a wall at the player's back there is no room behind them: the camera climbs this far as it comes in, and looks over their head. */ const climb = (d: number) => .5 * (1 - ease(.25, 1.35, d));
/** Turns that are tried after a scene, when the way it should look leaves no room behind the player. */ const ROUND = [0, .25, -.25, .5, -.5, .7, -.7, .9, -.9] as const;
/** Room now, and room(u) after a turn or a while of u: how far back may it be so that, closing in at `rate`, it never has to jump? */
function foresee(now: number, room: (u: number) => number, us: readonly number[], rate: number): number {
  let best = now, a = 0, was = now;
  for (const b of us) {
    let lo = a, hi = b, low = room(b); const next = low;
    if (low < was - .25 && low + rate * a < best) for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2, q = room(m); if (q < (was + next) / 2) { hi = m; low = q; } else lo = m; } // where exactly does the wall come in?
    best = Math.min(best, low + rate * hi); a = b; was = next;
  }
  return best;
}

export class Eye {
  readonly cam = new THREE.PerspectiveCamera(50, 16 / 9, .1, 160);
  yaw = 0; pitch = .16; dist = 3.3; far = 3.3; near = 1.5; fov = 50; side = .42; lift = 1.42; indoor = false; top = 99; /** How much taller the picture is than the frame a view is made for; 0: not known. */ tall = 0;
  private d = 3.3; private held = 0; private pos = new THREE.Vector3(); private at = new THREE.Vector3(); private shot: Shot | null = null; private shotT = 0; private mix = 0; private a = { p: new THREE.Vector3(), q: new THREE.Vector3(), f: 50 }; private shake = 0; private t = 0; private fovNow = 50;

  /** The player's own hand on the camera. */
  turn(dx: number, dy: number) { this.yaw = wrap(this.yaw - dx); this.pitch = THREE.MathUtils.clamp(this.pitch + dy, -.32, 1.0); this.held = 1.6; }
  zoom(k: number) { this.dist = THREE.MathUtils.clamp(this.dist * k, this.near, this.far * 1.7); }
  /** Stand behind somebody who looks this way, or as near to that as there is room for. */ behind(yaw: number) { this.yaw = yaw; this.held = 0; this.pick = true; } private pick = false; /** How much of the climb over the head there is room for. */ private high = 1;
  /** The player comes down from a jump. */ land(k: number) { this.thud = 1; this.thudK = Math.min(1.3, k); } private thud = 0; private thudK = 0;
  bump(k = 1) { this.shake = Math.max(this.shake, k); }
  /** Hand the camera a shot (or null to give it back). */
  show(s: Shot | null) { if (s === this.shot) return; this.a.p.copy(this.pos); this.a.q.copy(this.at); this.a.f = this.fovNow; this.shot = s; this.shotT = 0; this.mix = s?.cut ? 1 : 0; if (s?.cut) this.cuts++; }
  /** Goes up whenever the picture jumps somewhere else instead of travelling there. */ cuts = 0;
  get busy() { return this.shot !== null; }
  /** What a scene looks at, for the soft focus behind it. */ get aim() { return this.shot ? this.shot.sharp ?? this.shot.at : null; }
  snap() { this.mix = 1; this.d = this.dist; this.first = true; this.cuts++; }
  /** Which shoulder it looks over: 1 the right one, -1 the left one. */ private over = 1; private overTo = 1; private overT = 0; private lookWas = 0; private ride = 0; /** A small step to the side or up, past the edge of something. */ private stepX = 0; private stepY = 0; private pushX = 0; private pushZ = 0; private first = true; private trail = new THREE.Vector3(); private yawNow = 0; private pitchNow = .16; private rush = 0; private vRush = 0; private beat = 0;

  update(dt: number, who: { pos: THREE.Vector3; yaw: number; speed: number; crouch?: number; scale?: number; /** Moment of the stride, 0 to 1. */ phase?: number; /** Height off the ground in a jump. */ up?: number }, floor: Floor | null, portrait: number) {
    this.t += dt; this.held = Math.max(0, this.held - dt); const k = who.scale ?? 1;
    // Drift back behind the player as they walk; a player running at the camera keeps running at it.
    if (!this.shot && this.held <= 0 && who.speed > .4) { const off = wrap(who.yaw - this.yaw), pull = Math.sin(Math.min(Math.abs(off), Math.PI)) * Math.sign(off); this.yaw = wrap(this.yaw + pull * dt * (.6 + who.speed * .3)); this.pitch = damp(this.pitch, this.indoor ? .2 : .15, .6, dt); }
    // The camera has weight too: it trails a little when they set off, drops back and widens as they run, and takes stairs smoothly.
    if (this.first) { this.trail.copy(who.pos); this.yawNow = this.yaw; this.pitchNow = this.pitch; this.rush = this.vRush = 0; } const T0 = this.trail; T0.x = damp(T0.x, who.pos.x, 9.5, dt); T0.z = damp(T0.z, who.pos.z, 9.5, dt); T0.y = damp(T0.y, who.pos.y + (who.up ?? 0) * .55, (who.up ?? 0) > 0 ? 9 : 6.5, dt); this.thud = Math.max(0, this.thud - dt * 4.2); this.yawNow = wrap(this.yawNow + wrap(this.yaw - this.yawNow) * (1 - Math.exp(-24 * dt))); this.pitchNow = damp(this.pitchNow, this.pitch, 24, dt);
    const fast = ease(2, 5.6, who.speed); { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { this.vRush += (22 * (fast - this.rush) - 9 * this.vRush) * h; this.rush += this.vRush * h; } } const rush = this.rush;
    // The point it follows may lag behind, but never round a corner or into a wall.
    if (floor) { floor.gather(who.pos.x, who.pos.z); const t = floor.sight(who.pos.x, who.pos.z, T0.x, T0.z, 1.1, .28, 1); if (t < 1) { T0.x = who.pos.x + (T0.x - who.pos.x) * t; T0.z = who.pos.z + (T0.z - who.pos.z) * t; } }
    const full = this.side * (1 - portrait) * (1 - rush * .3) * k, g = T0.y, head = new THREE.Vector3(T0.x, g + (this.lift - (who.crouch ?? 0) * .45 - rush * .2) * k, T0.z);
    const cp = Math.cos(this.pitchNow), sp = Math.sin(this.pitchNow), far = this.dist * (1 + portrait * .35) * (1 - rush * .15) * k, h = head.y - g, drop = rush * .34 * k;
    // yaw = the way we look over the ground; right of that is (-cos, sin). The camera sits at the end of a pole that starts in the head and leans over a shoulder: how much of the pole fits?
    const back = (o: number, y: number, eye: 1 | 2, X = head.x, Z = head.z) => { if (!floor) return far; const c = Math.cos(y), n = Math.sin(y), s = full * o; return free(o, y, far * floor.sight(X, Z, X - c * s - n * cp * far, Z + n * s - c * cp * far, h, CLEAR, eye, h + sp * far - drop), X, Z); };
    // Not all that is in the way is a wall: at the end of the pole the lens must not sit in a fir branch or against a door post either. If it would, it comes in until it doesn't.
    const lift = (e: number) => climb(e) * k * this.high, free = (o: number, y: number, d: number, X = head.x, Z = head.z) => { if (!floor) return d; const c = Math.cos(y), n = Math.sin(y), s = (full * o) / far; for (let e = d; e > .3; e -= .1) { const x = X - (c * s + n * cp) * e, z = Z + (n * s - c * cp) * e; if (floor.beside(x, Math.max(g + .32, g + floor.ledge(x, z), Math.min(this.top, head.y + sp * e - drop + lift(e))), z, -c, n, this.top)) return e; } return Math.min(d, .3); };
    // While they stand still, a post between them and the lens is a reason to look over the other shoulder.
    const worth = (e: number) => 3.3 * k * (1 - Math.exp(-Math.max(0, e - .2) / (1.3 * k))), veiled = (o: number, y: number, d: number, moves = who.speed > .6) => { if (!floor || moves) return 0; const c = Math.cos(y), n = Math.sin(y), s = (full * o) / far; return floor.screened(head.x, head.z, head.x - (c * s + n * cp) * d, head.z + (n * s - c * cp) * d) ? 1.9 : 0; };
    if (this.pick) { this.pick = false; let best = -9, to = this.yaw; if (floor) for (const r of ROUND) for (const [o, cost] of SHOULDERS) { const e = back(o, this.yaw + r, 2), v = worth(e) - cost * .5 - Math.abs(r) * .9 - veiled(o, this.yaw + r, e, false); if (v > best) { best = v; to = this.yaw + r; } } this.yaw = wrap(to); if (this.first) this.yawNow = this.yaw; }
    const look = this.yawNow, cy = Math.cos(look), sy = Math.sin(look);
    // Where a wall leaves no room for a moment, it goes over the other shoulder, and back when it can.
    if (floor && full > .01) { let best = -9, to = 1; for (const [o, cost] of SHOULDERS) { const e = back(o, look, 2), v = worth(e) - cost + (o === this.overTo ? .5 : 0) - veiled(o, look, e); if (v > best) { best = v; to = o; } } this.overT = to === this.overTo ? 0 : this.overT + dt; if (this.first || this.overT > .15) { this.overTo = to; this.overT = 0; } } else this.overTo = 1;
    this.over = this.first ? this.overTo : damp(this.over, this.overTo, 5, dt);
    // A wall that a turn or the next steps would bring behind it already counts a little, so it moves in before the wall gets there and never has to jump.
    let d = far, hard = far;
    if (floor) {
      const o = this.over, now = back(o, look, 2); hard = back(o, look, 1); d = Math.min(foresee(now, (u) => back(o, look + u, 2), ASIDE, EASY), foresee(now, (u) => back(o, look - u, 2), ASIDE, EASY));
      const spin = this.first ? 0 : THREE.MathUtils.clamp(wrap(look - this.lookWas) / Math.max(dt, .004), -3, 3), vx = Math.sin(who.yaw) * who.speed, vz = Math.cos(who.yaw) * who.speed; this.lookWas = look;
      if (who.speed > .3) d = Math.min(d, foresee(now, (t) => { const f = floor.sight(head.x, head.z, head.x + vx * t, head.z + vz * t, 1.1, .28, 1) * t; return back(o, look + spin * t, 2, head.x + vx * f, head.z + vz * f); }, AHEAD, SOON));
    }
    this.d = Math.max(.1, free(this.over, look, Math.min(hard, this.first ? d : damp(this.d, d, d < this.d ? 45 : 2.6, dt)))); const s = (full * this.over * this.d) / far;
    if (floor) { const e = this.d, x = head.x - cy * s - sy * cp * e, z = head.z + sy * s - cy * cp * e, y = head.y + sp * e - drop, up = climb(e) * k, blocked = up > .04 && floor.solid(x, Math.min(this.top, y + up), z) && !floor.solid(x, y, z) ? 0 : 1; this.high = this.first ? blocked : damp(this.high, blocked, 9, dt); } const up0 = lift(this.d);
    const piv = new THREE.Vector3(head.x - cy * s, head.y, head.z + sy * s), p = new THREE.Vector3(piv.x - sy * cp * this.d, Math.min(this.top, Math.max(g + .32, piv.y + sp * this.d - drop + up0)), piv.z - cy * cp * this.d), q = piv.clone().add(new THREE.Vector3(sy * 1.5, up0 * .5 - .03 - sp * .4, cy * 1.5));
    if (floor) { const up = Math.max(0, Math.min(this.top, g + floor.ledge(p.x, p.z)) - p.y); this.ride = this.first ? up : damp(this.ride, up, 18, dt); p.y += this.ride; const b = floor.beside(p.x, p.y, p.z, -cy, sy, this.top); this.stepX = this.first ? b?.[0] ?? 0 : damp(this.stepX, b?.[0] ?? 0, 13, dt); this.stepY = this.first ? b?.[1] ?? 0 : damp(this.stepY, b?.[1] ?? 0, 13, dt); p.x -= cy * this.stepX; p.z += sy * this.stepX; p.y += this.stepY; const x = p.x, z = p.z; floor.dodge(p); this.pushX = this.first ? p.x - x : damp(this.pushX, p.x - x, 20, dt); this.pushZ = this.first ? p.z - z : damp(this.pushZ, p.z - z, 20, dt); p.x = x + this.pushX; p.z = z + this.pushZ; }
    // A breath of movement, as if somebody carried it: slow while standing, in step while they run.
    if (!calm) { const ph = (who.phase ?? 0) * Math.PI * 4, bob = Math.min(1.5, who.speed / 3.8) * ((who.up ?? 0) > 0 ? 0 : 1); this.beat = damp(this.beat, bob, 5, dt); const up = -Math.sin(this.thud * Math.PI) * .055 * this.thudK - Math.cos(ph - 1.4) * (.010 + .012 * rush) * this.beat + Math.sin(this.t * .7) * .004, over = Math.sin(ph * .5 - .6) * (.009 + .012 * rush) * this.beat + Math.sin(this.t * .47 + 1) * .005; p.y += up; p.x -= cy * over; p.z += sy * over; q.y += up * .35; q.x -= cy * over * .3; q.z += sy * over * .3; }
    this.pos.copy(p); this.at.copy(q); let fov = this.fov + rush * 9;
    // ---------------- shots
    this.shotT += dt; const T = this.shot ? this.shot.time ?? 1.1 : .9; this.mix = Math.min(1, this.mix + dt / T); const e = ease(0, 1, this.mix); const cam = this.cam;
    if (this.shot) { const S = this.shot, m = S.reach ?? .6, dr = calm && S.reach ? 0 : THREE.MathUtils.clamp((S.drift ?? .06) * this.shotT, -m, m), to = S.from.clone(), right = new THREE.Vector3().subVectors(S.at, S.from).cross(cam.up).normalize(); to.addScaledVector(right, dr); cam.position.lerpVectors(this.a.p, to, e); const at = new THREE.Vector3().lerpVectors(this.a.q, S.at, e); cam.lookAt(at); fov = THREE.MathUtils.lerp(this.a.f, S.fov ?? 40, e); this.pos.copy(cam.position); this.at.copy(at); this.fovNow = fov; }
    else { cam.position.lerpVectors(this.a.p, this.pos, this.mix < 1 && !this.first ? e : 1); const at = this.mix < 1 && !this.first ? new THREE.Vector3().lerpVectors(this.a.q, this.at, e) : this.at; cam.lookAt(at); if (this.mix < 1 && !this.first) fov = THREE.MathUtils.lerp(this.a.f, fov, e); this.fovNow = damp(this.fovNow, fov, 6, dt); }
    if (this.first) this.fovNow = fov; this.first = false;
    if (this.shake > .01) { this.shake = damp(this.shake, 0, 5, dt); const m = this.shake * .05; cam.position.x += Math.sin(this.t * 61) * m; cam.position.y += Math.sin(this.t * 53 + 1) * m; cam.rotateZ(Math.sin(this.t * 47) * m * .5); }
    // A tall phone screen needs a wider look to show the same width.
    const tall = this.tall || THREE.MathUtils.clamp(1.25 / cam.aspect, 1, 1.7), f = 2 * Math.atan(Math.tan((this.fovNow * Math.PI) / 360) * tall) * (180 / Math.PI); if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
}
