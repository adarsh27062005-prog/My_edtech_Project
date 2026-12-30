import * as THREE from "three";

// A camera sees about a third of a place, and a picture is drawn from several: the one for the screen, the quick depth
// picture before it, the world upside down for puddles. pack.py lists the triangles of a place square by square
// (art-source/3d/squares.py), and here the squares a camera can't see are left out before the graphics card has any work
// with them. Nothing of that shows: what is left out lies outside the picture.
// Small things and everything that moves also come in simpler shapes for farther away (art-source/3d/mesh.mjs). Out of doors
// mirrors take them from where the difference is smaller than half a point. The picture itself never does: a door line lies
// 3 mm above the body of a van, and a simpler body would swallow it here and there. The same goes for mirrors in rooms.

/** How the triangles of a part are listed: shape after shape, in each of them material after material, in each of those square after square. */
export type Squares = { /** Round everything in a square, six numbers each: x, y, z from, x, y, z to. Null: all in one piece, and it may move. */ box: Float32Array | null; /** The simpler shapes: how many metres each may lie from the full one. */ off: number[]; /** For each shape (the full one first) and material: how many triangles there are in each square. */ tris: number[][][] };
/** Part of a picture, from -1 to 1 across and up. */
export type Pane = [x0: number, y0: number, x1: number, y1: number];

const WHOLE: Pane[] = [[-1, -1, 1, 1]], M = new THREE.Matrix4(), BALL = new THREE.Sphere();
/** What the camera of the moment sees: the six sides of its view, once for each pane; where it stands; and from how many metres on something one metre big is half a point (0: it wants everything as it is). */
const sight = { turn: 0, sides: [] as Float32Array[], eye: new THREE.Vector3(), reach: 0 };
let rows = 0, panes = WHOLE;
/** The next picture is so many points high and may take simpler shapes (0: it may not), and it is only ever looked at through these panes. All pictures nobody announces get every shape in full. */
export function frame(high: number, p: Pane[] = WHOLE) { rows = high; panes = p; }
/** From how many metres on something one metre big is half a point in a picture so many points high. */
export const reach = (cam: THREE.Camera, high: number) => cam.projectionMatrix.elements[5] * high;
/** Called before every picture (see stage.ts). */
export function watch(cam: THREE.Camera) {
  const m = M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, row = (i: number) => [m[i], m[i + 4], m[i + 8], m[i + 12]], [x, y, z, w] = [0, 1, 2, 3].map(row), side = (a: number[], k: number, b: number[], l: number) => a.map((q, i) => q * k + b[i] * l);
  sight.turn++; sight.sides = panes.map(([x0, y0, x1, y1]) => new Float32Array([side(x, 1, w, -x0), side(w, x1, x, -1), side(y, 1, w, -y0), side(w, y1, y, -1), side(w, 1, z, 1), side(w, 1, z, -1)].flat())); panes = WHOLE;
  sight.eye.setFromMatrixPosition(cam.matrixWorld); sight.reach = reach(cam, rows); rows = 0;
}

/** The squares of one part: which of them the camera of the moment sees, and in which shape. */
export class Field {
  readonly n: number; readonly seen: Uint8Array; /** 0: the full shape. */ readonly shape: Uint8Array; private turn = -1;
  constructor(private box: Float32Array | null, private off: number[]) { this.n = box ? box.length / 6 : 1; this.seen = new Uint8Array(this.n).fill(1); this.shape = new Uint8Array(this.n); }
  private pick(d: number) { let l = 0; if (sight.reach) while (l < this.off.length && d > this.off[l] * sight.reach) l++; return l; }
  look(of: THREE.Mesh) {
    const b = this.box; if (this.turn === sight.turn) return; this.turn = sight.turn; const e = sight.eye;
    if (!b) { if (this.off.length) { BALL.copy(of.geometry.boundingSphere!).applyMatrix4(of.matrixWorld); this.shape[0] = this.pick(BALL.center.distanceTo(e) - BALL.radius); } return; }
    for (let i = 0, o = 0; i < this.n; i++, o += 6) {
      let seen = 0; for (const s of sight.sides) { let k = 0; for (; k < 24; k += 4) { const x = s[k], y = s[k + 1], z = s[k + 2]; if (x * b[x > 0 ? o + 3 : o] + y * b[y > 0 ? o + 4 : o + 1] + z * b[z > 0 ? o + 5 : o + 2] + s[k + 3] < 0) break; } if (k === 24) { seen = 1; break; } }
      this.seen[i] = seen; if (seen && this.off.length) this.shape[i] = this.pick(Math.hypot(Math.max(b[o] - e.x, 0, e.x - b[o + 3]), Math.max(b[o + 1] - e.y, 0, e.y - b[o + 4]), Math.max(b[o + 2] - e.z, 0, e.z - b[o + 5])));
    }
  }
}

/** For each shape and square: where its triangles start in the list, and how many numbers there are. */
export type Run = Uint32Array;

/** Part of a place. Only the squares its camera sees are drawn, neighbours in one go.
 *  three.js draws a BatchedMesh from a list of pieces, in one call. That list is all this needs, so it says it is one and brings its own. */
export class Cut extends THREE.Mesh<THREE.BufferGeometry, THREE.Material[]> {
  readonly isBatchedMesh = true; readonly _colorsTexture = null; readonly _matricesTexture = null; readonly _indirectTexture = null;
  readonly _multiDrawStarts: Int32Array; readonly _multiDrawCounts: Int32Array; _multiDrawCount = 0; private wide: number;
  /** runs: one for each group of the geometry. */
  constructor(g: THREE.BufferGeometry, m: THREE.Material[], private field: Field, private runs: Run[]) { super(g, m); this._multiDrawStarts = new Int32Array(field.n); this._multiDrawCounts = new Int32Array(field.n); this.wide = g.index!.array.BYTES_PER_ELEMENT; }
  onBeforeRender(_r: THREE.WebGLRenderer, _s: THREE.Scene, _c: THREE.Camera, _g: THREE.BufferGeometry, _m: THREE.Material, group: unknown) {
    const F = this.field, run = this.runs[(group as THREE.GeometryGroup).materialIndex ?? 0], S = this._multiDrawStarts, C = this._multiDrawCounts; F.look(this); let k = 0, end = -1;
    for (let i = 0; i < F.n; i++) { if (!F.seen[i]) continue; const q = (F.shape[i] * F.n + i) * 2, c = run[q + 1]; if (!c) continue; const a = run[q]; if (a === end) C[k - 1] += c; else { S[k] = a * this.wide; C[k++] = c; } end = a + c; } this._multiDrawCount = k;
  }
}
