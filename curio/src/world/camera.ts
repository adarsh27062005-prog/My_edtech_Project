import * as THREE from "three";
import type { Floor } from "./floor";
import { damp, ease, wrap } from "./person";

// The eye behind the player's shoulder. It swings round by itself while you walk, lets go when you take
// over with the mouse, finger or stick, comes closer when a wall is in the way, and can be handed a shot.

export type Shot = { from: THREE.Vector3; at: THREE.Vector3; fov?: number; time?: number; drift?: number; cut?: boolean };

export class Eye {
  readonly cam = new THREE.PerspectiveCamera(50, 16 / 9, .1, 160);
  yaw = 0; pitch = .16; dist = 3.3; far = 3.3; near = 1.5; fov = 50; side = .42; lift = 1.42; indoor = false; top = 99;
  private d = 3.3; private held = 0; private pos = new THREE.Vector3(); private at = new THREE.Vector3(); private shot: Shot | null = null; private shotT = 0; private mix = 0; private a = { p: new THREE.Vector3(), q: new THREE.Vector3(), f: 50 }; private shake = 0; private t = 0; private fovNow = 50;

  /** The player's own hand on the camera. */
  turn(dx: number, dy: number) { this.yaw = wrap(this.yaw - dx); this.pitch = THREE.MathUtils.clamp(this.pitch + dy, -.32, 1.0); this.held = 1.6; }
  zoom(k: number) { this.dist = THREE.MathUtils.clamp(this.dist * k, this.near, this.far * 1.7); }
  behind(yaw: number) { this.yaw = yaw; this.held = 0; }
  bump(k = 1) { this.shake = Math.max(this.shake, k); }
  /** Hand the camera a shot (or null to give it back). */
  show(s: Shot | null) { if (s === this.shot) return; this.a.p.copy(this.pos); this.a.q.copy(this.at); this.a.f = this.fovNow; this.shot = s; this.shotT = 0; this.mix = s?.cut ? 1 : 0; }
  get busy() { return this.shot !== null; }
  snap() { this.mix = 1; this.d = this.dist; this.first = true; }
  private first = true;

  update(dt: number, who: { pos: THREE.Vector3; yaw: number; speed: number; crouch?: number; scale?: number }, floor: Floor | null, portrait: number) {
    this.t += dt; this.held = Math.max(0, this.held - dt); const k = who.scale ?? 1;
    // Drift back behind the player as they walk; a player running at the camera keeps running at it.
    if (!this.shot && this.held <= 0 && who.speed > .4) { const off = wrap(who.yaw - this.yaw), pull = Math.sin(Math.min(Math.abs(off), Math.PI)) * Math.sign(off); this.yaw = wrap(this.yaw + pull * dt * (.75 + who.speed * .32)); this.pitch = damp(this.pitch, this.indoor ? .2 : .15, .6, dt); }
    const side = this.side * (1 - portrait) * k, g = who.pos.y, head = new THREE.Vector3(who.pos.x, g + (this.lift - (who.crouch ?? 0) * .45) * k, who.pos.z), cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    // yaw = the way we look over the ground; right of that is (-cos, sin)
    let s = side; if (floor) s *= floor.sight(head.x, head.z, head.x - cy * side * 1.3, head.z + sy * side * 1.3, 1.5, .12); const piv = head.clone().add(new THREE.Vector3(-cy * s, 0, sy * s));
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch); let want = this.dist * (1 + portrait * .35) * k; if (floor) { const ex = piv.x - sy * cp * want, ez = piv.z - cy * cp * want, hit = floor.sight(piv.x, piv.z, ex, ez, Math.max(1.1, piv.y - g + sp * want * .5), .2); want = Math.max(this.near * .55, want * hit); }
    this.d = this.first ? want : want < this.d ? damp(this.d, want, 14, dt) : damp(this.d, want, 2.6, dt); const p = new THREE.Vector3(piv.x - sy * cp * this.d, Math.min(this.top, Math.max(g + .32, piv.y + sp * this.d)), piv.z - cy * cp * this.d), q = piv.clone().add(new THREE.Vector3(sy * 1.5, -.03 - sp * .4, cy * 1.5));
    floor?.dodge(p); if (this.first) { this.pos.copy(p); this.at.copy(q); } else { const f = 1 - Math.exp(-13 * dt); this.pos.lerp(p, f); this.at.lerp(q, f); } let fov = this.fov + Math.min(6, who.speed * 1.4);
    // ---------------- shots
    this.shotT += dt; const T = this.shot ? this.shot.time ?? 1.1 : .9; this.mix = Math.min(1, this.mix + dt / T); const e = ease(0, 1, this.mix); const cam = this.cam;
    if (this.shot) { const S = this.shot, dr = (S.drift ?? .06) * this.shotT, to = S.from.clone(), right = new THREE.Vector3().subVectors(S.at, S.from).cross(cam.up).normalize(); to.addScaledVector(right, Math.min(.6, dr)); cam.position.lerpVectors(this.a.p, to, e); const at = new THREE.Vector3().lerpVectors(this.a.q, S.at, e); cam.lookAt(at); fov = THREE.MathUtils.lerp(this.a.f, S.fov ?? 40, e); this.pos.copy(cam.position); this.at.copy(at); this.fovNow = fov; }
    else { cam.position.lerpVectors(this.a.p, this.pos, this.mix < 1 && !this.first ? e : 1); const at = this.mix < 1 && !this.first ? new THREE.Vector3().lerpVectors(this.a.q, this.at, e) : this.at; cam.lookAt(at); if (this.mix < 1 && !this.first) fov = THREE.MathUtils.lerp(this.a.f, fov, e); this.fovNow = damp(this.fovNow, fov, 6, dt); }
    if (this.first) this.fovNow = fov; this.first = false;
    if (this.shake > .01) { this.shake = damp(this.shake, 0, 5, dt); const m = this.shake * .05; cam.position.x += Math.sin(this.t * 61) * m; cam.position.y += Math.sin(this.t * 53 + 1) * m; cam.rotateZ(Math.sin(this.t * 47) * m * .5); }
    // A tall phone screen needs a wider look to show the same width.
    const tall = THREE.MathUtils.clamp(1.25 / cam.aspect, 1, 1.7), f = 2 * Math.atan(Math.tan((this.fovNow * Math.PI) / 360) * tall) * (180 / Math.PI); if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
}
