import * as THREE from "three";
import { QUAD } from "./glsl";

// What the world is made of. Every surface has a colour picture and a height picture (made by art-source/3d/forge.py).
// A graphics card can only look at sixteen pictures at once, so the surfaces of a place are stacked into two
// layered pictures: their colours, and their relief (which way the surface leans, how deep it lies).

export type Surface = { /** Metres covered by one repeat. */ size: number; /** Metres between its highest and lowest point. */ deep: number; /** Seen at a slant, hollows really lie deeper. */ sunk: boolean; rough: number; /** How much rougher its hollows are than its high spots. */ vary: number; metal: number };
const S = (size: number, deep: number, sunk: 0 | 1, rough: number, vary: number, metal = 0): Surface => ({ size, deep, sunk: !!sunk, rough, vary, metal });

export const SURFACES: Record<string, Surface> = {
  stone: S(2.2, .045, 1, .84, .2), ashlar: S(2.6, .018, 1, .78, .25), brick: S(1.5, .013, 1, .84, .2), stock: S(1.5, .013, 1, .84, .2), sootbrick: S(1.12, .013, 1, .86, .1), charred: S(2.4, .03, 1, .7, .5), flag: S(1.9, .014, 1, .55, .5), setts: S(1.7, .034, 1, .5, .5), paving: S(2.3, .012, 1, .62, .4), bamboo: S(.7, .03, 1, .42, .4), thatch: S(2.6, .05, 1, .95, .05), leaves: S(1.3, .07, 1, .5, .5), hedge: S(1.5, .07, 1, .6, .4), slate: S(2.4, .022, 1, .55, .3),
  floor: S(1.9, .005, 0, .36, .6), timber: S(1.6, .009, 0, .7, .3), panel: S(1.05, .012, 1, .34, .4), plank: S(1.5, .008, 0, .62, .3), marble: S(2.2, .0012, 0, .10, .25), steelplate: S(1.5, .005, 0, .38, .3, .85), tin: S(1.2, .018, 0, .42, .4, .7),
  plaster: S(3, .007, 0, .9, .1), lime: S(3, .006, 0, .9, .1), stucco: S(3.2, .008, 0, .9, .1), portland: S(3, .008, 0, .74, .2), concrete: S(2.4, .008, 0, .66, .4), asphalt: S(3.2, .012, 0, .82, .2),
  snow: S(6, .07, 0, .62, .2), trodden: S(4.5, .07, 0, .66, .3), road: S(4.2, .07, 0, .85, .3), mud: S(4.5, .06, 0, .7, .5), fairground: S(2.3, .03, 0, .92, .1), turf: S(1.7, .04, 0, .9, .1), lane: S(2.7, .02, 0, .88, .1),
  quilt: S(1.1, .025, 0, .95, 0), damask: S(1.5, .0015, 0, .62, .4), velvet: S(3, .06, 0, .85, 0), leather: S(.8, .022, 0, .42, .4), tarp: S(1.7, .03, 0, .4, .2), canvas: S(2.6, .03, 0, .95, 0), print: S(1.5, .002, 0, .92, 0), qanat: S(2.1, .02, 0, .9, 0), stripe: S(1.9, .025, 0, .92, 0), culm: S(.9, .012, 0, .36, .4),
  "bark-oak": S(1.1, .05, 1, .92, .1), "bark-fir": S(.8, .025, 1, .9, .1), "bark-plane": S(1.7, .012, 0, .78, .2), "bark-palm": S(1.1, .03, 0, .86, .1), "bark-fig": S(1.5, .03, 0, .82, .2),
  // fine grain laid over plain colours
  "d-wood": S(.62, .0022, 0, .45, .3), "d-metal": S(.5, .00028, 0, .3, .5), "d-cloth": S(.16, .0011, 0, .95, 0), "d-grain": S(.42, .0008, 0, .5, .3),
};
/** Walls that get dirty near the ground. */
export const WALLS = new Set(["stone", "ashlar", "brick", "stock", "sootbrick", "plaster", "lime", "stucco", "portland", "concrete", "timber", "plank"]);

/** Surfaces without rows or joints: their picture may be shifted from patch to patch, so its marks never repeat. */
export const LOOSE = new Set(["plaster", "lime", "stucco", "portland", "snow", "trodden", "mud", "asphalt", "charred", "road", "fairground"]);

const waiting = new Map<string, Promise<Blob | null>>(), get = async (path: string, idle: boolean) => { const r = await fetch(`/game/3d/${path}.webp`, idle ? { priority: "low" } : undefined); return r.ok ? r.blob() : null; };
/** Fetch a picture before it is needed. It waits here, still packed. */
export function early(path: string): Promise<unknown> { let p = waiting.get(path); if (!p) waiting.set(path, (p = get(path, true).catch(() => null))); return p; }
/**
 * Hand a picture to the graphics card in one piece. The library would first reserve the room and then fill it, and that way Chrome on Windows keeps
 * every picture twice for as long as it lives (nine people took 480 MB instead of 230). Only films go over whole, so this one says it is a film; it never changes.
 */
export const whole = <T extends THREE.Texture>(t: T, colour: boolean): T => { t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.internalFormat = colour ? "SRGB8_ALPHA8" : "RGBA8"; return Object.assign(t, { isVideoTexture: true, update: () => undefined }); };
/** A picture as the graphics card likes it, unpacked away from the main thread where the browser can. */
async function picture(path: string, colour: boolean): Promise<THREE.Texture | null> {
  const kept = waiting.get(path); waiting.delete(path); const file = (await kept) ?? (await get(path, false)); if (!file) return null; const b = await createImageBitmap(file, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = whole(new THREE.Texture(b), colour); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}
/** A picture has been copied to where it is needed: let it go. */
const done = (t: THREE.Texture | null) => { t?.dispose(); (t?.image as ImageBitmap | undefined)?.close?.(); };

const CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), VERT = "varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
const COPY = new THREE.ShaderMaterial({ name: "copy", vertexShader: VERT, fragmentShader: "uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = vec4(textureLod(map, vUv, 0.).rgb, 1.); }", uniforms: { map: { value: null } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
/** Where light comes from is kept as three grey pictures under each other: put them back into one. Between them and at the rim it must not mix. */
const UNSTACK = new THREE.ShaderMaterial({ name: "unstack", vertexShader: VERT, fragmentShader: "uniform sampler2D map; varying vec2 vUv; void main(){ float e = .5 / float(textureSize(map, 0).x), y = clamp(vUv.y, e, 1. - e); gl_FragColor = vec4(textureLod(map, vec2(vUv.x, (y + 2.) / 3.), 0.).g, textureLod(map, vec2(vUv.x, (y + 1.) / 3.), 0.).g, textureLod(map, vec2(vUv.x, y / 3.), 0.).g, 1.); }", uniforms: { map: { value: null } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
/** The same for painted pictures with holes in them: enlarged with a sharp curve instead of a soft one, and the colour behind a hole never shows at its edge. */
const STRETCH = new THREE.ShaderMaterial({
  name: "stretch", vertexShader: VERT, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { map: { value: null } },
  fragmentShader: /* glsl */ `uniform sampler2D map; varying vec2 vUv; float w(float x){ x = abs(x); return x < 1. ? (1.35 * x - 2.35) * x * x + 1. : x < 2. ? ((-.65 * x + 3.25) * x - 5.2) * x + 2.6 : 0.; }
    void main(){ vec2 s = vec2(textureSize(map, 0)), p = vUv * s - .5, f = fract(p); ivec2 i = ivec2(floor(p)), m = ivec2(s) - 1; vec4 a = vec4(0), b = vec4(0); float k = 0.;
      for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec4 c = texelFetch(map, clamp(i + ivec2(x, y), ivec2(0), m), 0); float q = w(float(x) - f.x) * w(float(y) - f.y); a += vec4(c.rgb * c.a, c.a) * q; b += c * q; k += q; }
      gl_FragColor = vec4(max(a.a > .02 ? a.rgb / a.a : b.rgb / k, 0.), clamp(a.a / k, 0., 1.)); }`,
});
/** Height to relief: x, y lean of the surface, z how far it stands out from its surroundings, a height. */
const RELIEF = new THREE.ShaderMaterial({
  name: "relief", vertexShader: VERT, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { map: { value: null }, uSlope: { value: .01 }, uGuess: { value: 0 } },
  fragmentShader: /* glsl */ `uniform sampler2D map; uniform float uSlope, uGuess; varying vec2 vUv; float h(vec2 o){ vec3 c = textureLod(map, vUv + o, 0.).rgb; return uGuess > .5 ? dot(c, vec3(.3, .5, .2)) : c.r; }
    vec2 lean(vec2 p, float k, out float range){ float a = h(vec2(-p.x, p.y) * k), b = h(vec2(0., p.y) * k), c = h(p * k), d = h(vec2(-p.x, 0.) * k), e = h(vec2(p.x, 0.) * k), f = h(-p * k), g = h(vec2(0., -p.y) * k), i = h(vec2(p.x, -p.y) * k); range = max(max(max(a, b), max(c, d)), max(max(e, f), max(g, i))) - min(min(min(a, b), min(c, d)), min(min(e, f), min(g, i))); return vec2(c + 2. * e + i - a - 2. * d - f, a + 2. * b + c - f - 2. * g - i) / (8. * k * p); }
    void main(){ vec2 p = 1. / vec2(textureSize(map, 0)); float r, s; vec2 fine = lean(p, 1., r), wide = lean(p, 3., s), g = mix(wide, fine, smoothstep(.012, .04, r)); vec3 n = normalize(vec3(-g * uSlope, 1.)); float c = h(vec2(0)), soft = uGuess > .5 ? dot(textureLod(map, vUv, 4.6).rgb, vec3(.3, .5, .2)) : textureLod(map, vUv, 4.6).r; gl_FragColor = vec4(n.xy * .5 + .5, clamp(.5 + (c - soft) * 1.4, 0., 1.), c); }`,
});
const scene = new THREE.Scene(), quad = new THREE.Mesh(QUAD, COPY); quad.frustumCulled = false; scene.add(quad);
/** A world closes: the tools it used forget it. */
export const leaveTools = () => { for (const m of [COPY, UNSTACK, STRETCH, RELIEF]) { m.uniforms.map.value = null; m.dispose(); } QUAD.dispose(); };

const sharp = new WeakMap<THREE.WebGLRenderer, Promise<unknown>>();
/** The shaders of these tools, all four prepared side by side while the pictures are on their way. */
export function toolsReady(r: THREE.WebGLRenderer): Promise<unknown> {
  let p = sharp.get(r); if (!p) sharp.set(r, (p = Promise.all([COPY, UNSTACK, STRETCH, RELIEF].map((m) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(QUAD, m)); return r.compileAsync(s, CAM).catch(() => undefined); })))); return p;
}

/** A stack of pictures of one size. Its places are given out at once, so shaders can be prepared for it; the pictures come when they have arrived. */
export class Layers {
  /** Everything is in it. */ ready: Promise<unknown> = Promise.resolve();
  readonly target: THREE.WebGLArrayRenderTarget; private left: number;
  constructor(w: number, h: number, count: number, o: { srgb?: boolean; mips?: boolean; aniso?: number; clamp?: boolean } = {}) {
    this.left = count; const t = (this.target = new THREE.WebGLArrayRenderTarget(w, h, Math.max(1, count), { depthBuffer: false, stencilBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, colorSpace: o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace })).texture;
    t.magFilter = THREE.LinearFilter; t.minFilter = o.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = !!o.mips; t.mipmapsAutoUpdate = false; t.anisotropy = o.aniso ?? 1; t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  }
  get texture() { return this.target.texture; }
  put(r: THREE.WebGLRenderer, i: number, map: THREE.Texture, relief?: { slope: number; guess: boolean } | "holes" | "stack") {
    if (r.getContext().isContextLost()) return; /* the world was closed while this was on its way */ const m = relief === "holes" ? STRETCH : relief === "stack" ? UNSTACK : relief ? RELIEF : COPY; m.uniforms.map.value = map; if (typeof relief === "object") { RELIEF.uniforms.uSlope.value = relief.slope; RELIEF.uniforms.uGuess.value = relief.guess ? 1 : 0; } quad.material = m; this.target.texture.mipmapsAutoUpdate = --this.left <= 0;
    const was = r.getRenderTarget(); r.setRenderTarget(this.target, i); r.render(scene, CAM); r.setRenderTarget(was);
  }
  dispose() { this.target.dispose(); }
}

/** The painted-in light of a place, one picture over the other: `names` in the order the shader expects them. */
export function lightLayers(r: THREE.WebGLRenderer, names: string[], size: number): Layers { const L = new Layers(size, size, names.length, { clamp: true }); L.ready = lay(r, L, names); return L; }
async function lay(r: THREE.WebGLRenderer, L: Layers, names: string[]) {
  const [got] = await Promise.all([Promise.all(names.map((n) => picture(n, false))), toolsReady(r)]), one = (v: number) => { const t = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1); t.needsUpdate = true; return t; }, none = one(0), ahead = one(147);
  names.forEach((n, i) => { const t = got[i], from = n.endsWith("dir"); if (t) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; } L.put(r, i, t ?? (from ? ahead : none), t && from ? "stack" : undefined); done(t); }); none.dispose(); ahead.dispose();
}

const folder = (size: number) => (size > 512 ? "tex" : "tex/s");
/** The files of these surfaces: colour and height. */
export const tileFiles = (names: string[], size: number) => names.flatMap((n) => [`${folder(size)}/${n}`, `${folder(size)}/${n}-h`]);

/** All surfaces a place needs, by name. */
export class Tiles {
  readonly at = new Map<string, number>(); ready: Promise<unknown> = Promise.resolve(); private constructor(readonly colour: Layers, readonly relief: Layers) {}
  static make(r: THREE.WebGLRenderer, names: string[], size: number): Tiles {
    const list = names.length ? names : ["plaster"], T = new Tiles(new Layers(size, size, list.length, { srgb: true, mips: true, aniso: 8 }), new Layers(size, size, list.length, { mips: true, aniso: 4 })); list.forEach((n, i) => T.at.set(n, i)); T.ready = T.fill(r, list, size); return T;
  }
  private async fill(r: THREE.WebGLRenderer, list: string[], size: number) {
    const from = folder(size), [got] = await Promise.all([Promise.all(list.map((n) => Promise.all([picture(`${from}/${n}`, true), picture(`${from}/${n}-h`, false)]))), toolsReady(r)]); const grey = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); grey.needsUpdate = true;
    for (let i = 0; i < list.length; i++) { const [c, h] = got[i], q = SURFACES[list[i]] ?? SURFACES.plaster; if (c && h) { c.generateMipmaps = false; c.minFilter = THREE.LinearFilter; } this.colour.put(r, i, c ?? grey); this.relief.put(r, i, h ?? c ?? grey, { slope: q.deep / q.size, guess: !h }); done(c); done(h); if (i % 4 === 3) await new Promise((ok) => setTimeout(ok)); }
    grey.dispose();
  }
  dispose() { this.colour.dispose(); this.relief.dispose(); }
}

/** The painted pictures of a place (doors, signs, cut-out plants), all drawn to one size, so one shader can paint any of them. */
/** Whose street lies outside the windows (0 London, .5 the village, 1 Bombay), and its pictures by night and by day. */
export type Outside = [whose: number, night: string, day?: string];
export class Pics {
  readonly at = new Map<string, number>(); /** What this place sees through its windows. */ outside?: Outside; ready: Promise<unknown> = Promise.resolve(); private constructor(readonly layers: Layers) {}
  static make(r: THREE.WebGLRenderer, names: string[], small: boolean): Pics {
    const P = new Pics(new Layers(small ? 320 : 512, small ? 400 : 640, Math.max(1, names.length), { srgb: true, mips: true, aniso: 8, clamp: true })); names.forEach((n, i) => P.at.set(n, i)); P.ready = P.fill(r, names); return P;
  }
  private async fill(r: THREE.WebGLRenderer, names: string[]) {
    const none = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); none.needsUpdate = true; const [got] = await Promise.all([Promise.all(names.map((n) => picture(`tex/${n}`, true))), toolsReady(r)]);
    if (!names.length) this.layers.put(r, 0, none); names.forEach((_, i) => { const t = got[i]; if (t) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; } this.layers.put(r, i, t ?? none, "holes"); done(t); }); none.dispose();
  }
  dispose() { this.layers.dispose(); }
}
