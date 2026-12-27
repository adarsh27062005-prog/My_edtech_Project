"""
Draws the leaves, twigs, needles and blades that the plants (plants.py) are dressed with: cut-out pictures, stem at the
bottom, growing upwards. Everything is placed by rule; nothing is downloaded and no AI is used.

    python sprigs.py all | <names>     writes public/game/3d/tex/leaf-<name>.webp
    python sprigs.py sheet             a picture to judge them by (tools/scratch/3d/look/sprigs.jpg)
"""
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

HERE = Path(__file__).parent
TEX = HERE.parent.parent / "public/game/3d/tex"
W, H, K = 512, 640, 2          # size on the graphics card (Pics in tiles.ts), drawn K times larger
DRAW = {}


def sprig(f): DRAW[f.__name__] = f; return f


class Sheet:
    def __init__(self, name):
        self.r = np.random.default_rng(sum(ord(c) * 131 ** i for i, c in enumerate(name)) % 2 ** 32); self.w, self.h = W * K, H * K; self.c = np.zeros((self.h, self.w, 3), np.float32); self.a = np.zeros((self.h, self.w), np.float32)

    def over(self, x0, y0, col, m):
        """Lay a small painted piece over what is there. x0, y0 = its corner in the picture."""
        h, w = m.shape; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(self.w, x0 + w), min(self.h, y0 + h)
        if X1 <= X0 or Y1 <= Y0: return
        q = (slice(Y0 - y0, Y1 - y0), slice(X0 - x0, X1 - x0)); p = (slice(Y0, Y1), slice(X0, X1)); m, col = m[q], col[q]; a = self.a[p]; na = m + a * (1 - m); self.c[p] = np.where(na[..., None] > 1e-4, (col * m[..., None] + self.c[p] * (a * (1 - m))[..., None]) / np.maximum(na, 1e-4)[..., None], self.c[p]); self.a[p] = na

    def leaf(self, x, y, ang, L, wide, col, shape=.8, fold=.16, veins=5, tip=1.0, light=0.0, edge=None, vein=.35, curl=0.0):
        """One leaf from its foot at x, y (units of the picture's width, y up from the bottom); ang 0 = up, turning right."""
        L, S = L * self.w, wide * self.w * .5; X, Y = x * self.w, self.h - y * self.w; R = int(L * 1.08 + S + 3); q = np.arange(-R, R + 1, dtype=np.float32); gx, gy = np.meshgrid(q, q); s, c = np.sin(ang), np.cos(ang); t = (gx * s - gy * c) / L; u = gx * c + gy * s; u = u - curl * L * t * t
        T = np.clip(t, 0, 1); w = S * np.maximum(np.sin(np.pi * T ** shape), 0) ** tip; d = w - np.abs(u); m = np.clip(d + .5, 0, 1) * (t > 0) * (t < 1)
        ys, xs = np.nonzero(m > 0)
        if not len(ys): return
        b = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)); m, T, u, w = m[b], T[b], u[b], w[b]; n = np.abs(u) / np.maximum(w, 1); side = np.tanh(u / 2.0) * fold; rib = np.exp(-(u / max(1.2, L * .010)) ** 2) * vein * (1 - T * .5)
        v = 0 if not veins else (np.abs(((T + n * .16) * veins * 1.0) % 1 - .5) < .055) * .12 * (n < .92); k = 1 + side + light + v - n * .10; cc = np.array(col, np.float32)[None, None] * k[..., None]; cc = cc + rib[..., None] * np.array((60, 62, 34), np.float32)
        if edge is not None: e = np.clip(1 - (w - np.abs(u)) / max(2, S * .22), 0, 1); cc = cc * (1 - e[..., None]) + np.array(edge, np.float32) * e[..., None]
        self.over(int(X) - R + b[1].start, int(Y) - R + b[0].start, np.clip(cc, 0, 255), m)

    def stem(self, pts, w0, w1, col, light=.35, snow=0.0, snowy=(228, 236, 247)):
        """A round twig through the points, thinner towards its end, lit from above."""
        P = np.array(pts, np.float32); P = np.stack([P[:, 0] * self.w, self.h - P[:, 1] * self.w], -1); n = len(P); x0, y0 = np.floor(P.min(0) - 12 - w0 * self.w).astype(int); x1, y1 = np.ceil(P.max(0) + 12 + w0 * self.w).astype(int); hh, ww = y1 - y0, x1 - x0
        if hh < 1 or ww < 1 or hh > 4000 or ww > 4000: return
        def layer(off, k):
            m = np.zeros((hh, ww), np.uint8)
            for i in range(n - 1): t = i / max(1, n - 1); w = (w0 + (w1 - w0) * t) * self.w * k; a, b = P[i] - (x0, y0) + off(w), P[i + 1] - (x0, y0) + off(w); cv2.line(m, tuple(np.round(a * 16).astype(int).tolist()), tuple(np.round(b * 16).astype(int).tolist()), 255, max(1, int(round(w))), cv2.LINE_AA, 4)
            return m.astype(np.float32) / 255
        c = np.broadcast_to(np.array(col, np.float32), (hh, ww, 3)); self.over(x0, y0, c * .55, layer(lambda w: np.zeros(2), 1)); self.over(x0, y0, np.clip(c * (1 + light), 0, 255), layer(lambda w: np.array((-w * .12, -w * .16)), .55) * .85)
        if snow > 0:
            d = P[-1] - P[0]; flat = abs(d[0]) / (np.hypot(*d) + 1e-6)
            if flat > .25: self.over(x0, y0, np.broadcast_to(np.array(snowy, np.float32), (hh, ww, 3)), layer(lambda w: np.array((0, -w * .45 - 1.2)), .75) * min(1, flat * 1.4) * snow)

    def done(self):
        """Colours run on behind the holes, so no dark rim shows where the picture is cut."""
        a, c = self.a, self.c; f = a[..., None]; big = c * f; w = a.copy(); got = c.copy()
        for s in (2, 5, 14, 40, 120): b = cv2.GaussianBlur(big, (0, 0), s); q = cv2.GaussianBlur(w, (0, 0), s)[..., None]; got = np.where((a < .5)[..., None] & (q > .02) & (got.sum(-1, keepdims=True) < 1), b / np.maximum(q, 1e-3), got)
        got = np.where(f > .02, c, got); s = lambda i: cv2.resize(i, (W, H), interpolation=cv2.INTER_AREA); A = s(a); C = s(got * np.maximum(f, .02)) / np.maximum(s(np.maximum(a, .02)), 1e-3)[..., None]; return np.clip(np.dstack([C, A * 255]), 0, 255).astype(np.uint8)


def bend(x, y, a, L, k=.0, n=8, wob=None):
    """Points of a stem that starts at x, y in direction a and bends by k."""
    P = [(x, y)]
    for i in range(n): a += k / n + (0 if wob is None else wob.normal() * .10); x += np.sin(a) * L / n; y += np.cos(a) * L / n; P.append((x, y))
    return P, a


def twigs(s, snow, col=(92, 78, 66), n=17, fine=3):
    r = s.r
    def grow(x, y, a, L, w, deep):
        P, e = bend(x, y, a, L, r.normal() * (.12 if deep == fine else .5), 10, r if deep < fine else None); s.stem(P, w, w * .45, col, snow=snow)
        if deep == 0: return
        m = max(2, int((n if deep == fine else 6) * (.8 + r.random() * .4)))
        for i in range(m): t = (i + .6 + r.random() * .5) / (m + .3); t = min(t, .97); k = t * (len(P) - 1); j = int(k); f = k - j; q = min(j + 1, len(P) - 1); px, py = P[j][0] * (1 - f) + P[q][0] * f, P[j][1] * (1 - f) + P[q][1] * f; side = 1 if i % 2 else -1; grow(px, py, a + (e - a) * t + side * (.95 - t * .45 + r.normal() * .16), L * (.42 if deep == fine else .40) * (1.12 - t * .55) * (.8 + r.random() * .4), w * .52, deep - 1)
    grow(.5, -.01, 0, 1.14, .0125, fine)


@sprig
def twig(s): twigs(s, 0)
@sprig
def twig_snow(s): twigs(s, .95)


@sprig
def fir(s, snow=0):
    r = s.r
    def needles(P, L, dens, dark):
        P = np.array(P)
        for i in range(len(P) - 1):
            a = P[i]; b = P[i + 1]; d = b - a; seg = np.hypot(*d); base = np.arctan2(d[0], d[1])
            for k in range(int(seg * dens)):
                t = r.random(); p = a + d * t; side = 1 if r.random() < .5 else -1; an = base + side * (.62 + r.normal() * .22); l = L * (.7 + r.random() * .5); c = np.array([(38, 62, 46), (52, 80, 54), (30, 50, 40), (70, 98, 62)][r.integers(4)], np.float32) * (dark + r.random() * .25)
                q = (p + np.array((np.sin(an), np.cos(an))) * l) * s.w; p0 = p * s.w; cv2.line(LC, (int(p0[0] * 16), int((s.h - p0[1]) * 16)), (int(q[0] * 16), int((s.h - q[1]) * 16)), tuple(float(v) for v in c), 2, cv2.LINE_AA, 4); cv2.line(LA, (int(p0[0] * 16), int((s.h - p0[1]) * 16)), (int(q[0] * 16), int((s.h - q[1]) * 16)), 255, 2, cv2.LINE_AA, 4)
    main, _ = bend(.5, -.01, 0, 1.2, r.normal() * .1, 12); jobs = []
    for i in range(1, 19):
        t = i / 19.5; side = 1 if i % 2 else -1; p = np.array(main[int(t * 12)]) * (1 - (t * 12) % 1) + np.array(main[min(12, int(t * 12) + 1)]) * ((t * 12) % 1); L = (.49 * (1 - t) ** .75 + .07) * (.80 + .32 * r.random()); Q, _ = bend(p[0], p[1], side * (.95 - t * .25 + r.normal() * .05), L, -side * .45, 8); jobs.append((Q, L))
        for j in range(1, max(2, int(L * 15))): f = j / max(2, int(L * 15)); q = np.array(Q[int(f * 8)]); S2 = L * .34 * (1 - f * .6); jobs.append((bend(q[0], q[1], side * (.95 - t * .25) + (1 if j % 2 else -1) * .75, S2, 0, 4)[0], S2))
    for layer, dark in ((0, .55), (1, .95)):
        LC, LA = np.zeros((s.h, s.w, 3), np.float32), np.zeros((s.h, s.w), np.uint8)
        for Q, L in jobs + [(main, 1)]: s.stem(Q, .006 if L < 1 else .012, .003, (84, 62, 46)) if layer else None; needles(Q, .025 if L < 1 else .034, 300 if layer else 220, dark)
        s.over(0, 0, LC, LA.astype(np.float32) / 255)
    if snow:
        # Snow lies along the boughs in small pillows, thicker near the middle; the needle tips stay free.
        im = np.zeros((s.h, s.w), np.uint8)
        for Q, L in jobs + [(main, 1)]:
            Q = np.array(Q); m = len(Q) - (1 if L < 1 else 2)
            for i in range(1, m):
                if r.random() > snow * (1.15 - .5 * i / m): continue
                for k in range(3): t = r.random(); p = Q[i - 1] * (1 - t) + Q[i] * t; d = Q[i] - Q[i - 1]; an = np.degrees(np.arctan2(-d[1], d[0])); f = 1 - .5 * i / m; cv2.ellipse(im, (int((p[0] + r.normal() * .004) * s.w), int(s.h - (p[1] + .004) * s.w)), (int((.015 + r.random() * .017) * f * s.w), int((.0085 + r.random() * .0095) * f * s.w)), an, 0, 360, 255, -1, cv2.LINE_AA)
        frost = cv2.GaussianBlur(r.normal(size=im.shape).astype(np.float32), (0, 0), 14) * 14; s.over(0, 0, np.broadcast_to(np.array((196, 210, 228), np.float32), (*im.shape, 3)), s.a * np.clip(.34 + frost * .30, .06, .72)); g = cv2.GaussianBlur(im.astype(np.float32) / 255, (0, 0), 3.4); m = np.clip((g - .30) * 3.6, 0, 1); q = cv2.GaussianBlur(g, (0, 0), 4); shade = q - np.roll(q, (6, 4), (0, 1)); grain = 1 + cv2.GaussianBlur(r.normal(size=g.shape).astype(np.float32), (0, 0), 1.6) * .10; s.over(0, 0, np.clip(np.array((206, 219, 238), np.float32) * ((1 - np.clip(shade, -.12, .4) * 1.1) * grain)[..., None], 0, 255), m * .96)
@sprig
def fir_snow(s): fir(s, .86)


@sprig
def rain(s):
    r = s.r; G = [(70, 104, 44), (86, 122, 50), (56, 88, 40), (104, 138, 60)]
    def pinna(x, y, a, L, dark):
        P, _ = bend(x, y, a, L, r.normal() * .4, 8); s.stem(P, .004, .002, (110, 104, 60)); m = int(L * 34)
        for i in range(m):
            t = (i + .7) / m; k = t * 8; j = int(min(k, 7)); f = k - j; px, py = P[j][0] * (1 - f) + P[j + 1][0] * f, P[j][1] * (1 - f) + P[j + 1][1] * f; g = np.array(G[r.integers(4)]) * (dark + r.random() * .22)
            for side in (1, -1): s.leaf(px, py, a + side * (1.05 + r.normal() * .10), .072 * (.7 + .6 * np.sin(np.pi * min(1, t * .9 + .1))), .036, g, .75, .13, 0, .8, vein=.2)
    for dark, n in ((.52, 9), (.82, 8), (1.0, 7)):
        for i in range(n): t = r.random(); a = r.normal() * .9; pinna(.5 + r.normal() * .10, .10 + t * .72, a + (.5 - r.random()) * .8, .42 - t * .10, dark)


def broad(s, G, L, wide, n, veins=7, shape=.82, spread=1.15, edge=None, loose=(.06, .13, .80)):
    r = s.r
    for dark, m in ((.46, n), (.74, n), (1.0, n)):
        for i in range(m): t = (i + r.random()) / m; a = (1 if i % 2 else -1) * (.25 + r.random() * spread); x, y = .5 + r.normal() * loose[0] + np.sin(a) * loose[1] * r.random(), .06 + t * loose[2]; g = np.array(G[r.integers(len(G))]) * (dark + r.random() * .24); s.leaf(x, y, a, L * (.7 + r.random() * .5), wide * (.8 + r.random() * .4), g, shape, .15, veins, .9, edge=edge, curl=r.normal() * .10)
@sprig
def banyan(s): broad(s, [(46, 82, 36), (60, 98, 42), (38, 68, 34), (78, 114, 52)], .215, .112, 15, 7, loose=(.10, .36, .94))
@sprig
def bush(s): broad(s, [(52, 92, 40), (66, 108, 46), (42, 76, 36), (88, 126, 54)], .25, .13, 20, 6)


@sprig
def palm(s):
    # One side of a frond: its rib runs up the left edge, the leaflets lean towards the tip.
    r = s.r; m = 46; s.stem([(.006, -.02), (.006, 1.27)], .022, .008, (150, 136, 74))
    for layer, dark in ((0, .62), (1, 1.0)):
        for i in range(m): t = (i + .5 * layer + r.random() * .3) / m; y = t * 1.22; L = .97 * np.sin(np.pi * (.10 + .84 * t) ** .72) ** .75; a = 1.30 - t * .72 + r.normal() * .035; g = np.array([(74, 108, 44), (92, 126, 50), (60, 92, 40)][r.integers(3)]) * (dark + r.random() * .2); s.leaf(.008, y, a, max(.08, L) * (.92 + r.random() * .12), .040, g, .42, .26, 0, .75, vein=.55, curl=.05 + r.random() * .10)


@sprig
def areca(s):
    r = s.r; m = 26; s.stem([(.006, -.02), (.006, 1.27)], .014, .005, (170, 160, 80))
    for i in range(m): t = (i + r.random() * .3) / m; y = .06 + t * 1.14; L = .93 * np.sin(np.pi * (.12 + .82 * t) ** .75) ** .8; a = 1.12 - t * .70 + r.normal() * .04; g = np.array([(66, 104, 46), (84, 124, 54), (52, 86, 40)][r.integers(3)]) * (.85 + r.random() * .3); s.leaf(.008, y, a, max(.08, L), .062, g, .5, .22, 0, .8, vein=.5, curl=.06 + r.random() * .10)


@sprig
def boug(s):
    r = s.r; P, _ = bend(.5, -.01, 0, 1.12, r.normal() * .4, 10, r); s.stem(P, .012, .005, (106, 84, 60)); M = [(206, 40, 112), (226, 62, 134), (184, 28, 98), (236, 92, 154)]
    for dark, n in ((.5, 26), (.8, 26), (1.0, 24)):
        for i in range(n):
            t = r.random(); q = P[int(t * 10)]; x, y = q[0] + r.normal() * .17 * (1.05 - t * .5), q[1] + r.normal() * .09
            if r.random() < .30: s.leaf(x, y, r.random() * 6.28, .11, .07, np.array([(62, 98, 44), (80, 116, 52)][r.integers(2)]) * dark, .8, .14, 5, .9); continue
            a = r.random() * 6.28; c = np.array(M[r.integers(4)]) * (dark + r.random() * .14)
            for k in range(3): s.leaf(x, y, a + k * 2.094 + r.normal() * .12, .088 * (.85 + r.random() * .3), .082, c * (1 - .07 * k), .72, .10, 5, .8, vein=.12)
            if dark > .7: s.leaf(x, y, a + .5, .024, .012, (240, 234, 200), .8, 0, 0); s.leaf(x, y, a + 2.6, .024, .012, (240, 234, 200), .8, 0, 0)


def blades(s, n, G, tall=1.12, wide=.028, lean=.42, heads=0, foot=.13, low=.45):
    r = s.r
    for dark, m in ((.45, n), (.75, n), (1.0, n)):
        for i in range(m):
            x = .5 + np.clip(r.normal(), -2, 2) * foot; a = (x - .5) * .21 / foot + r.normal() * lean * .5; L = tall * (low + (1 - low) * r.random()) * (.9 if dark < .6 else 1); k = r.normal() * .7 + (x - .5) * 2; P, e = bend(x, -.01, a, L, k, 12); g = np.array(G[r.integers(len(G))]) * (dark + r.random() * .22); P = np.array(P); T = np.gradient(P, axis=0); N = np.stack([T[:, 1], -T[:, 0]], -1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; w = wide * .5 * (1 - np.linspace(0, 1, len(P)) ** 1.8)[:, None] + .0012
            for (A, B, f) in ((P - N * w, P, .86), (P, P + N * w, 1.08)):
                q = np.concatenate([A, B[::-1]]); q = np.stack([q[:, 0] * s.w, s.h - q[:, 1] * s.w], -1); lo = np.floor(q.min(0)).astype(int) - 2; hi = np.ceil(q.max(0)).astype(int) + 2; M = np.zeros((hi[1] - lo[1], hi[0] - lo[0]), np.uint8); cv2.fillPoly(M, [np.round((q - lo) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); yy = np.linspace(1.15, .75, M.shape[0], dtype=np.float32)[:, None, None]; s.over(lo[0], lo[1], np.clip(np.broadcast_to(np.array(g * f, np.float32), (*M.shape, 3)) * yy, 0, 255), M.astype(np.float32) / 255)
            if heads and r.random() < heads:
                for j in range(26): t = .72 + .28 * r.random(); p = P[int(t * (len(P) - 1))]; s.leaf(p[0] + r.normal() * .004, p[1], e + r.normal() * .4, .032, .0085, np.array((196, 168, 112)) * (dark * .8 + r.random() * .3), .8, .1, 0, .8, vein=.1)
@sprig
def grass(s): blades(s, 40, [(70, 98, 42), (86, 112, 48), (56, 82, 38), (112, 124, 60), (130, 126, 72)], 1.12, .015, .40, 0, .11)
@sprig
def dry(s): blades(s, 9, [(164, 138, 88), (186, 160, 106), (138, 112, 72), (150, 130, 92)], 1.16, .0070, .24, .45, .085, .55)


@sprig
def weed(s):
    r = s.r; broad(s, [(76, 112, 46), (92, 126, 54), (60, 94, 42)], .42, .115, 7, 6, .62, 1.0)
    for i in range(4): a = r.normal() * .28; P, e = bend(.5 + r.normal() * .04, .1, a, .75 + r.random() * .3, r.normal() * .4, 8); s.stem(P, .008, .004, (112, 126, 62)); [s.leaf(P[-1][0], P[-1][1], k * .52 + r.random() * .2, .055, .020, (226, 190, 58), .8, .08, 0) for k in range(12)]


@sprig
def ivy(s):
    r = s.r; P, _ = bend(.5, -.01, 0, 1.2, r.normal() * .5, 10, r); s.stem(P, .012, .006, (92, 74, 54))
    for dark, n in ((.45, 26), (.75, 26), (1.0, 24)):
        for i in range(n):
            t = (i + r.random()) / n; q = P[int(t * 10)]; x, y = q[0] + r.normal() * .15, q[1] + r.normal() * .05; a = r.normal() * 1.1; c = np.array([(40, 66, 38), (52, 80, 42), (34, 56, 36), (76, 74, 44)][r.integers(4)]) * (dark + r.random() * .2); L = .105 * (.8 + r.random() * .5)
            for k, l in ((-1.35, .62), (1.35, .62), (-.68, .85), (.68, .85), (0, 1.1)): s.leaf(x, y, a + k, L * l, L * .62, c, .62, .10, 0, .8, vein=.42)


@sprig
def fallen(s):
    # Four leaves of a plane tree, one in each quarter of the picture.
    r = s.r
    for q, col in enumerate(((150, 104, 46), (122, 78, 40), (172, 132, 58), (98, 70, 44))):
        x, y = .25 + .5 * (q % 2), .20 + .62 * (q // 2); a = r.normal() * .25; col = np.array(col, np.float32); s.stem([(x, y - .10), (x + .01, y)], .006, .005, (110, 78, 44))
        for k, l, w in ((-1.45, .20, .13), (1.45, .20, .13), (-.74, .29, .17), (.74, .29, .17), (0, .36, .19)):
            s.leaf(x, y, a + k, l, w, col * (.92 + r.random() * .16), .60, .12, 5, .75, edge=col * .62, vein=.5)
            for sd in (-1, 1): s.leaf(x + np.sin(a + k) * l * .42, y + np.cos(a + k) * l * .42, a + k + sd * .62, l * .40, w * .36, col * .95, .6, .10, 0, .8, vein=.3)


def one(name):
    s = Sheet(name); DRAW[name](s); return s.done()


if __name__ == "__main__":
    a = sys.argv[1:] or ["sheet"]; names = list(DRAW) if a[0] in ("all", "sheet") else a; from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex: got = dict(zip(names, ex.map(one, names)))
    if a[0] == "sheet":
        n = 7; Q = Image.new("RGB", (n * 256, (len(names) + n - 1) // n * 320), (96, 110, 134))
        for i, k in enumerate(names): im = Image.fromarray(got[k]).resize((256, 320), Image.LANCZOS); Q.paste(im, (i % n * 256, i // n * 320), im)
        Q.save(HERE.parent.parent.parent / "tools/scratch/3d/look/sprigs.jpg", quality=92)
    else:
        for k in names: f = TEX / f"leaf-{k.replace('_', '-')}.webp"; Image.fromarray(got[k]).save(f, quality=86, method=6, exact=False); print(f.name, f.stat().st_size // 1024, "KB")
