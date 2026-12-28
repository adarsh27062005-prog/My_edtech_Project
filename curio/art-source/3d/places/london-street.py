"""A street in London, wet and foggy: the house with the muddy steps in the middle, Drury Lane off to the left, the alley to the burnt house, the big store on the right."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from city import *
TILE.update(stock=1.12, brick=1.12)      # smaller bricks make taller houses

s = Set("london-street", 21)
F, AREA, KERB, FAR, SOUTH, P = -4.6, -3.2, -.4, 5.6, 7.8, .13     # house fronts, railings, kerb, far kerb, garden railings, height of the pavement
FOG = [.30, .275, .27]; GAS = (1, .66, .32)


def row_of_windows(xs, y, h, lit=(), dark="sash-dark", power=16):
    for i, x in enumerate(xs): sash(s, x, y, h, i in lit, power=power, dark=dark)


def basement(x0, x1, windows, lit=()):
    """The sunken area behind the railings: floor, walls, kitchen windows."""
    s.quad((x0, -1.35, AREA + .05), (x1, -1.35, AREA + .05), (x1, -1.35, F), (x0, -1.35, F), "flag"); s.quad((x1, -1.35, AREA + .06), (x0, -1.35, AREA + .06), (x0, P, AREA + .06), (x1, P, AREA + .06), "stock")
    for x, k in ((x0, 1), (x1, -1)):
        q = [(x, -1.35, AREA + .06), (x, -1.35, F), (x, P, F), (x, P, AREA + .06)]; s.face(q if k > 0 else q[::-1], "stock")
    with s.at(0, 0, F):
        for i, x in enumerate(windows): sash(s, x, -1.0, 1.15, i in lit, power=22, sill=False, keystone=False)
    s.box((x0 + x1) / 2, P - .02, AREA, x1 - x0, .1, .26, "ashlar", skip="u")


# ------------------------------------------------ the row with the muddy steps
H = 9.7; R0, R1 = -7.0, 7.0
s.quad((R0, -1.35, F), (R1, -1.35, F), (R1, H, F), (R0, H, F), "stock")
top = terrace(s, R0, R1, F, 9, H, chimneys=(-6.2, -1.9, 1.9, 6.2), party=(-1.9, 1.9), smoke=(-1.9, 6.2), block=False, back="stock")
with s.at(0, 0, F):
    bays = (-5.6, -3.2, 3.2, 5.6)
    row_of_windows(bays, 1.5, 2.05, lit=(3,)); row_of_windows((-5.6, -3.2, 0, 3.2, 5.6), 4.55, 2.0, lit=(1,)); row_of_windows((-5.6, -3.2, 0, 3.2, 5.6), 7.35, 1.55, lit=(4,))
    band(s, R0, R1, 4.05, .24, .12); band(s, R0, R1, .98, .18, .1); quoins(s, R0, P, H - .4, -1); quoins(s, R1, P, H - .4, 1)
    door_case(s, 0, .96, 1.2)
    for k in (-1, 1): bracket_lantern(s, k * 1.42, 2.55, .42, power=95, color=GAS, glow=2.6, r=.15)
    drainpipe(s, -1.9, .3, H - .4); drainpipe(s, 4.4, .3, H - .4)
steps(s, 0, F, 2.3, n=6, rise=.16, run=.3, landing=.95, wet="~wet")
s.box(0, -1.35, F + 1.1, 2.3, 1.36, 2.1, "stock", skip="ut")
for x0, x1, ws, lit in ((R0, -1.44, (-5.6, -3.2), (1,)), (1.44, R1, (3.2, 5.6), ())):
    basement(x0, x1, ws, lit); railings(s, (x0 + .05, AREA), (x1 + (.0 if x1 < 0 else 0), AREA), y=P + .06, plinth=0, block=False); s.block((x0 + x1) / 2, (F + AREA) / 2, x1 - x0, AREA - F + .12, h=1.2)
s.block(-4.2, F - 4.5, 5.6, 9, h=9); s.block(4.2, F - 4.5, 5.6, 9, h=9); s.block(0, F - 4.55, 2.9, 9, h=9)

# ------------------------------------------------ left of the alley
L0, L1 = -16.2, -9.5
s.quad((L0, -1.35, F), (L1, -1.35, F), (L1, 8.9, F), (L0, 8.9, F), "brick"); terrace(s, L0, L1, F, 9, 8.9, "brick", chimneys=(-15.3, -10.5), smoke=(-10.5,), block=False, back="brick")
with s.at(0, 0, F):
    row_of_windows((-15.0, -12.85, -10.7), 4.25, 1.95, lit=(0, 2)); row_of_windows((-15.0, -12.85, -10.7), 6.85, 1.5); row_of_windows((-12.85, -10.7), 1.35, 1.95, lit=(0,))
    band(s, L0, L1, 3.8, .22, .1); quoins(s, L1, P, 8.5, 1); quoins(s, L0, P, 8.5, -1); door_case(s, -15.0, .32, 1.15, pediment=False); drainpipe(s, -13.95, .2, 8.5)
    s.box(-15.0, 0, .9, 1.7, .16, 1.9, "ashlar~wet", skip="u"); s.box(-15.0, .16, .55, 1.7, .16, 1.1, "ashlar~wet", skip="u"); s.box(-15.0, -1.35, .7, 1.7, 1.36, 1.4, "brick", skip="ut")
for x0, x1, ws, lit in ((-14.1, L1, (-12.85, -10.7), (1,)), (L0, -15.88, (), ())): basement(x0, x1, ws, lit)
railings(s, (-14.1, AREA), (L1 - .05, AREA), y=P + .06, plinth=0, block=False); railings(s, (-14.1, F + .1), (-14.1, AREA), y=P + .2, plinth=0, block=False)
s.block((L0 + L1) / 2, F - 4.5, L1 - L0, 9, h=9); s.block(-11.8, (F + AREA) / 2, 4.6, 1.5, h=1.2); s.block(-15.6, (F + AREA) / 2, 1.9, 1.5, h=1.2)

# ------------------------------------------------ the alley, and what is left of the burnt house at its end
for x, k in ((L1, 1), (R0, -1)):
    with s.at(x, 0, F - 4.5, 90 * k):
        for px, y in ((-2.2, 4.4), (1.6, 6.9)): sash(s, px, y, 1.5, k > 0 and y < 5, power=14)
with s.at(L1, 0, F - 2.6, 90): bracket_lantern(s, 0, 2.75, .45, power=70, color=GAS, glow=2.2, r=.14)
with s.at(-8.3, 0, -16.2):
    s.wall((-4.6, 0), (4.6, 0), 0, 6.4, "charred", .4, holes=[(1.2, 1.0, 2.35, 3.2), (4.0, .05, 5.2, 2.5), (6.9, 1.0, 8.05, 3.2), (1.2, 4.0, 2.35, 5.9), (4.05, 4.0, 5.15, 5.9), (6.9, 4.0, 8.05, 5.9)], reveal="charred")
    s.quad((-4.6, 0, -3), (4.6, 0, -3), (4.6, 6, -3), (-4.6, 6, -3), "soot")
    for x in (-2.82, 2.88): s.picture("pic:win-burnt", x, .95, .04, 1.35, 2.5)
    with s.props():
        for a, b in (((-4, 6.2), (-2.2, 9)), ((-2.9, 6.3), (-1.2, 8.7)), ((-.6, 6.1), (-1.6, 8.4)), ((1.2, 6.2), (2.5, 8.9)), ((2.4, 6.2), (3.4, 8.3)), ((4.2, 6.3), (3.0, 8.9)), ((-3.6, 7.2), (-.9, 7.5)), ((1.4, 7.6), (3.9, 7.1))): s.beam((*a, -.3), (*b, -1.6), .16, .2, "soot")
    s.block(0, -.3, 9.2, .8, h=6)
s.quad((L1, -.02, -13.6), (L1, -.02, -16.3), (L1, 4, -16.3), (L1, 4, -13.6), "brick"); s.quad((R0, -.02, -16.3), (R0, -.02, -13.6), (R0, 4, -13.6), (R0, 4, -16.3), "stock"); s.box(-9.7, 4, -14.9, .4, .12, 2.7, "ashlar"); s.box(-6.8, 4, -14.9, .4, .12, 2.7, "ashlar")
with s.at(R0, 0, -12.4, -90): bracket_lantern(s, 0, 2.6, .45, power=110, color=GAS, glow=2.4, r=.14)
s.fx("smoke", -9.6, 6.6, -17.2, rate=1); s.fx("smoke", -6.9, 6.8, -17.4, rate=1)
s.block(-10.2, -14.9, 1.4, 2.7, h=6); s.block(-6.3, -14.9, 1.4, 2.7, h=6)
s.crate(-7.45, -6.4, .6, .5, .6, ry=8, snow=False); s.crate(-7.42, -6.45, .45, .36, .45, y=.5, ry=-12, snow=False); s.barrel(-7.4, -9.0, .28, .82, snow=False); s.barrel(-9.1, -10.6, .3, .85, snow=False)
with s.props():
    for y, z, cloths in ((5.2, -6.6, ((-9.1, .7, "linen"), (-8.3, .55, "cream"), (-7.7, .45, "navy"))), (6.1, -9.2, ((-9.0, .5, "maroon"), (-8.4, .8, "linen")))):
        s.tube((L1, y, z), (-8.25, y - .22, z), .011, seg=4, mat="rope", caps=""); s.tube((-8.25, y - .22, z), (R0, y, z), .011, seg=4, mat="rope", caps="")
        for x, w, m in cloths:
            f = lambda u, v, x=x, w=w, y=y, z=z: (x - w / 2 + w * u, y - .2 - .8 * (1 - v), z + .03 * math.sin(u * 7 + v * 2)); s.grid(f, 5, 3, m + "~wind", col=lambda u, v: 1 - v); s.grid(lambda u, v, f=f: f(1 - u, v), 5, 3, m + "~wind", col=lambda u, v: 1 - v)

# ------------------------------------------------ the corner of Drury Lane: a theatre shop with masks in the window
T0, T1, TF = -26.8, -19.6, -3.5
s.quad((T0, 0, TF), (T1, 0, TF), (T1, 9.4, TF), (T0, 9.4, TF), "stock"); terrace(s, T0, T1, TF, 9, 9.4, chimneys=(-20.6,), smoke=(-20.6,), h=9)
with s.at(0, 0, TF):
    s.box(-23.2, 3.28, .14, 7.0, .5, .32, "oak", skip="b"); s.box(-23.2, 3.78, .2, 7.2, .13, .48, "green", skip="b"); s.box(-23.2, 0, .02, 7.1, 3.3, .1, "green", skip="b")
    for x in (-25.25, -21.15): s.picture("pic:shop-masks-lit", x, P, .1, 2.72, 3.14); s.lamp(x, 1.8, .6, WARM, 85, kind="area", area=(2.0, 1.5), aim=(0, -.35, 1))
    s.picture("pic:door-shop", -23.13, P, .12, 1.5, 2.62); s.lamp(-23.2, 1.9, .5, WARM, 26, kind="area", area=(.6, .9), aim=(0, -.35, 1)); s.box(-23.2, 0, .45, 1.6, .2, .7, "ashlar~wet", skip="u")
    s.exit("to-drury", (-23.2, 1.55), (-23.2, 1.55, .15)); row_of_windows((-25.6, -23.2, -20.8), 4.55, 1.9, lit=(0, 1)); row_of_windows((-25.6, -23.2, -20.8), 7.1, 1.45, lit=(2,)); quoins(s, T1, 3.95, 9.0, 1); quoins(s, T0, 3.95, 9.0, -1)
with s.at(T1, 0, TF - 4.5, 90):
    for x, y, on in ((2.4, 4.55, True), (-.6, 4.55, False), (2.4, 7.1, False), (-.6, 7.1, True), (-3.2, 1.2, True)): sash(s, x, y, 1.8, on)
    bracket_lantern(s, 3.6, 2.8, .5, power=90, color=GAS, glow=2.6, r=.15)
with s.at(L0, 0, F - 4.5, -90):
    for x, y, on in ((-2.6, 4.25, False), (.6, 4.25, True), (.6, 6.85, False), (2.9, 1.2, False)): sash(s, x, y, 1.8, on)
# the lane itself runs off into the fog
def on_from(x, z, ry, L, *a, **k):
    """More houses behind the corner (x, z), wall to wall with the last one, so that there is no gap to look through."""
    side = 1 if ry > 0 else -1; t = math.radians(ry)
    with s.at(x + side * L / 2 * math.cos(t), 0, z - side * L / 2 * math.sin(t), ry): mist_row(s, -L / 2, L / 2, 0, *a, **k)
    s.block(x + side * L / 2 * math.cos(t) - side * .3 * math.sin(abs(t)), z - L / 2 * math.sin(abs(t)), L, .6, ry, h=8)
on_from(T1, TF - 9, 84, 15, 8.6, lit=.5); on_from(L0, F - 9, -96, 14.5, 8.2, lit=.45, mat="brick")
with s.at(-21, 0, -34): mist_row(s, -9, 9, 0, 9.5, lit=.3)

# ------------------------------------------------ the shop with the faded striped blind
B0, B1, BF = 7.0, 13.4, -3.5
s.quad((B0, 0, BF), (B1, 0, BF), (B1, 8.6, BF), (B0, 8.6, BF), "brick"); terrace(s, B0, B1, BF, 9, 8.6, "brick", chimneys=(12.5,), h=9)
with s.at(0, 0, BF):
    s.box(10.2, 0, .05, 6.2, 3.3, .1, "walnut", skip="b"); s.box(10.2, 3.12, .16, 6.3, .42, .3, "walnut", skip="b"); s.box(10.2, 3.54, .22, 6.4, .12, .48, "walnut", skip="b")
    for x in (7.25, 11.35, 13.15): s.box(x, 0, .12, .26, 3.14, .24, "walnut", skip="b")
    for a, b in ((7.42, 9.95), (11.52, 12.98)):
        s.box((a + b) / 2, 0, .1, b - a, .7, .2, "walnut", skip="b"); s.box((a + b) / 2, .7, .14, b - a + .06, .07, .3, "walnut", skip="b"); s.quad((a, .77, .11), (b, .77, .11), (b, 3.0, .11), (a, 3.0, .11), "steam"); n = round((b - a) / .8)
        for i in range(1, n): s.box(a + (b - a) * i / n, .77, .13, .05, 2.25, .05, "walnut", skip="b")
        s.box((a + b) / 2, 2.35, .13, b - a, .05, .05, "walnut", skip="b")
    s.box(10.65, P, .09, 1.12, 2.62, .06, "felt", skip="b"); s.quad((10.27, 1.25, .13), (11.03, 1.25, .13), (11.03, 2.5, .13), (10.27, 2.5, .13), "steam"); s.box(10.65, .3, .13, .76, .7, .03, "walnut", skip="b")
    for x in (10.03, 11.27): s.box(x, 0, .12, .12, 3.1, .22, "walnut", skip="b")
    with s.props(): s.lathe(11.1, 1.18, .17, [(.035, 0), (.045, .03), (.02, .06)], 8, "brass")
    s.box(10.65, 0, .4, 1.5, .18, .6, "ashlar~wet", skip="u"); awning(s, 7.15, 13.25, 3.55, .72, 1.55, 14, torn=(3, 9))
    row_of_windows((8.3, 10.2, 12.1), 4.45, 1.8, lit=(1,)); row_of_windows((8.3, 10.2, 12.1), 6.75, 1.35); quoins(s, B1, 3.8, 8.2, 1); drainpipe(s, 7.12, .2, 8.2)
s.spot("shop", (8.7, -2.15), (8.7, 1.75, BF + .1)); s.barrel(13.1, -2.95, .28, .82, snow=False); s.crate(7.55, -3.0, .6, .45, .5, ry=5, snow=False)

# ------------------------------------------------ a side street into the fog, then the big store
with s.at(B1, 0, BF - 4.5, 90):
    for x, y, on in ((2.2, 1.3, True), (-1, 1.3, False), (2.2, 4.45, False), (-1, 4.45, True), (.6, 6.7, False)): sash(s, x, y, 1.75, on)
on_from(B1, BF - 9, 87, 16, 8.4, lit=.5, mat="brick"); on_from(17.6, -13.6, -91, 16, 9, lit=.5)
with s.at(15.4, 0, -36): mist_row(s, -8, 8, 0, 9, lit=.35)
G0, G1, GF, GH = 17.6, 30.4, -3.6, 11.6
s.quad((G0, 0, GF), (G1, 0, GF), (G1, GH, GF), (G0, GH, GF), "portland"); terrace(s, G0, G1, GF, 10, GH, "portland", chimneys=(18.6, 29.4), h=11)
with s.at(0, 0, GF):
    s.box(24, 0, .03, 12.4, 3.6, .1, "black", skip="b")
    for x in (19.75, 28.25): s.picture("pic:shop-coats-lit", x, P, .1, 3.75, 3.52); s.lamp(x, 1.9, .7, WARM, 150, kind="area", area=(3.1, 1.7), aim=(0, -.35, 1))
    s.picture("pic:door-store-lit", 24, P + .12, .12, 2.7, 3.2); s.lamp(24, 2.1, .7, WARM, 70, kind="area", area=(1.7, 1.4), aim=(0, -.35, 1)); s.box(24, 0, .55, 3.4, .24, 1.0, "ashlar~wet", skip="u"); s.exit("to-store", (24, 1.75), (24, 1.75, .15))
    for x in (17.75, 21.95, 26.05, 30.25): s.box(x, 0, .16, .5, 3.9, .3, "portland", skip="b"); s.box(x, 0, .2, .62, .34, .4, "ashlar", skip="b"); s.box(x, 3.6, .22, .62, .3, .44, "portland", skip="b"); s.box(x, 4.6, .12, .56, GH - 5.2, .24, "portland", skip="b")
    cornice(s, G0, G1, 3.95, .5, "portland"); s.box(24, 4.2, .2, 12.9, .42, .3, "portland", skip="b"); band(s, G0, G1, 7.75, .22, .16, "portland")
    for y, h, on in ((5.0, 2.3, (0, 1, 3, 5, 6)), (8.2, 1.9, (2, 4))):
        for i, x in enumerate((18.95, 20.75, 22.95, 24, 25.05, 27.25, 29.05)): sash(s, x, y, h * (1.0 if i != 3 else 1.0), i in on, power=15)
    for x in (22.3, 25.7): bracket_lantern(s, x, 2.95, .5, power=130, color=GAS, glow=3.0, r=.17)
    with s.props():
        for x, m in ((21.95, "maroon"), (26.05, "maroon")):
            s.tube((x - .62, 7.62, .5), (x + .62, 7.62, .5), .03, seg=6, mat="brass"); s.beam((x, 7.7, .1), (x, 7.62, .5), .03, .03, "iron")
            f = lambda u, v, x=x: (x + (u - .5) * 1.05, 4.75 + .22 * abs(u - .5) * 2 * (1 - v) + 2.85 * v, .5 + .035 * math.sin(u * 9 + v * 3) * (1 - v)); s.grid(f, 7, 6, m)
            for k in (-.42, .42): s.grid(lambda u, v, k=k, f=f: (lambda q: (q[0], q[1], q[2] + .012))(f(.5 + k + (u - .5) * .05, v)), 1, 6, "enamel")

# ------------------------------------------------ the railway arch at the left end, the street going on at the right
def arch_front(z, sg, w=26, ow=7.6, sp=2.3, top=8.8, mid=2.6):
    arc = [(-ow / 2 * math.cos(a), sp + ow / 2 * math.sin(a)) for a in (i / 14 * math.pi for i in range(15))]
    def f(p): s.face([(mid + x, y, z) for x, y in (p if sg > 0 else p[::-1])], "stock")
    f([(-w / 2, 0), (-ow / 2, 0), (-ow / 2, sp), (-w / 2, sp)]); f([(ow / 2, 0), (w / 2, 0), (w / 2, sp), (ow / 2, sp)]); f([(-w / 2, sp), (-ow / 2, sp), (-ow / 2, top), (-w / 2, top)]); f([(ow / 2, sp), (w / 2, sp), (w / 2, top), (ow / 2, top)])
    for a, b in zip(arc, arc[1:]): f([a, b, (b[0], top), (a[0], top)])
    return arc
with s.at(-29.2, 0, 0, 90):
    # local x runs towards -z of the street, so the middle of the road is at -2.6
    arc = arch_front(0, 1, mid=-2.6); T = 5.0
    for a, b in zip([(-3.8, 0)] + arc, arc + [(3.8, 0)]): s.face([(-2.6 + a[0], a[1], 0), (-2.6 + a[0], a[1], -T), (-2.6 + b[0], b[1], -T), (-2.6 + b[0], b[1], 0)], "stock")
    for i in range(15):
        a0, a1 = i / 15 * math.pi, (i + 1) / 15 * math.pi; R = 3.8; q = lambda a, r: (-2.6 - r * math.cos(a), 2.3 + r * math.sin(a), .1); s.face([q(a0 + .015, R), q(a1 - .015, R), q(a1 - .015, R + .55), q(a0 + .015, R + .55)][::-1], "ashlar")
    s.box(-2.6, 8.0, .12, 26, .3, .5, "ashlar", skip="b"); s.box(-2.6, 8.75, -.1, 26, .16, .6, "ashlar")
    for x in (-7.6, 2.4): s.box(x, 0, .2, 1.1, 8.0, .5, "stock", skip="b"); s.box(x, 0, .22, 1.3, .5, .6, "ashlar", skip="b")
s.block(-31.6, -9, 5, 15.6, h=9); s.block(-31.6, 14, 5, 15.6, h=9)
with s.at(-44, 0, 3, 90): mist_row(s, -12, 12, 0, 9, lit=.3)
mist_row(s, 32.5, 60, -4, 9.6, lit=.4)
with s.at(46, 0, 12.5, 180): mist_row(s, -14, 14, 0, 9.6, lit=.4, mat="brick")

# ------------------------------------------------ the garden square across the road
railings(s, (-28.6, SOUTH), (34, SOUTH), h=1.35, gap=.2, y=P)
for kind, x, z, h in (("tree-plane", -20, 11.4, 10), ("tree-bare", -12.5, 10.2, 9), ("tree-plane", -3.6, 12.2, 11), ("tree-bare", 5.2, 10.4, 9.5), ("tree-plane", 14.5, 11.8, 10.5), ("tree-bare", 23, 10.6, 9), ("tree-plane", 30, 12.5, 10), ("tree-bare", -26, 13, 9), ("tree-bare", 1.2, 15.5, 9), ("tree-bare", 18.6, 16, 9)): tree(s, kind, x, z, h, block=False)
s.sow("grass", 1500, -28.6, SOUTH + .3, 34, 21, lambda x, z: .9 if z < SOUTH + 3 else .5, (.4, 1.0), y=.2); s.sow("weed", 90, -28.6, SOUTH + .3, 34, 13, lambda x, z: .5, (.5, 1.0), y=.2)
s.sow("litter", 900, -28.6, FAR + .1, 34, 17, lambda x, z: .9 if z > SOUTH - 1.1 else .35, (.55, 1.05), y=.4); s.sow("litter", 160, -26, -4, 32, FAR, lambda x, z: .5, (.5, .95), y=.4)
with s.at(-6, 0, 27, 180): mist_row(s, -16.4, 16.4, 0, 10.2, lit=.4)
with s.at(24, 0, 27, 180): mist_row(s, -14, 14, 0, 9.4, lit=.35, mat="brick")
with s.at(-34, 0, 27, 180): mist_row(s, -12, 12, 0, 9.4, lit=.35, mat="brick")

# ------------------------------------------------ on the pavement
for x, z in ((-17.9, KERB - .4), (-4.75, KERB - .4), (6.4, KERB - .4), (15.4, KERB - .4), (31, KERB - .4), (-11.5, FAR + .4), (-2.9, FAR + .4), (8.4, FAR + .4), (22.6, FAR + .4), (-24.6, FAR + .4)): lamp_post(s, x, z, 3.5, snow=False, power=150, color=GAS, glow=3.2)
pillar_box(s, -16.9, -1.35, 10)
for x in (-9.75, -6.75): bollard(s, x, -2.75)
for x in (13.75, 17.2): bollard(s, x, -1.2)
with s.at(-12.6, 0, 6.55, 92), s.props():                                         # a bench facing the houses
    pass
with s.at(9.4, 0, 6.75, 180):
    for x in (-.8, 0, .8):
        with s.props(): s.beam((x, 0, -.2), (x, .46, -.2), .05, .05, "iron"); s.beam((x, 0, .22), (x, .95, .3), .05, .05, "iron"); s.beam((x, .45, -.24), (x, .45, .26), .05, .05, "iron")
    with s.props():
        for z, y, h in ((-.18, .48, .04), (-.04, .48, .04), (.1, .48, .04)): s.box(0, y, z, 1.9, h, .11, "oak")
        for y in (.62, .8): s.box(0, y, .275, 1.9, .11, .04, "oak")
    s.block(0, 0, 1.95, .6, h=.9)
cart(s, 20.2, 6.7, 90, load=False); s.crate(20.6, 6.7, .7, .45, .6, y=.79, ry=6, snow=False); s.crate(19.85, 6.75, .6, .4, .6, y=.79, ry=-9, snow=False)
s.crate(-19.0, -2.9, .6, .5, .55, ry=12, snow=False); s.barrel(-19.05, -2.2, .27, .8, snow=False)
s.crate(27.9, -1.9, .7, .55, .6, ry=-7, snow=False); s.crate(27.95, -1.9, .5, .4, .45, y=.55, ry=16, snow=False)

# ------------------------------------------------ the ground
def smears(x, z):
    """Mud: down the steps, along the way the prints went, in the gutters and all over the alley."""
    d = away(x, z, [(0, -3.2), (0, -2.0), (-1.4, -1.3), (-4.4, -1.6), (-6.8, -2.7), (-8.2, -4.4), (-8.3, -9)]); n = .5 + .5 * math.sin(x * 2.1 + math.sin(z * 1.7) * 2) * math.sin(z * 2.6 + x * .7)
    return max((1 - smoothstep(.15, .95, d)) * (.55 + .45 * n), smoothstep(-4.4, -5.4, z) * (1 - smoothstep(1.0, 1.7, abs(x + 8.25))) * (.45 + .55 * n), .5 * n * n * (1 - smoothstep(0, .5, abs(z - KERB + .1))))
def pave(x0, x1, z0, z1, y=P, step=.4):
    nx, nz = max(2, int((x1 - x0) / step)), max(2, int((z1 - z0) / step)); X = lambda u: x0 + (x1 - x0) * u; Z = lambda v: z1 - (z1 - z0) * v
    s.grid(lambda u, v: (X(u), y, Z(v)), nx, nz, "mix:paving|mud|mud~wet", uv=lambda u, v: (X(u), -Z(v)), col=lambda u, v: .55 * smears(X(u), Z(v)))
pave(-29.2, -26.8, TF, KERB - .2); pave(-26.8, L0, TF, KERB - .2); pave(L0, L1, AREA + .1, KERB - .2); pave(L1, R0, -16.2, KERB + .05, .015); edge(s, L1, AREA + .1, KERB - .24); edge(s, R0, AREA + .1, KERB - .24); pave(R0, B0, AREA + .1, KERB - .2); pave(B0, B1, BF, KERB - .2); pave(G0, 34, GF, KERB - .2)
pave(T1, L0, -40, TF, .02, .9); pave(B1, G0, -40, KERB + .05, .02, .9); edge(s, B1, BF, KERB - .24); edge(s, G0, GF, KERB - .24); s.box((T1 + L0) / 2, -.05, TF, L0 - T1, P + .055, .16, 'ashlar~wet', skip='u')
s.quad((L0, .02, AREA + .1), (L0 + .001, .02, AREA + .1), (L0 + .001, .02, F), (L0, .02, F), "flag")
pave(-29.2, 34, FAR + .2, SOUTH + .2)
kerb(s, (-29.2, KERB), (-9.6, KERB)); kerb(s, (-6.9, KERB), (13.6, KERB)); kerb(s, (17.4, KERB), (34, KERB)); kerb(s, (34, FAR), (-29.2, FAR))
def camber(x, z): return .05 * (1 - ((z - 2.6) / 3) ** 2) + .012 * math.sin(x * 1.3) * math.sin(z * 2.1)
def dirt(x, z): return .5 * max(0, .5 + .7 * math.sin(x * .7 + 1) * math.sin(z * .9 + x * .23) - .55) + .35 * (1 - smoothstep(0, .9, min(abs(z - KERB), abs(z - FAR)))) * (.5 + .5 * math.sin(x * 1.7)) + .3 * (1 - smoothstep(.5, 2.4, math.hypot(x + 8.2, z + .4)))
n = 126; s.grid(lambda u, v: (-29.2 + 63.2 * u, camber(-29.2 + 63.2 * u, FAR + (KERB - FAR) * v), FAR + (KERB - FAR) * v), n, 12, "mix:setts|mud|mud~wet", uv=lambda u, v: (-29.2 + 63.2 * u, -(FAR + (KERB - FAR) * v)), col=lambda u, v: dirt(-29.2 + 63.2 * u, FAR + (KERB - FAR) * v))
for x0, x1, z0, z1, m in ((-60, -29.2, -14, 30, "setts~wet"), (34, 64, -4, 12.5, "setts~wet"), (-29.2, 34, SOUTH + .2, 27, "mud~wet"), (-40, T0, -40, TF, "flag"), (G1, 64, -40, -3.6, "flag"), (-29.2, 34, -40, -13.7, "mud")): s.quad((x0, -.02, z1), (x1, -.02, z1), (x1, -.02, z0), (x0, -.02, z0), m)
s.data.setdefault("levels", []); s.data["levels"] += [[-29.2, -4.7, -9.6, KERB - .02, P, P, "x"], [-6.9, -4.7, 13.5, KERB - .02, P, P, "x"], [17.5, -4.7, 34, KERB - .02, P, P, "x"], [-29.2, FAR + .02, 34, SOUTH, P, P, "x"]]

# ------------------------------------------------ what the game needs to know
s.data["bounds"] = [(-28.6, FAR + 1.9), (32, FAR + 1.9), (32, -3.4), (17.7, -3.4), (17.2, -13), (13.6, -13), (13.3, -3.2), (7.1, -3.2), (6.9, -3.1), (1.3, -3.1), (1.3, -4.5), (-1.3, -4.5), (-1.3, -3.1), (-6.95, -3.1), (-7.05, -15.4), (-9.45, -15.4), (-9.55, -3.1), (-16.2, -3.1), (-16.3, -12), (-19.5, -12), (-19.6, -3.3), (-28.6, -3.3)]
s.block(-17.9, -18.6, 3.4, 1, h=3); s.block(15.4, -19.6, 4.2, 1, h=3)
s.exit("to-burnt", (-8.25, -11.6), (-8.25, 1.7, -15.6)); s.spot("steps", (1.75, -1.75), (.1, .55, -2.95)); s.spot("door", (0, -3.98), (0, 2.25, F + .1))
s.person("boys", 3.0, -1.55, (0, -3.1), talk=(1.75, -.95)); s.person("boys-2", 3.75, -2.3, (.2, -3.0))
s.start("start", .9, 2.9, (0, -4)); s.start("burnt-house", -8.25, -9.4, (-8.2, 0)); s.start("drury-lane", -23.2, -1.6, (-20, 4)); s.start("store", 24, -1.4, (19, 4))
s.data["trail"] = [[.12, -3.35], [-.14, -2.9], [.08, -2.4], [-.42, -1.85], [-1.2, -1.42], [-2.25, -1.3], [-3.35, -1.42], [-4.4, -1.75], [-5.5, -2.1], [-6.55, -2.65], [-7.55, -3.5]]
s.data["sky"] = {"pic": "sky-london", "fog": FOG, "near": 9, "far": 58, "top": [.10, .12, .15]}; s.data["wet"] = .9
for x, z in ((-11, 2.4), (14.6, 1.2), (27, 3)): s.fx("steam", x, .05, z, size=1.5)

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    fast = "fast" in a
    build(s, 1024 if fast else 2048, 24 if fast else 200, sky=(.44, .42, .45), sky_power=1.3, moon=dict(color=(1, .56, .30), power=1.5, aim=(1, -.36, -.5), soft=4),
          weights=lambda c, m: .22 if c.z > 9 or c.z < -17 or c.x > 33 or c.x < -34 else .45 if c.y > 6.5 or c.z < -13.5 else .75 if c.y > 3.9 or c.z > 5.4 else 1.1 if m.startswith("mix:") else 1)
