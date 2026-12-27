"""
Grows the plants of the world by rule: trees whose branches reach for free space, firs, palms, a banyan with hanging roots,
creepers, potted palms, grass. Each comes twice: near (seen close up) and far.

    python plants.py all | <names>

Writes public/game/3d/plants/<name>.plant for the game (src/world/plants.ts) and tools/scratch/3d/plants/<name>.npz for the
light bake (kit.py). Barks come from forge.py, leaves from sprigs.py. Metres, y up, foot of the trunk at 0, 0, 0.
"""
import gzip, json, math, struct, sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "public/game/3d/plants"
WORK = HERE.parent.parent.parent / "tools/scratch/3d/plants"
BARK = {"bark-oak": 1.1, "bark-fir": .8, "bark-plane": 1.7, "bark-palm": 1.1, "bark-fig": 1.5}       # metres one tile covers
GROW = {}
def plant(f): GROW[f.__name__] = f; return f
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
lerp = lambda a, b, t: a + (b - a) * t
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Model:
    def __init__(self, seed): self.r = np.random.default_rng(seed); self.p, self.n, self.uv, self.t, self.m, self.x, self.mats, self.count, self.sprays = [], [], [], [], [], [], [], 0, []

    def add(self, p, n, uv, t, mat, flex, phase, age=0., ao=1.):
        """x: how far the wind moves a corner, its own beat, how withered it is, how much light reaches it."""
        if mat not in self.mats: self.mats.append(mat)
        k = len(p); f = lambda v: np.broadcast_to(np.asarray(v, np.float32), (k,)); self.p.append(np.asarray(p, np.float32)); self.n.append(np.asarray(n, np.float32)); self.uv.append(np.asarray(uv, np.float32)); self.t.append(np.asarray(t, np.int64) + self.count); self.m.append(np.full(len(t), self.mats.index(mat))); self.x.append(np.stack([f(flex), f(phase), f(age), f(ao)], -1)); self.count += k

    def tube(self, P, R, sides, mat, flex=(0, 0), phase=0., age=0., flare=0., lobes=5, cap=False, v0=None):
        P, R = np.asarray(P, float), np.asarray(R, float); n = len(P); T = unit(np.gradient(P, axis=0)); a = unit(np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < .9 else (1, 0, 0))); A = [a]
        for i in range(1, n): a = a - T[i] * np.dot(a, T[i]); a = unit(a); A.append(a)
        A = np.array(A); B = np.cross(T, A); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; size = BARK.get(mat, 1.); wrap = max(1, round(2 * math.pi * R[:max(1, n // 2)].mean() / size)); k = np.linspace(0, 1, sides + 1) * 2 * math.pi; ph = self.r.random() * 6.28
        c, s = np.cos(k), np.sin(k); d = A[:, None] * c[None, :, None] + B[:, None] * s[None, :, None]; r = np.repeat(R[:, None], sides + 1, 1)
        if flare: r = r * (1 + flare * np.exp(-np.maximum(P[:, 1], 0) / .28)[:, None] * (.55 + .45 * np.cos(k * lobes + ph))[None] + flare * .10 * np.exp(-np.maximum(P[:, 1], 0) / 1.4)[:, None] * np.cos(k * lobes + ph)[None])
        p = P[:, None] + d * r[..., None]; slope = np.gradient(R, np.maximum(L, np.arange(n) * 1e-6)) if n > 2 else np.zeros(n); nor = unit(d - T[:, None] * np.clip(slope, -1, 1)[:, None, None]); uv = np.stack(np.broadcast_arrays(k[None] / (2 * math.pi) * wrap, ((v0 if v0 is not None else self.r.random()) + L / size)[:, None]), -1)
        i = np.arange(n - 1)[:, None] * (sides + 1) + np.arange(sides)[None]; q = np.stack([i, i + 1, i + sides + 2, i + sides + 1], -1).reshape(-1, 4); t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); f = np.repeat(np.linspace(flex[0], flex[1], n), sides + 1); self.add(p.reshape(-1, 3), nor.reshape(-1, 3), uv.reshape(-1, 2), t, mat, f, phase, age)
        if cap: e = p[-1, :sides]; c0 = P[-1] + T[-1] * R[-1] * .4; self.add(np.vstack([e, c0]), np.vstack([nor[-1, :sides], T[-1]]), np.vstack([uv[-1, :sides], uv[-1, 0]]), [(j, (j + 1) % sides, sides) for j in range(sides)], mat, flex[1], phase, age)

    def card(self, at, way, side, L, W, mat, flex=(0, 1), phase=0., bend=0., fold=0., segs=1, age=0., half=0, box=(0, 0, 1, 1), nor=None, ao=1.):
        """A cut-out picture growing from `at` in direction `way`. bend: sinks towards its end; fold: both halves hang; half: 1 or -1 only one side of a frond."""
        at, way, side = np.asarray(at, float), unit(np.asarray(way, float)), np.asarray(side, float); side = unit(side - way * np.dot(side, way)); up = np.cross(side, way); up = up if up[1] >= 0 else -up; V = np.linspace(0, 1, segs + 1); P, a, q = [], 0., at.copy()
        dirs = []
        for i in range(segs + 1):
            d = unit(way * math.cos(a) + np.array((0, -1, 0)) * math.sin(a)); dirs.append(d); P.append(q.copy()); q = q + d * L / segs; a += bend / segs
        P, D = np.array(P), np.array(dirs); cols = (0., 1.) if half else ((-1., 0., 1.) if fold else (-1., 1.)); p, n, uv = [], [], []
        for j, c in enumerate(cols):
            s = c * (half or 1); off = side * s * W * (1 if half else .5) * math.cos(fold) - up * abs(s) * W * (1 if half else .5) * math.sin(fold); p.append(P + off); u = c if half else (c + 1) / 2; uv.append(np.stack([np.full(segs + 1, lerp(box[0], box[2], u)), lerp(box[1], box[3], V)], -1)); nn = unit(np.cross(side, D)); nn = np.where((nn @ up)[:, None] < 0, -nn, nn); n.append(unit(nn + side * s * math.sin(fold)) if nor is None else np.broadcast_to(unit(np.asarray(nor, float)), P.shape))
        p, n, uv = np.concatenate(p), np.concatenate(n), np.concatenate(uv); m = segs + 1; t = []
        for j in range(len(cols) - 1):
            for i in range(segs): a_, b_, c_, d_ = j * m + i, (j + 1) * m + i, (j + 1) * m + i + 1, j * m + i + 1; t += [(a_, b_, c_), (a_, c_, d_)]
        self.add(p, n, uv, t, mat, np.tile(np.linspace(flex[0], flex[1], m), len(cols)), phase, age, ao); self.sprays.append((*(P.mean(0)), L * W))

    # ---------------------------------------------------- finishing
    def shade(self, dense=1.0, lift=.35):
        """How much of the sky every corner sees through the leaves, and which way it is brightest there: leaves lean that way, so a crown looks round."""
        p, n, x, t, m = self.arrays()[:5]; S = np.array(self.sprays) if self.sprays else np.zeros((0, 4)); leaf = np.zeros(len(p), bool)
        for i, k in enumerate(self.mats):
            if k.startswith("leaf"): leaf[t[m == i].ravel()] = True
        if len(S) < 30: return p, n, x, leaf
        lo, hi = S[:, :3].min(0) - .6, S[:, :3].max(0) + .6; g = 26; cell = (hi - lo) / g; G = np.zeros((g, g, g), np.float32); I = np.clip(((S[:, :3] - lo) / cell).astype(int), 0, g - 1); np.add.at(G, tuple(I.T), S[:, 3] * .42); from scipy.ndimage import gaussian_filter
        G = gaussian_filter(G, 1.0) / (cell.prod()) * dense; N = 26; k = np.arange(N) + .5; y = 1 - 2 * k / N * .80; ph = k * 2.39996; d = np.stack([np.cos(ph) * np.sqrt(1 - y * y), y, np.sin(ph) * np.sqrt(1 - y * y)], -1); w = .45 + .55 * np.maximum(0, y); st = cell.mean() * 1.1; O = np.zeros((len(p), N), np.float32)
        for j in range(N):
            for i in range(1, 15): q = ((p + d[j] * st * (i - .3) - lo) / cell).astype(int); ok = ((q >= 0) & (q < g)).all(1); O[ok, j] += G[tuple(q[ok].T)] * st
        T = np.exp(-O * .9); ao = (T * w).sum(1) / w.sum(); bent = unit((T[..., None] * d[None] * w[None, :, None]).sum(1) + (0, .02, 0)); x[:, 3] *= np.clip(lift + (1 - lift) * ao / np.percentile(ao, 97), 0, 1); s = np.sign((n * bent).sum(1, keepdims=True)); s[s == 0] = 1; n = np.where(leaf[:, None], unit(bent * .72 + n * s * .28), n); return p, n, x, leaf

    def arrays(self): return np.concatenate(self.p), np.concatenate(self.n), np.concatenate(self.x), np.concatenate(self.t), np.concatenate(self.m), np.concatenate(self.uv)


# ------------------------------------------------------------------ trees that grow
def reach(r, start, pts, D, di, dk, steps=160, wild=.12, pull=(0, .04, 0)):
    """Branches grow towards free points of air until the crown is full. Gives nodes and each node's parent."""
    P = [np.asarray(q, float) for q in start]; par = [-1] + list(range(len(P) - 1)); kids = np.zeros(len(P), int); alive = np.asarray(pts, float)
    for _ in range(steps):
        if len(alive) < 6: break
        A = np.array(P); d, i = cKDTree(A).query(alive); near = d < di
        if not near.any(): di *= 1.3; continue
        S = np.zeros_like(A); C = np.zeros(len(A)); np.add.at(S, i[near], unit(alive[near] - A[i[near]])); np.add.at(C, i[near], 1); G = np.nonzero((C > 0) & (kids < 4))[0]
        if not len(G): break
        q = A[G] + unit(unit(S[G]) + r.normal(size=(len(G), 3)) * wild + pull) * D; dd, _ = cKDTree(A).query(q); ok = dd > D * .55
        if not ok.any(): break
        for g, w in zip(G[ok], q[ok]): P.append(w); par.append(int(g))
        kids = np.zeros(len(P), int); np.add.at(kids, np.array(par[1:]), 1); d2, _ = cKDTree(np.array(P)).query(alive); alive = alive[d2 > dk]
    return np.array(P), np.array(par)


def thick(P, par, R, tip):
    """Each branch is as thick as those it carries need (da Vinci's rule); the exponent is chosen so that the trunk comes out right."""
    n = len(P); order = range(n - 1, 0, -1); lo, hi = 1.3, 4.0
    def go(e):
        a = np.zeros(n)
        for i in order: a[i] = a[i] or tip ** e; a[par[i]] += a[i]
        return a ** (1 / e)
    for _ in range(18): e = (lo + hi) / 2; lo, hi = (e, hi) if go(e)[0] > R else (lo, e)
    return go((lo + hi) / 2)


def chains(P, par, R):
    """Cut the tree into whole branches: each follows its thickest child to the end."""
    kids = [[] for _ in P]
    for i in range(1, len(P)): kids[par[i]].append(i)
    out, todo = [], [(0, None, 0)]
    while todo:
        i, p, deep = todo.pop(); c = [i] if p is None else [p, i]
        while kids[i]: k = sorted(kids[i], key=lambda j: -R[j]); todo += [(j, i, deep + 1) for j in k[1:]]; i = k[0]; c.append(i)
        out.append((c, deep))
    return out


def thin(P, R, tol):
    """Leave out the points a branch would not miss."""
    keep = {0, len(P) - 1}; st = [(0, len(P) - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        d = P[b] - P[a]; L = np.dot(d, d) + 1e-9; q = P[a + 1:b] - P[a]; t = np.clip(q @ d / L, 0, 1); e = np.linalg.norm(q - t[:, None] * d, axis=1); k = int(e.argmax())
        if e[k] > tol + R[a + 1 + k] * .18: keep.add(a + 1 + k); st += [(a, a + 1 + k), (a + 1 + k, b)]
    i = sorted(keep); return P[i], R[i]


def skeleton(M, P, par, R, bark, near, H, flare=.9, stop=.0085, tol=.018, fat=1.0):
    """Tubes for all branches down to `stop`; gives back the thin ends, where sprays go: (place, direction, phase, flex)."""
    tips = []; f = lambda q: np.clip((np.linalg.norm(q * (1, .8, 1), axis=-1) / H) ** 1.7, 0, 1)
    for c, deep in chains(P, par, R):
        q, w = P[c].copy(), R[c].copy(); ph = M.r.random()
        if deep: w[0] = min(w[0], w[1] * 1.12)
        for _ in range(2):
            if len(q) > 2: q[1:-1] = q[1:-1] * .5 + (q[:-2] + q[2:]) * .25
        d = unit(q[-1] - q[max(0, len(q) - 3)]); tips.append((q[-1], d, ph, float(f(q[-1])), w[-1])); on = w >= stop
        for i in range(2, len(q) - 1):
            if w[i] < stop * 2.2 and M.r.random() < .5: s = unit(np.cross(q[i + 1] - q[i - 1], M.r.normal(size=3))); tips.append((q[i], unit(unit(q[i + 1] - q[i - 1]) * .8 + s * .8), ph, float(f(q[i])), w[i]))
        if on.sum() < 2: continue
        q, w = q[:on.sum() + 1], w[:on.sum() + 1]
        if deep or not near: q, w = thin(q, w, tol if near else tol * 4)
        else:
            # The foot of the trunk spreads into its roots: more rings there.
            k = int((q[:, 1] < 1.2).sum()); a, b = thin(q[k:], w[k:], tol * .7); y = np.r_[0, .05, .11, .19, .30, .44, .62, .85, 1.1]; y = y[y < q[k - 1, 1] + .15]; foot = np.stack([np.interp(y, q[:, 1], q[:, i]) for i in range(3)], -1); q, w = np.vstack([foot, a]), np.r_[np.interp(y, q[:len(w), 1], w) if len(q) == len(w) else np.full(len(y), w[0]), b]
        if len(q) < 2: continue
        big = w.max(); sides = (11 if big > .16 else 8 if big > .08 else 6 if big > .035 else 4 if big > .016 else 3) if near else (6 if big > .10 else 4 if big > .04 else 3); M.tube(q, w * fat, sides, bark, (float(f(q[0])), float(f(q[-1]))), ph, flare=flare if not deep else 0, v0=0 if not deep else None)
    return tips


def trunk(r, h, wob, D=.3, lean=(0, 0)):
    n = max(3, int(h / D)); t = np.linspace(0, 1, n + 1); a, b = r.random() * 6.28, r.random() * 6.28; return np.stack([wob * np.sin(t * 3.1 + a) - wob * np.sin(a) + lean[0] * t, t * h, wob * np.cos(t * 2.6 + b) - wob * np.cos(b) + lean[1] * t], -1)


def air(r, n, test, lo, hi):
    out = []
    while sum(len(a) for a in out) < n: q = lo + r.random((n * 2, 3)) * (np.asarray(hi) - lo); out.append(q[test(q)])
    return np.concatenate(out)[:n]


def sprays(M, tips, mat, L, W, each, up=.25, out=.5, mid=(0, 4, 0), bend=.3, segs=1, age=0., most=99999):
    """Pictures of twigs or leaves at the thin ends of the branches, turned every way."""
    r = M.r; tips = [tips[i] for i in r.permutation(len(tips))[:most]]
    for at, d, ph, fx, w in tips:
        for k in range(each if each >= 1 else (1 if r.random() < each else 0)):
            o = unit((at - np.asarray(mid)) * (1, .5, 1)); way = unit(d + o * out + np.array((0, up, 0)) + r.normal(size=3) * (.28 + .22 * k)); s = L * (.75 + r.random() * .5); M.card(at - way * s * .06, way, r.normal(size=3), s, W * s / L, mat, (fx, min(1, fx + .25)), ph, bend=bend * (.5 + r.random()), segs=segs, age=age if age < 0 else r.random() * age)


def bare(seed, H, wide, high, R, shape, bark, near, n=1500, spray=(.95, .76), low=.0, drop=0., wob=.10):
    M = Model(seed); r = M.r; T = trunk(r, high, wob); c = (H + high * .72) / 2; ry = (H - high * .72) / 2
    def test(q):
        y = (q[:, 1] - c) / ry; w = wide / 2 * np.maximum(0, 1 - np.abs(y) ** shape) ** (1 / shape) * (1 - low * np.maximum(0, -y)); d = np.hypot(q[:, 0] - T[-1][0], q[:, 2] - T[-1][2]); return (np.abs(y) < 1) & (d < w) & (r.random(len(q)) < .25 + .75 * (d / np.maximum(w, .1)) ** 1.2)
    P, par = reach(r, T, air(r, n if near else n // 4, test, np.array((-wide / 2 - .5, high * .6, -wide / 2 - .5)), (wide / 2 + .5, H, wide / 2 + .5)), .26 if near else .46, wide * .30, .40 if near else .80, wild=.16, pull=(0, .05 - drop, 0)); rad = thick(P, par, R, .0052 if near else .009); tips = skeleton(M, P, par, rad, bark, near, H, stop=.0085 if near else .02); k = 1 if near else 1.75
    sprays(M, tips, "leaf-twig", spray[0] * k, spray[1] * k, 1 if near else .8, mid=(0, high, 0), most=900 if near else 260); return M


@plant
def oak(near): return bare(11, 9, 7.6, 2.5, .33, 2.4, "bark-oak", near, 1500, low=.10, wob=.16)
@plant
def ash(near): return bare(23, 9, 4.0, 2.7, .19, 2.0, "bark-oak", near, 850, (.85, .66), low=.25)
@plant
def plane(near):
    M = bare(37, 10, 7.4, 3.6, .31, 2.2, "bark-plane", near, 1300, (1.0, .8), drop=.03, wob=.12); r = M.r; S = np.array(M.sprays)
    # The seed balls that hang on all winter, and a few brown leaves that would not let go.
    for i in r.permutation(len(S))[:110 if near else 30]: p = S[i, :3] + r.normal(size=3) * .2; l = .10 + r.random() * .10; M.card(p, (r.normal() * .1, -1, r.normal() * .1), r.normal(size=3), .20, .16, "leaf-fallen", (.8, 1), r.random(), box=(.5, .0, 1., .5) if i % 2 else (.5, .5, 1, 1), age=.6)
    return M
@plant
def lime(near): return bare(41, 9, 4.2, 2.4, .20, 2.6, "bark-oak", near, 900, (.9, .7), low=.1)


def leafy(seed, H, wide, high, R, bark, leaf, near, base=.42, n=1100, size=(1.05, .84), each=2, wob=.2, flat=.35, pull=0.02):
    """A broad crown like an umbrella: air points mostly near its upper skin, leaves at the ends."""
    M = Model(seed); r = M.r; T = trunk(r, high, wob); b = H * base
    def test(q):
        d = np.hypot(q[:, 0], q[:, 2]) / (wide / 2); top = b + (H - b) * np.sqrt(np.maximum(0, 1 - d ** 2.3)); under = b + (H - b) * flat * (1 - d ** 2) - .3 * d; return (d < 1) & (q[:, 1] < top) & (q[:, 1] > under) & (r.random(len(q)) < .3 + .7 * d)
    P, par = reach(r, T, air(r, n if near else n // 3, test, np.array((-wide / 2, b - .5, -wide / 2)), (wide / 2, H, wide / 2)), .34 if near else .6, wide * .26, .62 if near else 1.15, wild=.14, pull=(0, pull, 0)); rad = thick(P, par, R, .010 if near else .016); tips = skeleton(M, P, par, rad, bark, near, H, stop=.016 if near else .03, flare=1.0); k = 1 if near else 1.7
    sprays(M, tips, leaf, size[0] * k, size[1] * k, each if near else 1, up=.35, out=.55, mid=(0, b, 0), bend=.7, segs=2 if near else 1, age=.35, most=520 if near else 260); return M, P, rad


@plant
def rain(near): return leafy(53, 8, 12, 2.0, .36, "bark-fig", "leaf-rain", near)[0]


@plant
def banyan(near):
    M, P, rad = leafy(67, 12, 16.5, 2.6, .55, "bark-fig", "leaf-banyan", near, base=.36, n=1500, size=(1.25, 1.0), wob=.1); r = M.r
    # Roots come down from the limbs: some hang, some have reached the ground and turned into trunks.
    for i in range(9 if near else 5): a = i / 9 * 6.28 + r.normal() * .2; h = 2.4 + r.random() * .9; q = np.array([(math.cos(a + t * .7) * lerp(.95, .30, t ** .6), t * h, math.sin(a + t * .7) * lerp(.95, .30, t ** .6)) for t in np.linspace(0, 1, 7)]); q[1:-1] += r.normal(size=(5, 3)) * .05; M.tube(q, np.linspace(.20, .12, 7) * (.7 + r.random() * .6), 6 if near else 4, "bark-fig", flare=.7, lobes=3)
    limbs = np.nonzero((rad > .045) & (np.hypot(P[:, 0], P[:, 2]) > 1.3) & (P[:, 1] > 2.6))[0]; pick = r.permutation(limbs)[:46 if near else 14]
    for j, i in enumerate(pick):
        a = P[i]; down = j < (7 if near else 4); L = a[1] if down else min(a[1] - .9, .8 + r.random() * 3.2); m = 7 if near else 4; t = np.linspace(0, 1, m); q = np.stack([a[0] + np.sin(t * 5 + j) * .06 * t + r.normal() * .10 * t, a[1] - L * t, a[2] + np.cos(t * 4 + j) * .06 * t + r.normal() * .10 * t], -1); w = np.linspace(.05, .11, m) if down else np.linspace(.024, .009, m)
        M.tube(q, w * (.8 + r.random() * .5), 5 if down and near else 3, "bark-fig", (.02, .02) if down else (.05, .35), r.random(), flare=0, v0=0)
        if near and not down and r.random() < .7: [M.tube(q[2:] + (np.sin(t[2:] * 6 + k) * .05 + .03 * k)[:, None] * np.array((1, 0, .6)), w[2:] * .6, 3, "bark-fig", (.1, .4), r.random()) for k in (1, 2)]
    return M


@plant
def fir(near):
    M = Model(71); r = M.r; H = 8.; T = trunk(r, H, .05, .5); R = np.linspace(.15, .012, len(T)); M.tube(T, R, 8 if near else 4, "bark-fir", (0, .35), 0, flare=.5); y = .75; k = 0
    while y < H - .25:
        t = y / H; reach_ = 1.95 * (1 - t) ** .86 + .16; m = (6 if t < .75 else 5) if near else 4; a0 = r.random() * 6.28; c = np.array([np.interp(y, T[:, 1], T[:, i]) for i in (0, 1, 2)])
        for i in range(m):
            a = a0 + i / m * 6.28 + r.normal() * .16; L = reach_ * (.70 + r.random() * .42); el = lerp(-.10, .75, t ** 1.2) + r.normal() * .11; d = np.array((math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el))); s = np.array((-math.sin(a), 0, math.cos(a))); fx = (.05 + t * .3, .25 + t * .4); ph = r.random(); W = L * .74 + .12
            M.card(c + d * .02, d, s, L, W, "leaf-fir", fx, ph, bend=lerp(.55, .15, t), fold=.42, segs=4 if near else 2, age=r.random() * .25)
            if near and t < .90 and (i + k) % 2:
                # Hanging twigs under the bough give it body.
                for q in (.30, .62): M.card(c + d * L * q - np.array((0, .03, 0)), d * .75 + s * r.normal() * .5 + np.array((0, -.65, 0)), s + d * r.normal() * .4, L * .40, W * .44, "leaf-fir-under", fx, ph, bend=.2, age=.3)
        # Short dark twigs close to the trunk fill the inside.
        for i in range(4 if near and t < .9 else 0): a = r.random() * 6.28; d = np.array((math.cos(a), r.normal() * .35 + .1, math.sin(a))); M.card(c + (0, r.random() * .2, 0), d, (-math.sin(a), 0, math.cos(a)), reach_ * .52, reach_ * .50, "leaf-fir-under", (.05 + t * .3, .15 + t * .4), r.random(), bend=.3, age=.35, ao=.55)
        y += lerp(.30, .165, t) * (1 if near else 2.0); k += 1
    M.card(T[-1] - (0, .5, 0), (0, 1, 0), (1, 0, 0), .75, .34, "leaf-fir", (.35, .5)); M.card(T[-1] - (0, .5, 0), (0, 1, 0), (0, 0, 1), .75, .34, "leaf-fir", (.35, .5)); return M


@plant
def palm(near):
    M = Model(83); r = M.r; H = 8.; h = 6.5; t = np.linspace(0, 1, 15 if near else 7); T = np.stack([.75 * t ** 1.8 - .16 * np.sin(t * 3.1), t * h, .12 * np.sin(t * 4)], -1); M.tube(T, lerp(.165, .115, t) * (1 + .5 * np.exp(-t * h / .35)), 10 if near else 6, "bark-palm", (0, .55), 0, flare=.18, lobes=7, v0=0); c = T[-1]; n = 30 if near else 17
    for i in range(n):
        k = i / n; a = i * 2.39996 + r.normal() * .12; el = lerp(1.32, -.62, k ** .85) + r.normal() * .06; L = (2.75 if k < .8 else 2.35) * (.88 + r.random() * .2); old = smooth(.86, 1., k); d = np.array((math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el))); s = np.array((-math.sin(a), 0, math.cos(a))); b = lerp(.75, 1.5, min(1, k * 1.5)) * (1 - old * .4); ph = r.random(); sg = 8 if near else 4
        for q in (1, -1): M.card(c + d * .08, d, s, L, .62, "leaf-palm", (.55, 1), ph, bend=b, fold=.55 + r.random() * .25, segs=sg, half=q, age=max(old, r.random() * .22))
        if near:
            P, g, ang = [], c.copy(), 0.
            for _ in range(8): P.append(g.copy()); e = unit(d * math.cos(ang) + np.array((0, -1, 0)) * math.sin(ang)); g = g + e * L / 8; ang += b / 8
            M.tube(P, np.linspace(.030, .006, 8), 3, "bark-palm", (.55, .97), ph, old * .5)
    for i in range(8 if near else 0):
        a = i * 2.4; p = c + (math.cos(a) * .19, -.17 - .08 * (i % 3), math.sin(a) * .19); u, v = np.meshgrid(np.linspace(0, 6.283, 8), np.linspace(-1.5708, 1.5708, 6)); q = np.stack([np.cos(u) * np.cos(v), np.sin(v) * 1.2, np.sin(u) * np.cos(v)], -1).reshape(-1, 3); idx = [(y * 8 + x, y * 8 + x + 1, y * 8 + x + 9, y * 8 + x + 8) for y in range(5) for x in range(7)]; M.add(p + q * .115, unit(q), np.stack([u.ravel() / 9, v.ravel() / 9], -1), [t for a_, b_, c_, d_ in idx for t in ((a_, c_, b_), (a_, d_, c_))], "bark-fig", .55, 0, .3)
    return M


# ------------------------------------------------------------------ smaller things
@plant
def boug(near):
    """Hangs over a wall 2.6 m wide: the top of the wall runs along y = 0, the front of it faces +z."""
    M = Model(97); r = M.r
    for i in range(230 if near else 80):
        u = r.random() * 2 - 1; v = r.random() ** .8; w = 1.3 * (1 - .45 * v) * (1 + .12 * math.sin(v * 9 + 1)); front = r.random() < .8; bulge = .34 * math.sqrt(max(0, 1 - u * u)) * math.sin(math.pi * min(1, .18 + v * .8)); p = np.array((u * w, .20 * (1 - u * u) - v * 1.75 * (1 - .35 * abs(u)), .04 + bulge * (.5 + .5 * r.random()))) if front else np.array((u * 1.2, .02 + r.random() * .22 * (1 - u * u), -.30 + r.random() * .4)); way = np.array((u * .5 + r.normal() * .4, (-.75 if v > .12 else .5) + r.normal() * .35, .62 + r.normal() * .25)); back = i % 4 == 0; M.card(p - (0, 0, .06 if back else 0), way, r.normal(size=3) + (1.5, 0, 0), (.62 if near else .95) * (.75 + r.random() * .5), .48 if near else .8, "leaf-bush" if back else "leaf-boug", (.12, .55 + v * .4), r.random(), bend=.5, segs=2 if near else 1, age=r.random() * .2)
    return M


@plant
def areca(near):
    """Fronds for a pot, 1.5 m from the floor to the highest tip; the earth in the pot lies at y = .46."""
    M = Model(101); r = M.r
    for i in range(15 if near else 9):
        a = i * 2.39996; k = (i + .5) / 15; el = lerp(1.45, .62, k) + r.normal() * .05; L = lerp(.98, .72, k) * (.9 + r.random() * .2); d = np.array((math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el))); s = np.array((-math.sin(a), 0, math.cos(a))); foot = np.array((math.cos(a) * .05, .44, math.sin(a) * .05)); st = lerp(.22, .12, k); P = [foot, foot + d * st * .5, foot + d * st]; ph = r.random(); b = lerp(.9, 1.35, k); M.tube(P, (.009, .008, .007), 4, "bark-palm", (0, .15), ph, -.9)
        for q in (1, -1): M.card(foot + d * st * .9, d, s, L, .30, "leaf-areca", (.15, .8), ph, bend=b, fold=.45, segs=6 if near else 3, half=q, age=r.random() * .15)
    return M


@plant
def bed(near):
    """Shrubs for a flower bed 2.3 x 1.0 x .75 m; a dark mound stands inside."""
    M = Model(103); r = M.r
    for i in range(300 if near else 110): v = r.random() ** .7; u = r.random() * 6.6; g = r.choice((-1, 1)); cx, cz = (((u % 2.3) / 1.15 - 1), g) if u < 4.6 else (g, ((u - 4.6) - 1)); y = v * .66; k = (1 - (v ** 3) * .45); p = np.array((cx * 1.10 * k, y + .06, cz * .46 * k)) if r.random() < .62 else np.array(((r.random() * 2 - 1) * .95, .62 + r.random() * .06, (r.random() * 2 - 1) * .36)); o = np.array((cx * .8, .8, cz * .9)); M.card(p, o + r.normal(size=3) * .45, r.normal(size=3), (.30 if near else .46) * (.75 + r.random() * .5), .24 if near else .38, "leaf-bush", (.08, .5), r.random(), bend=.6, age=r.random() * .2)
    return M


def tuft(seed, mat, n, L, W, lean, segs=2, bend=.35, age=.4):
    M = Model(seed); r = M.r
    for i in range(n): a = i / n * 3.1416 + r.normal() * .1; M.card((r.normal() * .03, -.045, r.normal() * .03), (math.sin(a) * lean * (1 if i % 2 else -1), 1, -math.cos(a) * lean * (1 if i % 2 else -1)), (math.cos(a), 0, math.sin(a)), L * (.85 + r.random() * .3), W, mat, (0, 1), r.random(), bend=bend, segs=segs, age=r.random() * age, nor=(math.sin(a) * .3, 1, -math.cos(a) * .3))
    return M
@plant
def grass(near): return tuft(107, "leaf-grass", 3, .46, .40, .14, 2 if near else 1)
@plant
def dry(near): return tuft(109, "leaf-dry", 3, .56, .45, .08, 2 if near else 1, .22)
@plant
def weed(near): return tuft(113, "leaf-weed", 3, .40, .34, .28, 2 if near else 1, .5)
@plant
def ivy(near):
    """A mat of ivy on a wall 1 m wide and 1.6 m high, foot at y = 0, the wall behind it at z = 0."""
    M = Model(127); r = M.r
    for i in range(64 if near else 26): v = r.random(); p = np.array(((r.random() - .5) * lerp(1.0, .45, v), v * 1.35, .02 + r.random() * .05)); M.card(p, (r.normal() * .5, .8 + r.normal() * .3, .30 + r.random() * .3), (1, r.normal() * .3, 0), (.42 if near else .62) * (.7 + r.random() * .5), .30 if near else .5, "leaf-ivy", (.03, .25), r.random(), bend=.8, segs=1, age=r.random() * .3)
    return M
@plant
def litter(near):
    M = Model(131); M.card((0, .012, -.08), (0, .10, 1), (1, 0, 0), .17, .17, "leaf-fallen", (0, 0), 0, bend=-.0, fold=.22, segs=1, box=(0, 0, .5, .5)); return M


# ------------------------------------------------------------------ out
def finish(M, dense):
    p, n, x, leaf = M.shade(dense); t, m, uv = np.concatenate(M.t), np.concatenate(M.m), np.concatenate(M.uv); order = np.argsort(m, kind="stable"); t, m = t[order], m[order]
    # Corners in the order they are used, whole model welded where nothing differs.
    K = np.concatenate([np.round(p * 2000), np.round(n * 60), np.round(uv * 2000), np.round(x * 120)], 1).astype(np.int64); _, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); t = inv.ravel()[t]; _, fi = np.unique(t.ravel(), return_index=True); used = t.ravel()[np.sort(fi)]; seen = np.full(len(first), -1); seen[used] = np.arange(len(used)); t = seen[t]; f = first[used]; return p[f], n[f], uv[f], x[f], t, m


def one(name):
    OUT.mkdir(parents=True, exist_ok=True); WORK.mkdir(parents=True, exist_ok=True); head, buf, keep, say = {"name": name, "kinds": []}, bytearray(), {}, []
    for near in (True, False):
        M = GROW[name](near); p, n, uv, x, t, m = finish(M, 1.0); lo, hi = p.min(0), p.max(0); span = np.maximum(hi - lo, 1e-3); ulo, uhi = uv.min(0), uv.max(0); us = np.maximum(uhi - ulo, 1e-3); part = {"n": len(p), "tris": len(t), "lo": lo.round(4).tolist(), "span": span.round(4).tolist(), "ulo": ulo.round(4).tolist(), "uspan": us.round(4).tolist(), "groups": [[k, int(np.argmax(m == i)) * 3, int((m == i).sum()) * 3] for i, k in enumerate(M.mats)]}
        def put(a): o = len(buf); buf.extend(a.tobytes()); return o
        def put16(a): a = a.T.astype(np.int64); d = np.diff(a, axis=1, prepend=0); d = (d + 32768) % 65536 - 32768; z = np.where(d < 0, -2 * d - 1, 2 * d); return put(np.stack([z & 255, z >> 8]).astype("u1"))
        part["pos"] = put16(np.round((p - lo) / span * 65535)); part["uv"] = put16(np.round((uv - ulo) / us * 65535)); part["nor"] = put(np.round(np.clip(n, -1, 1) * 127).astype("i1").T.copy()); part["x"] = put(np.round(np.clip(x * (1, 1, .5, 1) + (0, 0, .5, 0), 0, 1) * 255).astype("u1").T.copy()); part["index"] = put16(t.ravel()[:, None]); head["kinds"].append(part); k = "near" if near else "far"; keep |= {f"{k}/pos": p, f"{k}/uv": uv, f"{k}/tri": t, f"{k}/mat": m, f"{k}/mats": np.array(M.mats)}; say.append(f"{len(t)} triangles, {len(p)} corners, {p[:, 1].max():.1f} m high, {np.ptp(p[:, 0]):.1f} wide")
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); (OUT / f"{name}.plant").write_bytes(gzip.compress(b"LEAF" + struct.pack("<I", len(h)) + h + bytes(buf), 9)); np.savez(WORK / f"{name}.npz", **keep); return f"{name}: {(OUT / f'{name}.plant').stat().st_size // 1024} KB; near {say[0]}; far {say[1]}"


if __name__ == "__main__":
    a = sys.argv[1:] or ["all"]; from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(5) as ex: [print(s) for s in ex.map(one, list(GROW) if a[0] == "all" else a)]
