import * as THREE from "three";
import { SOFT } from "./drift";
import { ADDED, COMMON as BASE, NEARBY, pipe, SHARED } from "./glsl";
import type { Mood } from "./paint";
import type { Fx, V3 } from "./place";

const COMMON = `${BASE}\n${ADDED}\n`;
const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);

/** Pictures that always face the eye: halos round lamps, flames, smoke, sparks. In move: c the place, s half its size, seed and k which one of the copies, ang a turn, way a direction to be drawn out along, vA how much of it there is. */
const FACING: Record<string, { move: string; paint: string; additive: boolean; copies: number; upright?: boolean }> = {
  // With a film step the lens spreads the light by itself; without one this is all the halo there is.
  glow: {
    additive: true, copies: 1, move: "c += normalize(cameraPosition - c) * .25; float pulse = 1. + .05 * sin(uTime * 9. + seed * 40.) * sin(uTime * 5.3 + seed * 17.); s *= pulse;",
    paint: "float r = length(q); float a = pow(max(0., 1. - r), 2.6) * HALO + pow(max(0., 1. - r * 3.4), 2.) * CORE; col = vC * a * .5; ",
  },
  // Clouds that roll and thin out as they climb. The side towards the moon is lit, and lamps light them from below.
  smoke: {
    additive: false, copies: 12, move: "float t = fract(uTime * .062 + k / 12. + seed); c += vec3(.8 + seed * .3, 0., -.25) * t * t * 3.4 + vec3(sin(uTime * .37 + k * 1.7) * .16 * t, t * 4.8, cos(uTime * .31 + k * 2.3) * .16 * t); s *= .30 + t * 1.9; vA = smoothstep(0., .10, t) * (1. - t) * (1. - t) * .85; ang = k * 2.1 + uTime * .06 * (k > 5.5 ? 1. : -1.);",
    paint: "float r = length(q); vec2 w = q * 1.05 + vK * 17.; float n1 = noise(w * 1.4 + uTime * .06), n = cloud(w + n1 * .55), n2 = cloud(w + n1 * .55 + vSun * .30), a = smoothstep(1., .25, r + (n - .5) * 1.25); float side = clamp(.5 + (n - n2) * 2.6, 0., 1.); col = vC * vec3(.46, .47, .50) * (vL * 1.05 + uMoonC * (.12 + 1.05 * side)); al = a * a * vA * soft(.5);",
  },
  // Tongues that tear off and climb: hot and nearly white low in the middle, red where they end. A candle burns still, a big fire boils.
  fire: {
    additive: true, copies: 5, upright: true, move: "float big = smoothstep(.10, .5, s.y); c.y += s.y * .92; float o = k * 2.4 + seed * 9.; c.xz += vec2(sin(o), cos(o * 1.3)) * s.x * .40 * big * step(.5, k); s *= vec2(1. - k * .10 * big, 1. - k * .15 * big) * (1. + big * .10 * sin(uTime * (2.1 + k * .7) + o)); vS = big; if (big < .5 && k > 1.5) s = vec2(0.);",
    paint: "vec2 p = vec2(q.x, q.y * .5 + .5); float t = uTime * mix(1., 1.45, vS) + vK * 7.3, n = noise(vec2(p.x * 1.9 + vK * 9., p.y * 1.5 - t * 1.25)), m = noise(vec2(p.x * 4.3 - vK * 5. + n * 1.2, p.y * 3.1 - t * 2.3)), f = noise(vec2(p.x * 9.1 + n * 2., p.y * 6.6 - t * 4.1)); float w = mix(.24, .56, vS) * pow(max(0., 1. - p.y), .8) * smoothstep(-.04, .2, p.y) + .012, x = abs(p.x + ((n - .5) * .95 + (m - .5) * .5) * p.y * mix(.22, 1., vS)) / w; float heat = (1. - x * x) * (1.15 - p.y * .8) + ((m - .5) * 1.5 + (f - .5) * .9) * (.12 + p.y) * vS, a = smoothstep(.02, .32, heat -= vS * .75 * (1. - smoothstep(.30, .74, n * .55 + m * .55)) * smoothstep(-.1, .5, p.y + .3)) * smoothstep(1., .8, p.y); vec3 h = mix(mix(vec3(1., .10, .008), vec3(1., .33, .035), smoothstep(.05, .5, heat)), mix(vec3(1., .72, .30), vec3(1., .46, .085), vS), smoothstep(.45, 1.05, heat)); col = h * a * mix(mix(1.05, .22, vS), mix(7.8, 1.25, vS), smoothstep(.1, 1.05, heat)); col = mix(col, vec3(.08, .20, .95) * a, smoothstep(.24, .02, p.y) * .85 * (1. - vS)); col *= soft(.12);",
  },
  // A fire on a hearth: one body of flame with tongues of its own, a tall one behind and two small ones before it. Dark gaps run up through it.
  hearth: {
    additive: true, copies: 3, upright: true, move: "float o = k * 2.4 + seed * 9.; if (k > .5) { c.xz += vec2(cos(o), sin(o)) * s.x * .42; s *= vec2(.52, .60 + .10 * sin(uTime * (1.1 + k * .4) + o)); } c.y += s.y * .97;",
    paint: `vec2 p = vec2(q.x, q.y * .5 + .5); float t = uTime * (1.05 + .25 * vK) + vK * 31., n1 = noise(vec2(p.x * 1.6 + vK * 9., p.y * 1.25 - t * 1.2)), n2 = noise(vec2(p.x * 3.9 - vK * 7. + n1, p.y * 2.5 - t * 2.1)), n3 = noise(vec2(p.x * 9.3 + n1 * 2.2, p.y * 5.2 - t * 3.8));
      float x = p.x + ((n1 - .5) * .75 + (n2 - .5) * .34) * smoothstep(.02, .8, p.y), tall = (.30 + .40 * noise(vec2(x * 2.2 + vK * 17., t * .55)) + .62 * pow(noise(vec2(x * 3.7 - vK * 5., t * .8 + 9.)), 2.2)) * smoothstep(1., .30, abs(x));
      float y = p.y / max(tall, .02), heat = 1. - y + ((n2 - .5) * .62 + (n3 - .5) * .62) * (.22 + p.y * 1.25), a = smoothstep(0., .36, heat) * smoothstep(.004, .17, p.y) * smoothstep(1., .82, p.y);
      a *= 1. - .72 * smoothstep(.62, .30, n2 * .55 + n3 * .45) * smoothstep(.0, .5, p.y + .15); vec3 h = mix(mix(vec3(1., .13, .010), vec3(1., .34, .035), smoothstep(.04, .42, heat)), vec3(1., .56, .13), smoothstep(.42, .95, heat)); col = h * a * (.42 + 1.5 * smoothstep(.05, .85, heat)) * 1.15;`,
  },
  // Light in the air round a fire, without a bright middle of its own.
  halo: { additive: true, copies: 1, move: "c += normalize(cameraPosition - c) * .25;", paint: "col = vC * pow(max(0., 1. - length(q)), 2.6) * HALO * .5;" },
  embers: {
    additive: true, copies: 14, move: "float r1 = fract(k * .37 + seed), r2 = fract(k * .71), r3 = fract(k * .43), t = fract(uTime * (.30 + .22 * r1) + k * .618 + seed), w1 = sin(uTime * 2.3 + k * 4.) * t; c += vec3(w1 * .16 + (r2 - .5) * .5, t * (1.0 + .9 * r1), (r3 - .5) * .2 + cos(uTime * 1.9 + k * 3.) * .06 * t); way = vec3(cos(uTime * 2.3 + k * 4.) * .7, 1.5, 0.); s = vec2(.0024 + .0022 * r2, .010 + .010 * r1); vA *= smoothstep(0., .06, t) * (1. - t) * (.6 + .4 * sin(uTime * 19. + k * 9.));",
    paint: "col = mix(vec3(1., .26, .04), vec3(1., .62, .22), vA) * 16. * smoothstep(1., .1, length(q));",
  },
  // Vapour: one tall veil that curls as it climbs, gathers into threads, widens and is gone. A second behind it moves at its own pace.
  steam: {
    additive: false, copies: 2, upright: true, move: "vS = smoothstep(.35, 1.2, si.x); s = vec2(si.x * 1.15, si.x * 1.5) * (1. - .16 * k); c.y += s.y * .98;",
    paint: `vec2 p = vec2(q.x, q.y * .5 + .5); float t = uTime * (.30 + .07 * vK) + vK * 23., y = clamp(p.y, 0., 1.);
      float bend = y * y * .30 + (noise(vec2(vK * 9., y * 1.7 - t * 1.6)) - .5) * y * 1.15 + (noise(vec2(p.x * 1.6 + vK * 5., y * 4.2 - t * 2.9)) - .5) * .42 * y, w = mix(mix(.055, .17, vS), .46, pow(y, .8)), x = (p.x - bend) / w;
      float f1 = noise(vec2(x * 1.1 + vK * 11., y * 2.6 - t * 2.3)), f2 = noise(vec2(x * 2.3 - vK * 4. + f1 * 1.4, y * 4.4 - t * 3.0)), thread = 1. - abs(f1 + (f2 - .5) * .5 - .5) * 2.6;
      al = exp(-x * x * 1.5) * mix(.30, 1., smoothstep(.0, 1., thread)) * smoothstep(0., mix(.10, .22, vS), y) * pow(max(0., 1. - y), 1.35) * (1. - smoothstep(.8, 1., abs(p.x))) * .62 * soft(.2);
      vec3 l = vL * 1.1 + uMoonC * .45; col = vec3(.92, .94, .97) * l * min(1., .95 / max(.001, max(l.r, max(l.g, l.b))));`,
  },
};

export function facing(kind: keyof typeof FACING | string, items: { at: V3; size: [number, number]; color?: V3; group?: number; hue?: V3; seed?: number }[], mood: Mood): THREE.Mesh | null {
  const K = FACING[kind]; if (!K || !items.length) return null;
  const n = items.length * K.copies, g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new Float32Array(n * 4), si = new Float32Array(n * 4), co = new Float32Array(n * 3);
  items.forEach((it, i) => { for (let k = 0; k < K.copies; k++) { const j = i * K.copies + k; at.set([...it.at, it.seed ?? (i * .618 + .13) % 1], j * 4); si.set([...it.size, k, (it.group ?? -1) + (it.hue ? 20 : 0)], j * 4); co.set(it.hue ?? it.color ?? [1, 1, 1], j * 3); } });
  g.setAttribute("at", new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute("si", new THREE.InstancedBufferAttribute(si, 4)); g.setAttribute("co", new THREE.InstancedBufferAttribute(co, 3)); g.instanceCount = n;
  const d = pipe(), m = new THREE.ShaderMaterial({
    name: kind, transparent: true, depthWrite: false, blending: K.additive ? THREE.AdditiveBlending : THREE.NormalBlending, defines: { ...d, HALO: "DIRECT" in d ? ".55" : ".34", CORE: "DIRECT" in d ? ".55" : ".85" }, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, ...mood.near },
    vertexShader: /* glsl */ `attribute vec4 at, si; attribute vec3 co; ${SHARED} ${NEARBY} varying vec2 vQ, vSun; varying vec3 vC, vP, vL; varying float vK, vA, vS;
      void main(){ vec3 c = (modelMatrix * vec4(at.xyz, 1.)).xyz, way = vec3(0.); vec2 s = si.xy; float seed = at.w, k = si.z, ang = 0.; vQ = position.xy; vK = fract(seed + k * .37); vA = 1.; vS = 0.; vC = co;
        if (si.w > -.5) { bool own = si.w > 18.5; vec3 g = uGlow[int((own ? si.w - 20. : si.w) + .5)]; float l = max(g.r, max(g.g, g.b)); vC = own ? co * l * (1.9 + .9 * sin(uTime * 3.6 - seed * 6.2832)) : ${kind === "fire" ? "co" : "g"}; vA = l; if (own) { float far = distance(c, cameraPosition), w = min(2.4, 1. + .05 * max(0., far - 7.)); s *= w; vC *= mix(1., .8, (w - 1.) / 1.4); } } // the eye sees a far lamp with as wide a halo as a near one
        ${K.move}
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = ${K.upright ? "vec3(0., 1., 0.)" : "vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])"}; if (dot(way, way) > 0.) { vec3 e = normalize(c - cameraPosition); rt = normalize(cross(way, e)); up = cross(rt, e); }
        float ca = cos(ang), sa = sin(ang); vec2 p = position.xy; p = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca) * s; vP = c + rt * p.x + up * p.y; vec2 l = vec2(dot(uMoonD, rt), dot(uMoonD, up)); vSun = vec2(l.x * ca + l.y * sa, l.y * ca - l.x * sa); vL = ${K.additive ? "vec3(0.)" : "uHere + lamplight(vP) * .8"}; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: /* glsl */ `${COMMON} ${SOFT}
      uniform vec3 uMoonC; varying vec2 vQ, vSun; varying vec3 vC, vP, vL; varying float vK, vA, vS; float cloud(vec2 p){ return noise(p * 1.9) * .5 + noise(p * 4.3 + 7.) * .3 + noise(p * 9.1 + 3.) * .2; }
      void main(){ vec2 q = vQ; vec3 col = vec3(0); float al = 1.; ${K.paint}
        float d = distance(vP, cameraPosition);
        ${K.additive ? "float far = (1. - smoothstep(uFogAt.y * .5, uFogAt.y * 1.3, d) * .75) * (1. - smoothstep(1.2, .3, d)); gl_FragColor = vec4(ray(max(col * far, 0.) * min(vA, 1.4)), 1.);" : "gl_FragColor = vec4(finish(col, d, vP.y), al * (1. - smoothstep(.9, .3, d)));"} }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = K.additive ? 6 : 5;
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
  /** A breath in the cold. from: the mouth; fx, fz: where it points; hard: 0 at rest, 1 out of breath; n: which part of the breath. */
  breathe(from: THREE.Vector3, fx: number, fz: number, hard: number, light: THREE.Vector3, vx = 0, vz = 0) { const R = Math.random, v = .55 + hard * .7; this.haze.set(Math.max(.05, light.x) * 2.1, Math.max(.05, light.y) * 2.05, Math.max(.06, light.z) * 1.85); /* mist catches light from every side: brighter than the skin behind it */ this.one(from.x + fx * .03, from.y - .01, from.z + fz * .03, fx * v + vx + (R() - .5) * .10, -.07 + R() * .11, fz * v + vz + (R() - .5) * .10, .030 + R() * .022 + hard * .012, 1.0 + R() * .7, 1, .19 + hard * .09, this.haze); }
  private haze = new THREE.Vector3();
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

/** A car's lamps at night: two bright ones in front, two red ones behind, and the light they throw on the road. Hang it in the car, whose front looks along +z. beam: how much of that light shows (little by day). */
export function headlamps(mood: Mood, beam = 1): THREE.Group {
  const x = .575, y = .668, nose = 2.2, G = new THREE.Group(), eyes = facing("glow", [-x, x].flatMap((a) => [{ at: [a, y, nose + .06] as V3, size: [.95, .95] as [number, number], color: [2.6, 1.95, 1.1] as V3 }, { at: [a * 1.13, y + .032, -nose + .06] as V3, size: [.5, .5] as [number, number], color: [1.5, .07, .03] as V3 }]), mood), q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
  const road = new THREE.Mesh(q, new THREE.ShaderMaterial({
    name: "headlamps", defines: pipe(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics },
    vertexShader: /* glsl */ `varying vec2 vQ; varying vec3 vP; void main(){ vQ = vec2(position.x * 4.2, position.y * .5 + .5); vec4 p = modelMatrix * vec4(vQ.x, .05, ${nose.toFixed(2)} + vQ.y * 10., 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; varying vec3 vP; void main(){ float a = 0.; for (int i = 0; i < 2; i++) { float x = (vQ.x + (i == 0 ? ${x.toFixed(2)} : -${x.toFixed(2)})) / (.24 + vQ.y * 1.55); a += exp(-x * x * 1.8); } a *= smoothstep(0., .06, vQ.y) * pow(max(0., 1. - vQ.y), 1.8) * (.75 + .5 * noise(vP.xz * 1.7)) * (1. - smoothstep(3.4, 4.2, abs(vQ.x))); gl_FragColor = vec4(ray(vec3(1., .79, .50) * a * ${(.62 * beam).toFixed(3)}), 1.); }`,
  })); road.renderOrder = 5; road.frustumCulled = false; if (eyes) G.add(eyes); G.add(road); return G;
}

export function effects(list: Fx[], groups: string[], mood: Mood): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const by = (kind: string) => list.filter((f) => f.kind === kind);
  const add = (kind: string, size: (f: Fx) => [number, number]) => { const m = facing(kind, by(kind).map((f) => ({ at: f.at, size: size(f), color: f.color, group: f.group ? groups.indexOf(f.group) : undefined, hue: f.hue as V3 | undefined, seed: f.seed as number | undefined })), mood); if (m) out.push(m); };
  add("glow", (f) => [(f.size ?? 2) / 2, (f.size ?? 2) / 2]); add("smoke", () => [.5, .5]); add("steam", (f) => [f.size ?? .16, f.size ?? .16]); add("fire", (f) => [(f.size ?? .5) * .62, f.size ?? .5]); add("embers", () => [.01, .01]);
  add("hearth", (f) => [(f.size ?? .7) * .52, (f.size ?? .7) * .50]); add("halo", (f) => [(f.size ?? 2) / 2, (f.size ?? 2) / 2]);
  return out;
}

/** Fireworks. Every star is a point that the graphics card moves along its path, with a tail of the places it has just been. Three sorts: a round
 *  burst, a slow golden willow and a ring. They stand in the puddles, and what they throw on the crowd is in `light`. */
export class Fireworks {
  readonly mesh: THREE.Points; on = false; onBurst: (() => void) | null = null; /** What the bursts add to the light on everything below them, at this moment. */ readonly light = new THREE.Vector3();
  private at = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, -99)); private hue = Array.from({ length: 6 }, () => new THREE.Vector4()); private next = 0; private wait = .6;
  constructor(private mood: Mood, private over: V3 = [0, 24, -34]) {
    const stars = 104, tail = 8, n = (stars * tail + 1) * 6, dir = new Float32Array(n * 3), who = new Float32Array(n * 3), g = new THREE.BufferGeometry(); let q = 0;
    for (let f = 0; f < 6; f++) {
      for (let i = 0; i < stars; i++) { const u = 1 - (2 * i + 1) / stars, a = i * 2.39996 + f, r = Math.sqrt(1 - u * u), k = .86 + Math.random() * .14, own = Math.random(); for (let j = 0; j < tail; j++, q++) { dir.set([r * Math.cos(a) * k, u * k, r * Math.sin(a) * k], q * 3); who.set([f, own, j / tail], q * 3); } }
      who.set([f, .5, -1], q++ * 3); // the flash, and the smoke it lights up
    }
    g.setAttribute("position", new THREE.BufferAttribute(dir, 3)); g.setAttribute("who", new THREE.BufferAttribute(who, 3));
    const m = new THREE.ShaderMaterial({
      name: "fireworks", defines: pipe(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, uAtF: { value: this.at }, uHueF: { value: this.hue } },
      vertexShader: /* glsl */ `attribute vec3 who; ${SHARED} uniform vec4 uAtF[6], uHueF[6]; varying vec3 vC; varying float vS;
        #define AWAY { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        void main(){
          int i = int(who.x + .5); vec4 A = uAtF[i], H = uHueF[i]; bool willow = H.w > .5 && H.w < 1.5, ring = H.w > 1.5; float now = uTime - A.w, life = willow ? 3.7 : 2.7, lag = who.z, own = who.y, size; vec3 p; vC = vec3(0.); vS = 0.;
          if (now < 0. || now - 1.1 > life) AWAY
          if (lag < 0.) { float b = now - 1.1; if (b < 0.) AWAY p = A.xyz; size = 5. + 5. * (1. - exp(-3. * b)); vC = mix(H.rgb, vec3(1.), .5 * exp(-b * 9.)) * (exp(-b * 7.) + .16 * exp(-b * 1.6)); vS = 1.; }
          else {
            float R = willow ? 7.6 : 6.4, drag = willow ? 1.5 : 2.2, fast = now < 1.1 ? 22. * (1.1 - now) : R * drag * exp(-drag * (now - 1.1)), t = now - lag * min(willow ? .8 : .5, (willow ? 2.4 : 1.35) / (fast + .5)), b = t - 1.1; if (t < 0.) AWAY   // the tail is as long as a star's path of the last moment, in metres
            if (now < 1.1) { if (own > .16) AWAY float k = 1. - t / 1.1; p = vec3(A.x + sin(t * 9. + A.x) * .10, mix(A.y, 1.5, k * k) - own * 6. * lag, A.z); vC = vec3(1., .64, .28) * (1. - lag) * .7; size = .10; }
            else {
              if (b < 0.) AWAY vec3 d = position; if (ring) { d = normalize(vec3(d.x, d.y * .05, d.z)); float a = A.x * .7; d = vec3(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a) + d.z * .35, d.z * .93); }
              p = A.xyz + d * R * (1. - exp(-drag * b)) - vec3(0., (willow ? .95 : .55) * b * b, 0.);
              float f = 1. - (now - 1.1) / life, dim = 1. - lag, w = .75 + .25 * sin(uTime * 23. + own * 60.); if (!willow && own > .55 && f < .42) w = step(.72, fract(uTime * 7.3 + own * 31.)) * 3.2;
              vC = (willow ? mix(vec3(1., .86, .52), vec3(1., .50, .13), smoothstep(0., 1.7, b)) : mix(vec3(1., .96, .88), H.rgb, smoothstep(0., .3, b))) * f * f * dim * sqrt(dim) * w * 1.2; size = (willow ? .13 : .115) * (1. - .55 * lag);
            }
          }
          vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, size * projectionMatrix[1][1] * uRes.y * .5 / max(1., -v.z)) * 2.; }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec3 vC; varying float vS; void main(){ float r = length(gl_PointCoord * 2. - 1.), a = vS > .5 ? pow(max(0., 1. - r), 2.4) * .30 : pow(max(0., 1. - r), 1.6); gl_FragColor = vec4(ray(vC * a * 7.), 1.); }`,
    });
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
  }
  frame(dt: number) {
    const now = this.mood.u.uTime.value; let live = this.on; this.light.set(0, 0, 0);
    for (let i = 0; i < 6; i++) { const b = now - this.at[i].w - 1.1, h = this.hue[i]; if (b < 3.8) live = true; if (b > 0 && b < 2.6) { const k = .085 * Math.exp(-b * 2) * Math.min(1, b * 14); this.light.x += h.x * k; this.light.y += h.y * k; this.light.z += h.z * k; } }
    this.mesh.visible = live; if (!this.on || (this.wait -= dt) > 0) return;
    this.wait = .45 + Math.random() * 1.1; const i = this.next, [x, y, z] = this.over, sort = Math.random() < .5 ? 0 : Math.random() < .5 ? 1 : 2, c = new THREE.Color().setHSL(Math.random(), .95, .58); this.next = (i + 1) % 6;
    this.at[i].set(x + (Math.random() - .5) * 34, y + Math.random() * 8 - 3, z + (Math.random() - .5) * 8, now); if (sort === 1) this.hue[i].set(1, .60, .22, 1); else this.hue[i].set(c.r, c.g, c.b, sort); this.onBurst?.();
  }
  /** An empty sky at once. */
  clear() { this.on = this.mesh.visible = false; this.wait = .6; this.light.set(0, 0, 0); for (const a of this.at) a.w = -99; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
