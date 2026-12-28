"""The mansion gate in the rain: the guard's hut and the lock outside, the garden with its patrol and roses inside, the big house behind."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bombay import *

s = Set("gate", 57); s.probe_step = 1.0
s.group("lamps", BULB, 1.1, .03); s.group("screen", GREEN, 1.0, .06); s.group("house", BULB, 1.0, 0); s.group("alarm", RED, 0, .3)
X0, X1, ROAD, YARD = -9.5, 9.5, 6.6, -11.5        # the wall runs along z = 0; street in front, garden behind
GW = 1.9                                           # half the gateway

# ------------------------------------------------ the ground
def puddle(x, z): return max(0, min(1, .5 + .5 * math.sin(x * 1.1 + z * .7) * math.cos(z * 1.3 - x * .4)))
s.grid(lambda u, v: (-26 + 52 * u, 0, 12 - 9.4 * v), 60, 12, "mix:asphalt|asphalt|asphalt~wet", uv=lambda u, v: (-26 + 52 * u, -(12 - 9.4 * v)), col=lambda u, v: puddle(-26 + 52 * u, 12 - 9.4 * v))
s.quad((-60, -.04, 34), (60, -.04, 34), (60, -.04, -34), (-60, -.04, -34), "asphalt"); s.box(0, 0, 14.6, 92, .14, 5.2, "concrete~wet", skip="ub"); s.box(0, 0, 11.93, 92, .17, .16, "concrete~wet", skip="u")
s.box(0, 0, 1.45, 52, .12, 2.3, "concrete~wet", skip="ub"); s.data["levels"] = [[-26, .3, 26, 2.6, .12, .12, "z"]]
def path(x, z): return 1 - smoothstep(1.25, 1.9, abs(x - 1.1 * math.sin((z + 1) * .16)))
s.grid(lambda u, v: (X0 - 6 + (X1 - X0 + 12) * u, .0, .3 - 14 * v), 46, 28, "mix:turf|mud|concrete~wet", uv=lambda u, v: (X0 - 6 + (X1 - X0 + 12) * u, -(.3 - 14 * v)), col=lambda u, v: max(path(X0 - 6 + (X1 - X0 + 12) * u, .3 - 14 * v), .3 * puddle(X0 - 6 + (X1 - X0 + 12) * u, .3 - 14 * v)))

# ------------------------------------------------ the wall and its gate
def run(a, b, h=2.55):
    s.box((a + b) / 2, 0, 0, b - a, h, .34, "stucco", skip="u"); s.box((a + b) / 2, h, 0, b - a + .02, .1, .5, "concrete~wet"); s.box((a + b) / 2, 0, 0, b - a, .34, .42, "concrete", skip="u"); s.block((a + b) / 2, 0, b - a, .5, h=2.6)
    with s.props():
        for i in range(int((b - a) / .34)): x = a + .17 + i * .34; s.beam((x, h + .1, 0), (x, h + .42, 0), .02, .02, "iron", ends=False)
        s.beam((a, h + .3, 0), (b, h + .3, 0), .02, .02, "iron")
run(-26, -GW - .5); run(GW + .5, 26)
for x in (-GW - .28, GW + .28):
    s.box(x, 0, 0, .62, 3.0, .62, "stucco", skip="u"); s.box(x, 3.0, 0, .8, .12, .8, "concrete~wet"); s.box(x, 0, 0, .72, .45, .72, "concrete", skip="u"); s.box(x, 2.55, 0, .68, .08, .68, "concrete"); s.block(x, 0, .7, .75, h=3.2)
    with s.props(): s.lathe(x, 3.12, 0, [(.10, 0), (.06, .04), (.055, .13), (.09, .145)], 16, "ironwork"); s.lathe(x, 3.12, 0, [(.09, .145)] + [(.20 * math.cos(a), .34 + .20 * math.sin(a)) for a in [math.radians(-66 + 12 * k) for k in range(13)]] + [(0, .54)], 24, "glow")
    s.lamp(x, 3.42, .35, BULB, 110, .16, group="lamps", glow=2.3); s.lamp(x, 3.42, -.35, BULB, 60, .16, group="lamps")
for side in (-1, 1):
    with s.mover(f"leaf-{'l' if side < 0 else 'r'}", side * GW, 0.02, 0, 0, w=GW):
        fronts.gate_leaf(s, GW - .02, 2.9, -side)
s.block(0, 0, GW * 2, .3, h=1.2)
# the lock beside the gate, and the camera that watches it
with s.at(GW + 1.45, .12, .17): s.box(0, .85, .0, .62, .82, .07, "steel"); screen(s, 0, 1.3, .035, .5, "screen", 9)
s.spot("lock", (GW + 1.45, 1.15), (GW + 1.45, 1.42, .28)); s.spot("camscreen", (GW + 1.45, 1.15), (GW + 1.45, 1.42, .28))
with s.props(): s.tube((5.6, .12, .55), (5.6, 4.0, .55), .055, .045, 8, "iron")
spycam(s, 5.45, 4.0, .75, -32, 30, None); s.lamp(5.6, 3.6, 1.0, RED, 40, .1, group="alarm", glow=1.4); s.round(5.6, .55, .15, 3)
def bg(x, z, w, top=3.32): s.plant("boug", x, top, z, w / 2.6, 0)
for x, w in ((-3.5, 2.2), (-7.6, 2.8), (7.9, 2.7), (11, 2.4), (-12, 2.4)): bg(x, .22, w)

# ------------------------------------------------ the guard's hut
with s.at(-4.7, .12, 1.35, 0):
    W, D, H = 1.7, 1.5, 2.3
    s.wall((-W / 2, D / 2), (W / 2, D / 2), 0, H, "timber", .07, holes=[(.95, .02, 1.6, 2.0)], reveal="oak", back="panel"); s.wall((W / 2, D / 2), (W / 2, -D / 2), 0, H, "timber", .07, holes=[(.35, 1.0, 1.15, 1.75)], reveal="oak", back="panel"); s.wall((W / 2, -D / 2), (-W / 2, -D / 2), 0, H, "timber", .07, back="panel"); s.wall((-W / 2, -D / 2), (-W / 2, D / 2), 0, H, "timber", .07, back="panel")
    s.face([(-1.15, H - .06, 1.15), (1.15, H - .06, 1.15), (1.15, H + .42, -1.0), (-1.15, H + .42, -1.0)], "tin"); s.face([(1.15, H - .08, 1.15), (-1.15, H - .08, 1.15), (-1.15, H + .4, -1.0), (1.15, H + .4, -1.0)], "timber"); s.box(0, H - .09, 1.15, 2.32, .06, .05, "timber")
    bulb(s, 0, 1.95, 0, "lamps", 32, .9, .35); s.block(0, 0, W + .1, D + .1, h=2.4)
    with s.props():
        s.box(-.3, .72, -.4, .9, .04, .45, "oak"); s.lathe(-.1, .76, -.4, [(.03, 0), (.035, .09), (0, .09)], 8, "glass"); s.box(-.45, .76, -.4, .24, .14, .16, "red"); s.tube((1.0, 0, .55), (1.12, 1.0, .72), .03, .012, 7, "black"); s.lathe(1.0, .02, .55, [(.0, 0), (.055, .1), (.075, .5), (.03, .72)], 9, "ink")
    with s.at(.25, .02, .05): stool(s, 0, 0, .46, .16, block=False)
s.spot("hut", (-3.3, 2.15), (-4.7, 1.35, 2.0))

# ------------------------------------------------ the garden
def bed_(x, z, w, d, ry=0, h=.75):
    with s.at(x, 0, z, ry):
        s.box(0, 0, 0, w + .2, .14, d + .2, "brick"); soft(s, 0, .05, 0, w * .84, h * .82, d * .72, "leaves", 5, nu=24, nv=8); s.plant("bed", 0, .05, 0, (w / 2.3, h / .75, d), s.rng.choice((0, 180)))
        with s.props():
            for i in range(int(w * d * 6)): a, b = s.rng.uniform(-.46, .46) * w, s.rng.uniform(-.44, .44) * d; e = (1 - abs(a / w * 2) ** 5) * (1 - abs(b / d * 2) ** 5); s.lathe(a, .05 + h * (.5 + .5 * max(0, e) ** .2) - .03, b, [(0, 0), (.055, .025), (.06, .06), (.03, .085), (0, .09)], 7, s.rng.choice(["red", "red", "pink", "maroon"]))
        s.block(0, 0, w + .1, d + .1, h=h)
bed_(3.6, -2.35, 2.4, .95, 4); bed_(-3.7, -3.1, 2.2, 1.0, -5); bed_(4.2, -6.1, 2.2, 1.0, 8); bed_(-4.4, -7.0, 2.4, 1.0, -4)
tree(s, "tree-rain", -7.4, -5.0, 7.6); tree(s, "tree-palm", 7.3, -4.0, 7.2); tree(s, "tree-palm", 8.2, -8.4, 8); tree(s, "tree-palm", -8.6, -9.6, 7.4); tree(s, "tree-rain", 13.5, -7, 8.5, block=False); tree(s, "tree-rain", -14.5, -8, 8.5, block=False)
def lawn(x, z): return (1 - path(x, z)) * (.95 if z > -1.4 or abs(x) > 5.4 else .6)
s.sow("grass", 1500, X0 - 1, -13, X1 + 1, -.35, lawn, (.45, 1.05), y=.2); s.sow("weed", 170, X0 - 1, -12, X1 + 1, -.35, lambda x, z: .6 * lawn(x, z), (.6, 1.25), y=.2); s.sow("weed", 60, -15, .25, 15, .5, lambda x, z: .7 if abs(x) > GW + 1 else 0, (.4, .9), y=.3)
s.sow("litter", 420, X0, -13, X1, 4.5, lambda x, z: .9 if abs(x) > 3 else .45, (.6, 1.2), y=.2)
with s.at(0.9, 0, -5.4):                          # a dry fountain
    s.lathe(0, 0, 0, [(1.05, 0), (1.08, .4), (.98, .44), (.94, .3), (0, .3)], 22, "concrete"); s.lathe(0, .3, 0, [(.2, 0), (.13, .2), (.11, .55), (.4, .72), (.42, .78), (.1, .76), (.08, 1.0), (.2, 1.1), (0, 1.12)], 16, "concrete"); s.round(0, 0, 1.12, 1.2)
for x, z in ((-2.35, -5.4), (3.0, -8.6)):
    with s.props(): s.lathe(x, 0, z, [(.12, 0), (.1, .1), (.045, .16), (.04, 1.0), (.09, 1.04), (.11, 1.3), (.04, 1.4), (0, 1.41)], 9, "iron")
    s.lamp(x, 1.24, z, BULB, 46, .1, group="lamps", glow=1.2); s.round(x, z, .16, 1.4)

# ------------------------------------------------ the mansion
HZ = -12.2
with s.at(0, 0, HZ):
    s.box(0, 0, -3, 17, 9.2, 6, "stucco", skip="u"); s.box(0, 9.2, -2.9, 17.6, .3, 6.4, "concrete~wet"); s.block(0, -2.5, 17.4, 6, h=9)
    for y in (4.35, 4.6, 8.7): s.box(0, y, .1, 17.1, .1, .22, "teal")
    for side in (-1, 1): s.lathe(side * 8.0, 0, -.6, [(1.35, 0), (1.35, 9.6), (1.5, 9.62), (1.5, 9.85), (0, 9.95)], 20, "stucco")
    s.box(0, 0, .75, 5.2, .32, 1.7, "concrete~wet", skip="u"); s.box(0, 3.5, .85, 5.4, .28, 2.0, "stucco"); s.box(0, 3.78, .85, 5.6, .08, 2.2, "teal")
    for x in (-2.3, 2.3): s.lathe(x, .32, 1.5, [(.22, 0), (.17, .1), (.16, 3.0), (.22, 3.18)], 14, "stucco")
    s.picture("pic:door-teak", 0, .32, .04, 1.75, 2.75); s.lamp(0, 3.2, .9, BULB, 90, .15, group="house", glow=1.5)
    for x in (-6.2, -4.2, 4.2, 6.2):
        lit = x in (-4.2, 6.2)
        s.picture("pic:win-arch", x, 1.1, .04, 1.3, 2.15); s.picture("pic:win-arch", x, 5.35, .04, 1.3, 2.15)
        s.lamp(x, 2.4, .7, NIGHT if not lit else BULB, 14 if not lit else 40, kind="area", area=(1.2, 1.8), aim=(0, -.3, 1), group="house" if lit else None)
    s.picture("pic:win-arch", 0, 5.0, .04, 1.9, 3.1)
    s.spot("side-door", (6.9, 1.7), (5.2, 1.4, .1))
s.exit("to-hall", (0, -9.6), (0, 1.5, HZ + .1))

for side in (-1, 1): s.box(side * 15.4, 0, -6.2, .34, 3.2, 12.4, "stucco", skip="u"); s.box(side * 15.4, 3.2, -6.2, .5, .1, 12.4, "concrete~wet"); s.box(side * 12.6, 0, -12.6, 6.0, 3.2, .34, "stucco", skip="u"); s.box(side * 12.6, 3.2, -12.6, 6.0, .1, .5, "concrete~wet")
for x, z, h, ry in ((-30, 4, 13, 72), (31, 3, 14, -74), (-24, -20, 15, 20), (25, -21, 16, -20)): flat_block(s, x, z, h, 0, ry)
# ------------------------------------------------ across the road
for i, (x, h) in enumerate(((-19, 11), (-10, 13), (0, 11.5), (10, 13.5), (19.5, 12))): flat_block(s, x, 15.5 + (i % 2) * .6, h, .1, 180)
for x in (-11, 4.5):
    with s.props(): s.tube((x, 0, 9.6), (x, 5.6, 9.6), .07, .05, 8, "iron"); s.beam((x, 5.5, 9.6), (x, 5.8, 8.3), .05, .05, "iron"); s.box(x, 5.66, 8.2, .22, .12, .5, "iron")
    s.lamp(x, 5.55, 8.2, BULB, 260, .2, kind="spot", area=125, group="lamps"); s.fx("glow", x, 5.6, 8.2, size=2.2, color=[1, .62, .3], group="lamps")
with s.mover("car", -22, .02, 8.2, 90, ghost=True): car(s, False)
s.data["bounds"] = [(-8.4, 5.6), (8.4, 5.6), (8.4, YARD), (-8.4, YARD)]
s.person("nani", 1.1, 2.1, (3.2, .5), talk=(.4, 2.9)); s.person("bunty", -2.7, 1.9, (-4.7, 1.3), talk=(-1.9, 2.5), pose="lean"); s.person("guard", 1.6, -8.9, (0, -6))
s.start("start", -.5, 4.6, (0, 0)); s.start("inside", 0, -1.25, (0, -8)); s.fx("rain", 0, 0, 0)
s.data["patrol"] = [[-2.0, -9.6], [-2.2, -4.2], [2.6, -4.0], [2.9, -7.4], [1.8, -9.8]]
s.data["sky"] = {"pic": "sky-bombay", "fog": [.05, .07, .12], "near": 13, "far": 62, "top": [.03, .045, .085]}; s.data["wet"] = .9
s.data["camera"] = {"dist": 3.4, "fov": 52, "pitch": .12}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 2048, 24 if fast else 170, sky=(.2, .3, .55), sky_power=.42, moon=dict(color=(.5, .66, 1), power=.5, aim=(-.4, -1, -.35), soft=8), weights=lambda c, m: .2 if c.z > 9 or abs(c.x) > 11 or c.y > 5 else .5 if c.z < -12 or c.y > 3 else 1.15 if m.startswith("mix:") else 1)
