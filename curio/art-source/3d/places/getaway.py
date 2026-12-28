"""Dawn on the street behind the mansion: the servants' gate, a tea kiosk, shutters still down, and the cousin's taxi."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bombay import *

s = Set("getaway", 101); s.probe_step = 1.1
SUN = (1, .62, .34)
s.group("kiosk", BULB, .9, .05); s.group("street", BULB, .7, 0)
BK, KB, FK = -5.2, -2.5, 5.6                        # house fronts, kerb, far kerb
def low(x): return -2.7 * smoothstep(13.5, 33, x)       # the street runs down to the sea
s.grid(lambda u, v: (-32 + 66 * u, low(-32 + 66 * u), FK - (FK - KB) * v), 70, 11, "mix:asphalt|asphalt|asphalt~wet", uv=lambda u, v: (-32 + 66 * u, -(FK - (FK - KB) * v)), col=lambda u, v: max(0, min(1, .55 + .5 * math.sin(u * 60) * math.cos(v * 6 + u * 14))))
for z0, z1, k in ((KB, BK, KB), (FK + 3.4, FK, FK)):
    s.box(-9.25, 0, (z0 + z1) / 2, 45.5, .13, abs(z0 - z1), "concrete~wet", skip="uR")
    s.grid(lambda u, v: (13.5 + 20.5 * u, .13 + low(13.5 + 20.5 * u), z0 + (z1 - z0) * v), 14, 1, "concrete~wet"); s.grid((lambda u, v: (13.5 + 20.5 * u, .13 * v + low(13.5 + 20.5 * u), KB)) if k == KB else (lambda u, v: (34 - 20.5 * u, .13 * v + low(34 - 20.5 * u), FK)), 14, 1, "concrete~wet")
s.quad((-34, -.01, BK), (13.5, -.01, BK), (13.5, -.01, -24), (-34, -.01, -24), "mud"); s.quad((-40, -.03, 40), (13.5, -.03, 40), (13.5, -.03, -24), (-40, -.03, -24), "asphalt"); s.quad((13.5, -2.72, 40), (38, -2.72, 40), (38, -2.72, -40), (13.5, -2.72, -40), "asphalt")
s.data["levels"] = [[-32, BK, 32, KB, .13, .13, "z"]]
# ------------------------------------------------ the mansion's back wall and the servants' gate
def wall_(a, b): s.box((a + b) / 2, 0, BK - .2, b - a, 2.9, .4, "stucco", skip="u"); s.box((a + b) / 2, 2.9, BK - .2, b - a, .12, .56, "concrete"); s.block((a + b) / 2, BK - .2, b - a, .5)
wall_(-32, -9.3); wall_(-7.3, -2.6)
for x in (-9.45, -7.15): s.box(x, 0, BK - .15, .5, 3.3, .6, "stucco", skip="u"); s.box(x, 3.3, BK - .15, .64, .12, .74, "concrete")
with s.mover("back-gate", -9.2, .13, BK - .15, 0, w=1.8):
    fronts.gate_leaf(s, 1.78, 2.6, 1)
s.block(-8.3, BK - .2, 2, .4); s.exit("gate", (-8.3, BK + 1.1), (-8.3, 1.5, BK))
s.box(-10, 0, -18, 26, 11, 9, "stucco", skip="u")
for x in (-19, -15.5, -12, -8.5, -5, -1.5): s.picture("pic:win-slats", x, 4.8, -13.44, 1.9, 2.57)
for k, x, z, h in (("tree-rain", -13.5, -8.6, 8), ("tree-palm", -5.0, -8.0, 8.5), ("tree-palm", -21, -9, 9), ("tree-rain", -26, -9, 9)): tree(s, k, x, z, h, block=False)
for x, w in ((-11.6, 2.3), (-4.6, 2.6), (-17, 2.6)): s.plant("boug", x, 3.12, BK + .03, w / 2.6, 0)
# ------------------------------------------------ the shops, shutters down
for i, (x0, w, m) in enumerate(((-2.6, 7.2, "stucco"), (4.6, 7.6, "plaster"), (12.2, 8.0, "stucco"), (20.2, 11.8, "plaster"))):
    with s.at(x0 + w / 2, low(x0 + .6), BK):
        s.box(0, -3, -4, w - .02, 3.05, 8.06, "concrete", skip="ut"); s.box(0, 0, -4, w - .02, 9.4 + (i % 2) * 1.2, 8, m, skip="u"); s.box(0, 3.35, .5, w, .14, 1.2, "tin"); s.box(0, 4.4, .06, w, .16, .2, "concrete"); s.box(0, 9.3 + (i % 2) * 1.2, .1, w + .1, .25, .4, "concrete"); s.block(0, -1, w, 2)
        k = max(1, round(w / 3.6))
        for j in range(k): x = -w / 2 + (j + .5) * w / k; s.picture("pic:shutter", x, .13, .06, 2.9, 2.68); s.box(x, .13, .03, 3.0, 2.75, .05, "iron")
        for j in range(k): s.picture("pic:win-slats", -w / 2 + (j + .5) * w / k, 5.0, .1, 1.75, 2.36)
# ------------------------------------------------ the tea kiosk
with s.at(3.0, .13, -4.15):
    s.box(0, 0, 0, 2.2, .95, .8, "teal"); s.box(0, .95, .03, 2.34, .05, .92, "floor"); s.block(0, 0, 2.3, .9, h=1.4)
    for x, z in ((-1.08, -.4), (1.08, -.4), (-1.08, .42), (1.08, .42)): s.beam((x, 0, z), (x, 2.35, z), .07, .07, "timber")
    s.quad((-1.05, 1.0, -.38), (1.05, 1.0, -.38), (1.05, 2.3, -.38), (-1.05, 2.3, -.38), "panel"); s.box(0, 1.6, -.26, 2.0, .035, .24, "timber")
    s.grid(lambda u, v: (-1.35 + 2.7 * u, 2.3 + .28 * v - .04 * math.sin(u * math.pi * 4) ** 2, .95 - 1.5 * v), 18, 6, "tarp~wind", col=lambda u, v: .5 * math.sin(u * math.pi * 4) ** 2 * math.sin(math.pi * (v * .5 + .5)) + .35 * (1 - v) * math.sin(math.pi * u)); s.grid(lambda u, v: (1.35 - 2.7 * u, 2.28 + .28 * v - .04 * math.sin(u * math.pi * 4) ** 2, .95 - 1.5 * v), 18, 6, "tarp~wind", col=lambda u, v: .5 * math.sin(u * math.pi * 4) ** 2 * math.sin(math.pi * (v * .5 + .5)) + .35 * (1 - v) * math.sin(math.pi * u))
    for i in range(6): s.lathe(-.8 + i * .3, 1.635, -.26, [(.07, 0), (.075, .17), (.055, .2), (.055, .22), (0, .22)], 10, ["amber", "red", "tan", "yellow", "tan", "maroon"][i])
    with s.props(): s.box(-.55, 1.0, .02, .44, .13, .34, "pewter"); s.lathe(-.55, 1.13, .02, [(.1, 0), (.12, .015), (.1, .03)], 12, "iron")
    kettle(s, -.55, 1.15, .02, 1.25, "copper", 20); s.fx("steam", -.256, 1.37, -.087, size=.3); s.fx("fire", -.55, 1.1, .06, size=.15, group="kiosk"); glasses(s, .0, 1.0, .2, 6); glasses(s, .05, 1.0, .04, 5)
    bulb(s, .3, 2.0, .3, "kiosk", 34, 1.0, .3); s.spot("kiosk", (-.2, 1.35), (-.4, 1.3, .1))
    s.box(1.55, 0, .3, .06, 1.75, .06, "timber"); s.box(1.55, 1.0, .35, .72, .9, .04, "timber"); s.box(1.55, 1.05, .375, .62, .8, .01, "cream")
    with s.props():
        for i in range(5): s.box(1.45, 1.68 - i * .13, .385, .3, .025, .004, "ink"); s.box(1.75, 1.68 - i * .13, .385, .1, .035, .004, "red")
    s.round(1.55, .3, .3, 1.8); s.spot("fares", (1.55, 1.45), (1.55, 1.45, .4))
for x, z in ((.9, -3.4), (5.6, -3.2)):
    with s.at(x, .13, z): stool(s, 0, 0, .45, .17)
# ------------------------------------------------ the milkman's bicycle against a post
with s.at(-3.6, .13, -3.3, 82), s.props():
    cycle(s)
    for k in (-1, 1): s.lathe(k * .24, .28, -.6, [(.13, 0), (.14, .03), (.14, .3), (.08, .4), (.08, .46), (.1, .47), (.1, .5), (0, .52)], 14, "silver")
    s.block(0, 0, .6, 1.8, h=1.2)
s.spot("bicycle", (-3.5, -1.95), (-3.6, .75, -3.3))
with s.props(): s.tube((-4.7, .13, -3.0), (-4.7, 6.4, -3.0), .08, .055, 8, "iron"); s.beam((-5.5, 6.1, -3.0), (-3.9, 6.1, -3.0), .06, .06, "iron"); s.tube((9.5, .13, -3.0), (9.5, 6.4, -3.0), .08, .055, 8, "iron"); s.beam((8.7, 6.1, -3.0), (10.3, 6.1, -3.0), .06, .06, "iron"); s.beam((9.5, 5.4, -3), (9.5, 5.7, -1.6), .05, .05, "iron"); s.box(9.5, 5.55, -1.5, .2, .12, .46, "iron")
s.lamp(9.5, 5.45, -1.5, BULB, 120, .2, kind="spot", area=120, group="street", glow=1.6); s.round(-4.7, -3.0, .14, 3); s.round(9.5, -3.0, .14, 3)
for dx in (-.6, .6):
    wire(s, (-4.7 + dx, 6.15, -3), (9.5 + dx, 6.15, -3), .7, .01, 16); wire(s, (-4.7 + dx, 6.15, -3), (-24 + dx, 6.2, -3), .8, .01, 14); wire(s, (9.5 + dx, 6.15, -3), (27 + dx, 6.2, -3), .8, .01, 14)
with s.props():                                     # crows waking up
    for i, t in enumerate((.2, .27, .31, .55, .6)): x = -5.3 + 14.2 * t; y = 6.15 - 2.8 * t * (1 - t); s.lathe(x, y + .02, -3, [(0, 0), (.05, .05), (.055, .12), (.03, .18), (.035, .22), (0, .26)], 7, "black"); s.beam((x, y + .08, -3), (x + (.16 if i % 2 else -.16), y + .0, -3), .05, .02, "black")
# ------------------------------------------------ the taxi, and the far side
with s.mover("taxi", .6, 0, -.9, 90, ghost=True): saloon(s, True, wheels=False)
for i, (a, k) in enumerate((a, k) for a in AXLES for k in (1, -1)):                # its wheels, each on a pivot of its own, so that they turn
    with s.at(.6, 0, -.9, 90), s.mover(f"taxi-w{i}", k * .705, TYRE, a, 0, ghost=True), s.mirror(k < 0): wheel(s)
s.block(.6, -.9, 4.3, 1.75, h=1.4); s.spot("taxi", (-.4, .65), (0, 1.0, -.1)); s.spot("driver", (1.5, .65), (1.3, 1.05, -.1))
for i, (x, n) in enumerate(((-24, "arcade"), (-13.6, "flats"), (-3.6, "arcade"), (7.4, "arcade"), (17.6, "flats"), (27.5, "arcade"))): flat_block(s, x, FK + 3.0 + (.3 if n == "flats" else 0), 11.6 if n == "arcade" else 12.6, .1 + low(x - 4.6), 180, n, 10.45 if n == "arcade" else 9.8); s.box(x, low(x - 4.6) - 3, FK + 5.6, 10.3, 3.1, 5.4, "concrete", skip="u")
tree(s, "tree-rain", -9.2, FK + 1.4, 7.5); tree(s, "tree-rain", 13, FK + 1.4, 7); tree(s, "tree-palm", 2.2, FK + 1.6, 8)
flat_block(s, -33, 1.5, 15, 0, 90, "flats"); flat_block(s, -30, 10, 14, 0, 90, "arcade", 12)
# ------------------------------------------------ where the street ends: the sea, and the sun coming up over it
SEA = low(40)
s.box(37.6, SEA - 1.2, 2, .8, 1.9, 90, "concrete", skip="b"); s.box(37.6, SEA + .7, 2, 1.1, .12, 90, "concrete", skip="b"); s.box(35.4, SEA, 2, 3.6, .12, 90, "paving", skip="b")
for z in (-9, -1.6, 6.2, 15): s.tube((36.6, SEA + .1, z), (36.6, SEA + 5.4, z), .075, .05, 8, "iron"); s.beam((36.6, SEA + 5.35, z), (35.5, SEA + 5.5, z), .05, .05, "iron")
for z, h in ((-4.6, 8.4), (3.4, 9.2), (10.4, 8.2), (-13, 9)): tree(s, "tree-palm", 34.8, z, h, y=SEA + .12, block=False)
for x, z, k in ((66, -7, 1.0), (84, 6.5, 1.3), (110, -1.5, 1.1)):              # fishing boats going out
    with s.at(x, -3.4, z, 70 + k * 20, s=k):
        s.grid(lambda u, v: ((u - .5) * 7, .25 + .9 * abs(u - .5) ** 2 * 4 + .9 * v, (v - .0) * 1.1 * math.sqrt(max(0, 1 - (2 * u - 1) ** 2)) * (1 if True else 1)), 10, 2, "timber"); s.grid(lambda u, v: ((.5 - u) * 7, .25 + .9 * abs(u - .5) ** 2 * 4 + .9 * v, -(v - .0) * 1.1 * math.sqrt(max(0, 1 - (2 * u - 1) ** 2))), 10, 2, "timber")
        s.tube((.3, .4, 0), (.1, 6.4, 0), .07, .04, 6, "timber"); s.beam((-2.2, 2.0, 0), (2.6, 6.9, 0), .05, .05, "timber")
        for q in (1, -1): s.face([(-2.1, 2.0, .03 * q), (1.9, 2.3, .03 * q), (2.5, 6.8, .03 * q)][::q], "canvas")
s.sow("weed", 90, -20, BK + .02, 20, BK + .3, lambda x, z: .5, (.4, .9), y=.3); s.sow("grass", 60, -20, BK + .02, 20, BK + .22, lambda x, z: .5, (.3, .6), y=.3); s.sow("litter", 260, -16, BK, 16, FK + 1.6, lambda x, z: .9 if z < KB or z > FK - .8 else .25, (.6, 1.15), y=.3)
s.data["bounds"] = [(-13, FK - .4), (13, FK - .4), (13, BK + .2), (-13, BK + .2)]
s.person("nani", 1.7, -2.95, (.6, -1), talk=(2.5, -2.2)); s.person("bunty", -1.7, -3.2, (.2, -1.4), talk=(-1.6, -2.1), pose="lean")
s.start("start", -8.2, -3.6, (0, -1.6)); s.fx("dust", 0, 0, 0); s.data["wet"] = .55
s.data["sky"] = {"pic": "sky-dawn", "fog": [.52, .40, .36], "near": 14, "far": 78, "top": [.30, .30, .42]}; s.data["camera"] = {"dist": 3.5, "fov": 52, "pitch": .1}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1792, 24 if fast else 160, sky=(.62, .52, .56), sky_power=1.4, moon=dict(color=SUN, power=3.0, aim=(-1, -.30, -.32), soft=3), weights=lambda c, m: .2 if c.z > 8 or abs(c.x) > 15 or c.y > 6 or c.z < -8 else .5 if c.y > 3.5 else 1.1 if m.startswith("mix:") else 1)
