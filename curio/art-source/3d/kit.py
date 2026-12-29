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

def bare(name):
    """The material itself: "setts~wet" is the tile "setts" after rain, "linen~wind" is linen that hangs loose (col tells how loose at each corner: 0 held fast, 1 free)."""
    for end in ("~wind", "~wet"): name = name[:-len(end)] if name.endswith(end) else name
    return name


# Metres covered by one repeat of a painted tile, and its average colour for bounced light.

def blown(points, n=4):
    """A profile without corners through these points (radius, height), n pieces between each two: glass, for lathe()."""
    P = [points[0]] + list(points) + [points[-1]]; out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for i in range(n):
            t = i / n; out.append(tuple(max(0, .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)) if k == 0 else .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [tuple(points[-1])]

class Sizes(dict):
    """Metres one painted tile covers."""
    def get(self, k, d=None): return dict.get(self, bare(k) if isinstance(k, str) else k, d)
TILE = Sizes({
    "stone": 2.2, "floor": 1.9, "slate": 2.4, "trodden": 4.5, "plaster": 3.0, "timber": 1.6, "road": 4.2, "thatch": 2.6,
    "brick": 1.5, "ashlar": 2.6, "snow": 6.0, "hedge": 1.5,
    "panel": 1.05, "flag": 1.9, "quilt": 1.1, "lime": 3.0, "damask": 1.5, "marble": 2.2, "velvet": 3.0, "leather": .8, "stock": 1.5, "setts": 1.7, "paving": 2.3, "charred": 2.4, "mud": 4.5, "portland": 3.0, "sootbrick": 1.12,
    "concrete": 2.4, "stucco": 3.2, "steelplate": 1.5, "leaves": 1.3, "asphalt": 3.2, "tin": 1.2, "tarp": 1.7, "bamboo": .7,
    "fairground": 2.3, "canvas": 2.6, "print": 1.5, "plank": 1.5, "culm": .9, "qanat": 2.1, "stripe": 1.9, "turf": 1.7, "lane": 2.7,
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
        self.plants, self.sown = [], []   # what grows here: plants of plants.py that stand somewhere, and tufts sown over the ground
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
    def mirror(self, on=True):
        """Everything built inside is swapped left for right."""
        old = self.M
        if on: self.M = old @ Matrix.Scale(-1, 4, Vector((1, 0, 0)))
        try: yield self
        finally: self.M = old

    def put(self, P, mat, uvs, smooth, col):
        """A finished face, in the coordinates of the place."""
        if self.M.determinant() < 0: P, uvs, col = P[::-1], uvs[::-1], col[::-1] if col is not None else None
        self.target.face(P, mat, uvs, smooth, col)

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

    def plant(self, kind, x, y, z, s=1, ry=None):
        """Something grown by plants.py. s = size, or three sizes for one that has to fill a bed."""
        p = self.w((x, y, z)); self.plants.append({"kind": kind, "at": [round(c, 3) for c in p], "ry": round((self.turn() + (self.rng.uniform(0, 360) if ry is None else ry)) % 360, 1), "s": [round(k, 3) for k in (s if isinstance(s, (tuple, list)) else (s, s, s))]})

    def sow(self, kind, n, x0, z0, x1, z1, keep=lambda x, z: 1, size=(.7, 1.25), clear=.06, y=9):
        """Scatter small things over the ground: n tries between two corners, keep(x, z) says how likely one stays. They sit on the ground below y and take its light."""
        r = self.rng
        for _ in range(n):
            x, z = r.uniform(x0, x1), r.uniform(z0, z1)
            if r.random() > keep(x, z): continue
            p = self.w((x, 0, z))
            if any(math.hypot(p.x - a, p.z - b) < q + clear for a, b, q, *_ in self.data["rounds"]) or any(self.within(p.x, p.z, b, clear) for b in self.data["blocks"]): continue
            self.sown.append((kind, round(p.x, 3), round(p.z, 3), y, r.randrange(256), r.uniform(*size)))

    @staticmethod
    def within(x, z, b, more):
        t = math.radians(b[4]); dx, dz = x - b[0], z - b[1]; return abs(dx * math.cos(t) - dz * math.sin(t)) < b[2] / 2 + more and abs(dx * math.sin(t) + dz * math.cos(t)) < b[3] / 2 + more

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
            if self.M.determinant() < 0: n = -n
            t = Vector((1, 0, 0)) if abs(n.y) > .985 else Y.cross(n).normalized()
            b = n.cross(t)
            if abs(n.y) > .985: b = Vector((0, 0, -1))
            k = 1 / (size or TILE.get(mat, 1.0))
            uvs = [(p.dot(t) * k, p.dot(b) * k) for p in P]
            if turn: uvs = [(v, u) for u, v in uvs]
        self.put(P, mat, uvs, smooth, col)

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
        """A painted cut-out (window, door, sign) standing up from its bottom middle, optionally as thick as `depth`.
        Where fronts.py, machines.py or wares.py has a model of it, the model stands there instead."""
        import fronts, machines, wares
        made = fronts.MODELS.get(name[4:]) if name.startswith(("pic:", "cut:")) else None
        if made:
            with self.at(x, y, z + depth, ry), self.mirror(flip): made(self, w, h, name[4:])
            if depth:
                with self.at(x, y, z, ry): self.box(0, 0, depth / 2, w, h, depth, side, skip="fb")
            return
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
                self.put([P[b][a] for a, b in ij], mat((i + .5) / nu, (j + .5) / nv) if callable(mat) else mat, uvs, smooth, [col(a / nu, b / nv) for a, b in ij] if col else None)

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

    def shy(self, x, z, w, d, h=3):
        """Under a low roof or awning: people may stand here, but the camera keeps out while they are outside."""
        X, Z = self.xz(x, z); self.data.setdefault("shy", []).append([X, Z, round(w, 3), round(d, 3), round(self.turn(), 2), h])

    def lintel(self, x, z, w, d, y):
        """Over a doorway you can walk through, the wall begins at height y: the camera may follow you through, but only below that."""
        X, Z = self.xz(x, z); self.data.setdefault("lintels", []).append([X, Z, round(w, 3), round(d, 3), round(self.turn(), 2), y])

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


COLOR = {"gown": (.045, .115, .25), "hide": (.36, .2, .1), "antler": (.44, .32, .19), "biscuit": (.6, .34, .11), "cloth-red": (.42, .045, .03), "cloth-purple": (.16, .045, .24), "cloth-gold": (.58, .35, .07), "cloth-teal": (.05, .22, .22), "cloth-orange": (.56, .18, .03), "cloth-green": (.045, .2, .06), "cloth-pink": (.5, .05, .17), "doll": (.56, .3, .115), "ash-hair": (.36, .35, .33), "ginger": (.36, .115, .025), "leather-black": (.020, .017, .016), "leather-brown": (.10, .043, .018), "leather-tan": (.24, .115, .045), "ribbon": (.014, .013, .015), "gloss-red": (.52, .035, .025), "gloss-yellow": (.8, .47, .03), "gloss-blue": (.03, .12, .46), "gloss-green": (.03, .28, .09), "gloss-pink": (.7, .09, .25), "gloss-orange": (.78, .2, .02), "gloss-purple": (.2, .035, .34), "paint-green": (.055, .165, .1), "paint-cream": (.66, .55, .36), "paint-blue": (.035, .125, .29), "rust": (.155, .062, .032), "syrup": (.72, .235, .02), "ember": (.05, .03, .02), "lacquer": (.012, .012, .014), "cab": (.70, .40, .035), "tyre": (.022, .022, .023), "lens": (.62, .62, .58), "tail": (.30, .012, .01), "fairground": (.330, .170, .061), "canvas": (.6, .52, .38), "print": (.42, .1, .07), "plank": (.12, .27, .27), "stone": (.52, .46, .36), "floor": (.36, .22, .11), "slate": (.22, .3, .42), "trodden": (.72, .78, .9), "plaster": (.72, .62, .44), "timber": (.13, .09, .06), "road": (.36, .3, .26), "thatch": (.42, .32, .16), "brick": (.42, .16, .1), "ashlar": (.42, .4, .34), "snow": (.82, .87, .95), "hedge": (.2, .28, .26), "iron": (0.035, 0.036, 0.045), "panel": (0.18, 0.09, 0.03), "flag": (0.34, 0.3, 0.23), "quilt": (0.25, 0.19, 0.16), "lime": (0.55, 0.54, 0.51), "damask": (0.05, 0.06, 0.03), "marble": (0.32, 0.29, 0.23), "velvet": (0.09, 0.01, 0.02), "leather": (0.11, 0.06, 0.03), "stock": (0.19, 0.13, 0.06), "setts": (0.08, 0.1, 0.14), "paving": (0.18, 0.19, 0.19), "charred": (0.08, 0.05, 0.03), "brass": (0.42, 0.27, 0.08), "glass": (0.1, 0.16, 0.16), "white": (0.8, 0.78, 0.72), "black": (0.012, 0.012, 0.014), "red": (0.42, 0.05, 0.035), "green": (0.05, 0.16, 0.09), "blue": (0.05, 0.1, 0.26), "cream": (0.66, 0.56, 0.38), "wax": (0.75, 0.68, 0.5), "linen": (0.62, 0.57, 0.47), "ember": (0.5, 0.12, 0.03), "ash": (0.12, 0.11, 0.11), "paper": (0.66, 0.58, 0.42), "silver": (0.4, 0.41, 0.42), "pink": (0.62, 0.16, 0.28), "yellow": (0.7, 0.45, 0.06), "purple": (0.22, 0.06, 0.28), "copper": (0.40, 0.16, 0.07), "ironwork": (0.09, 0.15, 0.18), "skin": (0.3, 0.15, 0.08), "steel": (0.2, 0.22, 0.25), "rope": (0.36, 0.26, 0.14), "teal": (0.05, 0.24, 0.24), "orange": (0.62, 0.2, 0.03), "brown": (0.12, 0.06, 0.03), "lead": (0.04, 0.042, 0.05), "oak": (0.17, 0.085, 0.036), "walnut": (0.085, 0.042, 0.022), "soot": (0.018, 0.016, 0.016), "bark": (0.1, 0.065, 0.04), "bottle": (0.035, 0.075, 0.03), "amber": (0.2, 0.085, 0.015), "pewter": (0.23, 0.25, 0.28), "enamel": (0.42, 0.33, 0.16), "maroon": (0.16, 0.022, 0.03), "navy": (0.03, 0.045, 0.11), "tan": (0.36, 0.24, 0.12), "ink": (0.015, 0.018, 0.05), "felt": (0.13, 0.08, 0.045), "greatcoat": (0.085, 0.085, 0.07), "charcoal": (0.05, 0.05, 0.055), "flesh": (0.52, 0.27, 0.17), "slab": (0.3, 0.3, 0.29), "water": (0.05, 0.09, 0.13), "moss": (0.09, 0.13, 0.04), "mud": (.16, .11, .07), "steam": (.24, .28, .30), "portland": (.24, .22, .18), "sootbrick": (.03, .024, .022), "concrete": (.21, .21, .2), "stucco": (.67, .58, .42), "steelplate": (.04, .065, .086), "leaves": (.048, .083, .025), "asphalt": (.081, .073, .062), "tin": (.21, .19, .16), "tarp": (.017, .075, .2), "bamboo": (.42, .22, .06), "culm": (.535, .379, .124), "turf": (.103, .100, .036), "lane": (.428, .286, .149), "qanat": (.416, .235, .158), "stripe": (.589, .329, .219), "clay": (.34, .135, .06)}


# Three ways to lean, a third of a turn apart: comparing the light they catch with that of the flat surface tells where the
# light comes from. The same numbers, and the same way of laying them on a surface, are in src/world/paint.ts.
LEAN = ((-.4082483, -.7071068, .5773503), (-.4082483, .7071068, .5773503), (.8164966, 0, .5773503))


def leaning():
    """Every material asks this group which way its surface faces. Turning its three knobs makes the whole place lean."""
    g = bpy.data.node_groups.get("lean")
    if g: return g
    g = bpy.data.node_groups.new("lean", "ShaderNodeTree"); g.interface.new_socket("Normal", in_out="OUTPUT", socket_type="NodeSocketVector"); L = g.links
    def vec(op, *ins, name=None):
        n = g.nodes.new("ShaderNodeVectorMath"); n.operation = op
        for i, a in enumerate(ins):
            if isinstance(a, bpy.types.NodeSocket): L.new(a, n.inputs["Scale"] if op == "SCALE" and i else n.inputs[i])
            elif op == "SCALE" and i: n.inputs["Scale"].default_value = a
            else: n.inputs[i].default_value = a
        if name: n.name = name
        return n.outputs[0]
    N = g.nodes.new("ShaderNodeNewGeometry").outputs["Normal"]; sep = g.nodes.new("ShaderNodeSeparateXYZ"); L.new(N, sep.inputs[0])
    flat = vec("NORMALIZE", vec("SUBTRACT", (1, 0, 0), vec("SCALE", N, sep.outputs[0]))); up = vec("NORMALIZE", vec("CROSS_PRODUCT", (0, 0, 1), N))
    a = g.nodes.new("ShaderNodeMath"); a.operation = "ABSOLUTE"; L.new(sep.outputs[2], a.inputs[0]); lies = g.nodes.new("ShaderNodeMath"); lies.operation = "GREATER_THAN"; L.new(a.outputs[0], lies.inputs[0]); lies.inputs[1].default_value = .6
    stands = g.nodes.new("ShaderNodeMath"); stands.operation = "SUBTRACT"; stands.inputs[0].default_value = 1; L.new(lies.outputs[0], stands.inputs[1])
    T = vec("ADD", vec("SCALE", flat, lies.outputs[0]), vec("SCALE", up, stands.outputs[0])); B = vec("CROSS_PRODUCT", N, T)
    out = g.nodes.new("NodeGroupOutput"); L.new(vec("NORMALIZE", vec("ADD", vec("ADD", vec("SCALE", T, 0., name="t"), vec("SCALE", B, 0., name="b")), vec("SCALE", N, 1., name="n"))), out.inputs[0])
    return g


def lean(v=(0, 0, 1)):
    g = leaning()
    for k, x in zip("tbn", v): g.nodes[k].inputs["Scale"].default_value = x


def material(name):
    """Only the average colour matters here: it tints the light that bounces off. Cut-out pictures let light through where they are empty."""
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    name = bare(name); key = name.split(":")[1].split("|")[0] if name.startswith("mix:") else name
    b.inputs["Base Color"].default_value = (*((.03, .03, .035) if key.startswith("room:") else COLOR.get(key.split("@")[0], (.45, .4, .35))), 1); b.inputs["Roughness"].default_value = 1
    if "Specular IOR Level" in b.inputs: b.inputs["Specular IOR Level"].default_value = 0
    q = nt.nodes.new("ShaderNodeGroup"); q.node_tree = leaning(); nt.links.new(q.outputs[0], b.inputs["Normal"])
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
    out["mats"] = np.array([s.name for s in me.materials])
    ar = np.empty(len(me.polygons), np.float32); me.polygons.foreach_get("area", ar); tt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get("loop_total", tt); out["area"] = np.repeat(ar, tt)
    return out


# Nothing made by hand has a perfectly sharp corner, and it is the rounded edge that catches the light. By the size of the
# thing: (as thick as, metres rounded off). Rough and soft stuff is rounder.
ROUND = ((.05, .0022), (.12, .004), (.4, .0065), (1.5, .011), (99, .017))
WORN = {"stone": 1.7, "ashlar": 1.3, "flag": 1.4, "concrete": 1.3, "stucco": 1.4, "lime": 1.5, "plaster": 1.3, "quilt": 3, "leather": 3, "velvet": 3, "linen": 3, "wax": 2, "brass": .8, "iron": .8, "steel": .8, "glass": .7}
LEFT = ("pic:", "cut:", "mix:", "room:", "glow", "coal", "ember", "snow", "water", "thatch", "leaves", "hedge")


def distance(poly, x, z):
    """How far a point lies outside the ground people can walk on."""
    if len(poly) < 3 or inside(poly, x, z): return 0.0
    best = 1e9
    for i in range(len(poly)):
        (x1, z1), (x2, z2) = poly[i], poly[i - 1]; dx, dz = x2 - x1, z2 - z1; t = max(0, min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz + 1e-9))); best = min(best, math.hypot(x1 + dx * t - x, z1 + dz * t - z))
    return best


def round_edges(ob, poly, finest=1300):
    """Take the sharpness off outer corners, but only where a player can come close enough to see it: `finest` is how many
    pixels a metre fills one metre from the eye. Broad faces stay flat and the narrow new ones bend from one to the other."""
    me = ob.data; names = [m.name for m in me.materials]; skip = [n.startswith(LEFT) for n in names]; bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); before = sum(len(f.verts) - 2 for f in bm.faces); M = ob.matrix_world.copy()
    fresh = bm.faces.layers.int.new("fresh"); seen = set(); jobs = {}; lim = math.radians(33)
    for v0 in bm.verts:
        if v0 in seen: continue
        stack, piece = [v0], []; seen.add(v0)
        while stack:
            v = stack.pop(); piece.append(v)
            for e in v.link_edges:
                w = e.other_vert(v)
                if w not in seen: seen.add(w); stack.append(w)
        if len(piece) < 4: continue
        lo = [min(v.co[k] for v in piece) for k in range(3)]; hi = [max(v.co[k] for v in piece) for k in range(3)]; d = sorted(h - l for h, l in zip(hi, lo))
        if d[0] < .008 or d[2] < .25 and all(f.smooth for v in piece for f in v.link_faces): continue          # slivers, and small turned things that are round anyway
        size = min(next(w for t, w in ROUND if d[1] <= t or t == 99), d[0] * .2); edges = {e for v in piece for e in v.link_edges}
        for e in edges:
            fs = e.link_faces
            if len(fs) != 2 or not e.is_convex or skip[fs[0].material_index] or skip[fs[1].material_index]: continue
            if d[2] < .32 and fs[0].smooth and fs[1].smooth: continue                                       # a curl, a finger: shaded round already
            t = fs[0].normal.angle(fs[1].normal, 0)
            if not lim < t < 2.97: continue
            w = size * min(WORN.get(names[f.material_index].split("~")[0], 1) for f in fs); w = round(min(w, d[0] * .24), 4)
            if e.calc_length() < w * 2.6 or any(f.calc_length() < w * 1.4 for v in e.verts for f in v.link_edges if f is not e): continue
            far = 1e9
            for c in (e.verts[0].co, e.verts[1].co, (e.verts[0].co + e.verts[1].co) / 2): c = M @ c; far = min(far, math.hypot(distance(poly, c.x, -c.y), max(0, c.z - 2.3)))
            if w * finest < far + .8: continue
            jobs.setdefault(w, []).append(e)
    for w, es in jobs.items():
        es = [e for e in es if e.is_valid]
        if es:
            for f in bmesh.ops.bevel(bm, geom=es, offset=w, offset_type="OFFSET", profile_type="SUPERELLIPSE", segments=1, profile=.5, affect="EDGES", clamp_overlap=False, material=-1, loop_slide=True)["faces"]: f[fresh] = 1
    bm.normal_update(); normals = []
    def at(l, f):
        """The way an old face bends at one of its corners."""
        if not f.smooth: return f.normal
        n = Vector()
        for g in l.vert.link_faces:
            if g.smooth and not g[fresh]: n += g.normal * next(q for q in g.loops if q.vert is l.vert).calc_angle()
        return n.normalized() if n.length > 1e-6 else f.normal
    for f in bm.faces:
        for l in f.loops:
            if not f[fresh]: normals.append(at(l, f).copy()); continue
            old = [(g.calc_area(), g) for g in l.vert.link_faces if not g[fresh]]
            if old: g = max(old, key=lambda q: q[0])[1]; normals.append(at(next(q for q in g.loops if q.vert is l.vert), g).copy())
            else: normals.append(sum((g.normal for g in l.vert.link_faces), Vector()).normalized())
    after = sum(len(f.verts) - 2 for f in bm.faces); bm.to_mesh(me); bm.free(); me.attributes.remove(me.attributes["fresh"]); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); me.normals_split_custom_set([tuple(n) for n in normals]); me.update()
    return before, after


DRAWN = ((.16, .5), (.36, .35), (.60, .15))     # how far corners are drawn in, and how much each counts


def catcher(things, solid, lift=.004):
    """Corners of small things are often buried in their neighbours, and light baked there comes out black.
    So the light is caught by copies of each thing, its faces drawn in a little, more and much from their corners; a corner
    that lies inside something all the same does not count. All copies are one object: `things` = [(object, where it stands), ...],
    and the copies' corners follow each other in that order, once for each step of DRAWN. Gives the object and what each corner counts.
    No ray may see the copies: they lie on top of each other, and would take the light from one another."""
    from mathutils.bvhtree import BVHTree
    P, D, N, F, at = [], [], [], [], 0
    for o, M in things:
        me = o.data; n, m = len(me.loops), len(me.polygons)
        co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); vi = np.empty(n, np.int32); me.loops.foreach_get("vertex_index", vi); pos = co.reshape(-1, 3)[vi]
        start, total = np.empty(m, np.int32), np.empty(m, np.int32); me.polygons.foreach_get("loop_start", start); me.polygons.foreach_get("loop_total", total); fn = np.empty(m * 3, np.float32); me.polygons.foreach_get("normal", fn); fn = fn.reshape(-1, 3)
        pid = np.repeat(np.arange(m), total); mid = np.stack([np.bincount(pid, pos[:, k], m) for k in range(3)], -1) / total[:, None]
        no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get("vector", no); A = np.array(M); go = lambda v: v @ A[:3, :3].T
        P.append([go(mid[pid] + (pos - mid[pid]) * (1 - k) + fn[pid] * lift) + A[:3, 3] for k, _ in DRAWN]); D.append(go(fn[pid])); N.append(go(no.reshape(-1, 3))); F += [tuple(range(at + a, at + a + k)) for a, k in zip(start.tolist(), total.tolist())]; at += n
    V = [np.concatenate([p[i] for p in P]) for i in range(len(DRAWN))]; D = np.concatenate(D); N = np.concatenate(N); verts, polys, k = [], [], 0
    for o in solid: M = o.matrix_world; verts += [M @ v.co for v in o.data.vertices]; polys += [tuple(k + i for i in p.vertices) for p in o.data.polygons]; k = len(verts)
    tree = BVHTree.FromPolygons(verts, polys); W = np.zeros((len(DRAWN), at), np.float32)
    for i, (_, share) in enumerate(DRAWN):
        for j, (p, d) in enumerate(zip(V[i].tolist(), D.tolist())):
            hit = tree.ray_cast(p, d, 3.0); W[i, j] = share if hit[0] is None or (hit[1].dot(d) < 0 and hit[3] > .012) else .004
    c = bpy.data.meshes.new("catch"); c.from_pydata(np.concatenate(V).tolist(), [], [tuple(q + at * i for q in f) for i in range(len(DRAWN)) for f in F]); c.materials.append(material("probe"))
    c.polygons.foreach_set("use_smooth", np.ones(len(F) * len(DRAWN), bool)); c.normals_split_custom_set(np.concatenate([N] * len(DRAWN)).tolist())
    q = bpy.data.objects.new("catch", c); bpy.context.scene.collection.objects.link(q); q.hide_render = True; q.visible_shadow = q.visible_diffuse = q.visible_glossy = q.visible_transmission = q.visible_volume_scatter = False
    print(f"light on small things: {(W[0] < .01).mean() * 100:.1f} % of corners lie in something, {(W.max(0) < .01).mean() * 100:.1f} % wholly"); return q, W / W.sum(0)


# ------------------------------------------------------------------ plants
PLANTS = HERE.parent.parent.parent / "tools/scratch/3d/plants"
BARKS = {"bark-oak": (.13, .11, .09), "bark-fir": (.17, .10, .07), "bark-plane": (.36, .33, .26), "bark-palm": (.24, .20, .15), "bark-fig": (.20, .17, .13)}


def plant_mesh(kind, near=True, snow=False):
    """A plant grown by plants.py, as something that stands in the light and throws a shadow. Many can share one."""
    key = f"plant {kind} {near} {snow}"; me = bpy.data.meshes.get(key)
    if me: return me
    Z = np.load(PLANTS / f"{kind}.npz"); k = "near" if near else "far"; pos, uv, tri, mat, mats = (Z[f"{k}/{q}"] for q in ("pos", "uv", "tri", "mat", "mats")); me = bpy.data.meshes.new(key); me.from_pydata(np.stack([pos[:, 0], -pos[:, 2], pos[:, 1]], -1).tolist(), [], tri.tolist())
    for name in mats: me.materials.append(plant_material(str(name), snow))
    me.polygons.foreach_set("material_index", mat.astype(np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(tri), bool)); u = me.uv_layers.new(name="paint"); u.data.foreach_set("uv", uv[tri.ravel()].astype(np.float32).ravel()); me.update(); return me


def plant_material(name, snow):
    key = f"plant {name} {snow}"; m = bpy.data.materials.get(key)
    if m: return m
    m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value = 1
    if name.startswith("bark"): b.inputs["Base Color"].default_value = (*(np.array(BARKS[name]) * (1.6 if snow else 1)), 1); return m
    f = TEX / f"{leaf_picture(name, snow)}.webp"; uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "paint"; im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(str(f), check_existing=True); im.extension = "EXTEND"; nt.links.new(uv.outputs[0], im.inputs[0]); nt.links.new(im.outputs["Alpha"], b.inputs["Alpha"]); nt.links.new(im.outputs["Color"], b.inputs["Base Color"]); return m


def leaf_picture(name, snow):
    """Which picture dresses a plant: some have one for winter. The same rule is in src/world/plants.ts."""
    return {"leaf-fir-under": "leaf-fir"}.get(name, f"{name}-snow" if snow and name in ("leaf-twig", "leaf-fir") else name)


# Where the light for a plant is measured, low and high, in its own metres; the others at a fifth and two thirds of their height.
FEEL = {"areca": ((0, .62, 0), (0, 1.25, 0)), "boug": ((0, -1.2, .42), (0, .25, .42)), "bed": ((0, .86, .2), (0, 1.0, 0)), "ivy": ((0, .4, .18), (0, 1.3, .18))}


def set_plants(s):
    """Stand the plants in the scene. The nearer half is modelled finely. Gives them and the small cubes that feel their light."""
    obs, v, f, h = [], [], [], .02
    for p in s.plants:
        x, y, z = p["at"]; p["near"] = distance(s.data["bounds"], x, z) < (15 if p["kind"] in ("banyan", "rain", "oak", "plane") else 12); me = plant_mesh(p["kind"], p["near"], bool(s.data.get("snowy"))); o = bpy.data.objects.new("plant", me); o.location = to_blender(p["at"]); o.rotation_euler = (0, 0, math.radians(p["ry"])); o.scale = (p["s"][0], p["s"][2], p["s"][1]); bpy.context.scene.collection.objects.link(o); obs.append(o); top = max(q.co.z for q in me.vertices); F = FEEL.get(p["kind"], ((0, top * .2, 0), (0, top * .68, 0))); p["top"] = round(max(.2, F[1][1] * p["s"][1]), 2); a = math.radians(p["ry"])
        for q in F:
            q = [q[k] * p["s"][k] for k in range(3)]; c = Vector((x + q[0] * math.cos(a) + q[2] * math.sin(a), y + q[1], z - q[0] * math.sin(a) + q[2] * math.cos(a)))
            for ax, sg in ((0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)):
                n = Vector((0, 0, 0)); n[ax] = sg; t = Vector((0, 0, 0)); t[(ax + 1) % 3] = 1; b = n.cross(t); k = len(v); v += [to_blender(c + n * h + (t * i + b * j) * h) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f.append((k, k + 1, k + 2, k + 3))
    if not obs: return [], None
    me = bpy.data.meshes.new("feelers"); me.from_pydata(v, [], f); me.materials.append(material("probe")); q = bpy.data.objects.new("feelers", me); bpy.context.scene.collection.objects.link(q); q.hide_render = True; return obs, q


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
    probes = probe_cubes(s); plants, feelers = set_plants(s); s.data["plants"] = s.plants; s.data["sown"] = s.sown
    for n, o in movers.items():
        d = s.data["movers"][n]; o.location = to_blender(d["at"]); o.rotation_euler = (0, 0, math.radians(d["ry"]))
    bpy.context.view_layer.update()
    # A second set of texture coordinates, for light only.
    bpy.ops.object.select_all(action="DESELECT"); big.select_set(True); bpy.context.view_layer.objects.active = big
    lm = big.data.uv_layers.new(name="light"); big.data.uv_layers.active = lm
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    whole_ground(big, big.data.uv_layers["light"], s.data["bounds"])
    if weights: weigh(big, big.data.uv_layers["light"], weights, s.data["bounds"])
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, rotate_method="CARDINAL", margin_method="FRACTION", margin=2.2 / light, shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")
    # Edges are rounded after that: the narrow new faces share the patch of light of the face they were cut from.
    cut = [round_edges(o, s.data["bounds"]) for o in [big, small, *movers.values()] if o]
    print(f"built and unwrapped in {time.time() - t0:.0f}s: {len(big.data.polygons)} big faces, {len(small.data.polygons) if small else 0} small, {len(probes.data.polygons) // 6} probes; rounding took {sum(c[0] for c in cut)} triangles to {sum(c[1] for c in cut)}")
    img, half = [bpy.data.images.new(n, k, k, float_buffer=True) for n, k in (("light", light), ("half", light // 2))]; shots = []
    for m in big.data.materials:
        nt = m.node_tree; n = nt.nodes.new("ShaderNodeTexImage"); n.image = img; nt.nodes.active = n; shots.append(n)
    # Doors and drawers catch light twice, shut and open, so that nothing opens onto black. So does a thing that flies (`pose`: how far
    # from its place, then its turns round x, y and z as the game gives them).
    things = [(o, o.matrix_world.copy()) for o in [small, *movers.values()] if o]; spans, at = [], 0
    for n, o in movers.items():
        d = s.data["movers"][n]
        if d.get("open") or d.get("slide"): r = math.radians(d["ry"]); k = d.get("slide", 0); p = d["at"]; things.append((o, Matrix.Translation(to_blender((p[0] + math.sin(r) * k, p[1], p[2] + math.cos(r) * k))) @ Matrix.Rotation(r + math.radians(d.get("open", 0)), 4, "Z")))
        if d.get("pose"): q = d["pose"]; up = Matrix.Rotation(math.pi / 2, 4, "X"); T = Matrix.Translation([a + b for a, b in zip(d["at"], q[:3])]); things.append((o, up @ T @ Matrix.Rotation(q[3], 4, "X") @ Matrix.Rotation(q[4], 4, "Y") @ Matrix.Rotation(q[5], 4, "Z") @ up.inverted()))
    for o, _ in things: spans.append((o, at, at + len(o.data.loops))); at = spans[-1][2]
    catch, counts = catcher(things, [o for o in [big, small, *movers.values()] if o]) if things else (None, None)
    bk = sc.render.bake; bk.use_pass_color = False; bk.use_pass_direct = True; bk.use_pass_indirect = True; bk.margin = 3; bk.margin_type = "EXTEND"
    for n, o in movers.items(): o.hide_render = bool(s.data["movers"][n].get("ghost"))
    def only(o): bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    def shine(gs):
        """Only the lights of these groups are on. The sky belongs to the lights that never change."""
        for k, obs in lamps.items():
            for o in obs: o.hide_render = k not in gs
        bg.inputs[1].default_value = sky_power if None in gs else 0
    def picture(im, n):
        for q in shots: q.image = im
        bk.target = "IMAGE_TEXTURES"; probes.hide_render = True; sc.cycles.samples = n; only(big); bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_clear=True)
        k = im.size[0]; px = np.empty(k * k * 4, np.float32); im.pixels.foreach_get(px); return px.reshape(k, k, 4)[::-1, :, :3].astype(np.float16)
    def corners(o, key, n):
        o.hide_render = False; bk.target = "VERTEX_COLORS"; sc.cycles.samples = n; only(o); a = o.data.color_attributes.new(key, "FLOAT_COLOR", "CORNER"); o.data.color_attributes.active_color = a
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}); c = np.empty(len(o.data.loops) * 4, np.float32); o.data.color_attributes[key].data.foreach_get("color", c); c = c.reshape(-1, 4); return (c.reshape(len(DRAWN), -1, 4) * counts[..., None]).sum(0) if o is catch else c
    def hand_out(got):
        """Give each small thing the light its copy caught: shut or open, whichever is brighter (judged by the first of `got`)."""
        done = {}
        for o, a, b in spans:
            if o not in done: done[o] = {k: c[a:b].copy() for k, c in got.items()}
            else: k0 = next(iter(got)); w = got[k0][a:b, :3].sum(1) > done[o][k0][:, :3].sum(1); [done[o][k].__setitem__(w, c[a:b][w]) for k, c in got.items()]
        for o, d in done.items():
            for k, c in d.items(): o.data.color_attributes.new(k, "FLOAT_COLOR", "CORNER").data.foreach_set("color", c.ravel())
    maps = {}
    for g in [None, *s.groups]:
        # One pass per group: only its own lights are on, and only the first pass sees the sky.
        key = g or "base"; shine([g]); lean(); maps[key] = picture(img, samples); probes.hide_render = False; n = max(64, samples // 2); corners(probes, key, n)
        if feelers:
            # A plant's own light: without the plants, which shade themselves in the game, and without the moon, which it adds live.
            probes.hide_render = True; hid = plants + [o for o in lamps[None] if o.name.startswith("moon")]
            for o in hid: o.hide_render = True
            corners(feelers, key, 128); feelers.hide_render = True; probes.hide_render = False
            for o in plants: o.hide_render = False
            shine([g])
        probes.hide_render = True
        if catch: hand_out({key: corners(catch, key, n)}); catch.hide_render = True
        print(f"light '{key}' in {time.time() - t0:.0f}s")
    # Then where the light comes from: once for the fixed lights, once for all the changing ones together.
    for key, gs in (("dir", [None]), ("gdir", s.groups)):
        if not gs or not any(lamps[g] for g in gs) and key == "gdir": continue
        shine(gs); got = {}
        if key == "gdir":
            for g in gs:
                for o in lamps[g]: o.data.energy *= s.data["groups"][g]["level"] or .35
        for i, v in enumerate(((0, 0, 1), *LEAN)):
            lean(v); maps[f"{key}{i}"] = picture(half, max(24, samples * 2 // 5))
            if catch: got[f"{key}{i}"] = corners(catch, f"{key}{i}", 64); catch.hide_render = True
        if got: hand_out(got)
        print(f"light '{key}' in {time.time() - t0:.0f}s")
    # Every lamp goes along, for the shadows and halos the game works out by itself.
    white = lambda L: [1, 1, 1] if L["group"] else [round(float(c), 3) for c in L["color"]]
    s.data["lamps"] = [{"at": [round(float(c), 3) for c in L["at"]], "color": white(L), "power": round(float(L["power"]), 3), "size": round(float(L["size"]), 3), "kind": L["kind"], "aim": [round(float(c), 3) for c in L["aim"]], **({"angle": L["area"] or 70} if L["kind"] == "spot" else {}), **({"area": [round(float(c), 3) for c in L["area"]]} if L["kind"] == "area" else {}), **({"group": L["group"]} if L["group"] else {})} for L in s.lights]
    if moon: s.data["lamps"].append({"at": [0, 0, 0], "color": list(moon["color"]), "power": moon["power"], "size": moon.get("soft", 6), "kind": "sun", "aim": list(moon["aim"])})
    d = WORK / s.name; d.mkdir(parents=True, exist_ok=True)
    pack = {f"big/{k}": v for k, v in arrays(big).items()}
    if small: pack |= {f"small/{k}": v for k, v in arrays(small).items()}
    for n, o in movers.items(): pack |= {f"mover:{n}/{k}": v for k, v in arrays(o).items()}
    if feelers: pack |= {"plants/" + k: v.reshape(-1, 12, 4, 3).mean(2) for k, v in arrays(feelers).items() if k.startswith("lit_")}
    P = arrays(probes); pack |= {"probes/" + k: v.reshape(-1, 6, 4, 3).mean(2) for k, v in P.items() if k.startswith("lit_")}
    pack |= {"light/" + k: v for k, v in maps.items()}
    np.savez(d / "mesh.npz", **pack); (d / "place.json").write_text(json.dumps(s.data))
    print(f"done in {time.time() - t0:.0f}s -> {d}")


def whole_ground(ob, layer, bounds):
    """Ground, drifts and other soft shapes that face the sky must not be cut into pieces of light map: on smooth snow the cuts show as lines.
    Each is laid out in one piece, seen from above; far from where people walk it gets less room."""
    me = ob.data; n, m = len(me.loops), len(me.polygons); uv = np.empty(n * 2, np.float32); layer.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); vi = np.empty(n, np.int32); me.loops.foreach_get("vertex_index", vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); pos = co.reshape(-1, 3)[vi]
    nor = np.empty(m * 3, np.float32); me.polygons.foreach_get("normal", nor); up = nor.reshape(-1, 3)[:, 2] > .5; area = np.empty(m, np.float32); me.polygons.foreach_get("area", area); start = np.empty(m, np.int32); me.polygons.foreach_get("loop_start", start); total = np.empty(m, np.int32); me.polygons.foreach_get("loop_total", total)
    def joined(keys):
        p = list(range(m))
        def find(a):
            while p[a] != a: p[a] = p[p[a]]; a = p[a]
            return a
        seen = {}
        for f, k in keys:
            a, b = find(seen.setdefault(k, f)), find(f)
            if a != b: p[a] = b
        return [find(f) for f in range(m)]
    V, S, T = vi.tolist(), start.tolist(), total.tolist(); r = np.round(uv, 5).tolist(); isle = joined((f, (V[l], r[l][0], r[l][1])) for f in range(m) for l in range(S[f], S[f] + T[f])); U = up.tolist()
    heap = joined((f, (min(a, b), max(a, b))) for f in range(m) if U[f] for i in range(T[f]) for a, b in ((V[S[f] + i], V[S[f] + (i + 1) % T[f]]),)); groups = {}
    for f in range(m):
        if U[f]: groups.setdefault(heap[f], []).append(f)
    nxt = np.arange(n) + 1; nxt[start + total - 1] = start; size = np.abs(np.bincount(np.repeat(np.arange(m), total), uv[:, 0] * uv[nxt, 1] - uv[nxt, 0] * uv[:, 1], m)) / 2; k = math.sqrt(size.sum() / area.sum()); B = np.array(bounds); lo, hi = np.array((B[:, 0].min(), -B[:, 1].max())) - 3, np.array((B[:, 0].max(), -B[:, 1].min())) + 3; put = 0
    for fs in groups.values():
        if len(fs) < 2 or len({isle[f] for f in fs}) < 2: continue
        L = np.concatenate([np.arange(S[f], S[f] + T[f]) for f in fs]); q = pos[L, :2]
        if area[fs].sum() > 150: q = np.clip(q, lo, hi) + (np.minimum(q - lo, 0) + np.maximum(q - hi, 0)) * .34
        uv[L] = q * k + (put % 40) * 200.0 + np.array((0, put // 40 * 200.0)); put += 1
    layer.data.foreach_set("uv", uv.ravel()); print(f"{put} stretches of ground in one piece each")


def weigh(ob, layer, weights, bounds=None):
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
        if area > 150 and bounds and ps[0].normal.z > .5: c = Vector((sum(b[0] for b in bounds) / len(bounds), -sum(b[1] for b in bounds) / len(bounds), 0))
        k = weights(Vector((c.x, c.z, -c.y)), names[ps[0].material_index]); L = [l for p in ps for l in p.loop_indices]; mid = uv[L].mean(0); uv[L] = mid + (uv[L] - mid) * k
    layer.data.foreach_set("uv", uv.ravel())
