"""
Turns a built place (tools/scratch/3d/places/<name>) into what the game loads:
  public/game/3d/<name>.place       geometry + everything the game knows about the place, squeezed and gzipped
  public/game/3d/<name>-light.webp  painted-in light; -glow0.webp ... hold the lights that change, three to a picture
  public/game/3d/<name>-dir.webp    where that light comes from (-gdir: the same for the changing lights): three grey pictures
                                    under each other, how much light surfaces leaning three ways catch (see docs/upgrade-look.md)
Light is stored as a square root, so dark corners keep their steps.
"""
import gzip, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image
import squares
from solid import keep
HERE = Path(__file__).parent
WORK = HERE.parent.parent.parent / "tools/scratch/3d/places"
OUT = HERE.parent.parent / "public/game/3d"


def patches(uv, tri, k):
    """Which spot of a k x k light picture belongs to which patch of the place (0 = to none), so that patches never smear into each other."""
    import cv2
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, inv = np.unique(np.round(uv * 2e5).astype(np.int64), axis=0, return_inverse=True); t = inv.ravel()[tri]; n = int(t.max()) + 1
    _, lab = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(n, n)), directed=False)
    im = np.zeros((k, k), np.int32); q = np.round((np.stack([uv[:, 0], 1 - uv[:, 1]], -1)[tri] * k - .5) * 16).astype(np.int32); who = lab[t[:, 0]] + 1
    for f, w in zip(q, who.tolist()): cv2.fillConvexPoly(im, f, w, shift=4)
    return im


def calm(a, guide, who, r=2, s=1.6, edge=.03):
    """Average each spot with neighbours of its own patch that are about as bright: grain goes, the edges of shadows stay."""
    out = np.zeros_like(a); total = np.zeros(guide.shape, np.float32); k = guide.shape[0]
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            A = (slice(max(0, dy), k + min(0, dy)), slice(max(0, dx), k + min(0, dx))); B = (slice(max(0, -dy), k + min(0, -dy)), slice(max(0, -dx), k + min(0, -dx)))
            w = np.exp(-(dx * dx + dy * dy) / (2 * s * s), dtype=np.float32) * np.exp(-((guide[A] - guide[B]) / (edge + .06 * guide[A])) ** 2 / 2) * (who[A] == who[B]); out[A] += a[B] * (w[..., None] if a.ndim > 2 else w); total[A] += w
    return out / np.maximum(total, 1e-6)[..., None] if a.ndim > 2 else out / np.maximum(total, 1e-6)


def fill(a, who):
    """The space between the patches takes on the colours around it: nothing dark creeps in at the edges, and the file gets smaller."""
    import cv2
    a = a if a.ndim > 2 else a[..., None]; w = (who > 0).astype(np.float32); steps = [(a * w[..., None], w)]
    while steps[-1][1].shape[0] > 4:
        x, m = steps[-1]; h = m.shape[0] // 2; steps.append((cv2.resize(x, (h, h), interpolation=cv2.INTER_AREA).reshape(h, h, -1), cv2.resize(m, (h, h), interpolation=cv2.INTER_AREA)))
    x, m = steps[-1]; got = x / np.maximum(m, 1e-4)[..., None]
    for x, m in steps[-2::-1]: k = m.shape[0]; up = cv2.resize(got, (k, k), interpolation=cv2.INTER_LINEAR).reshape(k, k, -1); full = np.clip(m, 0, 1)[..., None]; got = x + up * (1 - full)
    return np.where(who[..., None] > 0, a, got).squeeze()


def soften(a, who):
    """Take the grain out of the baked light but keep shadow edges: stray bright dots first, then the rest (on the square root)."""
    import cv2
    q = np.sqrt(np.maximum(a, 0)).astype(np.float32)
    for k in range(3): m = cv2.medianBlur(q[..., k].copy(), 5); w = q[..., k] > m * 1.12 + .012; q[..., k] = np.where(w, m, q[..., k])
    return fill(calm(q, q.mean(-1), who), who) ** 2


LUM = np.array([.3, .55, .15], np.float32)


def toward(E):
    """Light caught flat and leaning three ways -> three numbers from 0 to 1 that tell where it comes from. .577 each: straight on."""
    dark = E[0] < 2e-3; return np.where(dark[..., None], .57735, np.sqrt(np.clip(np.stack(E[1:], -1) / (3 * np.maximum(E[0], 1e-4)[..., None]), 0, 1)))


def ground(Z, spots):
    """The ground under each spot (x, z, not above y): its height, and where its light is kept. None where there is none."""
    pos, uv, tri = Z["big/pos"], Z["big/uv_light"], Z["big/tri"]; A, B, C = (pos[tri[:, k]] for k in range(3)); n = np.cross(B - A, C - A); up = np.nonzero(n[:, 1] > .45 * np.linalg.norm(n, axis=1))[0]; cell = {}; lo = np.floor(np.minimum(np.minimum(A, B), C)[up]).astype(int); hi = np.floor(np.maximum(np.maximum(A, B), C)[up]).astype(int)
    for i, a, b in zip(up.tolist(), lo.tolist(), hi.tolist()):
        for x in range(a[0], b[0] + 1):
            for z in range(a[2], b[2] + 1): cell.setdefault((x, z), []).append(i)
    out = []
    for x, z, y in spots:
        i = np.array(cell.get((int(np.floor(x)), int(np.floor(z))), []), int); got = None
        if len(i):
            a, b, c = A[i], B[i], C[i]; d = (b[:, 2] - c[:, 2]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 2] - c[:, 2]) + 1e-12; u = ((b[:, 2] - c[:, 2]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (z - c[:, 2])) / d; v = ((c[:, 2] - a[:, 2]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (z - c[:, 2])) / d; w = 1 - u - v; h = u * a[:, 1] + v * b[:, 1] + w * c[:, 1]; ok = (u > -1e-4) & (v > -1e-4) & (w > -1e-4) & (h < y)
            if ok.any(): k = np.nonzero(ok)[0][h[ok].argmax()]; t = tri[i[k]]; got = (float(h[k]), *(u[k] * uv[t[0]] + v[k] * uv[t[1]] + w[k] * uv[t[2]]))
        out.append(got)
    return out


WOODS = {"oak": 1, "walnut": 1, "brown": 1, "bark": 1, "antler": 1, "doll": 1, "timber": 0}   # which way the grain runs in the picture: 0 across, 1 up


def grain(g, hair=()):
    """Wood is cut along its grain: on a long, narrow face it runs the long way, round a pole it runs along the pole. Turns the paint of every wooden face where it doesn't (hair: colours that are no wood here)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    kind = np.array([-1 if str(m) in hair else WOODS.get(str(m).split("~")[0], -1) for m in g["mats"]]); of = kind[g["mat"]]; tri = g["tri"][of >= 0]; of = of[of >= 0]; uv = g["uv_paint"].copy()
    if not len(tri): return uv, 0
    # how paint lies on each triangle: the thin strips of rounded edges, where it is squeezed, have no say
    P = g["pos"]; e1, e2 = P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]; d1, d2 = uv[tri[:, 1]] - uv[tri[:, 0]], uv[tri[:, 2]] - uv[tri[:, 0]]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
    U, W = (np.linalg.norm(q, axis=1) for q in ((e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det, (e2 * d1[:, :1] - e1 * d2[:, :1]) / det)); even = (np.maximum(U, W) < 2.2) & (np.minimum(U, W) > .6) & (np.maximum(U, W) < 1.4 * np.minimum(U, W))
    # a face, or everything round one pole: corners that agree in place and paint belong together
    if not even.any(): return uv, 0
    tri, of = tri[even], of[even]; _, inv = np.unique(np.concatenate([np.round(P * 2000), np.round(uv * 2000)], 1).astype(np.int64), axis=0, return_inverse=True); t = inv.ravel()[tri]; n = int(t.max()) + 1
    _, lab = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(n, n)), directed=False); who = lab[t[:, 0]]; N = int(lab.max()) + 1
    lo = np.full((N, 2), 1e9); hi = -lo
    for k in range(3): np.minimum.at(lo, who, uv[tri[:, k]]); np.maximum.at(hi, who, uv[tri[:, k]])
    span = hi - lo; run = np.zeros(N, int); run[who] = of; i = np.arange(N); a, b = span[i, run], span[i, 1 - run]        # how long along the grain, how long across it
    bend = np.zeros((N, 2))                                                                                              # how much a face curves along each side of its paint
    for j, k in ((0, 1), (1, 2), (2, 0)):
        d = np.abs(uv[tri[:, j]] - uv[tri[:, k]]); q = np.linalg.norm(g["nor"][tri[:, j]] - g["nor"][tri[:, k]], axis=1)
        for s in (0, 1): w = d[:, s] > 4 * d[:, 1 - s]; np.add.at(bend[:, s], who[w], q[w])
    curved = bend.sum(1) > .5; pole = curved & (bend[i, run] > 3 * bend[i, 1 - run]); right = curved & (bend[i, 1 - run] > 3 * bend[i, run]); slim = (b > 1.3 * a) & ((run == 1) | (a * 1.6 < .4)); turn = (pole | slim) & ~right & np.isin(i, who)
    c = np.unique(tri[turn[who]]); uv[c] = uv[c][:, ::-1]; return uv, int(turn.sum())


def pack(name):
    d = WORK / name; Z = np.load(d / "mesh.npz"); data = json.loads((d / "place.json").read_text()); sown = data.pop("sown", [])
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
    size = Z["light/base"].shape[0]; who = patches(Z["big/uv_light"], Z["big/tri"], size); base = soften(Z["light/base"].astype(np.float32), who); m = float(np.clip(np.percentile(base.max(-1), 99.93), .5, 6)); head["light"] = {"max": round(m, 4), "size": base.shape[0], "glow": []}
    enc = lambda a, k: (np.sqrt(np.clip(a / k, 0, 1)) * 255 + .5).astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    keep(OUT / f"{name}-light.webp", Image.fromarray(enc(base, m)), quality=90, method=6)
    G = [soften(Z["light/" + g].astype(np.float32), who).mean(-1) for g in groups]; gm = [float(np.clip(np.percentile(g, 99.93), .3, 6)) for g in G]; head["light"]["glow"] = [round(x, 4) for x in gm]
    for i in range(0, len(G), 3):
        ch = [enc(G[k], gm[k]) if k < len(G) else np.zeros(base.shape[:2], np.uint8) for k in range(i, i + 3)]
        keep(OUT / f"{name}-glow{i // 3}.webp", Image.fromarray(np.stack(ch, -1)), quality=90, method=6)
    aims = [k for k in ("dir", "gdir") if f"light/{k}0" in Z.files]; head["light"]["dir"] = "dir" in aims; small = patches(Z["big/uv_light"], Z["big/tri"], size // 2)
    for k in aims:
        E = np.stack([Z[f"light/{k}{i}"].astype(np.float32) @ LUM for i in range(4)], -1); g = np.sqrt(calm(E[..., 0], np.sqrt(E[..., 0]), small, 2, 1.6, .06)); E = calm(E, g, small, 4, 2.4, .035)
        q = fill(toward([E[..., i] for i in range(4)]), small); keep(OUT / f"{name}-{k}.webp", Image.fromarray((np.concatenate([q[..., i] for i in range(3)], 0) * 255 + .5).astype(np.uint8)), quality=82, method=6)
    # ---- geometry
    parts = sorted({k.split("/")[0] for k in Z.files} - {"light", "probes", "plants"}); tris = 0
    for p in parts:
        g = {k.split("/")[1]: Z[k] for k in Z.files if k.startswith(p + "/")}
        lit = p == "big"; pos, nor, (uv, _) = g["pos"], g["nor"], grain(g, ("brown",) if name == "drury-lane" else ()); blend = g.get("blend")
        long = np.linalg.norm(nor, axis=1, keepdims=True); nor = np.where(long > .05, nor / np.maximum(long, 1e-6), np.array([0, 1, 0], nor.dtype))   # a face squashed to a line has no direction; one such corner would black out the picture
        if not lit:
            # Corners that meet in one point and face the same way share their light, broad faces counting most.
            _, inv = np.unique(np.concatenate([np.round(pos * 1000), np.round(nor * 40)], 1).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); w = g["area"].astype(np.float64) + 1e-7; tw = np.bincount(inv, w)
            for k in [k for k in g if k.startswith("lit_")]: g[k] = np.stack([np.bincount(inv, w * g[k][:, c]) / tw for c in range(3)], -1)[inv].astype(np.float32)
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
            for k in aims: cols.append((toward([g[f"lit_{k}{i}"] @ LUM for i in range(4)]) * 255 + .5).astype(np.int64))
        if blend is not None: cols.append(np.round(blend * 255).astype(np.int64)[:, None])
        K = np.concatenate(cols, 1); _, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); n = len(first)
        tri = inv[g["tri"]]; whole = p.startswith("mover:"); sq, box = (np.zeros(len(tri), np.int64), None) if whole else squares.squares(pos, g["tri"]); order = np.lexsort((sq, g["mat"])); tri, mats, sq = tri[order], g["mat"][order], sq[order]
        cut = np.concatenate([[0], np.flatnonzero(np.diff(mats) | np.diff(sq)) + 1]); runs = np.diff(np.append(cut, len(tri)))
        # Out of doors small things get simpler shapes, for mirrors (src/world/squares.ts). Pictures, leaves, panes and cloth in the wind stay as they are.
        flat = [q.startswith(("pic:", "cut:", "room:", "leaf")) or "~wind" in q for q in map(str, g["mats"])]; dim = lambda a: np.sqrt(np.clip(a, 0, None) / m)
        shade = [] if lit else [dim(g["lit_base"] @ LUM), dim(sum((g["lit_" + q] @ LUM for q in groups), np.zeros(len(pos))))]
        tri, simpler = squares.shapes(tri, runs, [not lit and not data.get("indoor") and not flat[mats[i]] for i in cut], pos[first], np.concatenate([nor, uv, *[x[:, None] for x in shade]], 1)[first], [.02] * len(shade))
        # number the corners in the order they are used: friendlier to the graphics card and to gzip
        seen = np.full(n, -1, np.int64); _, fi = np.unique(tri.ravel(), return_index=True); used = tri.ravel()[np.sort(fi)]; seen[used] = np.arange(len(used)); tri = seen[tri]; simpler = [(c, seen[t]) for c, t in simpler]; first = first[used]; n = len(used)
        c = [x[first] for x in cols]; part = {"name": p, "n": n, "lo": [round(float(x), 4) for x in lo], "span": [round(float(x), 4) for x in span], "lit": lit}
        part["pos"] = put16(c[0].T); part["nor"] = put(c[1].astype("i1").T.copy()); part["uv"] = put16(c[2].T)
        if lit: part["uv2"] = put16(c[4].T)
        else:
            part["base"] = put(c[4].astype("u1").T.copy())
            if groups: part["glow"] = put(np.concatenate(c[5:5 + len(groups)], 1).astype("u1").T.copy())
            for i, k in enumerate(aims): part[k] = put(c[5 + len(groups) + i].astype("u1").T.copy())
        if blend is not None: part["blend"] = put(c[-1].astype("u1"))
        part["index"] = put24(tri.ravel()); part["tris"] = len(tri); part["groups"] = []
        for k in range(len(g["mats"])):
            w = np.nonzero(mats == k)[0]
            if len(w): part["groups"].append([str(g["mats"][k]), int(w[0]) * 3, len(w) * 3, boxes[k], *([] if whole else [np.bincount(sq[w], minlength=len(box)).tolist()])])
        if not whole: part["squares"] = [round(float(x), 2) for x in box.ravel()]          # and how many triangles each material has in each square
        if simpler:                                                                      # and the same for the simpler shapes: how far off, their triangles, and how many of each material in each square
            place = {(int(mats[i]), int(sq[i])): j for j, i in enumerate(cut)}; used_ = [k for k in range(len(g["mats"])) if (mats == k).any()]
            part["far"] = [{"off": o, "index": put24(t.ravel()), "tris": len(t), "groups": [[c[place[k, s]] if (k, s) in place else 0 for s in range(1 if whole else len(box))] for k in used_]} for o, (c, t) in zip(squares.OFF, simpler)]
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
    # ---- what grows here
    if data.get("plants"): head["plants"] = {"base": put(enc(Z["plants/lit_base"], m)), "top": [p.pop("top") for p in data["plants"]], **({"glow": put(np.stack([enc(Z["plants/lit_" + g].mean(-1), gm[i]) for i, g in enumerate(groups)], -1))} if groups else {})}
    if sown:
        got = [(q, g) for q, g in zip(sown, ground(Z, [(q[1], q[2], q[3]) for q in sown])) if g]; got.sort(key=lambda t: t[0][0]); rows = [min(size - 1, max(0, int((1 - g[2]) * size))) for _, g in got]; cols_ = [min(size - 1, max(0, int(g[1] * size))) for _, g in got]
        # Half of what grows is left out on small machines: shuffle, so that what is left is spread evenly.
        kinds = sorted({q[0] for q, _ in got}); order = []
        for k in kinds: i = [j for j, (q, _) in enumerate(got) if q[0] == k]; np.random.default_rng(5).shuffle(i); order += i
        P3 = np.array([(q[1], g[0], q[2]) for q, g in got], np.float32)[order]; a, b = P3.min(0), P3.max(0); r3 = np.maximum(b - a, 1e-3); soft_ = np.sqrt(np.maximum(base, 0)); import cv2; near = cv2.GaussianBlur(soft_, (0, 0), 1.2) ** 2; rr, cc = np.array(rows)[order], np.array(cols_)[order]
        head["tufts"] = {"n": len(order), "lo": a.round(4).tolist(), "span": r3.round(4).tolist(), "at": put16(np.round((P3 - a) / r3 * 65535).T), "turn": put(np.array([(q[4], min(255, int(q[5] / 2 * 255))) for q, _ in got], np.uint8)[order]), "base": put(enc(near[rr, cc], m)), **({"glow": put(np.stack([enc(g[rr, cc], gm[i]) for i, g in enumerate(G)], -1))} if groups else {})}; data["tufts"] = [{"kind": k, "n": sum(q[0] == k for q, _ in got)} for k in kinds]
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4)
    raw = b"CURO" + struct.pack("<I", len(h)) + h + bytes(buf); keep(OUT / f"{name}.place", gzip.compress(raw, 9))
    kb = lambda f: round((OUT / f).stat().st_size / 1024)
    print(f"{name}: {tris} triangles, {kb(name + '.place')} KB geometry, {kb(name + '-light.webp')} KB light" + "".join(f", {kb(f'{name}-glow{i // 3}.webp')} KB glow" for i in range(0, len(groups), 3)) + "".join(f", {kb(f'{name}-{k}.webp')} KB {k}" for k in aims))


if __name__ == "__main__":
    import solid
    for n in sys.argv[1:]: pack(n); solid.add(n)          # and the map that keeps the camera out of things
