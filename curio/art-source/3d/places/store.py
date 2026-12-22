"""The big London store: two floors round an open hall, coats and shoes on the left, the grocery on the right, the
restaurant kitchen at the back. Lamplit for the assistant, moonlit for the night he spent there."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from rooms import *
TILE.update(floor=1.35)

s = Set("store", 51); s.probe_step = .85
W, D, H = 14.4, 12.4, 7.3
GX, GZ, G1, G2 = 4.3, -3.9, 3.65, 3.95                     # the gallery: its edge at x = -4.3, 4.3 and z = -3.9; its underside and its floor
DAY = (.80, .88, 1.0); MOON = (.36, .54, 1.0)
s.group("lamps", WARM, 1.0, .06); s.group("day", DAY, 1.0, 0); s.group("moon", MOON, 0.0, 0)
P = "ironwork"                                               # the painted ironwork
r = s.rng
shell(s, W, D, H, wall="lime", floor="floor", ceil=None, dado=None, reveal=.3,
      holes={"back": [(-.8, 0, .8, 3.05)], "front": [(-1.2, 0, 1.2, 2.8), (-5.9, .6, -2.3, 3.2), (2.3, .6, 5.9, 3.2)], "left": [(4.2, 0, 5.5, 2.5)]})

s.data["blocks"] = [b for b in s.data["blocks"] if not (abs(b[1] + D / 2 + .15) < .01 and b[2] > W)]
for k in (-1, 1): s.block(k * (W / 2 + .8) / 2, -D / 2 - .15, W / 2 - .8, .3, h=H)

# ------------------------------------------------ the ceiling and its glass roof
SX, SZ0, SZ1 = 2.2, -3.0, 3.6
for x0, x1, z0, z1 in ((-W / 2, -SX, -D / 2, D / 2), (SX, W / 2, -D / 2, D / 2), (-SX, SX, -D / 2, SZ0), (-SX, SX, SZ1, D / 2)): s.quad((x0, H, z0), (x1, H, z0), (x1, H, z1), (x0, H, z1), "panel")
C = .55; mz = (SZ0 + SZ1) / 2; L = SZ1 - SZ0
for a, b in (((-SX, SZ1), (-SX, SZ0)), ((-SX, SZ0), (SX, SZ0)), ((SX, SZ0), (SX, SZ1)), ((SX, SZ1), (-SX, SZ1))): s.quad((a[0], H, a[1]), (b[0], H, b[1]), (b[0], H + C, b[1]), (a[0], H + C, a[1]), "lime")
for x in (-SX - .06, SX + .06): s.box(x, H - .1, mz, .24, .14, L + .36, P)
for z in (SZ0 - .06, SZ1 + .06): s.box(0, H - .1, z, SX * 2 + .1, .14, .24, P)
R = 1.05; n = 9
for i in range(n + 1):
    z = SZ0 + i * L / n
    for k in (-1, 1): s.beam((k * SX, H + C, z), (0, H + C + R, z), .055, .07, P)
for k in (-1, 1):
    for t in (0, .5): s.beam((k * SX * (1 - t), H + C + R * t, SZ0), (k * SX * (1 - t), H + C + R * t, SZ1), .06, .07, P)
s.beam((0, H + C + R, SZ0), (0, H + C + R, SZ1), .1, .12, P)
for z, q in ((SZ0, 1), (SZ1, -1)): s.face([(-SX * q, H + C, z), (SX * q, H + C, z), (0, H + C + R, z)], "lime")
with s.mover("glass-roof", 0, H + C + .04, mz, ghost=True):
    for k in (-1, 1): q = [(k * SX, 0, L / 2), (0, R, L / 2), (0, R, -L / 2), (k * SX, 0, -L / 2)]; s.face(q if k > 0 else q[::-1], "steam")
s.lamp(0, H + C, mz, DAY, 1050, kind="area", area=(SX * 1.7, L * .9), aim=(0, -1, 0), group="day"); s.lamp(0, H - .15, mz, DAY, 260, kind="area", area=(3.4, 5.4), aim=(0, 1, 0), group="day")
s.lamp(0, H + C, mz, MOON, 460, kind="area", area=(SX * 1.7, L * .9), aim=(0, -1, 0), group="moon"); s.lamp(0, H - .15, mz, MOON, 90, kind="area", area=(3.4, 5.4), aim=(0, 1, 0), group="moon")
s.lamp(6.4, 27, 7.4, MOON, 60000, size=.12, kind="spot", area=26, aim=(-6.6, -27, -8.0), group="moon")       # the moon itself, through the bars


# ------------------------------------------------ ironwork
def column(x, z, y0, y1, k=1.0, arms="", reach=.62):
    """A slender painted column with rings and a flared head. arms = where its brackets go (l, r, f, b)."""
    s.lathe(x, y0, z, [(.17 * k, 0), (.17 * k, .1), (.135 * k, .14), (.15 * k, .2), (.11 * k, .26), (.1 * k, .5), (.092 * k, y1 - y0 - .62), (.13 * k, y1 - y0 - .58), (.13 * k, y1 - y0 - .5), (.095 * k, y1 - y0 - .46), (.1 * k, y1 - y0 - .3), (.17 * k, y1 - y0 - .1), (.19 * k, y1 - y0 - .08), (.19 * k, y1 - y0)], 14, P)
    for a in arms:
        dx, dz = {"l": (-1, 0), "r": (1, 0), "f": (0, 1), "b": (0, -1)}[a]; pts = [(reach * (1 - math.cos(t * math.pi / 2)), -reach * 1.15 * (1 - math.sin(t * math.pi / 2))) for t in (0, .25, .5, .75, 1)]
        for (u0, v0), (u1, v1) in zip(pts, pts[1:]): s.beam((x + dx * (.09 + u0), y1 - .04 + v0, z + dz * (.09 + u0)), (x + dx * (.09 + u1), y1 - .04 + v1, z + dz * (.09 + u1)), .05, .07, P)
        with s.props():
            cx, cy = reach * .34, -reach * .3; ring = [(cx + reach * .19 * math.cos(q * math.tau / 8), cy + reach * .19 * math.sin(q * math.tau / 8)) for q in range(9)]
            for (u0, v0), (u1, v1) in zip(ring, ring[1:]): s.beam((x + dx * (.09 + u0), y1 - .04 + v0, z + dz * (.09 + u0)), (x + dx * (.09 + u1), y1 - .04 + v1, z + dz * (.09 + u1)), .022, .03, P, ends=False)


def edge(a, b):
    """The gallery's edge from a to b (x, z), its outside to the right of the way there: a scrolled band with a balustrade over it."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); ry = -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    with s.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, ry):
        s.box(0, G1 - .06, 0, L, G2 - G1 + .1, .14, P); s.box(0, G1 - .1, .03, L, .07, .2, P); s.box(0, G2 - .02, .03, L, .07, .22, P)
        with s.props():
            m = max(1, round(L / .52))
            for i in range(m):                                          # the scrolls
                x = -L / 2 + (i + .5) * L / m; q = 1 if i % 2 else -1; pts = [(x - .26 + .065 * j, G1 + .15 + q * .055 * math.sin(math.pi * j / 8)) for j in range(9)]
                for u, v in zip(pts, pts[1:]): s.beam((*u, .078), (*v, .078), .026, .02, "ash", ends=False)
                s.lathe(x, G1 + .12 + q * .02, .072, [(0, 0), (.03, .0), (.03, .012), (0, .02)], 8, "ash") if False else s.box(x, G1 + .15 - q * .035 - .02, .08, .05, .05, .02, "ash")
        n = max(2, round(L / .155))
        with s.props():
            for i in range(n):
                x = -L / 2 + (i + .5) * L / n; s.lathe(x, G2 + .05, 0, [(.03, 0), (.022, .05), (.034, .16), (.018, .3), (.022, .5), (.024, .78)], 4, P)
        s.box(0, G2 + .8, 0, L + .06, .07, .12, "oak"); s.box(0, G2 + .03, 0, L, .04, .1, P)


def arch(a, b, y, rise=.62, mat=P):
    """A flat arch between two columns of the upper floor."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = 10; at = lambda t: (a[0] + (b[0] - a[0]) * t, y + rise * math.sin(math.pi * t) ** .62, a[1] + (b[1] - a[1]) * t)
    for i in range(n): s.beam(at(i / n), at((i + 1) / n), .12, .1, mat)
    lo = [at(i / n) for i in range(n + 1)]; top = y + rise + .16
    for p, q in zip(lo, lo[1:]):
        for w in (((*p,), (*q,), (q[0], top, q[2]), (p[0], top, p[2])),): s.face(list(w), "lime"); s.face(list(w)[::-1], "lime")


Zs = (GZ, -.15, 3.6)
for k, arm, inner in ((-1, "l", "r"), (1, "r", "l")):
    for i, z in enumerate(Zs):
        column(k * GX, z, 0, G1 - .06, 1.12, ("fb" if 0 < i < 2 else "f" if i == 0 else "bf") + arm + (inner if i == 0 else "")); s.round(k * GX, z, .17, 3.6)
        column(k * GX, z, G2, H - .5, .82, "", .5)
    edge(*(((-GX, GZ), (-GX, D / 2)) if k < 0 else ((GX, D / 2), (GX, GZ)))) if False else None
    zz = [*Zs, D / 2]
    for z0, z1 in zip(zz, zz[1:]): arch((k * GX, z0), (k * GX, z1), H - .94)
for x in (-1.75, 1.75): column(x, GZ, 0, G1 - .06, 1.12, "lr"); s.round(x, GZ, .17, 3.6); column(x, GZ, G2, H - .5, .82)
xx = [-GX, -1.75, 1.75, GX]
for x0, x1 in zip(xx, xx[1:]): arch((x0, GZ), (x1, GZ), H - .94)
for q in ([(-GX, D / 2), (-GX, GZ)], [(-GX, GZ), (GX, GZ)], [(GX, GZ), (GX, D / 2)]):
    a, b = q; edge(b, a) if False else edge(a, b) if a[0] != b[0] else edge(*((a, b) if a[0] < 0 else (a, b)))
# floors and undersides of the gallery
for x0, x1, z0, z1 in ((-W / 2, -GX, -D / 2, D / 2), (GX, W / 2, -D / 2, D / 2), (-GX, GX, -D / 2, GZ)):
    s.quad((x0, G2, z1), (x1, G2, z1), (x1, G2, z0), (x0, G2, z0), "floor"); s.quad((x0, G1, z0), (x1, G1, z0), (x1, G1, z1), (x0, G1, z1), "panel")
for z in (-3.9, -.15, 3.6):
    for k in (-1, 1): s.box(k * (GX + W / 2) / 2, G1 - .16, z, W / 2 - GX, .18, .16, P, skip="t")
for x in (-1.75, 1.75): s.box(x, G1 - .16, (GZ - D / 2) / 2, .16, .18, D / 2 + GZ, P, skip="t")
s.box(0, H - .5, GZ, GX * 2, .16, .2, P); [s.box(k * GX, H - .5, (GZ + D / 2) / 2, .2, .16, D / 2 - GZ, P) for k in (-1, 1)]


# ------------------------------------------------ arched windows over the gallery
def arched(x, w, h, y, power):
    """A round-headed window standing on the back wall, lit from outside by day or by the moon."""
    a = w / 2; n = 12; top = [(a * math.cos(math.pi * i / n), h - a + a * math.sin(math.pi * i / n)) for i in range(n + 1)]
    with s.at(x, y, 0):
        s.face([(-a, 0, .03), (a, 0, .03), *[(u, v, .03) for u, v in top]][:2] + [(u, v, .03) for u, v in top], "steam")
        for (u0, v0), (u1, v1) in zip(top, top[1:]): s.beam((u0 * 1.05, v0 + (v0 - h + a) * .05, .06), (u1 * 1.05, v1 + (v1 - h + a) * .05, .06), .13, .12, "lime"); s.beam((u0 * .5, h - a + (v0 - h + a) * .5, .06), (u1 * .5, h - a + (v1 - h + a) * .5, .06), .035, .04, P)
        for k in (-1, 1): s.box(k * a * 1.05, 0, .06, .12, h - a, .13, "lime", skip="b")
        for i in (1, 2, 3, 4, 5): t = math.pi * i / 6; s.beam((a * .5 * math.cos(t), h - a + a * .5 * math.sin(t), .06), (a * math.cos(t), h - a + a * math.sin(t), .06), .035, .04, P)
        for u in (-.5, 0, .5): s.box(u * a, 0, .06, .04, h - a, .04, P, skip="tu")
        for v in (.0, .33, .66, 1): s.box(0, (h - a) * v - .02, .06, w, .045, .045, P)
        s.box(0, -.1, .1, w + .3, .1, .24, "lime")
        for g, c, p in (("day", DAY, power), ("moon", MOON, power * .8)): s.lamp(0, h * .55, .22, c, p, kind="area", area=(w * .8, h * .8), aim=(0, -.35, 1), group=g); s.lamp(0, h * .55, .9, c, p * .2, kind="area", area=(w * .8, h * .8), aim=(0, 0, -1), group=g)
with on_wall(s, W, D, "back"): arched(0, 2.0, 2.65, G2 + .55, 190); arched(-4.0, 1.25, 1.9, G2 + .8, 70); arched(4.0, 1.25, 1.9, G2 + .8, 70)


# ------------------------------------------------ goods
def parcel(x, y, z, w, h, d, ry=0, mat="tan"):
    with s.at(x, y, z, ry): s.box(0, 0, 0, w, h, d, mat); s.box(0, 0, 0, .025, h + .006, d + .008, "cream"); s.box(0, 0, 0, w + .008, h + .006, .025, "cream"); [s.beam((0, h + .012, 0), (k * .07, h + .03, .03), .02, .012, "cream") for k in (-1, 1)]


def shoe(x, y, z, ry=0, mat="black", k=1.0):
    with s.at(x, y, z, ry), s.props(): s.box(0, 0, .0, .085 * k, .018, .27 * k, "ink"); soft(s, 0, .015, .035 * k, .092 * k, .085 * k, .22 * k, mat, 2.6, nu=10, nv=5); soft(s, 0, .02, -.075 * k, .086 * k, .115 * k, .13 * k, mat, 3, nu=10, nv=5); s.lathe(0, .132 * k, -.08 * k, [(.036 * k, 0), (.026 * k, .001), (0, -.02)], 8, "ink")


def pair(x, y, z, ry=0, mat="black"):
    with s.at(x, y, z, ry): shoe(-.065, 0, 0, 5, mat); shoe(.065, 0, .02, -6, mat)


def wide_hat(x, y, z, mat="ink", ry=0, rx=0, rz=0): hat(s, x, y, z, ry, rx, rz, mat, .165, .125)


def jar(x, y, z, h=.3, sweet="pink", rad=.085):
    with s.props(): s.lathe(x, y, z, [(rad * .92, 0), (rad, .02), (rad, h * .7)], 11, sweet); s.lathe(x, y, z, [(rad * 1.01, h * .7), (rad, h * .8), (rad * .72, h * .88), (rad * .74, h * .92), (0, h * .92)], 11, "glass"); s.lathe(x, y + h * .92, z, [(rad * .82, 0), (rad * .82, h * .06), (rad * .3, h * .1), (rad * .3, h * .16), (0, h * .18)], 11, "glass"); s.box(x, y + h * .24, z, rad * 1.2, h * .2, rad * 2.06, "cream", skip="tuLR")


def stacks(x0, x1, y, room, z=.2):
    """Folded cloth in piles."""
    x = x0
    with s.props():
        while x < x1 - .2:
            w = r.uniform(.3, .4); m = r.choice(["navy", "maroon", "greatcoat", "charcoal", "tan", "teal", "steel"]); k = int(min(room - .06, r.uniform(.16, .42)) / .055)
            for i in range(k): s.box(x + w / 2 + r.uniform(-.01, .01), y + i * .055, z, w * r.uniform(.94, 1), .05, .3, m if i % 3 else r.choice([m, m, "cream", "ash"]), skip="bu", ry=r.uniform(-2, 2))
            x += w + .04


def wine(x0, x1, y, z=.2, step=.115):
    with s.props():
        x = x0
        while x < x1: bottle(s, x, y, z + r.uniform(-.015, .015), r.uniform(.29, .33), r.choice(["bottle", "bottle", "bottle", "ink", "maroon"]), .038, True); x += step


def cartons(x0, x1, y, room, z=.2):
    x = x0
    while x < x1 - .15:
        w = r.uniform(.26, .5); h = min(room - .05, r.uniform(.18, .32)); m = r.choice(["tan", "tan", "ash", "cream", "greatcoat"])
        if x + w > x1: break
        parcel(x + w / 2, y, z, w, h, .3, r.uniform(-3, 3), m); x += w + .03


# ------------------------------------------------ left: coats, shoes, hats
with on_wall(s, W, D, "left"):                                          # x runs from the front (-) to the back (+)
    for x, w, kind in ((-4.6, 2.5, "cloth"), (-1.9, 2.5, "coats"), (.75, 2.5, "coats2"), (3.0, 1.7, "boots")):
        with s.at(x, 0, 0):
            if kind.startswith("coats"):
                s.quad((-w / 2, 0, .01), (w / 2, 0, .01), (w / 2, 2.35, .01), (-w / 2, 2.35, .01), "panel"); [s.box(k * (w / 2 - .02), 0, .25, .05, 2.35, .5, "oak", skip="b") for k in (-1, 1)]; s.box(0, 2.3, .27, w + .06, .08, .56, "oak"); s.box(0, 0, .25, w, .14, .5, "oak", skip="tb"); s.quad((-w / 2, .14, .5), (w / 2, .14, .5), (w / 2, .14, 0), (-w / 2, .14, 0), "floor")
                s.tube((-w / 2, 2.12, .26), (w / 2, 2.12, .26), .018, seg=8, mat="brass")
                for i, x_ in enumerate((-.6, .6)): s.picture("pic:rail-coats", x_ + .02, .28, .34, 1.2, 1.86, flip=bool(i)); s.picture("pic:rail-coats", x_ - .03, .3, .2, 1.16, 1.82, flip=not i)
                cartons(-w / 2 + .1, w / 2 - .1, 2.38, .7, .26)
            else:
                rows = [.5, .98, 1.46, 1.94] if kind == "cloth" else [.34, .74, 1.14, 1.54, 1.94]
                shelves(s, w, 2.4, .42, rows, 0, stock=(lambda i, y, room, w=w: stacks(-w / 2 + .08, w / 2 - .06, y, room)) if kind == "cloth" else (lambda i, y, room, w=w: row(s, ["s-boots", "s-hats"], -w / 2 + .06, w / 2 - .06, y, min(room * .86, .34), z=.24)))
                if kind == "cloth": stacks(-w / 2 + .08, w / 2 - .06, .03, .44)
                cartons(-w / 2 + .1, w / 2 - .1, 2.48, .7, .24)
            s.block(0, .28, w, .6, h=2.5)
    # the way up to the gallery
    with s.at(4.85, 0, 0):
        for i in range(9): s.box(0, i * .2, -.15 - i * .27 - .13, 1.24, .2, .27, "oak", skip="btu"); s.box(0, (i + 1) * .2 - .035, -.15 - i * .27 - .11, 1.26, .035, .32, "floor")
        for k in (-1, 1): q = [(k * .65, 0, 0), (k * .65, 0, -2.6), (k * .65, 3.4, -2.6), (k * .65, 3.4, 0)]; s.face(q if k < 0 else q[::-1], "lime")
        s.quad((-.65, 0, -2.6), (.65, 0, -2.6), (.65, 3.4, -2.6), (-.65, 3.4, -2.6), "lime"); s.quad((-.65, 3.4, -2.6), (.65, 3.4, -2.6), (.65, 3.4, 0), (-.65, 3.4, 0), "soot"); s.quad((-.65, .004, 0), (.65, .004, 0), (.65, .004, -.2), (-.65, .004, -.2), "floor")
        s.lamp(0, 2.7, -1.4, WARM, 26, size=.1, group="lamps"); [s.box(k * .72, 0, .03, .15, 2.52, .1, "oak", skip="bu") for k in (-1, 1)]; s.box(0, 2.5, .04, 1.64, .16, .12, "oak", skip="b"); s.beam((.58, .95, -.1), (.58, 2.9, -2.5), .05, .05, "brass")
    # upstairs, against the wall
    with s.at(0, G2, 0):
        for x, w in ((-3.9, 3.2), (-.3, 3.0), (3.0, 2.6)):
            with s.at(x, 0, 0): shelves(s, w, 2.1, .38, [.06, .55, 1.04, 1.52], 0, stock=lambda i, y, room, w=w: row(s, ["s-cloth", "s-hats"], -w / 2 + .06, w / 2 - .06, y, min(room * .84, .36), z=.22))


def counter(x, z, L, side, w=.82, h=1.0):
    """A shop counter along z, its panelled front towards the hall. side = -1 on the left of the hall, 1 on the right."""
    with s.at(x, 0, z, 90 if side < 0 else -90):
        s.box(0, 0, -.02, L, h - .05, w - .06, "oak", skip="tu"); panels(s, L, 0, h - .05, max(2, round(L / .95)), w / 2 - .05, "oak", "panel", .035); s.box(0, h - .05, 0, L + .12, .06, w + .1, "floor"); s.box(0, 0, w / 2 - .01, L, .12, .06, "oak", skip="bu")
        s.block(0, 0, L + .1, w + .06, h=h + .05)
        yield h + .012


from contextlib import contextmanager
counter = contextmanager(counter)
with counter(-3.75, .35, 5.6, -1) as y:                                 # here x runs from the front to the back, z out into the hall
    parcel(-2.35, y, -.02, .56, .4, .5, 4); parcel(-2.4, y + .4, 0, .5, .2, .42, -5); parcel(-2.32, y + .6, -.03, .36, .22, .34, 9); parcel(-1.75, y, -.1, .36, .16, .3, -12, "cream"); parcel(-1.72, y + .16, -.1, .32, .12, .26, 6)
    sheet(s, "flat-boxes", -1.15, y + .003, .08, .66, .54, 6); pair(-.58, y, .12, 160, "black"); pair(-.22, y, .14, 172, "walnut"); pair(.12, y, .1, 190, "ink"); pair(.45, y, .14, 178, "brown")
    # the hat tree
    with s.at(1.0, y, -.02):
        s.lathe(0, 0, 0, [(.14, 0), (.14, .015), (.03, .04), (.018, .07), (.018, .86), (.03, .88), (0, .92)], 10, "oak")
        for a, t in ((20, .5), (140, .56), (260, .46), (80, .84), (320, .8)):
            q = math.radians(a); s.beam((0, t, 0), (.2 * math.cos(q), t + .1, .2 * math.sin(q)), .018, .018, "oak"); wide_hat(.2 * math.cos(q), t + .1, .2 * math.sin(q), r.choice(["ink", "felt", "walnut", "charcoal"]), a, 10, 8)
    wide_hat(1.5, y, .1, "ink", 20); wide_hat(1.86, y, -.05, "walnut", 80); sheet(s, "flat-gloves", 1.75, y + .003, .22, .36, .28, -8); sheet(s, "flat-coat", 2.3, y + .003, .05, .72, .62, 12)
s.spot("clothes", (-2.75, .25), (-3.75, 1.12, .1))
# parcels piled on the floor, one with shoes on top
for a in ((-2.75, 0, 3.75, .82, .56, .62, 8), (-2.72, .56, 3.72, .62, .3, .5, -6), (-2.95, 0, 4.55, .6, .5, .56, -10), (-1.98, 0, 4.4, .5, .34, .44, 24)): parcel(*a)
pair(-2.7, .86, 3.72, 40, "walnut"); s.block(-2.75, 3.95, .95, 1.4, h=.95); s.block(-1.98, 4.4, .55, .5, 24, .4)
for a in ((-3.2, 0, -2.95, .55, .46, .5, 6), (-3.2, .46, -2.95, .46, .24, .4, -8), (-3.22, .7, -2.96, .36, .2, .3, 12)): parcel(*a)
s.block(-3.2, -2.95, .65, .6, h=.9)

# ------------------------------------------------ right: the grocery
with on_wall(s, W, D, "right"):                                         # x runs from the back (-) to the front (+)
    for x, w, kind in ((-4.4, 2.3, "tins"), (-1.85, 2.6, "wine"), (.95, 2.6, "jars"), (3.9, 2.9, "quilts")):
        with s.at(x, 0, 0):
            rows = {"wine": [.46, .9, 1.34, 1.78], "jars": [.5, .96, 1.42, 1.88], "tins": [.4, .8, 1.2, 1.6, 2.0], "quilts": [.62, 1.24, 1.86]}[kind]
            def fill(i, y, room, w=w, kind=kind):
                if kind == "wine": wine(-w / 2 + .1, w / 2 - .06, y)
                elif kind == "jars":
                    for j in range(int((w - .2) / .22)): jar(-w / 2 + .16 + j * .222, y, .2, .27 + .06 * ((i + j) % 2), ("flesh", "amber", "wax", "maroon", "moss", "tan", "cream")[(i * 3 + j) % 7], .08)
                elif kind == "tins":
                    if i % 2: row(s, ["s-food", "s-jars"], -w / 2 + .06, w / 2 - .06, y, min(room * .84, .33), z=.24)
                    else:
                        with s.props(): [s.lathe(-w / 2 + .15 + j * .155, y, .2, [(.062, 0), (.062, .19), (.05, .195), (0, .19)], 10, r.choice(["maroon", "green", "navy", "tan", "enamel", "red"])) for j in range(int((w - .2) / .155))]
                else: row(s, ["s-quilts"], -w / 2 + .06, w / 2 - .06, y, min(room * .84, .5), z=.26)
            shelves(s, w, 2.4, .42, rows, 0, stock=fill)
            if kind in ("wine", "jars"): [s.barrel(0, 0, 0) for _ in ()]; cupboard(s, w - .1, .42, .4, 3) if kind == "wine" else None
            if kind == "jars" or kind == "wine":
                for j in range(5): jar(-w / 2 + .3 + j * (w - .6) / 4, 2.48, .22, .36, ("flesh", "maroon", "amber", "tan", "wax")[(j + int(w)) % 5], .11)
            else: cartons(-w / 2 + .1, w / 2 - .1, 2.48, .7, .24)
            s.block(0, .24, w, .52, h=2.5)
    with s.at(0, G2, 0):
        for x, w in ((-3.4, 3.0), (.2, 3.2), (3.8, 3.0)):
            with s.at(x, 0, 0): shelves(s, w, 2.1, .38, [.06, .55, 1.04, 1.52], 0, stock=lambda i, y, room, w=w: row(s, ["s-quilts", "s-cloth"], -w / 2 + .06, w / 2 - .06, y, min(room * .84, .4), z=.22))
with counter(3.75, -1.15, 3.4, 1) as y:                                 # x runs from the back to the front here
    for j, (x, z, h, c, rad) in enumerate(((-1.4, -.12, .42, "flesh", .12), (-1.12, .1, .38, "amber", .11), (-.86, -.14, .44, "maroon", .12), (-.6, .12, .34, "wax", .1), (-.36, -.1, .38, "red", .11), (-.12, .13, .32, "moss", .095))): jar(x, y, z, h, c, rad)
    sheet(s, "flat-sweets", .22, y + .003, .1, .46, .34, -6)
    # brass scales
    with s.at(.72, y, -.04), s.props():
        s.lathe(0, 0, 0, [(.13, 0), (.13, .02), (.03, .04), (.02, .3), (.035, .32), (0, .35)], 12, "brass"); s.beam((-.2, .33, 0), (.2, .33, 0), .018, .018, "brass")
        for k in (-1, 1): s.lathe(k * .2, .16, 0, [(0, 0), (.08, .008), (.1, .03), (.095, .032), (0, .015)], 12, "brass"); [s.beam((k * .2, .33, 0), (k * .2 + .09 * math.cos(q), .19, .09 * math.sin(q)), .006, .006, "brass", ends=False) for q in (0, 2.1, 4.2)]
    for x, z, m in ((1.12, -.12, "bottle"), (1.23, .02, "maroon"), (1.36, -.1, "bottle"), (1.49, .04, "ink")): bottle(s, x, y, z, .32, m, .04, True)
    with s.props(): tumbler(s, 1.2, y, .2, .038, .1, "glass", "maroon"); s.box(1.55, y, .24, .2, .1, .16, "tan")
s.spot("grocery", (2.75, -1.1), (3.75, 1.15, -1.0))
s.barrel(3.35, -3.15, .3, .82, snow=False); s.barrel(3.0, 1.0, .27, .74, snow=False)
with s.props():
    for i in range(9): a = i * 2.4; soft(s, 3.35 + .15 * math.cos(a) * (i % 3) / 2, .82 + .02 * (i % 2), -3.15 + .15 * math.sin(a) * (i % 3) / 2, .1, .09, .1, "red" if i % 3 else "green", 2.1, nu=8, nv=5)


# ------------------------------------------------ quilts, high enough to climb on
def quilt(x, y, z, w, d, h=.15, ry=0):
    """One folded quilt with a soft round fold at the front."""
    with s.at(x, y, z, ry):
        f = lambda u, v: ((u - .5) * w * (1 - .02 * math.sin(v * 9)), h * .5 + h * .5 * (math.cos(v * math.tau * .5) if False else (1 if v < .5 else -1)) * (1 - .10 * math.sin(u * 7 + v * 3) ** 2), 0)
        prof = [(-d / 2, .02), (-d / 2, h * .92), (-d * .2, h), (d * .3, h * .98), (d / 2 - .05, h * .93), (d / 2 + .02, h * .72), (d / 2 + .035, h * .5), (d / 2 + .02, h * .26), (d / 2 - .05, h * .05), (d / 2 - .1, 0)]
        n = 10; s.grid(lambda u, v: ((.5 - u) * w * (1 + .012 * math.sin(v * 11)), prof[min(9, round(v * 9))][1] * (1 + .05 * math.sin(u * 9 + z * 3)), -prof[min(9, round(v * 9))][0] * -1), n, 9, "quilt", uv=lambda u, v: (u * w + x, v * (d + h * 2) + y * 3))
        for k in (-1, 1):
            pts = [(k * w / 2 * (1 + .012 * math.sin(i / 9 * 11)), p[1], p[0]) for i, p in enumerate(prof)]; s.face(pts[::-1] if k < 0 else pts, "quilt")
QX, QZ = 4.0, 3.25
for i in range(4): quilt(QX + r.uniform(-.02, .02), i * .15, QZ + r.uniform(-.02, .02), 2.15, 1.3, .155, r.uniform(-1.5, 1.5) - 90 * 0)
soft(s, QX + .72, .6, QZ - .05, .5, .17, .8, "cream", 2.6)                                                       # a pillow
for i in range(11): quilt(5.05 + r.uniform(-.03, .03), i * .15, 1.55 + r.uniform(-.03, .03), 1.35, 1.05, .155, -90 + r.uniform(-4, 4))
s.block(QX, QZ, 2.25, 1.4, h=.65); s.block(5.05, 1.55, 1.2, 1.45, h=1.7)
s.spot("quilts", (2.35, 3.0), (QX, .62, QZ))
with on_wall(s, W, D, "front"): pass

# ------------------------------------------------ the back wall under the gallery, and small tables by the kitchen
with on_wall(s, W, D, "back"):
    for x in (-3.1, 3.1):
        with s.at(x, 0, 0):
            shelves(s, 2.1, 2.4, .4, [.4, .8, 1.2, 1.6, 2.0], 0, stock=lambda i, y, room, x=x: (stacks(-.98, 1.0, y, room, .2) if i % 2 else row(s, ["s-boots", "s-cloth"], -.98, .98, y, min(room * .84, .32), z=.24)) if x < 0 else row(s, ["s-food", "s-jars"] if i % 2 else ["s-jars", "s-food"], -.98, .98, y, min(room * .84, .33), z=.24)); cartons(-.95, .95, 2.48, .7, .22); s.block(0, .24, 2.1, .5, h=2.5)
    for k in (-1, 1): s.box(k * .88, 0, .05, .17, 3.1, .14, "oak", skip="bu")
    s.box(0, 3.05, .06, 2.06, .22, .18, "oak", skip="b"); s.box(0, 2.42, -.12, 1.6, .07, .12, "oak")                       # a bar with glass over it
    for i in range(5): s.box(-.8 + i * .4, 2.49, -.12, .035, .56, .05, "oak", skip="tb")
with on_wall(s, W, D, "back"): leaf(s, "kitchen-door", 0, "door-inn", 1.5, 2.4, .04, -108, -1); s.block(-.98, .75, .12, 1.4, 18, 2.4)
for x, z in ((-2.85, -4.75), (2.75, -4.7)):
    pass

# ------------------------------------------------ the restaurant kitchen
KX, KZ0, KZ1, KH = 2.7, -D / 2 - .3, -D / 2 - 4.1, 3.2; kz = (KZ0 + KZ1) / 2
s.quad((-KX, 0, KZ0 + .3), (KX, 0, KZ0 + .3), (KX, 0, KZ1), (-KX, 0, KZ1), "flag"); s.quad((-KX, KH, KZ1), (KX, KH, KZ1), (KX, KH, KZ0), (-KX, KH, KZ0), "plaster")
s.quad((-KX, 0, KZ1), (KX, 0, KZ1), (KX, KH, KZ1), (-KX, KH, KZ1), "plaster"); s.quad((-KX, 0, KZ0), (-KX, 0, KZ1), (-KX, KH, KZ1), (-KX, KH, KZ0), "plaster"); s.quad((KX, 0, KZ1), (KX, 0, KZ0), (KX, KH, KZ0), (KX, KH, KZ1), "plaster")
for x0, x1, y0, y1 in ((-KX, -.8, 0, KH), (.8, KX, 0, KH), (-.8, .8, 3.05, KH)): s.quad((x1, y0, KZ0), (x0, y0, KZ0), (x0, y1, KZ0), (x1, y1, KZ0), "plaster")
def pan(x, y, z, rad, mat="orange", handle=1):
    """A copper pan hanging flat on the wall by its handle."""
    with s.at(x, y, z, 0, 90), s.props(): s.lathe(0, 0, rad + .02, [(0, 0), (rad, 0), (rad, .055), (rad * .94, .055), (rad * .92, .015), (0, .015)], 14, mat); s.box(0, .015, -.1 + .02, .03, .02, .24, "iron"); 
with s.at(0, 0, KZ1):
    # the range, its fire kept in overnight
    s.box(-.55, 0, .42, 1.7, .86, .8, "iron"); s.box(-.55, .86, .42, 1.78, .05, .88, "ink"); s.box(-.55, .62, .83, 1.6, .03, .04, "brass"); s.box(-1.0, .2, .83, .5, .34, .03, "ink"); s.box(-.12, .16, .83, .62, .4, .03, "ink"); s.box(-1.0, .3, .85, .36, .12, .02, "glow")
    s.lamp(-1.0, .36, 1.1, FIRE, 26, size=.14, glow=1.1); s.lamp(-.6, 1.05, 1.5, FIRE, 40, size=.2)
    for x, rad, h, m in ((-1.05, .16, .2, "copper"), (-.55, .2, .26, "copper"), (-.05, .13, .17, "steel")):
        with s.props(): s.lathe(x, .91, .4, [(rad, 0), (rad, h), (rad * 1.05, h + .01), (rad * 1.05, h + .02), (rad * .3, h + .05), (.02, h + .06), (.025, h + .1), (0, h + .11)], 14, m)
    s.box(-.55, 2.2, .3, 1.9, .1, .62, "plaster"); s.box(-.55, 2.3, .3, 1.7, .9, .5, "plaster", skip="tb")
    s.block(-.55, .42, 1.85, .95, h=1.2)
    for y in (2.02, 1.42): s.tube((.55, y, .06), (2.55, y, .06), .012, seg=6, mat="iron")
    for i, rad in enumerate((.17, .14, .12, .15, .1)): pan(.72 + i * .42, 1.9, .05, rad, "copper" if i % 3 else "lead")
    for i, rad in enumerate((.1, .12, .15, .13, .16)): pan(.74 + i * .42, 1.3, .05, rad, "copper" if (i + 1) % 3 else "steel")
    for y in (1.3, 1.75): s.box(-2.05, y, .14, .95, .035, .26, "oak"); crockery(s, y + .035, -2.4, -1.66, .15, "mugs", .15)
with s.at(-KX, 0, kz + .2, 90):                                         # the dresser
    with s.at(0, 0, 0): cupboard(s, 1.9, .9, .45, 3); s.block(0, .26, 2.0, .55, h=1)
    shelves(s, 1.8, 1.15, .22, [1.3, 1.62], .95, stock=lambda i, y, room: [s.lathe(-.72 + j * .24, y + .11, .06, [(.0, 0), (.1, .005), (.11, .02), (0, .012)], 12, "cream") if False else s.quad((-.82 + j * .24, y, .08), (-.62 + j * .24, y, .08), (-.62 + j * .24, y + .2, .04), (-.82 + j * .24, y + .2, .04), "cream") for j in range(7)] and crockery(s, y, -.8, .8, .14, "mugs", .22))
with s.at(KX, 0, kz + .5, -90):                                         # a window for the moon, a sink below
    s.picture("pic:win-wide-dark" if False else "pic:win-tall-dark", 0, 1.35, .02, .95, 1.4); s.box(0, 1.28, .06, 1.15, .07, .2, "oak"); [s.lamp(0, 2.0, .16, c, p, kind="area", area=(.8, 1.2), aim=(0, -.4, 1), group=g) for g, c, p in (("day", DAY, 60), ("moon", MOON, 60))]
    s.box(0, .55, .32, 1.2, .3, .6, "ashlar"); s.box(0, 0, .3, 1.0, .55, .5, "ashlar", skip="tb"); s.block(0, .32, 1.25, .65, h=.95)
h = table(s, .55, kz + .35, 1.75, .95, .8, 0, "oak", "floor")
sheet(s, "flat-meal", .4, h + .006, kz + .42, .82, .57, 4)
with s.props():
    s.lathe(1.12, h, kz + .2, [(.075, 0), (.085, .02), (.06, .16), (.045, .2), (.05, .21), (.02, .24), (0, .26)], 12, "enamel"); s.beam((1.19, h + .06, kz + .2), (1.27, h + .17, kz + .2), .02, .02, "enamel"); s.box(-.1, h, kz + .12, .26, .12, .16, "tan", ry=20); s.lathe(.9, h, kz + .6, [(.035, 0), (.042, .07), (.036, .07), (.03, .01), (0, .01)], 10, "cream")
s.fx("steam", 1.12, h + .28, kz + .2); stool(s, -.75, kz + .5, .5); oil_lamp(s, .35, 2.25, kz + .1, group="lamps", power=130, hang=.68, glow=2.0)
s.spot("kitchen", (.35, kz + 1.25), (.42, .85, kz + .4))

# ------------------------------------------------ the front doors and the display windows from behind
with on_wall(s, W, D, "front"):
    s.face([(-1.2, 0, -.28), (1.2, 0, -.28), (1.2, 2.8, -.28), (-1.2, 2.8, -.28)], "black"); s.picture("pic:door-store-lit", 0, 0, -.06, 2.36, 2.8); [s.box(k * 1.27, 0, .03, .16, 2.85, .12, "oak", skip="bu") for k in (-1, 1)]; s.box(0, 2.8, .04, 2.75, .2, .15, "oak", skip="b"); s.exit("to-street", (0, 1.1), (0, 1.5, .1))
    for x in (-4.1, 4.1):
        s.quad((x - 1.8, .6, -.29), (x + 1.8, .6, -.29), (x + 1.8, 3.2, -.29), (x - 1.8, 3.2, -.29), "steam"); s.box(x, .52, -.05, 3.7, .08, .6, "floor")
        for i in range(5): s.box(x - 1.77 + i * .885, .6, -.25, .06, 2.6, .05, "oak", skip="b")
        s.box(x, 2.5, -.25, 3.6, .06, .05, "oak", skip="b"); [s.lamp(x, 1.9, .1, c, p, kind="area", area=(3.0, 2.0), aim=(0, -.3, 1), group=g) for g, c, p in (("day", DAY, 150), ("moon", MOON, 60))]; [s.lamp(x, 1.9, .8, c, p, kind="area", area=(3.0, 2.0), aim=(0, 0, -1), group=g) for g, c, p in (("day", DAY, 34), ("moon", MOON, 20))]
        for i, n_ in enumerate(("stand-coat", "stand-dress", "stand-coat")): w_ = .72 if n_ == "stand-coat" else .86; s.picture(f"cut:{n_}", x - 1.05 + i * 1.05, .6, -.02, w_, w_ / (.458 if n_ == "stand-coat" else .552), flip=True)
for x, z in ((-1.9, .2), (1.9, .55)):                                    # two islands in the open hall
    pass
with s.at(0, 0, 0):
    for x, z, w, d in ((-1.75, 1.55, 1.15, .8), (1.75, -2.05, 1.15, .8)):
        with s.at(x, 0, z, 90 if x < 0 else -90):
            s.box(0, .06, 0, w, .5, d, "oak"); s.box(0, .56, 0, w + .04, .04, d + .04, "oak"); s.box(0, .6, 0, w - .04, .02, d - .04, "velvet")
            for a in (-1, 1):
                for b in (-1, 1): s.box(a * (w / 2 - .03), .6, b * (d / 2 - .03), .035, .34, .035, "brass", skip="tu")
            for b in (-1, 1): s.box(0, .92, b * (d / 2 - .03), w, .035, .035, "brass")
            for a in (-1, 1): s.box(a * (w / 2 - .03), .92, 0, .035, .035, d, "brass")
            s.block(0, 0, w + .06, d + .06, h=1.0)
            if x < 0: sheet(s, "flat-gloves", -.2, .635, .05, .5, .38, 5); wide_hat(.32, .625, -.05, "charcoal", 10)
            else: jar(-.3, .62, 0, .26, "flesh"); jar(-.08, .62, .12, .24, "wax"); jar(.1, .62, -.1, .26, "amber"); sheet(s, "flat-sweets", .34, .635, .08, .34, .26, 80)

# ------------------------------------------------ lamps
for x, z in ((-5.7, -2.0), (-5.7, 1.7), (-5.7, 4.9), (5.7, -2.0), (5.7, 1.7), (5.7, 4.9)): oil_lamp(s, x, 2.72, z, group="lamps", power=88, hang=.68, glow=1.7)
for x in (-2.6, 2.6): oil_lamp(s, x, 2.72, -5.0, group="lamps", power=70, hang=.68, glow=1.6)
for z in (-1.2, 2.6):                                                    # two gasoliers in the open hall
    with s.props():
        s.tube((0, 4.72, z), (0, H + .2, z), .018, seg=6, mat="brass"); s.lathe(0, 4.5, z, [(0, 0), (.05, .03), (.08, .1), (.04, .2), (.02, .3)], 12, "brass")
        for i in range(5):
            a = i * math.tau / 5 + .3; X, Z = .62 * math.cos(a), .62 * math.sin(a); s.beam((0, 4.6, z), (X * .6, 4.5, z + Z * .6), .02, .02, "brass", ends=False); s.beam((X * .6, 4.5, z + Z * .6), (X, 4.62, z + Z), .02, .02, "brass", ends=False)
            s.lathe(X, 4.62, z + Z, [(.03, 0), (.045, .02), (.07, .09), (.085, .16), (.07, .22), (.05, .25)], 10, "glow")
    s.lamp(0, 4.35, z, WARM, 170, size=.4, group="lamps", glow=3.0)
s.fx("dust", 0, 1.8, 0)
with s.mover("clothes", .1, .014, -2.7, 25, ghost=True): sheet(s, "flat-coat", 0, 0, 0, 1.05, .96); hat(s, .75, 0, .35, 20, 0, 0, "ink", .165, .125)      # shown only when he throws them off

s.data["bounds"] = [(-W / 2 + .02, D / 2 - .02), (W / 2 - .02, D / 2 - .02), (W / 2 - .02, -D / 2 + .02), (.78, -D / 2 + .02), (.78, KZ0 - .02), (KX - .02, KZ0 - .02), (KX - .02, KZ1 + .02), (-KX + .02, KZ1 + .02), (-KX + .02, KZ0 - .02), (-.78, KZ0 - .02), (-.78, -D / 2 + .02), (-W / 2 + .02, -D / 2 + .02)]
s.data["ceiling"] = 3.5; s.data["camera"] = {"dist": 3.2, "fov": 56, "pitch": .13}
s.spot("reconstruct", (0, -3.2), (0, 1.45, -D / 2 - .4))
s.person("assistant", 1.25, .35, (0, 4.4), talk=(.35, 1.2), pose="stand")
s.start("start", 0, 4.35, (0, -4)); s.start("london-street", 0, 4.35, (0, -4)); s.start("store-night", 0, 1.9, (1.25, .35)); s.start("store", 0, 4.35, (0, -4))

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 2048, 24 if fast else 112, sky=(.05, .055, .07), sky_power=.06, bounces=5, weights=lambda c, m: .5 if c.y > 4.6 else .7 if c.y > 3.4 else 1.25 if m == "floor" and c.y < .1 else 1)
