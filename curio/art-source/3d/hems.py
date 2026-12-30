"""hems.py : a dark scarf keeps its colour from behind, and nobody looks through the slit of a coat.

A scarf end is painted from the front only. The painter's black outline lies along its edge, and its back faces the chest, where half the light
arrives. Seen from behind, where the camera stands all the time, a dark red one turns into a black strip. This clears the outline off the edge
and lightens the back of the cloth. Bright scarves don't need it.

The two sides of the slit in the detective's coat hang on different bones, so it opens with every step, and the snow behind shone through. A
tailor leaves a strip of cloth under it; so does this.

    python hems.py [names]                 after ears.py, before lids.py (does nothing to somebody who has it already)
"""
import io, os, sys
import cv2, numpy as np
from scipy import ndimage as ndi
from PIL import Image
from ears import GAME, KIND, array, paint, pieces, put, read, smooth, write

WHO = {"detective": "scarf", "boy": "scarf"}          # the bones of the hanging end: scarf1, scarf2 ...
LIFT = 2.3                                              # how much more light the back gets
RIM = 3                                                 # points of spare colour round every patch (sculpt.py)
FRINGE = .13                                            # the lower part of the end where dark lines are threads


def hem(name):
    path = os.path.join(GAME, name + ".glb"); j, raw = read(path); x = j["scenes"][0]["extras"]
    if x.get("hems"): print(name, "has it already"); return
    p = j["meshes"][0]["primitives"][0]; g = lambda k: array(j, raw, p["attributes"][k]); P, N, uv, J, W = g("POSITION").astype(float), g("NORMAL")[:, :3] / 127., g("TEXCOORD_0") / 65535., g("JOINTS_0"), g("WEIGHTS_0").astype(int); I = array(j, raw, p["indices"]).reshape(-1, 3).astype(int)
    bones = [i for i, q in enumerate(j["skins"][0]["joints"]) if j["nodes"][q]["name"].rstrip("0123456789") == WHO[name] and j["nodes"][q]["name"] != WHO[name]]; root = pieces(I, len(P)); mine = (np.isin(J, bones) * W).sum(1) > 200; end = np.isin(root, np.unique(root[mine])); tri = I[end[I].all(1)]
    big = np.asarray(Image.open(os.path.join(GAME, name + "-x.webp")).convert("RGB")).astype(np.float32); n = big.shape[0]; v = paint(uv * n - .5, np.stack([N[:, 2], P[:, 1]], 1), tri, n, n); on = ~np.isnan(v[..., 0]); ys, xs = np.nonzero(on); b = np.s_[max(0, ys.min() - 9):ys.max() + 10, max(0, xs.min() - 9):xs.max() + 10]
    c, on, nz, y = big[b].copy(), on[b], np.nan_to_num(v[b][..., 0]), v[b][..., 1]; lo, hi = np.nanmin(y), np.nanmax(y); y = np.nan_to_num((y - lo) / (hi - lo)); own = np.median(c[on & (nz > .6) & (y > .3) & (y < .9)], 0)
    # --- the outline, and what came along of the coat behind it
    odd = on & (y > FRINGE) & ((c.mean(-1) < own.mean() * .66) | (np.abs(c / (c.sum(-1, keepdims=True) + 1) - own / (own.sum() + 1)).sum(-1) > .16)); odd = cv2.morphologyEx(odd.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 3), np.uint8)); odd = cv2.dilate(odd, np.ones((5, 7), np.uint8)) & on & (y > FRINGE); clean = cv2.inpaint(c.round().astype(np.uint8), (odd | ~on).astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32); rng = np.random.default_rng(3); knit = c - cv2.GaussianBlur(c, (0, 0), 2.5); knit = np.roll(knit, int(n * .012), 1) * (cv2.GaussianBlur(np.roll(odd, int(n * .012), 1).astype(np.float32), (0, 0), 1)[..., None] < .05); c = np.where(odd[..., None], clean + knit * .7, c)
    # --- the back
    k = (1 + (LIFT - 1) * (1 - smooth(-.55, .05, nz)))[..., None]; c = np.where(on[..., None], 255 * np.clip((np.clip(c, 0, 255) / 255) ** 2.2 * k, 0, 1) ** (1 / 2.2), c);
    far, (iy, ix) = ndi.distance_transform_edt(~on, return_indices=True); rim = (far > 0) & (far <= RIM * n / 1024); c = np.where(rim[..., None], c[iy, ix], c); on = on | rim; new = big.copy(); new[b] = c          # the spare rim round the patch
    pic = j["images"][0]["bufferView"]; small = np.asarray(Image.open(io.BytesIO(raw[pic])).convert("RGB")).astype(np.float32); m = small.shape[0]; touched = np.zeros((n, n), np.float32); touched[b][on] = 1; mix = np.clip(cv2.resize(touched, (m, m), interpolation=cv2.INTER_AREA) * 1.5, 0, 1)[..., None]; small = small * (1 - mix) + cv2.resize(new, (m, m), interpolation=cv2.INTER_AREA) * mix
    bio = io.BytesIO(); Image.fromarray(np.clip(small, 0, 255).round().astype(np.uint8)).save(bio, "WEBP", quality=90, method=6); raw[pic] = bio.getvalue(); x["hems"] = 1; Image.fromarray(np.clip(new, 0, 255).round().astype(np.uint8)).save(os.path.join(GAME, name + "-x.webp"), quality=88, method=6); write(path, j, raw)
    print(name, "bones", len(bones), "points of cloth", int(on.sum()), "cleared", int(odd.sum()), "own colour", own.round(), "file", round(os.path.getsize(path) / 1024), "KB, large picture", round(os.path.getsize(os.path.join(GAME, name + "-x.webp")) / 1024), "KB")


def vent(name, wide=(.02, .045), deep=(.007, .012)):
    """A strip under the slit: sewn to one side, reaching this far under the other one."""
    path = os.path.join(GAME, name + ".glb"); j, raw = read(path); x = j["scenes"][0]["extras"]
    if x.get("vent"): print(name, "has the strip already"); return
    p = j["meshes"][0]["primitives"][0]; at = p["attributes"]; A = {k: array(j, raw, i) for k, i in at.items()}; I = array(j, raw, p["indices"]).reshape(-1, 3).astype(int); P = A["POSITION"].astype(float); W = np.zeros((len(P), len(j["skins"][0]["joints"]))); np.add.at(W, (np.repeat(np.arange(len(P)), 4), A["JOINTS_0"].ravel().astype(int)), A["WEIGHTS_0"].ravel() / 255.)
    side = np.zeros(len(P)); np.add.at(side, I.ravel(), np.repeat(P[I].mean(1)[:, 0], 3)); key = np.unique(np.round(P * 1e4).astype(int), axis=0, return_inverse=True)[1].ravel(); order = np.argsort(key, kind="stable"); rows = []
    for g in np.split(order, np.nonzero(np.diff(key[order]))[0] + 1):
        if len(g) == 2 and abs(P[g[0], 0]) < .004 and P[g[0], 2] < -.1 and P[g[0], 1] < 1.0 and side[g[0]] * side[g[1]] < 0: a, b = sorted(g, key=lambda q: side[q]); rows.append((P[a, 1], a, b, np.abs(W[a] - W[b]).sum()))
    rows.sort(reverse=True); first = max(0, next(i for i, r in enumerate(rows) if r[3] > .08) - 1); rows = rows[first:]; new = {k: [] for k in A}; base = len(P); tri = []
    for i, (y, a, b, _) in enumerate(rows):
        line = [P[b]]; c = b                                       # along the other side, row by row, away from the slit
        for _ in range(3): near = np.unique(I[(I == c).any(1)]); near = near[(np.abs(P[near, 1] - P[c, 1]) < .012) & (P[near, 0] > P[c, 0] + .004)]; c = near[np.argmin(P[near, 0])]; line.append(P[c])
        line = np.array(line); far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]); n = A["NORMAL"][a][:3].astype(float); n /= np.linalg.norm(n); up = .006 * (i == len(rows) - 1)
        inner = I[(I == a).any(1)]; inner = np.unique(inner); inner = inner[(np.abs(P[inner, 1] - y) < .012) & (P[inner, 0] < -.004)]; q = inner[np.argmax(P[inner, 0])]          # the painted dark of the slit lies on this side
        for k, (w, d) in enumerate(zip((0, *wide), (0, *deep))):
            pos = np.array([np.interp(w, far, line[:, m]) for m in range(3)]) - n * d + [0, up, 0]; t = min(1, .35 * k)
            for name_, v in (("POSITION", pos), ("TEXCOORD_0", A["TEXCOORD_0"][a] * (1 - t) + A["TEXCOORD_0"][q].astype(float) * t)): new[name_].append(v)
            for name_ in A:
                if name_ not in ("POSITION", "TEXCOORD_0"): new[name_].append(A[name_][a])
        if i:
            for k in range(len(wide)): u, v = base + (i - 1) * 3 + k, base + i * 3 + k; tri += [[u, v, u + 1], [u + 1, v, v + 1]]
    tri = np.array(tri); Q = np.concatenate([P, np.array(new["POSITION"])]); face = np.cross(Q[tri[:, 1]] - Q[tri[:, 0]], Q[tri[:, 2]] - Q[tri[:, 0]])
    if face[:, 2].sum() > 0: tri = tri[:, ::-1]
    for k, i in at.items(): put(j, raw, i, np.concatenate([A[k], np.round(np.array(new[k])).astype(A[k].dtype) if A[k].dtype != np.float32 else np.array(new[k], np.float32)]))
    put(j, raw, p["indices"], np.concatenate([I, tri]).reshape(-1, 1).astype(KIND[j["accessors"][p["indices"]]["componentType"]])); x["vent"] = 1; write(path, j, raw); print(name, "strip of", len(rows), "rows from", round(rows[0][0], 2), "to", round(rows[-1][0], 2), "m,", len(tri), "triangles")


if __name__ == "__main__":
    for n in sys.argv[1:] or list(WHO): hem(n)
    if "detective" in (sys.argv[1:] or WHO): vent("detective")
