"""Cuts a place into squares of ground, so that the game draws only what its camera can see.

A camera sees about a third of a place. pack.py therefore lists the triangles square by square (squares()), and
src/world/squares.ts leaves out the squares outside the picture: in the main picture, in the depth picture before it
and in the mirror of the puddles. Nothing of that shows, because what is left out lies outside the picture.

shapes() then puts the triangles of every square in the order the graphics card likes best: corners that several
triangles share are worked out once. That changes nothing in the shape. For small things and movers of outdoor places it
also makes two simpler shapes, 2.5 and 8 mm off at most. The game takes them in mirrors, from where that is less than
half a point. Both run in node (mesh.mjs)."""
import json, struct, subprocess, tempfile
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent


def curve(i, j, bits=6):
    """The place of square (i, j) on a Hilbert curve: neighbours on the ground stay neighbours in the list, so what is seen comes in few long runs."""
    d, s = 0, 1 << (bits - 1)
    while s:
        a, b = int(bool(i & s)), int(bool(j & s)); d += s * s * ((3 * a) ^ b)
        if not b:
            if a: i, j = s - 1 - (i & (s - 1)), s - 1 - (j & (s - 1))
            i, j = j, i
        s >>= 1
    return d


def squares(pos, tri, few=140):
    """For each triangle its square, and for each square the box round everything in it. A thing no bigger than a square stays whole."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    lo, hi = np.percentile(pos[tri].mean(1), 1, 0), np.percentile(pos[tri].mean(1), 99, 0); size = max(1.8, float(np.sqrt(max(1, (hi[0] - lo[0]) * (hi[2] - lo[2])) / few)))
    _, weld = np.unique(np.round(pos * 500).astype(np.int64), axis=0, return_inverse=True); t = weld.ravel()[tri]; n = int(t.max()) + 1
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e), np.int8), (e[:, 0], e[:, 1])), (n, n)), directed=False); who = lab[t[:, 0]]
    c = pos[tri].astype(np.float64); a, b = np.full((lab.max() + 1, 3), 1e9), np.full((lab.max() + 1, 3), -1e9)
    for k in range(3): np.minimum.at(a, who, c[:, k]); np.maximum.at(b, who, c[:, k])
    whole = (b - a)[:, [0, 2]].max(1)[who] <= size * 1.1; at = np.where(whole[:, None], ((a + b) / 2)[who], c.mean(1))[:, [0, 2]]
    ij = np.floor((at - at.min(0)) / size).astype(np.int64); key, inv = np.unique(ij, axis=0, return_inverse=True); inv = inv.ravel(); bits = int(ij.max()).bit_length() or 1
    rank = np.empty(len(key), np.int64); rank[np.argsort([curve(int(i), int(j), bits) for i, j in key])] = np.arange(len(key)); sq = rank[inv]; m = len(key)
    box = np.concatenate([np.full((m, 3), 1e9), np.full((m, 3), -1e9)], 1)
    for k in range(3): np.minimum.at(box[:, :3], sq, c[:, k]); np.maximum.at(box[:, 3:], sq, c[:, k])
    return sq, np.concatenate([np.floor(box[:, :3] * 100 - .5) / 100, np.ceil(box[:, 3:] * 100 + .5) / 100], 1)


OFF = (.0025, .008)   # the simpler shapes: how many metres each may lie from the full one


def shapes(tri, runs, simple, pos, rest, more, off=OFF, turn=.06):
    """Puts every run of triangles in the best order, and makes simpler shapes of the runs that allow it.
    tri: corners of every triangle; runs: how many triangles belong together, one after the other; simple: which runs may be simplified.
    pos: places of the corners; rest: their directions, paint coordinates and light. How much of a change counts as much as lying `off` metres
    from the full shape: `turn` for directions, `more` for each column of light. Paint counts by how many metres wide it is.
    Gives back the triangles, and for each simpler shape how many each run has left, and which."""
    tri = np.asarray(tri, np.uint32); off = list(off) if any(simple) else []
    if not len(tri): return tri.astype(np.int64), []
    with tempfile.TemporaryDirectory() as d:
        d = Path(d); head = json.dumps({"tris": len(tri), "corners": len(pos), "levels": off, "turn": turn, "more": list(more), "runs": [[int(r), int(bool(s))] for r, s in zip(runs, simple)]}).encode(); head += b" " * (-(4 + len(head)) % 4)
        (d / "in").write_bytes(struct.pack("<I", len(head)) + head + np.asarray(pos, "<f4").tobytes() + np.asarray(rest, "<f4").tobytes() + tri.astype("<u4").tobytes()); subprocess.run(["node", str(HERE / "mesh.mjs"), "place", str(d / "in"), str(d / "out")], check=True)
        raw = (d / "out").read_bytes(); h = struct.unpack("<I", raw[:4])[0]; counts = [[int(c) for c in q] for q in json.loads(raw[4:4 + h])["counts"]]; all_ = np.frombuffer(raw, "<u4", offset=4 + h).reshape(-1, 3).astype(np.int64)
    same = lambda q: np.sort(np.sort(q, 1) @ np.array([1 << 42, 1 << 21, 1])); assert (same(all_[:len(tri)]) == same(tri.astype(np.int64))).all(), "a triangle got lost"
    out, at = [], len(tri)
    for c in counts: out.append((c, all_[at:at + sum(c)])); at += sum(c)
    assert at == len(all_); return all_[:len(tri)], out
