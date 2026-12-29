// Called by squares.py: puts the triangles of every run in the order the graphics card likes best (shared corners are
// worked out once). Which triangles there are, and which way they face, stays the same.
//   node order.mjs <in> <out>     in: uint32 length, JSON { tris, corners, runs }, the triangles; out: the triangles
// Uses meshoptimizer, which comes with three.js.
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "../../node_modules/meshoptimizer/meshopt_encoder.js";

await MeshoptEncoder.ready;
const file = readFileSync(process.argv[2]), raw = file.buffer.slice(file.byteOffset, file.byteOffset + file.length), h = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, h)));
const all = new Uint32Array(raw, 4 + h, head.tris * 3), local = new Int32Array(head.corners).fill(-1); let at = 0;
for (const tris of head.runs) {
  const run = all.subarray(at, (at += tris * 3)); if (tris < 3) continue;
  // Numbered afresh from 0, so that small runs in a big place stay quick.
  const own = [], t = new Uint32Array(run.length); run.forEach((v, i) => { if (local[v] < 0) { local[v] = own.length; own.push(v); } t[i] = local[v]; }); for (const v of own) local[v] = -1;
  const [to] = MeshoptEncoder.reorderMesh(t, true, false), back = new Uint32Array(own.length); to.forEach((v, i) => { if (v !== 0xffffffff) back[v] = i; }); t.forEach((v, i) => { run[i] = own[back[v]]; });
}
writeFileSync(process.argv[3], new Uint8Array(all.buffer, all.byteOffset, all.byteLength));
