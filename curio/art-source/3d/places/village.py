"""Iping in the snow: the inn across the road, Jaffers' cottage to the left, the lane to the church on the right."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from builds import *

s = Set("village", 7)
W = lambda x, y, kind, w, h, lit, **k: ("win", x, y, kind, w, h, lit, k)

# facade() reads (x, y, kind, w, h, options); keep the call sites short
def win(x, y, kind, w, h, lit=False, **k): return ("win", x, y, kind, w, h, dict(lit=lit, **k))

# ------------------------------------------------ the inn
with s.at(-1, 0, -5):
    house(s, 14, 8, [(3.05, "stone", False), (2.55, "stone", False)], pitch=47, h=7,
          front=[win(-1.35, 1.05, "win-tall", .8, 1.35, True), win(-5.2, 3.75, "win-tall", .85, 1.35, True), win(-2.6, 3.75, "win-tall", .85, 1.35, True), win(1.0, 3.75, "win-tall", .85, 1.35, False), win(3.6, 3.75, "win-tall", .85, 1.35, True), win(5.7, 3.75, "win-tall", .85, 1.35, False),
                 ("door", 1.0, "door-inn", dict(w=1.25, h=2.2, exit="to-inn", stand=1.25))],
          right=[win(1.6, 1.1, "win-tall", .85, 1.3, True), win(-1.6, 3.8, "win-tall", .85, 1.3)], left=[win(-1.6, 3.8, "win-tall", .85, 1.3, True)])
    for x, lit in ((-4.6, True), (0.1, True), (4.4, False)): dormer(s, x, 6.35, -.95, lit=lit, mat="stone")
    chimney(s, -5.9, 8.6, -4, 1.9, 1.0, .8, "stone"); chimney(s, 5.8, 8.6, -4, 1.7, .9, .8, "stone", smoke=True)
    # bay windows
    for bx in (-4.4, 4.7):
        with s.at(bx, 0, 0):
            d, w2, h0, h1 = .75, 1.0, .75, 2.6
            pts = [(-1.45, 0), (-w2, d), (w2, d), (1.45, 0)]
            for a, b in zip(pts, pts[1:]): s.wall(a, b, 0, h0, "stone")
            for i, (a, b) in enumerate(zip(pts, pts[1:])):
                L = math.hypot(b[0] - a[0], b[1] - a[1]); mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; ry = -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
                with s.at(mx, 0, mz, ry):
                    s.picture("pic:win-wide-lit" if i == 1 else "pic:win-tall-lit", 0, h0, 0, L, h1 - h0)
                    s.lamp(0, 1.7, .25, WARM, 75 if i == 1 else 22, kind="area", area=(L * .85, 1.5), aim=(0, -.4, 1))
                    rail(s, -L / 2 - .03, L / 2 + .03, h1, .14, .12); s.box(0, h0 - .1, .03, L + .1, .1, .16, "ashlar")
                    for k in (-1, 1): post(s, k * L / 2, h0, h1, .1, .1)
            top = [(-1.6, -.02), (-w2 - .1, d + .16), (w2 + .1, d + .16), (1.6, -.02)]
            for a, b in zip(top, top[1:]): s.face([(a[0], h1 + .02, a[1]), (b[0], h1 + .02, b[1]), (b[0] * .78, h1 + .62, 0), (a[0] * .78, h1 + .62, 0)], "slate")
            s.grid(lambda u, v: ((u - .5) * 2 * (1.5 - .35 * v) * (1 - .02), h1 + .1 + .6 * v + .05 * math.sin(math.pi * u), (d + .1) * (1 - v) * min(1, 2.6 * min(u, 1 - u)) - .0), 10, 5, "snow", size=6)
            s.block(0, d / 2, 2.6, d + .1, h=3); drift(s, 0, d + .1, 2.8, .7, .16)
    # porch hood and lamps by the door
    s.beam((.05, 2.62, .05), (.05, 2.62, 1.0), .1, .12); s.beam((1.95, 2.62, .05), (1.95, 2.62, 1.0), .1, .12)
    for k in (.05, 1.95): s.beam((k, 1.95, .06), (k, 2.58, .8), .09, .09)
    for a, b, k in (((-.2, 2.6), (1.0, 3.25), 1), ((2.2, 2.6), (1.0, 3.25), -1)):
        q = [(a[0], a[1], 1.15), (b[0], b[1], 1.15), (b[0], b[1], 0), (a[0], a[1], 0)]; s.face(q if k > 0 else q[::-1], "slate")
        s.grid(lambda u, v, a=a, b=b, k=k: (a[0] + (b[0] - a[0]) * (v * .92 + .08), a[1] + (b[1] - a[1]) * (v * .92 + .08) + .03 + .1 * min(1, v * 6) ** .5 * min(1, min(u, 1 - u) * 6 + .2), (1.15 * (1 - u)) if k > 0 else 1.15 * u) if k > 0 else (a[0] + (b[0] - a[0]) * (v * .92 + .08), a[1] + (b[1] - a[1]) * (v * .92 + .08) + .03 + .1 * min(1, v * 6) ** .5 * min(1, min(u, 1 - u) * 6 + .2), 1.15 * u), 6, 5, "snow", size=6)
        s.face([(p[0], p[1] - .05, p[2]) for p in (q[::-1] if k > 0 else q)], "timber"); s.beam((a[0], a[1] - .02, 1.17), (b[0], b[1] + .02, 1.17), .05, .15)
    bracket_lantern(s, -.35, 1.85, .4, power=120, glow=3.0); bracket_lantern(s, 2.35, 1.85, .4, power=120, glow=3.0)
    # the sign
    with s.props(): s.beam((-6.7, 4.35, 0), (-6.7, 4.35, 1.75), .08, .09, "iron"); s.beam((-6.7, 3.7, 0), (-6.7, 4.32, 1.0), .05, .05, "iron"); s.beam((-6.7, 4.95, 0), (-6.7, 4.4, 1.5), .035, .035, "iron")
    with s.mover("sign", -6.7, 4.28, 1.05, 90, swing="sign"):
        s.picture("pic:sign-inn", 0, -1.28, .02, 1.04, 1.15); s.picture("pic:sign-inn", 0, -1.28, -.02, 1.04, 1.15, ry=180)
        s.box(0, -1.3, 0, 1.08, .06, .07, "timber"); s.box(0, -.14, 0, 1.08, .06, .07, "timber"); s.box(-.53, -1.3, 0, .06, 1.2, .07, "timber"); s.box(.53, -1.3, 0, .06, 1.2, .07, "timber")
        for k in (-.4, .4): s.tube((k, -.1, 0), (k, 0, 0), .012, seg=4, mat="iron")
        s.snow_cap(0, -.08, 0, 1.05, .07, .06)
    s.lamp(-6.7, 4.7, 1.9, WARM, 26, size=.05)
    s.spot("inn-sign", (-6.0, 3.0), (-6.7, 3.5, 1.05))
    # bench, barrels, trough
    with s.props():
        s.barrel(-2.35, .5, .3, .85, snow=True); s.barrel(-2.95, .75, .26, .74, snow=True); s.crate(6.4, .55, .7, .5, .55, ry=8, snow=True); s.crate(6.35, .55, .5, .4, .45, y=.5, ry=-14, snow=True)
    s.box(2.95, 0, .55, .12, .42, .3, "timber"); s.box(3.95 - 1.0 + .0, .42, .55, .0001, .0001, .0001, "timber")

# ------------------------------------------------ the arch to the stable yard
with s.at(-9.9, 0, -5.2):
    w, ow, sp, top, t = 3.8, 2.5, 1.7, 3.5, .5
    arc = [(-ow / 2 + 0, sp)] + [(-ow / 2 * math.cos(a), sp + ow / 2 * .9 * math.sin(a)) for a in (i / 10 * math.pi for i in range(1, 10))] + [(ow / 2, sp)]
    for z, sg in ((0, 1), (-t, -1)):
        def f(p, z=z, sg=sg): s.face([(x, y, z) for x, y in (p if sg > 0 else p[::-1])], "stone")
        f([(-w / 2, 0), (-ow / 2, 0), (-ow / 2, sp), (-w / 2, sp)]); f([(ow / 2, 0), (w / 2, 0), (w / 2, sp), (ow / 2, sp)])
        f([(-w / 2, sp), (-ow / 2, sp), (-ow / 2, top), (-w / 2, top)]); f([(ow / 2, sp), (w / 2, sp), (w / 2, top), (ow / 2, top)])
        for a, b in zip(arc, arc[1:]): f([a, b, (b[0], top), (a[0], top)])
    for a, b in zip([(-ow / 2, 0)] + arc, arc + [(ow / 2, 0)]): s.face([(a[0], a[1], -t), (a[0], a[1], 0), (b[0], b[1], 0), (b[0], b[1], -t)][::-1], "ashlar")
    s.snow_cap(0, top, -t / 2, w, t, .2)
    for k in (-1, 1):
        with s.at(k * 1.24, 0, -.35, 24 * k): s.picture("pic:door-cottage", -k * .6, .05, 0, 1.2, 2.3, flip=k > 0)
    s.block(0, -.4, 3.8, .9, h=3)
    lantern(s, 0, 2.35, -.9, power=30, hang=.4, glow=1.4)

# ------------------------------------------------ Jaffers' cottage, far left
with s.at(-17.6, 0, -4.9):
    house(s, 8.2, 6.4, [(2.5, "brick", False), (2.3, "plaster", True)], pitch=50, jetty=.38, h=6,
          front=[win(-2.2, .95, "win-wide", 1.7, 1.25, True), win(3.1, 1.0, "win-tall", .8, 1.2, True), win(-2.3, 3.05, "win-wide", 1.5, 1.1, False), win(1.6, 3.05, "win-wide", 1.5, 1.1, True), ("door", 1.0, "door-cottage", dict(w=1.1, h=2.05, exit="to-jaffers"))],
          right=[win(.2, 3.05, "win-tall", .8, 1.15, True)], left=[win(.2, 1.0, "win-tall", .8, 1.2, True)])
    chimney(s, -3.1, 7.3, -3.2, 1.7, .9, .7)
    bracket_lantern(s, 2.05, 1.75, .42, power=80, glow=2.4, color=(.36, .55, 1.0))      # the constable's blue lamp
    drift(s, -2.3, .35, 3.4, 1.0, .3)
    fence(s, (-6.4, 1.2), (-4.3, 1.2)); 
    with s.props(): s.barrel(-3.7, .45, .28, .8, snow=True)

# ------------------------------------------------ the thatched cottage
with s.at(10.2, 0, -5.5):
    house(s, 6.6, 6, [(2.35, "plaster", True), (.55, "plaster", False)], pitch=52, cover="thatch", over=.55, gable=.4, thick=.34, snow=.7, h=6,
          front=[win(-1.8, .95, "win-wide", 1.5, 1.1, True), win(2.1, 1.0, "win-tall", .75, 1.1, False), ("door", .5, "door-green", dict(w=1.05, h=2.0))])
    chimney(s, 2.3, 6.0, -3, 1.5, .8, .7, "stone")
    drift(s, 2.1, .35, 2.4, .9, .26); drift(s, -2.0, .35, 2.2, .9, .2)

# ------------------------------------------------ up the lane, left side
with s.at(14.1, 0, -14.6, 90):
    house(s, 7.4, 6, [(2.4, "stone", False), (2.0, "plaster", True)], pitch=50, jetty=.3, h=6,
          front=[win(-2.1, .95, "win-wide", 1.5, 1.15, False), win(2.3, 1.0, "win-tall", .75, 1.15, True), win(-1.6, 2.85, "win-tall", .75, 1.05, True), win(1.7, 2.85, "win-tall", .75, 1.05), ("door", .5, "door-cottage", dict(w=1.05, h=2.0))],
          right=[win(0, 1.0, "win-wide", 1.4, 1.1, False)], left=[win(0, 1.0, "win-wide", 1.4, 1.1, True)])
    chimney(s, 2.8, 6.9, -3, 1.6, .8, .7); drift(s, -2.2, .3, 3, .8, .25)
with s.at(13.7, 0, -24.2, 90):
    house(s, 6.6, 5.6, [(2.5, "stone", False)], pitch=52, cover="thatch", thick=.32, over=.5, h=5,
          front=[win(-1.9, .95, "win-wide", 1.4, 1.1, True), win(2.0, 1.0, "win-tall", .75, 1.1), ("door", .3, "door-green", dict(w=1.05, h=2.0))])
    chimney(s, -2.2, 5.3, -2.8, 1.5, .8, .7, "stone")

# ------------------------------------------------ the clergyman's house, right of the lane
with s.at(24.6, 0, -13, -90):
    house(s, 11, 8, [(3.0, "brick", False), (2.7, "brick", False)], pitch=44, h=7,
          front=[win(-3.6, .9, "win-wide", 1.9, 1.5, True, power=34), win(3.4, .9, "win-wide", 1.9, 1.5, False), win(-3.6, 3.75, "win-tall", .9, 1.45), win(-1.2, 3.75, "win-tall", .9, 1.45, True), win(1.2, 3.75, "win-tall", .9, 1.45), win(3.6, 3.75, "win-tall", .9, 1.45),
                 ("door", 0, "door-green", dict(w=1.15, h=2.2, exit="to-study", mat="plaster"))], left=[win(0, 3.75, "win-tall", .9, 1.4, True)], right=[win(0, .95, "win-wide", 1.8, 1.4, True)])
    chimney(s, -4.6, 8.4, -4, 1.7, 1.0, .7); chimney(s, 4.6, 8.4, -4, 1.7, 1.0, .7, smoke=False)
    bracket_lantern(s, 1.25, 1.85, .4, power=90, glow=2.4)
    drift(s, -3.6, .35, 2.6, .9, .26); drift(s, 3.5, .35, 2.8, .9, .3)
stone_wall(s, (19.9, -2.2), (19.9, -11.7), 1.15); stone_wall(s, (19.9, -14.3), (19.9, -23.5), 1.15); stone_wall(s, (19.9, -2.2), (28, -2.2), 1.15); stone_wall(s, (19.9, -23.5), (28, -23.5), 1.15)
for z in (-11.6, -14.4):
    s.box(19.9, 0, z, .55, 1.75, .55, "ashlar", skip="u"); s.box(19.9, 1.75, z, .7, .12, .7, "ashlar"); s.snow_cap(19.9, 1.87, z, .6, .6, .16); s.block(19.9, z, .55, .55, h=2)
for x, z in ((21.4, -5), (22.5, -20.5), (21.2, -17.6)): drift(s, x, z, 2.2, 1.6, .5)

# ------------------------------------------------ the church
with s.at(17.2, 0, -40):
    tw, th = 5.4, 13.5
    for ry in (0, 90, 180, 270):
        with s.at(ry=ry):
            s.quad((-tw / 2, 0, tw / 2), (tw / 2, 0, tw / 2), (tw / 2, th, tw / 2), (-tw / 2, th, tw / 2), "ashlar")
            if ry != 180: s.picture("pic:win-church", 0, 9.2, tw / 2 + .05, 1.25, 2.3)
            for k in (-1, 1): s.box(k * tw / 2, 0, tw / 2, .9, 8.5, .9, "ashlar", skip="u", ry=45); s.box(k * tw / 2, 8.5, tw / 2, .7, 3.2, .7, "ashlar", skip="u", ry=45)
            for y in (4.6, 8.4, 12.6): s.box(0, y, tw / 2 + .06, tw + .3, .2, .18, "ashlar")
            for i in range(5): s.box(-tw / 2 + .5 + i * 1.1, th, tw / 2 - .1, .62, .75, .3, "ashlar", skip="u"); s.snow_cap(-tw / 2 + .5 + i * 1.1, th + .75, tw / 2 - .1, .62, .3, .12)
    s.box(0, th, 0, tw, .1, tw, "snow", skip="u")
    s.lathe(0, th + .1, 0, [(2.1, 0), (.02, 5.8)], 4, "slate", smooth=False); s.tube((0, th + 5.8, 0), (0, th + 7.1, 0), .05, mat="iron", seg=5); s.beam((-.35, th + 6.6, 0), (.35, th + 6.6, 0), .06, .06, "iron")
    # west door, in its arch
    s.picture("pic:win-church", 0, 5.2, tw / 2 + .06, 1.7, 3.0); s.picture("pic:door-inn", 0, .2, tw / 2 + .1, 1.7, 2.9); s.box(0, 0, tw / 2 + .5, 2.6, .2, 1.0, "ashlar")
    for k in (-1, 1): s.box(k * 1.02, .1, tw / 2 + .1, .3, 3.1, .3, "ashlar")
    s.box(0, 3.2, tw / 2 + .1, 2.4, .3, .34, "ashlar")
    with s.at(5.2, 0, -5.5, 90):
        with s.at(0, 0, 0): facade(s, 14, 0, 5, "ashlar")
        for x in (-4.5, -1.5, 1.5, 4.5): s.picture("pic:win-church", x, 1.3, .06, 1.4, 2.8); s.box(x + 1.5, 0, .3, .6, 4, .7, "ashlar", skip="u")
        roof(s, 14, 10.4, 5, 50, "slate", wall="ashlar", icicles=False)
    s.block(0, 0, 6, 6, h=9)
for x0, x1 in ((11.5, 15.3), (19.1, 26)): stone_wall(s, (x0, -31.6), (x1, -31.6), 1.1)
# lych gate
for x in (15.6, 18.8):
    for z in (-31.1, -32.3): post(s, x, 0, 2.3, .18, .18, z)
    s.block(x, -31.7, .3, 1.5, h=2.5); s.beam((x, 2.3, -30.9), (x, 2.3, -32.5), .18, .2)
with s.at(17.2, 0, -31.1): roof(s, 3.4, 1.2, 2.35, 48, "slate", over=.4, gable=.3, wall="timber", snow=.85)
lantern(s, 17.2, 2.2, -31.6, power=70, hang=.35, glow=2.2)
r = random.Random(4)
for i in range(14):
    x, z = r.choice([r.uniform(11.8, 14.6), r.uniform(20, 25)]), r.uniform(-36.5, -33.2); h = r.uniform(.6, 1.05)
    with s.at(x, -.05, z, r.uniform(-9, 9), r.uniform(-7, 4)): s.box(0, 0, 0, .58, h, .14, "ashlar", skip="u"); s.snow_cap(0, h, 0, .56, .14, .09, over=.02); drift(s, 0, .3, 1.0, .7, .14)
s.spot("church", (17.2, -29.4), (17.2, 8.2, -37.3))

# ------------------------------------------------ the near side: field wall, trees, signpost, well
stone_wall(s, (-27, 5.9), (-2.4, 5.9), .95); stone_wall(s, (.4, 5.9), (12.6, 5.9), .95); stone_wall(s, (16.4, 5.9), (27, 5.9), .95)
fence(s, (-2.3, 5.9), (.3, 5.9), 1.05, .2); fence(s, (12.7, 5.9), (16.3, 5.9), 1.05, .2)
stone_wall(s, (-24.5, 5.8), (-24.5, 1.8), 1.0); fence(s, (-24.5, 1.7), (-24.5, -2.6), 1.1, .2); stone_wall(s, (-24.5, -2.7), (-24.5, -6), 1.0)
with s.at(8.3, 0, 3.9):          # the well
    s.lathe(0, 0, 0, [(.82, 0), (.84, .75), (.62, .75), (.6, .1)], 16, "stone", smooth=False); s.lathe(0, .1, 0, [(.6, .28), (0, .28)][::-1], 12, "iron")
    with s.at(0, .75, 0): s.grid(lambda u, v: ((.62 + .24 * v) * math.cos(-u * math.tau), .1 * math.sin(math.pi * v), (.62 + .24 * v) * math.sin(-u * math.tau)), 20, 4, "snow", size=6)
    for k in (-.78, .78): post(s, k, 0, 2.05, .12, .12)
    s.tube((-.9, 1.55, 0), (.95, 1.55, 0), .07, seg=8); s.beam((.95, 1.55, 0), (.95, 1.25, .12), .04, .04, "iron")
    with s.at(0, 0, .45): roof(s, 1.7, .9, 2.05, 46, "slate", over=.22, gable=.12, thick=.06, snow=.9, wall="timber", icicles=False)
    s.round(0, 0, .95, 2)
lamp_post(s, -11.6, 3.7, power=170, glow=3.2); lamp_post(s, 13.4, 2.6, power=170, glow=3.2); lamp_post(s, 14.9, -19.2, power=140, glow=3.0)
with s.at(15.2, 0, 4.3):         # a finger post, its lettering worn away
    with s.props():
        post(s, 0, 0, 2.7, .14, .14)
        for y, ry in ((2.45, 12), (2.15, 96)):
            with s.at(0, y, 0, ry): s.box(.55, 0, .08, 1.1, .2, .045, "floor"); s.snow_cap(.55, .2, .08, 1.05, .05, .05, over=.01)
        s.snow_cap(0, 2.7, 0, .14, .14, .08, over=.02)
    s.round(0, 0, .16, 3); drift(s, 0, 0, 1.2, 1.2, .2)
cart(s, -12.7, -2.9, 74)
with s.props():
    s.barrel(-11.9, -4.25, .3, .85, snow=True)
    for i, (x, y) in enumerate(((0, 0), (.26, 0), (.52, 0), (.78, 0), (.13, .22), (.39, .22), (.65, .22), (.26, .44), (.52, .44))): s.tube((-13.9 + x + .1, .13 + y, -4.6), (-13.9 + x + .1, .13 + y, -5.3), .13, seg=8)
s.block(-13.4, -4.95, 1.1, .8, h=.8); s.snow_cap(-13.4, .6, -4.95, .7, .7, .14)
for x, z, w, h in ((-20.8, 4.7, 2.6, .5), (-5.5, 5.3, 4.5, .35), (4.0, 5.2, 4.0, .35), (11.5, 5.2, 2.6, .4), (-23.6, -4.6, 1.8, .6), (19.2, -27.5, 1.2, .4), (14.9, -10.2, 1.0, .5), (19.3, -8, .9, .3)): drift(s, x, z, w, 1.3, h)
# a snowman someone's children built
with s.at(3.6, 0, 4.55, 190):
    for y, rr in ((.36, .42), (.92, .3), (1.32, .21)):
        with s.props(): s.lathe(0, y - rr, 0, [(rr * math.sin(a), rr - rr * math.cos(a)) for a in (i / 16 * math.pi for i in range(17))], 30, "snow")
    with s.props(): s.tube((0, 1.33, .2), (0, 1.3, .46), .03, .004, 6, "brick"); s.beam((.25, 1.0, 0), (.75, 1.35, .05), .025, .025); s.beam((-.25, 1.0, 0), (-.72, 1.2, .1), .025, .025); s.lathe(0, 1.47, 0, [(.24, 0), (.24, .02), (.15, .03), (.14, .22), (0, .22)], 12, "iron")
    for k in (-.07, .07):
        with s.props(): s.lathe(k, 1.36, .185, [(0, 0), (.022, .02), (0, .04)], 6, "iron")
    s.round(0, 0, .42, 1.6)
# ------------------------------------------------ the land
ROAD = [(-34, .6), (-20, .3), (-6, .1), (6, .1), (13, -.6), (16.4, -4), (17, -12), (16.9, -22), (17.2, -31), (17.2, -37)]
def road(x, z):
    d = away(x, z, ROAD) + .45 * math.sin(x * .9 + z * .6) * .5; k = 1 - smoothstep(1.5, 2.7, d)
    t = 0
    for a, b, w in (((0, -3.9), (0, 0), .9), ((-16.6, -4.3), (-16.6, 0), .8), ((23.2, -13), (17, -13), .8), ((10.7, -4.6), (10.7, 0), .7), ((-6.4, -2), (-6.4, 0), .7), ((8, 3.2), (6, 0), .6), ((3.4, 3.8), (3, 0), .6), ((14.4, -14), (17, -14), .7)): t = max(t, 1 - smoothstep(w * .5, w * 1.6, away(x, z, [a, b])))
    # where the lane leaves the road, wheels turn both ways and only trodden snow is left
    corner = 1 - smoothstep(1.4, 3.4, math.hypot(x - 15.2, z + 2.9)); return max(k * (1 - .42 * corner), t * .5)
def height(x, z):
    out = max(0, z - 6.6, -26 - x, x - 29, -z - 46); hill = min(6.5, out * .16) + .55 * math.sin(x * .32) * smoothstep(1, 8, out)
    west = max(0, -6.5 - z) * smoothstep(-10, -14, x) * .06 if x < -8 else 0
    return hill + west + .03 * math.sin(x * 1.4) * math.sin(z * 1.7) * min(1, away(x, z, ROAD) * .3)
ground(s, -44, 44, -58, 30, road, height, 1.0, across=lambda x, z: x > 11 and z < -3)
for kind, x, z, h in (("tree-oak", -8.5, 9.2, 9), ("tree-oak2", 5.5, 9.4, 9), ("tree-fir", -15.5, 8.4, 7.5), ("tree-fir", -21.5, 9.8, 9), ("tree-oak2", 18.5, 9, 9), ("tree-fir", 11.2, 8.8, 7.2), ("tree-oak", -27.5, -3.5, 9), ("tree-fir", -22.7, -8.3, 8), ("tree-oak", 24.6, -4.8, 7), ("tree-fir", 23.3, -21.4, 6.6), ("tree-oak2", 22.4, -28.4, 8.5),
                   ("tree-fir", 10.4, -34, 8.6), ("tree-oak", 27, -36, 9.5), ("tree-fir", 8.5, -20, 8), ("tree-oak2", -12.6, -9.2, 8.5), ("tree-oak", -31, 7.5, 9), ("tree-fir", 25.5, 8.2, 8), ("tree-oak2", 30.5, 4, 9), ("tree-oak2", 12.4, -36.5, 8), ("tree-fir", -3, 12.5, 8), ("tree-fir", 1.5, 14, 9.5), ("tree-oak2", 33, -14, 9), ("tree-fir", 34, -9, 8)): tree(s, kind, x, z, h, y=height(x, z), block=False)
for x, k, ry in ((-9.4, 1.0, 180), (-8.6, .8, 180), (-21.2, 1.05, 180), (10.6, .95, 180), (24.0, 1.0, 180)): s.plant("ivy", x, -.05, 5.66, (k * 1.2, k * .62, 1.0), ry)
# last summer's grass stands through the snow: along the walls and fences, and thinly in the fields
s.data["snowy"] = True
def dry(x, z): return 0 if road(x, z) > .12 else .9 if 6.2 < z < 7.6 or 4.7 < z < 5.7 else .16 if z > 6.2 else .5 if z < -4.4 and away(x, z, ROAD) > 3 else .05
s.sow("dry", 1500, -27, 4.6, 27, 12, dry, (.45, 1.0), y=1.9); s.sow("dry", 700, -26, -42, 26, -4.4, dry, (.4, .95), y=1.2); s.sow("dry", 500, -40, 8, 40, 24, lambda x, z: .5, (.6, 1.2), y=9)
s.data["bounds"] = [(-23.9, 5.3), (19.3, 5.3), (19.3, -11.9), (23.4, -11.9), (23.4, -14.1), (19.3, -14.1), (19.3, -30.6), (14.6, -30.6), (14.6, -4.6), (-23.9, -4.4)]
s.start("start", .6, 3.4, (0, -5)); s.start("inn-bar", 0, -3.1, (0, 6)); s.start("study", 22.2, -13, (10, -13)); s.start("jaffers", -16.6, -3.2, (-16, 5))
s.data["sky"] = {"pic": "sky-village", "fog": [.21, .29, .45], "near": 14, "far": 74}
for x, z in ((-6, 2), (8, 0), (16, -10)): s.fx("snowfall", x, 0, z)

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    fast = "fast" in a
    build(s, 1024 if fast else 2048, 24 if fast else 220, sky=(.23, .32, .54), sky_power=.75, moon=dict(color=(.55, .7, 1), power=2.5, aim=(-.8, -.75, -.6), soft=3),
          weights=lambda c, m: .3 if c.z > 7 or c.z < -36 or abs(c.x) > 28 or c.y > 7 else .8 if m == "snow" and c.y < 1.6 and c.z > -12 else .55 if m == "snow" or c.z < -20 else 1.15 if m.startswith("mix:") else 1)
