"""
A tailor for painted people.

Figure measures a turnaround sheet (front, side facing left, back) and builds body, clothes, head, hands and hair from a
short list of landmarks read off the painting. Rows count down from the top of the sheet, columns from its left edge.
In the model X is to the character's left (right of the front view), Y up from the soles, Z forward; all in sheet pixels.
Around a body, angles run from the middle of the back (0) by the character's left side (90) to the front (180).
"""
from __future__ import annotations
import sys
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi
from skimage.measure import label
from skimage.morphology import convex_hull_image
import sculpt, matter
from sculpt import *

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "public/game/3d/people"
CH = [22, 68, 112, 158, 202, 248, 292, 338]        # the eight strings a skirt or coat hangs from
rename = lambda b: b[:-1] + "R" if b.endswith("L") else b


def sup(c, p): return np.sign(c) * np.abs(c) ** p


class Figure:
    def __init__(self, name, height, cx, sz, bx, foot, top, split=None, sheet=None, align=None):
        self.name, self.CX, self.SZ, self.BX, self.FOOT, self.TOP = name, cx, sz, bx, foot, top
        self.sh = Sheet(HERE / f"sheets/{sheet or name}.png", front=cx, side=sz, back=bx, foot=foot, top=top, height=height, side_split=split, align=align)
        self.rig, self.parts, self.pairs, self.extras, self.cloth = Rig(), [], [], {"height": height}, []
        self.chain = False

    H = lambda s, row: s.FOOT - row
    F = lambda s, col: s.SZ - col

    # ------------------------------------------------------------ the skeleton
    def bones(self, head, neck, chest, waist, hips, spine, shoulder, wrist, tip, arm, hip, knee, ankle, toe, bend=.48):
        """
        head..hips: rows. spine: [(row, column)] through the middle of the body in the side view.
        shoulder, wrist, tip, hip, knee, ankle, toe: (across from the middle, row[, column in the side view]).
        arm: columns of shoulder, elbow, wrist, fingertips in the side view.
        """
        g, H, F = self.rig, self.H, self.F
        zs = lambda y: F(float(table(spine, y)))
        self.J = dict(head=head, neck=neck, chest=chest, waist=waist, hips=hips, shoulder=shoulder, wrist=wrist, tip=tip, arm=arm, hip=hip, knee=knee, ankle=ankle, toe=toe, spine=spine)
        g.add("root", None, (0, 0, 0)).add("hips", "root", (0, H(hips), zs(hips))).add("spine", "hips", (0, H(waist), zs(waist)))
        g.add("chest", "spine", (0, H(chest), zs(chest))).add("neck", "chest", (0, H(neck), zs(neck))).add("head", "neck", (0, H(head), zs(head)))
        el = (lerp(shoulder[0], wrist[0], bend), lerp(shoulder[1], wrist[1], bend)); kn = (lerp(wrist[0], tip[0], .5), lerp(wrist[1], tip[1], .5)); self.elbow = el
        for S, s in (("L", 1), ("R", -1)):
            g.add("shoulder" + S, "chest", (s * shoulder[0] * .33, H(shoulder[1] - 14), F(arm[0]))).add("upperArm" + S, "shoulder" + S, (s * shoulder[0], H(shoulder[1]), F(arm[0])))
            g.add("foreArm" + S, "upperArm" + S, (s * el[0], H(el[1]), F(arm[1]))).add("hand" + S, "foreArm" + S, (s * wrist[0], H(wrist[1]), F(arm[2])))
            g.add("fingers" + S, "hand" + S, (s * kn[0], H(kn[1]), F(lerp(arm[2], arm[3], .5))))
            g.add("thigh" + S, "hips", (s * hip[0], H(hip[1]), F(hip[2]))).add("shin" + S, "thigh" + S, (s * knee[0], H(knee[1]), F(knee[2])))
            g.add("foot" + S, "shin" + S, (s * ankle[0], H(ankle[1]), F(ankle[2]))).add("toe" + S, "foot" + S, (s * toe[0], H(toe[1]), F(toe[2])))
        return self

    # ------------------------------------------------------------ how wide and how deep the body is, row by row
    def measure(self, half=(), front=(), back=(), soft=1.6, inside=None, keep=None):
        """
        half: [(row, most half width)] keeps the arms out of the body. front, back: [(row, column)] take over from the
        silhouette where a scarf, a plait or a bow sticks out past the body. keep: from this row down a hem curves up in the
        painting, so the cloth stays as wide as it is here.
        """
        sh, rows = self.sh, np.arange(0, self.FOOT + 1); n = len(rows); self.wl, self.wr, self.wwl, self.wwr, self.f, self.b = (np.zeros(n) for _ in range(6))
        on = (sh.a > .5)
        inside = inside or [(0, self.SZ), (self.FOOT, self.SZ)]
        for y in rows:
            if y < self.TOP or not on[y].any(): self.f[y] = self.b[y] = self.SZ; continue
            l, r = sh.run("front", y, self.CX); self.wwl[y], self.wwr[y] = max(0, r - self.CX), max(0, self.CX - l)
            l, r = sh.run("side", y, float(np.interp(y, [p[0] for p in inside], [p[1] for p in inside]))); self.f[y], self.b[y] = l, r
        self.wl[:], self.wr[:] = self.wwl, self.wwr
        if half:
            y0, y1 = half[0][0], half[-1][0]; m = table(half, rows); k = (rows >= y0) & (rows <= y1); self.wl[k] = np.minimum(self.wl[k], m[k]); self.wr[k] = np.minimum(self.wr[k], m[k])
            for a in (self.wl, self.wr):
                for y in range(y1 + 1, min(n, y1 + 45)):
                    if a[y] > half[-1][1] * 1.22: a[y] = half[-1][1]
                    elif y > y1 + 3: break
        for tab, arr in ((front, self.f), (back, self.b)):
            if len(tab): y0, y1 = tab[0][0], tab[-1][0]; k = (rows >= y0) & (rows <= y1); arr[k] = table(tab, rows)[k]
        if keep:
            for a in (self.wl, self.wr, self.wwl, self.wwr, self.f, self.b): a[keep:keep + 40] = a[keep]
        for a in (self.wl, self.wr, self.wwl, self.wwr, self.f, self.b): a[self.TOP:] = ndi.gaussian_filter1d(a[self.TOP:], soft, mode="nearest")
        return self

    def at(self, y, out=0., wide=False):
        """half width left, right, middle and half depth of the body at a row (rows may be fractions)."""
        r = np.arange(len(self.wl)); g = lambda a: np.interp(y, r, a); a, b = (self.wwl, self.wwr) if wide else (self.wl, self.wr); f, k = g(self.f), g(self.b)
        return g(a) + out, g(b) + out, self.F((f + k) / 2), (k - f) / 2 + out

    def spot(self, y, deg, n=2.3, out=0., wide=False):
        """Point(s) of the body's surface at a row and an angle."""
        wl, wr, zc, d = self.at(y, out, wide); t = np.radians(deg); s, c = np.sin(t), np.cos(t); x = sup(s, 2 / n); x = np.where(x >= 0, x * wl, x * wr); return np.stack(np.broadcast_arrays(x, self.H(np.asarray(y, float)), zc - sup(c, 2 / n) * d), -1)

    # ------------------------------------------------------------ clothes
    def around(self, name, rows, S=40, out=0., n=2.35, wide=False, lift=0., folds=0., fold_from=None, **kw):
        """Cloth that goes all the way round, straight from the outline. out: how far outside (a number or [(row, px)])."""
        st = []
        for y in rows:
            o = float(table(out, y)) if isinstance(out, (list, tuple)) else out; wl, wr, z, d = self.at(y, o, wide); st.append(dict(y=self.H(y), wl=float(wl), wr=float(wr), z=float(z), d=float(d), n=float(table(n, y)) if isinstance(n, (list, tuple)) else n))
        p = tube(name, st, S, **kw); a = ring_angles(S); yy = np.array(rows, float)[:, None]
        if folds:
            y0, y1 = fold_from or (rows[0], rows[-1]); c = p.P.mean(1, keepdims=True); g = smooth(y0, y1, yy); k = folds * g * (.6 * np.sin(a * 9 + .6) + .4 * np.sin(a * 14 + 2) + .35 * np.sin(a * 5 + 1)); p.P[..., [0, 2]] = c[..., [0, 2]] + (p.P[..., [0, 2]] - c[..., [0, 2]]) * (1 + k[..., None])
        if lift: p.P[..., 1] += np.sin(a) ** 2 * lift * smooth(rows[-1] - 60, rows[-1], yy)
        self.dress(p, np.degrees(a)[None]); self.parts.append(p); return p

    def sheath(self, name, top, bot, R=8, S=40, out=2., n=2.3, wide=False, span=None, close=0., shawl=False, thick=0., **kw):
        """
        Cloth between two edges. top, bot: [(degrees from the back, row)], for one side (0 to 180) or all the way round (0 to 360).
        span: (from, to) degrees for something open, such as an apron. thick rolls the lower edge in, so it has a hem.
        """
        a = np.linspace(*(span or (0, 360)), S + 1)
        def edge(t):
            t = sorted(t); return np.interp(a if t[-1][0] > 181 else np.where(a > 180, 360 - a, a), [p[0] for p in t], [p[1] for p in t])
        yt, yb = edge(top), edge(bot); rows = []
        for r in np.linspace(0, 1, R + 1): y = yt + (yb - yt) * r; o = float(np.interp(r, [p[0] for p in out], [p[1] for p in out])) if isinstance(out, (list, tuple)) else out; rows.append(self.spot(y, a, n, o, wide))
        if thick: P = rows[-1].copy(); c = P.mean(0); q = P.copy(); q[:, [0, 2]] = c[[0, 2]] + (P[:, [0, 2]] - c[[0, 2]]) * (1 - thick / 100); q[:, 1] += 1.5; rows.append(q)
        p = Part(name, np.array(rows), span is None, **kw)
        if span: C = p.P.mean((0, 1)); p.flip = bool((p.normals() * (p.P - C)).sum() < 0)
        self.dress(p, a[None], shawl); self.parts.append(p); return p

    def bib(self, name, rows, half, out=2.5, C=16, n=2.3, x=0., lift=0., **kw):
        """A piece laid on the front of the body: an apron, a tie, a scarf end. half: [(row, half width)]."""
        u = np.linspace(-1, 1, C + 1); out_ = []
        for y in rows:
            wl, wr, z, d = self.at(y, out); X = x + u * float(table(half, y)); w = np.where(X >= 0, wl, wr); q = np.clip(1 - np.abs(X / np.maximum(w, 1)) ** n, 0, 1) ** (1 / n); out_.append(np.stack([X, np.full(C + 1, self.H(y)) + lift * u ** 2 * smooth(rows[0], rows[-1], y), z + d * q], -1))
        p = strip(name, np.array(out_), **kw); p.paint = {"views": ("front",), "erode": 2, "sharp": 1}; deg = 180 - np.degrees(np.arctan2(p.P[..., 0], np.maximum(p.P[..., 2] - np.array([self.at(y)[2] for y in rows])[:, None], 1e-3))); self.dress(p, deg); self.parts.append(p); return p

    def dress(self, part, deg, shawl=False):
        """Which bones move this cloth, by height and by place around the body. Every layer uses this, so layers never cross."""
        J = self.J; P = part.P; y, x = self.FOOT - P[..., 1], np.abs(P[..., 0]); deg = np.broadcast_to(deg, y.shape); u = J["waist"] - J["neck"]; sx, sy = J["shoulder"][0], J["shoulder"][1]
        hips = smooth(J["waist"] - .10 * u, J["waist"] + .11 * u, y); chest = 1 - smooth(J["chest"] - .17 * u, J["chest"] + .28 * u, y); neck = (1 - smooth(J["neck"] - .06 * u, J["neck"] + .07 * u, y)) * .5; spine = np.clip(1 - hips - chest, 0, 1); chest = chest - np.minimum(neck, chest)
        arm = smooth(sx * .82, sx * 1.35, x) * .9 if shawl else smooth(sx * .74, sx * 1.08, x) * (1 - smooth(sy - .17 * u, sy + .20 * u, y)) * .55
        body = hips + spine + chest; share = arm * (1 - smooth(J["waist"] - 10, J["waist"] + 40, y)) if shawl else arm * chest
        k = 1 - np.where(body > 0, share / np.maximum(body, 1e-6), 0) if shawl else 1.; bones = [("neck", neck)]
        for S, m in (("L", P[..., 0] > 0), ("R", P[..., 0] <= 0)): bones.append(("upperArm" + S, share * m))
        bones += [("spine", spine * k), ("chest", chest * k if shawl else chest - share)]; hips = hips * k
        if self.chain:
            a, b = self.chain; down, low = smooth(a - 4, a + .12 * (b - a) * 2, y), smooth(b - .27 * (b - a), b + .3 * (b - a), y)
            for i, c in enumerate(CH):
                prev, nxt = CH[i - 1] - (360 if i == 0 else 0), CH[(i + 1) % 8] + (360 if i == 7 else 0); d = (deg - c + 180) % 360 - 180; w = np.clip(np.where(d < 0, 1 + d / (c - prev), 1 - d / (nxt - c)), 0, 1)
                bones += [(f"skirt{i}a", hips * down * (1 - low) * w), (f"skirt{i}b", hips * down * low * w)]
            bones.append(("hips", hips * (1 - down)))
        else: bones.append(("hips", hips))
        part.bones = bones; return part

    def hang(self, a, b):
        """Give everything below the waist eight strings: joints at rows a and b."""
        self.chain = (a, b)
        for i, c in enumerate(CH):
            t = np.radians(c)
            for tag, y, par in (("a", a, "hips"), ("b", b, f"skirt{i}a")): wl, wr, z, d = self.at(y); self.rig.add(f"skirt{i}{tag}", par, (np.sin(t) * (wl if t < np.pi else wr) * .95, self.H(y), z - np.cos(t) * d * .95))
        return self

    # ------------------------------------------------------------ arms and hands
    def sleeves(self, inner=(25, 28), outer=32, texel=1., S=20, cap=1., deep=1., erode=4, until=1.035, paint=None, tuck=0., free=.36, bare=False):
        """
        Measured across the painted arm, from shoulder to cuff. inner: how far in from the axis near the shoulder and at the armpit.
        free: the share of the arm that is pressed to the body, where the painting can't show its inner side. bare: a forearm without a cuff.
        """
        J, sh = self.J, self.sh; A0 = np.array([self.CX + J["shoulder"][0], J["shoulder"][1]], float); A1 = np.array([self.CX + J["wrist"][0], J["wrist"][1]], float); L = np.linalg.norm(A1 - A0); ax = (A1 - A0) / L; nr = np.array([ax[1], -ax[0]]); st = []
        cols = [(A0[1], J["arm"][0]), (self.elbow[1], J["arm"][1]), (A1[1], J["arm"][2])]
        def scan(p, sgn, most):
            k = 0.
            while k < most and sh.a[int(np.clip(round(p[1] + nr[1] * k * sgn), 0, sh.h - 1)), int(np.clip(round(p[0] + nr[0] * k * sgn), 0, sh.w - 1))] >= .5: k += .5
            return k
        for t in [0, .07, .15, .24, .33, .42, .48, .54, .62, .70, .78, .84, .88, .92, .96, 1.0] + ([] if bare else [until]):
            p = A0 + ax * L * t; o, i = scan(p, 1, 60), scan(p, -1, 60)
            if t < free: i = min(i, lerp(inner[0], inner[1], t / free)); o = min(o, outer)
            c = p + nr * (o - i) / 2; w = ((o + i) / 2 - .5) * (1 - tuck * (1 - float(smooth(.05, .42, t)))); d = w * deep
            if bare: q = float(smooth(.84, 1., t)); g = np.hypot(J["tip"][0] - J["wrist"][0], J["tip"][1] - J["wrist"][1]) / 86; w, d = lerp(w, 10.8 * g, q), lerp(d, 16.5 * g, q); c = c * (1 - q) + p * q
            st.append([c[0] - self.CX, self.H(c[1]), self.F(float(table(cols, c[1]))), w, d])
        q = st[0]; r = q[3]; top = [[q[0] - r * .66 * cap, q[1] + r * .82, q[2], r * .1, r * .1], [q[0] - r * .56 * cap, q[1] + r * .76, q[2], r * .5, r * .58 * deep], [q[0] - r * .35 * cap, q[1] + r * .55, q[2], r * .82, r * .9 * deep], [q[0] - r * .16 * cap, q[1] + r * .27, q[2], r * .97, r * deep]]
        e = st[-1]; lip = [[e[0], e[1] - 4, e[2], e[3] * .86, e[4] * .86]] if bare else [[e[0] - 1, e[1] + 3, e[2], e[3] * .74, e[4] * .74], [e[0] - 4, e[1] + 14, e[2], e[3] * .55, e[4] * .6]]; al = top + st + lip; p = limb("sleeve", al, S); y = self.FOOT - np.array([a[1] for a in al])[:, None]; ey, u = self.elbow[1], (J["wrist"][1] - J["shoulder"][1])
        up = 1 - smooth(ey - .12 * u, ey + .12 * u, y); inn = (1 - smooth(J["shoulder"][1] - .1 * u, J["shoulder"][1] + .11 * u, y)) * .6; p.bones = [("chest", inn), ("upperArmL", np.clip(up - inn, 0, 1)), ("foreArmL", 1 - up)]
        p.paint = paint or {"erode": erode, "sharp": 2}; p.texel = texel; self.pair(p); self.cuff = e; return p

    def hands(self, skin, scale=1., texel=.8):
        """The same well-made hand for everybody, sized and turned to fit. skin: a plain patch (view, x0, y0, x1, y1)."""
        self.hand_skin = skin; J = self.J; w, t = np.array(J["wrist"][:2], float), np.array(J["tip"][:2], float); L = np.linalg.norm(t - w); k = L / 86. * scale; g = np.arctan2(t[0] - w[0], t[1] - w[1]) - np.arctan2(14, 85); c, s = np.cos(g), np.sin(g); z0 = self.F(J["arm"][2]) + 0.
        def put(x, y, z): dx, dy = (x - 156) * k, (y - 418) * k; return w[0] + dx * c + dy * s, self.H(w[1] + dy * c - dx * s), z0 + (752 - z) * k
        def lm(name, pts, S): return limb(name, [[*put(a[0], a[1], a[2]), a[3] * k, a[4] * k] for a in pts], S)
        palm = lm("palm", [[151, 402, 757, 9, 13], [155, 416, 754, 10, 15], [158.5, 428, 749, 10.5, 18], [162, 440, 746, 10.5, 20.5], [165, 452, 744.5, 9.5, 21], [167.5, 461, 744, 8, 20], [168.5, 466, 744, 4, 15]], 12)
        palm.bones = [("foreArmL", np.array([.8, .5, .1, 0, 0, 0, 0])[:, None]), ("handL", np.array([.2, .5, .9, 1, .85, .6, .5])[:, None]), ("fingersL", np.array([0, 0, 0, 0, .15, .4, .5])[:, None])]; hand = [palm]
        for name, x, y, z, ln, r, lean, zl, bone in (("f1", 167, 458, 729.5, 37, 5.0, 4, -3, "fingersL"), ("f2", 168, 460, 739, 43, 5.2, 4.5, -1, "fingersL"), ("f3", 167.5, 459, 748.5, 39, 5.0, 4, 1, "fingersL"), ("f4", 166, 456, 757.5, 31, 4.5, 3, 3, "fingersL"), ("thumb", 158, 432, 735, 42, 5.6, -4, -9, "handL")):
            pts = []
            for q in (0, .3, .55, .8, .95, 1.0): rr = r * (1.05 - .28 * q) if q < .9 else r * (.6 if q < 1 else .04); pts.append([x + lean * q - 3.2 * q * q, y + ln * q, z + zl * q, rr * .92, rr])
            p = lm(name, pts, 8); p.bones = [(bone, np.ones((6, 1)))]; hand.append(p)
        for p in hand: p.paint = {"swatch": skin}; p.texel = texel; self.pair(p)

    def pair(self, p): self.parts.append(p); self.pairs.append(flipped(p, p.name + "R", rename)); return p

    # ------------------------------------------------------------ legs and shoes
    def legs(self, rows, seen, top=(33, 38, 44), deep=1.12, S=16, texel=.9, col=None, erode=3, most=60, hold=.5):
        """rows from the hip to the ankle; from row 'seen' down the painting shows them, above that they are guessed. top: half width, depth front and back at the hip."""
        J, st = self.J, []; ks = [(J["hip"][1], J["hip"][0]), (J["knee"][1], J["knee"][0]), (J["ankle"][1], J["ankle"][0])]; zs = [(J["hip"][1], J["hip"][2]), (J["knee"][1], J["knee"][2]), (J["ankle"][1], J["ankle"][2])]; ref = None
        def look(y):
            x = float(table(ks, y)); l, r = self.sh.run("front", y, self.CX + x, lo=self.CX + 2, hi=self.CX + x + most); a, b = self.sh.run("side", y, col or float(table(zs, y))); w = (r - l) / 2 - .5; return (l + r) / 2 - self.CX, w, max(a, b - 2 * w * deep), b
        x1, w1, f1, b1 = look(seen); z1 = (f1 + b1) / 2; d1 = (b1 - f1) / 2
        for y in rows:
            if y >= seen: x, w, f, b = look(y); z, d = (f + b) / 2, (b - f) / 2
            else: t = min(1., (seen - y) / max(1, seen - J["hip"][1])); x, w, z, d = float(table(ks, y)) + (x1 - float(table(ks, seen))) * (1 - t), lerp(w1, top[0], t), lerp(z1, J["hip"][2], t), lerp(d1, (top[1] + top[2]) / 2, t)
            st.append([x, self.H(y), self.F(z), w, d])
        p = limb("leg", st, S); y = np.array(rows, float)[:, None]; hy, ky, ay = J["hip"][1], J["knee"][1], J["ankle"][1]; h = (1 - smooth(hy - 15, hy + 50, y)) * hold; kn = smooth(ky - 30, ky + 30, y); fo = smooth(ay - 24, ay + 8, y) * .8
        p.bones = [("hips", h), ("thighL", np.clip(1 - h - kn, 0, 1)), ("shinL", kn * (1 - fo)), ("footL", kn * fo)]; p.paint = {"erode": erode, "sharp": 2}; p.texel = texel; self.leg_end = st[-1]; return self.pair(p)

    def shoes(self, heel, toe, half, high=68, S=18, texel=1., sole=None, tall=(), front=1.2, point=0.):
        """heel, toe: (across, side-view column). high: from the sole to the ankle in pixels. tall: changes to the outline [(share of the length, share of high)]."""
        sole = sole or self.FOOT - 1; heel, toe = np.array([heel[0], self.F(heel[1])], float), np.array([toe[0], self.F(toe[1])], float); d = toe - heel; L = np.linalg.norm(d); d /= L; e = np.array([d[1], -d[0]])
        fr = [0, .008, .03, .09, .19, .32, .44, .55, .65, .755, .844, .91, .96, .99, 1.]; tp = dict(zip(fr, [.2, .44, .66, .82, .96, 1., .97, .89, .79, .735, .67, .57, .456, .34, .22])); wd = [.1, .4, .6, .73, .8, .83, .85, .88, .95, 1, 1, .92 - .1 * point, .73 - .2 * point, .47 - .2 * point, .13]
        for a, b in tall: tp[min(fr, key=lambda q: abs(q - a))] = b
        out = []
        for q, w in zip(fr, wd):
            c = heel + d * L * q; t = np.linspace(0, TAU, S + 1); s_, c_ = np.sin(t), np.cos(t); n = np.where(c_ > 0, 4.5, 2.3); a = sup(s_, 2 / n); b = -sup(c_, 2 / n); h = high * tp[q]; y = self.H(sole - h / 2) + b * h / 2; wide = half * w * np.where(b < -.55, 1.04, 1); out.append(np.stack([c[0] + e[0] * a * wide, y, c[1] + e[1] * a * wide], -1))
        p = Part("shoe", np.array(out), True); tw = smooth(.62, .82, np.array(fr))[:, None]; p.bones = [("footL", 1 - tw), ("toeL", tw)]; p.paint = {"views": ("front", "side", "back"), "erode": 2, "sharp": 1.6, "gain": {"front": front}}; p.texel = texel; return self.pair(p)

    # ------------------------------------------------------------ the head
    def face_outline(self, nose, chin, brow):
        """Half widths of the face itself, found by its skin colour and closed to a smooth outline."""
        sh = self.sh; r = sh.rgb[int(nose) - 14:int(nose) - 4, int(self.CX) - 12:int(self.CX) + 12].reshape(-1, 3); skin = np.median(r, 0); y0, y1 = int(brow - 34), int(chin + 6); x0, x1 = int(self.CX - 90), int(self.CX + 90); P = sh.rgb[y0:y1, x0:x1]; lum = lambda q: q @ np.array([.3, .59, .11]); L = lum(P); s = lum(skin)
        ch = P / np.maximum(P.sum(-1, keepdims=True), .05); ok = (L > s * .62) & (np.abs(ch - skin / skin.sum()).max(-1) < .075) & (sh.a[y0:y1, x0:x1] > .9); lb = label(ndi.binary_opening(ok, iterations=1), connectivity=1); c = int(self.CX - x0); best = np.bincount(lb[int(nose - y0 - 16):int(nose - y0 + 2), c - 20:c + 20].ravel(), minlength=2); best[0] = 0; m = lb == best.argmax(); hull = convex_hull_image(m); self.face_mask = np.zeros(sh.a.shape, bool); self.face_mask[y0:y1, x0:x1] = hull; out = []
        for y in range(y0, y1):
            on = np.where(hull[y - y0])[0]
            if len(on): out.append((y, max(on[-1] + x0 - self.CX, self.CX - on[0] - x0) + 1.))
        return out

    def head(self, eyes, eye_dx, nose, mouth, chin, top, jaw, ear=None, face=None, hair=None, back=None, front=None, mid=None, lips=11.5, nose_w=(3.4, 8.), hat=None, tousle=0., rows=None, skin=None, texel=1.8, socket=.55, cheeks=1., eye=(9., 6.), mouth_w=11., views=None, over=(), cloth=(), base_drop=0., crown=2.1, zones=None, jawline=None):
        """
        Rows of eyes, tip of the nose, mouth, chin; half distance between the eyes; top row to start from; jaw: the row where the
        jaw leaves the ear. face: half widths, else found from the skin. hair: half widths behind the face, else the outline. back, front: columns
        where the outline can't be used (a bun, a plait, a cap). mid: the column the head turns about (just in front of the ear). lips: how wide a moustache or mouth bulges.
        """
        F, H = self.F, self.H; k = (chin - eyes) / 54.6; brow = eyes - 12 * k; fo = face or self.face_outline(nose, chin, brow); self.k = k
        if face: self.face_mask = None
        y_ = np.arange(len(self.f)); sil = self.f.copy(); bk = self.b.copy(); on = self.sh.a > .5
        for y in range(int(top), int(chin) + 2):       # the outline again, unsmoothed: a face lives by its small bumps
            l, r = self.sh.run("side", y, mid or self.SZ); sil[y], bk[y] = l, r
        if front: a, b = front[0][0], front[-1][0]; q = (y_ >= a) & (y_ <= b); sil[q] = table(front, y_)[q]
        if back: a, b = back[0][0], back[-1][0]; q = (y_ >= a) & (y_ <= b); bk[q] = table(back, y_)[q]
        i0, i1 = int(top), int(chin); sil[i0:i1 + 1] = ndi.gaussian_filter1d(sil[i0:i1 + 1], .7 * k, mode="nearest"); bk[i0:i1 + 1] = ndi.gaussian_filter1d(bk[i0:i1 + 1], 2 * k, mode="nearest")
        n0, n1 = eyes - 5 * k, nose + 7.5 * k; base = sil.copy(); q = (y_ > n0) & (y_ < n1); base[q] = np.interp(y_[q], [n0, n1], [np.interp(n0, y_, sil), np.interp(n1, y_, sil) + base_drop]); base = np.maximum(base, sil); side = base.copy(); side[i0:i1 + 1] = ndi.gaussian_filter1d(base[i0:i1 + 1], 8 * k, mode="nearest") + 2.2 * k
        sw = np.minimum(self.wwl, self.wwr) if hair is None else None; hw = lambda y: float(table(hair, y)) if hair else float(np.interp(y, y_, sw)); fy = [p[0] for p in fo]; fw_ = lambda y: float(np.interp(y, fy, [p[1] for p in fo], right=.5))
        def fw(y): t = smooth(eyes - 34 * k, eyes - 14 * k, y); return lerp(hw(y), min(fw_(y), hw(y) + 4 * k), float(t)) if not hat else fw_(max(y, fy[0]))
        J0 = [(0, 1), (.186, .92), (.32, .81), (.425, .63), (.53, .47), (.65, .32), (.77, .2), (.88, .1), (.957, .026), (1, .006)]
        if rows is None:
            low = [eyes + d * k for d in (-27, -21, -16, -12, -8, -4.5, -1.5, 1.5, 5, 9)]; mids = np.linspace(eyes + 13 * k, nose + 1 * k, 4).tolist(); lip = [nose + 2.8 * k, nose + 4.8 * k, nose + 7 * k]; t0 = lip[-1]; rest = [t0 + (chin - t0) * q for q in (.10, .19, .27, .36, .46, .57, .68, .78, .87, .935, .975, 1)]; rows = low + mids + lip + rest
            up = eyes - 27 * k; rows = [top + (up - top) * q for q in ((0, .34, .67) if hat else (0, .012, .05, .12, .22, .35, .5, .66, .83))] + rows; rows = sorted(rows); rows = [r for i, r in enumerate(rows) if i == 0 or i == len(rows) - 1 or (r - rows[i - 1] > .9 * k and rows[-1] - r > .4 * k) or i < 4 and not hat]
        t = np.concatenate([np.linspace(0, 100, 13)[:-1], np.linspace(100, 180, 13)]); t = np.radians(np.concatenate([t, 360 - t[-2::-1]])); turn = np.degrees(t); N = len(t) - 1; rng = np.random.default_rng(3); hp = []; zm = F(mid or self.SZ); jz = F(float(np.interp(chin, y_, sil)))
        for y in rows:
            s_, c_ = np.sin(t), -np.cos(t); n = 2.25; w = fw(y); wb = hw(y); zb = F(float(np.interp(y, y_, bk)))
            if y > jaw: q = float(np.interp((y - jaw) / (chin - jaw), [a for a, _ in J0], [b for _, b in J0])); zb = lerp(jz - 1.5 * k, F(float(np.interp(jaw, y_, bk))), q); wb = lerp(w, hw(jaw), q ** 1.5)
            fx = sup(s_, 2 / n) * w; cz, sz = F(float(np.interp(y, y_, base))), F(float(np.interp(y, y_, side))); zf = lerp(sz, cz, np.exp(-(fx / (lips * k)) ** 2)); zc = lerp(zm, (sz + zb) / 2, float(smooth(jaw + 4 * k, chin - 16 * k, y))); zc = max(zc, zb + 1)
            if not hat and y < eyes - 27 * k: q = float(smooth(top, eyes - 27 * k, y)); zc = lerp((cz + zb) / 2, zc, q)
            z = zc + (zf - zc) * np.clip(c_, 0, 1) ** (2 / n); nb = F(float(np.interp(y, y_, sil))) - cz; nw = np.interp(y, [eyes - 5 * k, eyes + 4 * k, eyes + 11 * k, nose - 1 * k, nose + 3 * k, nose + 8 * k], [nose_w[0], nose_w[0] * 1.12, nose_w[0] * 1.5, nose_w[1] * .82, nose_w[1], nose_w[1]]) * k; f1 = c_ > 0
            z = z + nb * np.exp(-(fx / nw) ** 2) * f1; ex = np.abs(fx) - eye_dx; dy = (y - eyes) / k; X = ex / k
            z = z + k * f1 * (-3.4 * socket * np.exp(-(X / 9.5) ** 2 - ((dy + 1) / 5.2) ** 2) + 2.0 * socket * np.exp(-(X / 6.2) ** 2 - ((dy - 1) / 3.6) ** 2) + 1.3 * np.exp(-((X + 3.5) / 12) ** 2 - ((dy + 10.5) / 3.4) ** 2) + 1.6 * cheeks * np.exp(-((X - 4.5) / 9) ** 2 - ((dy - 14) / 8) ** 2))
            bx = sup(s_, 2 / 2.2) * wb; bz = zc + (zb - zc) * np.clip(-c_, 0, 1) ** (2 / 2.2); m = smooth(-.18, .22, c_); x = lerp(bx, fx, m); z = np.where(c_ >= 0, z, bz); hy = (1 - m) * tousle; j = rng.uniform(-1, 1, N + 1); j[-1] = j[0]; r = 1 + hy * j * .055; hp.append(np.stack([x * r, np.full(N + 1, H(y)) + hy * np.roll(j, 1) * 1.6, zc + (z - zc) * r], -1))
        p = Part("head", np.array(hp), True); p.bones = [("head", np.ones((len(rows), 1)))]; p.texel = texel; p.paint = {"erode": 2, "over": list(over), "cloth": list(cloth), "zones": zones or [(eyes - 20 * k, 66, 84), (eyes - 8 * k, 60, 78), (eyes + 6 * k, 44, 64)], "turn": turn, "chin": (mouth + 5 * k, 4)}
        if views: p.paint["views"] = views
        if skin: p.paint["under"] = skin; p.paint["below"] = (jaw - 1 * k, chin - 8 * k, 3 * k)
        if self.face_mask is not None: fm = ndi.binary_dilation(self.face_mask, iterations=1); ok = np.ones_like(fm); ok[int(mouth + 6 * k):] = fm[int(mouth + 6 * k):]; p.paint.setdefault("only", {})["front"] = ok
        if jawline: ys, xs = np.mgrid[0:self.sh.h, 0:self.sh.w]; p.paint.setdefault("only", {})["side"] = ys < np.interp(xs, [q[0] for q in jawline], [q[1] for q in jawline]) - 2.5     # what is below the jaw is neck
        self.parts.append(p); self.face = dict(part=p, eyes=eyes, dx=eye_dx, mouth=mouth, ew=eye[0] * k, eh=eye[1] * k, mw=mouth_w * k)
        if ear: self.ear(*ear)
        return p

    def ear(self, top, bottom, col, dx, wide=6.4, lean=2.):
        h = bottom - top; p = tube("ear", [dict(y=self.H(top + h * q), x=dx + o, z=self.F(col) + b * h / 30, w=w * wide / 5.4, d=d * h / 30) for q, w, d, o, b in ((0, .6, .8, 1, lean), (.07, 3.6, 5, 1.4, lean * .8), (.24, 5.4, 7.6, 2, lean * .5), (.47, 5.4, 7.6, 1, 0), (.71, 4.6, 6.2, -1.2, -lean * .8), (.9, 3.2, 4.2, -3.4, -lean * 1.8), (1, .8, 1, -4.6, -lean * 2.3))], 12); p.bones = [("head", np.ones((7, 1)))]; p.paint = {"erode": 3, "sharp": 1.4, "views": ("side",)}; p.texel = 1.5; self.pair(p)

    def neck(self, rows, skin=None, texel=1., over=(), up=.7, into=None, melt=None):
        """
        rows: [(row, column, half width, half depth)] from under the jaw down into the collar. into: a piece of clothing whose
        upper edge the neck widens to meet. melt: (row, row) between which the plain skin turns into what the painting shows there.
        """
        p = tube("neck", [dict(y=self.H(y), z=self.F(c), w=w, d=d) for y, c, w, d in rows], into.P.shape[1] - 1 if into else 16); t = np.linspace(0, 1, len(rows))[:, None]; h = up * (1 - smooth(0, .75, t)); c = .4 * smooth(.6, 1, t); p.bones = [("head", h), ("chest", c), ("neck", 1 - h - c)]; p.paint = {"swatch": skin} if skin else {"erode": 2, "sharp": 2, "over": list(over)}; p.texel = texel; self.parts.append(p)
        if melt: p.paint.update(melt=melt, erode=2, sharp=1.6, over=list(over))
        return self.meet(p, into) if into else p

    def meet(self, p, cloth, steps=(.22, .45, .68, .87, 1.), tuck=.35, deep=.3, curve=2.1):
        """Lead the lower end of a tube out to just inside the upper edge of a piece of clothing, hollow like the root of a neck, so that nobody looks down into the cloth. Out there it moves with the cloth."""
        ring, rim = p.P[-1], cloth.P[0][:-1]; c = ring[:-1].mean(0); turn = lambda P: np.arctan2(P[:, 0] - c[0], c[2] - P[:, 2]); a, q = turn(rim), turn(ring); on = lambda v: np.interp(q, a, v, period=2 * np.pi)
        out = np.stack([on(rim[:, k]) for k in range(3)], -1); d = out - c; h = np.maximum(np.hypot(d[:, 0], d[:, 2]), 1e-3)[:, None]; out[:, [0, 2]] -= d[:, [0, 2]] / h * tuck; out[:, 1] -= deep
        more = [np.stack([lerp(ring[:, 0], out[:, 0], t), out[:, 1] + (ring[:, 1] - out[:, 1]) * (1 - t) ** curve, lerp(ring[:, 2], out[:, 2], t)], -1) for t in steps]; R, S = p.P.shape[:2]
        own = {b: np.broadcast_to(w, (R, S)) for b, w in p.bones}; his = {}
        for b, w in cloth.bones: his[b] = his.get(b, 0) + on(np.broadcast_to(w, cloth.P.shape[:2])[0][:-1])
        none = np.zeros((R, S)); p.bones = [(b, np.concatenate([own.get(b, none)] + [lerp(own.get(b, none)[-1], his.get(b, none[0]), t)[None] for t in steps])) for b in {**own, **his}]
        p.P = np.concatenate([p.P, np.array(more)]); return p

    def yoke(self, cloth, back, front, col, w, d, box, name="yoke"):
        """The shirt between a collar and the edge of the jumper over it: back, front = the rows where it begins round the neck, hidden under the collar, and col, w, d the ring there; box = a plain patch of that shirt in the painting."""
        row = (back + front) / 2; p = tube(name, [dict(y=self.H(row - q), z=self.F(col), w=w - q / 3, d=d - q / 3, tilt=(back - front) / (2 * d)) for q in (3, 0)], cloth.P.shape[1] - 1); p.bones = [("neck", np.full((2, 1), .72)), ("chest", np.full((2, 1), .28))]; p.paint = {"swatch": ("front", *box)}; self.parts.append(p); return self.meet(p, cloth, curve=1.5)

    def dome(self, name, st, S=32, n=2.1, bone="head", texel=1.3, paint=None, **kw):
        """Hats and hair: st = [(row, tilt, z of the middle, half width, half depth)]."""
        p = tube(name, [dict(y=self.H(y), tilt=a, z=z, w=w, d=d, n=n) for y, a, z, w, d in st], S, **kw); p.bones = [(bone, np.ones((len(st), 1)))]; p.paint = paint or {"erode": 3, "sharp": 1.6}; p.texel = texel; self.parts.append(p); return p

    def peak(self, name, row, tilt, z, w, d, out, up=6., thick=2.6, span=74, side=.42, paint=None, texel=1.2):
        """The stiff peak of a cap, growing from the ring (row, tilt, z, w, d) of its band: out = how far it reaches, up = how much it rises on the way."""
        phi = np.radians(np.linspace(-span, span, 21)); ext = out * np.clip(np.cos(phi * 88 / span), 0, 1) ** .75; xi, zi = w * np.sin(phi), z + d * np.cos(phi); yi = row - tilt * d * np.cos(phi); xo, zo = xi + ext * side * np.sin(phi), zi + ext * np.cos(phi * .55); yo = yi - up * np.cos(phi) ** 2; P = []
        for t, dy in ((0, 0), (.45, -.6), (.9, -.2), (1., .5 * thick), (.95, 1.15 * thick), (.45, thick), (0, .9 * thick)): P.append(np.stack([lerp(xi, xo, t), self.H(lerp(yi, yo, t) - 1.6 * np.sin(np.pi * t) * np.cos(phi) + dy), lerp(zi, zo, t)], -1))
        p = strip(name, np.array(P)); p.bones = [("head", np.ones((7, 1)))]; p.paint = paint or {"views": ("front", "side"), "erode": 2, "sharp": 1}; p.flip = True; p.texel = texel; self.parts.append(p); return p

    def hollow(self, name, rim, deep, close, paint, bones, steps=5):
        """The dark inside of something empty: from a rim (a ring of points) down to a point. deep: pixels, close: how narrow it gets on the way."""
        c = rim.mean(0); flat = rim - c; P = [rim]
        for q in np.linspace(0, 1, steps): k = .01 if q == 1 else lerp(.9, close, q); r = c + flat * np.array([k, 1 if q < 1 else .2, k]); P.append(r + np.array([0, -1 - deep * q, 0]))
        p = Part(name, np.array(P), True); p.bones = [(b, np.full((len(P), 1), w)) for b, w in bones]; p.paint = paint; p.texel = .5; p.flip = True; self.parts.append(p); return p

    def box(self, x0, y0, x1, y1):
        """A mask over one rectangle of the sheet, for the paint keys hide, keep and only."""
        m = np.zeros((self.sh.h, self.sh.w), bool); m[int(y0):int(y1), int(x0):int(x1)] = True; return m

    def dark(self, limit=.3, r=3, grow=4):
        """A mask of the blobs in the painting darker than limit (thin ink lines don't count)."""
        m = self.sh.rgb.mean(-1) < limit; return ndi.binary_dilation(ndi.binary_opening(m, iterations=r), iterations=grow)

    def ball(self, name, x, row, col, rx, ry, rz, S=20, R=9, bone="head", paint=None, texel=1.2):
        q = np.linspace(-1, 1, R); p = tube(name, [dict(y=self.H(row) - ry * np.sin(v * np.pi / 2), x=x, z=self.F(col), w=max(.1, rx * np.cos(v * np.pi / 2)), d=max(.1, rz * np.cos(v * np.pi / 2)), n=2.05) for v in q], S); p.bones = [(bone, np.ones((R, 1)))]; p.paint = paint or {"erode": 2, "sharp": 2}; p.texel = texel; self.parts.append(p); return p

    def rope(self, name, st, parent, joints, S=12, base="braid", paint=None, texel=1., root=None):
        """A plait, a scarf end, a veil: st = [(x, row, column, half width, half depth)], joints = rows where it bends. root: its first stretch stays with this bone."""
        p = limb(name, [[x, self.H(y), self.F(c), w, d] for x, y, c, w, d in st], S); y = np.array([s[1] for s in st], float)[:, None]; J = list(joints); n = len(J); col = lambda r: float(np.interp(r, [s[1] for s in st], [s[2] for s in st])); xx = lambda r: float(np.interp(r, [s[1] for s in st], [s[0] for s in st])); left = np.ones_like(y); B = []
        for i, r in enumerate(J): self.rig.add(f"{base}{i + 1}", parent if i == 0 else f"{base}{i}", (xx(r), self.H(r), self.F(col(r))))
        h = 1 - smooth(J[0] - 6, J[0] + 8, y); B.append((root or parent, h)); left = left - h
        for i in range(n): a = 1 - smooth(J[i + 1] - 13, J[i + 1] + 13, y) if i < n - 1 else np.ones_like(y); w = np.clip(np.minimum(a, 1) - (1 - left), 0, 1); B.append((f"{base}{i + 1}", w)); left = left - w
        p.bones = B; p.paint = paint or {"erode": 2, "sharp": 2}; p.texel = texel; self.parts.append(p); return p

    def strap(self, name, st, parent, joints, ink, S=20, base="pallu", paint=None, root=None, n=2.6):
        """A flat band that comes over a shoulder and hangs down the back: st = [(x, row, column, half width, half thickness, how many degrees its outer edge lies lower)], from the front to the lower end.
        ink = [(middle, half width, row)] on the back view for every station: the band's own colours, taken along the cloth."""
        st = np.array(st, float); C = np.stack([st[:, 0], [self.H(r) for r in st[:, 1]], [self.F(c) for c in st[:, 2]]], 1); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); a = np.arange(S + 1) / S * 2 * np.pi; ca, sa = (np.sign(f(a)) * np.abs(f(a)) ** (2 / n) for f in (np.cos, np.sin)); out = np.array([0, 0, -1.]); rows = [None] * len(st)
        for i in range(len(st) - 1, -1, -1):
            out = out - T[i] * (out @ T[i]); out /= np.linalg.norm(out); across = np.cross(T[i], out); across *= 1 if across[0] >= 0 else -1; k = np.radians(st[i, 5]); e1, e2 = across * np.cos(k) - out * np.sin(k), out * np.cos(k) + across * np.sin(k); rows[i] = C[i] + ca[:, None] * e1 * st[i, 3] + sa[:, None] * e2 * st[i, 4]
        p = Part(name, np.array(rows), True); p.ink = np.stack([np.stack([m + ca * w, np.full(S + 1, self.H(r)), np.full(S + 1, self.F(880.))], 1) for m, w, r in ink]); down = st[int(np.argmin(st[:, 1])):]; at = lambda r, k: float(np.interp(r, down[:, 1], down[:, k])); y = st[:, 1][:, None]; J = list(joints); left = np.ones_like(y); B = []
        for i, r in enumerate(J): self.rig.add(f"{base}{i + 1}", parent if i == 0 else f"{base}{i}", (at(r, 0), self.H(r), self.F(at(r, 2))))
        h = 1 - smooth(J[0] - 6, J[0] + 8, y); B.append((root or parent, h)); left = left - h
        for i in range(len(J)): b = 1 - smooth(J[i + 1] - 13, J[i + 1] + 13, y) if i < len(J) - 1 else np.ones_like(y); w = np.clip(np.minimum(b, 1) - (1 - left), 0, 1); B.append((f"{base}{i + 1}", w)); left = left - w
        p.bones = B; p.paint = {"views": ("back",), "erode": 2, **(paint or {})}; self.parts.append(p); return p

    def painted_hand(self):
        """Where the side view shows the hand in front of the clothes: skin colour near the wrist, and its ink line."""
        if not hasattr(self, "hand_skin"): return None
        v, x0, y0, x1, y1 = self.hand_skin; J, sh = self.J, self.sh; skin = np.median(sh.rgb[y0:y1, x0:x1].reshape(-1, 3), 0); L = np.hypot(J["tip"][0] - J["wrist"][0], J["tip"][1] - J["wrist"][1]); c = (J["arm"][2] + J["arm"][3]) / 2; ys, xs = np.mgrid[0:sh.h, 0:sh.w]
        box = (ys > J["wrist"][1] - .15 * L) & (ys < J["tip"][1] + .25 * L) & (np.abs(xs - c) < .5 * L); ch = sh.rgb / np.maximum(sh.rgb.sum(-1, keepdims=True), .05); lum = sh.rgb.sum(-1); on = box & (np.abs(ch - skin / skin.sum()).max(-1) < .07) & (lum > skin.sum() * .5) & (lum < skin.sum() * 1.45); on = ndi.binary_opening(on, iterations=1); return ndi.binary_dilation(ndi.binary_closing(on, iterations=4), iterations=5)

    def clear(self):
        """How much wider than usual the arms must hang (radians) so that the hands stay outside a wide skirt."""
        J = self.J; sh, wr, tp = (np.array(J[k][:2], float) for k in ("shoulder", "wrist", "tip")); el = np.array(self.elbow); la, lb, lh = np.linalg.norm(el - sh), np.linalg.norm(wr - el), np.linalg.norm(tp - wr); k = 0.
        while k < .5:
            a, b = .15 + k, .0825 + 1.15 * k; e = sh + la * np.array([np.sin(a), np.cos(a)]); w = e + lb * np.array([np.sin(b), np.cos(b)]); t = w + lh * np.array([np.sin(b), np.cos(b)])
            if all(q[0] >= float(np.interp(min(q[1], self.FOOT), np.arange(len(self.wl)), self.wl)) + g for q, g in ((w, 4), ((w + t) / 2, 5), (t, 2))): break
            k += .005
        return round(k, 3)

    # ------------------------------------------------------------ paint it and write it
    def build(self, size=1024, quality=88, out=None, pose=None):
        by = {p.name: p for p in self.parts}
        fist = self.painted_hand()
        for p in self.parts:
            if fist is not None and "palm" in p.paint.get("over", []): old = p.paint.get("hide") or {}; p.paint["hide"] = {**old, "side": fist | old["side"] if "side" in old else fist}
            if p.paint.get("over"): p.paint["hidden"] = [by[n] for n in p.paint["over"] if n in by]
        tex, k = pack(self.parts, self.sh, size); fc = getattr(self, "face", None)
        if fc:
            P = fc["part"].P; x0, y0, w, h = fc["part"].rect; v = part_vcoord(fc["part"]); R, C = P.shape[:2]; front = slice(C // 4, 3 * C // 4 + 1)
            def uv(X, row):
                Y = self.H(row); r = int(np.clip(np.searchsorted(-P[:, C // 2, 1], -Y) - 1, 0, R - 2)); t = np.clip((P[r, C // 2, 1] - Y) / (P[r, C // 2, 1] - P[r + 1, C // 2, 1]), 0, 1); line = lerp(P[r, front, 0], P[r + 1, front, 0], t); u = np.interp(-X, -line, np.arange(C // 4, 3 * C // 4 + 1)) / (C - 1); return (x0 + u * w) / size, (y0 + lerp(v[r], v[r + 1], t) * h) / size
            E = []
            for s in (1, -1): a = uv(s * fc["dx"], fc["eyes"]); b = uv(s * fc["dx"] + fc["ew"], fc["eyes"]); c = uv(s * fc["dx"], fc["eyes"] + fc["eh"]); E.append([round(float(q), 5) for q in (*a, abs(b[0] - a[0]), abs(c[1] - a[1]))])
            a = uv(0, fc["mouth"]); b = uv(fc["mw"] * .62, fc["mouth"]); c = uv(0, fc["mouth"] + fc["mw"] * .42); self.extras["eyes"] = E; self.extras["mouth"] = [round(float(q), 5) for q in (*a, abs(b[0] - a[0]), abs(c[1] - a[1]))]
        J = self.J; self.extras["front"] = round(float((self.F(np.interp(J["waist"], np.arange(len(self.f)), self.f)) - self.F(float(table(J["spine"], J["waist"])))) * self.sh.mpp), 3)
        self.extras["arm"] = self.clear()
        OUT.mkdir(parents=True, exist_ok=True); path = out or OUT / f"{self.name}.glb"; r = glb(path, self.parts + self.pairs, self.rig, tex, self.sh.mpp, extras=self.extras, quality=quality, name=self.name)
        if not out: matter.write(OUT, self.name, tex, [(p.name, p.rect) for p in self.parts], self.extras, {p.name: p.paint["bare"] for p in self.parts if "bare" in p.paint})
        Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8)).save(HERE / f"sheets/{self.name}-atlas.jpg", quality=85); print(self.name, "texture scale", round(k, 2), r, "front", self.extras["front"]); return r
