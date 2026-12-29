"""Cuts a place into squares of ground, so that the game draws only what its camera can see.

A camera sees about a third of a place. pack.py therefore lists the triangles square by square (squares()), and
src/world/squares.ts leaves out the squares outside the picture: in the main picture, in the depth picture before it
and in the mirror of the puddles. Nothing of that shows, because what is left out lies outside the picture.

tidy() then puts the triangles of every square in the order the graphics card likes best: corners that several
triangles share are worked out once. The shape stays exactly the same. It runs in node (order.mjs)."""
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


def tidy(tri, runs):
    """tri: corners of every triangle; runs: how many triangles belong together, one after the other."""
    if not len(tri): return tri
    with tempfile.TemporaryDirectory() as d:
        d = Path(d); t = np.asarray(tri, np.uint32); head = json.dumps({"tris": len(t), "corners": int(t.max()) + 1, "runs": [int(r) for r in runs]}).encode(); head += b" " * (-(4 + len(head)) % 4)
        (d / "in").write_bytes(struct.pack("<I", len(head)) + head + t.tobytes()); subprocess.run(["node", str(HERE / "order.mjs"), str(d / "in"), str(d / "out")], check=True)
        out = np.frombuffer((d / "out").read_bytes(), np.uint32).reshape(-1, 3).astype(np.int64)
    same = lambda q: np.sort(np.sort(q, 1) @ np.array([1 << 42, 1 << 21, 1])); assert (same(out) == same(t.astype(np.int64))).all(), "a triangle got lost"
    return out
