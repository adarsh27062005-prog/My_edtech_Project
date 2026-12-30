import * as THREE from "three";
import type { Growth, Tufts } from "./plants";
import type { Lamp } from "./shadow";
import type { Squares } from "./squares";

// A place is one gzipped file written by art-source/3d/pack.py: geometry, plus everything the game
// has to know about it (walls to bump into, where to stand, lights that can change).

export type V2 = [number, number];
export type V3 = [number, number, number];
export type Spot = { stand: V2; look: V3 };
export type Fx = { kind: string; at: V3; group?: string; color?: V3; size?: number; [k: string]: unknown };
export type PlaceInfo = {
  name: string;
  blocks: [x: number, z: number, w: number, d: number, ry: number, h: number][];
  /** Under awnings and low roofs: the camera keeps out while the player is outside. */ shy?: [x: number, z: number, w: number, d: number, ry: number, h: number][];
  /** Doorways you walk through: over height y there is wall, so the camera follows below that. */ lintels?: [x: number, z: number, w: number, d: number, ry: number, y: number][];
  rounds: [x: number, z: number, r: number, h: number][];
  bounds: V2[];
  spots: Record<string, Spot>;
  exits: Record<string, Spot>;
  people: Record<string, { at: V2; ry: number; talk?: V2; pose?: string }>;
  starts: Record<string, V3>;
  fx: Fx[];
  movers: Record<string, { at: V3; ry: number; swing?: string; /** Left out when the light was traced, so it throws no painted-in shadow. */ ghost?: boolean }>;
  groups: Record<string, { color: V3; level: number; flicker: number }>;
  sky?: { pic?: string; fog: V3; near: number; far: number; top?: V3 };
  indoor?: boolean;
  /** Height of a room: the camera stays under it. */
  ceiling?: number;
  camera?: { dist?: number; pitch?: number; fov?: number };
  /** Raised ground (kerbs, steps, stages): from height y0 to y1, rising along x or z. */
  levels?: [x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, along: "x" | "z"][];
  /** Ground that shines after rain, 0 to 1. */
  wet?: number;
  /** Puddles on ground that is dry elsewhere: x, z, how big. */ puddles?: [x: number, z: number, size: number][];
  /** Every lamp the light was traced from, moon and sun included. */
  lamps?: Lamp[];
  /** What grows here (see plants.ts), what is sown over the ground, and whether snow lies on it. */
  plants?: Growth[]; tufts?: Tufts[]; snowy?: boolean;
};

export type Part = {
  name: string;
  geometry: THREE.BufferGeometry;
  materials: string[];
  lit: boolean;
  /** How the triangles are listed (see squares.ts). */ squares?: Squares;
  /** Set once the corners have been given their colours (see `join` in paint.ts). */
  sets?: unknown;
};

/** Where the lens must not be: a map in cells of everything massive, one bit each, layer over layer (see art-source/3d/solid.py). */
export type Solid = { x: number; z: number; nx: number; nz: number; ny: number; cell: number; up: number; bits: Uint8Array };
export type Probes = { x: number; z: number; step: number; nx: number; nz: number; base: Uint8Array; glow: Uint8Array | null };
export type PlaceFile = { info: PlaceInfo; parts: Part[]; solid: Solid | null; light: { max: number; size: number; glow: number[]; /** Pictures that tell where the light comes from. */ dir?: boolean }; probes: Probes; /** The light round each plant: low and high, six sides each. */ plantLight: { base: Uint8Array; glow: Uint8Array | null; top: number[] } | null; /** Grass and leaves: where, which way and how big, and the light of the ground there. */ tufts: { at: Float32Array; turn: Uint8Array; base: Uint8Array; glow: Uint8Array | null } | null };

/** A part as pack.py writes it: numbers are places in the buffer. */
type Raw = {
  name: string; n: number; lo: V3; span: V3; lit: boolean; tris: number;
  pos: number; nor: number; uv: number; uv2: number; base: number; glow: number; index: number; blend?: number; dir?: number; gdir?: number;
  groups: [material: string, from: number, count: number, box: number[], tris?: number[]][]; squares?: number[];
  /** Simpler shapes: how far off they may be, their list of triangles, and how many each material has in each square. */ far?: { off: number; index: number; tris: number; groups: number[][] }[];
};

async function unzip(url: string, idle: boolean): Promise<Uint8Array> {
  const r = await fetch(url, idle ? { priority: "low" } : undefined);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const bytes = new Uint8Array(await r.arrayBuffer());
  // Some servers unpack gzip on the way; the first bytes tell.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

type Unread = { /** What pack.py wrote on the first page. */ head: ReturnType<typeof JSON.parse>; buf: Uint8Array };
const unread = new Map<string, Promise<Unread>>();
/** A place's file with only its first page read. It waits here until the place is built. `idle`: nobody needs it yet. */
export function peek(name: string, idle = false): Promise<Unread> {
  let p = unread.get(name);
  if (!p) {
    p = unzip(`/game/3d/${name}.place`, idle).then((raw) => {
      const n = new DataView(raw.buffer, raw.byteOffset).getUint32(4, true);
      return { head: JSON.parse(new TextDecoder().decode(raw.subarray(8, 8 + n))), buf: raw.subarray(8 + n) };
    });
    p.catch(() => unread.delete(name));
    unread.set(name, p);
  }
  return p;
}

export async function loadPlace(name: string): Promise<PlaceFile> {
  const { head, buf } = await peek(name);
  unread.delete(name);

  // Steps between neighbours, low bytes first (see put16 in pack.py).
  const steps = (at: number, comps: number, count: number, wide: boolean, each: (c: number, i: number, v: number) => void) => {
    const total = comps * count;
    for (let c = 0; c < comps; c++) {
      let v = 0;
      for (let i = 0; i < count; i++) {
        const k = c * count + i;
        const z = buf[at + k] | (buf[at + total + k] << 8) | (wide ? buf[at + total * 2 + k] << 16 : 0);
        v += z & 1 ? -((z + 1) >> 1) : z >> 1;
        if (!wide) v &= 65535;
        each(c, i, v);
      }
    }
  };

  const glows: number = head.light.glow.length;
  const parts: Part[] = (head.parts as Raw[]).map((p) => {
    const g = new THREE.BufferGeometry(), count: number = p.n;
    const pos = new Float32Array(count * 3), nor = new Int8Array(count * 4), uv = new Float32Array(count * 2);
    steps(p.pos, 3, count, false, (c, i, v) => { pos[i * 3 + c] = p.lo[c] + (v / 65535) * p.span[c]; });
    for (let c = 0; c < 3; c++) for (let i = 0; i < count; i++) nor[i * 4 + c] = (buf[p.nor + c * count + i] << 24) >> 24;
    for (let i = 0; i < count; i++) if (!nor[i * 4] && !nor[i * 4 + 1] && !nor[i * 4 + 2]) nor[i * 4 + 1] = 127; // a corner without a direction would turn into "not a number" and spread
    const far = p.far ?? [], all = far.reduce((a, q) => a + q.tris, p.tris) * 3, index = count > 65535 ? new Uint32Array(all) : new Uint16Array(all);
    { let at = 0; for (const q of [p, ...far]) { const first = at; steps(q.index, 1, q.tris * 3, true, (_, i, v) => { index[first + i] = v; }); at += q.tris * 3; } }
    // Paint coordinates were squeezed per material.
    const box = new Float32Array(count * 4);
    p.groups.forEach(([, from, len, b]) => { for (let i = from; i < from + len; i++) box.set(b, index[i] * 4); });
    steps(p.uv, 2, count, false, (c, i, v) => { uv[i * 2 + c] = box[i * 4 + c] + (v / 65535) * box[i * 4 + 2 + c]; });
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    if (p.lit) {
      const uv2 = new Uint16Array(count * 2);
      steps(p.uv2, 2, count, false, (c, i, v) => { uv2[i * 2 + c] = v; });
      g.setAttribute("uv2", new THREE.BufferAttribute(uv2, 2, true));
    } else {
      const base = new Uint8Array(count * 4);
      for (let c = 0; c < 3; c++) for (let i = 0; i < count; i++) base[i * 4 + c] = buf[p.base + c * count + i];
      g.setAttribute("base", new THREE.BufferAttribute(base, 4, true));
      for (let k = 0; k * 3 < glows; k++) {
        const a = new Uint8Array(count * 4);
        for (let c = 0; c < 3 && k * 3 + c < glows; c++) for (let i = 0; i < count; i++) a[i * 4 + c] = buf[p.glow + (k * 3 + c) * count + i];
        g.setAttribute(`glow${k}`, new THREE.BufferAttribute(a, 4, true));
      }
      for (const [name, at] of [["dir", p.dir], ["gdir", p.gdir]] as const) if (at !== undefined) { const a = new Uint8Array(count * 4); for (let c = 0; c < 3; c++) for (let i = 0; i < count; i++) a[i * 4 + c] = buf[at + c * count + i]; g.setAttribute(name, new THREE.BufferAttribute(a, 4, true)); }
    }
    if (p.blend !== undefined) g.setAttribute("blend", new THREE.BufferAttribute(buf.slice(p.blend, p.blend + count), 1, true));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    p.groups.forEach(([, from, len], i) => g.addGroup(from, len, i));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.lo[0] + p.span[0] / 2, p.lo[1] + p.span[1] / 2, p.lo[2] + p.span[2] / 2), Math.hypot(...p.span) / 2);
    return { name: p.name, geometry: g, materials: p.groups.map((x) => x[0]), lit: p.lit, squares: p.squares || p.far ? { box: p.squares ? new Float32Array(p.squares) : null, off: far.map((q) => q.off), tris: [p.groups.map((x) => x[4] ?? [x[2] / 3]), ...far.map((q) => q.groups)] } : undefined };
  });
  const P = head.probes, cells = P.nx * P.nz * 6, A = head.plants, T = head.tufts, many = (A?.top.length ?? 0) * 12, S = head.solid;
  let tufts: PlaceFile["tufts"] = null; if (T) { const at = new Float32Array(T.n * 3); steps(T.at, 3, T.n, false, (c, i, v) => { at[i * 3 + c] = T.lo[c] + (v / 65535) * T.span[c]; }); tufts = { at, turn: buf.slice(T.turn, T.turn + T.n * 2), base: buf.slice(T.base, T.base + T.n * 3), glow: T.glow === undefined ? null : buf.slice(T.glow, T.glow + T.n * glows) }; }
  return {
    info: head.place, parts, light: head.light, solid: S ? { ...S, bits: buf.slice(S.at, S.at + Math.ceil((S.nx * S.nz) / 8) * S.ny) } : null, tufts, plantLight: A ? { base: buf.slice(A.base, A.base + many * 3), glow: A.glow === undefined ? null : buf.slice(A.glow, A.glow + many * glows), top: A.top } : null,
    probes: { x: P.x, z: P.z, step: P.step, nx: P.nx, nz: P.nz, base: buf.slice(P.base, P.base + cells * 3), glow: P.glow === undefined ? null : buf.slice(P.glow, P.glow + cells * glows) },
  };
}

/** The light on someone standing at (x, z): how much comes from each of six directions (+x -x +y -y +z -z). */
export function probeLight(f: PlaceFile, levels: readonly THREE.Color[], x: number, z: number, out: THREE.Vector3[]) {
  const p = f.probes, gx = THREE.MathUtils.clamp((x - p.x) / p.step, 0, p.nx - 1.001), gz = THREE.MathUtils.clamp((z - p.z) / p.step, 0, p.nz - 1.001);
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, n = f.light.glow.length;
  for (let k = 0; k < 6; k++) out[k].set(0, 0, 0);
  for (let c = 0; c < 4; c++) {
    const w = (c & 1 ? fx : 1 - fx) * (c & 2 ? fz : 1 - fz); if (w <= 0) continue;
    const cell = (j + (c >> 1)) * p.nx + i + (c & 1);
    for (let k = 0; k < 6; k++) {
      const a = (cell * 6 + k) * 3, m = (f.light.max * w) / 65025, o = out[k];
      o.x += p.base[a] ** 2 * m; o.y += p.base[a + 1] ** 2 * m; o.z += p.base[a + 2] ** 2 * m;
      if (p.glow) for (let g = 0; g < n; g++) { const v = (p.glow[(cell * 6 + k) * n + g] ** 2 / 65025) * f.light.glow[g] * w, l = levels[g]; o.x += v * l.r; o.y += v * l.g; o.z += v * l.b; }
    }
  }
}
