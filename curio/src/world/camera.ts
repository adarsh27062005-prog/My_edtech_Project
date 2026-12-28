import * as THREE from "three";
import type { Floor } from "./floor";
import { damp, ease, wrap } from "./person";

const calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// The eye behind the player's shoulder. It swings round by itself while you walk, lets go when you take
// over with the mouse, finger or stick, comes closer when a wall is in the way, and can be handed a shot.

export type Shot = { from: THREE.Vector3; at: THREE.Vector3; fov?: number; time?: number; /** Sideways, metres a second. */ drift?: number; /** How far it may go that way. */ reach?: number; cut?: boolean };

export class Eye {
  readonly cam = new THREE.PerspectiveCamera(50, 16 / 9, .1, 160);
  yaw = 0; pitch = .16; dist = 3.3; far = 3.3; near = 1.5; fov = 50; side = .42; lift = 1.42; indoor = false; top = 99; /** How much taller the picture is than the frame a view is made for; 0: not known. */ tall = 0;
  private d = 3.3; private held = 0; private pos = new THREE.Vector3(); private at = new THREE.Vector3(); private shot: Shot | null = null; private shotT = 0; private mix = 0; private a = { p: new THREE.Vector3(), q: new THREE.Vector3(), f: 50 }; private shake = 0; private t = 0; private fovNow = 50;

  /** The player's own hand on the camera. */
  turn(dx: number, dy: number) { this.yaw = wrap(this.yaw - dx); this.pitch = THREE.MathUtils.clamp(this.pitch + dy, -.32, 1.0); this.held = 1.6; }
  zoom(k: number) { this.dist = THREE.MathUtils.clamp(this.dist * k, this.near, this.far * 1.7); }
  behind(yaw: number) { this.yaw = yaw; this.held = 0; }
  /** The player comes down from a jump. */ land(k: number) { this.thud = 1; this.thudK = Math.min(1.3, k); } private thud = 0; private thudK = 0;
  bump(k = 1) { this.shake = Math.max(this.shake, k); }
  /** Hand the camera a shot (or null to give it back). */
  show(s: Shot | null) { if (s === this.shot) return; this.a.p.copy(this.pos); this.a.q.copy(this.at); this.a.f = this.fovNow; this.shot = s; this.shotT = 0; this.mix = s?.cut ? 1 : 0; }
  get busy() { return this.shot !== null; }
  /** What a scene looks at, for the soft focus behind it. */ get aim() { return this.shot?.at ?? null; }
  snap() { this.mix = 1; this.d = this.dist; this.first = true; }
  private first = true; private trail = new THREE.Vector3(); private yawNow = 0; private pitchNow = .16; private rush = 0; private vRush = 0; private beat = 0;

  update(dt: number, who: { pos: THREE.Vector3; yaw: number; speed: number; crouch?: number; scale?: number; /** Moment of the stride, 0 to 1. */ phase?: number; /** Height off the ground in a jump. */ up?: number }, floor: Floor | null, portrait: number) {
    this.t += dt; this.held = Math.max(0, this.held - dt); const k = who.scale ?? 1;
    // Drift back behind the player as they walk; a player running at the camera keeps running at it.
    if (!this.shot && this.held <= 0 && who.speed > .4) { const off = wrap(who.yaw - this.yaw), pull = Math.sin(Math.min(Math.abs(off), Math.PI)) * Math.sign(off); this.yaw = wrap(this.yaw + pull * dt * (.6 + who.speed * .3)); this.pitch = damp(this.pitch, this.indoor ? .2 : .15, .6, dt); }
    // The camera has weight too: it trails a little when they set off, drops back and widens as they run, and takes stairs smoothly.
    if (this.first) { this.trail.copy(who.pos); this.yawNow = this.yaw; this.pitchNow = this.pitch; this.rush = this.vRush = 0; } const T0 = this.trail; T0.x = damp(T0.x, who.pos.x, 9.5, dt); T0.z = damp(T0.z, who.pos.z, 9.5, dt); T0.y = damp(T0.y, who.pos.y + (who.up ?? 0) * .55, (who.up ?? 0) > 0 ? 9 : 6.5, dt); this.thud = Math.max(0, this.thud - dt * 4.2); this.yawNow = wrap(this.yawNow + wrap(this.yaw - this.yawNow) * (1 - Math.exp(-24 * dt))); this.pitchNow = damp(this.pitchNow, this.pitch, 24, dt);
    const fast = ease(2, 5.6, who.speed); { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { this.vRush += (22 * (fast - this.rush) - 9 * this.vRush) * h; this.rush += this.vRush * h; } } const rush = this.rush;
    const side = this.side * (1 - portrait) * (1 - rush * .3) * k, g = T0.y, head = new THREE.Vector3(T0.x, g + (this.lift - (who.crouch ?? 0) * .45 - rush * .2) * k, T0.z), cy = Math.cos(this.yawNow), sy = Math.sin(this.yawNow);
    // yaw = the way we look over the ground; right of that is (-cos, sin)
    let s = side; if (floor) s *= floor.sight(head.x, head.z, head.x - cy * side * 1.3, head.z + sy * side * 1.3, 1.5, .12); const piv = head.clone().add(new THREE.Vector3(-cy * s, 0, sy * s));
    const cp = Math.cos(this.pitchNow), sp = Math.sin(this.pitchNow); let want = this.dist * (1 + portrait * .35) * (1 - rush * .15) * k; if (floor) { const ex = piv.x - sy * cp * want, ez = piv.z - cy * cp * want, hit = floor.sight(piv.x, piv.z, ex, ez, Math.max(1.1, piv.y - g + sp * want * .5), .2, true); want = Math.max(this.near * .55, want * hit); }
    this.d = this.first ? want : want < this.d ? damp(this.d, want, 14, dt) : damp(this.d, want, 2.6, dt); const p = new THREE.Vector3(piv.x - sy * cp * this.d, Math.min(this.top, Math.max(g + .32, piv.y + sp * this.d - rush * .34 * k)), piv.z - cy * cp * this.d), q = piv.clone().add(new THREE.Vector3(sy * 1.5, -.03 - sp * .4, cy * 1.5));
    // A breath of movement, as if somebody carried it: slow while standing, in step while they run.
    if (!calm) { const ph = (who.phase ?? 0) * Math.PI * 4, bob = Math.min(1.5, who.speed / 3.8) * ((who.up ?? 0) > 0 ? 0 : 1); this.beat = damp(this.beat, bob, 5, dt); const up = -Math.sin(this.thud * Math.PI) * .055 * this.thudK - Math.cos(ph - 1.4) * (.010 + .012 * rush) * this.beat + Math.sin(this.t * .7) * .004, over = Math.sin(ph * .5 - .6) * (.009 + .012 * rush) * this.beat + Math.sin(this.t * .47 + 1) * .005; p.y += up; p.x -= cy * over; p.z += sy * over; q.y += up * .35; q.x -= cy * over * .3; q.z += sy * over * .3; }
    floor?.dodge(p); if (this.first) { this.pos.copy(p); this.at.copy(q); } else { const f = 1 - Math.exp(-26 * dt); this.pos.lerp(p, f); this.at.lerp(q, f); } let fov = this.fov + rush * 9;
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
