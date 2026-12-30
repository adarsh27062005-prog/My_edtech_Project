"""ears.py : ears that look like ears, for everybody.

people.py gives a head two smooth lenses for ears. This takes them off and puts on ears with a rim, a hollow and a lobe, which lean the way
the painter drew them and stand off a little at the back. Their skin comes from the ear on the person's own sheet, which still lies flat on
the side of the painted head. That flat one is cleared away afterwards, with its shadow, so nobody is left with two.

    python ears.py [names]                 after cast.py or detective.py, before lids.py (does nothing to somebody who has them already)
    python ears.py --map out.jpg [names]   the painted heads flat from the side, with the new outline (green) and what gets cleared (red)
"""
import io, json, os, struct, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, "..", "..", "public", "game", "3d", "people")
# Read off the map, in half heights of the lens people.py put there, from its middle, right = towards the back, down = down:
# top of the ear, tip of the lobe, half its width, then whatever else has to go: outlines of marks the painter put under the ear.
V = [(-.72, .74), (-.30, .72), (.05, .55), (.32, .52), (.36, 1.02), (.16, 1.5), (-.08, 1.52)]
EARS = {
    "apprentice": ((.16, -1.12), (-.30, .88), .60, [[(-.86, .80), (-.30, .72), (-.2, 1.26), (-.44, 1.26), (-.8, 1.02)]]),
    "assistant": ((.10, -1.12), (-.22, .72), .56, []),
    "babu": ((.26, -1.04), (-.26, .92), .62, [V]),
    "boy": ((.36, -1.10), (-.24, .84), .62, [[(-.76, .66), (-.2, .66), (.1, .9), (-.05, 1.42), (-.36, 1.46), (-.76, 1.1)]]),
    "brain": ((.12, -1.12), (-.26, .84), .56, [[(-.66, .5), (-.4, .5), (-.4, .86), (-.66, .86)]]),
    "bua": ((.20, -1.08), (-.28, .72), .56, []),
    "bunty": ((.10, -1.16), (-.34, .90), .60, [[(-.88, .7), (-.4, .7), (-.4, 1.25), (-.62, 1.25), (-.88, .98)]]),
    "chachi": ((.10, -1.18), (-.20, .92), .56, []),
    "clergy-wife": ((.10, -.98), (-.14, .84), .51, [[(0, .5), (.7, .4), (.8, .9), (.5, 1.2), (.05, 1.3)]]),
    "clergyman": ((.14, -1.10), (-.30, .78), .55, [[(-.80, .44), (-.30, .5), (.0, .4), (.62, .30), (.72, .9), (.42, 1.36), (.02, 1.42), (-.16, 1.42), (-.8, .72)]]),
    "detective": ((.10, -1.08), (-.36, .96), .58, [[(-.8, .9), (-.3, 1.0), (.2, .9), (.3, 1.35), (-.2, 1.5), (-.8, 1.3)]]),
    "guard": ((.24, -1.0), (-.22, .92), .58, [[(-.66, .6), (-.3, .6), (.1, .5), (.7, .5), (.66, 1.0), (.5, 1.42), (-.1, 1.42), (-.66, 1.1)], [(0, -1.5), (.72, -1.5), (.72, -.8), (.1, -.9)]]),
    "halwai": ((.16, -1.12), (-.24, .86), .60, [[(-.72, .66), (-.32, .66), (-.32, 1.1), (-.72, 1.1)], [(.05, .6), (.6, .6), (.6, 1.3), (.05, 1.3)]]),
    "jaffers": ((.14, -1.02), (-.26, .90), .58, [[(-.62, .55), (-.2, .6), (.1, .6), (.2, 1.4), (-.14, 1.5), (-.3, 1.1), (-.62, .95)]]),
    "landlord": ((.18, -1.40), (-.36, 1.16), .78, [[(-.86, 1.0), (-.2, 1.0), (.4, .8), (.42, 1.4), (.2, 1.85), (-.5, 1.8), (-.9, 1.3)]]),
    "mrs-hall": ((.46, -.96), (-.38, .76), .46, []),
    "nani": ((.04, -1.10), (-.36, .82), .56, [[(-1.0, .7), (-.4, .74), (-.3, 1.2), (-.6, 1.24), (-1.0, 1.0)], [(-.1, .4), (.5, .4), (.5, 1.0), (.1, 1.2), (-.1, 1.1)]]),
    "pinky": ((.38, -1.12), (-.28, .86), .62, [[(-.62, .7), (-.2, .7), (.1, .74), (.02, 1.36), (-.3, 1.36), (-.62, 1.1)]]),
    "reporter": ((.16, -1.0), (-.24, .90), .56, [V]),
    "shopkeeper": ((.14, -1.07), (-.22, .88), .56, [[(-.72, .5), (.1, .5), (.6, .74), (.44, 1.4), (-.3, 1.46), (-.72, 1.1)]]),
    "villager": ((.10, -1.06), (-.16, 1.02), .58, [[(-.5, .6), (0, .8), (.66, .1), (.9, -.2), (.96, 0), (.4, .8), (.14, 1.62), (-.06, 1.62), (-.4, 1.1)]]),
    "villager-f": ((.16, -1.12), (-.20, .80), .54, [[(-.7, .66), (-.3, .66), (-.3, 1.0), (-.7, 1.0)]]),
    "wren": ((.12, -1.06), (-.16, .70), .56, []),
}
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
KIND = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; WIDE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


# ---------------------------------------------------------------- the file

def read(path):
    b = open(path, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]; raw = [data[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in j["bufferViews"]]
    return j, raw


def array(j, raw, i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t = np.dtype(KIND[a["componentType"]]); k = WIDE[a["type"]]; step = v.get("byteStride", t.itemsize * k); b = np.frombuffer(raw[a["bufferView"]], np.uint8); at = np.arange(a["count"])[:, None] * step + np.arange(t.itemsize * k)
    return b[at + a.get("byteOffset", 0)].copy().view(t).reshape(a["count"], k)


def put(j, raw, i, arr):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; a["count"] = len(arr); b = np.ascontiguousarray(arr)
    if "byteStride" in v and v["byteStride"] > b.itemsize * b.shape[1]: b = np.concatenate([b, np.zeros((len(b), v["byteStride"] // b.itemsize - b.shape[1]), b.dtype)], 1)
    raw[a["bufferView"]] = b.tobytes()
    if "min" in a: a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()


def write(path, j, raw):
    at = 0; out = []
    for v, b in zip(j["bufferViews"], raw): v["byteOffset"] = at; v["byteLength"] = len(b); b = bytes(b) + b"\0" * (-len(b) % 4); out.append(b); at += len(b)
    j["buffers"][0]["byteLength"] = at; js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + at) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", at, 0x004E4942) + b"".join(out))
    subprocess.run(["node", os.path.join(HERE, "mesh.mjs"), "people", os.path.basename(path)[:-4]], check=True)   # the simpler bodies for farther away


# ---------------------------------------------------------------- where things are

def pieces(I, n):
    """Which corners hang together."""
    root = np.arange(n)
    while True:
        m = root[I].min(1); new = root.copy(); np.minimum.at(new, I.ravel(), np.repeat(m, 3)); new = new[new]
        if (new == root).all(): return root
        root = new


def paint(P2, value, tris, W, H, depth=None):
    """Fill triangles with values that change evenly between their corners; the nearest one wins."""
    out = np.full((H, W, value.shape[1]), np.nan); Z = np.full((H, W), -np.inf)
    for t in tris:
        a, b, c = P2[t]; x0, x1 = max(0, int(min(a[0], b[0], c[0]))), min(W - 1, int(np.ceil(max(a[0], b[0], c[0])))); y0, y1 = max(0, int(min(a[1], b[1], c[1]))), min(H - 1, int(np.ceil(max(a[1], b[1], c[1])))); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if x1 < x0 or y1 < y0 or abs(d) < 1e-9: continue
        yy, xx = np.mgrid[y0:y1 + 1, x0:x1 + 1]; v = ((xx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (yy - a[1])) / d; w = ((b[0] - a[0]) * (yy - a[1]) - (xx - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w; e = -.02
        z = u * depth[t[0]] + v * depth[t[1]] + w * depth[t[2]] if depth is not None else np.zeros_like(u); ok = (u >= e) & (v >= e) & (w >= e) & (z > Z[y0:y1 + 1, x0:x1 + 1])
        Z[y0:y1 + 1, x0:x1 + 1][ok] = z[ok]; out[y0:y1 + 1, x0:x1 + 1][ok] = (u[..., None] * value[t[0]] + v[..., None] * value[t[1]] + w[..., None] * value[t[2]])[ok]
    return out


class Head:
    SIZE, REACH = 640, 3.2          # the flat side picture: this many points for this many units to either side

    def __init__(s, name):
        s.name = name; s.path = os.path.join(GAME, name + ".glb"); s.j, s.raw = read(s.path); p = s.j["meshes"][0]["primitives"][0]; s.at = p["attributes"]; s.ind = p["indices"]; g = lambda k: array(s.j, s.raw, s.at[k])
        s.P, s.N, s.uv, s.J, s.W = g("POSITION").astype(float), g("NORMAL"), g("TEXCOORD_0"), g("JOINTS_0"), g("WEIGHTS_0"); s.I = array(s.j, s.raw, s.ind).reshape(-1, 3).astype(int); names = [s.j["nodes"][q]["name"] for q in s.j["skins"][0]["joints"]]
        h = names.index("head"); on = ((s.J == h) * s.W.astype(int)).sum(1) > 250; root = pieces(s.I, len(s.P)); s.root = root; found = []
        for k in np.unique(root):
            m = root == k
            if on[m].mean() > .9: found.append((int(m.sum()), k, s.P[m].min(0), s.P[m].max(0)))
        s.ears = sorted((f for f in found if f[0] == 91 and abs(f[2][0] + f[3][0]) > .06), key=lambda f: -f[2][0]); s.done = len(s.ears) != 2
        if s.done: return
        s.head = max((f for f in found if f[0] != 91), key=lambda f: f[0])[1]; lo, hi = s.ears[0][2:]; s.mid = (lo + hi) / 2; s.unit = (hi[1] - lo[1]) / 2; s.uvf = s.uv.astype(float) / 65535

    def flat(s, P): return np.stack([-(P[..., 2] - s.mid[2]) / s.unit, -(P[..., 1] - s.mid[1]) / s.unit], -1)          # model to units: right = back, down = down
    def px(s, q): return (np.asarray(q) / s.REACH + 1) * s.SIZE / 2

    def side(s, skin):
        """The painted side of the head, flat, and how far out it lies."""
        t = s.I[(s.root[s.I] == s.head).all(1)]; f = paint(s.px(s.flat(s.P)), np.concatenate([s.uvf, s.P[:, :1]], 1), t, s.SIZE, s.SIZE, s.P[:, 0]); miss = np.isnan(f[..., 0]); f = np.nan_to_num(f); H, W = skin.shape[:2]
        im = cv2.remap(skin, (f[..., 0] * W - .5).astype(np.float32), (f[..., 1] * H - .5).astype(np.float32), cv2.INTER_LINEAR); im[miss] = 0; return im, np.where(miss, np.nan, f[..., 2])


# ---------------------------------------------------------------- the shape

T = np.array([0, .045, .13, .25, .38, .51, .63, .75, .86, .945, 1.])
BACK = np.array([.10, .56, .90, 1.05, 1.03, .92, .76, .60, .47, .32, .07]); FRONT = np.array([.10, .50, .78, .86, .82, .76, .68, .58, .47, .32, .07])
OUTER = np.array([-1, -.90, -.72, -.42, -.08, .28, .58, .80, .93, 1.]); INNER = np.array([.78, .30, -.30, -.78, -1.])


def outline(n, t=T):
    """The middle line of the ear and its two edges, in units on the flat side of the head."""
    a, b, w, _ = EARS[n]; a, b = np.array(a), np.array(b); d = b - a; d = d / np.hypot(*d); e = np.array([-d[1], d[0]]); e = e if e[0] > 0 else -e; mid = a + (b - a) * t[:, None] + e * (.07 * np.sin(np.pi * t))[:, None]
    return mid, e, np.interp(t, T, BACK) * w, np.interp(t, T, FRONT) * w


def model(h, X):
    """One ear on the +x side: corners (rings x around), its place in the atlas from 0 to 1, and which corners face out."""
    mid, e, back, front = outline(h.name); u = np.concatenate([OUTER, INNER]); out = np.concatenate([np.ones(len(OUTER)), np.zeros(len(INNER))]); w = EARS[h.name][2]; R, S = len(T), len(u)
    Q = mid[:, None] + e * (u[None, :, None] * np.where(u[None] > 0, back[:, None], front[:, None])[..., None]); root = mid + e * (-front * .8)[:, None]; c = np.clip(h.px(root).round().astype(int), 0, h.SIZE - 1); x0 = X[c[:, 1], c[:, 0]]; good = ~np.isnan(x0); x0 = np.interp(np.arange(R), np.nonzero(good)[0], x0[good]); x0 = np.convolve(np.pad(x0, 2, "edge"), [.1, .2, .4, .2, .1], "valid")
    q = u[None] * np.where(u[None] > 0, back[:, None], front[:, None]); off = (q + front[:, None] * .8) * np.tan(np.radians(23)) * (1 - .75 * smooth(.7, 1, T))[:, None]          # it swings out from its front edge; the lobe stays close
    # where the front is hollow the back bulges
    rim = .085 * np.minimum(1, back / (w * .5))[:, None]; bowl = np.clip(1 - ((u[None] + .10) / .74) ** 2, 0, 1) * (smooth(.10, .30, T) * (1 - smooth(.62, .80, T)))[:, None]; lift = np.sqrt(np.clip(1 - np.abs(u[None]) ** 3, 0, 1))
    deep = .20 * w / .56 * bowl; z = np.where(out[None] > 0, rim * (1.25 * lift) - deep, -rim * lift * .8 - np.where(deep > .01, deep + .04, 0)); P = np.zeros((R, S, 3)); P[..., 2] = h.mid[2] - Q[..., 0] * h.unit; P[..., 1] = h.mid[1] - Q[..., 1] * h.unit; P[..., 0] = x0[:, None] + (off + z + .01) * h.unit
    # the hollow ends just above the head, or the head would show in it
    c = np.clip(h.px(Q).round().astype(int), 0, h.SIZE - 1); under = X[c[..., 1], c[..., 0]]; under = np.where(np.isnan(under), -np.inf, under) + .09 * h.unit; P[..., 0] = np.where((out[None] > 0) & (np.abs(u[None]) < .85) & (T[:, None] > .02) & (T[:, None] < .98), np.maximum(P[..., 0], under), P[..., 0])
    k = np.concatenate([np.interp(OUTER, [-1, 1], [.12, .88]), .88 + .24 * np.arange(1, len(INNER) + 1) / len(INNER)]); uv = np.stack([np.broadcast_to(k[None], (R, S)), np.broadcast_to(T[:, None], (R, S))], -1); return P, uv, Q


def normals(P, tri):
    g = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, tri[:, k], g)
    key = np.round(P / 1e-5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); S = np.zeros((inv.max() + 1, 3)); np.add.at(S, inv.ravel(), N); N = S[inv.ravel()]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


# ---------------------------------------------------------------- the paint

def close(img, hole, use=None):
    """Fill a hole from its edge inwards, smoothly: shrink what is known until the hole is gone, then grow back into it. use: what may lend its colour."""
    a = img.astype(np.float32); k = (~hole if use is None else ~hole & use).astype(np.float32); A, K = [a * k[..., None]], [k]
    while min(A[-1].shape[:2]) > 2: A.append(cv2.pyrDown(A[-1])); K.append(cv2.pyrDown(K[-1]))
    fill = A[-1] / np.maximum(K[-1], 1e-4)[..., None]
    for a_, k_ in zip(A[-2::-1], K[-2::-1]): up = cv2.resize(fill, (a_.shape[1], a_.shape[0]), interpolation=cv2.INTER_LINEAR); c = np.clip(k_, 0, 1)[..., None]; fill = np.where(k_[..., None] > 1e-3, a_ / np.maximum(k_, 1e-3)[..., None], up) * c + up * (1 - c)
    if use is not None: fill = cv2.GaussianBlur(fill, (0, 0), 2)
    return np.where(hole[..., None], fill, img)


def cleared(h):
    """What has to go from the flat side picture: the painted ear and the marks round it (1), and a rim round the ear unless hair begins there (2)."""
    m = np.zeros((h.SIZE, h.SIZE), np.uint8); mid, e, back, front = outline(h.name, np.linspace(0, 1, 40)); ring = np.concatenate([mid + e * back[:, None], (mid - e * front[:, None])[::-1]]); cv2.fillPoly(m, [h.px(ring).round().astype(np.int32)], 1); r = int(.10 * h.SIZE / h.REACH / 2) * 2 + 1; m = np.maximum(m, cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))) * 2 * (1 - m))
    for poly in EARS[h.name][3]: cv2.fillPoly(m, [h.px(poly).round().astype(np.int32)], 1)
    return m


def calm(h, im, where, know):
    """Under the jaw and on the neck a small scrap of painted skin is repeated like wallpaper, dots and all. Keep its colour, lose its pattern."""
    n = im.shape[0]; M = cv2.resize(np.asarray(Image.open(os.path.join(GAME, h.name + "-m.webp")).convert("RGB")).astype(np.float32) / 255, (n, n), interpolation=cv2.INTER_LINEAR)[..., 0]; names = [h.j["nodes"][q]["name"] for q in h.j["skins"][0]["joints"]]; mouth = h.j["scenes"][0]["extras"]["mouth"]; f = np.nan_to_num(where)
    y = where[int(mouth[1] * n), int(mouth[0] * n), 1]; eye = where[int(h.j["scenes"][0]["extras"]["eyes"][0][1] * n), int(h.j["scenes"][0]["extras"]["eyes"][0][0] * n), 1]; face = eye - y; mid = f[know][:, 2].mean(); turn = np.degrees(np.arctan2(np.abs(f[..., 0]), f[..., 2] - mid))           # 0 = the front of the face
    low = np.maximum(smooth(.62, .86, (y - f[..., 1]) / face), smooth(1.2, 1.5, (h.mid[1] - f[..., 1]) / h.unit) * smooth(48, 72, turn)); area = np.where(know, low, 0) * smooth(.35, .7, M)
    for k in np.unique(h.root):                                 # the neck itself: skin, round, between chest and head
        c = h.root == k; lo, hi = h.P[c].min(0), h.P[c].max(0)
        if k == h.head or c.sum() < 40 or abs(lo[0] + hi[0]) > .02 or hi[0] - lo[0] > .30 or not h.mid[1] - 5 * h.unit < (lo[1] + hi[1]) / 2 < h.mid[1] - h.unit: continue
        a, b = h.uvf[c].min(0) * n, h.uvf[c].max(0) * n; box = np.s_[int(a[1]):int(np.ceil(b[1])), int(a[0]):int(np.ceil(b[0]))]
        if M[box].mean() > .45: area[box] = np.maximum(area[box], smooth(.35, .7, M[box]))
    ok = (area > .02).astype(np.float32); B = lambda q, r: cv2.GaussianBlur(q, (0, 0), r); w = B(ok, 11); mean = B(im * ok[..., None], 11) / np.maximum(w, 1e-3)[..., None]; d = im - mean; strong = np.abs(d).max(-1); keep = .30 * (1 - smooth(14, 34, strong)); im[:] = im + (mean + d * keep[..., None] - im) * area[..., None]


def give(name):
    h = Head(name)
    if h.done: print(name, "has them already"); return
    big = np.asarray(Image.open(os.path.join(GAME, name + "-x.webp")).convert("RGB")); flat, X = h.side(big); P, uv, Q = model(h, X); R, S = P.shape[:2]; r, c = np.meshgrid(np.arange(R - 1), np.arange(S - 1), indexing="ij"); a = r * S + c; tri = np.concatenate([np.stack([a, a + S, a + 1], -1).reshape(-1, 3), np.stack([a + 1, a + S, a + S + 1], -1).reshape(-1, 3)])
    F = P.reshape(-1, 3); area = np.linalg.norm(np.cross(F[tri[:, 1]] - F[tri[:, 0]], F[tri[:, 2]] - F[tri[:, 0]]), axis=1); tri = tri[area > 1e-10]; N = normals(F, tri)
    if (N * (F - F.mean(0)))[:, 0].sum() < 0: tri = tri[:, ::-1]; N = -N
    old = h.root == h.ears[0][1]; u0, u1 = h.uvf[old].min(0), h.uvf[old].max(0); mine = np.stack([u0[0] + (uv[..., 0] - .12) / 1.0 * (u1[0] - u0[0]), u0[1] + uv[..., 1] * (u1[1] - u0[1])], -1).reshape(-1, 2)
    # --- the skin of the ear, from the ear on the sheet
    n = big.shape[0]; new = big.astype(np.float32).copy(); x0, y0, x1, y1 = int(u0[0] * n), int(u0[1] * n), int(np.ceil(u1[0] * n)), int(np.ceil(u1[1] * n)); yy, xx = np.mgrid[y0 - 3:y1 + 3, x0 - 3:x1 + 3]; gx = np.clip((xx + .5 - u0[0] * n) / ((u1[0] - u0[0]) * n), 0, 1); gy = np.clip((yy + .5 - u0[1] * n) / ((u1[1] - u0[1]) * n), 0, 1)
    ku = uv[0, :, 0] - .12; col = np.interp(gx, ku, np.arange(S)); row = np.interp(gy, T, np.arange(R)); at = lambda A: np.stack([cv2.remap(A[..., k].astype(np.float32), col.astype(np.float32), row.astype(np.float32), cv2.INTER_LINEAR) for k in range(A.shape[-1])], -1); q = at(Q); mid = outline(name)[0]; m = np.stack([np.interp(gy, T, mid[:, k]) for k in (0, 1)], -1); q = m + (q - m) * .90; q[..., 1] = q[..., 1] * .985
    p = h.px(q).astype(np.float32); ear = cv2.remap(flat, p[..., 0], p[..., 1], cv2.INTER_CUBIC).astype(np.float32); face = gx < .76; edge = np.abs(gx - .38) > .30; L = ear.mean(-1); rim = ear[face & edge & (gy > .1) & (gy < .75)]; plain = np.median(rim[rim.mean(-1) > np.percentile(rim.mean(-1), 40)], 0); inner = (smooth(.735, .80, gx) + 0.) * (1 - smooth(.985, 1.0, gx) * .5)
    inner = inner[..., None]; new[y0 - 3:y1 + 3, x0 - 3:x1 + 3] = ear * (1 - inner) + plain * .93 * inner
    # --- and the flat one goes
    t = h.I[(h.root[h.I] == h.head).all(1)]; W2 = n; where = paint(h.uvf * n - .5, h.P, t, n, n); know = ~np.isnan(where[..., 0]); f = h.px(h.flat(np.nan_to_num(where))); hole = cv2.remap(cleared(h), f[..., 0].astype(np.float32), f[..., 1].astype(np.float32), cv2.INTER_NEAREST); Mt = cv2.resize(np.asarray(Image.open(os.path.join(GAME, name + "-m.webp")).convert("RGB")).astype(np.float32) / 255, (n, n), interpolation=cv2.INTER_LINEAR); skin = (Mt[..., 0] > .72) & (Mt[..., 2] < .15); hole = ((hole == 1) | ((hole == 2) & (Mt[..., 2] < .5))) & know & (np.abs(np.nan_to_num(where[..., 0])) > h.unit * .8)
    ys, xs = np.nonzero(hole); g = 60; box = np.s_[max(0, ys.min() - g):ys.max() + g, max(0, xs.min() - g):xs.max() + g]; other = ~know[box]; done = close(new[box], hole[box] | other, cv2.erode(skin[box].astype(np.uint8), np.ones((5, 5), np.uint8)) > 0); new[box] = np.where(hole[box][..., None], done, new[box])
    calm(h, new, where, know)
    small = np.asarray(Image.open(io.BytesIO(h.raw[h.j["images"][0]["bufferView"]])).convert("RGB")).astype(np.float32); k = small.shape[0]; touched = np.zeros((n, n), np.float32); touched[hole] = 1; touched[y0 - 3:y1 + 3, x0 - 3:x1 + 3] = 1; touched[np.abs(new - big).max(-1) > .5] = 1; mix = np.clip(cv2.resize(touched, (k, k), interpolation=cv2.INTER_AREA) * 1.5, 0, 1)[..., None]; small = small * (1 - mix) + cv2.resize(new, (k, k), interpolation=cv2.INTER_AREA) * mix
    mpath = os.path.join(GAME, name + "-m.webp"); M = np.asarray(Image.open(mpath).convert("RGB")).astype(np.float32); k2 = M.shape[0]; hm = cv2.resize(hole.astype(np.float32), (k2, k2), interpolation=cv2.INTER_AREA) > .3; km = cv2.resize(know.astype(np.float32), (k2, k2), interpolation=cv2.INTER_AREA) > .5; ys, xs = np.nonzero(hm); b2 = np.s_[max(0, ys.min() - 20):ys.max() + 20, max(0, xs.min() - 20):xs.max() + 20]; M[b2] = np.where(hm[b2][..., None], np.array([255., 255 * .5, 0]), M[b2]); M = np.round(M / 255 * 20) / 20 * 255
    # --- press the head in a little under each hollow, so that it can't show there
    q = h.flat(h.P); mid, e, back, front = outline(name, np.linspace(0, 1, 40)); g = np.hypot(q[:, None, 0] - mid[None, :, 0], q[:, None, 1] - mid[None, :, 1]); near = g.argmin(1); r_ = g.min(1) / np.minimum(back, front)[near].clip(.05); dent = (h.root == h.head) & (near > 4) & (near < 32); h.P[:, 0] -= np.sign(h.P[:, 0]) * dent * .12 * h.unit * (1 - smooth(.55, 1.0, r_))
    # --- take the lenses out, put the ears in
    keep = (h.root != h.ears[0][1]) & (h.root != h.ears[1][1]); no = np.cumsum(keep) - 1; I = no[h.I[keep[h.I].all(1)]]; base = int(keep.sum()); head = np.zeros((len(F), 4), h.J.dtype); names = [h.j["nodes"][q]["name"] for q in h.j["skins"][0]["joints"]]; head[:, 0] = names.index("head"); full = np.zeros((len(F), 4), h.W.dtype); full[:, 0] = 255; flip = np.array([-1, 1, 1]); n8 = lambda v: np.round(v * 127).astype(np.int8); u16 = np.round(np.clip(mine, 0, 1) * 65535).astype(np.uint16)
    add = lambda own, one, two: np.concatenate([own[keep], one, two]).astype(own.dtype); put(h.j, h.raw, h.at["POSITION"], add(h.P.astype(np.float32), F, F * flip)); put(h.j, h.raw, h.at["NORMAL"], add(h.N, n8(N), n8(N * flip))); put(h.j, h.raw, h.at["TEXCOORD_0"], add(h.uv, u16, u16)); put(h.j, h.raw, h.at["JOINTS_0"], add(h.J, head, head)); put(h.j, h.raw, h.at["WEIGHTS_0"], add(h.W, full, full))
    I = np.concatenate([I, tri + base, tri[:, ::-1] + base + len(F)]); kind = KIND[h.j["accessors"][h.ind]["componentType"]]; put(h.j, h.raw, h.ind, I.reshape(-1, 1).astype(kind))
    bio = io.BytesIO(); Image.fromarray(np.clip(small, 0, 255).round().astype(np.uint8)).save(bio, "WEBP", quality=86, method=6); h.raw[h.j["images"][0]["bufferView"]] = bio.getvalue(); write(h.path, h.j, h.raw)
    Image.fromarray(np.clip(new, 0, 255).round().astype(np.uint8)).save(os.path.join(GAME, name + "-x.webp"), quality=84, method=6); Image.fromarray(np.clip(M, 0, 255).round().astype(np.uint8)).save(mpath, lossless=True, method=6, quality=100); print(name, "corners", len(h.P), "->", base + 2 * len(F), "file", round(os.path.getsize(h.path) / 1024), "KB, large picture", round(os.path.getsize(os.path.join(GAME, name + "-x.webp")) / 1024), "KB")


def look(out, names):
    ims = []
    for n in names:
        h = Head(n)
        if h.done: continue
        flat, X = h.side(np.asarray(Image.open(os.path.join(GAME, n + "-x.webp")).convert("RGB"))); pic = Image.fromarray(flat); d = ImageDraw.Draw(pic); mid, e, b, f = outline(n, np.linspace(0, 1, 40)); ring = np.concatenate([mid + e * b[:, None], (mid - e * f[:, None])[::-1]]); red = cv2.findContours(cleared(h), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]
        for c in red: d.line([tuple(q[0]) for q in c] + [tuple(c[0][0])], fill=(255, 40, 40))
        p = h.px(ring); d.line([tuple(q) for q in p] + [tuple(p[0])], fill=(0, 255, 0), width=2); pic = pic.crop((130, 110, 510, 530)); ImageDraw.Draw(pic).text((6, 404), n, fill=(255, 255, 0)); ims.append(pic)
    C = 6; R = (len(ims) + C - 1) // C; S = Image.new("RGB", (380 * C, 420 * R)); [S.paste(i, (380 * (k % C), 420 * (k // C))) for k, i in enumerate(ims)]; S.save(out, quality=90)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["--map"]: look(a[1], a[2:] or list(EARS))
    else: [give(n) for n in (a or list(EARS))]
