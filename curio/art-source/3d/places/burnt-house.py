"""The burnt lodging house on its corner: black windows, a broken roof, the furniture in a heap outside. The same house can burn again when the detectives think back."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from city import *
from rooms import chair, table, rug, sheet
TILE.update(stock=1.12, brick=1.12)

s = Set("burnt-house", 33)
F, KERB, FAR, SOUTH, P = -4.0, -.9, 5.4, 7.4, .13
GAS = (1, .66, .32); X0, X1, D = -7.4, 3.6, 7.6                   # the house
s.group("blaze", (1, .40, .10), 0.0, .55)

# ------------------------------------------------ the house
H1, H = 3.75, 7.1
WIN = [(-6.05, .95, -4.75, 3.05), (.95, .95, 2.25, 3.05), (-6.05, 4.5, -4.75, 6.35), (-2.55, 4.5, -1.25, 6.35), (.95, 4.5, 2.25, 6.35)]; DOOR = (-2.6, .02, -1.2, 2.75)
def soot(x, y):
    k = .27 + .22 * smoothstep(4.2, 7.0, y) + .10 * math.sin(x * 1.7 + y) * math.sin(y * 2.3)
    for a, b, c, d in [*WIN, DOOR]:
        m, w = (a + c) / 2, (c - a) / 2; up = y - d
        if up > -.2: k = max(k, .27 + .42 * math.exp(-((x - m) / (w + .2 + .34 * max(0, up))) ** 2) * math.exp(-max(0, up) / 1.9))
        k = max(k, .74 * (1 - smoothstep(.02, .42, math.hypot(max(a - x, 0, x - c), max(b - y, 0, y - d)))))
    return min(.8, k)
M = (X0 + X1) / 2; W = X1 - X0
with s.at(M, 0, F): sooty(s, W, 0, H, [tuple(v - (M if i % 2 == 0 else 0) for i, v in enumerate(q)) for q in (*WIN, DOOR)], lambda x, y: soot(x + M, y))
with s.at(X1, 0, F - D / 2, 90): sooty(s, D, 0, H, [(-2.4, 1.0, -1.3, 2.9), (1.2, 4.5, 2.3, 6.2)], lambda x, y: min(.7, .28 + .25 * smoothstep(3.6, 7, y) + .4 * math.exp(-((x + 1.85) / .9) ** 2) * math.exp(-abs(y - 3.1) / 1.2)))
with s.at(X0, 0, F - D / 2, -90): sooty(s, D, 0, H, [(-1.0, 1.0, .1, 2.9), (-2.6, 4.5, -1.5, 6.2), (1.4, 4.5, 2.5, 6.2)], lambda x, y: min(.7, .28 + .25 * smoothstep(3.6, 7, y) + .4 * math.exp(-((x + .4) / .9) ** 2) * math.exp(-abs(y - 3.1) / 1.2)))
with s.at(M, 0, F - D, 180): sooty(s, W, 0, H, [(-3.6, 1.0, -2.3, 2.9), (1.6, 1.0, 2.9, 2.9), (-3.6, 4.5, -2.3, 6.2), (1.6, 4.5, 2.9, 6.2)], lambda x, y: .6)
s.quad((X0, .03, F), (X1, .03, F), (X1, .03, F - D), (X0, .03, F - D), "charred")
# stone round the openings, cracked and black
with s.at(0, 0, F):
    band(s, X0, X1, H1 + .02, .22, .1); quoins(s, X0, P, H - .1, -1); quoins(s, X1, P, H - .1, 1)
    for a, b, c, d in WIN: s.box((a + c) / 2, b - .12, .06, c - a + .3, .13, .26, "ashlar"); s.box((a + c) / 2, d, .05, c - a + .3, .26, .12, "ashlar", skip="b")
    for k in (DOOR[0] - .14, DOOR[2] + .14): s.box(k, 0, .08, .26, 2.75, .26, "ashlar", skip="b")
    s.box(-1.9, 2.75, .1, 2.1, .3, .34, "ashlar", skip="b"); s.box(-1.9, 3.05, .16, 2.3, .1, .46, "ashlar", skip="b"); s.box(-1.9, 0, .32, 1.9, .15, .75, "ashlar~wet", skip="u")
    # charred frames hanging in the windows
    with s.props():
        for i, (a, b, c, d) in enumerate(WIN):
            for x in (a + .05, c - .05): s.box(x, b, -.12, .09, d - b, .09, "soot")
            s.box((a + c) / 2, d - .09, -.12, c - a, .09, .09, "soot")
            if i in (0, 3, 4): s.beam((a + .1, (b + d) / 2 + .1, -.12), (c - .1, (b + d) / 2 - .06, -.12), .06, .06, "soot")
            if i in (0, 4): s.beam(((a + c) / 2, b + .1, -.12), ((a + c) / 2 + .08, d - .1, -.12), .045, .045, "soot")
    for x in (DOOR[0] + .06, DOOR[2] - .06): s.box(x, .15, -.14, .1, 2.6, .12, "soot")
with s.props():                                                          # nobody goes in there any more: two burnt joists across the doorway
    s.beam((DOOR[0] - .22, .62, F + .20), (DOOR[2] + .24, 1.02, F + .22), .10, .15, "charred"); s.beam((DOOR[0] - .16, 1.86, F + .27), (DOOR[2] + .20, .78, F + .30), .09, .14, "charred")
    for x, y in ((DOOR[0] - .13, .642), (DOOR[2] + .15, 1.0)): s.beam((x, y, F + .24), (x, y, F + .285), .026, .026, "iron")
s.block((DOOR[0] + DOOR[2]) / 2, F + .12, 1.7, .36, h=2.8)          # as high as the door, or the camera would back into the house
s.block(-2.21, -3.69, 1.16, .1, -62, h=2.5)          # the door itself, hanging out over the step
with s.mover("door", DOOR[0] + .12, .16, F - .2, -62):                    # hanging open on its last hinge
    s.box(.58, .0, 0, 1.12, 2.4, .06, "charred"); 
    for x, y, w, h in ((.32, .2, .38, .8), (.84, .2, .38, .8), (.32, 1.25, .38, .95), (.84, 1.25, .38, .95)): s.box(x, y, .035, w, h, .02, "soot"); s.box(x, y, -.035, w, h, .02, "soot")
    s.lathe(1.03, 1.1, .05, [(.03, 0), (.04, .03), (0, .05)], 8, "brass")
drainpipe(s, X0 + .45, .15, 4.6, z=F + .09)

# the roof: gable walls, broken rafters, a few slates left at the ends
R = 3.1; ridge = H + R
for x, k in ((X0, -1), (X1, 1)):
    tri = [(x, H, F), (x, H, F - D), (x, ridge, F - D / 2)]; s.face(tri if k > 0 else [tri[1], tri[0], tri[2]], "charred"); s.face([(p[0] - k * .32, p[1], p[2]) for p in (tri[::-1] if k > 0 else [tri[2], tri[0], tri[1]])], "charred")
    for q in (F, F - D): s.beam((x - k * .16, H + .02, q), (x - k * .16, ridge + .1, F - D / 2), .42, .16, "ashlar")
    chimney(s, x - k * .55, H + 1.2, F - D / 2, 3.2, 1.0, 1.5, "brick", smoke=False, pots=3, snow=False)
rg = s.rng
def rafter(x, side, f0, f1, tilt=0): return (x, H + R * f0, F - D / 2 + side * D / 2 * (1 - f0)), (x + tilt, H + R * f1, F - D / 2 + side * D / 2 * (1 - f1))
with s.props():
    for i in range(17):
        x = X0 + .7 + i * (W - 1.4) / 16; end = min(i, 16 - i)
        for side in (1, -1):
            top = 1.0 if end < 2 else rg.uniform(.55, .95) if end < 5 else rg.uniform(.12, .5)
            if rg.random() < .12 and end > 2: continue
            a, b = rafter(x, side, 0, top, rg.uniform(-.25, .25) if end > 2 else 0); s.beam(a, b, .11, .17, "soot")
    for y, a, b in ((1.0, X0 + .3, X0 + 3.1), (1.0, X1 - 2.9, X1 - .3)): s.beam((a, H + R * y, F - D / 2), (b, H + R * y - .22, F - D / 2 + .1), .12, .2, "soot")
    for y, a, b, side in ((.45, X0 + .4, X0 + 4.2, 1), (.4, X1 - 3.4, X1 - .3, 1), (.5, X0 + .5, X0 + 3.2, -1), (.42, X1 - 4.4, X1 - .4, -1)): s.beam((a, H + R * y + .1, F - D / 2 + side * D / 2 * (1 - y)), (b, H + R * y - .16, F - D / 2 + side * D / 2 * (1 - y)), .1, .14, "soot")
    # what still sticks up over the front wall, seen from the street
    for x0, y0, z0, x1, y1, z1 in ((-7.0, 6.6, -.7, -5.9, 9.6, -1.5), (-6.3, 6.8, -.6, -6.9, 9.2, -1.2), (-5.2, 6.5, -.8, -4.1, 9.3, -1.6), (-4.2, 6.7, -.6, -4.9, 8.9, -1.1), (-3.2, 6.6, -.9, -2.7, 8.3, -1.5), (-.6, 6.5, -.7, -1.2, 8.1, -1.2), (.5, 6.6, -.8, 1.5, 9.0, -1.5), (1.6, 6.7, -.6, .9, 8.8, -1.1), (2.5, 6.6, -.8, 2.2, 9.5, -1.5), (3.1, 6.8, -.6, 2.4, 9.0, -1.2), (-6.6, 8.3, -1.0, -4.3, 8.5, -1.3), (.7, 8.0, -1.0, 2.9, 8.3, -1.2), (-5.6, 7.5, -.9, -3.4, 7.2, -1.2)): s.beam((x0, y0, F + z0), (x1, y1, F + z1), .12, .16, "soot")
    # beams that fell across the rooms
    for a, b in (((X0 + .4, 3.7, F - 2.2), (X0 + 4.6, 1.1, F - 3.6)), ((-1.4, 3.6, F - 6.8), (1.8, .5, F - 2.6)), ((X1 - .4, 3.7, F - 4.8), (-.6, 2.4, F - 5.2)), ((-3.2, 6.9, F - .5), (-1.0, 3.9, F - 5)), ((X0 + .3, 3.72, F - 5), (X1 - .3, 3.62, F - 5.4)), ((X0 + .3, 3.7, F - 1.2), (-3.2, 3.6, F - 1.3)), ((.4, 3.7, F - 1.1), (X1 - .3, 3.72, F - 1.0)), ((X0 + 1, .1, F - 5.6), (X0 + 3.4, 2.6, F - 7))): s.beam(a, b, .17, .22, "soot")
for x0, x1, side in ((X0 - .1, X0 + 1.9, 1), (X1 - 1.7, X1 + .1, 1), (X0 - .1, X0 + 2.4, -1), (X1 - 2.6, X1 + .1, -1)):
    left = x0 < M
    for j in range(5):
        v0, v1 = j / 5 * .92, (j + 1) / 5 * .92; cut = rg.uniform(.35, 1.0); a, b = (x0, x0 + (x1 - x0) * cut) if left else (x1 - (x1 - x0) * cut, x1); Pq = lambda x, v: (x, H + R * v + .13 - .1 * (1 - v), F - D / 2 + side * (D / 2 + .25) * (1 - v)); q = [Pq(a, v0), Pq(b, v0), Pq(b, v1), Pq(a, v1)]; s.face(q if side > 0 else q[::-1], "slate"); s.face([(p[0], p[1] - .05, p[2]) for p in (q[::-1] if side > 0 else q)], "soot")
# the walls lost their top courses here and there
with s.at(0, 0, F):
    for i in range(16):
        x = X0 + .5 + i * (W - 1) / 15; s.box(x + rg.uniform(-.2, .2), H - .02, -.18, rg.uniform(.3, .7), rg.uniform(.06, .3), .36, "charred", skip="u")
s.block(X0 + .18, F - D / 2, .36, D, h=8); s.block(X1 - .18, F - D / 2, .36, D, h=8); s.block((X0 + DOOR[0]) / 2, F - .18, DOOR[0] - X0, .4, h=8); s.block((DOOR[2] + X1) / 2, F - .18, X1 - DOOR[2], .4, h=8); s.block(M, F - 2.6, W, .5, h=2.2)

# ------------------------------------------------ the furniture they dragged out, burnt through
with s.at(1.75, P, -2.55, 12):
    table(s, .1, -.1, 1.5, .85, .74, 8, "soot", "charred", block=False)
    with s.at(-.65, .30, .25, 40, 62): chair(s, 0, 0, 0, "soot", block=False)
    with s.at(.75, .52, .1, -65, 0, 118): chair(s, 0, 0, 0, "soot", block=False)
    with s.at(.1, .78, -.25, 150, -78): chair(s, 0, 0, 0, "soot", block=False)
    with s.props():
        for a, b in (((-1.5, .06, .9), (.7, 1.0, -.6)), ((-1.0, .06, -.8), (1.3, .75, .7)), ((1.6, .05, .8), (-.4, 1.35, -.5)), ((.2, .05, 1.2), (.5, 1.75, -.7)), ((-1.8, .1, .2), (.1, .42, 1.1)), ((.9, .05, 1.1), (1.8, .5, -.5)), ((-.6, .7, -.6), (.2, 2.1, -.5)), ((1.0, .2, -.8), (.7, 1.95, -.6))): s.beam(a, b, .13, .17, "soot")
        s.box(-.9, .04, -.55, .9, .5, .5, "charred", ry=24); s.box(1.25, .04, .5, .7, .34, .5, "soot", ry=-18)
        s.lathe(-.2, 1.0, .35, [(.0, 0), (.11, .02), (.13, .16), (.06, .2)], 10, "iron")
    s.block(.05, 0, 3.1, 1.9, h=1.2)
for x, z, w, ry, y in ((-3.6, -1.75, .4, 14, P), (-3.15, -1.5, .34, 100, P + .004), (-3.3, -2.05, .3, 230, P + .002), (-2.7, -.35, .36, 80, .05), (-4.6, -2.7, .32, 200, P), (-1.2, .5, .38, 300, .06), (-5.2, .35, .34, 130, .06), (.2, 1.5, .32, 30, .07), (-3.9, 1.35, .3, 260, .07), (-.4, -1.5, .32, 170, P), (-6.3, -1.5, .32, 60, P), (-2.2, -2.7, .3, 20, P), (-5.4, -1.9, .3, 310, P), (-3.9, .1, .3, 190, .055)): sheet(s, "flat-burnt", x, y + .012, z, w * 1.06, w, ry)
with s.props():
    for _ in range(46):
        x, z = rg.uniform(-7.5, 3.2), rg.uniform(-3.2, 2.6); y = (P if z < KERB - .2 else .065); w = rg.uniform(.10, .24)
        with s.at(x, y + .012, z, rg.uniform(0, 360)): s.grid(lambda u, v, w=w: (w * (u - .5), .02 * math.sin(u * 3) * v, w * .72 * (.5 - v)), 2, 2, rg.choice(["paper", "linen", "tan", "ash", "soot"]))
s.fx("smoke", -2.2, H + 1.2, F - 3.4, rate=1); s.fx("smoke", 1.4, H + .8, F - 4.4, rate=1); s.fx("smoke", 1.8, 1.7, -2.6, rate=1)

# ------------------------------------------------ the fire, for the scene that thinks back to it
FIRE_ = (1, .42, .12)
for a, b, c, d in WIN:
    m = (a + c) / 2; s.fx("fire", m, b + .05, F - .25, size=2.1 if b < 2 else 2.4, group="blaze"); s.fx("glow", m, (b + d) / 2, F + .2, size=3.4, color=[.55, .22, .06], group="blaze")
    s.lamp(m, (b + d) / 2, F + .35, FIRE_, 210, kind="area", area=(1.1, 1.7), aim=(0, -.35, 1), group="blaze")
s.fx("fire", -1.9, .1, F - .5, size=2.7, group="blaze"); s.lamp(-1.9, 1.5, F + .35, FIRE_, 260, kind="area", area=(1.2, 2.2), aim=(0, -.3, 1), group="blaze")
for x, z, k in ((-5.6, -2.6, 3.2), (-3.5, -3.8, 3.9), (-1.6, -3.2, 4.4), (.4, -4.2, 3.8), (2.2, -2.7, 3.1), (-4.6, -5.4, 3.4), (1.0, -5.6, 3.5)): s.fx("fire", x, H - .4, F + z, size=k, group="blaze")
s.lamp(M, H + 1.4, F - 2.4, FIRE_, 2200, size=1.6, group="blaze"); s.lamp(M, 2.0, F - 3.8, FIRE_, 900, size=.9, group="blaze"); s.fx("glow", M, H + 1.6, F - 1.4, size=12, color=[.5, .19, .05], group="blaze")

with s.mover("clothes", -1.9, P + .012, -2.0, 20, ghost=True): sheet(s, "flat-clothes", 0, 0, 0, 1.0, .95)      # shown only while they think back

# ------------------------------------------------ the corner, the side street and its houses
with s.at(-17.4, 0, -4.2, 90): street_row(s, 17.5, 8.2, floors=3, doors=(1, 5), lights=(2, 9, 14), chims=3)
with s.at(-17.4, 0, -21.5, 90): mist_row(s, -8.6, 8.6, 0, 8.2, lit=.35, mat="brick")
with s.at(X0, 0, -20.0, -90): mist_row(s, -8.3, 8.3, 0, 7.8, lit=.4, mat="brick")
with s.at(-13, 0, -33): mist_row(s, -8, 8, 0, 8.6, lit=.3, mat="stock")
with s.at(-17.45, 0, 9.6, 90): mist_row(s, -4.6, 5.3, 0, 8.2, lit=.3, mat="brick")
# the neighbour on the other side of the alley
N0, N1 = 5.7, 14.7
with s.at((N0 + N1) / 2, 0, F): street_row(s, N1 - N0, 8.8, floors=3, doors=(3,), lights=(1, 6), chims=2)
with s.at(N0, 0, F - 4, -90):
    for x, y, on in ((1.6, 4.0, True), (-1.8, 4.0, False), (-1.8, 6.6, False)): sash(s, x, y, 1.6, on)
    bracket_lantern(s, 2.3, 2.7, .42, power=100, color=GAS, glow=2.3, r=.14); bracket_lantern(s, -3.5, 2.6, .36, power=62, color=GAS, glow=1.7, r=.12)   # the second one by the back gate, or the alley is black on the way out
mist_row(s, N1, 40, F, 9.4, lit=.4, mat="stock"); s.face([(N1 + .01, 8, F - 7.2), (N1 + .01, 8, F), (N1 + .01, 9.4, F), (N1 + .01, 11.6, F - 3.6), (N1 + .01, 9.4, F - 7.2)], "stock")   # wall to wall, or the sky shows between them
with s.at(4.65, 0, -17): mist_row(s, -4, 4, 0, 8.4, lit=.5, mat="stock", chimneys=False)
# yard walls close the alley where the two houses end, and there is ground in the yards behind them
for x, z0, m in ((X1 - .12, -11.6, "brick"), (N0 + .12, -12.0, "stock")):
    d = z0 + 17.0; s.box(x, 0, z0 - d / 2, .24, 2.6, d, m, skip="du"); s.box(x, 2.6, z0 - d / 2, .36, .1, d, "ashlar~wet", skip="d"); s.block(x, z0 - d / 2, .24, d, h=2.7)
# across the road
with s.at(2.2, 0, 9.0, 180): street_row(s, 19, 8.6, "stock", floors=3, doors=(2, 6), lights=(3, 8, 12, 17), chims=3)
with s.at(26, 0, 9.2, 180): mist_row(s, -14, 14.6, 0, 9, lit=.35, mat="brick")
with s.at(-12.2, 0, 9.2, 180): mist_row(s, -5.2, 5.27, 0, 8.2, lit=.3, mat="brick")

lamp_post(s, -8.35, -1.45, 3.7, snow=False, power=210, color=GAS, glow=3.4); lamp_post(s, 9.0, FAR + .45, 3.6, snow=False, power=150, color=GAS, glow=3.1); lamp_post(s, 12.6, KERB - .4, 3.6, snow=False, power=150, color=GAS, glow=3.1); lamp_post(s, -15.6, -9.4, 3.6, snow=False, power=130, color=GAS, glow=3.0); lamp_post(s, -8.75, -15.5, 3.6, snow=False, power=130, color=GAS, glow=3.0)
bollard(s, 3.98, -3.1); bollard(s, 5.35, -3.1); s.barrel(5.3, -5.6, .29, .84, snow=False); s.crate(5.25, -6.7, .6, .5, .6, ry=8, snow=False)
s.crate(-6.7, -3.35, .7, .5, .55, ry=5, snow=False); s.barrel(9.2, -2.0, .27, .8, snow=False)
with s.props():                                                          # the buckets the neighbours fought it with
    for x, z, t in ((-3.4, -3.35, 0), (-.7, -2.7, 74), (-4.2, .3, 0)):
        with s.at(x, P if z < KERB else .07, z, 30, 0, t): s.lathe(0, 0 if not t else -.02, 0, [(0, .01), (.11, .01), (.15, .3), (.14, .3), (.105, .03), (0, .03)], 12, "walnut"); s.lathe(0, .1, 0, [(.135, 0), (.142, .03)], 12, "iron"); s.lathe(0, .24, 0, [(.153, 0), (.158, .03)], 12, "iron")

# ------------------------------------------------ the ground
def dirt(x, z):
    n = .5 + .5 * math.sin(x * 1.3 + 2 * math.sin(z * .8)) * math.sin(z * 1.7 + x * .5); near = 1 - smoothstep(2.2, 6.2, math.hypot((x + 1.6) * .8, z + 2.2))
    return min(.6, .12 * n + .5 * near * (.35 + .65 * n) + .32 * max(0, n - .55) * 2 + .35 * (1 - smoothstep(0, .8, min(abs(z - KERB), abs(z - FAR)))) * n)
def pave(x0, x1, z0, z1, y=P, step=.42):
    nx, nz = max(2, int((x1 - x0) / step)), max(2, int((z1 - z0) / step)); X = lambda u: x0 + (x1 - x0) * u; Z = lambda v: z1 - (z1 - z0) * v
    s.grid(lambda u, v: (X(u), y, Z(v)), nx, nz, "mix:paving|mud|mud~wet", uv=lambda u, v: (X(u), -Z(v)), col=lambda u, v: .9 * dirt(X(u), Z(v)))
pave(-9.0, X0, -30, F); pave(-9.0, 3.75, F, KERB - .2); pave(3.75, N0, -17, KERB + .05, .02); s.quad((X1 - .3, .02, F), (3.76, .02, F), (3.76, .02, -17), (X1 - .3, .02, -17), 'paving'); edge(s, 3.75, F, KERB - .24); edge(s, N0, F, KERB - .24); s.quad((3.76, 0, F + .01), (3.3, 0, F + .01), (3.3, P, F + .01), (3.76, P, F + .01), 'paving'); s.quad((N0 + .4, 0, F + .01), (N0 - .01, 0, F + .01), (N0 - .01, P, F + .01), (N0 + .4, P, F + .01), 'paving'); pave(N0, 40, F, KERB - .2); pave(-17.5, 40, FAR + .2, 9.24); s.box(-15.1, 0, FAR + .1, .34, P + .01, .34, 'ashlar~wet', skip='d'); pave(-17.4, -15.2, -30, FAR + .2)
kerb(s, (-9.2, KERB), (3.7, KERB)); kerb(s, (5.75, KERB), (40, KERB)); kerb(s, (30, FAR), (-15, FAR)); kerb(s, (-9.2, -30), (-9.2, KERB - .2)); kerb(s, (-15.0, FAR), (-15.0, -30))
def lay(x0, x1, z0, z1, step=.5, mat="mix:setts|mud|mud~wet"):
    X = lambda u: x0 + (x1 - x0) * u; Z = lambda v: z1 - (z1 - z0) * v; s.grid(lambda u, v: (X(u), .05 * (1 - ((min(max(Z(v), KERB), FAR) - 2.2) / 3.2) ** 2) if Z(v) > KERB else .02 + .012 * math.sin(X(u) * 2), Z(v)), max(2, int((x1 - x0) / step)), max(2, int((z1 - z0) / step)), mat, uv=lambda u, v: (X(u), -Z(v)), col=lambda u, v: dirt(X(u), Z(v)))
lay(-15.2, 30, KERB, FAR); lay(-15.2, -9.0, -30, KERB)
for x0, x1, z0, z1 in ((30, 60, -4, 9.4), (-60, -17.4, -40, 20), (-17.4, 60, -44, -16), (X0, 3.4, -16, -11.5), (N0, 60, -16, -4.1)): s.quad((x0, -.02, z1), (x1, -.02, z1), (x1, -.02, z0), (x0, -.02, z0), "setts~wet")
s.data["levels"] = [[-9.0, -30, 3.75, KERB - .02, P, P, "x"], [5.7, -4.2, 40, KERB - .02, P, P, "x"], [-17.4, FAR + .02, 30, 9.2, P, P, "x"], [-17.4, -30, -15.2, FAR + .2, P, P, "x"], [-2.85, F - .1, -.95, F + .7, .28, .28, "x"]]

# ------------------------------------------------ what the game needs to know
s.data["bounds"] = [(-15.9, SOUTH), (15.5, SOUTH), (15.5, -2.6), (5.7, -2.6), (5.6, -11.5), (3.75, -11.5), (3.7, F - .1), (-1.25, F - .1), (-1.25, F - 1.6), (-2.55, F - 1.6), (-2.55, F - .1), (X0, F - .1), (X0 - .1, -14), (-15.9, -14)]
s.exit("to-street", (4.68, -7.4), (4.68, 1.7, -11)); s.spot("papers", (-2.6, .55), (-3.3, .2, -1.4)); s.spot("ruin", (-4.7, 1.9), (-3.4, 4.7, F)); s.spot("reconstruct", (-1.9, -2.35), (-1.9, 1.75, F))
s.person("reporter", 2.4, 1.0, (-1.4, -4), talk=(1.15, 1.65), pose="notebook")
s.start("start", 3.2, 3.9, (-2.2, -4)); s.start("london-street", 4.68, -6.2, (3.2, 3))
s.data["sky"] = {"pic": "sky-london", "fog": [.285, .27, .275], "near": 9, "far": 54, "top": [.10, .12, .15]}; s.data["wet"] = .85

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    fast = "fast" in a
    build(s, 1024 if fast else 2048, 24 if fast else 200, sky=(.43, .42, .46), sky_power=1.25, moon=dict(color=(1, .56, .30), power=1.2, aim=(.9, -.4, -.55), soft=4),
          weights=lambda c, m: .22 if c.z > 12 or c.z < -17 or c.x > 17 or c.x < -19 else .5 if c.y > 6.5 or c.z < -12 or c.x < -15 else .8 if c.z > 5.2 else 1.1 if m.startswith("mix:") else 1)
