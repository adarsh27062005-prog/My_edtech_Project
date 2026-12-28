"""python crown.py <file.glb> ... : puts a lid on the small opening that the hair shell leaves on top of a head.

The head is a stack of rings and its top ring is not a point, so from above you could look inside. This adds one point in the
middle of that ring and a fan of triangles around it. sculpt.glb() calls it for every person it writes; run it by hand for
people whose sheets were painted with an older version of the scripts. A closed head is left as it is."""
import sys, json, struct
from pathlib import Path
import numpy as np

KIND = {5120: np.int8, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; WIDE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def close(path):
    data = Path(path).read_bytes(); n = struct.unpack_from("<I", data, 12)[0]; gl = json.loads(data[20:20 + n]); body = data[28 + n:]
    raw = [body[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in gl["bufferViews"]]
    def read(i):
        a = gl["accessors"][i]; v = gl["bufferViews"][a["bufferView"]]; t = KIND[a["componentType"]]; w = WIDE[a["type"]]; row = v.get("byteStride", w * np.dtype(t).itemsize)
        return np.frombuffer(raw[a["bufferView"]], np.uint8).reshape(a["count"], row)[:, :w * np.dtype(t).itemsize].copy().view(t).reshape(a["count"], w)
    prim = gl["meshes"][0]["primitives"][0]; A = prim["attributes"]; P, N, T, J, W = (read(A[k]) for k in ("POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0")); tri = read(prim["indices"]).reshape(-1, 3).astype(np.int64)
    # Every part is a grid written row by row, and a row shares one height in the atlas: that is how the rings are found again.
    key = np.sort(tri[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); key, many = np.unique(key, axis=0, return_counts=True); rim = {(int(a), int(b)) for a, b in key[many == 1]}
    cut = np.flatnonzero((np.diff(T[:, 1].astype(int)) != 0) | (np.diff(T[:, 0].astype(int)) < 0)) + 1; add = []; top = P[:, 1].max()
    for a, b in zip(np.r_[0, cut], np.r_[cut, len(P)]):
        if b - a < 12: continue
        q = P[a:b]; size = np.linalg.norm(np.diff(q, axis=0), axis=1).sum(); open_ = np.mean([(i, i + 1) in rim for i in range(a, b - 1)])
        if q[:, 1].mean() > top - .09 and .008 < size < .25 and np.linalg.norm(q[0] - q[-1]) < 2e-3 and open_ > .9: add.append(np.arange(a, b - 1))
    if not add: return 0
    p2, n2, t2, j2, w2, f2 = [P], [N], [T], [J], [W], [tri]; k = len(P)
    for loop in add:
        ids = loop; q = P[ids]; c = q.mean(0); r = np.linalg.norm(q - c, axis=1).mean(); up = np.sum((q - c)[:, [0]] * np.roll(q - c, -1, 0)[:, [2]] - (q - c)[:, [2]] * np.roll(q - c, -1, 0)[:, [0]])
        uv = T[ids].astype(float).mean(0) + np.array([0, 5 / 1024 * 65535])                                       # a few texels down the atlas, so the lid has a real patch of paint
        p2.append((c + np.array([0, r * .12, 0]))[None].astype(P.dtype)); n2.append(np.array([[0, 127, 0]], N.dtype)); t2.append(uv.round()[None].astype(T.dtype)); j2.append(J[ids[:1]]); w2.append(W[ids[:1]])
        nxt = np.roll(ids, -1); f = np.stack([np.full(len(ids), k), ids, nxt], 1) if up < 0 else np.stack([np.full(len(ids), k), nxt, ids], 1); f2.append(f); k += 1
    P, N, T, J, W, tri = map(np.concatenate, (p2, n2, t2, j2, w2, f2)); N = np.concatenate([N, np.zeros((len(N), 1), N.dtype)], 1)
    for name, arr in (("POSITION", P), ("NORMAL", N), ("TEXCOORD_0", T), ("JOINTS_0", J), ("WEIGHTS_0", W), ("indices", tri.astype(np.uint16 if k < 65536 else np.uint32).reshape(-1))):
        a = gl["accessors"][prim["indices"] if name == "indices" else A[name]]; raw[a["bufferView"]] = arr.tobytes(); a["count"] = len(arr)
        if name == "POSITION": a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()
    out = b""
    for v, b in zip(gl["bufferViews"], raw): v["byteOffset"], v["byteLength"] = len(out), len(b); out += b + b"\0" * (-len(b) % 4)
    gl["buffers"][0]["byteLength"] = len(out); js = json.dumps(gl, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
    Path(path).write_bytes(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(out), 0x004E4942) + out); return len(add)


if __name__ == "__main__":
    for f in sys.argv[1:]: print(Path(f).stem, "lids:", close(f))
