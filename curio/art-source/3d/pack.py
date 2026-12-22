"""
Turns a built place (tools/scratch/3d/places/<name>) into what the game loads:
  public/game/3d/<name>.place       geometry + everything the game knows about the place, squeezed and gzipped
  public/game/3d/<name>-light.webp  painted-in light; -glow0.webp ... hold the lights that change, three to a picture
Light is stored as a square root, so dark corners keep their steps.
"""
import gzip, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image
HERE = Path(__file__).parent
WORK = HERE.parent.parent.parent / "tools/scratch/3d/places"
OUT = HERE.parent.parent / "public/game/3d"


def soften(a, r=2, s=.10):
    """Take the grain out of the baked light but keep shadow edges: stray bright dots first, then the rest (on the square root)."""
    import cv2
    q = np.sqrt(np.maximum(a, 0)).astype(np.float32)
    for k in range(3): m = cv2.medianBlur(q[..., k].copy(), 5); w = q[..., k] > m * 1.12 + .012; q[..., k] = np.where(w, m, q[..., k])
    return cv2.bilateralFilter(q, r * 2 + 1, s, r) ** 2


def pack(name):
    d = WORK / name; Z = np.load(d / "mesh.npz"); data = json.loads((d / "place.json").read_text())
    groups = list(data["groups"]); buf = bytearray(); head = {"place": data, "parts": []}
    def put(a):
        o = len(buf); buf.extend(a.tobytes()); return o
    def put16(a):
        """Neighbours are close together, so store the steps between them, low bytes first: gzip likes that far better."""
        a = np.asarray(a, np.int64).reshape(len(a), -1) if a.ndim > 1 else np.asarray(a, np.int64)[None]
        d = np.diff(a, axis=1, prepend=0); d = (d + 32768) % 65536 - 32768; z = np.where(d < 0, -2 * d - 1, 2 * d).astype(np.int64); return put(np.stack([z & 255, z >> 8]).astype("u1"))
    def put24(a):
        d = np.diff(np.asarray(a, np.int64), prepend=0); z = np.where(d < 0, -2 * d - 1, 2 * d); return put(np.stack([z & 255, (z >> 8) & 255, z >> 16]).astype("u1"))
    # ---- light pictures
    base = soften(Z["light/base"].astype(np.float32)); m = float(np.clip(np.percentile(base.max(-1), 99.93), .5, 6)); head["light"] = {"max": round(m, 4), "size": base.shape[0], "glow": []}
    enc = lambda a, k: (np.sqrt(np.clip(a / k, 0, 1)) * 255 + .5).astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(enc(base, m)).save(OUT / f"{name}-light.webp", quality=90, method=6)
    G = [soften(Z["light/" + g].astype(np.float32)).mean(-1) for g in groups]; gm = [float(np.clip(np.percentile(g, 99.93), .3, 6)) for g in G]; head["light"]["glow"] = [round(x, 4) for x in gm]
    for i in range(0, len(G), 3):
        ch = [enc(G[k], gm[k]) if k < len(G) else np.zeros(base.shape[:2], np.uint8) for k in range(i, i + 3)]
        Image.fromarray(np.stack(ch, -1)).save(OUT / f"{name}-glow{i // 3}.webp", quality=90, method=6)
    # ---- geometry
    parts = sorted({k.split("/")[0] for k in Z.files} - {"light", "probes"}); inks = 0; tris = 0
    for p in parts:
        g = {k.split("/")[1]: Z[k] for k in Z.files if k.startswith(p + "/")}
        lit = p == "big"; pos, nor, uv = g["pos"], g["nor"], g["uv_paint"]; blend = g.get("blend")
        lo, hi = pos.min(0), pos.max(0); span = np.maximum(hi - lo, 1e-3)
        cols = [np.round((pos - lo) / span * 65535).astype(np.int64), np.round(np.clip(nor, -1, 1) * 127).astype(np.int64)]
        corner_mat = np.zeros(len(pos), np.int64); corner_mat[g["tri"].ravel()] = np.repeat(g["mat"], 3)
        # paint coordinates: whole tiles are taken off, then squeezed per material
        uq = np.zeros((len(pos), 2), np.int64); boxes = []
        for k in range(len(g["mats"])):
            w = corner_mat == k
            if not w.any(): boxes.append([0, 0, 1, 1]); continue
            a, b = uv[w].min(0), uv[w].max(0); r = np.maximum(b - a, 1e-4); uq[w] = np.round((uv[w] - a) / r * 65535); boxes.append([round(float(x), 5) for x in (*a, *r)])
        cols += [uq, corner_mat[:, None]]
        if lit: cols.append(np.round(np.clip(g["uv_light"], 0, 1) * [65535, 65535]).astype(np.int64))
        else:
            cols.append(enc(g["lit_base"], m).astype(np.int64))
            for i, q in enumerate(groups): cols.append(enc(g["lit_" + q].mean(-1, keepdims=True), gm[i]).astype(np.int64))
        if blend is not None: cols.append(np.round(blend * 255).astype(np.int64)[:, None])
        K = np.concatenate(cols, 1); _, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); n = len(first)
        tri = inv[g["tri"]]; order = np.argsort(g["mat"], kind="stable"); tri = tri[order]; mats = g["mat"][order]
        # number the corners in the order they are used: friendlier to the graphics card and to gzip
        seen = np.full(n, -1, np.int64); _, fi = np.unique(tri.ravel(), return_index=True); used = tri.ravel()[np.sort(fi)]; seen[used] = np.arange(len(used)); tri = seen[tri]; first = first[used]; n = len(used)
        c = [x[first] for x in cols]; part = {"name": p, "n": n, "lo": [round(float(x), 4) for x in lo], "span": [round(float(x), 4) for x in span], "lit": lit}
        part["pos"] = put16(c[0].T); part["nor"] = put(c[1].astype("i1").T.copy()); part["uv"] = put16(c[2].T)
        if lit: part["uv2"] = put16(c[4].T)
        else:
            part["base"] = put(c[4].astype("u1").T.copy())
            if groups: part["glow"] = put(np.concatenate(c[5:5 + len(groups)], 1).astype("u1").T.copy())
        if blend is not None: part["blend"] = put(c[-1].astype("u1"))
        part["index"] = put24(tri.ravel()); part["tris"] = len(tri); part["groups"] = []
        for k in range(len(g["mats"])):
            w = np.nonzero(mats == k)[0]
            if len(w): part["groups"].append([str(g["mats"][k]), int(w[0]) * 3, len(w) * 3, boxes[k]])
        ink = g["ink"]
        if len(ink):
            ink = ink[((ink >= lo - .01) & (ink <= hi + .01)).all((1, 2))]
            if p == "big": ink = ink[~((ink[:, 0, 1] < .012) & (ink[:, 1, 1] < .012))]
            q = np.round((ink - lo) / span * 65535).astype(np.int64); q = np.unique(np.where((q[:, :1] > q[:, 1:]).any(-1, keepdims=True), q[:, ::-1], q).reshape(-1, 6), axis=0); part["ink"] = put16(q.T); part["inks"] = len(q); inks += len(q)
        tris += len(tri); head["parts"].append(part)
    # ---- light for people: six directions per spot on the floor
    P = data["probes"]; nx, nz = P["nx"], P["nz"]; pb = Z["probes/lit_base"].reshape(nz, nx, 6, 3); pg = np.stack([Z["probes/lit_" + g].reshape(nz, nx, 6, 3).mean(-1) for g in groups], -1) if groups else np.zeros((nz, nx, 6, 0))
    ok = pb.sum((2, 3)) + pg.sum((2, 3)) > .02
    X, ZZ = np.meshgrid(P["x"] + np.arange(nx) * P["step"], P["z"] + np.arange(nz) * P["step"])
    for bx, bz, w, dd, ry, h in data["blocks"]:
        if h < 1.1: continue
        t = np.radians(ry); dx, dz = X - bx, ZZ - bz; lx, lz = dx * np.cos(t) - dz * np.sin(t), dx * np.sin(t) + dz * np.cos(t); ok &= ~((abs(lx) < w / 2) & (abs(lz) < dd / 2))
    from scipy import ndimage as ndi
    ix = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True); pb, pg = pb[ix[0], ix[1]], pg[ix[0], ix[1]]
    head["probes"] = {**P, "base": put(enc(pb, m)), **({"glow": put(np.stack([enc(pg[..., i], gm[i]) for i in range(len(groups))], -1))} if groups else {})}
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4)
    raw = b"CURO" + struct.pack("<I", len(h)) + h + bytes(buf); (OUT / f"{name}.place").write_bytes(gzip.compress(raw, 9))
    kb = lambda f: round((OUT / f).stat().st_size / 1024)
    print(f"{name}: {tris} triangles, {inks} ink lines, {kb(name + '.place')} KB geometry, {kb(name + '-light.webp')} KB light" + "".join(f", {kb(f'{name}-glow{i // 3}.webp')} KB glow" for i in range(0, len(groups), 3)))


if __name__ == "__main__":
    for n in sys.argv[1:]: pack(n)
