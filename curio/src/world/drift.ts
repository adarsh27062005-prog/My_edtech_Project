import * as THREE from "three";
import { ADDED, COMMON, NEARBY, pipe, SHARED } from "./glsl";
import type { Mood } from "./paint";
import type { V3 } from "./place";
import { LAYER, phase } from "./shadow";

// Everything that falls or floats: snow, rain and where its drops burst, powder blown along the ground, motes of dust,
// moths round a lamp, fireflies, leaves. The program moves none of it: every speck has its own few random numbers, and
// the graphics card works out from the clock where it is. All of it is lit by the lamps nearby, so rain glows under a
// street lamp and is hardly there beyond it. Specks close to the lens are out of focus, like in a film.

const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);

/** How high the topmost thing is at every point of a place, seen from straight above. Rain and snow stop there, and that is where drops burst. */
export class Cover {
  readonly u = { uCover: { value: null as THREE.Texture | null }, uCoverAt: { value: new THREE.Vector4(0, 0, 1, 1) }, uCoverY: { value: new THREE.Vector2(0, 0) } }; private map: THREE.WebGLRenderTarget | null = null;
  draw(r: THREE.WebGLRenderer, scene: THREE.Object3D, box: THREE.Box3, bounds: readonly (readonly [number, number])[], size: number) {
    if (!this.map) { const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; this.map = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false, generateMipmaps: false, depthTexture: d }); }
    const xs = bounds.map((p) => p[0]), zs = bounds.map((p) => p[1]), m = 26, x0 = Math.max(box.min.x, Math.min(...xs) - m), x1 = Math.min(box.max.x, Math.max(...xs) + m), z0 = Math.max(box.min.z, Math.min(...zs) - m), z1 = Math.min(box.max.z, Math.max(...zs) + m), top = box.max.y + 1, deep = top - box.min.y + 1;
    const c = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 0, deep); c.position.set((x0 + x1) / 2, top, (z0 + z1) / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z); c.updateMatrixWorld(); c.layers.set(LAYER.still);
    phase.value.set(1, 0, 0, 2); r.setRenderTarget(this.map); r.setClearColor(0, 0); r.clear(); r.render(scene, c); r.setRenderTarget(null); phase.value.set(0, 0, 0, 0);
    this.u.uCover.value = this.map.depthTexture; this.u.uCoverAt.value.set(x0, z1, 1 / (x1 - x0), -1 / (z1 - z0)); this.u.uCoverY.value.set(top, deep);
  }
  dispose() { this.map?.depthTexture?.dispose(); this.map?.dispose(); this.map = null; }
}

const HEAD = /* glsl */ `attribute vec4 seed, own; ${SHARED} ${NEARBY}
uniform sampler2D uCover; uniform vec4 uCoverAt; uniform vec2 uCoverY; uniform vec3 uTintA, uTintB; varying vec2 vQ; varying vec3 vP, vL, vM, vC;
#define AWAY { gl_Position = vec4(2., 2., 2., 1.); return; }
/** Height of whatever lies under the open sky here: the ground, a roof, a branch. */
float ground(vec2 p){ vec2 q = (p - uCoverAt.xy) * uCoverAt.zw; if (uCoverY.y <= 0. || max(abs(q.x - .5), abs(q.y - .5)) > .5) return 0.; return uCoverY.x - textureLod(uCover, q, 0.).r * uCoverY.y; }
/** Keeps a speck in a box that goes along with the eye, without moving it in the world. edge: 1 inside, 0 at the walls of the box. */
vec3 box(vec3 c, vec3 size, float low, out float edge){ vec3 o = cameraPosition - size * vec3(.5, low, .5); c = o + mod(c - o, size); vec3 e = abs((c - o) / size - .5) * 2.; edge = (1. - smoothstep(.7, 1., max(e.x, e.z))) * (1. - smoothstep(.86, 1., e.y)); return c; }
/** Half a point of the screen at distance d, in metres: nothing is drawn finer than that, only fainter. */
float point(float d){ return d / (projectionMatrix[1][1] * uRes.y); }
/** Puts the picture at c, turned to the eye and drawn out along v. */
void lay(vec3 c, vec3 v, float w, float h){ vec3 e = normalize(c - cameraPosition), a = normalize(cross(v + vec3(.001, 0., .002), e)), b = cross(a, e); vP = c + a * position.x * w + b * position.y * h; vQ = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }
float clear(float d){ return 1. - smoothstep(uFogAt.x, uFogAt.y, d) * .92; }
`;

type Kind = { many: number; /** What part of them goes into the near box, and what part into the near and the middle one. */ split?: [number, number]; add: boolean; move: string; paint: string; flat?: boolean };
const KINDS = {
  snow: {
    many: 4400, split: [.13, .50], add: false,
    move: /* glsl */ `vec3 size = own.w < .5 ? vec3(8., 6., 8.) : own.w < 1.5 ? vec3(26., 13., 26.) : vec3(76., 26., 76.); float edge, t = uTime, s = .0055 + .011 * own.x * own.x; vec3 v = vec3(.55, -.8 - .6 * own.y, .2);
      vec3 c = box(seed.xyz * size + v * t + vec3(sin(t * .31) * 1.3, 0., sin(t * .23 + 1.) * .8) + vec3(sin(t * (.7 + own.z) + seed.w * 40.), 0., cos(t * (.6 + own.x) + seed.x * 40.)) * .24, size, .42, edge); if (c.y < ground(c.xz)) AWAY
      float d = distance(c, cameraPosition), fine = max(s, point(d) * 2.), lens = .011 * max(0., 1. - d / 3.2), r = fine + lens; vM = vec3(edge * (s * s) / (fine * fine) * pow(fine / r, 2.) * smoothstep(.4, 1.5, d), lens / r, d); vL = uHere * 1.1 + uMoonC * .5 + min(lamplight(c) * 1.5, 1.3); lay(c, v, r, r + length(v) * .011 * (1. - .75 * lens / r));`,
    paint: "float r = length(vQ), a = mix(smoothstep(1., .2, r), (1. - r * r) * (1. - r * r) * .95, smoothstep(.2, .6, vM.y)) * vM.x; if (a < .004 || r > 1.) discard; gl_FragColor = vec4(finish(vec3(.92, .95, 1.) * vL, vM.z, vP.y), a);",
  },
  rain: {
    many: 4600, split: [.10, .50], add: true,
    move: /* glsl */ `vec3 size = own.w < .5 ? vec3(7., 7., 7.) : own.w < 1.5 ? vec3(22., 13., 22.) : vec3(60., 24., 60.); float edge; vec3 v = vec3(1.1, -9.2 - 1.5 * own.y, .5), c = box(seed.xyz * size + v * uTime, size, .36, edge); if (c.y < ground(c.xz)) AWAY
      float d = distance(c, cameraPosition), s = .0012 + .0008 * own.x, fine = max(s, point(d) * 1.2), lens = .0042 * max(0., 1. - d / 2.6), r = fine + lens; vM = vec3(edge * (s / fine) * pow(fine / r, 1.4) * smoothstep(.2, .9, d) * min(1., .08 + d * .19) * clear(d), 0., d); /* a drop near the lens crosses the picture faster and leaves less light on each spot */ vL = uHere * .7 + uMoonC * .35 + min(lamplight(c) * 1.3, 1.8); lay(c, v, r, .09 + .05 * own.x);`,
    paint: "float a = (1. - vQ.x * vQ.x) * (1. - abs(vQ.y)) * vM.x; gl_FragColor = vec4(ray(vL * vec3(.86, .94, 1.) * a * .8), 1.);",
  },
  splash: {
    many: 1500, add: true,
    move: /* glsl */ `float T = .42 + .3 * own.x, k = uTime / T + own.z * 7., n = floor(k), t = fract(k) * T / (.13 + .08 * own.y); if (t > 1.) AWAY
      vec2 h = fract(seed.xy + n * vec2(.7548777, .5698403)), way = -vec2(viewMatrix[0][2], viewMatrix[2][2]), o = cameraPosition.xz + way * 6. - 9.; vec3 c; c.xz = o + mod(h * 18. - o, 18.); c.y = ground(c.xz); float d = distance(c, cameraPosition), r = max(.012 + .018 * own.y * own.y, point(d) * 2.4); if (d > 16.) AWAY vC = vec3(smoothstep(3.5, 9., r / point(d)));
      vM = vec3(t, own.x, (1. - smoothstep(9., 16., d)) * smoothstep(.4, 1.2, d)); vL = uHere * .8 + uMoonC * .35 + lamplight(c + vec3(0., .05, 0.)) * 1.3; vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vQ = position.xy; vP = c + rt * position.x * r + vec3(0., (position.y + 1.) * r * .8, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); gl_Position.z -= .002 * gl_Position.w;`,
    paint: /* glsl */ `float t = vM.x, up = vQ.y * .5 + .5, x = abs(vQ.x);
      // A thin wall of water opens like a crown and falls back; a few drops leave its rim.
      float wide = .16 + .62 * t, high = .85 * t * (1. - t) * 3.2, rim = wide * (.55 + .45 * clamp(up / max(high, .05), 0., 1.)); float a = smoothstep(.13, .0, abs(x - rim)) * step(up, high + .03) * smoothstep(0., .1, up + .05) * .8 + smoothstep(.10, 0., up) * smoothstep(wide + .15, wide, x) * .55; a *= 1. - t * .7;
      for (int i = 0; i < 4; i++) { float f = float(i), h = hash(vec2(f + 1., floor(vM.y * 97.))), s = (f - 1.5) * .42 + (h - .5) * .3; vec2 q = vec2(vQ.x - s * (.35 + 1.1 * t), (up - (.55 + .6 * h) * t * (1.25 - t) * 1.9) * .9); a += smoothstep(.075, .02, length(q)) * smoothstep(.12, .3, t) * (1. - t) * 1.3; }
      a = mix(smoothstep(.95, 0., length(vec2(x, (up - .2) * 1.7))) * (1. - t) * .55, a, vC.x);   // from afar only a glint is left of it
      gl_FragColor = vec4(ray(vL * vec3(.88, .95, 1.) * min(a, 1.4) * vM.z * .75), 1.);`,
  },
  // Loose snow that the wind drives along in long, thin veils.
  powder: {
    many: 46, add: false,
    move: /* glsl */ `vec3 way = vec3(.94, 0., .34); vec2 s = vec2(1.7 + 2.0 * own.x, .10 + .16 * own.y); float t = uTime, edge; vec3 c = box(vec3(seed.x, 0., seed.z) * vec3(34., 1., 34.) + way * t * (2.4 + 1.6 * own.y), vec3(34., 1., 34.), .5, edge); float y = ground(c.xz), e = ground(c.xz + way.xz * 1.2), f = ground(c.xz - way.xz * 1.2); if (abs(e - y) + abs(f - y) > .5) AWAY
      float d = distance(vec3(c.x, y, c.z), cameraPosition), gust = smoothstep(.15, .95, sin(t * .43 + c.x * .09 + own.z * 1.5) * .5 + .5); vM = vec3(gust * edge * smoothstep(1.2, 3.4, d) * .34, own.z * 40., d); vL = uHere * 1.1 + uMoonC * .6 + lamplight(vec3(c.x, y + .3, c.z)) * 1.1;
      vQ = position.xy; vP = vec3(c.x, y + .02, c.z) + way * position.x * s.x + vec3(0., (position.y + 1.) * s.y + position.x * (e - f) * .5 * s.x / 1.2, 0.) + vec3(-.34, 0., .94) * position.y * .25; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);`,
    paint: "float n = noise(vec2(vQ.x * 2.6 - uTime * 1.3 + vM.y, vQ.y * 1.8 + vM.y)) * .6 + noise(vec2(vQ.x * 7. - uTime * 2.6, vQ.y * 5. - vM.y)) * .4, a = (1. - vQ.x * vQ.x) * (1. - vQ.y * vQ.y) * smoothstep(.36, .82, n) * vM.x * soft(.25); if (a < .004) discard; gl_FragColor = vec4(finish(vec3(.92, .95, 1.) * vL, vM.z, vP.y), a);", flat: true,
  },
  dust: {
    many: 460, split: [.3, 1], add: true,
    move: /* glsl */ `vec3 size = own.w < .5 ? vec3(3.6, 2.6, 3.6) : vec3(11., 4.4, 11.); float edge, t = uTime, s = .0016 + .0022 * own.x * own.x; vec3 c = box(seed.xyz * size + vec3(.03, -.016, .02) * t * (.6 + own.y) + vec3(sin(t * .31 + seed.w * 30.), sin(t * .23 + seed.y * 20.) * .6, cos(t * .27 + seed.x * 40.)) * .3, size, .5, edge);
      float d = distance(c, cameraPosition), fine = max(s, point(d) * 1.8), lens = .0052 * max(0., 1. - d / 2.4), r = fine + lens; vM = vec3(edge * (s * s) / (fine * fine) * pow(fine / r, 2.3) * smoothstep(.35, 1.3, d) * (.45 + .55 * sin(t * (.5 + own.z) + seed.w * 60.)), lens / r, d); vL = uHere * .16 + lamplight(c) * .85; lay(c, vec3(0., 1., 0.), r, r);`,
    paint: "float r = length(vQ), a = mix(smoothstep(1., .1, r), smoothstep(1., .3, r) * .6, smoothstep(.3, .7, vM.y)) * vM.x; gl_FragColor = vec4(ray(min(vL, 1.7) * vec3(1., .92, .78) * a), 1.);",
  },
  // Sparks that a big fire sends over the whole place.
  sparks: {
    many: 190, add: true,
    move: /* glsl */ `vec3 size = vec3(16., 9., 16.); float edge, t = uTime; vec3 v = vec3(.5 + .6 * sin(t * .8 + own.z * 9.), .8 + .7 * own.y, .3 * cos(t * .7 + own.x * 7.)); vec3 c = box(seed.xyz * size + vec3(.5, .8 + .7 * own.y, .1) * t + vec3(sin(t * 1.3 + seed.w * 30.), 0., cos(t * 1.1 + seed.x * 40.)) * .4, size, .4, edge); float d = distance(c, cameraPosition), s = .0022 + .002 * own.x, fine = max(s, point(d) * 1.4);
      vM = vec3(edge * (s / fine) * (.35 + .65 * abs(sin(t * (2. + 3. * own.x) + own.z * 30.))) * smoothstep(.3, 1.2, d), 0., d); vL = mix(vec3(1., .30, .05), vec3(1., .62, .22), own.x); lay(c, v, fine, fine + length(v) * .018);`,
    paint: "float a = smoothstep(1., .1, length(vQ)) * vM.x; gl_FragColor = vec4(ray(vL * a * 11.), 1.);",
  },
  // seed: the lamp they cannot leave.
  moths: {
    many: 1, add: false,
    move: /* glsl */ `float t = uTime * (1. + own.x * .8) + own.z * 60., R = .10 + .44 * own.y * own.y; vec3 c = seed.xyz + vec3(sin(t * 2.1 + sin(t * 1.3) * 1.7), sin(t * 1.7 + 2. * sin(t * .9)) * .7 - .15, cos(t * 1.9 + sin(t * 1.1) * 1.9)) * R + vec3(sin(t * 13.), sin(t * 17. + 1.), cos(t * 11.)) * .014;
      float d = distance(c, cameraPosition), s = .0050 + .0045 * own.x, fine = max(s, point(d) * 1.6); if (d > 24.) AWAY vL = min(uHere + lamplight(c), 5.) * mix(vec3(.62, .52, .38), vec3(.86, .80, .68), own.x); vM = vec3((s * s) / (fine * fine) * (1. - smoothstep(14., 24., d)) * smoothstep(.4, 1.1, d), own.z, d); /* one right before the lens would be a white blob */ lay(c, vec3(sin(t * 3.), .3, cos(t * 2.)), fine * (.35 + .65 * abs(sin(uTime * (34. + 9. * own.x) + own.z * 9.))), fine);`,
    // Two pairs of wings, a body between them, a darker spot on each upper wing.
    paint: "vec2 w = vec2(abs(vQ.x), vQ.y); float up = length((w - vec2(.50, .20)) / vec2(.50, .62)), low = length((w - vec2(.34, -.46)) / vec2(.36, .44)), body = length(vQ / vec2(.15, .82)), a = max(smoothstep(1., .72, min(up, low)), smoothstep(1., .6, body)) * vM.x; if (a < .01) discard; vec3 c = vL * mix(1., .5, max(smoothstep(1., .5, body), smoothstep(.17, .08, length(w - vec2(.52, .30))))) * (.82 + .18 * w.x); gl_FragColor = vec4(finish(c, vM.z, vP.y), a);",
  },
  // They glow only where it is dark, and each keeps its own time.
  fireflies: {
    many: 60, add: true,
    move: /* glsl */ `float t = uTime * .5 + own.z * 80.; vec3 c = seed.xyz + vec3(sin(t * .9 + sin(t * .37) * 2.), sin(t * .7 + own.x * 6.) * .45, cos(t * .8 + sin(t * .43) * 2.)) * (.7 + own.y); float g = ground(c.xz); if (g > seed.y + 2.2) AWAY c.y = max(c.y, g + .25);
      float d = distance(c, cameraPosition), s = .010, fine = max(s, point(d) * 1.6), b = pow(max(0., sin(uTime * (.8 + .7 * own.x) + own.z * 50.)), 5.); vec3 l = lamplight(c); vM = vec3(b * (1. - smoothstep(.03, .16, max(l.r, l.g))) * (s * s) / (fine * fine) * clear(d), 0., d); vL = mix(vec3(.55, 1., .12), vec3(.85, 1., .22), own.x); lay(c, vec3(0., 1., 0.), fine * 3., fine * 3.);`,
    paint: "float r = length(vQ), a = pow(max(0., 1. - r), 3.) * .6 + smoothstep(.34, .12, r) * 2.4; gl_FragColor = vec4(ray(vL * a * vM.x * 3.4), 1.);",
  },
  leaves: {
    many: 34, add: false, flat: true,
    move: /* glsl */ `vec3 size = vec3(20., 9., 20.); float edge, t = uTime; vec3 c = box(seed.xyz * size + vec3(.65 + .35 * own.y, -.5 - .3 * own.x, .22) * t + vec3(sin(t * 1.6 + own.z * 30.), sin(t * 3.2 + own.z * 60.) * .2, cos(t * 1.3 + own.z * 20.)) * .34, size, .38, edge); if (c.y < ground(c.xz) + .02) AWAY
      float d = distance(c, cameraPosition), a = t * (1.4 + 1.8 * own.x) + own.z * 30., b = t * (1. + 1.3 * own.y) + own.z * 50., s = .020 + .018 * own.y, lens = .012 * max(0., 1. - d / 2.6); vec3 u = vec3(cos(a), sin(a) * sin(b), sin(a) * cos(b)), w = vec3(0., cos(b), -sin(b)), n = cross(u, w); vQ = position.xy; vP = c + (u * position.x * .72 + w * position.y) * (s + lens);
      vM = vec3(edge * smoothstep(.8, 2., d) * pow(s / (s + lens), 1.2), lens / (s + lens), d); vC = mix(uTintA, uTintB, own.x) * (.75 + .5 * own.y); vL = uHere * (1. + .4 * n.y) + uMoonC * (.18 + .5 * abs(dot(n, uMoonD))) + lamplight(c) * .8; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);`,
    paint: "vec2 q = vQ; float w = .92 * pow(max(0., 1. - q.y * q.y), .62) * (1. - .22 * q.y), e = mix(.10, .5, vM.y), a = smoothstep(w, w - e, abs(q.x)) * vM.x; if (a < .02) discard; float rib = smoothstep(.07, .0, abs(q.x)) * .25; gl_FragColor = vec4(finish(vC * (1. - rib) * vL, vM.z, vP.y), a);",
  },
} satisfies Record<string, Kind>;
export type Drifting = keyof typeof KINDS;

/** Where something floating runs into something solid it fades instead of being cut off. */
export const SOFT = /* glsl */ `
#ifdef LIVE
uniform sampler2D uDepth;
float soft(float r){ if (uLive < .5) return 1.; float s = uLens.w / (textureLod(uDepth, gl_FragCoord.xy * uView.zw, 0.).r * 2. - 1. + uLens.z); return clamp((s - 1. / gl_FragCoord.w) / r, 0., 1.); }
#else
float soft(float r){ return 1.; }
#endif`;

/** One kind of thing in the air. at: places it belongs to (four numbers each); without them it fills the air round the eye. */
function swarm(kind: Drifting, mood: Mood, cover: Cover, k: number, at?: number[][], tint?: [V3, V3]): THREE.Mesh {
  const K: Kind = KINDS[kind], n = at ? at.length : Math.max(1, Math.round(K.many * k)), g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(n * 4), own = new Float32Array(n * 4), R = Math.random; g.setAttribute("position", new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < n; i++) { seed.set(at ? at[i] : [R(), R(), R(), R()], i * 4); const f = (i + .5) / n; own.set([R(), R(), R(), K.split ? (f < K.split[0] ? 0 : f < K.split[1] ? 1 : 2) : 0], i * 4); }
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4)); g.setAttribute("own", new THREE.InstancedBufferAttribute(own, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: kind, transparent: true, depthWrite: false, side: K.flat ? THREE.DoubleSide : THREE.FrontSide, blending: K.add ? THREE.AdditiveBlending : THREE.NormalBlending, defines: pipe(), uniformsGroups: [mood.parcel.group], uniforms: { ...mood.pics, ...mood.near, ...cover.u, uTintA: { value: new THREE.Vector3(...(tint?.[0] ?? [1, 1, 1])) }, uTintB: { value: new THREE.Vector3(...(tint?.[1] ?? [1, 1, 1])) } },
    vertexShader: `${HEAD} void main(){ vC = vec3(1.); ${K.move} }`, fragmentShader: `${COMMON}\n${ADDED}\n${SOFT}\nvarying vec2 vQ; varying vec3 vP, vL, vM, vC; void main(){ ${K.paint} }`,
  })); m.frustumCulled = false; m.renderOrder = 7; m.layers.set(1); return m;
}

export type Air = { /** Things that fill the air. */ kinds: Drifting[]; /** Lamps with moths round them. */ lamps?: V3[]; /** Fireflies: how many, and the box they live in. */ flies?: { many: number; box: [V3, V3] }; leaves?: { many: number; tint: [V3, V3] } };
/** Everything in the air of one place. */
export class Drift {
  readonly group = new THREE.Group(); private cover = new Cover(); private open: boolean;
  constructor(mood: Mood, air: Air, k: number) {
    const add = (q: THREE.Mesh) => this.group.add(q); for (const n of new Set(air.kinds)) add(swarm(n, mood, this.cover, k)); this.open = air.kinds.some((n) => n === "rain" || n === "snow") || !!air.flies || !!air.leaves;
    if (air.lamps?.length) add(swarm("moths", mood, this.cover, 1, air.lamps.flatMap((p) => Array.from({ length: Math.round(6 * k) + 1 }, () => [...p, Math.random()])))); const F = air.flies; if (F) add(swarm("fireflies", mood, this.cover, 1, Array.from({ length: Math.round(F.many * k) }, () => [...F.box[0].map((a, i) => a + (F.box[1][i] - a) * Math.random()), Math.random()])));
    if (air.leaves) add(swarm("leaves", mood, this.cover, (air.leaves.many / KINDS.leaves.many) * k, undefined, air.leaves.tint));
  }
  /** Look down on the place once, before its first picture: from then on nothing falls through roofs. */
  look(r: THREE.WebGLRenderer, scene: THREE.Object3D, box: THREE.Box3, bounds: readonly (readonly [number, number])[], size: number) { if (this.open) this.cover.draw(r, scene, box, bounds, size); }
  dispose() { this.cover.dispose(); }
}
