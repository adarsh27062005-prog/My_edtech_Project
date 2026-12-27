import * as THREE from "three";
import { ADDED, COMMON as BASE, pipe, SHARED } from "./glsl";
import type { Mood } from "./paint";
import type { Fx, V3 } from "./place";

const COMMON = `${BASE}\n${ADDED}\n`;
const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);

/** Pictures that always face the eye: halos round lamps, flames, chimney smoke, dust in a beam. */
const FACING: Record<string, { move: string; paint: string; additive: boolean; copies: number; upright?: boolean }> = {
  glow: {
    additive: true, copies: 1, move: "c += normalize(cameraPosition - c) * .25; float pulse = 1. + .05 * sin(uTime * 9. + seed * 40.) * sin(uTime * 5.3 + seed * 17.); s *= pulse;",
    paint: "float r = length(q); float a = pow(max(0., 1. - r), 2.6) * .55 + pow(max(0., 1. - r * 3.4), 2.) * .55; col = vC * a * .5; ",
  },
  smoke: {
    additive: false, copies: 9, move: "float t = fract(uTime * .085 + k / 9. + seed); c += vec3(.7 + seed * .3, 0., -.25) * t * t * 2.6 + vec3(sin(uTime * .5 + k) * .12, t * 4.2, 0.); s *= .35 + t * 1.6; vA = smoothstep(0., .12, t) * (1. - t) * .5; ang = k * 2.1 + uTime * .1;",
    paint: "float r = length(q); float n = noise(q * 2.2 + vK * 7.) * .6 + noise(q * 5.1 - vK * 3.) * .4; float a = smoothstep(1., .25, r + (n - .5) * .7); col = mix(vec3(.30,.35,.46), uFog, .35) * (.75 + n * .5); al = a * vA;",
  },
  fire: {
    additive: true, copies: 3, upright: true, move: "c.y += s.y * .92; c.xz += vec2(sin(k * 2.4 + seed), cos(k * 1.7)) * s.x * .28; s *= vec2(1. - k * .16, 1. - k * .13);",
    paint: "vec2 p = vec2(q.x, q.y * .5 + .5); float t = uTime * 1.35 + vK * 3.7; float n = noise(vec2(p.x * 2.6 + vK * 9., p.y * 2.2 - t * 1.9)) * .62 + noise(vec2(p.x * 5.7, p.y * 4.6 - t * 3.1)) * .38; float w = (1. - p.y) * (.42 + .4 * smoothstep(0., .22, p.y)); float wd = abs(p.x + (n - .5) * .75 * p.y) / max(w, .02); float a = smoothstep(1., .15, wd) * smoothstep(1., .42, p.y + (n - .5) * .5) ; a = floor(a * 5. + .5) / 5.; col = mix(vec3(1.5, .30, .04), vec3(1.7, 1.05, .34), smoothstep(.35, .95, a - p.y * .35)) * a * 2.6;",
  },
  embers: {
    additive: true, copies: 9, move: "float t = fract(uTime * (.22 + .13 * fract(k * .37 + seed)) + k * .618 + seed); c += vec3(sin(uTime * 1.9 + k * 4.) * .10 * t + (fract(k * .71) - .5) * .5, t * 1.15, (fract(k * .43) - .5) * .2); s = vec2(.007 + .006 * fract(k * .53)); vA *= smoothstep(0., .1, t) * (1. - t);",
    paint: "col = vec3(1.6, .62, .16) * 5. * smoothstep(1., .2, length(q));",
  },
  steam: {
    additive: false, copies: 5, move: "float t = fract(uTime * .22 + k / 5. + seed); c += vec3(sin(uTime * .9 + k * 2.) * .05, t * .7, 0.); s *= .4 + t; vA = smoothstep(0., .2, t) * (1. - t) * .28;",
    paint: "float r = length(q); float n = noise(q * 2. + vK * 5. - uTime * .3); col = vec3(.8, .8, .78); al = smoothstep(1., .1, r + (n - .5) * .8) * vA;",
  },
};

export function facing(kind: keyof typeof FACING | string, items: { at: V3; size: [number, number]; color?: V3; group?: number; hue?: V3; seed?: number }[], mood: Mood): THREE.Mesh | null {
  const K = FACING[kind]; if (!K || !items.length) return null;
  const n = items.length * K.copies, g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new Float32Array(n * 4), si = new Float32Array(n * 4), co = new Float32Array(n * 3);
  items.forEach((it, i) => { for (let k = 0; k < K.copies; k++) { const j = i * K.copies + k; at.set([...it.at, it.seed ?? (i * .618 + .13) % 1], j * 4); si.set([...it.size, k, (it.group ?? -1) + (it.hue ? 20 : 0)], j * 4); co.set(it.hue ?? it.color ?? [1, 1, 1], j * 3); } });
  g.setAttribute("at", new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute("si", new THREE.InstancedBufferAttribute(si, 4)); g.setAttribute("co", new THREE.InstancedBufferAttribute(co, 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    name: kind, transparent: true, depthWrite: false, blending: K.additive ? THREE.AdditiveBlending : THREE.NormalBlending, defines: pipe(), uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics },
    vertexShader: /* glsl */ `attribute vec4 at, si; attribute vec3 co; ${SHARED} varying vec2 vQ; varying vec3 vC, vP; varying float vK, vA;
      void main(){ vec3 c = (modelMatrix * vec4(at.xyz, 1.)).xyz; vec2 s = si.xy; float seed = at.w, k = si.z, ang = 0.; vQ = position.xy; vK = fract(seed + k * .37); vA = 1.; vC = co;
        if (si.w > -.5) { bool own = si.w > 18.5; vec3 g = uGlow[int((own ? si.w - 20. : si.w) + .5)]; float l = max(g.r, max(g.g, g.b)); vC = own ? co * l * (.72 + .42 * sin(uTime * 3.6 - seed * 6.2832)) : g; vA = l; }
        ${K.move}
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = ${K.upright ? "vec3(0., 1., 0.)" : "vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])"};
        vec2 p = position.xy; p = vec2(p.x * cos(ang) - p.y * sin(ang), p.x * sin(ang) + p.y * cos(ang)) * s; vP = c + rt * p.x + up * p.y; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; varying vec3 vC, vP; varying float vK, vA;
      void main(){ vec2 q = vQ; vec3 col = vec3(0); float al = 1.; ${K.paint}
        float d = distance(vP, cameraPosition);
        ${K.additive ? "float f = (1. - smoothstep(uFogAt.y * .5, uFogAt.y * 1.3, d) * .75) * (1. - smoothstep(1.2, .3, d)); gl_FragColor = vec4(ray(max(col * f, 0.) * min(vA, 1.4)), 1.);" : "gl_FragColor = vec4(finish(col, d, vP.y), al * (1. - smoothstep(.9, .3, d)));"} }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = K.additive ? 6 : 5;
  return mesh;
}

/** Snow, rain or drifting dust in a box that travels with the eye. Flakes are fixed to the world, so walking parts them. */
export function weather(kind: "snow" | "rain" | "dust" | "embers", mood: Mood, count: number): THREE.Object3D {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const s = new Float32Array(count * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = count;
  const V = {
    snow: ["vec3(24., 11., 24.)", "vec3(.55, -1.05, .2)", "vec3(sin(uTime * .9 + seed.w * 30.) * .35, 0., cos(uTime * .7 + seed.x * 40.) * .35)", "vec2(.012 + .02 * seed.w * seed.w)"],
    rain: ["vec3(18., 11., 18.)", "vec3(1.1, -9.5, .5)", "vec3(0.)", "vec2(.0045, .26)"],
    dust: ["vec3(9., 4., 9.)", "vec3(.03, -.02, .02)", "vec3(sin(uTime * .31 + seed.w * 30.) * .3, sin(uTime * .23 + seed.y * 20.) * .2, cos(uTime * .27 + seed.x * 40.) * .3)", "vec2(.0022 + .0026 * seed.w)"],
    embers: ["vec3(12., 6., 12.)", "vec3(.25, .55, .1)", "vec3(sin(uTime * 1.3 + seed.w * 30.) * .3, 0., cos(uTime * 1.1 + seed.x * 40.) * .3)", "vec2(.007 + .006 * seed.w)"],
  }[kind];
  const m = new THREE.ShaderMaterial({
    name: kind, transparent: true, depthWrite: false, blending: kind === "snow" ? THREE.NormalBlending : THREE.AdditiveBlending, defines: pipe(), uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, uAmount: { value: 1 } },
    vertexShader: /* glsl */ `attribute vec4 seed; ${SHARED} uniform float uAmount; varying vec2 vQ; varying float vA, vD;
      void main(){ vec3 box = ${V[0]}; vec3 c = seed.xyz * box + ${V[1]} * uTime * (.75 + .5 * seed.w) + ${V[2]}; vec3 o = vec3(cameraPosition.x, max(cameraPosition.y, 2.), cameraPosition.z) - box * vec3(.5, .38, .5); c = o + mod(c - o, box);
        vec3 e = abs((c - o) / box - .5) * 2.; float edge = 1. - smoothstep(.72, 1., max(e.x, e.z)); vD = distance(c, cameraPosition);
        vec2 s = ${V[3]}; vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = ${kind === "rain" ? "normalize(vec3(-.115, 1., -.05))" : "vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])"};
        vA = edge * smoothstep(.35, 1.3, vD) * step(seed.w * .999, uAmount) * step(.02, c.y); vQ = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(c + rt * position.x * s.x + up * position.y * s.y, 1.); }`,
    fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; varying float vA, vD;
      void main(){ ${{
        snow: "float a = smoothstep(1., .35, length(vQ)) * vA * .85; gl_FragColor = vec4(finish(vec3(.62, .70, .88), vD * .8, 1.), a);",
        rain: "float a = (1. - abs(vQ.x)) * (1. - abs(vQ.y)) * vA; gl_FragColor = vec4(ray(vec3(.42, .5, .62) * a * .16), 1.);",
        dust: "float a = smoothstep(1., .2, length(vQ)) * vA; gl_FragColor = vec4(ray(vec3(.62, .48, .28) * a * .10), 1.);",
        embers: "float a = smoothstep(1., .2, length(vQ)) * vA; gl_FragColor = vec4(ray(vec3(1., .5, .15) * a * 5.), 1.);",
      }[kind]} }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 7;
  return mesh;
}

export const PRINT = { boot: 0, bare: 1, gold: 2, mud: 3, ghost: 4 } as const;

/** Footprints on the ground, up to a few hundred; the oldest gives way to the newest. */
export class Prints {
  readonly mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private h: THREE.InstancedBufferAttribute; private next = 0; private readonly max: number;
  /** Height of the ground, so prints lie on steps and pavements too. */ floor: (x: number, z: number) => number = () => 0;
  constructor(mood: Mood, max = 260) {
    this.max = max; const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage);
    this.h = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); this.h.setUsage(THREE.DynamicDrawUsage); g.setAttribute("a", this.a); g.setAttribute("b", this.b); g.setAttribute("h", this.h); g.instanceCount = max;
    const m = new THREE.ShaderMaterial({
      name: "prints", defines: pipe(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics },
      vertexShader: /* glsl */ `attribute vec4 a, b; attribute float h; ${SHARED} varying vec2 vQ; varying float vK, vA, vD; varying vec3 vP;
        void main(){ float age = uTime - b.x, life = b.y; vK = b.z; vA = age < 0. || life <= 0. ? 0. : smoothstep(0., .18, age) * (1. - smoothstep(life * .7, life, age)); vQ = vec2(position.x * a.w, position.y);
          float c = cos(a.z), s = sin(a.z), k = b.w; vec2 p = position.xy * vec2(.066, .155) * k; vP = vec3(a.x + p.x * c + p.y * s, h + .014, a.y - p.x * s + p.y * c); vD = distance(vP, cameraPosition); if (vA <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; varying float vK, vA, vD; varying vec3 vP;
        float el(vec2 q, vec2 c, vec2 r){ return length((q - c) / r) - 1.; }
        void main(){ vec2 q = vQ; float d;
          if (vK > .5 && vK < 1.5 || vK > 2.5) { d = min(el(q, vec2(-.02, -.66), vec2(.46, .27)), min(el(q, vec2(.20, -.15), vec2(.36, .52)), el(q, vec2(.0, .30), vec2(.66, .30))));
            d = min(d, el(q, vec2(-.46, .80), vec2(.22, .15))); d = min(d, el(q, vec2(-.10, .86), vec2(.15, .11))); d = min(d, el(q, vec2(.18, .80), vec2(.14, .10))); d = min(d, el(q, vec2(.42, .71), vec2(.13, .09))); d = min(d, el(q, vec2(.64, .58), vec2(.12, .08))); }
          else d = min(el(q, vec2(0., .30), vec2(.62, .66)), max(el(q, vec2(0., -.62), vec2(.50, .36)), q.y + .32));
          float e = fwidth(d) * 1.2 + .03, in_ = smoothstep(e, -e, d); if (in_ * vA < .01) discard;
          if (vK > 1.5 && vK < 2.5) { float p = .62 + .38 * sin(uTime * 3.2 - vP.x * 1.4 - vP.z * 1.4); vec3 c = vec3(1., .72, .24) * p; gl_FragColor = vec4(mark(c), in_ * vA * .9); return; }
          if (vK > 3.5) { float p = .6 + .4 * sin(uTime * 4. - vP.z * 2.); gl_FragColor = vec4(mark(vec3(.62, .82, 1.) * p), in_ * vA * .8); return; }
          float rim = smoothstep(-.35, 0., d); vec3 c = vK > 2.5 ? vec3(.055, .030, .014) : mix(vec3(.075, .115, .215), vec3(.24, .32, .50), rim); gl_FragColor = vec4(finish(c, vD, 0.), in_ * vA * (vK > 2.5 ? .78 : .62)); }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.time = mood.u.uTime;
  }
  private time: { value: number };
  /** delay lets a whole trail appear one step after another. */
  add(x: number, z: number, yaw: number, side: 1 | -1, kind: number = PRINT.boot, life = 40, delay = 0, size = 1): number {
    const i = this.next; this.next = (i + 1) % this.max; this.a.setXYZW(i, x, z, yaw, side); this.h.setX(i, this.floor(x, z)); this.h.needsUpdate = true; this.b.setXYZW(i, this.time.value + delay, life, kind, size); this.a.needsUpdate = this.b.needsUpdate = true;
    return i;
  }
  /** Fade one out now. */
  drop(i: number) { const born = this.b.getX(i), age = this.time.value - born; if (age < 0) this.b.setY(i, 0); else this.b.setXYZW(i, this.time.value - 7, 10, this.b.getZ(i), this.b.getW(i)); this.b.needsUpdate = true; }
  clear() { (this.b.array as Float32Array).fill(0); this.b.needsUpdate = true; }
}

/** What feet throw up: powder off snow, dust off a road, drops out of a puddle. The oldest gives way to the newest. */
export class Puffs {
  readonly mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute; private d: THREE.InstancedBufferAttribute; private next = 0; private time: { value: number };
  constructor(mood: Mood, private max = 220) {
    const g = new THREE.InstancedBufferGeometry(), at = (n: number) => { const q = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); q.setUsage(THREE.DynamicDrawUsage); return q; }; g.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = at(4); this.b = at(4); this.c = at(4); this.d = at(3); g.setAttribute("a", this.a); g.setAttribute("b", this.b); g.setAttribute("c", this.c); g.setAttribute("d", this.d); g.instanceCount = max;
    const m = new THREE.ShaderMaterial({
      name: "puffs", defines: pipe(), transparent: true, depthWrite: false, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics },
      vertexShader: /* glsl */ `attribute vec4 a, b, c; attribute vec3 d; ${SHARED} varying vec2 vQ; varying vec3 vC; varying float vA, vD, vS, vK;
        void main(){ float age = uTime - a.w, t = age / max(c.x, .01); if (c.x <= 0. || t < 0. || t > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          float soft = c.z, drag = (1. - exp(-age * 3.4 * soft - age * .2)) / (3.4 * soft + .2); vec3 p = a.xyz + b.xyz * drag; p.y = max(a.y + .012, p.y - .5 * mix(9.8, .5, soft) * age * age); float s = b.w * mix(1., .55 + 2.1 * sqrt(t), soft);
          vA = c.w * mix(1. - smoothstep(.7, 1., t), smoothstep(0., .06, t) * (1. - t) * (1. - t), soft); vQ = position.xy; vC = d; vS = soft; vK = c.y; vD = distance(p, cameraPosition); vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + rt * position.x * s + up * position.y * s * mix(1., .72, soft), 1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; varying vec3 vC; varying float vA, vD, vS, vK;
        void main(){ float r = length(vQ), n = noise(vQ * 2.1 + vK * 40.); float al = mix(smoothstep(1., .55, r), smoothstep(1., .1, r + (n - .5) * .75), vS) * vA; if (al < .01) discard; gl_FragColor = vec4(finish(vC * (.86 + n * .28 * vS), vD, .2), al * smoothstep(.35, .9, vD)); }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.time = mood.u.uTime;
  }
  private one(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, soft: number, alpha: number, c: THREE.Vector3) { const i = this.next; this.next = (i + 1) % this.max; this.a.setXYZW(i, x, y, z, this.time.value); this.b.setXYZW(i, vx, vy, vz, size); this.c.setXYZW(i, life, Math.random(), soft, alpha); this.d.setXYZ(i, c.x, c.y, c.z); this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = this.d.needsUpdate = true; }
  /** A foot comes down or pushes off. fx, fz: which way the stuff flies; wide: all round instead. */
  kick(ground: "snow" | "dust" | "wet" | "floor", x: number, y: number, z: number, fx: number, fz: number, power: number, light: THREE.Vector3, wide = false) {
    const k = { snow: [1.3, 1.36, 1.5, .8], dust: [.86, .70, .50, .42], wet: [.95, 1.08, 1.25, .5], floor: [.70, .62, .52, .15] }[ground], c = new THREE.Vector3(k[0] * Math.max(.05, light.x), k[1] * Math.max(.05, light.y), k[2] * Math.max(.06, light.z)), R = Math.random, n = Math.round((wide ? 15 : 5) * Math.min(1.5, power) + .3);
    if (ground !== "wet") for (let i = 0; i < n; i++) { const a = wide ? (i / n) * 6.283 + R() * .5 : 0, s = (.35 + R() * .5) * power, vx = wide ? Math.sin(a) * s * 1.9 : fx * s * 1.6 + (R() - .5) * .5, vz = wide ? Math.cos(a) * s * 1.9 : fz * s * 1.6 + (R() - .5) * .5; this.one(x + vx * .05, y + .03, z + vz * .05, vx, .3 + R() * 1.0 * power, vz, (.06 + R() * .07) * (.7 + power * .5), .5 + R() * .5, 1, k[3] * Math.min(1, .4 + power * .5), c); }
    if (ground === "snow" || ground === "wet") { const m = Math.round((wide ? 18 : 9) * Math.min(1.5, power)); for (let i = 0; i < m; i++) { const a = R() * 6.283, s = (.4 + R()) * power * (wide ? 1.2 : .55); this.one(x, y + .02, z, Math.sin(a) * s + fx * power * .8, (.9 + R() * 1.5) * Math.min(1.3, power), Math.cos(a) * s + fz * power * .8, ground === "wet" ? .008 + R() * .008 : .009 + R() * .014, .36 + R() * .22, 0, ground === "wet" ? .6 : .9, c); } }
  }
  clear() { (this.c.array as Float32Array).fill(0); this.c.needsUpdate = true; }
}

/** A small star that turns slowly over something worth looking at. */
export class Glints {
  readonly mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private g: THREE.InstancedBufferGeometry;
  constructor(mood: Mood, max = 24) {
    const g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute("a", this.a); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      name: "glints", defines: pipe(), transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics },
      vertexShader: /* glsl */ `attribute vec4 a; varying vec2 vQ; varying float vA; ${SHARED} void main(){ vQ = position.xy; float d = distance(a.xyz, cameraPosition); float t = uTime * 1.7 + a.x * 3.; vA = (.45 + .55 * pow(.5 + .5 * sin(t), 3.)) * (1. - smoothstep(9., 17., d)) * a.w; vec4 p = viewMatrix * vec4(a.xyz, 1.); p.xyz *= 1. - min(.32 / max(.4, -p.z), .5); p.xy += position.xy * (.10 + .012 * d) * (.7 + .3 * vA); gl_Position = projectionMatrix * p; }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; varying float vA; void main(){ vec2 q = abs(vQ); float s = max(0., 1. - (q.x * 9. + q.y)) + max(0., 1. - (q.x + q.y * 9.)) + max(0., 1. - length(q) * 3.4) * .8; gl_FragColor = vec4(mark(vec3(1., .86, .5) * min(s * vA, 1.6)), 1.); }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9;
  }
  /** Shine through walls too (the detective's eye). */
  through(on: boolean) { (this.mesh.material as THREE.ShaderMaterial).depthTest = !on; }
  set(points: readonly (readonly [number, number, number])[], power = 1) { const n = Math.min(points.length, this.a.count); for (let i = 0; i < n; i++) this.a.setXYZW(i, points[i][0], points[i][1], points[i][2], power); this.a.needsUpdate = true; this.g.instanceCount = n; }
}

/** The mark over the next lead: a small gold diamond in the air and a soft ring on the floor where to stand. */
export class Beacon {
  readonly mesh: THREE.Group; private gem: THREE.Mesh; private ring: THREE.Mesh;
  constructor(mood: Mood) {
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const gem = new THREE.ShaderMaterial({
      name: "beacon", defines: pipe(), transparent: true, depthWrite: false, depthTest: false, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics },
      vertexShader: /* glsl */ `varying vec2 vQ; varying float vD; ${SHARED} void main(){ vQ = position.xy; vec4 p = modelViewMatrix * vec4(0., .05 * sin(uTime * 2.2), 0., 1.); vD = -p.z; p.xy += position.xy * (.17 + .026 * max(0., vD - 2.)); gl_Position = projectionMatrix * p; }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; varying float vD; void main(){ vec2 q = vQ * vec2(1.35, 1.); float d = abs(q.x) + abs(q.y), e = fwidth(d) * 1.4; float body = smoothstep(.62 + e, .62 - e, d), edge = body - smoothstep(.44 + e, .44 - e, d), halo = max(0., 1. - length(vQ)) * .38; float p = .8 + .2 * sin(uTime * 3.); vec3 c = mix(vec3(1., .74, .28), vec3(1., .93, .7), smoothstep(.1, -.5, q.x - q.y * .4) * .7); c = mix(c, vec3(.16, .09, .03), edge * .85); float a = max(body, halo * p); if (a < .01) discard; gl_FragColor = vec4(mark(c), a * smoothstep(.7, 1.5, vD)); }`,
    });
    const ring = new THREE.ShaderMaterial({
      name: "beacon-ring", defines: pipe(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics },
      vertexShader: /* glsl */ `varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * .52, .016, position.y * .52, 1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; void main(){ float r = length(vQ), t = fract(uTime * .45); float a = smoothstep(.09, .0, abs(r - .72)) * .55 + smoothstep(.12, 0., abs(r - .72 * t)) * (1. - t) * .5 + max(0., 1. - r) * .16; gl_FragColor = vec4(mark(vec3(1., .74, .3) * a * step(r, 1.)), 1.); }`, side: THREE.DoubleSide,
    });
    this.gem = new THREE.Mesh(q, gem); this.ring = new THREE.Mesh(q, ring); this.gem.renderOrder = 12; this.ring.renderOrder = 2; this.gem.frustumCulled = this.ring.frustumCulled = false; this.mesh = new THREE.Group(); this.mesh.add(this.gem, this.ring); this.mesh.visible = false;
  }
  show(at: THREE.Vector3, stand: readonly [number, number] | null) { this.gem.position.copy(at); this.ring.visible = !!stand; if (stand) this.ring.position.set(stand[0], 0, stand[1]); this.mesh.visible = true; }
  hide() { this.mesh.visible = false; }
}

export function effects(list: Fx[], groups: string[], mood: Mood): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const by = (kind: string) => list.filter((f) => f.kind === kind);
  const add = (kind: string, size: (f: Fx) => [number, number]) => { const m = facing(kind, by(kind).map((f) => ({ at: f.at, size: size(f), color: f.color, group: f.group ? groups.indexOf(f.group) : undefined, hue: f.hue as V3 | undefined, seed: f.seed as number | undefined })), mood); if (m) out.push(m); };
  add("glow", (f) => [(f.size ?? 2) / 2, (f.size ?? 2) / 2]); add("smoke", () => [.5, .5]); add("steam", (f) => [f.size ?? .16, f.size ?? .16]); add("fire", (f) => [(f.size ?? .5) * .62, f.size ?? .5]); add("embers", () => [.01, .01]);
  return out;
}

/** Rockets over the fairground: a few at a time, each a point that climbs and opens into a ball of sparks. */
export class Fireworks {
  readonly mesh: THREE.Points; on = false; onBurst: (() => void) | null = null;
  private at = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, -99)); private hue = Array.from({ length: 6 }, () => new THREE.Color()); private next = 0; private wait = .6;
  constructor(private mood: Mood, private over: V3 = [0, 24, -34]) {
    const per = 120, n = per * 6, dir = new Float32Array(n * 3), who = new Float32Array(n * 2), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), k = .82 + Math.random() * .18; dir.set([r * Math.cos(a) * k, u * k, r * Math.sin(a) * k], i * 3); who.set([Math.floor(i / per), Math.random()], i * 2); }
    g.setAttribute("position", new THREE.BufferAttribute(dir, 3)); g.setAttribute("who", new THREE.BufferAttribute(who, 2));
    const m = new THREE.ShaderMaterial({
      name: "fireworks", defines: pipe(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, uAtF: { value: this.at }, uHueF: { value: this.hue } },
      vertexShader: /* glsl */ `attribute vec2 who; ${SHARED} uniform vec4 uAtF[6]; uniform vec3 uHueF[6]; varying vec3 vC;
        void main(){ int i = int(who.x + .5); vec4 A = uAtF[i]; float t = uTime - A.w, b = t - 1.1; if (t < 0. || b > 2.6) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vC = vec3(0.); return; }
          vec3 p; float size; if (b < 0.) { float k = 1. - (1. - t / 1.1) * (1. - t / 1.1); p = vec3(A.x, mix(2., A.y, k) - who.y * 1.6 * (1. - k), A.z); vC = vec3(1., .7, .35) * .5; size = .09; }
          else { p = A.xyz + position * 6.2 * (1. - exp(-2.1 * b)) - vec3(0., .55 * b * b, 0.); float f = 1. - b / 2.6; vC = mix(vec3(1.), uHueF[i], smoothstep(0., .35, b)) * f * f * (.75 + .5 * sin(uTime * 23. + who.y * 60.)); size = .17; }
          vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, size * projectionMatrix[1][1] * uRes.y * .5 / max(1., -v.z)) * 2.; }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec3 vC; void main(){ float r = length(gl_PointCoord * 2. - 1.); float a = pow(max(0., 1. - r), 1.6); gl_FragColor = vec4(ray(vC * a * 7.), 1.); }`,
    });
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.layers.set(1);
  }
  frame(dt: number) {
    if (!this.on || (this.wait -= dt) > 0) return; this.wait = .5 + Math.random() * 1.1; const i = this.next; this.next = (i + 1) % 6; const [x, y, z] = this.over; this.at[i].set(x + (Math.random() - .5) * 34, y + Math.random() * 8 - 3, z + (Math.random() - .5) * 8, this.mood.u.uTime.value); this.hue[i].setHSL(Math.random(), .95, .58); this.onBurst?.();
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
