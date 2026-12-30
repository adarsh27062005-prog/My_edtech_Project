// Work on lists of triangles with meshoptimizer, which comes with three.js. Two jobs:
//   node mesh.mjs place <in> <out>   called by squares.py: puts the triangles of every run in the order the graphics card
//                                    likes best (corners that several of them share are worked out once), and makes
//                                    simpler shapes of a run for mirrors.
//                                    in: uint32 length, JSON { corners, tris, levels, more, runs }, then places, everything
//                                    else about the corners, triangles; out: uint32 length, JSON { counts }, all the lists
//   node mesh.mjs people [names]     gives the bodies in public/game/3d/people two simpler ones each, for farther away.
//                                    ears.py and lids.py call it for every body they write.
// A simpler shape uses the corners that are there already, so it is only a shorter list of triangles. Its surface lies
// less than so many metres from the full one; the game takes it from where that is less than half a point.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MeshoptEncoder } from "../../node_modules/meshoptimizer/meshopt_encoder.js";
import { MeshoptSimplifier } from "../../node_modules/meshoptimizer/meshopt_simplifier.js";

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The same triangles in the best order. */
function order(tri, corners) {
  if (tri.length < 9) return tri;
  const t = Uint32Array.from(tri), [to] = MeshoptEncoder.reorderMesh(t, true, false), back = new Uint32Array(corners);
  to.forEach((v, i) => { if (v !== 0xffffffff) back[v] = i; });
  return t.map((v) => back[v]);
}

/** Fewer triangles for nearly the same shape. err: how far it may lie from the old one, in metres.
 *  A: what else is known about the corners, `worth.length` numbers each; worth: how many metres one of them counts for. */
function simpler(tri, P, A, worth, err, flags) {
  const size = MeshoptSimplifier.getScale(P, 3); if (!(size > 0)) return tri;
  return MeshoptSimplifier.simplifyWithAttributes(tri, P, 3, A, worth.length, worth.map((w) => w / size), null, 0, err, ["ErrorAbsolute", ...flags])[0];
}

/** How many metres one unit of paint is wide on these triangles. P: places; at(corner, 0 or 1): where it is painted. */
function scale(tri, P, at) {
  let a3 = 0, a2 = 0;
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = tri.subarray(i, i + 3), e = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), f = [0, 1, 2].map((k) => P[c * 3 + k] - P[a * 3 + k]); a3 += Math.hypot(...cross(e, f));
    a2 += Math.abs((at(b, 0) - at(a, 0)) * (at(c, 1) - at(a, 1)) - (at(b, 1) - at(a, 1)) * (at(c, 0) - at(a, 0)));
  }
  return a2 > 1e-9 ? Math.min(5, Math.sqrt(a3 / a2)) : 0;
}

function place([from, to]) {
  const file = readFileSync(from), raw = file.buffer.slice(file.byteOffset, file.byteOffset + file.length), h = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, h)));
  let at = 4 + h; const next = (T, n) => { const a = new T(raw, at, n); at += n * 4; return a; }, wide = 3 + 2 + head.more.length;
  const pos = next(Float32Array, head.corners * 3), rest = next(Float32Array, head.corners * wide), all = next(Uint32Array, head.tris * 3), local = new Int32Array(head.corners).fill(-1), lists = head.levels.map(() => []), counts = head.levels.map(() => []); at = 0;
  for (const [tris, plain] of head.runs) {
    // Numbered afresh from 0, so that small runs in a big place stay quick.
    const run = all.subarray(at, (at += tris * 3)), own = [], t = new Uint32Array(run.length); run.forEach((v, i) => { if (local[v] < 0) { local[v] = own.length; own.push(v); } t[i] = local[v]; }); for (const v of own) local[v] = -1;
    let was = order(t, own.length); was.forEach((v, i) => { run[i] = own[v]; });
    if (plain && tris > 8 && head.levels.length) {
      const P = new Float32Array(own.length * 3), A = new Float32Array(own.length * wide); own.forEach((v, i) => { P.set(pos.subarray(v * 3, v * 3 + 3), i * 3); A.set(rest.subarray(v * wide, v * wide + wide), i * wide); });
      const paint = scale(t, P, (v, k) => A[v * wide + 3 + k]);                   // the pattern may move no farther than the shape
      head.levels.forEach((err, k) => { const s = simpler(t, P, A, [...[0, 1, 2].map(() => err / head.turn), paint, paint, ...head.more.map((x) => err / x)], err, ["LockBorder"]); if (s.length < was.length * .85) was = order(s, own.length); for (const v of was) lists[k].push(own[v]); counts[k].push(was.length / 3); });
    } else head.levels.forEach((_, k) => { for (const v of was) lists[k].push(own[v]); counts[k].push(tris); });
  }
  const out = new TextEncoder().encode(JSON.stringify({ counts })), pad = (4 - ((4 + out.length) % 4)) % 4, size = new Uint8Array(4); new DataView(size.buffer).setUint32(0, out.length + pad, true);
  writeFileSync(to, Buffer.concat([size, out, new Uint8Array(pad).fill(32), all, ...lists.map((l) => Uint32Array.from(l))].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))));
}

/** How far the simpler bodies may lie from the full one, in metres. person.ts knows them too. */
const BODY = [.0022, .006];
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, FULL = { 5120: 127, 5121: 255, 5123: 65535 }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const turn = (q, v) => { const t = cross(q, v).map((x) => 2 * x), c = cross(q, t); return v.map((x, i) => x + q[3] * t[i] + c[i]); };
const both = (a, b) => { const c = cross(a, b); return [0, 1, 2].map((i) => a[3] * b[i] + b[3] * a[i] + c[i]).concat(a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]); };
function people(names) {
  const dir = fileURLToPath(new URL("../../public/game/3d/people/", import.meta.url)); if (!names.length) names = readdirSync(dir).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4));
  for (const name of names) {
    const file = readFileSync(dir + name + ".glb"), n = file.readUInt32LE(12), J = JSON.parse(file.subarray(20, 20 + n).toString()); let bin = file.subarray(28 + n, 28 + n + file.readUInt32LE(20 + n)); const extras = (J.scenes[J.scene ?? 0].extras ??= {});
    if (extras.simpler) { const first = J.accessors[extras.simpler[0]].bufferView; bin = bin.subarray(0, J.bufferViews[first].byteOffset); J.bufferViews.length = first; J.accessors.length = extras.simpler[0]; } // made before: out with the old ones
    const read = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = TYPE[a.componentType], k = WIDE[a.type], step = v.byteStride ?? k * T.BYTES_PER_ELEMENT, out = new Float32Array(a.count * k), full = a.normalized ? FULL[a.componentType] : 1; for (let q = 0; q < a.count; q++) { const o = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + q * step, e = new T(bin.buffer.slice(o, o + k * T.BYTES_PER_ELEMENT)); for (let c = 0; c < k; c++) out[q * k + c] = e[c] / full; } return out; };
    const prim = J.meshes[0].primitives[0], at = prim.attributes, P = read(at.POSITION), N = read(at.NORMAL), U = read(at.TEXCOORD_0), B = read(at.JOINTS_0), W = read(at.WEIGHTS_0), tri = Uint32Array.from(read(prim.indices)), count = P.length / 3;
    // The body bent at every joint, two ways: a simpler one has to follow elbows, knees and skirts as well.
    const joints = J.skins[0].joints, up = new Map(); J.nodes.forEach((o, i) => o.children?.forEach((c) => up.set(c, i)));
    const rest = new Map(), stands = (i) => { let r = rest.get(i); if (!r) { const o = J.nodes[i], t = o.translation ?? [0, 0, 0], q = o.rotation ?? [0, 0, 0, 1], u = up.has(i) ? stands(up.get(i)) : null; r = u ? { at: turn(u.q, t).map((v, k) => v + u.at[k]), q: both(u.q, q) } : { at: t, q }; rest.set(i, r); } return r; };
    const bent = [[1, 0], [-.7, .7]].map(([ax, az]) => {
      const pose = new Map(), bend = (i) => { let r = pose.get(i); if (!r) { const o = J.nodes[i], u = up.get(i), a = (/spine|chest|neck|head|hips|root/.test(o.name ?? "") ? .12 : .6) / 2, q = [Math.sin(a) * ax, 0, Math.sin(a) * az, Math.cos(a)]; if (u === undefined || !joints.includes(u)) r = { at: stands(i).at, q }; else { const p = bend(u); r = { at: turn(p.q, stands(i).at.map((v, k) => v - stands(u).at[k])).map((v, k) => v + p.at[k]), q: both(p.q, q) }; } pose.set(i, r); } return r; };
      const out = new Float32Array(P.length); for (let v = 0; v < count; v++) for (let k = 0; k < 4; k++) { const w = W[v * 4 + k]; if (!w) continue; const j = joints[B[v * 4 + k]], s = bend(j), o = stands(j).at, p = turn(s.q, [0, 1, 2].map((c) => P[v * 3 + c] - o[c])); for (let c = 0; c < 3; c++) out[v * 3 + c] += w * (p[c] + s.at[c]); } return out;
    });
    const A = new Float32Array(count * 11); for (let v = 0; v < count; v++) { for (let c = 0; c < 3; c++) { A[v * 11 + c] = N[v * 3 + c]; A[v * 11 + 5 + c] = bent[0][v * 3 + c]; A[v * 11 + 8 + c] = bent[1][v * 3 + c]; } A[v * 11 + 3] = U[v * 2]; A[v * 11 + 4] = U[v * 2 + 1]; }
    // A surface may hardly turn (.02): where it does, its shine changes, and that shows at any distance.
    const paint = scale(tri, P, (v, k) => U[v * 2 + k]), lists = BODY.map((err) => order(simpler(tri, P, A, [err / .02, err / .02, err / .02, paint, paint, .7, .7, .7, .7, .7, .7], err, []), count)), parts = [bin]; let end = bin.length; extras.simpler = [];
    const fill = () => { const pad = (4 - (end % 4)) % 4; parts.push(Buffer.alloc(pad)); end += pad; };
    for (const l of lists) { fill(); const a = Uint16Array.from(l); parts.push(Buffer.from(a.buffer)); J.bufferViews.push({ buffer: 0, byteOffset: end, byteLength: a.byteLength }); end += a.byteLength; extras.simpler.push(J.accessors.length); J.accessors.push({ bufferView: J.bufferViews.length - 1, componentType: 5123, count: l.length, type: "SCALAR" }); }
    fill(); J.buffers[0].byteLength = end; let head = Buffer.from(JSON.stringify(J)); head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]);
    const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32LE(x, i * 4)); return b; }; writeFileSync(dir + name + ".glb", Buffer.concat([u32(0x46546c67, 2, 28 + head.length + end, head.length, 0x4e4f534a), head, u32(end, 0x004e4942), ...parts]));
    console.log(name.padEnd(14), tri.length / 3, "->", lists.map((l) => l.length / 3).join(", "), "triangles,", Math.round(file.length / 1024), "->", Math.round((28 + head.length + end) / 1024), "KB");
  }
}

const [job, ...rest] = process.argv.slice(2);
if (job === "place") place(rest); else if (job === "people") people(rest); else { console.error("node mesh.mjs place <in> <out> | people [names]"); process.exit(1); }
