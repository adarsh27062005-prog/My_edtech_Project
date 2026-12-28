"""
Curio character sculptor: turns a painted turnaround sheet (front, side, back) into a rigged 3D character.

Everything is measured in sheet pixels while modelling: X = right of the front view (the character's left),
Y = up from the soles, Z = forward (the way the character faces). Parts are grids of points (rings x segments),
so every part has clean topology, clean UVs, and skin weights written down rather than guessed.
The painting itself is then projected back on to the parts and baked into one small texture.
"""
from __future__ import annotations
import json, struct
from dataclasses import dataclass, field
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

TAU = np.pi * 2


def smooth(e0, e1, x):
    t = np.clip((np.asarray(x, float) - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def table(rows, y):
    """Piecewise-cubic (monotone) reading of [(y, value), ...]."""
    from scipy.interpolate import PchipInterpolator
    r = sorted(rows)
    ys, vs = [p[0] for p in r], [p[1] for p in r]
    return PchipInterpolator(ys, vs, extrapolate=True)(np.clip(y, ys[0], ys[-1]))


# ------------------------------------------------------------------ the painting

class Sheet:
    def __init__(self, path, front, side, back, foot, top, height, side_split=None, align=None):
        im = Image.open(path).convert("RGBA")
        a = np.asarray(im).astype(np.float32) / 255
        self.rgb, self.a = a[..., :3].copy(), a[..., 3].copy()
        self.h, self.w = self.a.shape
        self.cx = {"front": front, "side": side, "back": back}
        self.foot, self.top = foot, top
        self.mpp = height / (foot - top)
        # Which stretch of the sheet belongs to which view.
        m1, m2 = side_split or ((front + side) / 2, (side + back) / 2)
        self.span = {"front": (0, int(m1)), "side": (int(m1), int(m2)), "back": (int(m2), self.w)}
        self.layers = {}
        # align = {"side": [(row in that view, row in the front view), ...]}: slide a view up or down so eyes meet eyes and hems meet hems
        for view, pairs in (align or {}).items():
            x0, x1 = self.span[view]; q = sorted(pairs, key=lambda p: p[1]); y = np.arange(self.h, dtype=float)
            src = np.interp(y, [0.] + [p[1] for p in q] + [self.h - 1.], [q[0][0] - q[0][1]] + [p[0] for p in q] + [self.h - 1. + q[-1][0] - q[-1][1]]); src = np.clip(src, 0, self.h - 1.001); i = np.floor(src).astype(int); f = (src - i)[:, None]
            self.a[:, x0:x1] = self.a[i, x0:x1] * (1 - f) + self.a[i + 1, x0:x1] * f; self.rgb[:, x0:x1] = self.rgb[i, x0:x1] * (1 - f[..., None]) + self.rgb[i + 1, x0:x1] * f[..., None]

    # model space -> sheet pixels
    def uv(self, view, P):
        X, Y, Z = P[..., 0], P[..., 1], P[..., 2]
        v = self.foot - Y
        if view == "front": return self.cx["front"] + X, v
        if view == "back": return self.cx["back"] - X, v
        return self.cx["side"] - Z, v

    def run(self, view, y, x, lo=None, hi=None):
        """The painted stretch on row y around column x: (left, right) in sheet pixels."""
        row = self.a[int(round(y))] > 0.5
        x = int(round(x))
        if not row[x]:
            on = np.where(row)[0]
            if not len(on): return x, x
            x = on[np.argmin(np.abs(on - x))]
        l = x
        while l > 0 and row[l - 1]: l -= 1
        r = x
        while r < self.w - 1 and row[r + 1]: r += 1
        if lo is not None: l = max(l, lo)
        if hi is not None: r = min(r, hi)
        return l, r

    def mirror(self, x0, y0, x1, y1, feather=3):
        """Paint a patch of the front view from its mirror image (to lift something off that is a part of its own)."""
        cx = self.cx["front"]
        ys, xs = np.mgrid[y0:y1, x0:x1]
        mx = np.clip(np.round(2 * cx - xs).astype(int), 0, self.w - 1)
        src = self.rgb[ys, mx]
        w = np.ones(ys.shape)
        d = np.minimum.reduce([ys - y0 + 1, y1 - ys, xs - x0 + 1, x1 - xs])
        w = np.clip(d / feather, 0, 1)[..., None]
        out = self.rgb.copy()
        out[y0:y1, x0:x1] = self.rgb[y0:y1, x0:x1] * (1 - w) + src * w
        return out


def bilinear(img, u, v):
    h, w = img.shape[:2]
    u = np.clip(u, 0, w - 1.001); v = np.clip(v, 0, h - 1.001)
    x0, y0 = np.floor(u).astype(int), np.floor(v).astype(int)
    fx, fy = (u - x0)[..., None], (v - y0)[..., None]
    return (img[y0, x0] * (1 - fx) + img[y0, x0 + 1] * fx) * (1 - fy) + (img[y0 + 1, x0] * (1 - fx) + img[y0 + 1, x0 + 1] * fx) * fy


# ------------------------------------------------------------------ parts

@dataclass
class Part:
    name: str
    P: np.ndarray                       # (rings, segments[+1 if wrapped], 3), in sheet pixels
    wrap: bool = True                   # closed around: last column repeats the first
    bones: list = field(default_factory=list)   # [(bone name, weights (rings, segs))]
    paint: dict = field(default_factory=dict)
    texel: float = 1.0                  # texture pixels per sheet pixel
    flip: bool = False
    mirror_of: "Part | None" = None     # shares its texture with this part
    smooth_seam: bool = True
    rect: tuple = None
    ink: "np.ndarray | None" = None      # where its paint lies on the back view, for cloth that bends away from it

    def normals(self):
        P = self.P
        du = np.zeros_like(P); dv = np.zeros_like(P)
        if self.wrap:
            Q = P[:, :-1]
            d = np.roll(Q, -1, 1) - np.roll(Q, 1, 1)
            du = np.concatenate([d, d[:, :1]], 1)
        else:
            du[:, 1:-1] = P[:, 2:] - P[:, :-2]; du[:, 0] = P[:, 1] - P[:, 0]; du[:, -1] = P[:, -1] - P[:, -2]
        dv[1:-1] = P[2:] - P[:-2]; dv[0] = P[1] - P[0]; dv[-1] = P[-1] - P[-2]
        # A ring that closes to a point has no direction of its own around: borrow the next ring's.
        for r, near in ((0, 1), (-1, -2)):
            if np.abs(du[r]).max() < 1e-6: du[r] = du[near]
        N = np.cross(dv, du)
        n = np.linalg.norm(N, axis=-1, keepdims=True)
        N = np.where(n > 1e-9, N / np.maximum(n, 1e-9), 0)
        if self.wrap:
            # Closed parts know which way is out: away from the middle of each ring.
            C = P[:, :-1].mean(1, keepdims=True)
            return N if (N * (P - C)).sum() >= 0 else -N
        return -N if self.flip else N


def ring_angles(S):
    """Around from the middle of the back, by the character's left side, to the front and home again."""
    return np.linspace(0, TAU, S + 1)


def superring(S, wl, wr, df, db, n=2.2, even=True):
    assert S % 4 == 0, "segments must be a multiple of four"
    """One closed cross-section: wl/wr = half widths on the +X and -X sides, df/db = depths front and back."""
    t = np.linspace(0, TAU, 721)
    s, c = np.sin(t), np.cos(t)
    x = np.sign(s) * np.abs(s) ** (2 / n); z = -np.sign(c) * np.abs(c) ** (2 / n)
    x = np.where(x >= 0, x * wl, x * wr); z = np.where(z >= 0, z * df, z * db)
    if even:
        L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(z)))])
        # even spacing, but always exactly at back, left, front and right
        q = [0, 180, 360, 540, 720]
        ts = []
        for a, b in zip(q[:-1], q[1:]):
            k = S // 4
            goal = np.linspace(L[a], L[b], k + 1)[:-1]
            ts.append(np.interp(goal, L[a:b + 1], t[a:b + 1]))
        tt = np.concatenate(ts + [[TAU]])
    else:
        tt = np.linspace(0, TAU, S + 1)
    return np.stack([np.interp(tt, t, x), np.interp(tt, t, z)], -1)


def tube(name, stations, S=24, **kw):
    """
    Upright part. stations: dicts with y (height), x, z (centre), w or (wl, wr), d or (df, db), n, and tilt
    (how much height is added per pixel forward: for collars, cap bands).
    """
    rows = []
    for st in stations:
        wl = st.get("wl", st.get("w")); wr = st.get("wr", st.get("w"))
        df = st.get("df", st.get("d")); db = st.get("db", st.get("d"))
        r = superring(S, max(wl, 1e-3), max(wr, 1e-3), max(df, 1e-3), max(db, 1e-3), st.get("n", 2.2))
        x, z = r[:, 0] + st.get("x", 0), r[:, 1] + st.get("z", 0)
        y = np.full(S + 1, float(st["y"])) + st.get("tilt", 0) * r[:, 1]
        rows.append(np.stack([x, y, z], -1))
    return Part(name, np.array(rows), True, **kw)


def limb(name, stations, S=16, **kw):
    """
    A part that follows a bent axis lying roughly in the front plane.
    stations: (x, y, z, half width across, half depth), from the body outwards.
    """
    st = np.array(stations, float)
    C = st[:, :3]
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    rows = []
    for i in range(len(st)):
        t = T[i]
        e2 = np.array([0, 0, 1.0]); e2 = e2 - t * np.dot(e2, t); e2 /= np.linalg.norm(e2)
        e1 = np.cross(e2, t)            # outwards for a limb that hangs down on the +X side
        e1 /= np.linalg.norm(e1)
        if e1[0] < 0: e1 = -e1
        w, d = st[i, 3], st[i, 4]
        r = superring(S, w, w, d, d, 2.15)
        rows.append(C[i] + r[:, :1] * e1 + r[:, 1:] * e2)
    return Part(name, np.array(rows), True, **kw)


def strip(name, P, **kw):
    return Part(name, np.asarray(P, float), False, **kw)


def flipped(part: Part, name, rename):
    """The same part on the other side of the body, sharing its texture."""
    P = part.P.copy(); P[..., 0] *= -1
    return Part(name, P, part.wrap, [(rename(b), w) for b, w in part.bones], part.paint, part.texel, not part.flip, mirror_of=part.mirror_of or part)


def sew(name, *parts):
    """Stack parts that share a segment count into one grid (rings of the first, then the next)."""
    P = np.concatenate([p.P for p in parts], 0)
    return Part(name, P, parts[0].wrap)


# ------------------------------------------------------------------ painting the parts

def fill_out(rgb, mask, erode):
    """Take only paint from well inside the mask, and carry the nearest of it outwards everywhere else."""
    m = ndi.binary_erosion(mask, iterations=erode) if erode else mask
    if not m.any(): m = mask
    idx = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True)
    return rgb[idx[0], idx[1]]


def middle(part):
    """The part's own middle depth by height, to tell what hangs in front of it from what hangs behind."""
    P = part.P; y, z = P[..., 1].mean(1), P[..., 2].mean(1)
    if not part.wrap: z = z - 40
    o = np.argsort(y); return lambda h: np.interp(h, y[o], z[o])


def raster_mask(sheet, view, P, N, wrap, before=None):
    """Which pixels of a view this part covers (its triangles that face the viewer). before: only where it is in front of this middle line."""
    u, v = sheet.uv(view, P)
    axis = {"front": N[..., 2], "back": -N[..., 2], "side": np.abs(N[..., 0])}[view]
    m = Image.new("L", (sheet.w, sheet.h), 0)
    from PIL import ImageDraw
    d = ImageDraw.Draw(m)
    R, S = P.shape[:2]
    for r in range(R - 1):
        for s in range(S - 1):
            if max(axis[r, s], axis[r + 1, s], axis[r, s + 1], axis[r + 1, s + 1]) < 0.02: continue
            if before is not None and view != "side" and (P[r, s, 2] - before(P[r, s, 1])) * (1 if view == "front" else -1) < 4: continue
            d.polygon([(u[r, s], v[r, s]), (u[r, s + 1], v[r, s + 1]), (u[r + 1, s + 1], v[r + 1, s + 1]), (u[r + 1, s], v[r + 1, s])], fill=255)
    return np.asarray(m) > 127


def bake(part: Part, sheet: Sheet, w, h, pad=3):
    """The part's own rectangle of the texture, w x h pixels plus padding on every side."""
    P, N = part.P, part.normals()
    if part.ink is not None: P, N = part.ink, np.broadcast_to(np.array([0., 0., -1.]), P.shape).copy()
    R, S = P.shape[:2]
    # arc-length spacing, so the texture isn't squeezed where rings bunch up
    uu = (np.arange(-pad, w + pad) + 0.5) / w; vv = (np.arange(-pad, h + pad) + 0.5) / h
    if part.wrap: uu = np.mod(uu, 1.0)
    uu, vv = np.clip(uu, 0, 1), np.clip(vv, 0, 1)
    gu, gv = np.meshgrid(uu * (S - 1), part_v(part, vv) * (R - 1))
    def at(A):
        return np.stack([ndi.map_coordinates(A[..., k], [gv, gu], order=1, mode="nearest") for k in range(A.shape[-1])], -1)
    Q, M = at(P), at(N)
    M /= np.maximum(np.linalg.norm(M, axis=-1, keepdims=True), 1e-9)
    paint = part.paint
    if "flat" in paint:
        col = np.broadcast_to(np.array(paint["flat"], np.float32), Q.shape).copy()
        rng = np.random.default_rng(5)
        n = ndi.gaussian_filter(rng.standard_normal(Q.shape[:2]), 3); n /= n.std()
        col *= (1 + 0.035 * n)[..., None]
        return np.clip(col, 0, 1)
    if "swatch" in paint:
        view, x0, y0, x1, y1 = paint["swatch"]; plain = swatch(sheet.rgb, (x0, y0, x1, y1), gu / (S - 1) * w, gv / (R - 1) * h)
        if "strands" in paint: return strands(plain, w, h, pad, **paint["strands"])
        if "melt" not in paint: return plain
    k = paint.get("sharp", 3.0)
    total = np.zeros(Q.shape[:2] + (1,)); col = np.zeros(Q.shape)
    for view in ("front", "back", "side"):
        if view not in paint.get("views", ("front", "back", "side")): continue
        facing = {"front": M[..., 2], "back": -M[..., 2], "side": np.abs(M[..., 0])}[view]
        facing = np.clip(facing, 0, 1) ** k * paint.get("gain", {}).get(view, 1.0) + (1e-4 if view != "side" else 0)
        if "zones" in paint:
            z = paint["zones"]; row = sheet.foot - Q[..., 1]; a0, a1 = (np.interp(row, [q[0] for q in z], [q[i] for q in z]) for i in (1, 2)); b0, b1 = 40., 62.; dg = 180 - np.abs(180 - (np.degrees(gu / (S - 1) * TAU) if "turn" not in paint else np.interp(gu, np.arange(S), paint["turn"]))); u_ = np.clip((dg - 180 + a1) / (a1 - a0), 0, 1); fr = u_ * u_ * (3 - 2 * u_); bk = 1 - smooth(b0, b1, dg); facing = {"front": fr, "back": bk, "side": np.clip(1 - fr - bk, 0, 1)}[view] + 1e-5
        rgb = paint.get("rgb", {}).get(view, sheet.rgb)
        mask = raster_mask(sheet, view, P, N, part.wrap) & (sheet.a > 0.75)
        for (vw, x0, y0, x1, y1) in paint.get("skip", []):
            if vw == view: mask[y0:y1, x0:x1] = False
        if view in paint.get("only", {}): mask &= paint["only"][view]
        hid = np.zeros_like(mask)
        for o in paint.get("hidden", []): hid |= raster_mask(sheet, view, o.P, o.normals(), o.wrap, middle(part))
        if hid.any(): hid = ndi.binary_dilation(hid, iterations=5)
        if view in paint.get("keep", {}): hid &= ~paint["keep"][view]
        if view in paint.get("hide", {}): hid |= paint["hide"][view]
        mask &= ~hid
        if not mask.any(): continue
        if "chin" in paint:
            row, more = paint["chin"]; low = ndi.binary_erosion(mask, iterations=more); low[:int(row)] = mask[:int(row)]; mask = low if low[int(row):].any() else mask
        img = fill_out(rgb, mask, paint.get("erode", 4))
        if hid.any() and paint.get("cloth"):
            # something hangs in front here: lay plain cloth in its place, melting into the painting at the edges
            soft = np.clip(ndi.distance_transform_edt(hid) / 7, 0, 1)[..., None]; plain = img.copy(); ys, xs = np.mgrid[0:sheet.h, 0:sheet.w]
            for y0, y1, box in paint["cloth"]: plain[y0:y1] = swatch(sheet.rgb, box, xs[y0:y1].astype(float), ys[y0:y1].astype(float))
            img = img * (1 - soft) + plain * soft
        u, v = sheet.uv(view, Q)
        if view == "side" and paint.get("side_swatch"):
            c = swatch(sheet.rgb, paint["side_swatch"][1:], sheet.cx["side"] - Q[..., 2], sheet.foot - Q[..., 1])
        else:
            c = bilinear(img, u, v)
        col += c * facing[..., None]; total += facing[..., None]
    col = col / np.maximum(total, 1e-9)
    if "under" in paint:
        view, x0, y0, x1, y1 = paint["under"]; c = swatch(sheet.rgb, (x0, y0, x1, y1), gu / (S - 1) * w, gv / (R - 1) * h); t = smooth(.35, .75, -M[..., 1]) * (1 - smooth(.3, .6, -M[..., 2]))
        if "below" in paint:          # only from the jaw down: hair that bulges over the temples and the tip of the nose look down too
            back, front, soft = paint["below"]; a = np.abs(np.interp(gu, np.arange(S), paint["turn"]) - 180); row = front + (back - front) * smooth(25., 80., a); t = t * smooth(row - soft, row + soft, sheet.foot - Q[..., 1])
        col = col * (1 - t[..., None]) + c * .86 * t[..., None]
    if "melt" in paint: t = smooth(*paint["melt"], sheet.foot - Q[..., 1])[..., None]; col = plain * (1 - t) + col * t
    if "calm" in paint:                          # painted folds the live light would only double: keep the tone, fade the blotches
        k, r = paint["calm"]; wide = np.stack([ndi.gaussian_filter(col[..., c], r, mode=("nearest", "wrap") if part.wrap else "nearest") for c in range(3)], -1); col = wide + (col - wide) * (1 - k)
    return np.clip(col, 0, 1)


def swatch(rgb, box, u, v):
    """Cloth taken from a plain patch of the painting, mirrored over and over so it never shows a seam."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0 - 1, y1 - y0 - 1
    fu = np.abs(np.mod(u, 2 * w) - w); fv = np.abs(np.mod(v, 2 * h) - h)
    return bilinear(rgb, x0 + fu, y0 + fv)


def strands(plain, w, h, pad, long=.42, wide=7., lift=1.25, seed=7):
    """Short combed hair instead of a flat dark patch: tapering locks laid over each other from the bottom up, each with a few finer hairs, a little light on the upper ones. long: a lock against the height of the patch; wide: in texels."""
    from PIL import ImageDraw
    rng = np.random.default_rng(seed); K = 4; H, W = plain.shape[0] * K, plain.shape[1] * K; base = np.median(plain.reshape(-1, 3), 0) * lift; im = Image.new("RGB", (W, H), tuple(int(c * 255 * .62) for c in base)); d = ImageDraw.Draw(im); t = np.linspace(0, 1, 9)
    def lock(x, y, L, wd, lean, bend, c):
        cx = x + L * (lean * t + bend * t * t); cy = y + L * t; r = wd / 2 * np.sin(np.pi * (.16 + .84 * t)) ** .7 * (1 - .55 * t); d.polygon([*zip(cx - r, cy), *zip((cx + r)[::-1], cy[::-1])], fill=tuple(int(255 * np.clip(q, 0, 1)) for q in c))
    rows = 13
    for i in range(rows, -3, -1):
        y0 = H * i / rows; n = int(W / (wide * K * .62))
        for x in (np.arange(n) + rng.uniform(-.6, .6, n)) * W / n:
            L = H * long * rng.uniform(.6, 1.15); y = y0 + rng.uniform(-.06, .06) * H; wd = wide * K * rng.uniform(.6, 1.35); lean = -(x / W - .5) * .5 + rng.normal(0, .10); bend = rng.normal(0, .12); up = np.exp(-(((y + L * .4) / H - .45) / .30) ** 2); tone = rng.uniform(.72, 1.18) + .22 * up; c = base * tone; lock(x, y, L, wd, lean, bend, c)
            for _ in range(3): q = rng.uniform(-.32, .32); lock(x + q * wd, y + L * rng.uniform(.02, .25), L * rng.uniform(.45, .8), wd * rng.uniform(.10, .22), lean, bend, c * rng.choice([.72, 1.25 + .5 * up, 1.12 + .3 * up]))
    return np.asarray(im.resize((W // K, H // K), Image.LANCZOS)).astype(np.float32) / 255


def part_v(part, vv):
    """Texture rows spread by real length down the part."""
    P = part.P
    L = np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1)
    c = np.concatenate([[0], np.cumsum(L)]); c /= c[-1]
    return np.interp(vv, c, np.linspace(0, 1, len(c)))


def part_vcoord(part):
    P = part.P
    L = np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1)
    c = np.concatenate([[0], np.cumsum(L)])
    return c / c[-1]


def pack(parts, sheet, size, pad=3):
    """Shelf-pack every part's rectangle into one square texture; shrinks everything a little until it fits."""
    own = [p for p in parts if p.mirror_of is None]
    def dims(p, k):
        g = np.linalg.norm(np.diff(p.P, axis=1), axis=-1).sum(1)
        around = np.percentile(g, 85); down = np.linalg.norm(np.diff(p.P, axis=0), axis=-1).mean(1).sum()
        return max(4, int(around * p.texel * k)), max(4, int(down * p.texel * k))
    k = 3.0
    while True:
        items = sorted(((*dims(p, k), p) for p in own), key=lambda t: -t[1])
        x = y = shelf = 0; ok = True; spots = []
        for w, h, p in items:
            W, H = w + 2 * pad, h + 2 * pad
            if W > size: ok = False; break
            if x + W > size: x = 0; y += shelf; shelf = 0
            if y + H > size: ok = False; break
            spots.append((p, x + pad, y + pad, w, h)); x += W; shelf = max(shelf, H)
        if ok: break
        k *= 0.97
    tex = np.zeros((size, size, 3), np.float32) + 0.2
    for p, x, y, w, h in spots:
        p.rect = (x, y, w, h)
        tex[y - pad:y + h + pad, x - pad:x + w + pad] = bake(p, sheet, w, h, pad)
    return tex, k


# ------------------------------------------------------------------ writing the model

class Rig:
    def __init__(self): self.names, self.parent, self.at = [], [], []
    def add(self, name, parent, at):
        self.names.append(name); self.parent.append(self.names.index(parent) if parent else -1); self.at.append(np.array(at, float)); return self
    def index(self, n): return self.names.index(n)


def glb(path, parts, rig: Rig, tex, scale, extras=None, quality=88, name="person"):
    pos, nor, uv, jo, we, idx = [], [], [], [], [], []
    size = tex.shape[0]; base = 0
    for p in parts:
        src = p.mirror_of or p
        R, S = p.P.shape[:2]
        N = p.normals()
        x, y, w, h = src.rect
        u = np.linspace(0, 1, S)[None].repeat(R, 0); v = part_vcoord(src)[:, None].repeat(S, 1)
        T = np.stack([(x + u * w) / size, (y + v * h) / size], -1)
        W = np.zeros((R, S, len(rig.names)))
        for b, wt in p.bones: W[..., rig.index(b)] += np.broadcast_to(wt, (R, S))
        W = W.reshape(R * S, -1)
        order = np.argsort(-W, 1)[:, :4]; top = np.take_along_axis(W, order, 1)
        s = top.sum(1, keepdims=True)
        assert (s > 0).all(), f"{p.name}: a point with no bone"
        top = top / s
        order = np.where(top > 0, order, 0)
        pos.append(p.P.reshape(-1, 3) * scale); nor.append(N.reshape(-1, 3)); uv.append(T.reshape(-1, 2)); jo.append(order); we.append(top)
        r, c = np.meshgrid(np.arange(R - 1), np.arange(S - 1), indexing="ij")
        a = base + r * S + c; b = a + 1; d = a + S; e = d + 1
        tri = np.concatenate([np.stack([a, d, b], -1).reshape(-1, 3), np.stack([b, d, e], -1).reshape(-1, 3)])
        if p.flip: tri = tri[:, ::-1]
        # drop the slivers where a ring has closed to a point
        Q = p.P.reshape(-1, 3); t = tri - base
        area = np.linalg.norm(np.cross(Q[t[:, 1]] - Q[t[:, 0]], Q[t[:, 2]] - Q[t[:, 0]]), axis=1)
        idx.append(tri[area > 1e-4]); base += R * S
    pos, nor, uv, jo, we, idx = map(np.concatenate, (pos, nor, uv, jo, we, idx))
    # agree on which way is out: the winding must match the normals
    g = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]])
    bad = (g * nor[idx].mean(1)).sum(1) < 0
    idx[bad] = idx[bad][:, ::-1]
    w8 = np.round(we * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)

    chunks, views, accs = [], [], []
    def push(arr, target=None):
        b = arr.tobytes(); off = sum(len(c) for c in chunks)
        chunks.append(b + b"\0" * (-len(b) % 4)); v = {"buffer": 0, "byteOffset": off, "byteLength": len(b)}
        if target: v["target"] = target
        views.append(v); return len(views) - 1
    def acc(arr, ctype, kind, target=None, normalized=False, mm=False):
        a = {"bufferView": push(arr, target), "componentType": ctype, "count": len(arr), "type": kind}
        if normalized: a["normalized"] = True
        if mm: a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    n8 = np.zeros((len(nor), 4), np.int8); n8[:, :3] = np.round(nor * 127)
    A = {
        "POSITION": acc(pos.astype(np.float32), 5126, "VEC3", 34962, mm=True),
        "NORMAL": None,
        "TEXCOORD_0": None,
        "JOINTS_0": acc(jo.astype(np.uint8), 5121, "VEC4", 34962),
        "WEIGHTS_0": acc(w8.astype(np.uint8), 5121, "VEC4", 34962, True),
    }
    # normals as signed bytes, padded to four
    views.append({"buffer": 0, "byteOffset": sum(len(c) for c in chunks), "byteLength": len(n8) * 4, "byteStride": 4, "target": 34962}); chunks.append(n8.tobytes())
    accs.append({"bufferView": len(views) - 1, "componentType": 5120, "count": len(n8), "type": "VEC3", "normalized": True}); A["NORMAL"] = len(accs) - 1
    A["TEXCOORD_0"] = acc(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16), 5123, "VEC2", 34962, True)
    I = acc(idx.reshape(-1).astype(np.uint16 if len(pos) < 65536 else np.uint32), 5123 if len(pos) < 65536 else 5125, "SCALAR", 34963)
    J = np.array(rig.at) * scale
    ibm = np.tile(np.eye(4, dtype=np.float32), (len(J), 1, 1)); ibm[:, 3, :3] = -J
    M = acc(ibm.reshape(len(J), 16), 5126, "MAT4")
    import io
    buf = io.BytesIO(); Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8)).save(buf, "WEBP", quality=quality, method=6)
    img = push(np.frombuffer(buf.getvalue(), np.uint8))
    nodes = []
    for i, n in enumerate(rig.names):
        par = rig.parent[i]; t = J[i] - (J[par] if par >= 0 else 0)
        nd = {"name": n, "translation": [round(float(q), 5) for q in t]}
        kids = [k for k, q in enumerate(rig.parent) if q == i]
        if kids: nd["children"] = kids
        nodes.append(nd)
    nodes.append({"name": name, "mesh": 0, "skin": 0})
    gl = {
        "asset": {"version": "2.0", "generator": "curio sculpt"},
        "extensionsUsed": ["EXT_texture_webp"], "extensionsRequired": ["EXT_texture_webp"],
        "scene": 0, "scenes": [{"nodes": [0, len(nodes) - 1], "extras": extras or {}}], "nodes": nodes,
        "meshes": [{"name": name, "primitives": [{"attributes": A, "indices": I, "material": 0}]}],
        "skins": [{"joints": list(range(len(rig.names))), "inverseBindMatrices": M, "skeleton": 0}],
        "materials": [{"name": "paint", "doubleSided": True, "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.9}}],
        "textures": [{"sampler": 0, "extensions": {"EXT_texture_webp": {"source": 0}}}], "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        "images": [{"bufferView": img, "mimeType": "image/webp"}],
        "bufferViews": views, "accessors": accs, "buffers": [{"byteLength": sum(len(c) for c in chunks)}],
    }
    js = json.dumps(gl, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); bn = b"".join(chunks)
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bn)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(bn), 0x004E4942) + bn
    Path(path).parent.mkdir(parents=True, exist_ok=True); Path(path).write_bytes(out)
    import crown; crown.close(path)          # the hair shell is open at the very top
    return {"points": len(pos), "triangles": len(idx), "kb": round(len(out) / 1024), "texture kb": round(len(buf.getvalue()) / 1024)}
