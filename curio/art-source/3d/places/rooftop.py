"""Nani's tea stall on a rooftop in the rain, with the plan of the mansion pinned to a board and the city behind it."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bombay import *

s = Set("rooftop", 41); s.probe_step = .8
X0, X1, Z0, Z1, DROP = -7.2, 7.2, -4.6, 5.2, -15.0
s.group("bulbs", BULB, 1.15, .05); s.group("stove", FIRE, 1.0, .22); s.group("city", BULB, 1.0, 0)
s.grid(lambda u, v: (X0 + (X1 - X0) * u, 0, Z1 - (Z1 - Z0) * v), 34, 24, "mix:concrete|concrete|concrete~wet", uv=lambda u, v: (X0 + (X1 - X0) * u, -(Z1 - (Z1 - Z0) * v)), col=lambda u, v: max(0, min(1, .55 + .5 * math.sin(u * 9 + 1) * math.cos(v * 7 + u * 3) - .5 * smoothstep(2.6, 1.2, math.hypot((X0 + (X1 - X0) * u + 3.1) * .8, Z1 - (Z1 - Z0) * v + 2.5)))))
# the parapet, and the house under it
for a, b in (((X0, Z0), (X1, Z0)), ((X1, Z0), (X1, Z1)), ((X1, Z1), (X0, Z1)), ((X0, Z1), (X0, Z0))):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); ry = -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    with s.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, ry): s.box(0, DROP, 0, L + .22, -DROP + .55, .22, "stucco", skip="u"); s.box(0, .55, 0, L + .34, .07, .34, "concrete~wet")
    tube_rail(s, a, b, .5, .62, .2)
    s.block((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, abs(b[0] - a[0]) + .5, abs(b[1] - a[1]) + .5, h=1.1)

# ------------------------------------------------ the stall
SX, SZ = -3.2, -2.35
with s.at(SX, 0, SZ):
    s.box(0, 0, 0, 2.7, .84, .72, "timber"); s.box(0, .84, .02, 2.86, .05, .82, "floor")
    for i in range(22): s.tube((-1.3 + i * .124, .03, .385), (-1.3 + i * .124, .82, .385), .052, seg=8, mat="bamboo", caps="")
    s.block(0, 0, 2.9, .8, h=1.4)
    for x, z, h in ((-1.62, -1.35, 2.75), (1.62, -1.35, 2.7), (-1.62, .72, 2.35), (1.62, .72, 2.3)): s.tube((x, 0, z), (x, h, z), .05, .042, 8, "bamboo"); s.round(x, z, .1, 2.5)
    for a, b in (((-1.75, 2.36, .72), (1.75, 2.3, .72)), ((-1.75, 2.74, -1.35), (1.75, 2.68, -1.35)), ((-1.62, 2.7, -1.4), (-1.62, 2.34, .8)), ((1.62, 2.66, -1.4), (1.62, 2.28, .8))): s.tube(a, b, .034, seg=7, mat="bamboo")
    s.grid(lambda u, v: (-2.0 + 4.0 * u, 2.86 - .5 * (1 - v) - .14 * math.sin(u * math.pi * 3) ** 2 * (.4 + .6 * math.sin(v * math.pi)) - .1 * abs(u - .5) + .02 * math.sin(v * 19 + u * 11), 1.15 - 2.75 * v), 28, 16, "tarp~wind", col=lambda u, v: .6 * math.sin(u * math.pi * 3) ** 2 * math.sin(math.pi * v))
    s.grid(lambda u, v: (2.0 - 4.0 * u, 2.835 - .5 * (1 - v) - .14 * math.sin((1 - u) * math.pi * 3) ** 2 * (.4 + .6 * math.sin(v * math.pi)) - .1 * abs(u - .5) + .02 * math.sin(v * 19 + (1 - u) * 11), 1.15 - 2.75 * v), 20, 10, "tarp~wind", col=lambda u, v: .6 * math.sin((1 - u) * math.pi * 3) ** 2 * math.sin(math.pi * v))
    s.grid(lambda u, v: (-2.0 + 4.0 * u, 2.34 - .26 * (1 - v) - .1 * abs(u - .5) - .14 * math.sin(u * math.pi * 3) ** 2 * .4 - .05 * abs(math.sin(u * 14)) * (1 - v), 1.16 + .02 * math.sin(u * 31)), 40, 3, "tarp~wind", col=lambda u, v: .8 * (1 - v))
    s.quad((-1.58, .75, -1.3), (1.58, .75, -1.3), (1.58, 2.4, -1.3), (-1.58, 2.4, -1.3), "bamboo"); s.quad((1.58, .4, -1.36), (-1.58, .4, -1.36), (-1.58, 2.5, -1.36), (1.58, 2.5, -1.36), "bamboo"); s.block(0, -1.38, 3.3, .2, h=2.4)
    s.quad((-1.56, .5, .6), (-1.56, .5, -1.3), (-1.56, 1.75, -1.3), (-1.56, 1.75, .6), "bamboo"); s.quad((-1.6, .5, -1.3), (-1.6, .5, .6), (-1.6, 1.75, .6), (-1.6, 1.75, -1.3), "bamboo"); s.block(-1.62, -.35, .15, 2.1, h=2)
    P = wire(s, (-1.7, 2.3, .86), (1.7, 2.24, .86), .16)
    for i in range(6): p = P[int(1 + i * 1.6)]; bulb(s, p.x - s.w((0, 0, 0)).x, p.y - .11, p.z - SZ, "bulbs", 17, .8, .07)
    bulb(s, .15, 2.05, .1, "bulbs", 34, .7, .45); s.lamp(.5, 1.75, .3, BULB, 16, .2, group="bulbs")
    # what stands on it
    with s.props(): s.box(-.35, .89, .02, .46, .13, .34, "pewter"); s.lathe(-.35, 1.02, .02, [(.1, 0), (.12, .015), (.1, .03)], 12, "iron"); s.box(-.12, .94, .2, .03, .03, .03, "black")
    s.fx("fire", -.35, 1.0, .06, size=.17, group="stove"); s.lamp(-.35, 1.08, .3, FIRE, 7, .06, group="stove", glow=.55); kettle(s, -.35, 1.045, .02, 1.25, "pewter", 25); s.fx("steam", -.067, 1.265, -.112, size=.3)
    glasses(s, .12, .89, .2, 5); glasses(s, .16, .89, .05, 4, .2)
    with s.props():
        for i in range(7): s.lathe(-1.02, .89 + i * .016, .1, [(.06, 0), (.095, .014), (.09, .016), (0, .006)], 14, "enamel")
        s.lathe(-.82, .89, -.1, [(.07, 0), (.075, .16), (.05, .2), (.05, .22), (0, .22)], 12, "tan"); s.lathe(-1.18, .89, -.12, [(.06, 0), (.065, .14), (.045, .18), (0, .18)], 12, "red")
        s.box(1.0, .89, 0, .42, .24, .15, "oak"); s.box(1.0, .92, .076, .25, .17, .01, "tan"); s.box(1.12, 1.03, .08, .12, .05, .01, "glow"); s.lathe(1.14, .95, .08, [(.025, 0), (.02, .02), (0, .02)], 10, "brass"); s.tube((1.19, 1.13, -.05), (1.4, 1.62, -.08), .006, seg=5, mat="silver")
        s.box(.62, .89, -.12, .2, .12, .14, "yellow"); s.box(.62, .97, -.04, .14, .03, .02, "red")
    s.fx("glow", 1.12, 1.05, .12, size=.35, color=[1, .7, .3], group="bulbs"); heap(s, .72, .22, .3, .2, .03, "linen", y=.89)
    with s.props(): s.picture("pic:warrant", -1.0, 1.55, -1.28, .3, .42)
    s.spot("radio", (1.35, 1.25), (1.0, 1.05, .1)); s.spot("kettle", (-.45, 1.2), (-.35, 1.2, .1))
s.crate(-1.35, -.75, .55, .46, .5, ry=14); s.crate(-4.55, -.55, .6, .5, .55, ry=-9); s.crate(-5.6, -3.6, .7, .6, .6, ry=6); s.crate(-5.55, -3.6, .55, .4, .5, y=.6, ry=24)
with s.props(): s.lathe(-5.55, 1.0, -3.6, [(.1, 0), (.14, .2), (.15, .22), (.11, .2), (0, .19)], 12, "brick")
s.plant("areca", -5.55, .93, -3.6, .52)

# ------------------------------------------------ the plan
with s.at(1.75, 0, -2.75, -12):
    for x in (-1.0, 1.0): s.box(x, 0, -.03, .1, 2.35, .1, "timber"); s.beam((x, .04, -.6), (x, 1.5, -.08), .07, .07, "timber")
    s.picture("pic:plan-board", 0, .75, .03, 2.1, 2.1 / 1.246, 0); s.box(0, .75, 0, 2.1, 1.68, .055, "timber", skip="f"); s.block(0, -.2, 2.3, .8, h=2.4)
    with s.props(): s.beam((0, 2.4, -.02), (0, 2.62, .45), .03, .03, "iron"); s.lathe(0, 2.5, .45, [(.17, 0), (.05, .12), (.03, .16)], 14, "green")
    bulb(s, 0, 2.5, .45, "bulbs", 30, .8); s.spot("board", (0, 1.35), (0, 1.6, .05))

# ------------------------------------------------ the head of the stairs, tanks, washing
with s.at(5.0, 0, 3.15, -90):
    s.box(0, 0, -1.1, 2.3, 2.45, 2.2, "stucco", skip="u"); s.box(0, 2.45, -1.05, 2.7, .14, 2.6, "concrete~wet"); s.picture("pic:door-cottage", 0, .0, .02, 1.0, 2.05)
    for k in (-1, 1): s.box(k * .56, 0, .03, .12, 2.12, .1, "timber", skip="b")
    s.box(0, 2.05, .03, 1.24, .12, .12, "timber", skip="b"); cage(s, 0, 2.4, .02, "bulbs", 34, 1.0); s.block(0, -1.1, 2.4, 2.3, h=2.6); s.exit("down", (0, 1.0), (0, 1.3, .05))
for x, z in ((5.6, -3.3), (4.1, -3.55)):
    with s.props():
        for a in (-1, 1):
            for b in (-1, 1): s.beam((x + a * .4, 0, z + b * .4), (x + a * .4, .55, z + b * .4), .09, .09, "concrete")
    # riveted iron: five plates round, one and a half high, a lid like a flat cone, hoops, a ladder
    with s.at(x, 0, z, 200 if x > 5 else 172):
        s.box(0, .5, 0, 1.24, .08, 1.24, "concrete"); s.lathe(0, .58, 0, [(.597, 0), (.597, 1.16)], 24, "steelplate"); s.lathe(0, 1.74, 0, [(.597, 0), (.65, .0), (.655, .03), (.3, .13), (.17, .15), (.17, .2), (.185, .2), (.185, .235), (0, .245)], 24, "pewter")
        with s.props():
            for y in (.6, 1.33): s.lathe(0, y, 0, [(.597, 0), (.618, .004), (.618, .036), (.597, .04)], 24, "pewter")
            for k in (-1, 1): s.beam((k * .15, .06, .75), (k * .15, 1.86, .66), .03, .02, "iron")
            for i in range(6): s.tube((-.15, .3 + i * .28, .738 - i * .014), (.15, .3 + i * .28, .738 - i * .014), .011, seg=6, mat="iron", caps="")
    s.round(x, z, .68, 2)
pipe(s, [(5.6, .6, -2.6), (5.6, .12, -2.6), (6.9, .12, -2.6), (6.9, .12, 1.2)], .035, "iron")
wire(s, (-6.9, 2.05, 4.6), (-6.4, 2.1, -.6), .22, .01); s.tube((-6.9, 0, 4.6), (-6.9, 2.1, 4.6), .035, seg=7, mat="bamboo"); s.tube((-6.4, 0, -.6), (-6.4, 2.15, -.6), .035, seg=7, mat="bamboo")
for i, (z, w, h, m) in enumerate(((3.6, .8, 1.1, "linen"), (2.55, .7, .8, "orange"), (1.6, .75, 1.0, "linen"), (.6, .6, .75, "teal"))):
    x = -6.9 + (4.6 - z) / 5.2 * .5
    for k in (1, -1): s.grid(lambda u, v, x=x, z=z, w=w, h=h, k=k: (x + k * .012 + .05 * math.sin((u if k > 0 else 1 - u) * 8 + v * 3), 1.86 - h * (1 - v), z + (w / 2 - w * u) * k), 8, 6, m + "~wind", col=lambda u, v: 1 - v)
with s.props():                                                   # an aerial
    s.tube((5.6, 2.4, 3.4), (5.6, 4.6, 3.4), .02, seg=6, mat="silver")
    for i in range(5): s.beam((5.2 + .02 * i, 4.0 + i * .13, 3.4 - .5 + i * .06), (5.2 + .02 * i, 4.0 + i * .13, 3.4 + .5 - i * .06), .014, .014, "silver")
    s.beam((5.2, 3.95, 3.4), (5.6, 4.5, 3.4), .016, .016, "silver")

# ------------------------------------------------ the city below and around
for x, z, h, b, ry in ((-13, -15, 17, DROP, 14), (-3.5, -20, 16, DROP, 3), (6.5, -17, 19, DROP, -6), (15.5, -13, 21, DROP, -24), (-23, -9, 20, DROP, 48), (1.5, -31, 22, DROP, 0), (-15, -30, 23, DROP, 10), (16, -29, 24, DROP, -14), (24, -4, 18, DROP, -70), (-19, 6, 17, DROP, 96), (20, 9, 20, DROP, -110), (-8, 20, 18, DROP, 172), (8, 21, 20, DROP, 186)):
    flat_block(s, x, z, h, b, ry); a = math.radians(ry); s.lamp(x + math.sin(a) * 5, b + h * .55, z + math.cos(a) * 5, BULB, 260, kind="area", area=(6, 8), aim=(-math.sin(a), 0, -math.cos(a)), group="city")
s.quad((-60, DROP, 60), (60, DROP, 60), (60, DROP, -70), (-60, DROP, -70), "asphalt")
s.quad((-40, DROP + .02, -6.2), (40, DROP + .02, -6.2), (40, DROP + .02, -11.8), (-40, DROP + .02, -11.8), "asphalt~wet")
for x in (-12, -4, 4, 12): s.lamp(x, DROP + 5, -9, BULB, 420, .3, group="city", glow=0); s.fx("glow", x, DROP + 5, -9, size=2.4, color=[1, .6, .3], group="city"); s.tube((x, DROP, -9.4), (x, DROP + 5, -9), .07, seg=6, mat="iron")
with s.mover("car", -16, DROP + .02, -8.6, 90, ghost=True): car(s, False)
s.data["bounds"] = [(X0 + .25, Z1 - .25), (X1 - .25, Z1 - .25), (X1 - .25, Z0 + .25), (X0 + .25, Z0 + .25)]
s.spot("railing", (-.35, -3.75), (-.35, .5, -5.6))
s.person("nani", -2.62, -3.1, (-2.5, 0), talk=(-2.55, -1.15), pose="stand"); s.person("bunty", -1.15, -1.75, (-2.6, -.6), talk=(-1.9, -1.0), pose="lean")
s.start("start", 3.0, 3.0, (-2.6, -1.4)); s.fx("rain", 0, 0, 0)
s.data["sky"] = {"pic": "sky-bombay", "fog": [.055, .075, .125], "near": 16, "far": 80, "top": [.03, .045, .085]}; s.data["wet"] = .85
s.data["camera"] = {"dist": 3.3, "fov": 50, "pitch": .15}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 24 if fast else 160, sky=(.2, .3, .55), sky_power=.42, moon=dict(color=(.5, .66, 1), power=.5, aim=(.45, -1, .3), soft=8), weights=lambda c, m: .18 if c.y < -.5 or abs(c.x) > 8 or c.z < -6 or c.z > 6 else .7 if c.y > 2.2 else 1.2 if c.y < .05 else 1)
