"""Buildings and street things shared by the places. Everything is drawn in the current frame of the set."""
from kit import *

WARM = (1.0, .56, .24)
FIRE = (1.0, .42, .14)


def post(s, x, y0, y1, w=.16, d=.1, z=0, mat="timber"): s.beam((x, y0, z), (x, y1, z), w, d, mat)
def rail(s, x0, x1, y, h=.16, d=.1, z=0, mat="timber"): s.beam((x0, y, z), (x1, y, z), d, h, mat)
def brace(s, a, b, h=.14, d=.08, z=0, mat="timber"): s.beam((a[0], a[1], z), (b[0], b[1], z), d, h, mat)


def window(s, x, y, kind, w, h, lit=False, power=26, sill="stone", z=.05, snow=True, group=None, color=WARM):
    """A painted window on the wall plane, with a real frame round it. y = bottom."""
    s.picture(f"pic:{kind}-{'lit' if lit else 'dark'}", x, y, z, w, h)
    t = .07
    post(s, x - w / 2 - t / 2, y, y + h, t, z * 2 + .05); post(s, x + w / 2 + t / 2, y, y + h, t, z * 2 + .05)
    rail(s, x - w / 2 - .12, x + w / 2 + .12, y + h + .06, .13, z * 2 + .1)
    s.box(x, y - .1, .08, w + .3, .1, .26, sill)
    if snow:
        with s.props(): s.snow_cap(x, y, .13, w + .2, .1, .06)
    if lit: s.lamp(x, y + h * .5, z + .22, color, power * w * h, kind="area", area=(w * .85, h * .85), aim=(0, -.35, 1), group=group)


def door(s, x, kind, w=1.1, h=2.15, z=.06, step=True, mat="timber", exit=None, stand=1.15):
    s.picture(f"pic:{kind}", x, .12 if step else 0, z, w, h)
    y = .12 if step else 0
    post(s, x - w / 2 - .06, y, y + h, .13, .2, mat=mat); post(s, x + w / 2 + .06, y, y + h, .13, .2, mat=mat); rail(s, x - w / 2 - .18, x + w / 2 + .18, y + h + .08, .18, .24, mat=mat)
    if step: s.box(x, 0, .28, w + .5, .12, .6, "ashlar")
    if exit: s.exit(exit, (x, stand), (x, 1.45, .1))


def facade(s, W, y0, y1, mat, timber=False, items=(), braces=True):
    """One flat wall in its own frame: middle of the foot at the origin, facing +z."""
    s.quad((-W / 2, y0, 0), (W / 2, y0, 0), (W / 2, y1, 0), (-W / 2, y1, 0), mat)
    gaps = []
    for it in items:
        k, a = it[0], it[1:]
        if k == "win": window(s, *a[:5], **(a[5] if len(a) > 5 else {})); gaps.append((a[0] - a[3] / 2 - .12, a[0] + a[3] / 2 + .12, a[1] - .12, a[1] + a[4] + .12))
        if k == "door": door(s, a[0], a[1], **(a[2] if len(a) > 2 else {})); w = (a[2] if len(a) > 2 else {}).get("w", 1.1); gaps.append((a[0] - w / 2 - .14, a[0] + w / 2 + .14, 0, 2.5))
    if not timber: return
    H = y1 - y0
    for x in (-W / 2 + .09, W / 2 - .09): post(s, x, y0, y1, .2, .12)
    for y in (y0 + .09, y1 - .09): rail(s, -W / 2, W / 2, y, .18, .13)
    n = max(2, round(W / .92)); mid = y0 + H * .5
    def clear(x, a, b): return not any(g[0] - .06 < x < g[1] + .06 and g[2] < b and g[3] > a for g in gaps)
    for i in range(1, n):
        x = -W / 2 + W * i / n + s.rng.uniform(-.03, .03)
        if clear(x, y0, y1): post(s, x, y0 + .15, y1 - .15, .13, .09)
        else:
            for a, b in ((y0 + .15, mid), (mid, y1 - .15)):
                if clear(x, a, b): post(s, x, a, b, .13, .09)
    xs = [-W / 2 + .18] + sorted(sum(([g[0], g[1]] for g in gaps if g[2] < mid < g[3]), [])) + [W / 2 - .18]
    for a, b in zip(xs[::2], xs[1::2]):
        if b - a > .3: rail(s, a, b, mid, .13, .085)
    if braces:
        for sx in (-1, 1):
            x = sx * (W / 2 - .2); x2 = x - sx * min(.85, W * .2)
            if clear((x + x2) / 2, y0, mid): brace(s, (x, mid - .05), (x2, y0 + .2))
            if clear((x + x2) / 2, mid, y1): brace(s, (x, mid + .05), (x2, y1 - .2))


def roof(s, w, d, y, pitch=48, mat="slate", over=.45, gable=.35, thick=.14, snow=.78, sag=.07, wall=None, timber=False, nu=None, icicles=True):
    """Gabled roof, ridge along x. The front wall is at z=0 and the back wall at z=-d; y = top of the walls."""
    r = s.rng; tan = math.tan(math.radians(pitch)); rise = d / 2 * tan; W = w + gable * 2; nu = nu or max(4, int(W / .9)); ph = r.random() * 9
    wob = lambda x, t: .022 * math.sin(x * 1.9 + ph) + .018 * math.sin(x * .8 + t * 5 + ph * 2)
    def slope(side, lift=lambda u, t: 0, low=lambda u: 0):
        def f(u, v):
            t0 = low(u); t = t0 + (1 - t0) * v
            x = (u - .5) * W * side; run = (d / 2 + over) * (1 - t)
            yy = y + rise - run * tan - sag * math.sin(math.pi * u) * t + wob(x, t) * (1 - t * .6) + thick + lift(u, v)
            return (x, yy, -d / 2 + side * run)
        return f
    for side in (1, -1):
        s.grid(slope(side), nu, 4, mat, smooth=mat == "thatch")
        # under the eaves
        f = slope(side, lambda u, t: -thick)
        s.face([f(1, 0), f(0, 0), f(0, 1), f(1, 1)], "timber")
        s.grid(lambda u, v: tuple(Vector(slope(side)(u, 0)) + Vector((0, -thick * (1 - v), 0))), nu, 1, "timber" if mat != "thatch" else mat)
        if snow:
            q = r.random() * 9; edge = lambda u, side=side, q=q: (1 - snow) * (.8 + .24 * math.sin(u * W * 1.1 + q) + .13 * math.sin(u * W * 2.7 + q * 3) + .06 * math.sin(u * W * 6.1 + q * 5)) + .02
            lift = lambda u, v: .012 + (.13 + .03 * math.sin(u * W * 2.2 + q)) * min(1, v * 7) ** .5 * min(1, min(u, 1 - u) * W * 4 + .1) ** .5
            s.grid(slope(side, lift, edge), max(8, int(W / .24)), 6, "snow", size=6)
        if icicles and snow:
            with s.props():
                for _ in range(int(W * 3.2)):
                    p = Vector(slope(side)(r.uniform(.02, .98), 0)) + Vector((0, -thick, 0)); L = r.uniform(.08, .34) * r.uniform(.5, 1)
                    s.tube(p, p - Vector((0, L, 0)), .018 + L * .03, .002, 4, "snow", caps="", smooth=True)
    for sx in (-1, 1):
        x = sx * w / 2; tri = [(x, y, 0), (x, y, -d), (x, y + rise, -d / 2)]
        if wall: s.face(tri if sx > 0 else [tri[1], tri[0], tri[2]], wall)
        if wall and timber:
            with s.at(x, 0, -d / 2, 90 * sx):
                post(s, 0, y, y + rise - .15, .16, .1)
                for k in (-1, 1):
                    post(s, k * d * .2, y, y + rise * .58, .13, .09); brace(s, (k * d * .42, y + .1), (k * d * .06, y + rise * .55))
                rail(s, -d * .3, d * .3, y + rise * .4, .14, .1)
        X = sx * (w / 2 + gable)
        for k in (1, -1):
            a, b = (X, y - over * tan + thick * .4, -d / 2 + k * (d / 2 + over)), (X, y + rise + thick * .4, -d / 2)
            s.beam(a, b, .07, .26, "timber")
    return y + rise


def chimney(s, x, y, z, h=1.6, w=.8, d=.6, mat="brick", smoke=True, pots=2, snow=True):
    s.box(x, y, z, w, h, d, mat, skip="u"); s.box(x, y + h, z, w + .16, .14, d + .16, mat)
    if snow: s.snow_cap(x, y + h + .13, z, w, d, .12, over=.04)
    for i in range(pots):
        px = x + (i - (pots - 1) / 2) * w * .5
        s.lathe(px, y + h + .14, z, [(.13, 0), (.1, .1), (.1, .36), (.13, .4), (.13, .45), (.09, .45)], 9, "brick")
    if smoke: s.fx("smoke", x, y + h + .6, z, rate=1)


def dormer(s, x, y, z, w=1.15, h=1.15, d=1.7, mat="plaster", lit=True, pitch=46, snow=True, kind="win-tall"):
    with s.at(x, y, z):
        s.box(0, 0, -d / 2, w, h, d, mat, skip="but")
        window(s, 0, .16, kind, w * .62, h * .8, lit, sill="timber", snow=snow)
        for k in (-1, 1): post(s, k * (w / 2 - .05), 0, h, .12, .08)
        s2 = roof(s, w, d, h, 40, "slate", over=0, gable=.16, thick=.07, snow=.9, sag=.01, icicles=False) if False else None
        rise = w / 2 * math.tan(math.radians(pitch)); o = .16
        for k in (1, -1):
            f = lambda u, v, k=k: (k * (w / 2 + o) * (1 - v), h - o * math.tan(math.radians(pitch)) + (rise + o * math.tan(math.radians(pitch))) * v + .05, (.16 - (d + .16) * u) if k > 0 else (-d + (d + .16) * u))
            s.grid(f, 3, 2, "slate", smooth=False)
            if snow: s.grid(lambda u, v, f=f: (lambda p: (p[0], p[1] + .02 + .09 * min(1, v * 6) ** .5 * min(1, min(u, 1 - u) * 6 + .15) ** .5, p[2]))(f(u, .12 + .88 * v)), 6, 5, "snow", size=6)
        s.face([(-w / 2, h, 0), (w / 2, h, 0), (0, h + rise, 0)], mat)
        for k in (1, -1): s.beam((k * (w / 2 + o), h - o * .8, .17), (0, h + rise + .05, .17), .05, .15)


def house(s, w, d, floors, pitch=48, cover="slate", over=.45, gable=.35, thick=.14, jetty=0.0, snow=.78, front=(), right=(), left=(), back=(), gable_timber=None, h=6, icicles=True):
    """floors = [(height, material, timber?), ...]. Items on a wall: ("win", x, y, kind, w, h, options...) and ("door", x, kind, options)."""
    y = 0
    for i, (fh, mat, timber) in enumerate(floors):
        j = jetty if i else 0; D = d + j; W = w
        for name, ry, items, L, ox, oz in (("front", 0, front, W, 0, j), ("right", 90, right, D, W / 2, j - D / 2), ("back", 180, back, W, 0, -d), ("left", -90, left, D, -W / 2, j - D / 2)):
            here = [(it[0], it[1], it[2], *it[3:]) if it[0] == "win" else it for it in items if (y <= it[2] < y + fh if it[0] == "win" else i == 0)]
            with s.at(ox, 0, oz, ry): facade(s, L, y, y + fh, mat, timber and name != "back", here)
        if i and jetty:
            s.face([(-W / 2, y, 0), (W / 2, y, 0), (W / 2, y, j), (-W / 2, y, j)], "timber")
            for k in range(int(W / .55) + 1): s.beam((-W / 2 + .1 + k * (W - .2) / int(W / .55), y - .08, -.05), (-W / 2 + .1 + k * (W - .2) / int(W / .55), y - .08, j + .06), .13, .15)
        y += fh
    top = floors[-1]
    with s.at(0, 0, jetty): ridge = roof(s, w, d + jetty, y, pitch, cover, over, gable, thick, snow, wall=top[1], timber=top[2] if gable_timber is None else gable_timber, icicles=icicles)
    s.block(0, -d / 2 + jetty / 2, w, d + jetty, h=h)
    return ridge


def lantern(s, x, y, z, power=95, color=WARM, r=.13, glow=2.4, hang=0.0, group=None, light=True):
    """An iron lantern with a flame in it. y = middle of the glass."""
    with s.props():
        s.lathe(x, y - r * 1.35, z, [(r * .5, 0), (r * .9, .02), (r * .9, .05)], 4, "iron", smooth=False)
        s.lathe(x, y - r * 1.05, z, [(r * .72, 0), (r * .95, r * 2.1)], 4, "glow", smooth=False)
        s.lathe(x, y + r * 1.05, z, [(r * 1.2, 0), (r * 1.2, .03), (r * .35, r * .8), (r * .35, r), (0, r * 1.05)], 4, "iron", smooth=False)
        for i in range(4):
            a = i * math.pi / 2; c, q = math.cos(a), math.sin(a)
            s.beam((x + c * r * .76, y - r * 1.1, z + q * r * .76), (x + c * r * 1.0, y + r * 1.1, z + q * r * 1.0), .022, .022, "iron", ends=False)
        if hang: s.tube((x, y + r * 2, z), (x, y + r * 2 + hang, z), .012, seg=5, mat="iron", caps="")
    if light: s.lamp(x, y - .02, z, color, power, size=.09, glow=glow, group=group)


def bracket_lantern(s, x, y, out=.45, **k):
    """On a wall, facing +z."""
    with s.props():
        s.beam((x, y + .5, 0), (x, y + .5, out + .05), .035, .035, "iron"); s.beam((x, y + .08, 0), (x, y + .48, out * .75), .03, .03, "iron"); s.box(x, y, .02, .09, .6, .03, "iron")
    lantern(s, x, y + .12, out, hang=.12, **k)


def lamp_post(s, x, z, h=3.1, snow=True, **k):
    with s.props():
        s.lathe(x, 0, z, [(.17, 0), (.17, .1), (.1, .22), (.085, .5), (.06, .55), (.05, h - .35), (.08, h - .32), (.05, h - .28), (.04, h - .1)], 8, "iron")
        s.beam((x - .3, h - .55, z), (x + .3, h - .55, z), .03, .03, "iron")
        if snow: s.snow_cap(x, h + .31, z, .16, .16, .07, over=0); s.snow_cap(x, 0, z, .5, .5, .1)
    lantern(s, x, h + .08, z, r=.17, **k); s.round(x, z, .14, h)


# width / height of the painted trees
TREES = {"tree-oak": .744, "tree-oak2": .388, "tree-fir": .488, "tree-plane": .744, "tree-bare": .388}

def tree(s, kind, x, z, h, y=0, block=True, planes=3):
    """A painted tree: crossed pictures (seen from both sides by the game), so it has body all the way round."""
    a = s.rng.uniform(0, 180); w = h * TREES.get(kind, .7)
    with s.at(x, y - .05, z, a):
        for i in range(planes):
            with s.at(ry=i * 180 / planes): s.face([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, h, 0), (-w / 2, h, 0)], f"cut:{kind}", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
    if block: s.round(x, z, .3, 3)


def stone_wall(s, a, b, h=1.0, t=.42, mat="stone", snow=True, block=True):
    """A low wall from a to b (x, z)."""
    ax, az = a; bx, bz = b; L = math.hypot(bx - ax, bz - az); ry = -math.degrees(math.atan2(bz - az, bx - ax))
    with s.at((ax + bx) / 2, 0, (az + bz) / 2, ry):
        s.box(0, 0, 0, L, h, t, mat, skip="u")
        if snow: s.snow_cap(0, h, 0, L, t, .16, over=.05)
        if block: s.block(0, 0, L, t, h=h)


def fence(s, a, b, h=.95, gap=.16, snow=True, mat="timber"):
    ax, az = a; bx, bz = b; L = math.hypot(bx - ax, bz - az); ry = -math.degrees(math.atan2(bz - az, bx - ax)); n = max(1, int(L / gap))
    with s.at((ax + bx) / 2, 0, (az + bz) / 2, ry):
        with s.props():
            for i in range(n + 1):
                x = -L / 2 + i * L / n; t = s.rng.uniform(-.04, .04); s.box(x, 0, 0, .085, h + t, .03, mat, skip="u", turn=True)
                if snow and i % 2: s.snow_cap(x, h + t, 0, .08, .05, .05, over=.01)
            for y in (.25, h - .25): rail(s, -L / 2, L / 2, y, .07, .04, -.03)
        s.block(0, 0, L, .12, h=h)


def drift(s, x, z, w, d, h=.35, ry=0, y=0):
    """Snow blown against something: a soft heap that runs out to nothing."""
    r = s.rng.random() * 9
    def f(u, v):
        a = u * math.tau; k = 1 + .16 * math.sin(a * 2 + r) + .09 * math.sin(a * 3 + r * 2.3); px, pz = math.cos(a) * v * w * .62 * k, math.sin(a) * v * d * .75 * k
        return (px, h * 1.15 * (1 - v * v) ** 1.6 * (1 + .14 * math.sin(px * 2.6 + r) * math.cos(pz * 2.1 + r)) - .03 * v, -pz)
    with s.at(x, y, z, ry): s.grid(lambda u, v: f(u, 1 - v), max(12, min(28, int(w * 7))), 6, "snow", uv=lambda u, v: (lambda p: (p[0] / 6, -p[2] / 6))(f(u, 1 - v)))


def cart(s, x, z, ry=0, load=True):
    with s.at(x, 0, z, ry), s.props():
        s.box(0, .72, 0, 1.15, .07, 2.0, "floor"); 
        for k in (-1, 1):
            s.box(k * .58, .78, 0, .05, .34, 2.0, "floor"); s.beam((k * .36, .7, 1.0), (k * .3, .62, 2.3), .07, .07)
            with s.at(k * .7, .62, -.1):
                n = 16; R = .6
                for i in range(n):
                    a, b = i / n * math.tau, (i + 1) / n * math.tau; s.beam((0, R * math.sin(a), R * math.cos(a)), (0, R * math.sin(b), R * math.cos(b)), .07, .07, ends=False)
                for i in range(8): a = i / 8 * math.tau; s.beam((0, 0, 0), (0, R * math.sin(a), R * math.cos(a)), .04, .045, ends=False)
                s.tube((-.08, 0, 0), (.1, 0, 0), .09, seg=8)
        s.box(0, .78, -1.0, 1.15, .34, .05, "floor"); s.tube((-.7, .62, -.1), (.7, .62, -.1), .04, seg=6)
        if load: s.snow_cap(0, .8, -.1, 1.1, 1.8, .2, over=-.03)
    with s.at(x, 0, z, ry): s.block(0, 0, 1.5, 2.2, h=1.2)


def ground(s, x0, x1, z0, z1, road, height=lambda x, z: 0, step=.8, mix="snow|trodden|road", across=None):
    """The land, three painted surfaces blended: road(x, z) gives 0 for the first, .5 for the second, 1 for the third.
    Ruts run along x, or along z where across(x, z) says so."""
    nx, nz = int((x1 - x0) / step), int((z1 - z0) / step); X = lambda u: x0 + (x1 - x0) * u; Z = lambda v: z1 - (z1 - z0) * v
    s.grid(lambda u, v: (X(u), height(X(u), Z(v)), Z(v)), nx, nz, lambda u, v: f"mix:{mix}|z" if across and across(X(u), Z(v)) else f"mix:{mix}", uv=lambda u, v: (X(u), -Z(v)), col=lambda u, v: road(X(u), Z(v)))


def away(px, pz, pts):
    """Distance from a point to a line of points on the ground."""
    best = 1e9
    for (ax, az), (bx, bz) in zip(pts, pts[1:]):
        dx, dz = bx - ax, bz - az; t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz + 1e-9))); best = min(best, math.hypot(px - ax - dx * t, pz - az - dz * t))
    return best


def smoothstep(a, b, x):
    t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
