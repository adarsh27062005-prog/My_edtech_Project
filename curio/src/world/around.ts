import * as THREE from "three";
import { QUAD } from "./glsl";
import type { Mood } from "./paint";
import { LAYER } from "./shadow";
import { frame } from "./squares";

// What shiny things reflect when the screen can't tell them: six pictures of the place, taken from near the
// player. When the player has moved on, or the lights have changed, six new ones are taken, one a frame, and
// melted into the old, so nothing jumps.

const FACE = /* glsl */ `uniform samplerCube map; uniform int uFace; uniform float uA; varying vec2 vUv; void main(){ vec2 q = vUv * 2. - 1.; vec3 d = uFace == 0 ? vec3(1., -q.y, -q.x) : uFace == 1 ? vec3(-1., -q.y, q.x) : uFace == 2 ? vec3(q.x, 1., q.y) : uFace == 3 ? vec3(q.x, -1., -q.y) : uFace == 4 ? vec3(q.x, -q.y, 1.) : vec3(-q.x, -q.y, -1.); gl_FragColor = vec4(textureLod(map, d, 0.).rgb, uA); }`;

export class Around {
  /** In a room even small things show in what shines: everything in full there. */ full = false;
  private front: THREE.WebGLCubeRenderTarget; private back: THREE.WebGLCubeRenderTarget; private cams: THREE.CubeCamera; private at = new THREE.Vector3(); private next = new THREE.Vector3(); private face = -1; private melt = 0; private sum = -1; private scene = new THREE.Scene(); private mat: THREE.ShaderMaterial; private quad = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private lum = .3;
  constructor(private r: THREE.WebGLRenderer, private mood: Mood, size = 128) {
    const make = (mips: boolean) => new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false }); this.front = make(true); this.back = make(false);
    this.cams = new THREE.CubeCamera(.15, 160, this.back); this.cams.layers.set(LAYER.look); this.cams.coordinateSystem = r.coordinateSystem; this.cams.updateCoordinateSystem();
    this.mat = new THREE.ShaderMaterial({ name: "melt", vertexShader: "varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: FACE, uniforms: { map: { value: this.back.texture }, uFace: { value: 0 }, uA: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false }); const m = new THREE.Mesh(QUAD, this.mat); m.frustumCulled = false; this.scene.add(m); mood.u.uEnv.value = this.front.texture;
  }
  private shoot(scene: THREE.Scene, i: number, to: THREE.WebGLCubeRenderTarget) { const u = this.mood.u, live = u.uLive.value, wet = u.uWet.value, torch = u.uTorchAt.value.w, dark = u.uDark.value, r = this.r; u.uLive.value = 0; u.uWet.value = 0; u.uTorchAt.value.w = 0; u.uDark.value = 0; r.setRenderTarget(to, i); r.setClearColor(0, 1); r.clear(); frame(this.full ? 0 : to.height); r.render(scene, this.cams.children[i] as THREE.Camera); r.setRenderTarget(null); u.uLive.value = live; u.uWet.value = wet; u.uTorchAt.value.w = torch; u.uDark.value = dark; }
  private blend(i: number, a: number, last: boolean) { this.mat.uniforms.uFace.value = i; this.mat.uniforms.uA.value = a; const r = this.r, auto = r.autoClear; r.autoClear = false; this.front.texture.generateMipmaps = last; r.setRenderTarget(this.front, i); r.render(this.scene, this.quad); r.setRenderTarget(null); this.front.texture.generateMipmaps = true; r.autoClear = auto; }
  /** Its own shader, prepared beside the others. */ ready() { return this.r.compileAsync(this.scene, this.quad).catch(() => undefined); }
  private stand(p: THREE.Vector3) { this.cams.position.copy(p); this.cams.updateMatrixWorld(true); }
  /** All six at once: a place has just been opened. lum: how light it is there. */
  open(scene: THREE.Scene, at: THREE.Vector3, lo: THREE.Vector3, hi: THREE.Vector3, lum: number, sum: number) {
    const u = this.mood.u; u.uEnvLo.value.copy(lo); u.uEnvHi.value.copy(hi); this.face = -1; this.melt = 0; this.at.copy(at); this.stand(at); this.sum = sum; this.lum = lum;
    // Twice: the second time, shiny things in the pictures already have something to reflect.
    for (let k = 0; k < 2; k++) { u.uEnvAt.value.set(at.x, at.y, at.z, k); for (let i = 0; i < 6; i++) this.shoot(scene, i, this.back); for (let i = 0; i < 6; i++) this.blend(i, 1, i === 5); } u.uEnvLum.value = Math.max(.01, lum); u.uEnvAt.value.w = 1;
  }
  /** at: where the player's eyes are; lum: how light it is there; sum: how bright all changing lights are together. */
  tick(scene: THREE.Scene, at: THREE.Vector3, lum: number, sum: number) {
    const u = this.mood.u; if (this.sum < 0) return;
    if (this.melt > 0) { const n = this.melt, a = n <= 1 ? 1 : .22; for (let i = 0; i < 6; i++) this.blend(i, a, i === 5); u.uEnvAt.value.x += (this.at.x - u.uEnvAt.value.x) * a; u.uEnvAt.value.z += (this.at.z - u.uEnvAt.value.z) * a; u.uEnvLum.value += (this.lum - u.uEnvLum.value) * a; this.melt--; return; }
    if (this.face >= 0) { this.shoot(scene, this.face, this.back); if (++this.face > 5) { this.face = -1; this.melt = 14; this.at.copy(this.next); this.lum = Math.max(.01, lum); } return; }
    if (this.at.distanceTo(at) > 5 || Math.abs(sum - this.sum) > .12 * (this.sum + .15)) { this.next.copy(at); this.sum = sum; this.stand(at); this.face = 0; }
  }
  dispose() { this.front.dispose(); this.back.dispose(); this.mat.dispose(); }
}
