"""
Makes the surfaces of the world: for each a colour picture without any painted light, and a height picture that tells
how far every spot stands out. Everything repeats without a seam. Nothing is downloaded and no AI is used: stones,
boards, straw and cracks are placed and worn by rules, in the colours of the tiles that were painted first
(patterned cloth and wallpaper keep the painted pattern).

    python forge.py all            every surface
    python forge.py stone brick    just these
    python forge.py sheet <names>  only a picture to judge them by (tools/scratch/3d/look/forge.jpg)

Writes public/game/3d/tex/<name>.webp and <name>-h.webp (1024 px), and half-size copies in tex/s for phones.
Sizes in metres and depths are in src/world/tiles.ts.
"""
import math
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

HERE = Path(__file__).parent
TEX = HERE.parent.parent / "public/game/3d/tex"
OLD = HERE / "tiles"          # the tiles as they were painted
N = 1024
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); U, V = (xx + .5) / N, (yy + .5) / N
MADE = {}


def tile(*names):
    def put(f):
        for n in names: MADE[n] = f
        return f
    return put


# ------------------------------------------------------------------ tools
class R:
    """Random things that are the same every time for one surface."""
    def __init__(self, name): self.g = np.random.default_rng(sum(ord(c) * 131 ** i for i, c in enumerate(name)) % 2 ** 32)

    def noise(self, lo, hi, beta=1.0, ax=1.0, ay=1.0):
        """Clouds with features between 1/lo and 1/hi of the tile, spread 1 round 0. ax, ay < 1 stretch them along that side."""
        f = np.fft.rfft2(self.g.standard_normal((N, N)).astype(np.float32)); fx, fy = np.fft.rfftfreq(N) * N / ax, np.fft.fftfreq(N) * N / ay
        q = np.hypot(fx[None, :], fy[:, None]); w = np.where((q >= lo * .5) & (q <= hi * 2), np.maximum(q, 1e-3) ** -beta, 0) * np.exp(-(q / hi) ** 4) * (1 - np.exp(-(q / lo) ** 4)); w[0, 0] = 0
        a = np.fft.irfft2(f * w, (N, N)).astype(np.float32); return a / (a.std() + 1e-9)

    def u(self, *a): return self.g.random(*a)

    def pick(self, colours, n, weights=None):
        w = np.array(weights or [1] * len(colours), float); return np.array(colours, np.float32)[self.g.choice(len(colours), n, p=w / w.sum())]


def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): t = t[..., None] if np.ndim(a) > np.ndim(t) or np.ndim(b) > np.ndim(t) else t; return a * (1 - t) + b * t
def rgb(*c): return np.array(c, np.float32)
def flat(c): return np.broadcast_to(rgb(*c), (N, N, 3)).copy()
def soft(a, s): return gaussian_filter(a, (s, s) if a.ndim == 2 else (s, s, 0), mode="wrap")
def tone(c, k): return c * (1 + k[..., None])
def look(a, x, y): return map_coordinates(a, [(y * N - .5) % N, (x * N - .5) % N], order=1, mode="grid-wrap")
def ridge(n, w): return np.exp(-(n / w) ** 2)
def hollow(h, s=6): """Where dirt and shade gather: below its surroundings."""; return np.clip((soft(h, s) - h) * 3, 0, 1)


def cells(r, pts, sy=1.0, wx=0, wy=0, k=3):
    """Every spot goes to the nearest of the points. Gives its number, the distance to the border, and the way to its middle."""
    p = pts * [1, sy]; q = np.stack([(U + wx) % 1, ((V + wy) % 1) * sy], -1).reshape(-1, 2); q[:, 1] = np.minimum(q[:, 1], sy - 1e-6); _, i = cKDTree(p, boxsize=[1, sy]).query(q, k=k, workers=1)
    w = np.array([1, sy]); d = lambda j: (q - p[j] + w / 2) % w - w / 2; a = d(i[:, 0]); e = np.full(len(q), 9.0)
    for m in range(1, k): b = d(i[:, m]); g = a - b; e = np.minimum(e, ((b ** 2).sum(1) - (a ** 2).sum(1)) / (2 * np.sqrt((g ** 2).sum(1)) + 1e-9))
    return i[:, 0].reshape(N, N), e.reshape(N, N).astype(np.float32), a.reshape(N, N, 2).astype(np.float32)


def scatter(r, nx, ny, jit=.35, shift=.5):
    g = np.array([((i + shift * (j % 2) + .5) / nx, (j + .5) / ny) for j in range(ny) for i in range(nx)]); return (g + (r.u((len(g), 2)) - .5) * 2 * jit / np.array([nx, ny])) % 1


def rows(r, ny, widths, shift=.5, jx=0.0, jy=0.0, wx=0, wy=0, corner=.004, seed_rows=None):
    """Courses of blocks. widths = shares of one course (or a function of the course number). Gives number, distance to the joint, and place inside the block (0..1)."""
    u, v = (U + wx) % 1, (V + wy) % 1; ve = np.arange(ny + 1) / ny; ve[1:-1] += (r.u(ny - 1) - .5) * jy / ny; j = np.clip(np.searchsorted(ve, v.ravel(), "right") - 1, 0, ny - 1).reshape(N, N)
    num, dist, lu = np.zeros((N, N), np.int32), np.zeros((N, N), np.float32), np.zeros((N, N), np.float32); at = 0
    for k in range(ny):
        w = np.array(widths(k) if callable(widths) else widths, float); w *= 1 + (r.u(len(w)) - .5) * jx; w /= w.sum(); e = np.r_[0, np.cumsum(w)]; off = (k * shift * w.mean() * (1 if not isinstance(shift, (list, tuple)) else 0)) % 1 if not isinstance(shift, (list, tuple)) else shift[k % len(shift)]
        m = j == k; x = (u[m] - off) % 1; i = np.clip(np.searchsorted(e, x, "right") - 1, 0, len(w) - 1); num[m] = at + i; dx = np.minimum(x - e[i], e[i + 1] - x); dy = np.minimum(v[m] - ve[k], ve[k + 1] - v[m]); lu[m] = (x - e[i]) / w[i]
        dist[m] = np.where((dx < corner) & (dy < corner), corner - np.hypot(corner - dx, corner - dy), np.minimum(dx, dy)); at += len(w)
    lv = (v - ve[j]) / (ve[j + 1] - ve[j]); return num, dist, lu, lv.astype(np.float32), at


def tilt(r, num, n, lu, lv, k): """No stone sits quite straight."""; a = (r.u((n, 3)) - .5) * k; return a[num, 0] * (lu - .5) * 2 + a[num, 1] * (lv - .5) * 2 + a[num, 2]


def cracks(r, n, long=.5, width=1.0, wild=.5):
    """Fine lines that wander across the tile and fork now and then. 1 in the crack."""
    im = np.zeros((N * 2, N * 2), np.uint8)
    def walk(x, y, a0, L, t, deep=0):
        w = 0
        while L > 0:
            s = 7 + r.u() * 9; w = w * .86 + (r.u() - .5) * wild * 2.4; a = a0 + w; X, Y = x + np.cos(a) * s, y + np.sin(a) * s
            for ox in (-2 * N, 0, 2 * N):
                for oy in (-2 * N, 0, 2 * N): cv2.line(im, (int((x + ox) * 8), int((y + oy) * 8)), (int((X + ox) * 8), int((Y + oy) * 8)), 255, max(1, int(round(t))), cv2.LINE_AA, 3)
            x, y = X, Y; L -= s
            if deep < 2 and r.u() < .035: walk(x, y, a + (1 if r.u() < .5 else -1) * (.5 + r.u() * .7), L * .5, t * .7, deep + 1)
            if x < 0: x += 2 * N
            if y < 0: y += 2 * N
            x, y = x % (2 * N), y % (2 * N)
    for _ in range(n): walk(r.u() * 2 * N, r.u() * 2 * N, r.u() * 6.28, 2 * N * long * (.5 + r.u()), width * 2)
    return cv2.resize(im, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def strokes(r, n, long, wide, a0=0, spread=3.14, colours=((255, 255, 255),), heights=(.5, 1)):
    """Straw, scratches, hairs: short straight things lying about. Gives colour, height and where they are."""
    col = np.zeros((N, N, 3), np.float32); h = np.zeros((N, N), np.float32); m = np.zeros((N, N), np.uint8); C = np.array(colours, np.float32)
    for _ in range(n):
        a = a0 + (r.u() - .5) * 2 * spread; L = long * (.5 + r.u()) * N; b = (r.u() - .5) * .25; x, y = r.u() * N, r.u() * N; c = C[int(r.u() * len(C))] * (.8 + r.u() * .4); z = heights[0] + (heights[1] - heights[0]) * r.u(); P = []
        for t in np.linspace(0, 1, 6): P.append((x + np.cos(a + b * t) * L * t, y + np.sin(a + b * t) * L * t))
        P = np.array(P)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                Q = P + [ox, oy]
                if Q.max() < -20 or (Q.min(0) > N + 20).any() or (Q.max(0) < -20).any(): continue
                q = np.round(Q * 16).astype(np.int32)[None]; w = max(1, int(round(wide * N * (.7 + r.u() * .6)))); cv2.polylines(col, q, False, tuple(float(k) for k in c), w, cv2.LINE_8, 4); cv2.polylines(h, q, False, float(z), w, cv2.LINE_8, 4); cv2.polylines(m, q, False, 255, w, cv2.LINE_8, 4)
    return col, h, m.astype(np.float32) / 255


def sweeps(r, n=120, long=(.07, .17), wide=(.030, .062), streak=.30):
    """How plaster is laid on: broad pulls of a steel trowel, one over the other, each a little tilted, with faint streaks along its way and a thin
    ridge where the edge of the blade ran. Spread 1 round 0."""
    h = np.zeros((N, N), np.float32)
    for _ in range(n):
        cx, cy, a = r.u(), r.u(), r.u() * math.tau; bend = .16 + r.u() * .34; L = long[0] + (long[1] - long[0]) * r.u(); w = wide[0] + (wide[1] - wide[0]) * r.u(); lean = (.35 + .65 * r.u()) * (1 if r.u() < .5 else -1); line = np.convolve(r.u(26) - .5, [.25, .5, .25], "same") * 2; high = (r.u() - .5) * .9
        dx, dy = (U - cx + .5) % 1 - .5, (V - cy + .5) % 1 - .5; u, v = dx * math.cos(a) + dy * math.sin(a), dy * math.cos(a) - dx * math.sin(a); m = (np.abs(u) < L * 1.3) & (np.abs(v) < w * 1.4 + L * L / bend)
        u, v = u[m], v[m] + bend; q = (np.hypot(u, v) - bend) / w; t = np.arctan2(u, v) * bend / L; over = step(1.06, .97, np.abs(q)) * step(1.05, .72, np.abs(t + q * .12))
        z = high + q * lean + np.interp(q, np.linspace(-1, 1, 26), line) * streak + ridge(q - .97, .05) * .9 + ridge(q + .97, .05) * .35; h[m] = mix(h[m], z, over * .9)
    h = soft(h, 1.3); h -= h.mean(); return h / (h.std() + 1e-9)


def old(name):
    """The painted tile, enlarged with crisp edges, as numbers from 0 to 255."""
    im = cv2.cvtColor(cv2.imread(str((OLD if (OLD / f"{name}.webp").exists() else TEX) / f"{name}.webp")), cv2.COLOR_BGR2RGB); p = 16; k = im.shape[0]; big = cv2.resize(np.pad(im, ((p, p), (p, p), (0, 0)), "wrap"), None, fx=N / k, fy=N / k, interpolation=cv2.INTER_LANCZOS4); q = p * N // k
    a = big[q:-q, q:-q].astype(np.float32); return np.clip(a + (a - soft(a, 1.6)) * .7, 0, 255)


def even(a, s=90): """Take the painted-in light and shade out: keep the pattern, lose the large patches of bright and dark."""; g = a.mean(-1); return a * (g.mean() / np.maximum(soft(g, s), 8))[..., None]


def wood(r, along="v", rough=1.0):
    """Grain of a whole tile: fine fibres, broader bands of early and late wood, and the lean of the rings. Values round 0."""
    a = (1, 1 / 26) if along == "v" else (1 / 26, 1); fib = r.noise(60, 420, .35, *a); band = r.noise(7, 60, .9, *a); wav = r.noise(1, 5, 1.2, *((1, .35) if along == "v" else (.35, 1)))
    ac = U if along == "v" else V; rings = np.sin((ac * 34 + wav * 1.1) * 2 * np.pi); return fib * .55 * rough + band * .5 + rings * .35


def boards(r, n, along="v", ends=1, gap=.0016, wave=.0006):
    """Boards side by side: number, distance to the gap, place across (0..1), distance to the nearest board end."""
    a, c = (V, U) if along == "v" else (U, V); wob = r.noise(2, 14, 1.2, *((1, .2) if along == "v" else (.2, 1))) * wave; x = (c + wob) % 1 * n; i = np.minimum(x.astype(int), n - 1); f = x - i; d = np.minimum(f, 1 - f) / n; e = np.full((N, N), 9., np.float32); num = i.copy()
    if ends:
        cut = r.u((n, ends)); cut = np.sort((cut * .6 + np.arange(ends)[None] + (np.arange(n) * .381 % 1)[:, None]) / ends % 1, 1); t = a[..., None] - cut[i]; q = (t + .5) % 1 - .5; e = np.abs(q).min(-1); num = i * ends + (t >= 0).sum(-1) % ends
    return num, np.minimum(d, e).astype(np.float32), f, e.astype(np.float32), n * max(1, ends)


def knots(r, pts, along="v", size=.012):
    """Knots: dark eyes the grain flows round. Gives how strongly, and the push for the grain."""
    k = np.zeros((N, N), np.float32); px = np.zeros((N, N), np.float32)
    for x, y in pts:
        s = size * (.6 + r.u() * .8); dx, dy = (U - x + .5) % 1 - .5, (V - y + .5) % 1 - .5; a, b = (dy, dx) if along == "v" else (dx, dy); q = (a / 1.7) ** 2 + b ** 2; k = np.maximum(k, np.exp(-q / s ** 2)); px += b / (np.sqrt(q) + s * .6) * np.exp(-q / (s * 3.2) ** 2) * s
    return k, px


# ------------------------------------------------------------------ stone and brick
def masonry(r, num, n, d, lu, lv, base, mortar, joint, bevel, rough=.14, lean=.16, sunk=.16, spots=(.10, .06), dirt=.35, pits=1.0):
    g = r.noise(3, 30, 1.1); f = r.noise(30, 300, .8); grit = r.noise(120, 500, .2); edge = d + (r.noise(14, 90, .9) * .16 + f * .05) * bevel; face = step(joint, joint + bevel, edge); body = np.clip(step(joint, joint + bevel * 2.6, edge), 0, 1)
    h = mix(sunk + grit * .012 + f * .012, .62 + body * .16 + tilt(r, num, n, lu, lv, lean) + g * rough * .35 + f * rough * .3 - np.clip(r.noise(40, 200, .6) - 1.7, 0, 2) * rough * .7 * pits, face)
    c = base[num] * (1 + g * spots[0] + f * spots[1] * .7 + grit * .035)[..., None]; m = mortar * (1 + f * .05 + grit * .06 + g * .05)[..., None]; c = mix(m, c, step(joint * .6, joint + bevel * .35, edge)); return tone(c, -hollow(h, 5) * dirt), h, face


@tile("stone")
def stone(r):
    wx, wy = r.noise(3, 18, 1.4) * .009, r.noise(3, 18, 1.4) * .009; pts = scatter(r, 6, 10, .36); num, d, a = cells(r, pts, 1.55, wx, wy, 4); n = len(pts)
    base = r.pick([(166, 148, 118), (140, 130, 114), (122, 106, 86), (178, 160, 130), (116, 112, 106), (152, 130, 98), (132, 118, 100)], n) * (.9 + r.u((n, 1)) * .22)
    c, h, face = masonry(r, num, n, d, a[..., 0] * 5 + .5, a[..., 1] * 5 + .5, base, rgb(188, 176, 150), .0052, .0125, .34, .22, .14, (.10, .09))
    lich = step(1.0, 2.0, r.noise(5, 60, .9)) * face; c = mix(c, rgb(176, 176, 158), lich * .35); streak = step(.8, 2.2, r.noise(4, 40, .8, 1, .25)); return tone(c, -streak * .10), h


@tile("ashlar")
def ashlar(r):
    num, d, lu, lv, n = rows(r, 5, lambda k: [1, 1.25, .8, 1.05] if k % 2 else [1.2, .9, 1.1], .5, .2, .1, r.noise(3, 12, 1.2) * .0009, r.noise(3, 12, 1.2) * .0009, .006); base = r.pick([(150, 146, 134), (138, 136, 128), (156, 150, 134), (130, 128, 122)], n) * (.94 + r.u((n, 1)) * .12)
    c, h, face = masonry(r, num, n, d, lu, lv, base, rgb(128, 122, 108), .0024, .006, .14, .07, .25, (.05, .05), .35, .35); chis = r.noise(60, 260, .5, 1, 2.2) * step(.012, .02, d); h = h + chis * .022; c = tone(c, chis * .022)
    moss = step(.25, 1.6, r.noise(3, 40, 1) + step(.013, 0, d) * 1.9 - 1.5); c = mix(c, rgb(104, 108, 74) * (1 + r.noise(60, 300, .4) * .14)[..., None], moss * .6); h = h + moss * .05; run = step(.7, 2.2, r.noise(5, 60, .7, 1, .12)); return tone(c, -run * .14), h


BRICKS = {
    "brick": (16, [1] * 6, .5, [(140, 82, 63), (154, 96, 74), (127, 71, 56), (115, 68, 57), (76, 56, 52)], [4, 3, 4, 3, .8], (168, 158, 140)),
    "stock": (16, [2, 1] * 4, [0, .125], [(164, 140, 94), (148, 124, 84), (128, 110, 82), (100, 88, 72), (66, 60, 55)], [4, 4, 3, 2, 1.4], (142, 134, 118)),
    "sootbrick": (12, [1] * 5, .5, [(58, 46, 44), (50, 41, 40), (66, 52, 48), (42, 36, 36)], [3, 3, 2, 2], (38, 34, 33)),
}


def bricks(name):
    def make(r):
        ny, w, sh, cols, p, mortar = BRICKS[name]; num, d, lu, lv, n = rows(r, ny, w, sh, .06, .04, r.noise(8, 60, .9) * .0006, r.noise(8, 60, .9) * .0005, .003); base = r.pick(cols, n, p) * (.88 + r.u((n, 1)) * .24)
        c, h, face = masonry(r, num, n, d, lu, lv, base, rgb(*mortar), .0034, .0042, .30, .20, .18, (.08, .10)); bloom = step(1.1, 2.4, r.noise(3, 50, 1)) * (.25 if name != "sootbrick" else .1); c = mix(c, rgb(196, 188, 176), bloom * .5); soot = step(.2, 2, r.noise(2, 14, 1.2)); return tone(c, -soot * .22), h
    return make


for _n in BRICKS: MADE[_n] = bricks(_n)


@tile("flag")
def flag(r):
    pts = scatter(r, 3, 5, .34); num, d, a = cells(r, pts, 1.3, r.noise(3, 14, 1.4) * .0028, r.noise(3, 14, 1.4) * .0028, 4); n = len(pts); base = r.pick([(150, 136, 112), (134, 126, 112), (160, 144, 116), (122, 114, 102)], n) * (.92 + r.u((n, 1)) * .16)
    c, h, face = masonry(r, num, n, d, a[..., 0] * 3 + .5, a[..., 1] * 3 + .5, base, rgb(82, 70, 56), .0034, .007, .12, .13, .12, (.07, .05), .4, .3); wear = r.noise(2, 9, 1.3); h = h - step(.4, 2, wear) * .07 * face; sc, _, m = strokes(r, 260, .03, .0008); return tone(mix(c, c * 1.12, m * .5 * face), wear * .04), h


@tile("paving")
def paving(r):
    num, d, lu, lv, n = rows(r, 3, lambda k: [1, 1.3] if k % 2 else [1.15, .95, 1.0], .37, .1, .08, r.noise(3, 14, 1.2) * .0008, r.noise(3, 14, 1.2) * .0008, .004); base = r.pick([(118, 122, 122), (108, 112, 114), (126, 128, 124), (112, 112, 108)], n) * (.94 + r.u((n, 1)) * .12)
    c, h, face = masonry(r, num, n, d, lu, lv, base, rgb(52, 48, 42), .0022, .005, .10, .10, .14, (.05, .05), .4, .25); cr = cracks(r, 3, .35, 1.0, .35) * face; h = h - cr * .3; stain = step(.3, 2, r.noise(2, 16, 1.2)); return tone(tone(c, -cr * .5), -stain * .16), h


@tile("setts")
def setts(r):
    num, d, lu, lv, n = rows(r, 14, [1] * 8, .5, .22, .12, r.noise(5, 30, 1.1) * .0022, r.noise(5, 30, 1.1) * .0018, .016); base = r.pick([(96, 100, 108), (86, 91, 100), (106, 108, 112), (76, 80, 90), (100, 95, 91)], n) * (.88 + r.u((n, 1)) * .26)
    f = r.noise(40, 300, .7); g = r.noise(4, 30, 1); e = d + (g * .3 + f * .12) * .003; dome = np.sqrt(np.clip(e / .030, 0, 1)); face = step(.0025, .009, e); h = mix(.10 + f * .02, .30 + dome * .55 + tilt(r, num, n, lu, lv, .12) + f * .02 + g * .02, face)
    c = base[num] * (1 + g * .06 + f * .06)[..., None] * (.82 + dome * .24)[..., None]; c = mix(rgb(50, 45, 38) * (1 + f * .16)[..., None], c, face); return c, h


@tile("marble")
def marble(r):
    x, y = U * 4, V * 4; i, j = x.astype(int), y.astype(int); black = (i + j) % 2; n = i + j * 4; off = r.u((16, 2)); w1, w2 = r.noise(2, 12, 1.4) * .035, r.noise(2, 12, 1.4) * .035; a, b = r.noise(2, 26, 1.1), r.noise(3, 40, 1.1); X, Y = (U + off[n, 0] + w1) % 1, (V + off[n, 1] + w2) % 1; va, vb, cl = look(a, X, Y), look(b, X, Y), look(r.noise(2, 20, 1.3), X, Y)
    vein = ridge(va, .05) * step(-.6, 1.2, cl) + ridge(vb, .035) * .45; lite = flat((222, 212, 194)) * (1 + cl * .035)[..., None]; lite = mix(lite, rgb(150, 134, 112), np.clip(vein, 0, 1) * .55); dark = flat((34, 31, 32)) * (1 + cl * .12)[..., None]; dark = mix(dark, rgb(186, 176, 160), np.clip(vein, 0, 1) * .55)
    c = mix(lite, dark, black.astype(np.float32)); d = np.minimum(np.minimum(x % 1, 1 - x % 1), np.minimum(y % 1, 1 - y % 1)) / 4; jt = step(.0017, .0006, d); lift = (r.u(16) - .5) * .25; return mix(c, rgb(96, 86, 72), jt * .85), mix(.65 + lift[n] + r.noise(2, 8, 1.4) * .05, np.full((N, N), .1, np.float32), jt)


@tile("concrete")
def concrete(r):
    num, d, lu, lv, n = rows(r, 2, [1, 1], 0, 0, 0, 0, 0, .003); g, f, s = r.noise(2, 14, 1.3), r.noise(20, 160, .8), r.noise(150, 500, .1); pits = step(1.9, 2.7, r.noise(50, 170, .2)); cr = cracks(r, 4, .45, .9, .3); jt = step(.0032, .0014, d)
    h = .62 + g * .05 + f * .035 + s * .015 - pits * .35 - cr * .35 + tilt(r, num, n, lu, lv, .08) - jt * .5; stain = step(.3, 1.8, r.noise(2, 18, 1.2)); drip = step(1, 2.4, r.noise(4, 50, .8, 1, .2)); c = tone(flat((134, 133, 129)), g * .05 + f * .04 + s * .035 - stain * .22 - drip * .10 - pits * .3 - cr * .5 - jt * .55); return mix(c, rgb(120, 112, 96), step(.6, 2.2, r.noise(3, 20, 1.1)) * .35), h


# ------------------------------------------------------------------ wood
@tile("floor")
def floor(r):
    num, d, x, e, n = boards(r, 11, "v", 1); pts = r.u((13, 2)); k, push = knots(r, pts); W = wood(r); o = r.u((n, 2)); g = look(W, U + push * 1.6 + o[num, 0], V + o[num, 1]); shade = (.80 + r.u(n) * .38)[num]; warm = r.u(n)[num]; gap = step(.0021, .0009, d)
    c = mix(flat((158, 104, 60)), flat((134, 82, 46)), warm) * shade[..., None]; c = tone(c, g * .085); c = mix(c, rgb(56, 32, 20), np.clip(k * 1.15, 0, .9)); wear = r.noise(2, 14, 1.2, 1, .5); c = tone(c, wear * .045)
    cup = -((x - .5) * 2) ** 2 * .10; h = .72 + cup + g * .035 + (r.u(n)[num] - .5) * .16 - k * .10 - gap * .6; na = np.zeros((N, N), np.float32); near = (e < .02) & (np.abs(np.abs(x - .5) - .28) < .5)
    for sx in (-.26, .26): q = np.hypot((x - .5 - sx) / 11, np.abs(e) - .012); na = np.maximum(na, step(.0034, .0022, q))
    c = mix(tone(c, -gap * .85), rgb(58, 52, 48), na * near); return c, h - na * near * .12


@tile("timber")
def timber(r):
    pts = r.u((5, 2)); k, push = knots(r, pts, "h", .016); W = wood(r, "u", 1.2); g = look(W, U, V + push * 1.8); adze = r.noise(7, 22, .6, 1.4, .8); check = ridge(look(r.noise(5, 26, .8, 1 / 14, 1), U, V + push), .055) * step(.1, 1.1, r.noise(2, 9, 1, .5, 1)); worm = step(2.6, 3.1, r.noise(150, 260, 0))
    c = tone(flat((112, 82, 56)), g * .13 + adze * .05); c = tone(c, -check * .62 - worm * .4); c = mix(c, rgb(46, 32, 24), np.clip(k, 0, .8)); grey = step(-.3, 1.6, r.noise(2, 18, 1.1, .4, 1)); c = mix(c, c.mean(-1, keepdims=True) * rgb(1.08, 1, .90), grey * .30); return c, .62 + g * .07 + adze * .09 - check * .55 - worm * .2 - k * .06


@tile("panel")
def panel(r):
    x = U * 6 % 1; i = (U * 6).astype(int); W = wood(r, "v", .8); o = r.u((6, 2)); g = look(W, U + o[i, 0], V + o[i, 1]); prof = np.ones_like(x); bead = np.abs(x - .115) < .045; gro = step(.030, .008, np.abs(x - .035)) + step(.026, .006, np.abs(x - .17)); prof = .70 - gro * .55; prof = np.where(bead, .42 + .34 * np.sqrt(np.clip(1 - ((x - .115) / .045) ** 2, 0, 1)), prof)
    c = tone(mix(flat((140, 74, 38)), flat((118, 58, 30)), r.u(6)[i]), g * .075); c = tone(c, -np.clip(gro, 0, 1) * .55); wear = r.noise(2, 20, 1.1); scr, _, m = strokes(r, 90, .05, .0008, 1.57, .5); c = mix(tone(c, wear * .035), rgb(172, 118, 76), m * .35); return c, prof + g * .012 - m * .02


@tile("plank")
def plank(r):
    num, d, x, e, n = boards(r, 8, "v", 0, wave=.0004); k, push = knots(r, r.u((9, 2)), "v", .010); W = wood(r, "v", 1.2); o = r.u((n, 2)); g = look(W, U + push * 1.5 + o[num, 0], V + o[num, 1]); gap = step(.0028, .0012, d)
    bare = tone(flat((156, 118, 78)), g * .13); bare = mix(bare, rgb(70, 46, 30), np.clip(k, 0, .8)); chip = r.noise(5, 120, 1.0, 1, .32) + g * .28 + step(.014, .001, d) * 1.7 + k * .8 - 1.45; flake = step(-.06, .06, chip); pt = tone(flat((52, 138, 132)), g * .035 + (r.u(n)[num] - .5) * .16 + r.noise(2, 12, 1.2) * .05)
    c = mix(pt, bare, flake); rim = ridge(chip, .10) * (1 - flake); c = tone(c, rim * .16 - gap * .85); h = .60 + g * .05 + (1 - flake) * .13 - gap * .55 + (r.u(n)[num] - .5) * .10; na = np.zeros((N, N), np.float32)
    for v0 in (.12, .62):
        for sx in (-.27, .27): na = np.maximum(na, step(.0062, .0046, np.hypot((x - .5 - sx) / 8, V - v0)))
    return mix(c, rgb(92, 66, 50), na), h + na * .16


@tile("bamboo")
def bamboo(r):
    k = 16; x, y = U * k, V * k; i, j = x.astype(int), y.astype(int); fold = np.where(i < 8, i, 15 - i); up = (fold + j) % 4 < 2; fx, fy = x % 1, y % 1; ac, al = np.where(up, fx, fy), np.where(up, y, x); n = np.where(up, i, j + k)
    fib = np.where(up, r.noise(90, 480, .3, 1, 1 / 20), r.noise(90, 480, .3, 1 / 20, 1)); s = r.u(2 * k); run = np.where(up, (V * 7 + s[n]), (U * 7 + s[n])); node = ridge((run % 1) - .5, .012); e = np.minimum(ac, 1 - ac); bow = np.sin(np.pi * ((np.where(up, fy, fx)))) * .10
    h = .45 + np.sqrt(np.clip(e / .5, 0, 1)) * .30 + bow + node * .10 + fib * .02; gap = step(.07, .015, e); c = mix(flat((206, 160, 86)), flat((178, 130, 62)), s[n]) * (.92 + .16 * r.u(2 * k)[n])[..., None]; c = tone(c, fib * .05 - node * .22 - gap * .62); return tone(c, r.noise(2, 20, 1.1) * .06), h - gap * .35


# ------------------------------------------------------------------ plaster
@tile("culm")
def culm(r):
    """A bamboo pole as it grew: long fibres, a knot at every joint with its dark ring, straw yellow with green and sunburnt stretches."""
    at = np.array([.05, .37, .71]); d = np.stack([(V - p + .5) % 1 - .5 for p in at]); k = np.abs(d).argmin(0); d = np.take_along_axis(d, k[None], 0)[0]; k = sum((V > p).astype(int) for p in at) % 3; T = r.u((3, 3)); fib, g, f = r.noise(110, 500, .3, 1, 1 / 24), r.noise(1, 9, 1.1, 1, .35), r.noise(80, 480, .4)
    ring, groove, swell = ridge(d, .007), ridge(d + .012, .004), ridge(d, .035); c = mix(flat((206, 172, 104)), flat((150, 146, 82)), step(-.4, 2.4, g + (T[k, 0] - .5) * 1.5) * .75); c = mix(c, tone(flat((142, 96, 48)), f * .1), step(1.0, 2.4, r.noise(3, 40, 1.0, 1, .25)) * .55)
    return tone(c, fib * .06 + f * .03 - groove * .55 - ring * .10 + swell * .08), .35 + swell * .18 + ring * .32 - groove * .22 + fib * .03


@tile("qanat")
def qanat(r):
    """The cloth wall of a fair, 2.1 m square: arches, vases and borders cut from coloured cotton and sewn on."""
    X, Y, i = ((U * 3) % 1 - .5) * .7, (1 - V) * 2.1, (U * 3).astype(int) % 3; wob = r.noise(3, 14, 1.2) * .0022; X, Y = X + wob, Y + r.noise(3, 14, 1.2) * .0022; ax = np.abs(X)
    red, gold, blue, green, milk, wine = rgb(168, 34, 38), rgb(226, 142, 34), rgb(38, 74, 142), rgb(36, 104, 66), rgb(232, 220, 190), rgb(104, 22, 44)
    c = np.stack([gold, red, blue])[i].astype(np.float32); inner = np.stack([red, milk, gold])[i]; mark = np.stack([milk, red, milk])[i]; h = np.zeros((N, N), np.float32)
    def sew(d, col, up=.10):
        """d: metres to the edge of a piece of cloth, below 0 inside it."""
        nonlocal c, h
        m = step(.0018, -.0018, d); st = step(.0012, .0004, np.abs(d + .007)) * (((X + Y) * 85 % 1) < .55); c = mix(c, tone(np.broadcast_to(col, c.shape), -ridge(d, .004) * .25), m); c = mix(c, c * .62, st * .8); h = np.maximum(h, 0) + m * up - ridge(d, .003) * .06
    top = 1.20 + .26 * (1 - np.clip(ax / .262, 0, 1) ** 1.7) + .026 * np.abs(np.cos(np.pi * X / .0875)); arch = np.maximum(np.maximum(ax - .262, Y - top), .40 - Y)
    sew(arch, milk); sew(arch + .024, inner); disc = lambda x, y, R: np.hypot(X - x, Y - y) - R
    def flower(x, y, R, n, col, eye):
        a, q = np.arctan2(Y - y, X - x), np.hypot(X - x, Y - y); sew(q - R * (.72 + .28 * np.abs(np.cos(a * n / 2))), col, .06); sew(q - R * .28, eye, .05)
    def leaf(x, y, L, W, a, col): p, q = (X - x) * np.cos(a) + (Y - y) * np.sin(a), -(X - x) * np.sin(a) + (Y - y) * np.cos(a); sew(np.abs(q) - W * np.sqrt(np.clip(1 - (p / L) ** 2, 0, 1)) + step(.98, 1.05, np.abs(p) / L) * .02, col, .06)
    sew(np.maximum(ax - .0065, np.maximum(.60 - Y, Y - 1.16)), mark, .05)
    for y, L in ((.72, .085), (.86, .078), (.99, .062)):
        for sg in (-1, 1): leaf(sg * .062, y + .035, L, .021, sg * .75 if sg > 0 else np.pi - .75, mark)
    flower(0, 1.19, .088, 8, mark, np.stack([gold, gold, red])[i])
    for sg in (-1, 1): flower(sg * .15, 1.03, .042, 6, mark, np.stack([gold, gold, red])[i])
    pot = .062 * (1 - ((Y - .52) / .085) ** 2 * .55) + .018 * step(.585, .61, Y); sew(np.maximum(ax - pot, np.maximum(.445 - Y, Y - .625)), mark, .07)
    for sg in (-1, 1): flower(sg * .245, 1.555, .046, 6, milk, np.stack([red, gold, gold])[i])
    sew(np.maximum(.318 - ax, np.maximum(.33 - Y, Y - 1.66)), green); e = np.abs(((Y - .02) % .11) - .055); sew(np.maximum(np.abs(ax - .35) * 1.3 + e - .026, np.maximum(.36 - Y, Y - 1.63)), milk, .05)          # strips between the panels, with diamonds
    sew(np.maximum(.10 - Y, Y - .33), wine); e = np.abs(((X + .35) % .14) - .07); sew(np.maximum(np.abs(Y - .215) * .85 + e - .052, np.maximum(.12 - Y, Y - .31)), gold, .05); sew(np.maximum(np.abs(Y - .215) * .85 + e - .022, .14 - Y), wine, .03)
    for y0, y1, col in ((0, .10, blue), (.095, .112, milk), (.322, .340, milk), (1.655, 1.675, milk), (1.675, 1.86, milk)): sew(np.maximum(y0 - Y, Y - y1), col, .04)
    e = np.abs(((X + .35) % .0875) - .04375); sew(np.maximum(1.675 - Y, (Y - 1.675) - .165 * (1 - e / .04375)), red, .05); sew(1.86 - Y, wine); sew(np.maximum(1.855 - Y, Y - 1.878), gold, .04)
    q = np.hypot(((X + .35) % .175) - .0875, Y - 1.985); a = np.arctan2(Y - 1.985, ((X + .35) % .175) - .0875); sew(q - .058 * (.74 + .26 * np.abs(np.cos(a * 4))), gold, .06); sew(q - .018, milk, .04)
    t, w = weave(420), r.noise(2, 13, 1.3, 1, .10); sun, dust = r.noise(1, 6, 1.4), step(.42, .0, Y + r.noise(6, 60, 1.0) * .05); c = mix(c, c.mean(-1, keepdims=True) * rgb(1.04, 1, .92), np.clip(.10 + sun * .05, 0, .3)); c = tone(c, (t - .6) * .06 + w * .025 + r.noise(150, 512, .1) * .02); c = mix(c, rgb(142, 112, 78), dust * .38)
    return c, .30 + np.tanh(w * .8) * .16 + np.clip(h, -.1, .4) * .55 + t * .02


@tile("stripe")
def stripe(r):
    """Awning cloth in broad stripes, sewn from strips."""
    x = U * 6; j = x.astype(int) % 2; e = np.minimum(x % 1, 1 - x % 1) / 6; w, k = wrinkles(r), weave(360); c = np.where((j == 0)[..., None], rgb(176, 40, 36), rgb(230, 214, 178)).astype(np.float32); c = tone(c, (k - .6) * .055 + r.noise(2, 14, 1.2) * .035 - ridge(e, .0022) * .30 + r.noise(200, 512, .1) * .02); c = mix(c, rgb(150, 124, 92), step(1.0, 2.4, r.noise(2, 30, 1.1)) * .35)
    return c, .3 + w * .55 + k * .016 - ridge(e, .0028) * .10


def render(r, base, lump, grain, trowel, crack, stain, dark, wide=.9):
    g, f, s = r.noise(2, 9, 1.3), r.noise(12, 90, .9), r.noise(140, 500, .15); arc = sweeps(r); cr = cracks(r, crack, .5, wide, .32) if crack else np.zeros((N, N), np.float32)
    h = .6 + g * lump + f * lump * .5 + s * grain + arc * trowel - cr * .4; st = step(.5, 2.2, r.noise(2, 26, 1.15)); c = tone(flat(base), g * .025 + f * .022 + arc * .012 + s * grain * .7 - cr * .42); return mix(c, rgb(*dark), st * stain), h


@tile("plaster")
def plaster(r): return render(r, (214, 196, 158), .05, .012, .045, 4, .28, (178, 152, 112))
@tile("lime")
def lime(r): c, h = render(r, (196, 193, 184), .05, .016, .05, 3, .30, (164, 156, 134)); return c, h
@tile("portland")
def portland(r):
    c, h = render(r, (142, 136, 122), .05, .05, .02, 3, .5, (98, 92, 82)); soot = step(.3, 2, r.noise(3, 40, .9, 1, .4)); return tone(c, -soot * .20), h
@tile("stucco")
def stucco(r):
    c, h = render(r, (212, 196, 164), .06, .035, .035, 5, .35, (168, 156, 134)); q = r.noise(2, 70, 1.45) + r.noise(2, 5, 1.2) * .35; off = step(1.86, 1.93, q); rim = ridge(q - 1.86, .06) * (1 - off); damp = step(1.0, 2.0, q); under = tone(flat((172, 158, 134)), r.noise(60, 400, .3) * .09)
    c = mix(tone(c, -damp * .16), under, off); c = tone(c, rim * .10); return c, h - off * .30 + rim * .05


@tile("charred")
def charred(r):
    p = even(old("charred"), 160); g = p.mean(-1); big = step(66, 96, soft(g, 7)); h = .22 + big * .45 + (g - soft(g, 9)) / 255 * 1.4 + r.noise(60, 300, .5) * .03; return tone(p, r.noise(100, 480, .2) * .07), h


# ------------------------------------------------------------------ ground
@tile("asphalt")
def asphalt(r):
    pts = r.u((26000, 2)); num, d, a = cells(r, pts, 1, k=2); f = r.noise(3, 20, 1.2); n = len(pts); lv = r.u(n); grey = (.74 + lv ** 2 * .30)[num]; tint = r.pick([(84, 82, 78), (78, 79, 82), (92, 86, 76)], n); body = step(.0002, .0014, d); high = (r.u(n) * .5)[num]
    c = mix(rgb(50, 48, 46), tint[num] * grey[..., None], body * step(.25, .6, lv[num] + f * .05) * .85); cr = np.maximum(cracks(r, 5, .8, 1.7, .5), cracks(r, 9, .3, .9, .6) * .8); oil = step(1, 2.4, r.noise(2, 14, 1.2)); dust = step(.2, 2, r.noise(2, 24, 1.1)); c = tone(mix(c, rgb(96, 86, 72), dust * .26), -cr * .6 - oil * .4)
    return c, .55 + body * high * .45 + f * .06 - cr * .5 + r.noise(150, 500, 0) * .03


def earth(r, base, dark, lump=.10, stones=500, pebble=((150, 140, 122), (120, 110, 98), (168, 156, 134))):
    g, m, f, s = r.noise(2, 8, 1.3), r.noise(8, 60, 1.0), r.noise(60, 320, .6), r.noise(200, 512, 0); h = .5 + g * lump + m * lump * .55 + f * lump * .22 + s * .012; c = mix(flat(base), flat(dark), step(1.2, -1.4, g * .6 + m * .8)); c = tone(c, f * .07 + s * .06)
    if stones:
        pts = r.u((stones, 2)); size = .0022 + r.u(stones) ** 3 * .009; num, d, a = cells(r, pts, 1, r.noise(20, 90, 1) * .0012, r.noise(20, 90, 1) * .0012, 2); q = np.sqrt((a ** 2).sum(-1)) / size[num]; st = step(1.05, .85, q); c = mix(c, tone(r.pick(pebble, stones)[num], f * .06 + s * .05), st); h = np.where(st > 0, np.maximum(h, h + np.sqrt(np.clip(1 - q ** 2, 0, 1)) * size[num] * 26 * st), h); c = tone(c, -ridge(q - 1.1, .16) * .28)
    return c, h


def prints(r, n, size=.055, deep=.16):
    """Shoe prints: a sole and a heel pressed into the ground, with a small rim. Negative inside."""
    out = np.zeros((N, N), np.float32)
    for _ in range(n):
        x, y, a, s = r.u(), r.u(), r.u() * 6.28, size * (.85 + r.u() * .3); dx, dy = (U - x + .5) % 1 - .5, (V - y + .5) % 1 - .5; p, q = (dx * np.cos(a) + dy * np.sin(a)) / s, (-dx * np.sin(a) + dy * np.cos(a)) / s; m = np.minimum(np.hypot((p - .28) / 1.0, (q + .02) / .52), np.hypot((p + 1.02) / .42, q / .40)); out += -step(1.12, .88, m) * deep * (1 + .22 * np.sin(p * 17)) * (.6 + r.u() * .4) + ridge(m - 1.25, .16) * deep * .35
    return out


@tile("mud")
def mud(r): c, h = earth(r, (112, 90, 68), (80, 62, 46), .13, 260); p = prints(r, 7, .034, .2); h = h + p; return tone(c, np.clip(p, -1, 0) * .8), h


@tile("turf")
def turf(r):
    """Short grass that people walk over: blades every way, dry ones among them, earth in the gaps."""
    c, h = earth(r, (104, 82, 58), (74, 58, 42), .08, 120); c, h = c.copy(), h * .30
    for n, long, wide, col, lift in ((2600, .040, .0030, ((58, 78, 36), (70, 90, 42), (48, 66, 32), (96, 92, 52)), .16), (2600, .034, .0026, ((86, 112, 50), (102, 126, 58), (74, 98, 46), (138, 128, 74)), .34), (1300, .028, .0022, ((124, 146, 70), (140, 156, 84), (168, 154, 96)), .50)):
        s, sh, m = strokes(r, n, long, wide, 0, 3.14, col); m = m * step(-.9, .5, r.noise(3, 26, 1.0) + .35); c = mix(tone(c, -np.clip(soft(m, 3) - m, 0, 1) * .55), s, m); h = np.maximum(h, m * (lift + sh * .22))
    return tone(c, r.noise(2, 12, 1.2) * .06), h + .1


@tile("lane")
def lane(r):
    """Earth that a thousand feet have packed: pale dust, faint cart tracks, straw trodden flat, a petal and a bit of coloured paper here and there."""
    c, h = earth(r, (168, 137, 99), (138, 108, 75), .035, 420, ((168, 150, 124), (142, 124, 102), (186, 170, 146))); p = prints(r, 9, .052, .05); h = h * .8 + p; c = tone(c, np.clip(p, -1, 0) * 1.1); c = tone(c, step(.6, 2.2, r.noise(4, 40, 1.1, 1, .35)) * .10)
    s, sh, m = strokes(r, 150, .024, .0017, 0, 3.14, ((212, 184, 126), (192, 160, 100), (166, 136, 92))); c = mix(c, s, m * .8); h = h + m * .05
    pts = r.u((46, 2)); num, d, a = cells(r, pts, 1, r.noise(20, 90, 1) * .0010, r.noise(20, 90, 1) * .0010, 2); q = np.sqrt((a ** 2).sum(-1)) / (.0035 + r.u(46) * .0035)[num]; st = step(1.1, .9, q); c = mix(c, r.pick(((206, 98, 36), (222, 160, 44), (188, 48, 72), (208, 196, 168), (164, 44, 40), (90, 116, 74)), 46)[num], st * .85); return c, h + st * .04


@tile("fairground")
def fairground(r):
    c, h = earth(r, (150, 118, 86), (112, 86, 62), .08, 700); p = prints(r, 11, .062, .13); h = h + p; c = tone(c, np.clip(p, -1, 0) * .9); s, sh, m = strokes(r, 340, .036, .0024, 0, 3.14, ((206, 172, 104), (188, 150, 84), (222, 194, 132), (150, 118, 70))); sh2 = soft(m, 3); c = mix(tone(c, -np.clip(sh2 - m, 0, 1) * .5), s, m * .95); return c, h + m * (.10 + sh * .10)


def snowy(r, soften=1.0): g, m, f = r.noise(2, 6, 1.5), r.noise(6, 30, 1.2), r.noise(120, 512, .1); rip = r.noise(10, 40, .9, .45, 1); return .55 + g * .10 + m * .035 * soften + rip * .025 * soften + f * .010, f


@tile("snow")
def snow(r): h, f = snowy(r); lump = step(1.6, 2.8, r.noise(18, 90, .7)); h = h + lump * .05; c = tone(flat((226, 233, 243)), (h - .55) * .10 + f * .012); return c, h


@tile("trodden")
def trodden(r):
    h, f = snowy(r, 2.2); p = prints(r, 46, .030, .17) + prints(r, 22, .030, .10); h = h + p + r.noise(24, 120, .8) * .035; e, eh = earth(r, (120, 100, 78), (92, 74, 58), .10, 300); q = r.noise(2, 40, 1.2) - np.clip(p, -1, 0) * 1.2; thin = step(1.05, 1.9, q); slush = step(.4, 1.5, q); c = tone(flat((222, 229, 240)), np.clip(p, -1, .2) * .35 + f * .015)
    c = mix(c, rgb(182, 180, 180), slush * .5); return mix(c, e, thin * .85), mix(h, eh * .5 + .1, thin * .7)


@tile("road")
def road(r):
    wob = r.noise(1, 4, 1.4, 2.5, 1) * .020; u = (U + wob) % 1; rut = np.zeros((N, N), np.float32)
    for x0, w, k in ((.18, .050, 1), (.37, .040, .8), (.62, .052, 1), (.84, .042, .85), (.50, .022, .4)): d = np.abs((u - x0 + .5) % 1 - .5); rut -= np.exp(-(d / w) ** 2 * 1.6) * .28 * k; rut += np.exp(-((d - w * 1.6) / (w * .5)) ** 2) * .08 * k
    c, e = earth(r, (124, 104, 84), (92, 74, 58), .09, 700); h = e + rut + r.noise(6, 60, 1, 1, .3) * .035; q = r.noise(3, 70, 1.1, 1, .4) + step(-.05, .06, rut) * 1.4 - .9; s = step(.25, .8, q); sn, f = snowy(r, 1.5); c = mix(tone(c, step(-.05, -.22, rut) * -.18), tone(flat((218, 224, 234)), f * .015), s * .95); return c, h + s * .07


# ------------------------------------------------------------------ roofs, metal
@tile("slate")
def slate(r):
    num, d, lu, lv, n = rows(r, 12, [1] * 10, .5, .10, .03, r.noise(6, 40, 1) * .0010, r.noise(6, 40, 1) * .0010, .002); base = r.pick([(86, 100, 124), (74, 88, 112), (98, 110, 130), (82, 90, 104), (92, 96, 112)], n) * (.88 + r.u((n, 1)) * .24); f, g = r.noise(30, 260, .7, .6, 1), r.noise(4, 40, 1); lip = step(.90, 1.0, lv)
    h = .20 + lv * .42 + (r.u(n)[num] - .5) * .14 + f * .03 - step(.0020, .0006, d) * .30; c = tone(base[num], f * .06 + g * .05 - step(.10, .0, lv) * .45 - step(.0022, .0008, d) * .4); frost = np.clip(step(.42, .0, lv + r.noise(30, 300, .5) * .10) * step(-.6, 1.0, r.noise(4, 60, .8)) + step(1.7, 2.6, r.noise(20, 200, .4)) * .5, 0, 1); c = mix(c, rgb(206, 216, 230), frost * .5); return c, h + frost * .04


@tile("thatch")
def thatch(r):
    f, m, w = r.noise(130, 500, .25, 1, 1 / 24), r.noise(24, 130, .5, 1, 1 / 9), r.noise(2, 10, 1.2); rag = r.noise(20, 160, .7, 1, .01) * .045; v = (V * 3 + w * .03 + rag) % 1; lip = step(.80, .98, v); under = step(.0, .10, v); h = .22 + v * .42 + m * .07 + f * .055; c = tone(mix(flat((168, 136, 82)), flat((124, 104, 74)), step(-1, 1.4, m + w * .5)), f * .15 + m * .08 - (1 - under) * .55 + lip * .07); s, sh, k = strokes(r, 900, .05, .0013, 1.57, .22, ((206, 176, 114), (150, 122, 76), (110, 90, 60))); return mix(c, s, k * .75), h + k * .07


@tile("steelplate")
def steelplate(r):
    d = np.minimum(np.minimum(U % .5, .5 - U % .5), np.minimum(V % .5, .5 - V % .5)); num = (U * 2).astype(int) + (V * 2).astype(int) * 2; seam = step(.0022, .0010, d); g, f, br = r.noise(2, 12, 1.2), r.noise(20, 200, .8), r.noise(90, 480, .2, 1 / 12, 1); riv = np.zeros((N, N), np.float32); rim = np.zeros((N, N), np.float32)
    for a, b in ((U, V), (V, U)): q = np.hypot((a % .0625) - .03125, np.minimum(b % .5, .5 - b % .5) - .020); riv = np.maximum(riv, np.sqrt(np.clip(1 - (q / .0092) ** 2, 0, 1))); rim = np.maximum(rim, step(.0125, .0092, q))
    h = .50 + g * .04 + (r.u(4)[num] - .5) * .12 + br * .008 - seam * .4 + riv * .42; s, _, m = strokes(r, 170, .05, .0008, .3, .9); rust = step(1.0, 2.0, r.noise(5, 90, .9) + rim * .9 + seam * .6 + step(.02, .0, d) * .3); c = tone(flat((92, 108, 122)), g * .05 + f * .03 + br * .04); c = mix(c, rgb(168, 178, 184), m * .45); c = mix(c, rgb(118, 74, 48) * (1 + f * .14)[..., None], rust * .7); return tone(c, -seam * .6 - (rim - (riv > 0)) * .35), h - m * .03


@tile("tin")
def tin(r):
    w = .5 + .5 * np.sin(U * 2 * np.pi * 14); pts = r.u((2600, 2)); num, d, a = cells(r, pts, 1, r.noise(20, 80, 1) * .004, r.noise(20, 80, 1) * .004, 2); sp = (r.u(2600) - .5)[num]; f, g = r.noise(60, 400, .4, 1, .2), r.noise(2, 14, 1.2); q = r.noise(4, 110, .95, 1, .22) + r.noise(2, 6, 1.2, 1, .5) * .5 + (1 - w) * .35; rust = step(1.35, 2.0, q); c = tone(flat((166, 170, 170)), sp * .10 + g * .05 + f * .025)
    c = mix(c, mix(flat((150, 92, 52)), flat((104, 60, 40)), step(-1, 1, f + g)), rust * .92); c = mix(c, rgb(150, 116, 84), step(.8, 1.35, q) * (1 - rust) * .5); return c, .12 + w * .74 + g * .03 + rust * (.02 + f * .012)


# ------------------------------------------------------------------ cloth and leather
def weave(k):
    """Threads over and under, about k across. Each gets the same number of pixels: otherwise the odd thick ones line up into a false grid."""
    k = k if N / k > 8 else N / max(4, round(N / k)); a, b = np.sin(U * np.pi * k), np.sin(V * np.pi * k); up = ((U * k).astype(int) + (V * k).astype(int)) % 2; return np.where(up, np.abs(a) * (.6 + .4 * np.abs(b)), np.abs(b) * (.6 + .4 * np.abs(a)))
def wrinkles(r, k=1.0):
    """Cloth that hangs and pulls: a few long folds the same way, softer ones across."""
    a = r.noise(1, 4, 1.6); x = U + V; long = look(r.noise(2, 11, 1.1, 1, .22), U + V + a * .03, V + a * .05); cross = look(r.noise(1, 7, 1.3, .4, 1), U, V + U + a * .04); return (np.tanh(long * .8) * .20 + np.tanh(cross) * .12 + a * .05 + .5) * k


@tile("canvas")
def canvas(r):
    w, k, s = wrinkles(r), weave(340), r.noise(200, 512, .1); c = tone(flat((212, 194, 154)), (k - .6) * .055 + s * .025 + r.noise(2, 12, 1.2) * .03); h = .3 + w * .55 + k * .016; stain = step(.9, 2.2, r.noise(2, 24, 1.1)); c = mix(c, rgb(166, 140, 98), stain * .4)
    for x, y, a, b in ((.22, .30, .075, .062), (.74, .72, .06, .08)):
        dx, dy = np.abs((U - x + .5) % 1 - .5 + r.noise(4, 12, 1) * .0015), np.abs((V - y + .5) % 1 - .5 + r.noise(4, 12, 1) * .0015); d = np.maximum(dx - a, dy - b); on = step(.001, -.001, d); c = mix(c, tone(c, np.full((N, N), -.10, np.float32)) * rgb(1, .97, .90), on); run = np.where(dx - a > dy - b, V, U); st = step(.0055, .0045, np.abs(d + .004)) * (np.abs(run * 110 % 1 - .5) < .17); c = mix(c, rgb(96, 74, 52), st * .85); h = h + on * .08 + ridge(d, .002) * -.10 + st * .06
    return c, h


@tile("tarp")
def tarp(r): w, k = wrinkles(r, 1.1), weave(300); g = r.noise(2, 20, 1.1); c = tone(flat((36, 88, 164)), (k - .6) * .07 + g * .05); c = mix(c, rgb(132, 164, 200), step(1.0, 2.6, r.noise(4, 130, .8) + w * 1.2 - .5) * .35); return c, .25 + w * .65 + k * .014


def printed(a, x0, y0, w, h, nx, ny, band=30):
    """A pattern printed from one clean repeat of the painting (x0, y0, w, h in pixels), nx by ny times over the tile, so no motif breaks at an edge."""
    x, y = (U * nx % 1) * w, (V * ny % 1) * h; f, g = step(w - band, w, x)[..., None], step(h - band, h, y)[..., None]
    at = lambda i, j: np.stack([look(a[..., k], (x0 + x - i * w) / N, (y0 + y - j * h) / N) for k in range(3)], -1); return mix(mix(at(0, 0), at(1, 0), f), mix(at(0, 1), at(1, 1), f), g)


def kept(name, raise_, k, w=.16, repeat=None):
    """A painted pattern stays; the cloth or paper it is on gets its own weave, and the pattern may stand out a little."""
    def make(r):
        p = old(name); p = even(printed(soft(p, .6), *repeat) if repeat else p, 60); g = p @ rgb(.3, .5, .2); t = weave(k); f = r.noise(180, 512, .1); a = np.clip((g - np.percentile(g, 25)) / (np.percentile(g, 85) - np.percentile(g, 25) + 1), 0, 1); return tone(p, (t - .6) * w + f * .02), .45 + soft(a, 1.0) * raise_ + t * .06 + f * .01
    return make


MADE["damask"] = kept("damask", .32, 420, .05, (440, 300, 401, 646, 3, 2)); MADE["print"] = kept("print", .02, 330, .07)


@tile("velvet")
def velvet(r):
    w = r.noise(1, 3, 1.4, 1, .4) * .012; x = (U + w) * 9; f = .5 + .5 * np.cos(x * 2 * np.pi + np.sin(x * 2.1) * .6); pile = r.noise(160, 512, .1); nap = r.noise(6, 60, 1, 1, .35); c = tone(flat((142, 38, 54)), nap * .07 + pile * .05 + (f - .5) * .12); return c, .12 + f * .75 + nap * .01 + pile * .004


@tile("leather")
def leather(r):
    x, y = U * 4 + V * 4, U * 4 - V * 4; a, b = x % 1, y % 1; ex, ey = np.minimum(a, 1 - a), np.minimum(b, 1 - b); q = np.hypot(np.minimum(a, 1 - a), np.minimum(b, 1 - b)); pil = np.clip(np.sin(np.pi * a) * np.sin(np.pi * b), 0, 1) ** .42; pts = r.u((9000, 2)); num, d, _ = cells(r, pts, 1, k=2); gr = step(.0, .0032, d); fold = np.exp(-(np.minimum(ex, ey) / .035) ** 2)
    but = np.sqrt(np.clip(1 - (q / .085) ** 2, 0, 1)); wear = step(.1, 1.8, r.noise(3, 40, 1) + pil * 1.2 - .7); c = mix(flat((116, 70, 40)), flat((158, 104, 62)), wear * .8); c = tone(c, (gr - .8) * .10 - fold * .42 + r.noise(2, 12, 1.2) * .04); c = mix(c, rgb(104, 62, 36), (but > 0).astype(np.float32) * .8); h = .10 + pil * .72 + gr * .03 - fold * .05; return c, np.where(but > 0, .16 + but * .20, h)


@tile("quilt")
def quilt(r):
    k = 6; x, y = U * k, V * k; i, j = x.astype(int), y.astype(int); n = i + j * k; C = r.pick([(150, 74, 56), (92, 104, 130), (196, 176, 142), (116, 82, 64), (172, 152, 124), (120, 122, 128), (164, 92, 66), (78, 86, 108)], k * k); D = r.pick([(206, 188, 156), (96, 76, 64), (120, 126, 140)], k * k); kind = r.g.integers(0, 5, k * k)[n]; a, b = x % 1, y % 1
    pat = np.select([kind == 1, kind == 2, kind == 3], [(np.sin(a * 2 * np.pi * 9) > .3), (np.sin(a * 2 * np.pi * 6) * np.sin(b * 2 * np.pi * 6) > .25), ((a * 12 % 1 < .22) | (b * 12 % 1 < .22))], False).astype(np.float32); c = mix(C[n], D[n], pat * .55); e = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b)); t = weave(300); st = step(.013, .009, np.abs(e - .055)) * (np.where(np.minimum(a, 1 - a) < np.minimum(b, 1 - b), b, a) * 16 % 1 < .55); puff = np.clip(e / .5, 0, 1) ** .35
    h = .15 + puff * .62 + r.noise(5, 30, 1.1) * .05 + t * .03 - st * .10; c = tone(c, (t - .6) * .16 - step(.03, .0, e) * .45 + r.noise(3, 30, 1) * .04); return mix(c, rgb(214, 202, 178), st * .75), h


# ------------------------------------------------------------------ leaves
def foliage(r, n, long, greens, wide=.42):
    """Leaves lying over each other, each with its midrib and its own lean."""
    c, h = np.zeros((N, N, 3), np.float32), np.full((N, N), -1., np.float32); G = np.array(greens, np.float32)
    for i in range(n):
        L = long * N * (.55 + r.u() * .8); R0 = int(L * .62) + 3; q = np.arange(-R0, R0 + 1, dtype=np.float32); X, Y = np.meshgrid(q, q); a = r.u() * 6.28; p, s = (X * np.cos(a) + Y * np.sin(a)) / L + .5, (-X * np.sin(a) + Y * np.cos(a)) / L; w = wide * .5 * np.sin(np.pi * np.clip(p, 0, 1) ** .78) ** .85; m = (np.abs(s) < w) & (p > 0) & (p < 1)
        if not m.any(): continue
        t = np.abs(s) / np.maximum(w, 1e-3); z = r.u() ** .8 + (p - .5) * (r.u() - .4) * .35 + t * .10 * (1 if r.u() < .6 else -1) - ridge(s * L, 1.0) * .04; vein = ridge(s * L, .012 * L + .5) * .35 + (np.abs(((p + t * w * 1.4) * 8) % 1 - .5) < .07) * .13; k = G[int(r.u() * len(G))] * (.72 + r.u() * .5); col = k[None, None] * (1 + vein * .7 - t * .16 + (z - .5) * .5)[..., None]
        yi, xi = (int(r.u() * N) + q.astype(int)) % N, (int(r.u() * N) + q.astype(int)) % N; I = np.ix_(yi, xi); H = h[I]; on = m & (z > H); H[on] = z[on]; h[I] = H; K = c[I]; K[on] = col[on]; c[I] = K
    hole = h < -.5; h = np.where(hole, 0, .12 + np.clip(h, -.1, 1.2) * .74); return np.where(hole[..., None], rgb(14, 20, 10), c), h


@tile("leaves")
def leaves(r): c, h = foliage(r, 2600, .085, ((62, 104, 44), (48, 88, 38), (82, 122, 54), (40, 74, 36), (98, 128, 58))); return tone(c, (h - .6) * .9), h


@tile("hedge")
def hedge(r): c, h = foliage(r, 5200, .038, ((44, 66, 44), (36, 56, 40), (58, 78, 50), (30, 46, 34)), .55); c = tone(c, (h - .6) * .9); n = r.noise(4, 22, 1.1) + (soft(h, 5) - .6) * 3 + r.noise(30, 160, .7) * .22; s = step(.35, .62, n); f = r.noise(120, 500, .1); return mix(c, tone(flat((224, 232, 244)), f * .015), s), np.maximum(h, s * (.62 + np.clip(n, 0, 2) * .16))


# ------------------------------------------------------------------ bark
def plates(r, n, long, wild, k=3):
    """Bark splits as the trunk grows: tall plates between furrows that join and part again. Gives number, distance to the furrow, place in the plate."""
    a, b = r.noise(2, 9, 1.2), r.noise(9, 40, 1.0); return cells(r, r.u((n, 2)), long, (a * wild + b * wild * .30) / N * 15, b * wild / N * 7, k)


@tile("bark-oak")
def bark_oak(r):
    num, d, a = plates(r, 150, .13, 1.0); fib, f, g = r.noise(40, 300, .6, 1, 1 / 9), r.noise(60, 400, .5), r.noise(2, 14, 1.1); e = d + fib * .0012 + f * .0006; ridge_ = step(.0005, .012, e); T = r.u((num.max() + 1, 3)); h = .06 + ridge_ * .62 + (T[num, 0] - .5) * .16 * ridge_ + np.clip(fib, -2, 2) * .045 * ridge_ + f * .018 - step(1.5, 2.5, r.noise(14, 90, .8, 1, .5)) * .10 * ridge_
    c = mix(flat((50, 42, 35)), flat((140, 126, 108)), step(.0, .85, h)); c = c * (.86 + .28 * T[num, 1])[..., None]; c = tone(c, fib * .05 + f * .05 + g * .07); moss = step(.5, 2.2, g + r.noise(20, 160, .8) * .5) * step(.35, .7, h); c = mix(c, tone(flat((92, 102, 62)), f * .10), moss * .55); c = mix(c, tone(flat((168, 170, 156)), f * .08), step(1.5, 2.3, r.noise(8, 60, .9)) * step(.5, .8, h) * .5); return tone(c, -hollow(h, 7) * .45), h


@tile("bark-fir")
def bark_fir(r):
    num, d, a = plates(r, 360, .6, .8); f, g, w = r.noise(60, 400, .5), r.noise(2, 14, 1.1), r.noise(14, 90, .9); T = r.u((num.max() + 1, 3)); e = d + w * .0009; body = step(.0, .007, e); lift = a[..., 1] / .55 * 9 + a[..., 0] * 5 * (T[num, 2] - .5); h = .16 + body * .42 + (T[num, 0] - .5) * .26 * body + np.clip(lift, -.3, .3) * .45 * body + f * .025 + w * .03
    c = mix(flat((70, 48, 40)), r.pick([(126, 88, 70), (112, 80, 66), (140, 104, 86), (104, 82, 74)], num.max() + 1)[num], body); c = tone(c, f * .06 + g * .06 + np.clip(lift, -.3, .3) * .5); c = mix(c, tone(flat((126, 130, 112)), f * .1), step(1.0, 2.2, g + w * .4) * body * .4); return tone(c, -hollow(h, 5) * .5), h


@tile("bark-plane")
def bark_plane(r):
    # A plane tree sheds its bark in flakes: each patch is a year older, darker and higher than the next.
    h = np.full((N, N), .2, np.float32); f, g = r.noise(60, 400, .5), r.noise(2, 16, 1.1); c = tone(flat((190, 184, 158)), g * .05 + f * .025)
    for i, (k, cut, col) in enumerate(((5, .15, (166, 160, 134)), (6, .5, (140, 134, 114)), (8, .8, (120, 112, 97)), (11, 1.15, (98, 90, 80)))):
        n = r.noise(2 + i, 40 + i * 14, 1.25, 1, .72) + r.noise(30, 120, .9) * .10; m = step(cut, cut + .045, n); rim = ridge(n - cut - .03, .035); c = mix(c, tone(flat(col), f * .05 + r.noise(4, 60, .9) * .05), m); c = tone(c, -ridge(n - cut + .03, .05) * .22 + rim * .05); h = h + m * (.15 + f * .008)
    p = step(1.9, 2.7, r.noise(30, 200, .6)); return tone(c, -p * .22), h + f * .010 + g * .03 - p * .06


@tile("bark-palm")
def bark_palm(r):
    w = r.noise(1, 7, 1.3, 1, .4) * .010; n = 11; y = (V + w) * n; j = np.floor(y).astype(int) % n; fy = y % 1; T = r.u(n); fib, f, g = r.noise(60, 420, .45, 1, 1 / 14), r.noise(60, 400, .5), r.noise(2, 14, 1.1); crack = step(1.35, 2.2, r.noise(24, 120, .7, 1, 1 / 10)); ring = ridge(np.minimum(fy, 1 - fy) + fib * .012, .11); step_ = (1 - fy) * .32
    h = .24 + step_ + ring * .16 + fib * .03 + f * .015 - crack * .22 + T[j] * .05; c = tone(flat((142, 128, 108)), fib * .05 + f * .05 + g * .07 - ring * .26 + (T[j] - .5) * .16 - crack * .5); c = mix(c, tone(flat((104, 110, 84)), f * .1), step(.9, 2.2, g) * .4); return tone(c, -hollow(h, 6) * .35), h


@tile("bark-fig")
def bark_fig(r):
    flute = r.noise(3, 18, 1.0, 1, 1 / 7); fib, f, g = r.noise(40, 260, .7, 1, 1 / 6), r.noise(60, 420, .5), r.noise(2, 14, 1.1); wart = step(2.0, 2.9, r.noise(50, 200, .5, .5, 1)); wr = r.noise(18, 90, .9, 1 / 5, 1); h = .5 + flute * .13 + fib * .025 + wr * .022 + wart * .07 + f * .012; c = tone(flat((134, 122, 106)), flute * .07 + fib * .045 + f * .045 + g * .08 + wr * .025); c = mix(c, tone(flat((96, 104, 74)), f * .1), step(.6, 2.2, g - flute * .4) * .45); return tone(c, -hollow(h, 9) * .5 + wart * .08), h


# ------------------------------------------------------------------ fine grain, laid over plain colours: grey 128 leaves a colour as it is
def grey(k): return np.clip(128 * (1 + np.repeat(k[..., None], 3, -1)), 0, 255)


@tile("d-wood")
def d_wood(r): W = wood(r, "v", 1.2); k, push = knots(r, r.u((3, 2)), "v", .02); g = look(W, U + push * 1.6, V); pores = step(1.5, 2.6, r.noise(120, 460, .1, 1, 1 / 18)); return grey(g * .11 - pores * .2 - k * .35), .6 + g * .10 - pores * .35
@tile("d-metal")
def d_metal(r): b, g = r.noise(120, 500, .2, 1 / 20, 1), r.noise(2, 30, 1.1); s, _, m = strokes(r, 240, .09, .0008, .4, 3.14); dent = step(1.4, 2.6, r.noise(8, 40, 1)); return grey(g * .05 + b * .03 + m * .12), .6 + b * .06 + g * .05 - m * .22 - dent * .2
@tile("d-cloth")
def d_cloth(r): t = weave(28); y = r.noise(4, 40, .8, .1, 1) * .05 + r.noise(4, 40, .8, 1, .1) * .05; f = r.noise(80, 500, .2); return grey((t - .62) * .34 + y + f * .05), .25 + t * .55 + f * .04
@tile("d-grain")
def d_grain(r): g, f = r.noise(3, 40, 1.1), r.noise(60, 420, .5); p = step(1.9, 2.9, r.noise(50, 260, .2)); return grey(g * .035 + f * .035 - p * .12), .6 + g * .06 + f * .07 - p * .25


# ------------------------------------------------------------------ out
# How far a surface moves towards the average colour of the painted tile (the rest .8): less where the painted one held a lot of mortar, snow or shade.
MATCH = {"brick": .35, "plank": .25, "quilt": .3, "slate": .4, "steelplate": .5, "charred": 1, "leather": .5, "velvet": .5, "tarp": .5, "road": .5, "trodden": .5}
LIN = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
SRGB = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)


def forge(name):
    c, h = MADE[name](R(name)); c = LIN(np.clip(c, 0, 255) / 255).astype(np.float32); p = OLD / f"{name}.webp"
    if p.exists():
        # The light in every place was mixed for the painted tiles: keep their average colour, most of the way.
        want = LIN(np.asarray(Image.open(p).convert("RGB")).astype(np.float32) / 255).mean((0, 1)); c = c * (want / c.mean((0, 1))) ** MATCH.get(name, .8)
    lo, hi = np.percentile(h, .1), np.percentile(h, 99.9); return np.clip(SRGB(np.clip(c, 0, 1)) * 255 + .5, 0, 255).astype(np.uint8), np.clip((h - lo) / (hi - lo) * 255 + .5, 0, 255).astype(np.uint8)


def one(name):
    c, h = forge(name); (TEX / "s").mkdir(exist_ok=True)
    for im, n, q in ((Image.fromarray(c), name, 80), (Image.fromarray(h), name + "-h", 70)): im.save(TEX / f"{n}.webp", quality=q, method=6); im.resize((N // 2, N // 2), Image.BOX).save(TEX / "s" / f"{n}.webp", quality=q, method=6)
    return name, c[::2, ::2], h[::2, ::2], sum((TEX / f"{name}{e}.webp").stat().st_size for e in ("", "-h")) // 1024


def judge(name): c, h = forge(name); return name, c[::2, ::2], h[::2, ::2], 0


def sheet(got, out, cols=5, k=320):
    """The surfaces under a low lamp from the upper left, to see their relief."""
    import re
    src = (HERE.parent.parent / "src/world/tiles.ts").read_text(encoding="utf8"); size = {a: (float(b), float(d)) for a, b, d in re.findall(r'"?([\w-]+)"?: S\(([\d.]+), ([\d.]+)', src)}; from PIL import ImageDraw
    S = Image.new("RGB", (cols * k, -(-len(got) // cols) * k)); D = ImageDraw.Draw(S)
    for i, (name, c, h, kb) in enumerate(got):
        m, deep = size.get(name, (2, .01)); z = h.astype(np.float32) / 255 * deep / m * h.shape[0]; gx, gy = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / 2, (np.roll(z, -1, 0) - np.roll(z, 1, 0)) / 2; n = np.stack([-gx, gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array([-.55, .55, .63]); L /= np.linalg.norm(L)
        l = LIN(c / 255.) * (np.clip(n @ L, 0, 1) * 1.35 + .22)[..., None]; im = Image.fromarray((SRGB(np.clip(l, 0, 1)) * 255).astype(np.uint8)).resize((k - 4, k - 4), Image.LANCZOS); S.paste(im, ((i % cols) * k, i // cols * k)); D.text(((i % cols) * k + 6, i // cols * k + 4), f"{name} {kb} KB", fill=(255, 70, 70))
    out.parent.mkdir(parents=True, exist_ok=True); S.save(out, quality=88)


if __name__ == "__main__":
    from multiprocessing import Pool
    a = sys.argv[1:]; only = a[:1] == ["sheet"]; a = a[1:] if only else a; names = list(MADE) if a in ([], ["all"]) else a
    with Pool(min(6, len(names))) as p: got = p.map(judge if only else one, names, chunksize=1)
    sheet(got, HERE.parent.parent.parent / "tools/scratch/3d/look/forge.jpg"); print(len(got), "surfaces,", sum(g[3] for g in got), "KB")
