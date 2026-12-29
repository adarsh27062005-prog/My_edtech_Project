"""The long gallery: three teak doors, each behind two beams, and a marble floor laid out like graph paper."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bombay import *

s = Set("hall", 63); W, D, H, CEIL = 17.0, 8.6, 4.3, 3.6
s.group("lamps", BULB, 1.0, .03); s.group("alarm", RED, 0, .3); s.group("a", RED, 1, .06); s.group("b", RED, 1, .06); s.group("c", RED, 1, .06)
DOORS = (("a", -5.6), ("b", 0.0), ("c", 5.6))
shell(s, W, D, H, "plaster", "marble", "plaster", dado=("panel", 1.05), cornice="walnut", holes={"left": [(-2.6, 1.0, -1.2, 3.35), (1.2, 1.0, 2.6, 3.35)], "front": [(-6.4, 1.0, -5.0, 3.35), (-2.4, 1.0, -1.0, 3.35), (1.6, 1.0, 3.0, 3.35)]}, beams=(-2.8, 2.8), gaps={"back": [(-6.68, -4.52), (-1.08, 1.08), (4.52, 6.68)], "front": [(5.8, 7.4)], "right": [(-2.05, -.35)]})
with on_wall(s, W, D, "back"):
    for k, x in DOORS:
        s.picture("pic:door-teak", x, 0, .06, 1.75, 2.75)
        for q in (-1, 1): s.box(x + q * .98, 0, .1, .2, 2.95, .2, "walnut", skip="b"); s.box(x + q * .98, 1.0, .24, .12, .5, .08, "steel")
        s.box(x, 2.8, .12, 2.3, .2, .26, "walnut", skip="b"); s.lamp(x, 1.5, .8, RED, 26, .3, group=k); s.spot(f"door-{k}", (x, 2.05), (x, 1.5, .3))
        with s.props(): s.box(x, 3.06, .06, .34, .34, .05, "brass", skip="b"); letter(s, k.upper(), x, 3.06, .088, .2)
    for x, n, w in ((-2.8, "frame-hill", 1.35), (2.8, "frame-modern", 1.25)): s.picture(f"pic:{n}", x, 1.62, .05, w, w / (1.44 if n == "frame-hill" else 1.129), .0); sconce(s, x, 3.15, .02, "lamps", 40)
    for x in (-7.6, 7.6): sconce(s, x, 2.5, .02, "lamps", 34)
with on_wall(s, W, D, "left"):
    for x in (-1.9, 1.9): glazing(s, x, 1.0, 1.4, 2.35, "win-arch", power=20, color=NIGHT)
    s.picture("pic:frame-man", 0, 1.6, .05, .95, 1.2); palm_pot(s, 0, .7, 1.7)
with on_wall(s, W, D, "front"):
    for x in (-5.7, -1.7, 2.3): glazing(s, x, 1.0, 1.4, 2.35, "win-arch", power=20, color=NIGHT)
    for x in (-3.7, .3): sconce(s, x, 2.5, .02, "lamps", 30)
    s.picture("pic:door-teak", 6.6, 0, .05, 1.6, 2.5); s.exit("back-out", (6.6, 1.1), (6.6, 1.4, .1))
with on_wall(s, W, D, "right"):                    # the Governor's cupboard, 1952
    with s.at(-1.2, 0, .02): cupboard(s, 1.7, 1.0, .5, 2, "walnut", "panel", "walnut")
    with s.at(-1.2, 1.0, .02):
        shelves(s, 1.7, 1.35, .34, (.06, .62), 0, "walnut")
        with s.props(): s.lathe(-.45, .66, .18, [(.07, 0), (.03, .03), (.03, .08), (.11, .2), (.12, .34), (.1, .35), (0, .3)], 14, "silver"); s.lathe(.1, .66, .18, [(.09, 0), (.09, .02), (.02, .04), (.02, .12), (.08, .24), (0, .32)], 12, "brass"); s.lathe(.5, .1, .18, [(.06, 0), (.13, .12), (.08, .26), (.1, .3), (0, .3)], 14, "blue"); s.box(-.3, .1, .16, .5, .3, .04, "brass"); s.box(-.3, .13, .19, .44, .24, .02, "cream")
    s.block(-1.2, .3, 1.8, .6, h=2.3); s.spot("cupboard", (-1.2, 1.25), (-1.2, 1.35, .3)); sconce(s, 1.5, 2.5, .02, "lamps", 36); s.picture("pic:frame-horse", 1.5, 1.45, .05, 1.0, .94); palm_pot(s, 2.9, .75, 1.8)
spycam(s, -8.2, 3.7, 4.0, 135, 26); spycam(s, 8.2, 3.7, 4.0, -135, 26); s.lamp(0, 3.7, 2.5, RED, 160, .4, group="alarm"); s.lamp(-6, 3.7, 1, RED, 120, .4, group="alarm")
for x in (-6.6, -2.2, 3.4):
    with s.at(x, 0, 3.55, 180), s.props(): s.box(0, .4, 0, 1.3, .08, .42, "oak"); s.box(-.5, 0, 0, .08, .4, .36, "oak"); s.box(.5, 0, 0, .08, .4, .36, "oak"); s.box(0, .48, 0, 1.2, .06, .36, "maroon")
    s.block(x, 3.55, 1.3, .45, h=.6)
# where the game draws its graph on the floor: 0 to 8 both ways
GX, GZ, U = 2.4, 2.35, .6
s.data["grid"] = {"x": GX, "z": GZ, "unit": U}; s.spot("floor", (GX - .5, GZ + .35), (GX + 1.2, .2, GZ - 1.8))
s.person("nani", -2.0, 1.6, (0, -3), talk=(-1.1, 2.1)); s.person("bunty", .9, -.6, (0, -4), talk=(.3, .3)); s.person("guard", 7.2, 1.5, (0, 1))
s.start("start", -4.2, 2.6, (0, -3)); s.fx("dust", 0, 0, 0); s.data["wet"] = 0; s.data["camera"] = {"dist": 3.2, "fov": 52, "pitch": .16}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 24 if fast else 128, sky=(.3, .4, .7), sky_power=.02, bounces=5, weights=lambda c, m: .5 if c.y > CEIL else 1)
