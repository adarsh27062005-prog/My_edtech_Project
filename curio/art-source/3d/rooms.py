"""Rooms and what stands in them. Walls face inwards only. Everything is drawn in the current frame of the set."""
from builds import *
import fronts

COLD = (.40, .56, 1.0)
r2 = lambda *a: [round(x, 3) for x in a]


# ---------------------------------------------------------------- the shell
@contextmanager
def on_wall(s, w, d, side):
    """Frame of one wall of a w x d room: its middle at the origin, x along it (left to right as you face it), z into the room."""
    x, z, ry = {"back": (0, -d / 2, 0), "right": (w / 2, 0, -90), "front": (0, d / 2, 180), "left": (-w / 2, 0, 90)}[side]
    with s.at(x, 0, z, ry): yield s


def shell(s, w, d, h, wall="lime", floor="floor", ceil="plaster", holes=None, dado=None, beams=(), across=False, reveal=.26, reveal_mat=None, skirt=True, cornice=False, turn=False, gaps=None):
    """Four walls, floor and ceiling. holes = {"back": [(x0, y0, x1, y1), ...]} in each wall's own frame.
    gaps = {"back": [(x0, x1), ...]}: where doors and the like interrupt the panelling. dado = (material, height). beams = where along x (or z, with across) the ceiling beams run."""
    holes = holes or {}; wall = wall if isinstance(wall, dict) else {k: wall for k in ("back", "right", "front", "left")}
    s.quad((-w / 2, 0, d / 2), (w / 2, 0, d / 2), (w / 2, 0, -d / 2), (-w / 2, 0, -d / 2), floor, turn=turn)
    if ceil: s.quad((-w / 2, h, -d / 2), (w / 2, h, -d / 2), (w / 2, h, d / 2), (-w / 2, h, d / 2), ceil)
    for side, L in (("back", w), ("right", d), ("front", w), ("left", d)):
        H = holes.get(side, [])
        with on_wall(s, w, d, side):
            s.wall((-L / 2, 0), (L / 2, 0), 0, h, wall[side], thick=reveal if H else 0, holes=[(a + L / 2, b, c + L / 2, e) for a, b, c, e in H], back=False, reveal=reveal_mat or wall[side])
            s.block(0, -.15, L + .6, .3, h=h)
            # what runs along the foot of the wall stops at the doors
            low = lambda y: sorted([(a, c) for a, b, c, e in H if b < y] + list((gaps or {}).get(side, [])))
            def runs(y):
                x = -L / 2
                for a, c in low(y):
                    if a - x > .02: yield x, a
                    x = max(x, c)
                if L / 2 - x > .02: yield x, L / 2
            if dado:
                m, y1 = dado
                for a, b in runs(y1 - .1):
                    s.quad((a, 0, .035), (b, 0, .035), (b, y1, .035), (a, y1, .035), m)
                    s.box((a + b) / 2, y1, .04, b - a, .06, .08, "timber", skip="b")
            if skirt:
                for a, b in runs(.1): s.box((a + b) / 2, 0, .03 if not dado else .055, b - a, .15, .05, "timber", skip="bu")
            if cornice: s.box(0, h - .12, .05, L, .12, .1, cornice, skip="bt")
    for p in beams:
        if across: s.box(0, h - .2, p, w, .2, .2, "timber", skip="t", turn=False)
        else: s.box(p, h - .2, 0, .2, .2, d, "timber", skip="t")
    s.data["indoor"] = True; s.data["ceiling"] = h
    m = .02; s.data["bounds"] = [(-w / 2 + m, d / 2 - m), (w / 2 - m, d / 2 - m), (w / 2 - m, -d / 2 + m), (-w / 2 + m, -d / 2 + m)]


def vista(s, pic, x, y, z, w, h, back=-.42, side=.9, up=.7):
    """The painted view outside a window: the picture itself, and its mirror image bent forward to the wall all round it, so that no angle looks past its edge."""
    U = [-side / w, 0, 1, 1 + side / w]; V = [-up / h, 0, 1, 1 + up / h]; out = lambda k: 0 if 0 <= k <= 1 else 1
    P = lambda i, j: (x - w / 2 + w * (U[i] if 0 <= U[i] <= 1 else (-.35 * side / w if i == 0 else 1 + .35 * side / w)), y + h * (V[j] if 0 <= V[j] <= 1 else (-.35 * up / h if j == 0 else 1 + .35 * up / h)), back if out(U[i]) or out(V[j]) else z)
    m = lambda k: -k if k < 0 else 2 - k if k > 1 else k
    for i in range(3):
        for j in range(3): q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; s.face([P(*c) for c in q], pic, [(m(U[a]), m(V[b])) for a, b in q])


def glazing(s, x, y, w, h, kind="win-tall-dark", reveal=.26, power=30, group=None, color=COLD, sill="timber", frame=True, pitch=-.45):
    """A window set deep in its hole, with cold light falling in."""
    s.picture(f"pic:{kind}", x, y, -reveal + .02, w, h); s.quad((x - w / 2 - .3, y - .3, -reveal - .012), (x + w / 2 + .3, y - .3, -reveal - .012), (x + w / 2 + .3, y + h + .3, -reveal - .012), (x - w / 2 - .3, y + h + .3, -reveal - .012), "timber")
    s.box(x, y - .05, -reveal / 2 + .05, w + .14, .064, reveal + .12, sill)          # a little above the wall's own edge, or the two fight for the same spot
    if frame:
        for k in (-1, 1): s.box(x + k * (w / 2 + .05), y - .02, .015, .1, h + .1, .05, "timber", skip="b")
        s.box(x, y + h, .02, w + .3, .12, .07, "timber", skip="b")
    if power: s.lamp(x, y + h * .5, .16, color, power * w * h, kind="area", area=(w * .8, h * .8), aim=(0, pitch, 1), group=group)


def door_in(s, x, kind="door-cottage", w=1.0, h=2.1, z=.03, exit=None, stand=1.0, mat="timber", look=1.35):
    """A closed door seen from inside."""
    s.picture(f"pic:{kind}", x, 0, z, w, h)
    for k in (-1, 1): s.box(x + k * (w / 2 + .06), 0, .05, .13, h + .02, .1, mat, skip="bu")
    s.box(x, h, .06, w + .36, .16, .13, mat, skip="b")
    if exit: s.exit(exit, (x, stand), (x, look, .1))


def leaf(s, name, x, kind, w, h, z=0, open_=0, hinge=-1, thick=.05, on=None):
    """A door that can swing. hinge = -1 left, 1 right, seen from the front. open_ = degrees it stands open in the bake. `on(x)` hangs
    bolts and locks on it, x being its middle. The game swings a shut one by 78 to 85 degrees, so it gets light for that as well."""
    with s.mover(name, x + hinge * w / 2, 0, z, open_ * -hinge, w=w, **({} if open_ else {"open": 80})):
        X = -hinge * w / 2; made = fronts.MODELS.get(kind)
        if on: on(X)
        if made:
            with s.at(X, 0, .02), s.mirror(hinge > 0): made(s, w, h, kind, leaf=True)
            with s.at(X, 0, -.02, 180), s.mirror(hinge < 0): made(s, w, h, kind, leaf=True, back=True)
            return
        s.picture(f"pic:{kind}", X, 0, thick / 2, w, h, flip=hinge > 0); s.picture(f"pic:{kind}", X, 0, -thick / 2, w, h, ry=0) if False else s.face([(X + w / 2, 0, -thick / 2), (X - w / 2, 0, -thick / 2), (X - w / 2, h, -thick / 2), (X + w / 2, h, -thick / 2)], f"pic:{kind}", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
        s.box(X, 0, 0, w, h, thick * .96, "timber", skip="fb")


def frame(s, name, x, y, w, h=None, z=0, tilt=4, deep=.04):
    """A picture on the wall, hanging a little forward at the top. y = its middle."""
    R = {"frame-man": .79, "frame-horse": 1.066, "frame-hill": 1.44, "frame-cross": .81}; h = h or w / R.get(name, 1)
    with s.at(x, y - h / 2, z + .02, 0, tilt):
        s.picture(f"pic:{name}", 0, 0, deep, w, h)
        if name != "frame-man": s.box(0, 0, deep / 2, w * .97, h * .97, deep * .9, "timber", skip="f")
        if name == "frame-cross": s.quad((-w * .4, h * .1, deep * .55), (w * .4, h * .1, deep * .55), (w * .4, h * .9, deep * .55), (-w * .4, h * .9, deep * .55), "cream")


# ---------------------------------------------------------------- soft things
def soft(s, x, y, z, w, h, d, mat, n=3.4, ry=0, rx=0, rz=0, nu=18, nv=9, sag=0.0, size=None):
    """A stuffed shape: something between a box and an egg. x, z = middle; y = underside."""
    e = 2 / n; p = lambda t: math.copysign(abs(t) ** e, t)
    def f(u, v):
        a, b = -u * math.tau, (v - .5) * math.pi; c = p(math.cos(b)); X, Z = c * p(math.cos(a)), c * p(math.sin(a)); Y_ = p(math.sin(b))
        return (X * w / 2, h / 2 + Y_ * h / 2 - (sag * (1 - X * X) * (1 - Z * Z) if Y_ > 0 else 0), Z * d / 2)
    with s.at(x, y, z, ry, rx, rz): s.grid(f, nu, nv, mat, size=size)


def drape(s, x0, x1, y0, y1, z, mat="velvet", folds=6, deep=.05, tie=None, side=1, nu=None, nv=14, back=False):
    """A curtain in real folds. tie = height of the band that gathers it towards one side (side = -1 left, 1 right)."""
    w = x1 - x0; ph = s.rng.random() * 6
    def f(u, v):
        y = y0 + (y1 - y0) * v; x = x0 + w * u; k = 1
        if tie:
            t = (y - tie) / (y1 - tie) if y > tie else (tie - y) / (tie - y0); g = (1 - smoothstep(0, 1, t) * (.92 if y > tie else .62)); k = 1 - g * .72
            edge = x1 if side > 0 else x0; x = edge + (x - edge) * k
        return (x, y, z + deep * math.sin(u * folds * math.tau + ph) * (.55 + .45 * (1 - v)) / max(k, .5) + .012 * math.sin(u * folds * 2.3 * math.tau))
    n = nu or folds * 7
    s.grid(f, n, nv, mat, uv=lambda u, v: (u * folds / 9, (y0 + (y1 - y0) * v) / 3))
    if back: s.grid(lambda u, v: f(1 - u, v), n, nv, mat, uv=lambda u, v: ((1 - u) * folds / 9, (y0 + (y1 - y0) * v) / 3))
    if tie:
        ex = (x1 if side > 0 else x0) - side * w * .15; s.beam((ex - w * .17, tie, z + .05), (ex + w * .17, tie + .03, z + .05), deep * 2.6, .05, "brass")


def rug(s, x, z, w=2.6, d=1.6, ry=0, name="carpet", y=.012):
    with s.at(x, y, z, ry): s.face([(-w / 2, 0, d / 2), (w / 2, 0, d / 2), (w / 2, 0, -d / 2), (-w / 2, 0, -d / 2)], f"pic:{name}", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])


def sheet(s, name, x, y, z, w, d, ry=0):
    """A paper, an open book: a flat picture lying on something."""
    rug(s, x, z, w, d, ry, name, y)


# ---------------------------------------------------------------- joinery
def turned(s, x, y0, y1, z, r=.035, mat="oak", seg=8):
    h = y1 - y0; s.lathe(x, y0, z, [(r * .7, 0), (r * .8, h * .06), (r * .55, h * .1), (r, h * .2), (r * .9, h * .45), (r * .55, h * .52), (r * .95, h * .58), (r * .85, h * .9), (r * 1.05, h * .92), (r * 1.05, h)], seg, mat)


def table(s, x, z, w=1.2, d=.8, h=.74, ry=0, mat="oak", top="floor", block=True, drawer=False):
    with s.at(x, 0, z, ry):
        with s.props():
            for a in (-1, 1):
                for b in (-1, 1): turned(s, a * (w / 2 - .09), 0, h - .05, b * (d / 2 - .09), .042, mat)
            for b in (-1, 1): s.box(0, h - .16, b * (d / 2 - .09), w - .22, .11, .03, mat); s.box(b * (w / 2 - .09), h - .16, 0, .03, .11, d - .22, mat)
            if drawer: s.box(0, h - .155, d / 2 - .07, w * .42, .1, .02, "floor"); s.lathe(0, h - .1, d / 2 - .05, [(.018, 0), (0, .02)], 6, "brass")
        s.box(0, h - .045, 0, w, .045, d, top, turn=w > d)
        if block: s.block(0, 0, w, d, h=h)
    return h


def chair(s, x, z, ry=0, mat="oak", block=True, y=0, arms=False, tilt=0, cushion=None):
    """A stick-back chair. Its front looks along +z."""
    with s.at(x, y, z, ry, 0, tilt), s.props():
        for a in (-1, 1):
            s.beam((a * .2, 0, .19), (a * .165, .44, .15), .036, .036, mat, ends=False); s.beam((a * .19, 0, -.21), (a * .15, .44, -.15), .036, .036, mat, ends=False)
            s.beam((a * .185, .16, .185), (a * .18, .16, -.19), .024, .024, mat, ends=False); s.beam((a * .16, .45, -.17), (a * .2, 1.0, -.27), .038, .038, mat)
        s.beam((-.18, .17, 0), (.18, .17, 0), .024, .024, mat, ends=False)
        s.box(0, .44, 0, .43, .04, .42, mat)
        for i in range(4): t = -.105 + i * .07; s.beam((t, .47, -.18), (t * 1.2, .95, -.262), .018, .018, mat, ends=False)
        s.beam((-.22, .96, -.265), (.22, .96, -.265), .03, .11, mat)
        if arms:
            for a in (-1, 1): s.beam((a * .235, .70, -.22), (a * .25, .68, .16), .05, .032, mat); s.beam((a * .2, .46, .13), (a * .245, .68, .13), .03, .03, mat, ends=False)
        if cushion: soft(s, 0, .475, .01, .4, .09, .39, cushion, 4, nu=14, nv=6)
    if block: s.round(x, z, .27, .9)


def stool(s, x, z, h=.68, r=.17, mat="oak", block=True):
    with s.props():
        s.lathe(x, h - .05, z, [(r * .9, 0), (r, .015), (r, .04), (r * .92, .05), (0, .046)], 12, mat)
        for i in range(4):
            a = i / 4 * math.tau + .5; s.beam((x + math.cos(a) * r * 1.15, 0, z + math.sin(a) * r * 1.15), (x + math.cos(a) * r * .6, h - .05, z + math.sin(a) * r * .6), .034, .034, mat, ends=False)
    if block: s.round(x, z, r + .03, h)


def panels(s, w, y0, y1, n, z=0, mat="timber", inner="panel", deep=.03):
    """A panelled front: rails and stiles standing proud of boards."""
    s.quad((-w / 2, y0, z), (w / 2, y0, z), (w / 2, y1, z), (-w / 2, y1, z), inner); t = .09
    for y in (y0 + t / 2, y1 - t / 2): s.beam((-w / 2, y, z + deep / 2), (w / 2, y, z + deep / 2), deep, t, mat)
    for i in range(n + 1): x = -w / 2 + t / 2 + i * (w - t) / n; s.box(x, y0 + t, z + deep / 2, t, y1 - y0 - t * 2, deep, mat, skip="btu")


def cupboard(s, w, h, d, n=2, mat="timber", inner="panel", top="timber", y=0):
    """A box with a panelled front, its back at z=0."""
    s.box(0, y, d / 2, w, h, d, mat, skip="fbtu")
    with s.at(0, 0, d): panels(s, w, y, y + h, n, 0, mat, inner)
    s.box(0, y + h, d / 2 + .02, w + .06, .045, d + .06, top, turn=True)


def shelves(s, w, h, d, rows, y0=0, mat="timber", back="panel", sides=True, stock=None, top=True):
    """Open shelves with their back at z=0. rows = heights of the boards. stock(row, y, room) fills one."""
    if back: s.quad((-w / 2, y0, .01), (w / 2, y0, .01), (w / 2, y0 + h, .01), (-w / 2, y0 + h, .01), back)
    if sides:
        for k in (-1, 1): s.box(k * (w / 2 - .02), y0, d / 2, .04, h, d, mat, skip="b")
    for i, y in enumerate(rows):
        s.box(0, y - .03, d / 2, w - (.08 if sides else 0), .03, d, mat, skip="b", turn=True)
        if stock: stock(i, y, (rows[i + 1] - .03 if i + 1 < len(rows) else y0 + h) - y)
    if top: s.box(0, y0 + h, d / 2 + .02, w + .08, .07, d + .06, mat)


RATIO = {"books-a": 2.19, "books-b": 2.05, "s-quilts": 2.87, "s-hats": 3.14, "s-boots": 2.61, "s-cloth": 2.73, "s-jars": 2.44, "s-food": 2.13}


def row(s, names, x0, x1, y, h, z=.12, gap=.02, deep=.1, light=None):
    """Painted goods side by side along a shelf, cut to fit."""
    x = x0; i = s.rng.randrange(len(names))
    with s.props():
        while x < x1 - .12:
            n = names[i % len(names)]; i += 1; hh = h * s.rng.uniform(.9, 1); w = hh * RATIO[n]
            if x + w > x1:
                k = (x1 - x) / w
                if k < .3: break
                zz = z + s.rng.uniform(-.02, .02); s.face([(x, y, zz), (x1, y, zz), (x1, y + hh, zz), (x, y + hh, zz)], f"pic:{n}", uvs=[(0, 0), (k, 0), (k, 1), (0, 1)]); break
            s.picture(f"pic:{n}", x + w / 2, y, z + s.rng.uniform(-.02, .02), w, hh)
            if deep and n.startswith("books"): s.box(x + w / 2, y, z - deep / 2 - .02, w * .96, hh * .8, deep, "brown", skip="fbu")
            x += w + gap


def bookcase(s, w, h, d=.3, n=5, low=0.0):
    """Books from side to side. Its back at z=0. low = height of the cupboard underneath."""
    if low:
        with s.at(0, 0, 0): cupboard(s, w, low, d + .1, max(2, round(w / .5)))
    step = (h - low - .1) / n; rows = [low + .08 + i * step for i in range(n)]
    shelves(s, w, h - low, d, rows, low, stock=lambda i, y, room: row(s, ["books-a", "books-b"], -w / 2 + .05, w / 2 - .05, y, min(room * .84, .31), z=d * .66))


LUMP = [(0, 1, 0)] + [(.894 * math.cos(i * math.tau / 5), .447, .894 * math.sin(i * math.tau / 5)) for i in range(5)] + [(.894 * math.cos((i + .5) * math.tau / 5), -.447, .894 * math.sin((i + .5) * math.tau / 5)) for i in range(5)] + [(0, -1, 0)]
FACETS = [q for i in range(5) for q in ((0, 1 + (i + 1) % 5, 1 + i), (1 + i, 1 + (i + 1) % 5, 6 + i), (1 + (i + 1) % 5, 6 + (i + 1) % 5, 6 + i), (11, 6 + i, 6 + (i + 1) % 5))]


def coals(s, x, y, z, w, d, mat="ember", n=46):
    """A bed of burning coal, heaped highest in the middle. "ember" glows on the underside of every lump and is black with ash on top; its paint coordinates say how far up a corner lies (0 below, 1 on top) and which lump it is (see SHINE in paint.ts)."""
    r = random.Random(11)
    with s.at(x, y, z):
        s.grid(lambda u, v: (math.cos(-math.tau * u) * w * .46 * (1 - v), .075 * math.sin(v * math.pi / 2), math.sin(-math.tau * u) * d * .46 * (1 - v)), 14, 3, mat, uv=lambda u, v: (.04, .5))
        for i in range(n):
            q = math.sqrt((i + .5) / n); a = i * 2.39996; k = r.uniform(.028, .050); c = (math.cos(a) * q * w / 2, .010 + .085 * (1 - q * q) + k * .35, math.sin(a) * q * d / 2); own = .06 + .88 * r.random()
            with s.at(*c, r.uniform(0, 360), r.uniform(-30, 30), r.uniform(-30, 30)):
                P = [tuple(e * k * r.uniform(.74, 1.16) for e in p) for p in LUMP]; o = s.w((0, 0, 0)).y; up = [min(.97, max(.03, .5 + .44 * (s.w(p).y - o) / k)) for p in P]
                for f in FACETS: s.face([P[j] for j in f], mat, uvs=[(up[j], own) for j in f])


def log(s, a, b, r, mat="bark", seed=1, seg=14):
    """A length of trunk, none too round. Made of "ember" it is charred on top and burns from below."""
    a, b = Vector(a), Vector(b); T = (b - a).normalized(); side = T.cross(Vector((0, 1, 0))).normalized(); up = side.cross(T); q = random.Random(seed); own = .06 + .88 * q.random(); hot = mat.startswith("ember"); ph = [q.uniform(0, 6.28) for _ in range(5)]; L = (b - a).length
    def at(u, v): t = -math.tau * u; k = r * (1 + .07 * math.sin(2 * t + ph[0] + v * 2) + .05 * math.sin(3 * t + ph[1] - v * 5) + .05 * math.sin(v * 9 + ph[2] + t)); return a + T * (L * v) + (side * math.cos(t) + up * math.sin(t)) * k
    s.grid(at, seg, 6, mat, uv=(lambda u, v: (.5 + .46 * math.sin(-math.tau * u), own)) if hot else (lambda u, v: (u * math.tau * r, v * L)))
    for v in (0, 1): P = [at(i / seg, v) for i in range(seg)]; s.face(P if v else P[::-1], "oak" if mat == "bark" else mat, uvs=[(.42, own) if hot else (p.x, p.y) for p in (P if v else P[::-1])])


def fireplace(s, x, h, w=1.9, ow=1.05, oh=1.0, d=.55, mat="stone", mantel="timber", lit=True, group=None, power=150, inner="brick", top=None, arch=True, slab="flag"):
    """Chimney breast on a wall. Fire inside, hearth stone in front."""
    top = top or h; j = (w - ow) / 2
    with s.at(x, 0, 0):
        for k in (-1, 1): X = k * (w / 2 - j / 2); s.quad((X - j / 2, 0, d), (X + j / 2, 0, d), (X + j / 2, oh, d), (X - j / 2, oh, d), mat)
        s.quad((-w / 2, oh, d), (w / 2, oh, d), (w / 2, top, d), (-w / 2, top, d), mat)
        s.quad((w / 2, 0, d), (w / 2, 0, 0), (w / 2, top, 0), (w / 2, top, d), mat); s.quad((-w / 2, 0, 0), (-w / 2, 0, d), (-w / 2, top, d), (-w / 2, top, 0), mat)
        # the opening, narrowing towards the back
        b = ow * .36; z0 = .1; f = ow / 2
        if inner == "brick":                                                    # years of fires: black in the middle of the back and up towards the flue
            sooted = "mix:brick|sootbrick|sootbrick|w"; e = math.hypot(f - b, d - z0)
            s.grid(lambda u, v: (-b + 2 * b * u, oh * v, z0), 8, 8, sooted, uv=lambda u, v: (-b + 2 * b * u, oh * v), smooth=False, col=lambda u, v: .44 + .42 * math.exp(-((u - .5) / .33) ** 2) * (.6 + .4 * v) + .08 * v)
            for k in (-1, 1): s.grid(lambda u, v, k=k: ((-f + (f - b) * u, oh * v, d + (z0 - d) * u) if k < 0 else (b + (f - b) * u, oh * v, z0 + (d - z0) * u)), 6, 8, sooted, uv=lambda u, v, k=k: (e * u + k * 2, oh * v), smooth=False, col=lambda u, v, k=k: .34 + .26 * (u if k < 0 else 1 - u) + .14 * v)
        else: s.quad((-b, 0, z0), (b, 0, z0), (b, oh, z0), (-b, oh, z0), inner); s.quad((-f, 0, d), (-b, 0, z0), (-b, oh, z0), (-f, oh, d), inner); s.quad((b, 0, z0), (f, 0, d), (f, oh, d), (b, oh, z0), inner)
        s.quad((-b, oh, z0), (b, oh, z0), (f, oh, d), (-f, oh, d), "soot"); s.quad((-f, .012, d), (f, .012, d), (b, .012, z0), (-b, .012, z0), "ash")
        if arch:
            n = 9
            for i in range(n):
                a = math.pi * (.16 + .68 * (i + .5) / n); R = ow * .74; cx, cy = R * math.cos(a), oh - R * math.sin(math.pi * .16) * .86 + R * math.sin(a) * .86 - .12
                with s.at(cx, cy, d - .02, 0, 0, math.degrees(a) - 90):          # stones cut to a wedge, so the arch closes
                    i_, o_, y1, t = R * .1175, (R + .26) * .1175, .26, .07; s.quad((-i_, 0, t), (i_, 0, t), (o_, y1, t), (-o_, y1, t), "ashlar"); s.quad((-o_, y1, t), (o_, y1, t), (o_, y1, 0), (-o_, y1, 0), "ashlar"); s.quad((-i_, 0, 0), (i_, 0, 0), (i_, 0, t), (-i_, 0, t), "ashlar")
                    s.quad((i_, 0, t), (i_, 0, 0), (o_, y1, 0), (o_, y1, t), "ashlar"); s.quad((-i_, 0, 0), (-i_, 0, t), (-o_, y1, t), (-o_, y1, 0), "ashlar")
        s.box(0, 0, d + .3, w + .24, .07, .66, slab)
        if mantel:
            s.box(0, oh + .3, d / 2 + .1, w + .34, .13, d + .24, mantel, turn=False)
            for k in (-1, 1): s.box(k * (w / 2 - .12), oh + .1, d + .07, .13, .2, .14, mantel)
        with s.props():
            for k in (-1, 1):
                s.beam((k * .24, .02, d - .02), (k * .24, .34, d - .02), .035, .035, "iron"); s.beam((k * .24, .13, d - .02), (k * .24, .13, .16), .03, .03, "iron"); s.lathe(k * .24, .335, d - .02, [(.013, 0), (.014, .010), (.028, .020), (.034, .038), (.029, .056), (.014, .068), (0, .071)], 14, "brass")
            ember = f"ember@{s.groups.index(group)}" if group else "ember"
            for i, (a, b_, y, r, m) in enumerate((((-.3, .30), (.3, .34), .20, .060, ember), ((-.27, .2), (.29, .23), .19, .055, ember), ((-.22, .32), (.24, .2), .295, .048, "bark"))): log(s, (a[0], y, a[1]), (b_[0], y + .02, b_[1]), r, m if lit else "soot", 3 + i)
            if lit: coals(s, 0, .012, .27, ow * .55, .27 * ow, ember)
            else: s.lathe(0, .01, .27, [(.32, 0), (.2, .07), (0, .09)], 10, "ash")
        if lit:
            s.fx("hearth", 0, .10, .27, size=ow * .60, group=group); s.fx("halo", 0, .42, d + .02, size=2.3, group=group); s.fx("embers", 0, .4, .4)
            s.lamp(0, .46, d + .02, FIRE, power, size=.16, group=group); s.lamp(0, .40, d * .56, FIRE, power * .10, size=.14, group=group)
        s.block(0, d / 2, w, d, h=h); s.block(0, d + .3, w + .1, .62, h=.1)


def stairs(s, n=9, w=1.05, rise=.19, run=.25, mat="oak", tread="floor", rail_=(True, True), under="panel"):
    """Steps going up towards -z from the origin (their foot), with banisters."""
    for i in range(n):
        z = -i * run; s.box(0, i * rise, z - run / 2, w, rise - .03, run, mat, skip="btu"); s.box(0, (i + 1) * rise - .035, z - run / 2 + .02, w + .04, .035, run + .05, tread, turn=True)
    H, L = n * rise, n * run
    for k, on in zip((-1, 1), rail_):
        x = k * w / 2
        # the closed side below the steps
        q = [(x, 0, 0), (x, 0, -L), (x, H, -L)] if k > 0 else [(x, 0, -L), (x, 0, 0), (x, H, -L)]
        s.face(q, under); s.beam((x + k * .015, .02, .03), (x + k * .015, H, -L), .05, .24, mat)
        if on:
            with s.props():
                for i in range(n):
                    for f in (.28, .78): z = -(i + f) * run; y = (i + f) * rise + .1; turned(s, x, y, y + .74, z, .02, mat, 6)
            s.beam((x, .93, .04), (x, H + .86, -L), .065, .06, mat)
            newel(s, x, .05, 0)
    return H, L


def newel(s, x, z, y=0, h=1.08, mat="oak"):
    s.box(x, y, z, .11, h, .11, mat, skip="u"); s.box(x, y + h, z, .15, .035, .15, mat); s.lathe(x, y + h + .035, z, [(.03, 0), (.055, .05), (.045, .09), (0, .11)], 10, mat)


def banister(s, a, b, y=0, h=.95, mat="oak"):
    """A level rail on turned sticks from a to b (x, z)."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(2, int(L / .13)); at = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    with s.props():
        for i in range(1, n): X, Z = at(i / n); turned(s, X, y + .06, y + h - .04, Z, .02, mat, 6)
    s.beam((a[0], y + h, a[1]), (b[0], y + h, b[1]), .065, .06, mat); s.beam((a[0], y + .04, a[1]), (b[0], y + .04, b[1]), .05, .06, mat)


# ---------------------------------------------------------------- small things
def bottle(s, x, y, z, h=.29, mat="bottle", r=.036, label=False):
    s.lathe(x, y, z, [(r * .9, 0), (r, h * .03), (r, h * .56), (r * .4, h * .74), (r * .36, h * .95), (r * .46, h * .96), (r * .46, h), (0, h)], 9, mat)
    if label: s.lathe(x, y + h * .18, z, [(r * 1.03, 0), (r * 1.03, h * .24)], 9, "paper")


def flask(s, x, y, z, h=.2, mat="glass"):
    s.lathe(x, y, z, [(h * .3, 0), (h * .34, h * .06), (h * .1, h * .62), (h * .1, h * .94), (h * .13, h)], 9, mat)


def tankard(s, x, y, z, r=.045, h=.12, mat="pewter", a=0):
    s.lathe(x, y, z, [(r * 1.1, 0), (r, h * .1), (r * .88, h * .95), (r * .95, h), (r * .8, h), (r * .76, h * .8), (0, h * .8)], 10, mat)
    c, q = math.cos(a), math.sin(a); P = lambda t, u: (x + c * (r * .9 + t), y + u, z + q * (r * .9 + t))
    for p, w in (((0, h * .82), (.04, h * .74)), ((.04, h * .74), (.04, h * .34)), ((.04, h * .34), (0, h * .2))): s.beam(P(*p), P(*w), .014, .014, mat, ends=False)


def tumbler(s, x, y, z, r=.032, h=.09, mat="glass", full=None):
    s.lathe(x, y, z, [(r * .8, 0), (r, h), (r * .9, h), (r * .72, .012), (0, .012)], 10, mat)
    if full: s.lathe(x, y + .012, z, [(r * .74, 0), (r * .85, h * .55), (0, h * .55)], 10, full)


def candle(s, x, y, z, h=.14, group=None, power=22, glow=.9, dish=True, light=True, mat="brass"):
    with s.props():
        if dish: s.lathe(x, y, z, [(.055, 0), (.07, .012), (.05, .014), (.018, .02), (.018, .05), (.024, .055), (0, .055)], 10, mat)
        s.lathe(x, y + .05, z, [(.013, 0), (.012, h), (.006, h + .004), (0, h + .004)], 8, "wax")
    if light: s.fx("fire", x, y + h + .045, z, size=.055, group=group); s.lamp(x, y + h + .1, z, WARM, power, size=.05, group=group, glow=glow)


def oil_lamp(s, x, y, z, group=None, power=60, hang=.5, glow=1.8, light=True):
    """A brass lamp with a glass chimney and an enamel shade, hung from the ceiling. y = its flame."""
    with s.props():
        s.lathe(x, y - .16, z, [(0, 0)] + blown([(.05, .003), (.078, .02), (.085, .05), (.05, .1), (.03, .12)], 2) + [(.042, .13)], 22, "brass"); s.lathe(x, y - .03, z, blown([(.028, 0), (.045, .05), (.03, .12), (.024, .2)], 4), 20, "glow")
        s.lathe(x, y + .13, z, [(.2, 0), (.19, .015), (.06, .1), (.03, .12), (0, .13)], 28, "enamel"); s.lathe(x, y + .128, z, [(.05, .1), (.19, .0)][::1], 28, "cream")
        for k in (-1, 1): s.beam((x + k * .085, y - .11, z), (x + k * .15, y + .06, z), .01, .01, "brass", ends=False); s.beam((x + k * .15, y + .06, z), (x + k * .05, y + .26, z), .01, .01, "brass", ends=False)
        s.tube((x, y + .25, z), (x, y + .26 + hang, z), .008, seg=5, mat="iron", caps="")
    if light: s.lamp(x, y, z, WARM, power, size=.08, group=group, glow=glow)


def book(s, x, y, z, w=.15, h=.035, d=.21, ry=0, mat="red"):
    with s.at(x, y, z, ry), s.props(): s.box(0, 0, 0, w, h, d, mat); s.box(.006, h * .14, 0, w * .985, h * .72, d * .95, "paper")


def books_flat(s, x, y, z, n=4, ry=0):
    for i in range(n): h = s.rng.uniform(.028, .05); book(s, x + s.rng.uniform(-.01, .01), y, z + s.rng.uniform(-.01, .01), s.rng.uniform(.14, .19), h, s.rng.uniform(.2, .26), ry + s.rng.uniform(-14, 14), s.rng.choice(["maroon", "brown", "green", "navy", "tan"])); y += h
    return y


def papers(s, x, y, z, n=4, ry=0, name="warrant", w=.2):
    for i in range(n): sheet(s, name, x + s.rng.uniform(-.03, .03), y + .002 + i * .0015, z + s.rng.uniform(-.03, .03), w, w * 1.4, ry + s.rng.uniform(-14, 14))


def quill(s, x, y, z):
    with s.props(): s.lathe(x, y, z, [(.03, 0), (.034, .03), (.018, .04), (.018, .05), (0, .046)], 8, "ink"); s.beam((x, y + .04, z), (x + .06, y + .27, z - .03), .022, .003, "white")


def headgear(s, m, R, r, crown, curl=.02, dent=0., band="ribbon", tall=.030, n=34):
    """A hat round the origin: brim R wide that rolls up at the sides, crown (radius, height) from the bottom up, ribbon and bow. dent: how deep the crown is pinched."""
    def f(t, q, y, under=0.):
        o = max(0, (q - r) / (R - r)); y += curl * o ** 1.6 * (1 - math.cos(2 * t)) + under; k = max(0, (y - crown[-1][1] * .62) / (crown[-1][1] * .38)) if o == 0 else 0
        x, z = q * .94 * math.sin(t), q * 1.06 * math.cos(t); return (x, y - dent * min(1, k) * math.exp(-(x / (r * .30)) ** 2) * (1 + .35 * z / r), z)
    P = [(R, .000), (R * 1.004, .004), (R * .995, .0085), (r + (R - r) * .62, .0085), (r + (R - r) * .28, .0100), (r * 1.03, .0130)] + blown([(r, .020)] + crown, 2)
    s.grid(lambda u, v: f(math.tau * u, *P[round(v * (len(P) - 1))]), n, len(P) - 1, m); U = [(r * .97, .012), (r + (R - r) * .5, .001), (R, .000)]; s.grid(lambda u, v: f(math.tau * u, *U[round(v * 2)]), n, 2, m)
    s.grid(lambda u, v: (lambda t: (r * 1.035 * .94 * math.sin(t), .0135 + tall * v, r * 1.035 * 1.06 * math.cos(t)))(math.tau * u), n, 1, band); s.grid(lambda u, v: (lambda t: ((r * (1.035 - .05 * v)) * .94 * math.sin(t), .0135 + tall, (r * (1.035 - .05 * v)) * 1.06 * math.cos(t)))(math.tau * u), n, 1, band)
    s.face([(r * .97 * .94 * math.sin(-math.tau * i / n), .0125, r * .97 * 1.06 * math.cos(math.tau * i / n)) for i in range(n)], "soot")          # the lining, seen from below on a hat tree
    with s.at(r * .985, .0135 + tall / 2, 0, 90): s.box(0, -tall * .30, .003, .012, tall * .6, .010, band); [s.beam((k * .004, 0, .0060), (k * .032, 0, .0005), tall * .66, .0045, band) for k in (-1, 1)]


def hat(s, x, y, z, ry=0, rx=0, rz=0, mat="felt", r=.15, crown=.115):
    """A soft felt hat with a pinched crown."""
    with s.at(x, y, z, ry, rx, rz), s.props(): q = r * .62; headgear(s, mat, r * 1.22, q, [(q * .99, crown * .45), (q * .95, crown * .80), (q * .84, crown * .965), (q * .50, crown * 1.02), (0, crown * 1.02)], .020 * r / .15, .026)


def coil(s, x, y, z, r=.045, h=.05, mat="linen", rx=0, ry=0):
    with s.at(x, y, z, ry, rx), s.props(): s.lathe(0, 0, 0, [(r, 0), (r, h), (r * .3, h * .96), (r * .3, 0)], 12, mat)


def ribbon(s, pts, w=.05, mat="linen", y=.012, lift=.03):
    """A strip of bandage trailing over the floor through a few points (x, z)."""
    P = []
    for i in range(len(pts) - 1):
        a, b, c, e = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for k in range(6):
            t = k / 6; q = lambda j: .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3); P.append((q(0), q(1)))
    P.append(pts[-1]); n = len(P) - 1
    def f(u, v):
        i = min(n - 1, int(u * n)); t = u * n - i; x, z = P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t; dx, dz = P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]; L = math.hypot(dx, dz) or 1
        return (x - dz / L * w * (.5 - v), y + lift * (.5 + .5 * math.sin(u * 19)) * math.sin(math.pi * min(1, u * 1.1)), z + dx / L * w * (.5 - v))
    with s.props(): s.grid(lambda u, v: f(u, v), n, 1, mat)


def heap(s, x, z, w, d, h, mat, ry=0, seed=1, y=.01, nu=20, nv=7):
    """Clothes dropped on the floor."""
    q = random.Random(seed); a = [q.uniform(0, 6) for _ in range(6)]
    def f(u, v):
        t = u * math.tau; k = 1 + .16 * math.sin(t * 2 + a[0]) + .11 * math.sin(t * 3 + a[1]) + .07 * math.sin(t * 5 + a[2]); R = 1 - v; X, Z = math.cos(t) * R * w / 2 * k, math.sin(t) * R * d / 2 * k
        return (X, h * (1 - R ** 2.2) * (1 + .35 * math.sin(X * 17 + a[3]) * math.cos(Z * 14 + a[4])) * min(1, v * 5) + .004, -Z)
    with s.at(x, y, z, ry): s.grid(f, nu, nv, mat)


def logs(s, x, z, ry=0, n=(4, 3, 2), r=.062, L=.42):
    with s.at(x, 0, z, ry), s.props():
        for j, m in enumerate(n):
            for i in range(m): X = (i - (m - 1) / 2) * r * 2.05; s.tube((X, r + j * r * 1.78, -L / 2 + s.rng.uniform(-.03, .03)), (X, r + j * r * 1.78, L / 2 + s.rng.uniform(-.03, .03)), r * s.rng.uniform(.88, 1), seg=8, mat="bark", caps="")
            for i in range(m):
                X = (i - (m - 1) / 2) * r * 2.05
                for e in (-1, 1): s.tube((X, r + j * r * 1.78, e * L * .49), (X, r + j * r * 1.78, e * L * .505), r * .96, seg=8, mat="tan")
    s.block(x, z, r * 2.1 * n[0], L, ry, .4)


def fire_irons(s, x, z, poker=True):
    with s.props():
        s.lathe(x, 0, z, [(.09, 0), (.09, .02), (.02, .03), (.012, .6), (.03, .62), (0, .66)], 8, "iron"); s.beam((x - .09, .56, z), (x + .09, .56, z), .014, .014, "iron")
        for i, k in enumerate((-.08, .08)): s.beam((x + k, .56, z + .02), (x + k * 1.15, .1, z + .03), .013, .013, "iron", ends=False); s.box(x + k * 1.15, .02, z + .03, .07 if i else .035, .1, .02, "iron"); s.lathe(x + k, .55, z + .02, [(.012, 0), (.018, .03), (0, .05)], 6, "brass")


def bed(s, x, z, w=1.35, L=2.0, ry=0, cover="quilt", iron="iron"):
    """An iron bed, its head at -z. Frame, mattress, pillow and a cover that hangs over the sides."""
    with s.at(x, 0, z, ry):
        with s.props():
            for zz, h in ((-L / 2, 1.18), (L / 2, .86)):
                for k in (-1, 1): s.tube((k * w / 2, 0, zz), (k * w / 2, h, zz), .024, seg=8, mat=iron); s.lathe(k * w / 2, h, zz, [(.02, 0), (.042, .03), (.036, .065), (0, .08)], 10, "brass"); s.lathe(k * w / 2, h - .32, zz, [(.024, 0), (.036, .02), (.024, .04)], 8, iron)
                arch = [(-w / 2, h - .05), (-w * .3, h + .0), (0, h + .02), (w * .3, h), (w / 2, h - .05)]
                for a, b in zip(arch, arch[1:]): s.tube((a[0], a[1], zz), (b[0], b[1], zz), .016, seg=6, mat=iron, caps="")
                s.tube((-w / 2, h - .3, zz), (w / 2, h - .3, zz), .013, seg=6, mat=iron, caps=""); s.tube((-w / 2, .3, zz), (w / 2, .3, zz), .016, seg=6, mat=iron, caps="")
                for i in range(1, 8): X = -w / 2 + w * i / 8; s.tube((X, .3, zz), (X, h - .02 if 1 < i < 7 else h - .03, zz), .009, seg=5, mat=iron, caps="")
        soft(s, 0, .3, .0, w - .1, .2, L - .06, "linen", 7, nu=24, nv=8)
        def f(u, v):
            # over one side, across the top, down the other
            t = u * 2 - 1; side = max(0, abs(t) - .62) / .38; X = math.copysign(min(abs(t) / .62, 1) * (w / 2 + .0) + .03 * side, t); y = .575 + .025 * math.sin(v * 9 + t * 2) * (1 - side) + .02 * math.sin(t * 7 + v * 5) * (1 - side) - side * .36 - .02 * math.sin(v * 23) * side
            return (X + .018 * math.sin(v * 21 + t) * side * math.copysign(1, t), y, L / 2 - .05 - (L * .70) * v)
        s.grid(f, 26, 16, cover, uv=lambda u, v: (u * (w + .8) / 1.1, v * L * .7 / 1.1))
        soft(s, 0, .555, -L * .225, w + .1, .075, .36, "linen", 6, nu=24, nv=6)          # sheet folded back
        for k in (-1, 1): soft(s, k * w * .235, .55, -L * .39, w * .47, .15, .4, "linen", 3, ry=k * 5, rx=-12, nu=16, nv=8)
        s.block(0, 0, w + .1, L + .1, h=.7)


def armchair(s, x, z, ry=0, mat="leather", block=True):
    """A high winged chair. Its front looks along +z."""
    with s.at(x, 0, z, ry):
        for a in (-1, 1):
            for b in (.26, -.3):
                with s.props(): turned(s, a * .3, 0, .2, b, .03)
        soft(s, 0, .17, 0, .74, .26, .74, mat, 5); soft(s, 0, .37, .04, .54, .15, .62, mat, 4)
        soft(s, 0, .34, -.32, .72, .86, .2, mat, 4, rx=-9, nv=11)
        for a in (-1, 1): soft(s, a * .35, .3, .02, .17, .36, .72, mat, 3.4); soft(s, a * .34, .66, -.22, .13, .46, .3, mat, 3.2, rx=-8)
        if block: s.block(0, 0, .84, .82, h=1.1)


def desk(s, x, z, w=1.7, d=.85, h=.76, ry=0, drawer=0.0, mat="oak", inner="panel"):
    """A two-pedestal writing desk; its drawers look along +z, its panelled back along -z. drawer = how far one stands open."""
    with s.at(x, 0, z, ry):
        p = .44
        for k in (-1, 1):
            X = k * (w / 2 - p / 2 - .03); s.box(X, 0, 0, p, h - .06, d - .1, mat, skip="utb"); s.box(X, 0, 0, p + .05, .09, d - .05, mat, skip="u")
            for i, (y, hh) in enumerate(((.12, .26), (.4, .16), (.58, .1))):
                out = drawer if (k > 0 and i == 2) else 0
                with s.props():
                    s.box(X, y, d / 2 - .04 + out, p - .07, hh, .025, inner)
                    for q in (-.09, .09): s.lathe(X + q, y + hh / 2 - .012, d / 2 - .02 + out, [(.012, 0), (.012, .024)], 6, "brass")
                    s.beam((X - .09, y + hh / 2 - .02, d / 2 - .01 + out), (X + .09, y + hh / 2 - .02, d / 2 - .01 + out), .012, .012, "brass")
                    if out: s.box(X, y + .005, d / 2 - .06 + out / 2, p - .1, .01, out, "tan"); [s.box(X + q * (p / 2 - .055), y, d / 2 - .06 + out / 2, .012, hh * .8, out, "tan") for q in (-1, 1)]
        with s.at(0, 0, -d / 2 + .05, 180): panels(s, w - .1, .05, h - .06, 4, 0, mat, inner)
        s.box(0, h - .16, d / 2 - .06, w - p * 2 - .1, .1, .03, mat); s.box(0, h - .06, 0, w, .045, d, mat, turn=False); s.box(0, h - .016, 0, w - .22, .004, d - .2, "green", skip="u")
        s.block(0, 0, w, d, h=h)
    return h - .012


def pegs(s, x, y, things=("coat",), w=.8):
    """A peg rail with what hangs from it, on a wall."""
    s.box(x, y, .02, w, .1, .035, "timber")
    with s.props():
        for i in range(4): s.beam((x - w / 2 + (i + .5) * w / 4, y + .05, .03), (x - w / 2 + (i + .5) * w / 4, y + .075, .11), .022, .022)
    for i, t in enumerate(things):
        X = x - w / 2 + (i * 1.6 + .8) * w / 4
        if t == "coat":
            def f(u, v):
                q = 1 - v; a = (u - .5) * math.pi * 1.06; k = .06 + .13 * smoothstep(0, .13, q) + .05 * q; fold = 1 + (.2 * math.sin(u * 31) + .1 * math.sin(u * 17 + 1)) * smoothstep(.12, .6, q)
                return (X + math.sin(a) * k, y + .03 - 1.18 * q - .02 * math.sin(u * 13) * q, .02 + (.04 + .085 * smoothstep(0, .2, q)) * math.cos(a) * fold)
            s.grid(f, 34, 14, "greatcoat")
            for k in (-1, 1):
                P = [(X + k * .15, y - .10, .09), (X + k * .205, y - .30, .10), (X + k * .215, y - .52, .095), (X + k * .205, y - .72, .11)]
                for (p0, p1), (r0, r1) in zip(zip(P, P[1:]), ((.055, .06), (.06, .055), (.055, .05))): s.tube(p0, p1, r0, r1, 9, "greatcoat", caps="b")
            s.tube((X - .07, y - .02, .1), (X + .07, y - .02, .1), .035, .035, 8, "charcoal"); s.beam((X, y - .08, .148), (X, y - 1.05, .165), .012, .012, "charcoal", ends=False)
        if t == "scarf":
            for k, L in ((-.035, .62), (.04, .5)): s.box(X + k, y + .02 - L, .1 + abs(k), .07, L, .02, "maroon")
        if t == "hat": hat(s, X, y + .03, .12, rx=68)


def crockery(s, y, x0, x1, z, what="mixed", step=.12):
    """Bottles and mugs in a loose row."""
    x = x0; r = s.rng
    with s.props():
        while x < x1:
            k = r.random(); zz = z + r.uniform(-.025, .025)
            if what == "mugs" or what == "mixed" and k < .3: tankard(s, x, y, zz, a=r.uniform(-1, 1))
            elif what == "glasses" or what == "mixed" and k < .4: tumbler(s, x, y, zz)
            else: bottle(s, x, y, zz, r.uniform(.24, .34), r.choice(["bottle", "bottle", "amber", "teal", "maroon"]), r.uniform(.032, .042), r.random() < .55)
            x += step * r.uniform(.8, 1.25)
