import * as THREE from "three";
import { AROUND, COMMON, LIVE, PIPE, pipe } from "./glsl";
import type { Mood } from "./paint";
import type { Person } from "./person";
import { depthMaterial, LAYER } from "./shadow";
import { OWN_F } from "./skin";

// What people carry. A torch gets its light the way the hand that holds it does (skin.ts): the soft light of the
// spot, the two lamps that count most there, and the surroundings mirrored in its chrome.

type V3 = readonly [number, number, number];
type Turned = { /** Height along the axis and radius, from the back to the front. */ rings: readonly (readonly [z: number, r: number])[]; tint: V3; /** Roughness, metal, how much it glows. */ made: V3; /** One rounded surface instead of one with edges. */ soft?: boolean };

const V = /* glsl */ `
attribute vec3 tint, made; varying vec3 vT, vM, vP; centroid varying vec3 vN;
void main(){ vT = tint; vM = made; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }`;

const F = /* glsl */ `
precision highp sampler2DShadow;
${COMMON}
${LIVE}
#ifndef DIRECT
${AROUND}
#endif
${OWN_F}
uniform float uOn; varying vec3 vT, vM, vP; centroid varying vec3 vN;
vec3 side(vec3 n){ vec3 s = n * n; return s.x * (n.x > 0. ? uCube(0) : uCube(1)) + s.y * (n.y > 0. ? uCube(2) : uCube(3)) + s.z * (n.z > 0. ? uCube(4) : uCube(5)); }
void main(){
  float dist = distance(vP, cameraPosition), rough = vM.x, metal = vM.y; vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
  vec3 all = (uCube(0) + uCube(1) + uCube(2) + uCube(4) + uCube(5)) * .2; for (int i = 0; i < 2; i++) all += uKeyC(i).rgb * .16;
  vec3 lit = max(side(n) * 1.18, all * .42) + all * .10, shine = vec3(0), f0 = mix(vec3(.045), vT, metal);
  #ifndef DIRECT
  rough = calm(rough, n);
  #endif
  for (int i = 0; i < 2; i++) {
    vec3 c = uKeyC(i).rgb; if (c.r + c.g + c.b <= 0.) continue; vec4 K = uKey(i); vec3 l = K.w > 0. ? K.xyz - vP : K.xyz; float r2 = dot(l, l); l /= sqrt(r2); if (K.w > 0.) c *= min(K.w / r2, 2.6);
    #ifdef CAST
    if (uKeyC(i).a > -.5) c *= shade(int(uKeyC(i).a + .5), vP, n * 1.6);
    #endif
    float nl = max(dot(n, l), 0.); lit += c * nl;
    #ifdef DIRECT
    shine += c * step(.001, nl) * pow(max(dot(reflect(-v, n), l), 0.), 24.) * 1.6;
    #else
    shine += c * 3.14159 * smoothstep(0., .14, nl) * glint(n, v, l, rough) * (f0 + (1. - f0) * pow(1. - max(dot(normalize(l + v), v), 0.), 5.));
    #endif
  }
  #ifdef DIRECT
  vec3 c = vT * mix(lit, side(reflect(-v, n)) * .7 + shine, metal);                  // no mirror picture here: chrome shows the light of the side it faces
  #else
  vec2 e = mirrored(rough, max(dot(n, v), .02)); shine += around(vP, reflect(-v, n), rough) * (f0 * e.x + e.y); vec3 c = vT * lit * (1. - metal) + shine;
  #endif
  gl_FragColor = vec4(finish(c + vec3(4.2, 3.3, 2.) * vM.z * uOn, dist, vP.y), 1.);
}`;

/** Things turned on a lathe, all in one shape; `more` adds small boxes: middle, half sizes. */
function turned(parts: Turned[], more: { at: V3; half: V3; tint: V3; made: V3 }[] = [], seg = 24): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], T: number[] = [], M: number[] = [], I: number[] = [], put = (p: V3, n: V3, t: V3, m: V3) => { P.push(...p); N.push(...n); T.push(...t); M.push(...m); return P.length / 3 - 1; };
  for (const { rings, tint, made, soft } of parts) {
    const slope = rings.slice(1).map(([z, r], i) => { const dz = z - rings[i][0], dr = r - rings[i][1], l = Math.hypot(dz, dr) || 1; return [dz / l, -dr / l] as const; });
    slope.forEach((s, i) => {
      const ends = [0, 1].map((k) => { const o = soft ? slope[i + (k ? 1 : -1)] ?? s : s, a = s[0] + o[0], b = s[1] + o[1], l = Math.hypot(a, b) || 1; return [a / l, b / l] as const; }), row: number[][] = [[], []];
      for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); for (const k of [0, 1]) { const [z, r] = rings[i + k]; row[k].push(put([r * c, r * q, z], [ends[k][0] * c, ends[k][0] * q, ends[k][1]], tint, made)); } }
      for (let j = 0; j < seg; j++) { const a = row[0][j], b = row[1][j], c = row[1][j + 1], d = row[0][j + 1]; if (rings[i][1] > 1e-5) I.push(a, d, b); if (rings[i + 1][1] > 1e-5) I.push(d, c, b); }
    });
  }
  for (const { at, half, tint, made } of more) for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) {
    const n = [0, 0, 0], u = [0, 0, 0], w = [0, 0, 0]; n[ax] = s; u[(ax + 1) % 3] = half[(ax + 1) % 3]; w[(ax + 2) % 3] = half[(ax + 2) % 3] * s; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => put([0, 1, 2].map((k) => at[k] + n[k] * half[k] + u[k] * a + w[k] * b) as unknown as V3, n as unknown as V3, tint, made)); I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("tint", new THREE.Float32BufferAttribute(T, 3)); g.setAttribute("made", new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); return g;
}

const CHROME: Pick<Turned, "tint" | "made"> = { tint: [.62, .62, .60], made: [.16, 1, 0] }, RED = { tint: [.44, .022, .018] as V3, made: [.2, 0, 0] as V3 }, GRIP = { tint: [.02, .02, .022] as V3, made: [.62, 0, 0] as V3 };
const ribs = Array.from({ length: 13 }, (_, i) => { const z = -.048 + i * .0045; return [[z, .0166], [z + .0009, .0176], [z + .0032, .0176], [z + .0041, .0166]] as const; }).flat();

/** A tin torch: red enamel, a ribbed grip, chrome at both ends. It looks along its own +z and is held at its middle. */
const torchShape = () => turned([
  { rings: [[-.088, 0], [-.088, .0125], [-.0865, .0155], [-.084, .0168], [-.071, .0168], [-.070, .0160]], ...CHROME },
  { rings: [[-.070, .0163], [-.049, .0163]], ...RED }, { rings: ribs, ...GRIP }, { rings: [[.0105, .0163], [.040, .0163]], ...RED },
  { rings: [[.040, .0163], [.040, .0186], [.044, .0190], [.048, .0186]], ...CHROME, soft: true }, { rings: [[.048, .0186], [.054, .0196], [.062, .0226], [.070, .0266], [.075, .0288]], ...CHROME, soft: true },
  { rings: [[.075, .0288], [.0755, .0300], [.084, .0300], [.0855, .0288], [.0855, .0262], [.0800, .0250]], ...CHROME },
  { rings: [[.0800, .0250], [.0815, .0200], [.0824, .0125], [.0828, 0]], tint: [.36, .38, .38], made: [.06, 0, 1], soft: true },
], [{ at: [0, .0172, .026], half: [.0052, .0016, .0105], tint: [.62, .62, .60], made: [.22, 1, 0] }, { at: [0, .0194, .029], half: [.0036, .0012, .0040], tint: [.03, .03, .032], made: [.5, 0, 0] }]);

export class Torch {
  readonly root = new THREE.Group(); private skin: THREE.ShaderMaterial; private dark: THREE.ShaderMaterial | null = null; private shape = torchShape(); private readonly to = new THREE.Vector3();
  constructor(mood: Mood) {
    this.skin = new THREE.ShaderMaterial({ name: "held", defines: pipe(), vertexShader: V, fragmentShader: F, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, uOwn: { value: new Float32Array(64) }, uOn: { value: 1 } } });
    this.root.add(new THREE.Mesh(this.shape, this.skin)); this.root.visible = false;
    if (PIPE.cast) { this.dark = depthMaterial(); const d = new THREE.Mesh(this.shape, this.dark); d.layers.set(LAYER.depth); d.layers.enable(LAYER.caster); this.root.add(d); }
  }
  /** Into p's right hand, pointing along d, shining so brightly. at: where its light begins. False if that hand is nowhere to be seen. */
  hold(p: Person, d: THREE.Vector3, on: number, at?: THREE.Vector3): boolean {
    const o = this.root.position; if (!p.joint("handR", o)) { this.root.visible = false; return false; }
    if (p.joint("fingersR", this.to)) o.lerp(this.to, .8);
    o.addScaledVector(d, .030); this.root.lookAt(this.to.copy(o).add(d)); this.skin.uniforms.uOwn.value = p.parcel; this.skin.uniforms.uOn.value = on; this.root.visible = p.fade > .5; at?.copy(o).addScaledVector(d, .1); return true;
  }
  drop() { this.root.visible = false; }
  dispose() { this.root.removeFromParent(); this.shape.dispose(); this.skin.dispose(); this.dark?.dispose(); }
}
