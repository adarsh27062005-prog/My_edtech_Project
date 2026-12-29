import * as THREE from "three";

// A camera sees about a third of a place, and a picture is drawn from several: the one for the screen, the quick depth
// picture before it, the world upside down for puddles. pack.py lists the triangles of a place square by square
// (art-source/3d/squares.py), and here the squares a camera can't see are left out before the graphics card has any work
// with them. Nothing of that shows: what is left out lies outside the picture.

/** How the ground is cut up. */
export type Squares = { /** Round everything in a square, six numbers each: x, y, z from, x, y, z to. */ box: Float32Array; /** For each material: how many triangles it has in each square. */ tris: number[][] };
/** Part of a picture, from -1 to 1 across and up. */
export type Pane = [x0: number, y0: number, x1: number, y1: number];

const WHOLE: Pane[] = [[-1, -1, 1, 1]], M = new THREE.Matrix4();
/** What the camera of the moment sees: the six sides of its view, once for each pane. */
const sight = { turn: 0, sides: [] as Float32Array[] };
let panes = WHOLE;
/** The next picture is only ever looked at through these panes. */
export function through(p: Pane[]) { panes = p; }
/** Called before every picture (see stage.ts). */
export function watch(cam: THREE.Camera) {
  const m = M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, row = (i: number) => [m[i], m[i + 4], m[i + 8], m[i + 12]], [x, y, z, w] = [0, 1, 2, 3].map(row), side = (a: number[], k: number, b: number[], l: number) => a.map((q, i) => q * k + b[i] * l);
  sight.turn++; sight.sides = panes.map(([x0, y0, x1, y1]) => new Float32Array([side(x, 1, w, -x0), side(w, x1, x, -1), side(y, 1, w, -y0), side(w, y1, y, -1), side(w, 1, z, 1), side(w, 1, z, -1)].flat())); panes = WHOLE;
}

/** The squares of one part, and which of them the camera of the moment sees. */
export class Field {
  readonly n: number; readonly seen: Uint8Array; private turn = -1;
  constructor(private box: Float32Array | null) { this.n = box ? box.length / 6 : 1; this.seen = new Uint8Array(this.n).fill(1); }
  look() {
    const b = this.box; if (!b || this.turn === sight.turn) return; this.turn = sight.turn;
    for (let i = 0, o = 0; i < this.n; i++, o += 6) {
      let seen = 0; for (const s of sight.sides) { let k = 0; for (; k < 24; k += 4) { const x = s[k], y = s[k + 1], z = s[k + 2]; if (x * b[x > 0 ? o + 3 : o] + y * b[y > 0 ? o + 4 : o + 1] + z * b[z > 0 ? o + 5 : o + 2] + s[k + 3] < 0) break; } if (k === 24) { seen = 1; break; } }
      this.seen[i] = seen;
    }
  }
}

/** For each square: where its triangles start in the list, and how many numbers there are. */
export type Run = Uint32Array;

/** Part of a place. Only the squares its camera sees are drawn, neighbours in one go.
 *  three.js draws a BatchedMesh from a list of pieces, in one call. That list is all this needs, so it says it is one and brings its own. */
export class Cut extends THREE.Mesh<THREE.BufferGeometry, THREE.Material[]> {
  readonly isBatchedMesh = true; readonly _colorsTexture = null; readonly _matricesTexture = null; readonly _indirectTexture = null;
  readonly _multiDrawStarts: Int32Array; readonly _multiDrawCounts: Int32Array; _multiDrawCount = 0; private wide: number;
  /** runs: one for each group of the geometry. */
  constructor(g: THREE.BufferGeometry, m: THREE.Material[], private field: Field, private runs: Run[]) { super(g, m); this._multiDrawStarts = new Int32Array(field.n); this._multiDrawCounts = new Int32Array(field.n); this.wide = g.index!.array.BYTES_PER_ELEMENT; }
  onBeforeRender(_r: THREE.WebGLRenderer, _s: THREE.Scene, _c: THREE.Camera, _g: THREE.BufferGeometry, _m: THREE.Material, group: unknown) {
    const F = this.field, run = this.runs[(group as THREE.GeometryGroup).materialIndex ?? 0], S = this._multiDrawStarts, C = this._multiDrawCounts; F.look(); let k = 0, end = -1;
    for (let i = 0; i < F.n; i++) { const c = run[i * 2 + 1]; if (!c || !F.seen[i]) continue; const a = run[i * 2]; if (a === end) C[k - 1] += c; else { S[k] = a * this.wide; C[k++] = c; } end = a + c; } this._multiDrawCount = k;
  }
}
