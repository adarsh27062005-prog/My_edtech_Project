"""The winter mela at night: one fairground with eight dark places to wake up. Gate to the south, giant wheel to the north."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bombay import *
from fronts import hoop

s = Set("mela", 91); s.probe_step = 1.25
WARMW = (1, .68, .34)
for g, c in (("torch", BULB), ("puppets", WARMW), ("bangles", WARMW), ("gate", (1, .5, .42)), ("food", BULB), ("jalebi", (1, .5, .2)), ("mainbox", BULB), ("wheel", (1, .8, .56)), ("strings", BULB)): s.group(g, c, 0, .02)
G = lambda g: f"glow@{s.groups.index(g)}"
HUES = [(1, .16, .08), (.2, 1, .3), (.22, .42, 1), (1, .72, .16), (1, .24, .7)]

# ------------------------------------------------ the ground: trodden earth, grass at the edges, puddles of straw
LANES = [[(0, 24), (0, 9), (-1, -20)], [(-10.5, 11), (0, 8), (11, 3)], [(-10.5, 0), (0, -1), (11.4, 0)], [(-9.5, -10), (0, -8), (9.5, -10)], [(8, -12), (14, -17.5)], [(-3, -17), (5, -17)]]
def worn(x, z):
    """How much a spot is walked on: 1 on the lanes and round the mast, 0 where grass stands."""
    d = min(min(away(x, z, l) for l in LANES), max(0, math.hypot(x + .6, z - 1.2) - 3.2)); n = .5 + .5 * math.sin(x * .9 + z * .6) * math.cos(z * .8 - x * .3); m = .5 + .5 * math.sin(x * .37 - z * .52 + 1.3) * math.sin(z * .31 + x * .22)
    return 1 - .5 * smoothstep(.7, 2.6, d + (n - .5) * 1.2) - .5 * smoothstep(3.2, 6.6, d + n * 1.6 + m * 1.8)
out = lambda x, z: smoothstep(18, 22, max(abs(x - .4), abs(z + 2.6) * .92))
def warp(k, a, b, c, d, t=.11):
    """Small squares inside the fair (b to c), large ones in the fields round it."""
    return a + (b - a) * k / t if k < t else c + (d - c) * (k - 1 + t) / t if k > 1 - t else b + (c - b) * (k - t) / (1 - 2 * t)
gx, gz = (lambda u: warp(u, -44, -20, 20.8, 44)), (lambda v: warp(v, 48, 17.6, -23, -44))
s.grid(lambda u, v: (gx(u), -.02 if abs(gx(u)) > 22 else 0, gz(v)), 64, 64, "mix:turf|fairground|lane|p", uv=lambda u, v: (gx(u), -gz(v)), col=lambda u, v: worn(gx(u), gz(v)) * (1 - out(gx(u), gz(v))) if max(abs(gx(u)), abs(gz(v))) < 24 else .12)
s.data["wet"] = .9; s.data["puddles"] = [[-2.7, -14.6, 1.7], [2.9, -10.6, 1.0], [-14.9, 3.6, 1.15], [2.6, 7.6, 1.15], [10.9, -5.0, 1.2], [-6.6, -11.2, .9], [-4.4, 12.0, .75], [6.4, 1.6, .8]]
with s.props():
    for i in range(170):                                # leaf plates, straw, petals
        x, z = s.rng.uniform(-18, 18), s.rng.uniform(-20, 17); a = s.rng.uniform(0, 180); m = s.rng.choice(["orange", "yellow", "paper", "tan", "pink", "paper"]); r = s.rng.uniform(.03, .08)
        with s.at(x, .012, z, a): s.face([(-r, 0, r * .6), (r, 0, r * .7), (r * .8, .006, -r * .6), (-r, .003, -r * .5)], m)


# ------------------------------------------------ what a fair is made of
def pole(x, z, h, r=.05, y=0, mat="culm", tie=()):
    """A bamboo pole; tie: heights where rope is wound round it."""
    s.tube((x, y, z), (x, h, z), r, r * .82, 8, mat, caps="b")
    with s.props():
        for t in tie: k = r * (1 - .18 * t / h); s.tube((x, t - .045, z), (x, t + .045, z), k + .011, seg=8, mat="rope", caps="")


def cloth(fn, nu, nv, mat, size=None, gap=.016, loose=None, uv=None):
    """A sheet seen from both sides. fn(u, v) -> point; the second side is the same sheet turned over. loose(u, v): how free it hangs in the wind there, 0 to 1."""
    if loose: mat += "~wind"
    s.grid(fn, nu, nv, mat, size=size, col=loose, uv=uv)
    def back(u, v):
        p, i, j = 1 - u, .01 if u > .02 else -.01, .01 if v < .98 else -.01; a, b, c = Vector(fn(p, v)), Vector(fn(p + i, v)), Vector(fn(p, v + j)); n = (b - a).cross(c - a) * (1 if i * j > 0 else -1); return tuple(a - (n.normalized() * gap if n.length > 1e-9 else Vector((0, 0, 0))))
    s.grid(back, nu, nv, mat, size=size, col=loose and (lambda u, v: loose(1 - u, v)), uv=uv)


def kanaat(a, b, h=2.25, block=True):
    """The painted cloth wall round a mela, on bamboo poles."""
    A, B = Vector((a[0], 0, a[1])), Vector((b[0], 0, b[1])); L = (B - A).length; n = max(1, round(L / 2.1)); ry = -math.degrees(math.atan2(B.z - A.z, B.x - A.x))
    with s.at(a[0], 0, a[1], ry):
        ph = s.rng.random() * 6; w = L / n; bay = lambda x: abs(math.sin(math.pi * x / w)); fold = lambda x: .05 * math.sin(x * 5.1 + ph) + .03 * math.sin(x * 11.7)
        cloth(lambda u, v: (u * L, .03 + (h - .03 - .09 * bay(u * L) ** .8) * v, fold(u * L) * (1.1 - .9 * v) + .05 * bay(u * L)), n * 7, 3, "qanat", gap=.02, loose=lambda u, v: .8 * bay(u * L) * (1 - v) ** 1.2, uv=lambda u, v: (u * n, v * .998 + .001))
        for i in range(n + 1): pole(i * w, .06, h + .30 + .12 * s.rng.random(), .042, tie=(h - .06, h * .52))
        with s.props(): s.beam((0, h - .02, .1), (L, h - .02, .1), .012, .012, "rope", ends=False)
        if block: s.block(L / 2, 0, L, .3, h=2.4)


def fairy(a, b, sag, group, n, power=0, size=.42, hues=HUES, mat="black", lit=1):
    """A string of little coloured lamps. They are painted by the game, and a few white lamps bake their light."""
    P = wire(s, a, b, sag, .007, max(4, min(12, n)), mat); A, B = Vector(a), Vector(b)
    for i in range(n):
        t = (i + .5) / n; p = A.lerp(B, t) - Vector((0, sag * 4 * t * (1 - t) + .05, 0)); s.fx("glow", p.x, p.y, p.z, size=size, group=group, hue=list(HUES[i % len(hues)] if hues is HUES else hues[i % len(hues)]), seed=round((i * .2) % 1, 2))
        with s.props(): s.lathe(p.x, p.y - .035, p.z, [(0, 0), (.026, .02), (.024, .05), (.01, .07)], 5, ("red", "green", "blue", "yellow", "pink")[i % 5] if hues is HUES else "glass", smooth=False)
    if power:
        for t in ((.5,) if lit == 1 else [(k + .5) / lit for k in range(lit)]): p = A.lerp(B, t) - Vector((0, sag * 4 * t * (1 - t) + .2, 0)); s.lamp(p.x, p.y, p.z, BULB, power, .25, group=group)
    return P


def hung(x, y, z, group, power, glow=1.5, cord=.4, r=.055):
    """A bare bulb of a stall: grey glass until its stall wakes."""
    with s.props():
        s.lathe(x, y - r * 1.25, z, [(0, 0), (r * .7, r * .35), (r, r * 1.2), (r * .72, r * 2.1), (r * .4, r * 2.7), (r * .36, r * 3.1)], 10, G(group)); s.lathe(x, y + r * 1.6, z, [(r * .5, 0), (r * .55, r * .3), (r * .45, r * 1.5), (.008, r * 1.8)], 8, "brass"); s.tube((x, y + r * 3.2, z), (x, y + cord, z), .008, seg=5, mat="black", caps="")
        s.lathe(x, y + r * 1.4, z, [(.17, 0), (.15, .03), (.05, .1), (.03, .12)], 14, "enamel"); s.lathe(x, y + r * 1.4 - .004, z, [(.03, .11), (.05, .09), (.15, .02), (.17, 0)], 14, "white")
    s.lamp(x, y - .06, z, BULB, power, .07, group=group, glow=glow)


def knife(x, y, z, h=.62, ry=0, post=True):
    """The stall's own switch on its board, the thing that is pulled at the end."""
    with s.at(x, 0, z, ry):
        if post: s.box(0, 0, -.06, .12, y + h + .1, .1, "timber")
        s.box(0, y, -.02, h * .49, h * .68, .05, "timber"); s.face([(-h * .244, y, .012), (h * .244, y, .012), (h * .244, y + h, .012), (-h * .244, y + h, .012)], "pic:knife-switch", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])


def oil(x, y, z, power=16, hang=0.): lantern(s, x, y, z, power, (1, .5, .17), .085, .8, hang)


def stall(w, d, roof, front, group, h=2.35, shelf=None, back="qanat", counter=True, power=150, trim="print", bulbs=1, garland=True):
    """A stall at the origin facing +z: bamboo, a sloping cloth roof with a scalloped edge, cloth walls, a counter in a printed cloth."""
    X, Z0, Z1, over = w / 2, -d / 2, d / 2, .62
    for x in (-X, X):
        for z, k in ((Z0, .1), (Z1, 0)): pole(x, z, h + .05 + k, .05, tie=(h - .06, 1.05) if z == Z1 else (h,))
    def top(x, z):                                      # height of the roof cloth
        r = .72 * (1 - abs((z - .05) / (Z1 + over)) ** 1.15); return h + r - .07 * math.sin(math.pi * (x / w + .5)) * (1 - r)
    span = lambda v: Z1 + over - (d + over + .3) * v
    lift = lambda u, z: .32 * math.sin(math.pi * u) * min(1, abs(z - .05) / 1.1)
    cloth(lambda u, v: ((u - .5) * (w + .5), top((u - .5) * w, span(v)), span(v)), 10, 10, roof, size=2.0, loose=lambda u, v: lift(u, span(v)))
    s.tube((-X - .22, h + .7, .05), (X + .22, h + .7, .05), .04, .036, 8, "culm")
    n = round((w + .5) / .34); E = Z1 + over
    cloth(lambda u, v: ((u - .5) * (w + .5), top((u - .5) * w, E) + .01 - (1 - v) * (.2 + .13 * abs(math.sin(math.pi * u * n)) ** .7), E + .015 + .012 * math.sin(u * 40)), n * 5, 1, trim, size=1.1, loose=lambda u, v: lift(u, E) + .75 * (1 - v))
    ph = s.rng.random() * 6; f = lambda x: .03 * math.sin(x * 6 + ph)
    cloth(lambda u, v: ((u - .5) * w, .03 + (h + .02) * v, Z0 + f(u * w)), 12, 3, back, loose=lambda u, v: .5 * (1 - v) * math.sin(math.pi * u), uv=(lambda u, v: (u * round(w / 2.1), v * .998 + .001)) if back == "qanat" else None)
    for i in range(n - 1):                              # a row of small coloured lamps under the scallops
        x = ((i + 1) / n - .5) * (w + .5); s.fx("glow", x, top(x / (w + .5) * w, E) - .22, E + .05, size=.30, group=group, hue=list(HUES[i % 5]), seed=round(i * .17 % 1, 2))
    for k in (-1, 1): cloth(lambda u, v, k=k: (k * X, .03 + (top(0, Z0 + (d - .25) * (u if k > 0 else 1 - u)) - .1) * v, (Z0 + (d - .25) * (1 - u) if k > 0 else Z0 + (d - .25) * u) + 0 * v), 5, 3, roof, size=2.0, loose=lambda u, v: .5 * (1 - v) * math.sin(math.pi * u))
    if counter:
        s.box(0, .82, Z1 - .3, w - .1, .06, .72, "plank"); s.box(0, 0, Z1 - .34, w - .3, .82, .56, "canvas", skip="ut"); m = max(1, round(w / 1.95)); cw = (w - .08) / m; ar = {"front-magenta": 2.275, "front-orange": 2.1, "front-green": 2.07, "front-purple": 2.125}[front]
        for i in range(m): s.picture("pic:" + front, -w / 2 + .04 + cw * (i + .5), .88 - cw / ar if cw / ar < .87 else .01, Z1 + .075, cw, min(.87, cw / ar))
        for k in (-1, 1): s.box(k * (w / 2 - .06), .0, Z1 - .3, .04, .84, .66, "print")
    if shelf:
        for (nm, y, ar) in shelf: sw = min(w - .5, .62 * ar); s.box(0, y - .03, Z0 + .22, w - .3, .035, .3, "plank"); s.picture("cut:" + nm, -(w - .5) / 4 if w > 2.8 else 0, y - .04, Z0 + .3, sw * .92, sw * .92 / ar)
    if garland:
        for k in (-1, 1): gw = w * .5; s.picture("cut:garland", k * w * .25, top(w * .25, E) - gw / 2.47 + .05, E + .11, gw, gw / 2.47)
    for i in range(bulbs): hung((i - (bulbs - 1) / 2) * w * .42, h - .2, .35, group, power / bulbs)
    s.shy(0, .44, w + .5, d + .88)
    if counter: s.block(0, 0, w + .1, d + .1, h=.95); s.block(0, Z0, w + .1, .2, h=2.4); s.block(-X, -.15, .2, d - .3, h=2.4); s.block(X, -.15, .2, d - .3, h=2.4)


# ------------------------------------------------ things that stand about
def ball(x, y, z, r, mat, seg=7): s.lathe(x, y - r, z, [(0, 0), (r * .78, r * .35), (r, r), (r * .78, r * 1.65), (0, r * 2)], seg, mat)


def flags(a, b, sag, step=.33, size=.25):
    """A line of paper flags, pointed ones and swallowtails by turns, each seen from both sides."""
    A, B = Vector(a), Vector(b); L = (B - A).length; n = max(3, int(L / step)); at = lambda t: A.lerp(B, t) - Vector((0, sag * 4 * t * (1 - t), 0)); wire(s, a, b, sag, .004, 10, "linen"); N = (B - A).cross(Y).normalized() * .004
    with s.props():
        for i in range(n):
            p, q = at((i + .14) / n), at((i + .86) / n); d = Vector((0, -size, 0)); m = (p + q) / 2; hue = ("red", "yellow", "green", "pink", "blue", "orange", "white")[(i * 3 + int(abs(a[0]) * 3)) % 7] + "~wind"; far = .55 + .35 * s.rng.random()
            shape = [(p, m + d * 1.25, q)] if i % 2 else [(p, p + d * 1.1, m + d * .72), (p, m + d * .72, q), (q, m + d * .72, q + d * 1.1)]
            for t in shape:
                c = [.12 if v in (p, q) else far for v in t]; s.face([tuple(v + N) for v in t], hue, col=c); s.face([tuple(v - N) for v in reversed(t)], hue, col=c[::-1])


def matka(x, y, z, k=1., mat="clay", lid=False):
    """A round clay water pot."""
    s.lathe(x, y, z, [(r * k, h * k) for r, h in ((0, 0), (.09, 0), (.165, .06), (.2, .16), (.165, .27), (.085, .325), (.075, .35), (.10, .38), (.085, .385), (.068, .35), (0, .34))], 14, mat)
    if lid: s.lathe(x, y + .375 * k, z, [(.115 * k, 0), (.11 * k, .02 * k), (.02 * k, .035 * k), (.025 * k, .06 * k), (0, .065 * k)], 12, mat)


def gas(x, z):
    """A red cylinder of cooking gas."""
    s.lathe(x, 0, z, [(.14, 0), (.158, .025), (.158, .42), (.125, .52), (.05, .555), (.05, .6), (0, .61)], 14, "red"); s.round(x, z, .17, .6)
    with s.props(): s.lathe(x, .5, z, [(.112, 0), (.112, .14), (.104, .14), (.104, .02)], 14, "red"); s.tube((x, .58, z), (x + .07, .6, z), .014, seg=6, mat="brass")


def basket(x, y, z, r, mats=("orange", "yellow"), n=22, seg=16):
    """A cane basket heaped with marigolds."""
    s.lathe(x, y, z, [(0, 0), (r * .72, 0), (r, r * .5), (r * 1.05, r * .53), (r * .98, r * .5), (r * .9, r * .4), (0, r * .42)], seg, "bamboo", uvk=.42)
    with s.props():
        for i in range(n): a, q = i * 2.4, r * .82 * math.sqrt((i + .5) / n); ball(x + math.cos(a) * q, y + r * (.52 + .34 * (1 - (q / r) ** 2)), z + math.sin(a) * q, r * .155, mats[i % len(mats)], 6)


def rangoli(x, z, R, turn=0):
    """A pattern of coloured powder on the ground, with clay lamps burning round it."""
    k_ = -1
    with s.at(x, 0, z, turn), s.props():
        s.lathe(0, .004, 0, [(R * 1.03, 0), (R, .004), (0, .0045)], 32, "maroon", smooth=False)
        for k, (r0, r1, n, w, off, mat) in enumerate(((.0, .17, 6, .5, 0, "yellow"), (.12, .44, 8, .34, .5, "pink"), (.30, .60, 8, .24, 0, "white"), (.46, .80, 16, .16, .5, "orange"), (.66, .90, 16, .14, 0, "green"), (.82, 1.0, 32, .07, .5, "white"))):
            y = .010 + k * .0014
            for i in range(n):
                a = (i + off) / n * math.tau; f = lambda r, da: (math.sin(a + da) * r * R, y, math.cos(a + da) * r * R); m = r0 + (r1 - r0) * .58; s.face([f(r0, 0) if r0 else f(.001, 0), f(m, w), f(r1, 0), f(m, -w)][::k_], mat)
    for i in range(5): a = (i + .3) / 5 * math.tau; diya(x + math.sin(a) * R * 1.12, 0, z + math.cos(a) * R * 1.12)
    s.lamp(x, .3, z, (1, .5, .17), 5, .3)


def diya(x, y, z):
    """A clay lamp no wider than a palm."""
    with s.props(): s.lathe(x, y, z, [(.026, 0), (.045, .012), (.052, .028), (.044, .026), (0, .016)], 9, "clay")
    s.fx("fire", x, y + .05, z + .036, size=.05)


def bench(x, z, w=1.7, ry=0, mat="plank"):
    with s.at(x, 0, z, ry): s.box(0, .4, 0, w, .05, .3, mat); [s.box(k * (w / 2 - .16), 0, 0, .07, .4, .26, "timber") for k in (-1, 1)]; s.block(0, 0, w, .32, h=.46)


def bale(x, z, ry=0, y=0, block=True):
    with s.at(x, y, z, ry):
        s.box(0, 0, 0, .92, .4, .46, "thatch", size=1.5)
        with s.props(): [s.box(k * .24, -.004, 0, .018, .41, .472, "rope") for k in (-1, 1)]
        if block: s.block(0, 0, .95, .48, h=.45)


def thela(x, z, ry):
    """The peanut seller's hand-cart: four cycle wheels, a striped cloth, a heap kept warm by a lantern."""
    with s.at(x, 0, z, ry):
        W, D, y = 1.8, .95, .86; s.box(0, y, 0, W, .06, D, "plank"); s.block(0, 0, W + .5, D + .2, h=1.1)
        for k in (-1, 1): s.box(0, y - .02, k * (D / 2 - .02), W + .06, .15, .04, "timber"); s.box(k * (W / 2 - .02), y - .02, 0, .04, .15, D, "timber")
        for sx in (-.58, .58):
            s.beam((sx, .36, -.5), (sx, .36, .5), .05, .05, "iron")
            for sz in (-.44, .44): s.beam((sx, .36, sz * .9), (sx, y, sz * .9), .05, .05, "timber")
            with s.props():
                for sz in (-.5, .5):
                    hoop(s, sx, .36, sz, .34, .022, "black", 16)
                    for i in range(4): a = i / 4 * math.pi; c, d = math.cos(a) * .33, math.sin(a) * .33; s.beam((sx - c, .36 - d, sz), (sx + c, .36 + d, sz), .008, .008, "silver", ends=False)
        for k in (-1, 1): s.beam((W / 2, y + .03, k * .36), (W / 2 + .42, y + .16, k * .36), .045, .045, "timber")
        s.tube((W / 2 + .42, y + .16, -.42), (W / 2 + .42, y + .16, .42), .022, seg=7, mat="timber")
        for a in (-1, 1): [pole(a * (W / 2 - .06), b * (D / 2 - .05), 2.12, .022, y, tie=(2.05,)) for b in (-1, 1)]
        f = lambda u, v: ((u - .5) * (W + .5), 2.14 + .16 * math.sin(math.pi * v) - .07 * math.sin(math.pi * u), (.5 - v) * (D + .6)); cloth(f, 8, 6, "stripe", loose=lambda u, v: .35 * math.sin(math.pi * u) * math.sin(math.pi * v))
        cloth(lambda u, v: ((u - .5) * (W + .5), 2.14 - .07 * math.sin(math.pi * u) - (1 - v) * (.13 + .08 * abs(math.sin(math.pi * u * 7)) ** .7), (D + .6) / 2 + .01), 28, 1, "print", size=1.1, loose=lambda u, v: .8 * (1 - v))
        s.lathe(-.38, y + .06, .05, [(.40, 0), (.36, .05), (.22, .17), (.08, .235), (0, .245)], 18, "fairground", uvk=.55); s.lathe(.36, y + .06, -.1, [(.24, 0), (.21, .05), (.11, .12), (0, .145)], 14, "fairground", uvk=.5)
        with s.props():
            for i in range(6): s.lathe(.30 + (i % 3) * .11, y + .06, .26 + (i // 3) * .1, [(0, 0), (.036, .13), (.030, .13), (0, .02)], 8, "paper")
            s.tube((.74, y + .06, .1), (.74, y + .52, .1), .012, seg=6, mat="brass"); s.beam((.74, y + .5, -.12), (.74, y + .5, .32), .012, .016, "brass")
            for k in (-.12, .32): s.lathe(.74, y + .19, k, [(0, 0), (.07, .008), (.09, .03), (.085, .03), (0, .012)], 12, "brass"); [s.beam((.74 + math.cos(q) * .085, y + .22, k + math.sin(q) * .085), (.74, y + .5, k), .003, .003, "brass", ends=False) for q in (0, 2.1, 4.2)]
        oil(-.1, 1.78, .1, 24, .3)


def charpai(x, z, ry=0):
    """A string bed with a folded quilt."""
    with s.at(x, 0, z, ry):
        for a in (-1, 1):
            for b in (-1, 1): s.lathe(a * .92, 0, b * .42, [(.035, 0), (.045, .1), (.03, .2), (.045, .34), (.05, .4), (.04, .5), (0, .52)], 10, "oak")
        for b in (-1, 1): s.tube((-.92, .42, b * .42), (.92, .42, b * .42), .03, seg=8, mat="culm"); s.tube((b * .92, .42, -.42), (b * .92, .42, .42), .03, seg=8, mat="culm")
        f = lambda u, v: ((u - .5) * 1.84, .44 - .05 * math.sin(math.pi * u) * math.sin(math.pi * v), (.5 - v) * .84); s.grid(f, 6, 4, "bamboo", size=.34); s.quad((-.92, .40, -.42), (.92, .40, -.42), (.92, .40, .42), (-.92, .40, .42), "bamboo", size=.34)
        soft(s, -.56, .42, 0, .5, .17, .62, "quilt", 4, nu=14, nv=7); soft(s, -.54, .57, .02, .42, .11, .5, "maroon", 3, nu=14, nv=7); s.block(0, 0, 1.95, .95, h=.55)


def pump(x, z, ry=0):
    """The hand pump everybody drinks from, on its slab."""
    with s.at(x, 0, z, ry):
        s.box(0, 0, .2, 1.3, .08, 1.5, "concrete"); s.tube((0, .08, 0), (0, .95, 0), .055, seg=12, mat="ironwork"); s.lathe(0, .08, 0, [(.13, 0), (.13, .03), (.07, .05)], 12, "ironwork"); s.lathe(0, .92, 0, [(.085, 0), (.1, .04), (.1, .2), (.085, .24), (.04, .27), (0, .28)], 14, "ironwork"); s.round(0, 0, .16, 1.2)
        s.tube((0, .88, .04), (0, .86, .30), .032, .03, 10, "ironwork"); s.tube((0, .87, .30), (0, .74, .345), .03, .028, 10, "ironwork"); s.beam((0, 1.14, .06), (0, 1.17, -.16), .035, .05, "iron"); s.beam((0, 1.17, -.16), (0, .72, -.62), .03, .045, "iron")
        s.lathe(0, .08, .40, [(0, 0), (.115, 0), (.15, .24), (.158, .25), (.145, .24), (.125, .17), (0, .17)], 16, "silver"); s.lathe(0, .255, .40, [(.13, 0), (0, .0005)], 16, "water"); s.round(0, .4, .17, .4)
        with s.props(): hoop(s, 0, .33, .40, .145, .006, "steel", 12, 0, 180)


def shoot(x, z, ry=0):
    """Three shots at the balloons: a board, a table and an air rifle."""
    with s.at(x, 0, z, ry):
        s.box(0, .75, -.9, 2.3, 1.55, .05, "plank"); [s.box(k * 1.12, 0, -.95, .09, 2.5, .09, "timber") for k in (-1, 1)]; s.box(0, 2.3, -.92, 2.5, .1, .12, "timber"); s.block(0, -.9, 2.4, .3, h=2.4)
        with s.props():
            for i in range(9):
                for j in range(5):
                    if (i * 7 + j * 3) % 11 == 5: continue           # somebody has hit a few
                    ball(-1.0 + i * .25 + (j % 2) * .06, .96 + j * .28, -.79, .10, ("red", "yellow", "blue", "pink", "green", "orange")[(i * 2 + j * 5) % 6], 9)
            s.beam((-.34, .87, .62), (.36, .895, .58), .035, .05, "walnut"); s.tube((.30, .905, .585), (.98, .93, .55), .012, seg=7, mat="steel"); s.box(-.8, .85, .6, .18, .07, .13, "tin")
        s.box(0, .78, .6, 2.1, .06, .5, "plank"); s.box(0, .1, .6, 1.95, .68, .42, "qanat", size=2.1); s.block(0, .6, 2.15, .55, h=.9)
        flags((-1.12, 2.5, -.9), (1.12, 2.5, -.9), .12, .2, .18); s.beam((0, 2.42, -.9), (0, 2.46, -.05), .03, .03, "iron"); hung(0, 2.2, -.06, "strings", 90, 1.0, .22); oil(-1.35, 1.72, -.5, 24, .32); pole(-1.35, -.62, 2.1, .03); s.beam((-1.35, 2.04, -.64), (-1.35, 2.04, -.46), .025, .025, "timber")


def pinwheels(x, z):
    """A straw-bound pole stuck full of paper windmills."""
    pole(x, z, 1.35, .028); s.lathe(x, 1.15, z, [(.03, 0), (.085, .05), (.095, .3), (.09, .58), (.05, .66), (0, .67)], 10, "thatch", uvk=.6); s.round(x, z, .2, 1.6)
    with s.props():
        for i in range(15):
            a, y = i * 2.4, 1.24 + i * .038; d = Vector((math.cos(a), .35, math.sin(a))).normalized(); c = Vector((x, y, z)) + d * .34; u = Y.cross(d).normalized(); v = d.cross(u); s.beam((x, y, z), tuple(c), .008, .008, "tan", ends=False)
            for k in range(4):
                b = k * math.pi / 2 + i; e = u * math.cos(b) + v * math.sin(b); g = u * math.cos(b + .75) + v * math.sin(b + .75); t = [tuple(c + d * .012), tuple(c + e * .105), tuple(c + g * .075 + d * .02)]; h = ("red", "yellow", "blue", "pink", "green", "orange")[(i + (k % 2) * 2) % 6]; s.face(t, h); s.face(t[::-1], h)


# ------------------------------------------------ 0. Bua's workshop
with s.at(-14.2, 0, 9.6, 90):
    stall(4.4, 2.9, "tarp", "front-orange", "torch", counter=False, power=190, bulbs=1, garland=False)
    s.block(0, -1.4, 4.4, .3); s.block(-2.2, -.2, .3, 2.4); s.block(2.2, -.2, .3, 2.4)
    s.box(0, .8, .05, 2.5, .07, .85, "plank"); s.block(0, .05, 2.5, .85, h=.9)
    for x in (-1.15, 1.15):
        for z in (-.3, .4): s.box(x, 0, z, .09, .8, .09, "timber")
    s.box(0, .16, .05, 2.3, .04, .7, "timber")
    s.box(.1, .87, .1, 1.0, .03, .58, "oak")             # the practice board
    with s.props():
        for i, (x, z) in enumerate(((-.3, .25), (.1, .25), (.5, .25), (-.3, -.08), (.1, -.08), (.5, -.08))): s.lathe(x, .9, z, [(.018, 0), (.02, .012), (0, .02)], 7, "brass")
        for a, b in (((-.3, .25), (.1, .25)), ((.5, .25), (.5, -.08)), ((-.3, -.08), (-.3, .25))): s.beam((a[0], .915, a[1]), (b[0], .915, b[1]), .035, .006, "copper", ends=False)
        for x in (.2, .34): s.tube((x, .945, -.08), (x + .12, .945, -.08), .03, seg=9, mat="maroon"); s.tube((x + .12, .945, -.08), (x + .135, .945, -.08), .012, seg=6, mat="brass")
        s.tube((-.95, .92, .2), (-.72, .92, .26), .035, .035, 10, "silver"); s.tube((-.72, .92, .26), (-.66, .92, .275), .035, .058, 10, "silver")
        s.box(.95, .87, -.1, .26, .2, .2, "bottle"); s.box(.95, 1.07, -.1, .24, .02, .18, "black"); s.tube((.9, 1.09, -.1), (.9, 1.12, -.1), .012, seg=6, mat="brass"); s.tube((1.0, 1.09, -.1), (1.0, 1.12, -.1), .012, seg=6, mat="red")
    s.picture("pic:tool-board", -.95, 1.12, -1.36, 1.75, 1.75 / 1.57); s.box(1.15, 1.2, -1.24, 1.5, .035, .3, "plank"); s.box(1.15, 1.72, -1.24, 1.5, .035, .3, "plank")
    for i in range(5): coil(s, .62 + i * .25, 1.235, -1.22, .1, .12, ("copper", "copper", "red", "black", "green")[i])
    with s.props():
        for i in range(4): s.lathe(.66 + i * .3, 1.755, -1.22, [(.0, 0), (.05, .02), (.075, .1), (.05, .18), (.03, .2), (.028, .25), (0, .26)], 9, "glass" if i % 2 else "white")
    s.crate(1.55, -.6, .75, .42, .5, 0, 8, "floor"); s.box(1.55, .42, -.6, .72, .07, .5, "oak", ry=8)      # the trunk with the meters
    with s.props(): s.box(1.45, .49, -.55, .22, .2, .16, "black"); s.box(1.45, .52, -.465, .17, .12, .01, "white"); s.box(1.72, .49, -.62, .22, .2, .16, "walnut"); s.box(1.72, .52, -.535, .17, .12, .01, "white")
    stool(s, -1.55, .75, .46, .17); oil(-1.95, 1.75, 1.15, 26, .4)
    s.lathe(-1.85, 0, -.85, [(.27, 0), (.27, .05), (.1, .06), (.1, .34), (.27, .35), (.27, .4), (0, .4)], 14, "timber"); s.lathe(-1.85, .06, -.85, [(.21, 0), (.21, .28)], 14, "copper")
    knife(2.32, 1.02, 1.52); s.round(2.32, 1.5, .14, 2)
    s.person("bua", -.55, -.75, (0, 3), talk=(-.35, 1.35)); s.person("pinky", 1.75, 2.2, (0, 1), talk=(.9, 2.4))
    s.spot("board", (.1, 1.1), (.1, .95, .1)); s.spot("sw-torch", (2.32, 2.3), (2.32, 1.35, 1.55)); s.spot("tools", (-1.55, 1.35), (-.95, 1.7, -1.3)); s.spot("wires", (1.75, .9), (1.15, 1.4, -1.2))
    s.start("start", 1.3, 4.6, (0, 0))

# ------------------------------------------------ 1. the puppet booth
with s.at(-15.6, 0, -.6, 90):
    W, H, D = 4.4, 3.35, 1.9
    s.box(0, 0, .55, W, 1.12, D - 1.1, "plank"); s.box(0, 1.12, .32, W + .1, .07, D - .5, "timber")
    for k in (-1, 1): s.box(k * (W / 2 - .28), 1.19, .86, .62, H - 1.19, .1, "plank"); s.box(k * (W / 2 - .02), 0, 0, .09, H, D, "plank")
    s.box(0, H - .5, .86, W, .52, .1, "plank"); s.box(0, 0, -D / 2, W, H, .08, "timber"); s.box(0, H, .05, W + .3, .08, D + .4, "timber")
    s.picture("pic:gate-top", 0, H + .08, .95, 3.7, 3.7 / 2.25); s.box(0, H + .08, .9, 3.2, .3, .06, "timber")
    cloth(lambda u, v: ((u - .5) * (W - .2), 1.19 + (H - 1.3) * v, -D / 2 + .1 + .035 * math.sin(u * 38)), 40, 2, "velvet")
    for k in (-1, 1): s.picture("cut:pup-curtain", k * 1.02, 1.19, .8, 1.06, 1.68, flip=k > 0)
    [s.picture("cut:garland", k * 1.06, H - .86, 1.02, 2.12, .858, flip=k > 0) for k in (-1, 1)]; s.beam((-W / 2 + .3, H - .62, .1), (W / 2 - .3, H - .62, .1), .04, .04, "timber")
    for nm, x, h, ar in (("king", -.72, 1.02, .523), ("queen", .04, 1.0, .706), ("drummer", .76, .98, .422)):
        with s.mover("pup-" + nm, x, 1.27, .28, 180, ghost=True, open=180):   # they turn to face the children
            w = h * ar; s.face([(-w / 2, 0, .02), (w / 2, 0, .02), (w / 2, h, .02), (-w / 2, h, .02)], f"pic:pup-{nm}", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)]); s.face([(w / 2, 0, -.02), (-w / 2, 0, -.02), (-w / 2, h, -.02), (w / 2, h, -.02)], f"pic:pup-{nm}-back", uvs=[(1, 0), (0, 0), (0, 1), (1, 1)])
            for k in (-1, 0, 1): s.beam((k * w * .36, h * (.42 if k else .98), 0), (k * .06, 1.52, 0), .006, .006, "linen", ends=False)
            s.beam((-.13, 1.52, 0), (.13, 1.52, 0), .025, .025, "timber")
    s.lamp(0, 2.45, .75, BULB, 120, .1, kind="spot", area=120, aim=(0, -.45, -.8), group="puppets"); s.lamp(0, 2.75, 1.6, BULB, 90, .15, group="puppets", glow=0); hung(-1.55, 2.62, 1.12, "puppets", 60, 1.3, .3); hung(1.55, 2.62, 1.12, "puppets", 60, 1.3, .3)
    for k in (-1, 1): s.beam((k * 1.55, 3.0, .9), (k * 1.55, 2.93, 1.15), .03, .03, "iron")
    fairy((-1.9, H + .2, 1.02), (0, H + 1.72, 1.02), -.1, "puppets", 9, size=.36); fairy((0, H + 1.72, 1.02), (1.9, H + .2, 1.02), -.1, "puppets", 9, size=.36)
    s.block(0, 0, W + .2, D + .2)
    s.box(3.15, .0, .55, .9, .78, .55, "plank"); s.box(3.15, .78, .55, 1.0, .05, .65, "timber"); s.block(3.15, .55, 1.0, .65, h=.9)      # the dimmer bench
    with s.props():
        s.box(3.0, .83, .55, .2, .15, .14, "black"); s.box(3.0, .85, .625, .15, .1, .01, "white"); s.box(3.35, .83, .5, .2, .15, .14, "walnut"); s.box(3.35, .85, .575, .15, .1, .01, "white"); s.tube((2.86, .9, .75), (3.44, .9, .75), .045, seg=12, mat="copper"); s.beam((2.84, .99, .75), (3.46, .99, .75), .015, .015, "brass")
        for x in (2.84, 3.46): s.box(x, .83, .75, .03, .17, .12, "oak")
    oil(3.72, 1.7, .3, 22, .35); pole(3.72, .3, 2.1, .04); s.beam((3.72, 2.02, .3), (3.72, 2.02, .1), .04, .04, "timber")
    knife(-3.0, 1.02, .75); s.round(-3.0, .72, .14, 2); wire(s, (-3.0, 1.75, .7), (-2.2, 2.9, .5), .1)
    for x, z in ((-1.35, 4.1), (1.35, 4.1), (-1.2, 5.5), (1.35, 5.5)): s.box(x, .36, z, 1.9, .06, .32, "plank"); [s.box(x + k * .75, 0, z, .07, .36, .26, "timber") for k in (-1, 1)]; s.block(x, z, 1.9, .34, h=.45)
    rug(s, 0, 2.55, 3.8, 1.9, 0, "carpet")
    kids = [(-1.8, 4.1), (-1.0, 4.1), (1.0, 4.1), (1.85, 4.1), (-1.5, 5.5), (1.1, 5.5)]
    for i, (x, z) in enumerate(kids): s.person(f"kid{i}", x, z + .02, (x * .4, 0), pose="sit")
    s.person("bua-p", 2.0, 2.05, (3.1, 3.4), talk=(2.75, 3.2)); s.person("babu-p", 4.3, 2.3, (2.6, 3.2), talk=(3.4, 3.4)); s.person("pinky-p", 1.95, 3.05, (3.2, 2.6))
    s.spot("dimmer", (3.15, 1.5), (3.15, .98, .6)); s.spot("sw-puppets", (-3.0, 1.5), (-3.0, 1.35, .78)); s.spot("stage", (0, 3.2), (0, 1.9, .3)); s.spot("dolls", (-.9, 1.75), (-.7, 1.8, .3))

# ------------------------------------------------ 2. Chachi's bangles
with s.at(-12.6, 0, -11.2, 58):
    stall(4.0, 2.4, "print", "front-magenta", "bangles", power=230, bulbs=2, trim="stripe")
    for x in (-1.0, 1.0): s.picture("pic:bangles", x, .92, -1.0, 1.42, 1.38); s.box(x, .92, -1.05, 1.4, 1.36, .08, "timber")
    with s.props():
        for i in range(16):                               # bangles on the counter and on rods
            x = -1.7 + i * .225; m = ("red", "green", "yellow", "pink", "blue", "teal", "orange")[i % 7]
            for k in range(4): s.lathe(x, .885 + k * .016, 1.0 + .12 * math.sin(i * 2.1), [(.044, 0), (.05, .006), (.044, .012), (.038, .006), (.044, 0)], 12, m)
        for x in (-1.55, 1.55):
            s.tube((x - .3, 1.28, .82), (x + .3, 1.28, .82), .02, seg=7, mat="brass")
            for k in (-1, 1): s.tube((x + k * .3, .88, .82), (x + k * .3, 1.28, .82), .014, seg=6, mat="brass")
            for i in range(13): s.tube((x - .26 + i * .042, 1.262, .82), (x - .26 + i * .042 + .014, 1.262, .82), .062, seg=12, mat=("red", "green", "yellow", "pink", "blue")[i // 3 % 5], caps="")
    knife(2.5, 1.02, 1.2); s.round(2.5, 1.2, .14, 2); oil(-1.7, 1.86, 1.35, 22, .3)
    s.person("chachi", .1, .1, (.4, 3), talk=(.1, 2.35)); s.person("bua-b", -1.35, 2.35, (.2, 2.9)); s.person("babu-b", 1.65, 2.9, (0, 1.6)); s.person("pinky-b", -1.0, 3.3, (.2, 2.4))
    s.spot("sw-bangles", (2.5, 2.0), (2.5, 1.35, 1.24)); s.spot("rack", (1.1, 1.95), (1.0, 1.6, -.9))
    # the thin line round the back, on its poles, and the drums of new wire
    for x, z in ((-3.0, -1.0), (-1.2, -2.35), (2.4, -2.5)): pole(x, z, 3.3, .05); s.round(x, z, .1, 3)
    P = [(-3.0, 3.2, -1.0), (-1.2, 3.2, -2.35), (2.4, 3.2, -2.5), (2.5, 1.7, 1.1)]
    for a, b in zip(P, P[1:]): wire(s, a, b, .28, .006, mat="ironwork")
    s.box(3.55, 0, -1.1, .9, .66, .6, "plank"); s.box(3.55, .66, -1.1, 1.0, .05, .7, "timber"); s.block(3.55, -1.1, 1.0, .7, h=.8)
    with s.at(3.55, .71, -1.1):
        for i, m in enumerate(("copper", "silver", "ironwork")):
            with s.at(-.32 + i * .32, .16, 0, 0, 90): s.lathe(0, -.12, 0, [(.15, 0), (.15, .03), (.06, .035), (.06, .2), (.15, .205), (.15, .235), (0, .235)], 13, "timber"); s.lathe(0, -.08, 0, [(.115, 0), (.115, .16)], 13, m)
    s.spot("drums", (3.55, -.15), (3.55, .95, -1.1)); s.spot("thin-wire", (2.4, -1.55), (2.4, 2.6, -2.5))

# ------------------------------------------------ 3. the gate
GZ = 14.6
for k in (-1, 1):
    x = k * 3.1
    s.box(x, .5, GZ, 1.0, 4.9, 1.0, "qanat", skip="u", size=2.9); s.box(x, 0, GZ, 1.16, .5, 1.16, "timber"); s.box(x, 5.4, GZ, 1.2, .16, 1.2, "timber"); s.box(x, 2.6, GZ, 1.08, .14, 1.08, "timber"); s.block(x, GZ, 1.15, 1.15, h=6)
    s.lathe(x, 5.56, GZ, [(.46, 0), (.56, .22), (.5, .55), (.26, .86), (.07, 1.05), (.05, 1.3), (0, 1.5)], 16, "print")
    for z in (.51, -.51):
        for i in range(12): y = .55 + i * .42; [s.fx("glow", x + e * .47, y, GZ + z, size=.42, group="gate", hue=list(HUES[(i + (e > 0)) % 3]), seed=round(i * .11 % 1, 2)) for e in (-1, 1)]
    cloth(lambda u, v, k=k, x=x: (x - k * .55 - k * .95 * (1 - .6 * smoothstep(0, 1, 1 - abs(v - .38) / .62)) * u, 0.05 + 4.35 * v, GZ + .1 + .06 * math.sin(u * 22)), 14, 12, "print", loose=lambda u, v: .6 * u * math.sin(math.pi * v) ** .7)
s.box(0, 4.4, GZ, 5.4, .95, .5, "plank"); s.box(0, 5.35, GZ, 7.4, .16, .7, "timber"); s.box(0, 4.3, GZ, 5.3, .12, .6, "timber")
s.picture("pic:gate-top", 0, 5.5, GZ + .22, 5.6, 5.6 / 2.25); s.picture("pic:gate-top", 0, 5.5, GZ - .22, 5.6, 5.6 / 2.25, ry=180); s.box(0, 5.5, GZ, 5.0, .5, .3, "timber")
s.picture("cut:garland", -1.3, 3.3, GZ + .32, 2.6, 1.05); s.picture("cut:garland", 1.3, 3.3, GZ + .32, 2.6, 1.05); s.picture("cut:garland", -1.3, 3.3, GZ - .32, 2.6, 1.05); s.picture("cut:garland", 1.3, 3.3, GZ - .32, 2.6, 1.05)
for z in (.34, -.34):
    for i in range(18): a = i / 17; x = -2.75 + 5.5 * a; y = 5.62 + 2.42 * (1 - abs(a - .5) * 2); s.fx("glow", x, y, GZ + z, size=.46, group="gate", hue=list(HUES[i % 3]), seed=round(i * .07 % 1, 2))
    for i in range(15): s.fx("glow", -2.5 + i * .357, 4.42, GZ + z, size=.4, group="gate", hue=list(HUES[i % 3]), seed=round(i * .09 % 1, 2))
for x, z, p in ((-1.4, -1.1, 150), (1.4, -1.1, 150), (0, 1.3, 170), (-3.1, -1.4, 90), (3.1, -1.4, 90)): s.lamp(x, 3.9 if abs(x) < 3 else 2.6, GZ + z, BULB, p, .5, group="gate")
s.lamp(0, 6.6, GZ - 1.6, BULB, 160, .6, group="gate"); s.lamp(0, 6.6, GZ + 1.6, BULB, 120, .6, group="gate")
with s.at(-5.3, 0, GZ - 1.1, 180):                       # the gate's board
    s.box(0, .0, 0, 1.3, .8, .5, "plank"); s.box(0, .8, 0, 1.4, .05, .6, "timber"); s.block(0, 0, 1.4, .6, h=.9)
    with s.props():
        for i, m in enumerate(("red", "green", "blue")): s.lathe(-.38 + i * .38, .85, .05, [(.05, 0), (.05, .03), (.03, .04), (.045, .09), (.04, .14), (0, .165)], 9, m)
        s.beam((-.55, .87, .05), (.55, .87, .05), .015, .012, "copper")
    knife(-1.15, 1.02, .1); s.round(-1.15, .1, .14, 2); oil(1.0, 1.7, -.1, 24, .3); pole(1.0, -.1, 2.05, .045)
    s.spot("gate-board", (0, .95), (0, 1.0, .05)); s.spot("sw-gate", (-1.15, .95), (-1.15, 1.35, .13))
s.person("bua-g", 2.4, 11.6, (.6, 12.4), talk=(1.2, 11.3)); s.person("pinky-g", 1.7, 12.7, (1.2, 11.2), talk=(.6, 12.0)); s.person("babu-g", -.4, 12.9, (1.2, 11.8))
s.spot("arch", (0, 11.4), (0, 4.6, GZ)); s.spot("gate-lamps", (-2.9, 13.1), (-3.1, 1.9, GZ - .5))

# ------------------------------------------------ 4. the food lane
for i, (z, front, shelf, ar, roof) in enumerate(((5.9, "front-green", "shelf-chai", 1.92, "stripe"), (1.9, "front-orange", "shelf-chaat", 1.91, "tarp"), (-2.1, "front-purple", "shelf-lassi", 2.13, "print"))):
    with s.at(14.6, 0, z, -90):
        stall(3.3, 2.4, roof, front, "food", shelf=[(shelf, 1.32, ar)], power=170, trim="print" if roof == "stripe" else "stripe")
        s.person(("chaiwala", "chaatwala", "lassiwala")[i], 0, .0, (0, 3), talk=(0, 2.3))
        if i == 0:
            kettle(s, -.9, .88, .85, 1.5, "brass", 20); glasses(s, .1, .88, 1.0, 7); s.fx("steam", -.548, 1.142, .722, size=.3); s.spot("chai", (-.6, 1.95), (-.8, 1.1, .85))
            with s.props(): s.lathe(.95, .88, .75, [(.2, 0), (.24, .05), (.22, .05), (.18, .01), (0, .01)], 14, "brass"); [s.lathe(.85 + .1 * (k % 3), .9 + .02 * (k // 3), .7 + .09 * (k // 3), [(0, 0), (.05, .01), (.05, .025), (0, .03)], 8, "tan") for k in range(6)]
        if i == 1:
            with s.props():
                for k in range(3): s.lathe(-1.0 + k * .5, .88, .85, [(.1, 0), (.19, .07), (.2, .1), (.17, .08), (0, .06)], 13, "brass"); s.lathe(-1.0 + k * .5, .94, .85, [(.16, 0), (.1, .035), (0, .05)], 11, ("green", "orange", "tan")[k])
                for k in range(9): s.lathe(.62 + (k % 3) * .13, .88 + (k // 3) * .02, .7 + (k // 3) * .13, [(0, 0), (.05, .03), (.055, .06), (.03, .1), (0, .105)], 8, "tan")
        if i == 2:
            s.lathe(-.7, .88, .8, [(.12, 0), (.2, .1), (.21, .2), (.14, .32), (.17, .36), (.14, .36), (.12, .3), (0, .3)], 15, "copper"); s.box(.55, .88, .75, .34, .5, .3, "enamel"); s.box(.55, 1.38, .75, .3, .05, .26, "red"); s.lathe(.55, 1.43, .75, [(.09, 0), (.09, .2), (.1, .22), (0, .22)], 11, "silver"); s.spot("lassi", (.5, 1.95), (.55, 1.25, .75))
            with s.props(): [s.lathe(-.2 + k * .12, .88, 1.0, [(.035, 0), (.045, .13), (.038, .13), (.03, .02), (0, .02)], 9, "silver") for k in range(4)]
for x, z in ((10.2, 4.0), (10.0, -.2)):                  # standing tables of the lane
    s.lathe(x, 0, z, [(.25, 0), (.06, .05), (.05, 1.0), (.42, 1.02), (.42, 1.06), (0, 1.06)], 15, "plank"); s.round(x, z, .42, 1.1); glasses(s, x - .15, 1.06, z, 3)
with s.at(17.6, 0, 3.9, -90):                            # the junction behind the counters
    s.box(-.55, 0, 0, .09, 2.3, .09, "timber"); s.box(.55, 0, 0, .09, 2.3, .09, "timber"); s.box(0, .85, .05, 1.35, .95, .05, "plank"); s.block(0, 0, 1.4, .35, h=2)
    with s.props():
        for i in range(3): s.box(-.4 + i * .4, 1.45, .1, .16, .2, .07, "white"); s.lathe(-.4 + i * .4, 1.1, .1, [(.05, 0), (.05, .04), (.03, .05), (.042, .1), (0, .14)], 9, "glass"); s.beam((-.4 + i * .4, 1.24, .1), (-.4 + i * .4, 1.45, .1), .012, .012, "red")
    s.spot("junction", (0, .95), (0, 1.3, .08)); knife(1.15, 1.02, .1); s.round(1.15, .1, .14, 2); s.spot("sw-food", (1.15, .95), (1.15, 1.35, .13)); oil(-1.0, 1.75, .05, 26, .3); pole(-1.0, 0, 2.1, .045)
for z in (5.9, 1.9, -2.1): wire(s, (17.6, 1.7, 3.9 + (z - 1.9) * .1), (15.9, 2.3, z), .15)
s.person("halwai-f", 10.9, 2.2, (9.4, 1.6), talk=(9.4, 1.9)); s.person("bua-f", 9.6, 3.0, (10.4, 2.0)); s.person("babu-f", 11.0, .7, (9.6, 1.7)); s.person("pinky-f", 8.9, .9, (10.3, 1.9))
s.person("bua-j", 16.5, 5.6, (17.0, 4.2), talk=(16.5, 4.3))

# ------------------------------------------------ 5. Halwai's jalebis
with s.at(12.4, 0, -10.4, -52):
    stall(3.9, 2.6, "stripe", "front-orange", "jalebi", power=210, bulbs=2); gas(3.75, .3); gas(3.9, .72)
    s.picture("pic:jalebi", -1.05, .87, 1.0, 1.25, 1.25 / 2.31); s.picture("pic:jalebi", -1.05, .87, .94, 1.25, 1.25 / 2.31, ry=180)
    s.box(2.75, 0, .95, 1.15, .6, 1.0, "brick"); s.box(2.75, .6, .95, 1.2, .05, 1.05, "slab"); s.block(2.75, .95, 1.2, 1.1, h=.9)          # the stove
    s.lathe(2.75, .72, .95, [(.12, 0), (.36, .08), (.46, .2), (.48, .22), (.44, .21), (.34, .1), (0, .06)], 20, "iron"); s.lathe(2.75, .855, .95, [(.4, 0), (0, .001)], 20, "amber")
    with s.props():
        for k in (-1, 1): s.lathe(2.75 + k * .5, .92, .95, [(.05, 0), (.06, .015), (.05, .03), (.03, .015), (.05, 0)], 8, "iron")
        for i in range(3): s.lathe(2.75, .665, .95, [(.14 + i * .1, 0), (.155 + i * .1, .018), (.14 + i * .1, .036), (.125 + i * .1, .018), (.14 + i * .1, 0)], 18, G("jalebi").replace("glow", "coal"))
        for k in range(4): a = k * math.pi / 2 + .7; s.box(2.75 + math.cos(a) * .4, .65, .95 + math.sin(a) * .4, .06, .09, .06, "iron")
    s.lamp(2.75, .85, 1.62, (1, .3, .1), 40, .15, group="jalebi", glow=0); s.fx("glow", 2.75, .72, 1.25, size=1.5, group="jalebi"); s.fx("steam", 2.75, .95, .95, size=.3)
    knife(-2.45, 1.02, 1.25); s.round(-2.45, 1.25, .14, 2); oil(1.7, 1.86, 1.5, 24, .3)
    s.person("halwai", 1.0, .1, (.8, 3), talk=(.9, 2.45)); s.person("bua-h", -.7, 2.5, (.6, 3.0)); s.person("pinky-h", 2.1, 3.0, (.8, 2.4))
    s.spot("stove", (2.75, 2.0), (2.75, .85, .95)); s.spot("sw-jalebi", (-2.45, 2.05), (-2.45, 1.35, 1.28)); s.spot("sweets", (-1.05, 1.95), (-1.05, 1.15, 1.0))

# ------------------------------------------------ 6. behind the tents: the main box
with s.at(15.2, 0, -17.4, -28):
    s.box(0, 0, -.05, 1.9, 2.5, .16, "brick"); s.box(0, 2.5, -.05, 2.2, .08, .7, "tin"); s.block(0, -.05, 2.0, .5, h=2.6)
    s.picture("pic:fuse-box", -.38, 1.0, .19, .95, .95 / 1.141); s.box(-.38, 1.0, .1, .93, .82, .17, "ironwork", skip="f"); knife(.58, 1.02, .08, .72, post=False)
    pipe(s, [(-.38, 1.0, .12), (-.38, .1, .12), (-1.4, .1, .12)], .03, "iron"); hung(0, 2.2, .55, "mainbox", 200, 1.9, .25); s.beam((0, 2.48, .0), (0, 2.46, .56), .03, .03, "iron")
    s.lathe(1.55, 0, .5, [(.3, 0), (.32, .05), (.05, .06), (.03, .55), (0, .56)], 12, "ironwork"); wire(s, (1.55, .5, .5), (.75, 1.1, .1), .1, .008, mat="green"); s.round(1.55, .5, .2, .6)                    # the earth rod
    s.crate(-1.9, .5, .7, .45, .5, 0, -14); s.spot("fuse", (-.38, 1.05), (-.38, 1.45, .2)); s.spot("sw-mainbox", (.62, 1.05), (.58, 1.4, .15)); s.spot("earth", (1.5, 1.35), (1.55, .45, .5))
    s.person("babu-m", .35, 1.2, (-.4, .2), talk=(-.6, 2.3)); s.person("bua-m", -1.75, 1.75, (0, 1.4)); s.person("pinky-m", 1.5, 2.5, (-.2, 1.6))
    pole(-2.6, -.6, 6.4, .11, mat="timber"); s.round(-2.6, -.6, .16, 6); s.beam((-3.2, 6.0, -.6), (-2.0, 6.0, -.6), .1, .1, "timber")
    with s.props(): [s.lathe(-3.1 + i * .5, 6.05, -.6, [(.03, 0), (.05, .05), (.035, .1), (.05, .15), (0, .17)], 8, "white") for i in range(3)]
    wire(s, (-2.6, 6.15, -.6), (-.38, 1.85, .1), .3, .012); s.spot("pole", (-2.3, .5), (-2.6, 2.4, -.6))
    A = [s.xz(-3.1 + i * .5, -.6) for i in range(3)]
for i, (ax, az) in enumerate(A): wire(s, (ax, 6.2, az), (30 + i * .5, 8, -30 + i), .9, .012); wire(s, (ax, 6.2, az), (3.2, 5.3, -15 - i * .15), .8, .01)
with s.at(6.9, 0, 11.4, -148):                            # Babu's van and his generator
    L, H, Wd = 3.9, 3.9 / 1.825, 1.55
    s.face([(-L / 2, 0, Wd / 2), (L / 2, 0, Wd / 2), (L / 2, H, Wd / 2), (-L / 2, H, Wd / 2)], "pic:van-side", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)]); s.face([(L / 2, 0, -Wd / 2), (-L / 2, 0, -Wd / 2), (-L / 2, H, -Wd / 2), (L / 2, H, -Wd / 2)], "pic:van-side", uvs=[(1, 0), (0, 0), (0, 1), (1, 1)])
    prof = [(-.485, .19), (-.485, .46), (-.42, .56), (-.33, .94), (-.26, .985), (.42, .985), (.475, .93), (.485, .5), (.485, .2)]; P = [(a * L, b * H) for a, b in prof]
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        glassy = .5 * H < (y0 + y1) / 2 < .8 * H and x0 < 0; m = "cream" if (y0 + y1) / 2 > .5 * H else "blue"; s.face([(x0, y0, -Wd / 2 + .02), (x0, y0, Wd / 2 - .02), (x1, y1, Wd / 2 - .02), (x1, y1, -Wd / 2 + .02)], "black" if glassy else m)
    s.box(0, .16 * H, 0, L * .94, .04, Wd - .1, "black")
    for k in (-1, 1): s.lathe(-.492 * L, .32 * H, k * .5, [(0, 0), (.1, .02), (.1, .05), (0, .06)], 12, "cream")
    s.block(0, 0, L, Wd + .1); gx = 3.4
    s.picture("pic:generator", gx, 0, .42, 1.55, 1.55 / 1.104); s.picture("pic:generator", gx, 0, -.42, 1.55, 1.55 / 1.104, ry=180, flip=True); s.box(gx, .12, 0, 1.3, .82, .7, "green"); s.box(gx, 0, 0, 1.5, .12, .82, "iron"); s.block(gx, 0, 1.6, .95, h=1.4)
    s.spot("generator", (gx, 1.35), (gx, .95, .4)); s.spot("van", (-.4, 1.75), (-.6, 1.4, .7)); oil(gx + .95, 1.35, .1, 18, 0); pole(gx + .95, .1, 1.3, .035)

# ------------------------------------------------ 7. the giant wheel
WX, WZ, HUB, R, GAP = -1.0, -25.6, 9.2, 7.0, .95; N = 10
with s.at(WX, 0, WZ):
    for k in (-1, 1):
        z = k * (GAP + .55)
        for e in (-1, 1): s.beam((e * 4.4, 0, z + k * .7), (0, HUB, z), .24, .24, "teal"); s.beam((e * 2.55, HUB * .42, z + k * .4), (0, HUB, z), .1, .1, "teal"); s.box(e * 4.4, 0, z + k * .7, .8, .3, .8, "concrete"); s.block(e * 4.3, z + k * .7, .9, .9)
        s.beam((-2.75, HUB * .38, z + k * .44), (2.75, HUB * .38, z + k * .44), .14, .14, "teal"); s.beam((-1.35, HUB * .7, z + k * .2), (1.35, HUB * .7, z + k * .2), .12, .12, "teal")
    s.tube((0, HUB, -GAP - .8), (0, HUB, GAP + .8), .17, seg=12, mat="iron")
    with s.mover("wheel", 0, HUB, 0, 0, ghost=True):
        for k in (-1, 1):
            z = k * GAP
            for r, t in ((R, .1), (R * .66, .07), (R * .33, .06)):
                m = 40 if r == R else 30 if r > 3 else 20
                for i in range(m): a, b = i / m * math.tau, (i + 1) / m * math.tau; s.beam((math.sin(a) * r, math.cos(a) * r, z), (math.sin(b) * r, math.cos(b) * r, z), t, t, "maroon" if r == R else "yellow", ends=False)
            for i in range(N): a = i / N * math.tau; s.beam((0, 0, z), (math.sin(a) * R, math.cos(a) * R, z), .08, .08, "yellow"); b = (i + .5) / N * math.tau; s.beam((0, 0, z), (math.sin(b) * R, math.cos(b) * R, z), .035, .035, "silver")
            for r, m, hue in ((R, 60, None), (R * .66, 40, (1, .3, .5)), (R * .33, 20, (.3, .8, 1))):
                for i in range(m): a = i / m * math.tau; s.fx("glow", math.sin(a) * r, math.cos(a) * r, z + k * .1, size=.62 if r == R else .5, group="wheel", hue=list(hue or HUES[i % 5]), seed=round(i / m * 3 % 1, 3), on="wheel")
        for i in range(N): a = i / N * math.tau; s.beam((math.sin(a) * R, math.cos(a) * R, -GAP), (math.sin(a) * R, math.cos(a) * R, GAP), .07, .07, "iron", ends=False)
        for k in (-1, 1): s.tube((0, 0, k * GAP - k * .08), (0, 0, k * GAP + k * .12), .55, .5, 16, "maroon")
    for i in range(N):
        a = i / N * math.tau
        with s.mover(f"car{i}", math.sin(a) * R, HUB + math.cos(a) * R, 0, 0, ghost=True):
            w, h, d = 1.42, 1.42 / .737, 1.2
            for z, f in ((d / 2, 0), (-d / 2, 180)):
                with s.at(0, -h - .02, z, f): s.face([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, h, 0), (-w / 2, h, 0)], "cut:gondola", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
            for k in (-1, 1):
                with s.at(k * w * .43, -h - .02, 0, 90): s.face([(-d / 2, .1, 0), (d / 2, .1, 0), (d / 2, h * .42, 0), (-d / 2, h * .42, 0)], "teal"); s.face([(d / 2, .1, 0), (-d / 2, .1, 0), (-d / 2, h * .42, 0), (d / 2, h * .42, 0)], "teal")
            s.box(0, -h + .1, 0, w * .8, .05, d - .05, "timber"); s.box(0, -h + .5, -.3, w * .74, .05, .35, "plank"); s.box(0, -h + .5, .3, w * .74, .05, .35, "plank"); s.grid(lambda u, v: ((u - .5) * w * .92, -.28 + .2 * math.sin(math.pi * u), (.5 - v) * d), 6, 2, "teal"); s.beam((0, -.12, 0), (0, .02, 0), .05, .05, "iron")
    [s.lamp(math.sin(a) * 4.9, HUB + math.cos(a) * 4.9, GAP + 1.9, BULB, 260, .5, group="wheel") for a in (.5, 1.55, 2.6, 3.65, 4.7, 5.75)]; s.lamp(-4.5, 5.0, GAP + 3.2, BULB, 500, .6, group="wheel"); s.lamp(4.5, 5.0, GAP + 3.2, BULB, 500, .6, group="wheel"); s.lamp(0, 2.2, GAP + 2.6, BULB, 200, .4, group="wheel")
    s.box(0, 0, 2.75, 4.2, .26, 1.6, "plank", skip="u"); s.box(0, 0, 3.75, 2.6, .13, .45, "timber", skip="u"); s.data.setdefault("levels", []).append([WX - 2.1, WZ + 1.95, WX + 2.1, WZ + 3.55, .26, .26, "z"]); s.data["levels"].append([WX - 1.3, WZ + 3.5, WX + 1.3, WZ + 3.98, .13, .13, "z"])
    tube_rail(s, (-6.6, 3.9), (-2.2, 3.9), 1.0, mat="yellow"); tube_rail(s, (2.2, 3.9), (3.4, 3.9), 1.0, mat="yellow"); tube_rail(s, (5.6, 3.9), (7.2, 3.9), 1.0, mat="yellow"); s.block(-4.4, 3.9, 4.4, .2, h=1.1); s.block(2.8, 3.9, 1.2, .2, h=1.1); s.block(6.4, 3.9, 1.6, .2, h=1.1); s.block(0, 1.75, 14, .3, h=1.1)
    with s.at(4.5, 0, 3.75):                             # the safety panel
        s.box(0, 0, -.05, 1.5, 2.1, .3, "ironwork"); s.box(0, 2.1, -.05, 1.7, .08, .55, "tin"); s.picture("pic:switchboard", -.18, .78, .115, 1.02, 1.02 / .907); knife(.55, .95, .12, .72, post=False); s.block(0, -.05, 1.6, .5)
        s.spot("panel", (-.18, 1.15), (-.18, 1.35, .15)); s.spot("sw-wheel", (.6, 1.15), (.55, 1.35, .16)); oil(-1.0, 1.65, .1, 26, .3); pole(-1.0, .05, 2.0, .045)
    s.box(3.0, 0, .9, 1.1, .7, .8, "ironwork"); s.lathe(3.0, .7, .9, [(.3, 0), (.34, .3), (.2, .5), (0, .52)], 14, "iron")       # the motor
    s.person("wheelman", 1.3, 4.7, (.6, 7.4), talk=(1.2, 6.2)); s.person("bua-w", 3.1, 5.5, (1.4, 6.6), talk=(2.6, 6.7)); s.person("babu-w", -.9, 6.0, (1.6, 6.4), talk=(.2, 6.8)); s.person("pinky-w", 2.4, 7.5, (.8, 6.2)); s.person("chachi-w", -2.7, 6.3, (1.0, 6.4)); s.person("halwai-w", -2.1, 7.6, (1.0, 6.4)); s.spot("wheel", (0, 7.4), (0, HUB, 0)); s.spot("motor", (2.8, 4.75), (3.0, 1.0, .9)); s.start("ride", 0, 5.2, (0, 0)); s.spot("car", (0, 5.0), (0, 1.35, .7))
s.data["wheel"] = {"x": WX, "z": WZ, "hub": HUB, "r": R, "n": N}

# ------------------------------------------------ the middle of the fair: a mast, a ring to sit on, strings of lamps to every corner
CX, CZ = -.6, 1.2
s.lathe(CX, 0, CZ, [(1.25, .0), (1.25, .41)], 24, "print", uvk=1.1); s.lathe(CX, 0, CZ, [(1.25, .40), (1.32, .42), (1.32, .48), (.75, .48), (.75, .62), (.6, .66), (0, .66)], 24, "plank"); s.round(CX, CZ, 1.35, .5); s.round(CX, CZ, .7, 1.2)
pole(CX, CZ, 8.2, .1, tie=(1.0, 3.9, 6.35, 7.55))
with s.props():
    for i in range(26): a = i / 26 * math.tau; s.lathe(CX + math.cos(a) * .62, .62, CZ + math.sin(a) * .62, [(0, 0), (.07, .03), (.08, .07), (.04, .1), (0, .1)], 7, ("orange", "yellow")[i % 2])
with s.at(CX, 7.0, CZ, 20): s.picture("cut:pennant", .3, 0, 0, .95, 2.37)
RING = [(-11.7, 5.3), (-10.4, -5.4), (-6.2, -13.6), (6.4, -13.4), (9.0, -5.4), (9.2, 8.6), (3.4, 12.0), (-5.6, 11.0)]
for i, (x, z) in enumerate(RING):
    pole(x, z, 4.4, .065, tie=(1.3, 3.72, 4.16)); s.round(x, z, .12, 4); fairy((CX, 7.6, CZ), (x, 4.2, z), .9, "strings", 17, 62, .4, lit=2); n = RING[(i + 1) % len(RING)]; d = math.hypot(n[0] - x, n[1] - z)
    if i != 5: fairy((x, 4.2, z), (n[0], 4.2, n[1]), .55, "strings", int(d / .62), 60, .38, lit=max(1, int(d / 6)))
s.spot("strings", (1.6, 2.4), (CX, 4.6, CZ))
with s.at(3.9, 0, 5.4):                                   # the balloon seller
    s.tube((.36, 0, 0), (.36, 1.2, 0), .02, seg=6, mat="culm")
    for a in (0, 90):
        with s.at(.36, .95, 0, a + 15): s.face([(-.62, 0, 0), (.62, 0, 0), (.62, 1.88, 0), (-.62, 1.88, 0)], "cut:balloons", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
    s.person("balloons", 0, 0, (-1, 3), talk=(-.35, 1.5)); s.spot("balloons", (-.35, 1.5), (.3, 2.0, 0))
CROWD = [(-3.6, 5.2, -2.0, 4.2), (-2.6, 3.9, -3.5, 5.0), (2.2, -4.4, 3.4, -5.2), (3.4, -5.4, 2.2, -4.4), (-7.2, -7.4, -10, -9.6), (-6.4, -8.6, -10, -9.8), (8.0, 5.9, 12, 5.9), (8.4, -2.6, 12, -2.2), (6.6, -8.2, 10, -9.4), (-5.4, -14.8, -1, -24), (-6.6, -15.6, -1, -24), (4.6, -15.4, 0, -24), (-3.9, 9.6, 0, 14), (4.5, 9.3, 1, 12), (-9.4, 3.4, -13, 0), (1.2, -9.4, -1, -24)]
for i, (x, z, fx_, fz) in enumerate(CROWD): s.person(f"crowd{i}", x, z, (fx_, fz))

# ------------------------------------------------ round the edge: painted cloth, trees, more tents, the dark fields
F = [(-3.7, GZ), (-17.9, GZ), (-18.6, 4.4), (-18.6, -14.6), (-12.5, -19.6), (-8.8, -21.6)]
for a, b in zip(F, F[1:]): kanaat(a, b)
for a, b in (((8.4, -21.6), (18.4, -20.6)), ((19.6, -20), (19.6, 14.6)), ((19.6, GZ), (3.7, GZ))): kanaat(a, b)
for x, z, h in ((-7.5, 34, 11), (9, 36, 12), (1.5, 42, 12)): tree(s, "tree-banyan", x, z, h, block=False)
kanaat((-8.8, -21.6), (-8.6, -30), block=False); kanaat((8.6, -30), (8.4, -21.6), block=False)
tree(s, "tree-banyan", 23.6, -23.5, 13, block=False); tree(s, "tree-banyan", -25, -21, 13.5, block=False); tree(s, "tree-banyan", 27, 10, 12, block=False); tree(s, "tree-banyan", -27, 14, 12, block=False)
for x, z, h in ((-22, -6, 9), (23.5, -6, 9.5), (-13, -30, 9), (14, -31, 9.5), (24, 22, 9), (-20, 24, 8.5)): tree(s, "tree-palm", x, z, h, block=False)
for x, z, r, h, m in ((-24, 3, 3.4, 5.2, "print"), (25, 2, 3.6, 5.4, "stripe"), (-17, -26, 3.2, 5.0, "stripe"), (17.5, -26.5, 3.4, 5.2, "print"), (12, 24, 3.4, 5.2, "stripe"), (-12, 23, 3.5, 5.2, "tarp")):
    s.lathe(x, 0, z, [(r, 0), (r, 2.1), (r * 1.08, 2.1), (r * .5, 3.5), (.1, h), (0, h + .02)], 18, m, uvk=2.2); s.tube((x, h - .1, z), (x, h + 1.1, z), .04, seg=6, mat="culm")
for x, z in ((-7.9, 13.3), (8.2, 13.6)): s.crate(x, z, .7, .5, .6, 0, 20); s.crate(x + .7, z + .1, .6, .45, .5, 0, -8)
for x, z in ((17.8, 9.4), (17.9, -5.2), (-17.6, 5.4)): s.barrel(x, z)
for i in range(3):
    with s.at(-17.3 + .0 * i, 0, -5.4 - i * .75, 90): soft(s, 0, 0, 0, .8, .45, .5, "canvas", 3); s.block(0, 0, .8, .5, h=.6)
# paper flags from the mast to every corner and all round
for i, (x, z) in enumerate(RING):
    n = RING[(i + 1) % len(RING)]; flags((CX, 6.35, CZ), (x, 3.72, z), .55)
    if i != 5: flags((x, 3.7, z), (n[0], 3.7, n[1]), .5)
for a, b in (((-3.1, 4.9, GZ - .6), RING[7]), ((3.1, 4.9, GZ - .6), RING[6])): flags(a, (b[0], 3.7, b[1]), .3)
# what fills a fair: between the lanes and along the cloth, never in anybody's way
thela(-7.2, -3.4, 82); shoot(4.4, -12.7, -8); charpai(-9.3, 13.3, 4); pump(-15.9, 4.3, 65); pinwheels(4.75, 4.75)
rangoli(0, 12.2, 1.15); rangoli(CX, CZ + 4.6, .95, 20)
with s.props(): matka(-11.0, 0, 13.55, 1.05, lid=True); matka(-11.45, 0, 13.4, .85); matka(-11.2, 0, 13.05, .7)
matka(-16.9, 0, 5.3, 1.1); matka(-17.25, 0, 4.95, .9); s.round(-17.0, 5.1, .35, .5)
with s.at(4.75, 0, 13.45, 180):                          # the flower seller's mat by the gate
    s.quad((-.95, .012, .5), (.95, .012, .5), (.95, .012, -.5), (-.95, .012, -.5), "quilt"); basket(-.55, .02, .1, .30); basket(.12, .02, .16, .27, ("yellow", "yellow", "white")); basket(.68, .02, .05, .25, ("maroon", "red", "pink")); s.block(0, 0, 1.9, .9, h=.5)
    for k in (-1, 1): pole(k * .95, -.55, 1.75, .028, tie=(1.62,))
    s.tube((-1.05, 1.66, -.55), (1.05, 1.66, -.55), .02, seg=7, mat="culm"); [s.picture("cut:garland", k * .5, 1.24, -.5, 1.0, .405) for k in (-1, 1)]; oil(.72, .02, .38, 12, 0)
for x, z, ry, m in ((-13.2, 14.05, 86, "black"), (-15.0, 13.95, 94, "green"), (18.75, 11.6, 4, "maroon")):
    with s.at(x, 0, z, ry): 
        with s.at(0, 0, 0, 0, 0, -9 if ry > 40 else 9): cycle(s, m)
        s.block(0, 0, .5, 1.8, h=1.1)
gas(17.0, .95); gas(17.35, .6); gas(16.95, .45)
bench(8.9, -3.7, 1.7, 12); bench(12.4, 8.7, 1.7, 84); bench(9.6, 7.6, 1.6, -28)
for x, z, ry in ((-9.0, -4.6, 24), (-6.9, -17.3, -12), (-5.8, -17.6, 8), (6.2, -17.0, 20), (7.3, 7.0, 40)): bale(x, z, ry)
bale(-6.35, -17.45, 4, .4, block=False)
with s.props():                                           # two drums rest on the round stage, with lamps for the evening prayer
    for x, z, ry in ((CX - .92, CZ + .42, 25), (CX + .98, CZ + .22, 100)):
        with s.at(x, .48, z, ry): 
            with s.at(-.27, .19, 0, 0, 0, -90): s.lathe(0, 0, 0, [(0, 0), (.15, 0), (.155, .02), (.19, .2), (.19, .34), (.155, .52), (.15, .54), (0, .54)], 16, "maroon"); [s.lathe(0, h, 0, [(.157, 0), (.165, .015), (.157, .03)], 16, "rope") for h in (.0, .51)]; s.lathe(0, -.002, 0, [(.147, 0), (0, -.001)], 16, "cream"); s.lathe(0, .542, 0, [(.147, 0), (0, .001)], 16, "cream")
for i in range(6): a = i / 6 * math.tau + .5; diya(CX + math.cos(a) * 1.18, .48, CZ + math.sin(a) * 1.18)
for x, z, k in ((16.6, -.35, 1), (17.1, -.75, .9), (16.7, -1.0, .8), (-10.7, -14.6, 1), (-10.2, -14.9, .9)): soft(s, x, 0, z, .55 * k, .62 * k, .5 * k, "canvas", 2.6, ry=x * 40); s.round(x, z, .28, .6)
s.crate(17.9, 7.4, .7, .5, .6, 0, 12); s.crate(17.95, 7.45, .55, .4, .5, .5, -10); s.crate(18.0, 6.6, .6, .45, .5, 0, -6)
# grass is left where few feet go: along the cloth walls and behind the stalls
tuft = lambda x, z: 1 - smoothstep(.06, .42, worn(x, z)) if .5 + .5 * math.sin(x * 1.9 + math.sin(z * 1.3) * 2) * math.sin(z * 1.7 + x * .6) > .28 else .12 * (1 - smoothstep(.06, .3, worn(x, z)))
s.sow("grass", 4200, -18.4, -21.4, 19.4, 17.4, tuft, (.20, .55), y=.12); s.sow("dry", 700, -18.4, -21.4, 19.4, 17.4, tuft, (.25, .6), y=.12); s.sow("weed", 220, -18.4, -21.4, 19.4, 17.4, lambda x, z: .8 * tuft(x, z), (.4, .9), y=.12); s.sow("grass", 1100, -30, -34, 30, 30, lambda x, z: 1 if abs(x) > 19.8 or z < -22.5 or z > 18 else 0, (.5, 1.2), y=.12)
s.data["bounds"] = [(-3.6, 17.6), (3.6, 17.6), (3.6, 14.3), (19.3, 14.3), (19.3, -19.8), (8.2, -21.2), (8.2, WZ + 2.0), (-8.4, WZ + 2.0), (-8.4, -21.2), (-12.3, -19.2), (-18.3, -14.4), (-18.3, 4.4), (-17.6, 14.3), (-3.6, 14.3)]
s.start("gate", 0, 12.6, (0, 0)); s.start("wheel", 2.0, -17.4, (-1, -25))
s.data["sky"] = {"pic": "sky-mela", "fog": [.052, .058, .088], "near": 20, "far": 85, "top": [.02, .03, .06]}
s.data["camera"] = {"dist": 3.4, "fov": 52, "pitch": .12}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    def weight(c, m):
        far = max(abs(c.x) - 19, -22 - c.z if c.y > -1 and abs(c.x) > 9 else 0, c.z - 17, 0)
        return .12 if far > 6 else .3 if far > .5 else .55 if c.y > 3.2 else .9 if m.startswith("mix:") else 1
    build(s, 1024 if fast else 2048, 20 if fast else 150, sky=(.23, .32, .54), sky_power=.85, moon=dict(color=(.55, .69, 1), power=1.1, aim=(.45, -1, -.35), soft=8), weights=weight)
