"""
Curio set builder, run inside Blender (headless). A place is described in game coordinates:
x to the right, y up, z towards you (so walking "into" a place is walking towards -z), in metres.

Big surfaces get a lightmap; small props carry their light in their corners (vertex colours).
Everything the game needs to know about a place (walls to bump into, where to stand, lamps, smoke) is
written next to the geometry, from the same script, so the two can't drift apart.
"""
import json, math, random, sys, time
from contextlib import contextmanager
from pathlib import Path
import numpy as np
import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = Path(__file__).parent
WORK = HERE.parent.parent.parent / "tools/scratch/3d/places"
TEX = HERE.parent.parent / "public/game/3d/tex"
Y = Vector((0, 1, 0))

# Metres covered by one repeat of a painted tile, and its average colour for bounced light.
class Sizes(dict):
    """Metres one painted tile covers. "setts~wet" is the tile "setts" after rain."""
    def get(self, k, d=None): return dict.get(self, k[:-4] if isinstance(k, str) and k.endswith("~wet") else k, d)
TILE = Sizes({
    "stone": 2.2, "floor": 1.9, "slate": 2.4, "trodden": 4.5, "plaster": 3.0, "timber": 1.6, "road": 4.2, "thatch": 2.6,
    "brick": 1.5, "ashlar": 2.6, "snow": 6.0, "hedge": 1.5,
    "panel": 1.05, "flag": 1.9, "quilt": 1.1, "lime": 3.0, "damask": 1.5, "marble": 2.2, "velvet": 3.0, "leather": .8, "stock": 1.5, "setts": 1.7, "paving": 2.3, "charred": 2.4, "mud": 4.5, "portland": 3.0, "sootbrick": 1.12,
    "concrete": 2.4, "stucco": 3.2, "steelplate": 1.5, "leaves": 1.3, "asphalt": 3.2, "tin": 1.2, "tarp": 1.7, "bamboo": .7,
    "fairground": 2.3, "canvas": 2.6, "print": 1.5, "plank": 1.5,
})


class Mesh:
    def __init__(self):
        self.v, self.f, self.uv, self.mat, self.smooth, self.col = [], [], [], [], [], []

    def face(self, pts, mat, uvs, smooth=False, col=None):
        i = len(self.v); self.v += [tuple(p) for p in pts]; self.f.append(tuple(range(i, i + len(pts)))); self.uv.append([tuple(u) for u in uvs])
        self.mat.append(mat); self.smooth.append(smooth); self.col.append(col)


class Set:
    def __init__(self, name, seed=1):
        self.name, self.big, self.small, self.movers = name, Mesh(), Mesh(), {}
        self.M = Matrix.Identity(4); self.target = self.big; self.rng = random.Random(seed)
        self.lights = []            # only for the bake
        self.groups = []           # lights the game can turn up, down or make flicker, one channel each
        self.probe_step, self.probe_y = 1.0, 1.05
        self.data = {"name": name, "blocks": [], "rounds": [], "bounds": [], "spots": {}, "exits": {}, "people": {}, "fx": [], "movers": {}, "starts": {}, "groups": {}}

    # ------------------------------------------------ where things go
    @contextmanager
    def at(self, x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1):
        """Everything built inside happens in this turned and shifted frame (angles in degrees)."""
        old = self.M
        self.M = old @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(ry), 4, "Y") @ Matrix.Rotation(math.radians(rx), 4, "X") @ Matrix.Rotation(math.radians(rz), 4, "Z") @ Matrix.Scale(s, 4)
        try: yield self
        finally: self.M = old

    @contextmanager
    def props(self):
        old = self.target
        if self.target is self.big: self.target = self.small          # pieces of a mover stay with the mover
        try: yield self
        finally: self.target = old

    @contextmanager
    def mover(self, name, x, y, z, ry=0, **extra):
        """A piece the game will move by itself (a door leaf, a swinging sign), built around its own pivot."""
        old, oldM = self.target, self.M
        P = oldM @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(ry), 4, "Y")
        m = Mesh(); self.movers[name] = m; self.target = m; self.M = Matrix.Identity(4)
        p = P.to_translation(); f = P.to_3x3() @ Vector((0, 0, 1))
        self.data["movers"][name] = {"at": [round(c, 3) for c in p], "ry": round(math.degrees(math.atan2(f.x, f.z)), 2), **extra}
        try: yield self
        finally: self.target, self.M = old, oldM

    def w(self, p): return self.M @ Vector(p)

    def xz(self, x, z, y=0):
        p = self.w((x, y, z)); return round(p.x, 3), round(p.z, 3)

    def turn(self):
        f = self.M.to_3x3() @ Vector((0, 0, 1)); return round(math.degrees(math.atan2(f.x, f.z)), 2)

    # ------------------------------------------------ faces
    def face(self, pts, mat, uvs=None, turn=False, smooth=False, size=None, col=None):
        """A flat face, corners anticlockwise seen from outside. Painted tiles are laid on in real metres."""
        P = [self.w(p) for p in pts]
        if uvs is None:
            n = Vector((0, 0, 0))
            for i in range(len(P)): n += P[i].cross(P[(i + 1) % len(P)])
            if n.length < 1e-9: return
            n.normalize()
            t = Vector((1, 0, 0)) if abs(n.y) > .985 else Y.cross(n).normalized()
            b = n.cross(t)
            if abs(n.y) > .985: b = Vector((0, 0, -1))
            k = 1 / (size or TILE.get(mat, 1.0))
            uvs = [(p.dot(t) * k, p.dot(b) * k) for p in P]
            if turn: uvs = [(v, u) for u, v in uvs]
        self.target.face(P, mat, uvs, smooth, col)

    def quad(self, a, b, c, d, mat, **k): self.face([a, b, c, d], mat, **k)

    def box(self, x, y, z, w, h, d, mat, skip="", ry=0, turn=False, top=None, **k):
        """x, z = middle; y = underside. Faces to leave out: any of 'fbLRtu' (front, back, left, right, top, under)."""
        with self.at(x, y, z, ry):
            X, Z = w / 2, d / 2
            if "f" not in skip: self.quad((-X, 0, Z), (X, 0, Z), (X, h, Z), (-X, h, Z), mat, turn=turn, **k)
            if "b" not in skip: self.quad((X, 0, -Z), (-X, 0, -Z), (-X, h, -Z), (X, h, -Z), mat, turn=turn, **k)
            if "R" not in skip: self.quad((X, 0, Z), (X, 0, -Z), (X, h, -Z), (X, h, Z), mat, turn=turn, **k)
            if "L" not in skip: self.quad((-X, 0, -Z), (-X, 0, Z), (-X, h, Z), (-X, h, -Z), mat, turn=turn, **k)
            if "t" not in skip: self.quad((-X, h, Z), (X, h, Z), (X, h, -Z), (-X, h, -Z), top or mat, turn=turn, **k)
            if "u" not in skip: self.quad((-X, 0, -Z), (X, 0, -Z), (X, 0, Z), (-X, 0, Z), mat, turn=turn, **k)

    def beam(self, a, b, w, h, mat="timber", ends=True, size=None):
        """A length of timber from a to b, grain running along it. w = across, h = up."""
        a, b = Vector(a), Vector(b); d = b - a; L = d.length; d.normalize()
        side = d.cross(Y)
        side = Vector((1, 0, 0)) if side.length < 1e-4 else side.normalized()
        up = side.cross(d); s, u = side * w / 2, up * h / 2
        k = 1 / (size or TILE.get(mat, 1)); o = self.rng.random() * 3
        c = [a - s - u, a + s - u, a + s + u, a - s + u]; e = [p + d * L for p in c]
        for i, wide in ((0, w), (1, h), (2, w), (3, h)):
            j = (i + 1) % 4; v0 = o + i * .37
            self.face([c[j], c[i], e[i], e[j]], mat, uvs=[(o, v0), (o, v0 + wide * k), (o + L * k, v0 + wide * k), (o + L * k, v0)])
        if ends:
            self.face([c[0], c[1], c[2], c[3]], mat); self.face([e[1], e[0], e[3], e[2]], mat)

    def tube(self, a, b, r0, r1=None, seg=10, mat="timber", caps="ab", smooth=True):
        a, b = Vector(a), Vector(b); r1 = r0 if r1 is None else r1; d = (b - a); L = d.length; d.normalize()
        s = d.cross(Y); s = Vector((1, 0, 0)) if s.length < 1e-4 else s.normalized(); u = s.cross(d)
        k = 1 / TILE.get(mat, 1); ring = lambda c, r: [c + (s * math.cos(t) + u * math.sin(t)) * r for t in (i / seg * math.tau for i in range(seg))]
        A, B = ring(a, r0), ring(b, r1); per = math.tau * max(r0, r1) * k
        for i in range(seg):
            j = (i + 1) % seg
            self.face([A[j], A[i], B[i], B[j]], mat, uvs=[(0, (i + 1) / seg * per), (0, i / seg * per), (L * k, i / seg * per), (L * k, (i + 1) / seg * per)], smooth=smooth)
        if "a" in caps and r0 > 1e-3: self.face(A[::-1] if (A[1] - A[0]).cross(A[2] - A[1]).dot(d) > 0 else A, mat)
        if "b" in caps and r1 > 1e-3: self.face(B if (B[1] - B[0]).cross(B[2] - B[1]).dot(d) > 0 else B[::-1], mat)

    def lathe(self, x, y, z, profile, seg=12, mat="timber", smooth=True, uvk=None):
        """Turned on a wheel: profile = [(radius, height), ...] from the bottom up."""
        k = 1 / (uvk or TILE.get(mat, 1)); L = 0; prev = None
        for r, h in profile:
            row = [Vector((x + r * math.cos(t), y + h, z + r * math.sin(t))) for t in (i / seg * math.tau for i in range(seg + 1))]
            if prev:
                pr, ph, pL, prow = prev; L = pL + math.hypot(r - pr, h - ph)
                for i in range(seg):
                    per = math.tau * .5 * max(r, pr) * 2 * k
                    q = [prow[i + 1], prow[i], row[i], row[i + 1]]; uv = [((i + 1) / seg * per, pL * k), (i / seg * per, pL * k), (i / seg * per, L * k), ((i + 1) / seg * per, L * k)]
                    if pr < 1e-4: q, uv = [q[1], q[2], q[3]], [uv[1], uv[2], uv[3]]
                    elif r < 1e-4: q, uv = [q[0], q[1], q[2]], [uv[0], uv[1], uv[2]]
                    self.face(q, mat, uvs=uv, smooth=smooth)
            prev = (r, h, L, row)

    def picture(self, name, x, y, z, w, h, depth=0, side="timber", ry=0, flip=False):
        """A painted cut-out (window, door, sign) standing up from its bottom middle, optionally as thick as `depth`."""
        with self.at(x, y, z, ry):
            uv = [(0, 0), (1, 0), (1, 1), (0, 1)]
            if flip: uv = [(1, 0), (0, 0), (0, 1), (1, 1)]
            self.face([(-w / 2, 0, depth), (w / 2, 0, depth), (w / 2, h, depth), (-w / 2, h, depth)], name, uvs=uv)
            if depth: self.box(0, 0, depth / 2, w, h, depth, side, skip="fb")

    def grid(self, fn, nu, nv, mat, uv=None, smooth=True, col=None, size=None):
        """A curved sheet: fn(u, v) -> point, u and v from 0 to 1, anticlockwise when u goes right and v goes up."""
        P = [[self.w(fn(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
        k = 1 / (size or (1 if callable(mat) else TILE.get(mat, 1)))
        U = [[0.0] * (nu + 1) for _ in range(nv + 1)]; V = [[0.0] * (nu + 1) for _ in range(nv + 1)]
        for j in range(nv + 1):
            for i in range(1, nu + 1): U[j][i] = U[j][i - 1] + (P[j][i] - P[j][i - 1]).length * k
        for i in range(nu + 1):
            for j in range(1, nv + 1): V[j][i] = V[j - 1][i] + (P[j][i] - P[j - 1][i]).length * k
        for j in range(nv):
            for i in range(nu):
                ij = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                uvs = [uv(a / nu, b / nv) for a, b in ij] if uv else [(U[b][a], V[b][a]) for a, b in ij]
                self.target.face([P[b][a] for a, b in ij], mat((i + .5) / nu, (j + .5) / nv) if callable(mat) else mat, uvs, smooth, [col(a / nu, b / nv) for a, b in ij] if col else None)

    # ------------------------------------------------ walls with holes in them
    def wall(self, a, b, y0, y1, mat, thick=0.0, holes=(), reveal=None, back=None):
        """Upright wall from a to b (x, z), facing the left-hand side of the walk from b to a (so list corners
        anticlockwise from above for a house seen from outside). holes: (from, bottom, to, top) in metres along it.
        thick gives the holes depth; back=False leaves out the far side of the wall (nobody sees it from a room)."""
        A, B = Vector((a[0], 0, a[1])), Vector((b[0], 0, b[1])); L = (B - A).length; d = (B - A) / L; n = d.cross(Y)
        us = sorted({0, L, *[h[0] for h in holes], *[h[2] for h in holes]}); vs = sorted({y0, y1, *[h[1] for h in holes], *[h[3] for h in holes]})
        inside = lambda u, v: any(h[0] < u < h[2] and h[1] < v < h[3] for h in holes)
        pt = lambda u, v, o=0: A + d * u + Y * v - n * o
        for i in range(len(us) - 1):
            for j in range(len(vs) - 1):
                if inside((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2): continue
                q = [(us[i], vs[j]), (us[i + 1], vs[j]), (us[i + 1], vs[j + 1]), (us[i], vs[j + 1])]
                self.face([pt(*p) for p in q], mat)
                if thick and back is not False: self.face([pt(*p, thick) for p in q[::-1]], back or mat)
        if thick:
            for h in holes:
                r = reveal or mat
                self.face([pt(h[0], h[1]), pt(h[0], h[1], thick), pt(h[0], h[3], thick), pt(h[0], h[3])], r)
                self.face([pt(h[2], h[1], thick), pt(h[2], h[1]), pt(h[2], h[3]), pt(h[2], h[3], thick)], r)
                self.face([pt(h[0], h[3]), pt(h[0], h[3], thick), pt(h[2], h[3], thick), pt(h[2], h[3])], r)
                if h[1] > y0 + .01: self.face([pt(h[0], h[1], thick), pt(h[0], h[1]), pt(h[2], h[1]), pt(h[2], h[1], thick)], r)

    # ------------------------------------------------ what the game needs to know
    def block(self, x, z, w, d, ry=0, h=3):
        X, Z = self.xz(x, z); self.data["blocks"].append([X, Z, round(w, 3), round(d, 3), round(self.turn() + ry, 2), h])

    def round(self, x, z, r, h=3):
        X, Z = self.xz(x, z); self.data["rounds"].append([X, Z, r, h])

    def spot(self, id, stand, look, ry=None):
        """A thing to look at: where to stand, and the point the eyes (and the label) go to."""
        s, l = self.w((stand[0], 0, stand[1])), self.w(look)
        self.data["spots"][id] = {"stand": [round(s.x, 3), round(s.z, 3)], "look": [round(l.x, 3), round(l.y, 3), round(l.z, 3)]}

    def exit(self, id, stand, look, door=None):
        s, l = self.w((stand[0], 0, stand[1])), self.w(look)
        self.data["exits"][id] = {"stand": [round(s.x, 3), round(s.z, 3)], "look": [round(l.x, 3), round(l.y, 3), round(l.z, 3)], **({"door": door} if door else {})}

    def start(self, id, x, z, face):
        """Where the player appears when they arrive (id = where from, or "start")."""
        p, f = self.w((x, 0, z)), self.w((face[0], 0, face[1]))
        self.data["starts"][id] = [round(p.x, 3), round(p.z, 3), round(math.degrees(math.atan2(f.x - p.x, f.z - p.z)), 1)]

    def person(self, id, x, z, face, talk=None, pose=None):
        """face = where they look (x, z). talk = where the player stands to talk to them."""
        p, f = self.w((x, 0, z)), self.w((face[0], 0, face[1])); t = self.w((talk[0], 0, talk[1])) if talk else None
        self.data["people"][id] = {"at": [round(p.x, 3), round(p.z, 3)], "ry": round(math.degrees(math.atan2(f.x - p.x, f.z - p.z)), 1), **({"talk": [round(t.x, 3), round(t.z, 3)]} if t else {}), **({"pose": pose} if pose else {})}

    def group(self, name, color=(1, .62, .3), level=1.0, flicker=0.0):
        """Light the game controls by itself: a fire that flickers, a stall that comes on, an alarm."""
        self.groups.append(name); self.data["groups"][name] = {"color": list(color), "level": level, "flicker": flicker}

    def lamp(self, x, y, z, color=(1, .62, .3), power=60, size=.12, kind="point", area=None, aim=(0, -1, 0), group=None, glow=0.0):
        """Light for the bake. kind: point, spot (area = angle) or area (area = (width, height)). glow = size of the halo."""
        p = self.w((x, y, z)); assert group is None or group in self.groups, group
        self.lights.append(dict(at=p.copy(), color=color, power=power, size=size, kind=kind, area=area, aim=self.M.to_3x3() @ Vector(aim), group=group))
        if glow: self.fx("glow", x, y, z, size=glow, color=[round(c, 3) for c in color], **({"group": group} if group else {}))

    def fx(self, kind, x, y, z, **k):
        p = self.w((x, y, z)); self.data["fx"].append({"kind": kind, "at": [round(c, 3) for c in p], **k})

    # ------------------------------------------------ small things used everywhere
    def snow_cap(self, x, y, z, w, d, h=.1, ry=0, over=.05, n=5):
        """A soft pillow of snow lying on something flat."""
        r = self.rng; ph = r.random() * 9
        with self.at(x, y, z, ry):
            W, D = w + over * 2, d + over * 2
            def f(u, v):
                a, b = u * 2 - 1, v * 2 - 1
                e = (1 - abs(a) ** 5) * (1 - abs(b) ** 5)
                px, pz = a * W / 2, -b * D / 2
                return (px, h * max(0, e) ** .5 * (1 + .18 * math.sin(px * 3.1 + ph) * math.cos(pz * 2.7 + ph)) - .015, pz)
            self.grid(f, max(7, min(24, int(W / .28))), max(7, min(24, int(D / .28))), "snow", size=6)

    def barrel(self, x, z, r=.3, h=.85, y=0, mat="timber", snow=False):
        self.lathe(x, y, z, [(r * .82, 0), (r * .95, h * .2), (r, h * .5), (r * .95, h * .8), (r * .82, h), (r * .76, h), (r * .74, h - .04), (0, h - .04)], 14, mat)
        for t in (.12, .3, .7, .88):
            rr = r * (.84 + .16 * math.sin(t * math.pi)) + .008
            self.lathe(x, y, z, [(rr, h * t - .022), (rr + .006, h * t), (rr, h * t + .022)], 14, "iron")
        if snow: self.snow_cap(x, y + h - .03, z, r * 1.3, r * 1.3, .12, over=0)
        self.round(x, z, r + .02, y + h)

    def crate(self, x, z, w=.6, h=.5, d=.5, y=0, ry=0, mat="floor", snow=False):
        self.box(x, y, z, w, h, d, mat, ry=ry, turn=True)
        with self.at(x, y, z, ry):
            t = .035
            for sx in (-1, 1):
                for sz in (-1, 1): self.box(sx * (w / 2 - .03), 0, sz * (d / 2 - .0), .07, h, t, "timber"); self.box(sx * (w / 2), 0, sz * (d / 2 - .03), t, h, .07, "timber")
            for yy in (0, h - .07): self.box(0, yy, d / 2, w, .07, t, "timber"); self.box(0, yy, -d / 2, w, .07, t, "timber")
            if snow: self.snow_cap(0, h, 0, w, d, .09)
        self.block(x, z, w, d, ry, y + h)


# ---------------------------------------------------------------------- Blender side

def to_blender(p): return (p[0], -p[2], p[1])


COLOR = {"fairground": (.2, .13, .075), "canvas": (.6, .52, .38), "print": (.42, .1, .07), "plank": (.12, .27, .27), "stone": (.52, .46, .36), "floor": (.36, .22, .11), "slate": (.22, .3, .42), "trodden": (.72, .78, .9), "plaster": (.72, .62, .44), "timber": (.13, .09, .06), "road": (.36, .3, .26), "thatch": (.42, .32, .16), "brick": (.42, .16, .1), "ashlar": (.42, .4, .34), "snow": (.82, .87, .95), "hedge": (.2, .28, .26), "iron": (0.035, 0.036, 0.045), "panel": (0.18, 0.09, 0.03), "flag": (0.34, 0.3, 0.23), "quilt": (0.25, 0.19, 0.16), "lime": (0.55, 0.54, 0.51), "damask": (0.05, 0.06, 0.03), "marble": (0.32, 0.29, 0.23), "velvet": (0.09, 0.01, 0.02), "leather": (0.11, 0.06, 0.03), "stock": (0.19, 0.13, 0.06), "setts": (0.08, 0.1, 0.14), "paving": (0.18, 0.19, 0.19), "charred": (0.08, 0.05, 0.03), "brass": (0.42, 0.27, 0.08), "glass": (0.1, 0.16, 0.16), "white": (0.8, 0.78, 0.72), "black": (0.012, 0.012, 0.014), "red": (0.42, 0.05, 0.035), "green": (0.05, 0.16, 0.09), "blue": (0.05, 0.1, 0.26), "cream": (0.66, 0.56, 0.38), "wax": (0.75, 0.68, 0.5), "linen": (0.62, 0.57, 0.47), "ember": (0.5, 0.12, 0.03), "ash": (0.12, 0.11, 0.11), "paper": (0.66, 0.58, 0.42), "silver": (0.4, 0.41, 0.42), "pink": (0.62, 0.16, 0.28), "yellow": (0.7, 0.45, 0.06), "purple": (0.22, 0.06, 0.28), "copper": (0.40, 0.16, 0.07), "ironwork": (0.09, 0.15, 0.18), "skin": (0.3, 0.15, 0.08), "steel": (0.2, 0.22, 0.25), "rope": (0.36, 0.26, 0.14), "teal": (0.05, 0.24, 0.24), "orange": (0.62, 0.2, 0.03), "brown": (0.12, 0.06, 0.03), "lead": (0.04, 0.042, 0.05), "oak": (0.17, 0.085, 0.036), "walnut": (0.085, 0.042, 0.022), "soot": (0.018, 0.016, 0.016), "bark": (0.1, 0.065, 0.04), "bottle": (0.035, 0.075, 0.03), "amber": (0.2, 0.085, 0.015), "pewter": (0.23, 0.25, 0.28), "enamel": (0.42, 0.33, 0.16), "maroon": (0.16, 0.022, 0.03), "navy": (0.03, 0.045, 0.11), "tan": (0.36, 0.24, 0.12), "ink": (0.015, 0.018, 0.05), "felt": (0.13, 0.08, 0.045), "greatcoat": (0.085, 0.085, 0.07), "charcoal": (0.05, 0.05, 0.055), "flesh": (0.52, 0.27, 0.17), "slab": (0.3, 0.3, 0.29), "water": (0.05, 0.09, 0.13), "moss": (0.09, 0.13, 0.04), "mud": (.16, .11, .07), "steam": (.24, .28, .30), "portland": (.24, .22, .18), "sootbrick": (.03, .024, .022), "concrete": (.21, .21, .2), "stucco": (.67, .58, .42), "steelplate": (.04, .065, .086), "leaves": (.048, .083, .025), "asphalt": (.081, .073, .062), "tin": (.21, .19, .16), "tarp": (.017, .075, .2), "bamboo": (.42, .22, .06)}


def material(name):
    """Only the average colour matters here: it tints the light that bounces off. Cut-out pictures let light through where they are empty."""
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    if name.endswith("~wet"): name = name[:-4]
    key = name.split(":")[1].split("|")[0] if name.startswith("mix:") else name
    b.inputs["Base Color"].default_value = (*COLOR.get(key, (.45, .4, .35)), 1); b.inputs["Roughness"].default_value = 1
    if "Specular IOR Level" in b.inputs: b.inputs["Specular IOR Level"].default_value = 0
    f = TEX / f"{name.split(':')[1]}.webp" if name.startswith(("pic:", "cut:")) else None
    if f and f.exists():
        uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "paint"; im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(str(f), check_existing=True); im.name = "cutout"
        nt.links.new(uv.outputs[0], im.inputs[0]); nt.links.new(im.outputs["Alpha"], b.inputs["Alpha"])
    return m


def make_object(name, mesh: Mesh):
    me = bpy.data.meshes.new(name)
    me.from_pydata([to_blender(v) for v in mesh.v], [], mesh.f); mats = sorted(set(mesh.mat)); slot = {m: i for i, m in enumerate(mats)}
    for m in mats: me.materials.append(material(m))
    me.polygons.foreach_set("material_index", [slot[m] for m in mesh.mat]); me.polygons.foreach_set("use_smooth", mesh.smooth)
    uv = me.uv_layers.new(name="paint"); uv.data.foreach_set("uv", np.array([c for f in mesh.uv for c in f], np.float32).ravel())
    if any(c is not None for c in mesh.col):
        a = me.attributes.new("blend", "FLOAT", "CORNER"); a.data.foreach_set("value", np.array([x for f, c in zip(mesh.f, mesh.col) for x in (c if c is not None else [0] * len(f))], np.float32))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    # Corners were written face by face: weld them so round things shade smoothly and islands stay together.
    bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=.0006); bpy.ops.object.mode_set(mode="OBJECT")
    return ob


def arrays(ob):
    """Triangles of an object as plain arrays, one entry per corner, back in game coordinates."""
    me = ob.data; me.calc_loop_triangles(); n = len(me.loops)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    vi = np.empty(n, np.int32); me.loops.foreach_get("vertex_index", vi)
    no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3)
    g = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1)
    out = {"pos": g(co[vi]), "nor": g(no)}
    for l in me.uv_layers:
        u = np.empty(n * 2, np.float32); l.data.foreach_get("uv", u); out["uv_" + l.name] = u.reshape(-1, 2)
    if "blend" in me.attributes:
        b = np.empty(n, np.float32); me.attributes["blend"].data.foreach_get("value", b); out["blend"] = b
    for a in me.color_attributes:
        c = np.empty(n * 4, np.float32); a.data.foreach_get("color", c); out["lit_" + a.name] = c.reshape(-1, 4)[:, :3]
    t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", t); out["tri"] = t.reshape(-1, 3)
    m = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get("material_index", m); out["mat"] = m
    out["mats"] = np.array([s.name for s in me.materials]); out["ink"] = creases(ob)
    return out


NO_INK = {"snow", "glow", "water", "lead"}


def creases(ob, angle=38, shortest=.09):
    """Edges a painter would ink: sharp corners, open borders and changes of material. Returns (n, 2, 3) points."""
    bm = bmesh.new(); bm.from_mesh(ob.data); names = [m.name for m in ob.data.materials]; out = []; lim = math.radians(angle)
    for e in bm.edges:
        fs = e.link_faces
        if not fs or e.calc_length() < shortest: continue
        kinds = {"glow" if names[f.material_index].startswith(("glow@", "coal@")) else names[f.material_index] for f in fs}
        if all(k in NO_INK or k.startswith("mix:") for k in kinds) or any(k.startswith(("cut:", "pic:")) for k in kinds) and len(fs) == 1: continue
        if len(fs) == 2 and len(kinds) == 1 and fs[0].normal.angle(fs[1].normal, 0) < lim: continue
        a, b = e.verts[0].co, e.verts[1].co; out.append(((a.x, a.z, -a.y), (b.x, b.z, -b.y)))
    bm.free()
    return np.array(out, np.float32).reshape(-1, 2, 3)


def catcher(o, inset=.36, lift=.004):
    """Corners of small things are often buried in their neighbours, and light baked there comes out black.
    So the light is caught by a copy of the thing, each face drawn in a little from its corners."""
    me = o.data; n, m = len(me.loops), len(me.polygons)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); vi = np.empty(n, np.int32); me.loops.foreach_get("vertex_index", vi); pos = co.reshape(-1, 3)[vi]
    start, total = np.empty(m, np.int32), np.empty(m, np.int32); me.polygons.foreach_get("loop_start", start); me.polygons.foreach_get("loop_total", total); fn = np.empty(m * 3, np.float32); me.polygons.foreach_get("normal", fn); fn = fn.reshape(-1, 3)
    pid = np.empty(n, np.int32); 
    for i, (a, k) in enumerate(zip(start, total)): pid[a:a + k] = i
    mid = np.stack([np.bincount(pid, pos[:, k], m) for k in range(3)], -1) / total[:, None]
    no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get("vector", no)
    new = mid[pid] + (pos - mid[pid]) * (1 - inset) + fn[pid] * lift
    c = bpy.data.meshes.new(o.name + "_light"); c.from_pydata(new.tolist(), [], [tuple(range(a, a + k)) for a, k in zip(start, total)]); c.materials.append(material("probe"))
    c.polygons.foreach_set("use_smooth", np.ones(m, bool)); c.normals_split_custom_set(no.reshape(-1, 3).tolist())
    q = bpy.data.objects.new(o.name + "_light", c); q.location, q.rotation_euler = o.location, o.rotation_euler; bpy.context.scene.collection.objects.link(q); q.hide_render = True
    return q


def inside(poly, x, z):
    c = False
    for i in range(len(poly)):
        (x1, z1), (x2, z2) = poly[i], poly[i - 1]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c


def probe_cubes(s: Set):
    """Tiny cubes over the floor. Their six faces catch the light, so people can be lit by the place they stand in."""
    xs, zs = [p[0] for p in s.data["bounds"]], [p[1] for p in s.data["bounds"]]; st = s.probe_step
    x0, z0 = min(xs) - st / 2, min(zs) - st / 2; nx, nz = int(math.ceil((max(xs) - x0) / st)) + 1, int(math.ceil((max(zs) - z0) / st)) + 1
    v, f = [], []; h = .012
    for j in range(nz):
        for i in range(nx):
            c = Vector((x0 + i * st, s.probe_y, z0 + j * st))
            for ax, sg in ((0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)):
                n = Vector((0, 0, 0)); n[ax] = sg; a = Vector((0, 0, 0)); a[(ax + 1) % 3] = 1; b = n.cross(a); k = len(v)
                v += [to_blender(c + n * h + (a * p + b * q) * h) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f.append((k, k + 1, k + 2, k + 3))
    me = bpy.data.meshes.new("probes"); me.from_pydata(v, [], f); me.materials.append(material("probe")); ob = bpy.data.objects.new("probes", me); bpy.context.scene.collection.objects.link(ob)
    s.data["probes"] = {"x": round(x0, 3), "z": round(z0, 3), "step": st, "nx": nx, "nz": nz}
    return ob


def build(s: Set, light=1024, samples=256, sky=(.2, .28, .5), sky_power=1.0, moon=None, bounces=4, weights=None):
    """Bake the light and write everything out."""
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    try:
        pr.compute_device_type = "OPTIX"; pr.get_devices()
        for d in pr.devices: d.use = d.type == "OPTIX"
        sc.cycles.device = "GPU"
    except Exception as e: print("no GPU:", e)
    sc.cycles.max_bounces = bounces; sc.cycles.diffuse_bounces = bounces; sc.cycles.use_adaptive_sampling = False; sc.cycles.sample_clamp_indirect = 2.0; sc.cycles.transparent_max_bounces = 12
    w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (*sky, 1); bg.inputs[1].default_value = sky_power
    lamps = {None: []} | {g: [] for g in s.groups}
    for i, L in enumerate(s.lights):
        kind = "AREA" if L["kind"] == "area" else "SPOT" if L["kind"] == "spot" else "POINT"
        # Lights of a group are baked white: their colour belongs to the game.
        d = bpy.data.lights.new(f"l{i}", kind); d.color = L["color"] if L["group"] is None else (1, 1, 1); d.energy = L["power"]
        if kind == "AREA": d.shape = "RECTANGLE"; d.size, d.size_y = L["area"]
        else: d.shadow_soft_size = L["size"]
        if kind == "SPOT": d.spot_size = math.radians(L["area"] or 70); d.spot_blend = .6
        o = bpy.data.objects.new(f"l{i}", d); o.location = to_blender(L["at"]); aim = Vector(to_blender(L["aim"])); o.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o); lamps[L["group"]].append(o)
    if moon:
        d = bpy.data.lights.new("moon", "SUN"); d.color = moon["color"]; d.energy = moon["power"]; d.angle = math.radians(moon.get("soft", 6))
        o = bpy.data.objects.new("moon", d); o.rotation_euler = Vector(to_blender(moon["aim"])).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o); lamps[None].append(o)
    big = make_object("big", s.big)
    small = make_object("small", s.small) if s.small.f else None
    movers = {n: make_object("mover_" + n, m) for n, m in s.movers.items()}
    probes = probe_cubes(s)
    for n, o in movers.items():
        d = s.data["movers"][n]; o.location = to_blender(d["at"]); o.rotation_euler = (0, 0, math.radians(d["ry"]))
    catch = {o: catcher(o) for o in [small, *movers.values()] if o}
    # A second set of texture coordinates, for light only.
    bpy.ops.object.select_all(action="DESELECT"); big.select_set(True); bpy.context.view_layer.objects.active = big
    lm = big.data.uv_layers.new(name="light"); big.data.uv_layers.active = lm
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    if weights: weigh(big, big.data.uv_layers["light"], weights)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, rotate_method="CARDINAL", margin_method="FRACTION", margin=2.2 / light, shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")
    print(f"built and unwrapped in {time.time() - t0:.0f}s: {len(big.data.polygons)} big faces, {len(small.data.polygons) if small else 0} small, {len(probes.data.polygons) // 6} probes")
    img = bpy.data.images.new("light", light, light, float_buffer=True)
    for m in big.data.materials:
        nt = m.node_tree; n = nt.nodes.new("ShaderNodeTexImage"); n.image = img; nt.nodes.active = n
    bk = sc.render.bake; bk.use_pass_color = False; bk.use_pass_direct = True; bk.use_pass_indirect = True; bk.margin = 3; bk.margin_type = "EXTEND"
    for n, o in movers.items(): o.hide_render = bool(s.data["movers"][n].get("ghost"))
    maps = {}
    for g in [None, *s.groups]:
        # One pass per group: only its own lights are on, and only the first pass sees the sky.
        for k, obs in lamps.items():
            for o in obs: o.hide_render = k != g
        bg.inputs[1].default_value = sky_power if g is None else 0
        key = g or "base"; bk.target = "IMAGE_TEXTURES"; probes.hide_render = True; sc.cycles.samples = samples
        bpy.ops.object.select_all(action="DESELECT"); big.select_set(True); bpy.context.view_layer.objects.active = big
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_clear=True)
        px = np.empty(light * light * 4, np.float32); img.pixels.foreach_get(px); maps[key] = px.reshape(light, light, 4)[::-1, :, :3].astype(np.float16)
        probes.hide_render = False; bk.target = "VERTEX_COLORS"; sc.cycles.samples = max(64, samples // 2)
        for o in [small, probes, *movers.values()]:
            if not o: continue
            q = catch.get(o, o); q.hide_render = False
            bpy.ops.object.select_all(action="DESELECT"); q.select_set(True); bpy.context.view_layer.objects.active = q
            q.data.color_attributes.new(key, "FLOAT_COLOR", "CORNER"); q.data.color_attributes.active_color = q.data.color_attributes[key]
            bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
            if q is o: continue
            c = np.empty(len(q.data.loops) * 4, np.float32); q.data.color_attributes[key].data.foreach_get("color", c)
            c = np.maximum(c, ajar(s, movers, o, q, key))
            a = o.data.color_attributes.new(key, "FLOAT_COLOR", "CORNER"); a.data.foreach_set("color", c); q.hide_render = True
        print(f"light '{key}' in {time.time() - t0:.0f}s")
    d = WORK / s.name; d.mkdir(parents=True, exist_ok=True)
    pack = {f"big/{k}": v for k, v in arrays(big).items()}
    if small: pack |= {f"small/{k}": v for k, v in arrays(small).items()}
    for n, o in movers.items(): pack |= {f"mover:{n}/{k}": v for k, v in arrays(o).items()}
    P = arrays(probes); pack |= {"probes/" + k: v.reshape(-1, 6, 4, 3).mean(2) for k, v in P.items() if k.startswith("lit_")}
    pack |= {"light/" + k: v for k, v in maps.items()}
    np.savez(d / "mesh.npz", **pack); (d / "place.json").write_text(json.dumps(s.data))
    print(f"done in {time.time() - t0:.0f}s -> {d}")


def ajar(s, movers, o, q, key):
    """The light things catch once they stand open (a door by its angle `open`, a drawer by `slide`), so that nothing opens onto black."""
    shut = np.zeros(len(q.data.loops) * 4, np.float32); d = {n: s.data["movers"][n] for n in movers}; mine = next((n for n in movers if movers[n] is o), None)
    if mine and not (d[mine].get("open") or d[mine].get("slide")) or not mine: return shut
    e = d[mine]; was = q.location.copy(), q.rotation_euler.copy(); r = math.radians(e["ry"]); k = e.get("slide", 0)
    at = e["at"]; q.location = to_blender((at[0] + math.sin(r) * k, at[1], at[2] + math.cos(r) * k)); q.rotation_euler = (0, 0, r + math.radians(e.get("open", 0)))
    bpy.context.view_layer.update(); q.data.color_attributes.new(key + "+", "FLOAT_COLOR", "CORNER"); q.data.color_attributes.active_color = q.data.color_attributes[key + "+"]
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}); q.data.color_attributes[key + "+"].data.foreach_get("color", shut)
    q.location, q.rotation_euler = was; return shut


def weigh(ob, layer, weights):
    """Give some materials or far-off places less (or more) of the lightmap. weights: fn(centre in game coords, material) -> scale."""
    me = ob.data; n = len(me.loops); uv = np.empty(n * 2, np.float32); layer.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    # islands = faces joined through shared (vertex, uv) corners
    vi = np.empty(n, np.int32); me.loops.foreach_get("vertex_index", vi)
    key = {}; parent = list(range(len(me.polygons)))
    def find(a):
        while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for p in me.polygons:
        for l in p.loop_indices:
            k = (int(vi[l]), round(float(uv[l, 0]), 5), round(float(uv[l, 1]), 5)); q = key.setdefault(k, p.index); a, b = find(q), find(p.index)
            if a != b: parent[a] = b
    groups = {}
    for p in me.polygons: groups.setdefault(find(p.index), []).append(p)
    names = [m.name for m in me.materials]
    for ps in groups.values():
        area = sum(p.area for p in ps) or 1; c = sum((p.center * p.area for p in ps), Vector()) / area
        k = weights(Vector((c.x, c.z, -c.y)), names[ps[0].material_index]); L = [l for p in ps for l in p.loop_indices]; mid = uv[L].mean(0); uv[L] = mid + (uv[L] - mid) * k
    layer.data.foreach_set("uv", uv.ravel())
