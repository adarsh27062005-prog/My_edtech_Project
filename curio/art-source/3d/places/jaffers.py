"""Constable Jaffers' cottage: a big hearth, a wing chair, and the table where he has laid out what was used that night."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from rooms import *

s = Set("jaffers", 41); s.probe_step = .7
W, D, H = 8.0, 6.8, 2.75
s.group("fire", FIRE, 1.0, .32); s.group("lamp", WARM, 1.0, .05); s.group("window", COLD, 1.0, 0)
shell(s, W, D, H, wall="plaster", floor="flag", ceil="plaster", beams=(-3.1, -1.9, -.7, .5, 1.7, 2.9), reveal=.34, reveal_mat="plaster",
      holes={"back": [(1.6, 0, 2.65, 2.1)], "right": [(-1.7, .95, -.3, 2.15), (1.4, .95, 2.4, 2.15)], "left": [(-1.6, .95, -.4, 2.2)]})
s.box(0, H - .28, 1.1, W, .28, .26, "timber", skip="t")
with on_wall(s, W, D, "back"):
    fireplace(s, -1.35, H, w=2.7, ow=1.6, oh=1.22, d=.72, group="fire", power=230)
    with s.props():
        for i, (x, k) in enumerate(((-2.35, 0), (-2.15, 1), (-1.9, 2), (-1.6, 0), (-.95, 1), (-.7, 0), (-.5, 2), (-.3, 0))):
            if k == 0: tankard(s, x, 1.65, .62, .05, .13, a=i)
            elif k == 1: s.lathe(x, 1.65, .62, [(.05, 0), (.075, .05), (.07, .13), (.045, .17), (.05, .19), (0, .19)], 12, "enamel")
            else: bottle(s, x, 1.65, .62, .24, "bottle", .034, True)
        s.picture("pic:clock", -1.28, 1.65, .66, .44, .31); s.box(-1.28, 1.65, .58, .4, .2, .12, "timber")
    s.face([(1.6, 0, -.32), (2.65, 0, -.32), (2.65, 2.1, -.32), (1.6, 2.1, -.32)], "black"); leaf(s, "door", 2.125, "door-cottage", 1.05, 2.1, -.05)
    for k in (-1, 1): s.box(2.125 + k * .6, 0, .03, .15, 2.12, .1, "timber", skip="bu")
    s.box(2.125, 2.1, .04, 1.44, .18, .14, "timber", skip="b"); s.exit("to-street", (2.1, 1.05), (2.125, 1.3, .1), door="door")
    pegs(s, .75, 1.78, ("coat", "scarf"), .85); frame(s, "frame-man", 3.3, 1.7, .42)
    for a in (.15, 1.35): s.box(a, 0, .03, .14, H, .07, "timber", skip="bu")
with on_wall(s, W, D, "right"):
    glazing(s, -1.0, .95, 1.4, 1.2, "win-wide-dark", reveal=.34, power=36, group="window"); glazing(s, 1.9, .95, 1.0, 1.2, "win-tall-dark", reveal=.34, power=30, group="window")
    with s.at(.45, 0, 0): cupboard(s, 1.2, .85, .45, 2); s.block(0, .24, 1.25, .5, h=.9)
    with s.props(): s.lathe(.25, .9, .24, [(.09, 0), (.16, .05), (.18, .1), (.16, .1), (.08, .02), (0, .02)], 16, "white"); [s.lathe(.62, .9 + i * .02, .22, [(.05, 0), (.11, .012), (.115, .018), (0, .01)], 14, "white") for i in range(5)]
    for a in (-2.0, 0, 1.1, 2.7): s.box(a, 0, .03, .13, H, .06, "timber", skip="bu")
with on_wall(s, W, D, "left"):
    glazing(s, -1.0, .95, 1.2, 1.25, "win-tall-dark", reveal=.34, power=30, group="window")
    with s.at(1.4, 0, 0):
        shelves(s, 1.7, 1.25, .26, [1.3, 1.65, 2.0], 1.15, stock=lambda i, y, r: crockery(s, y, -.75, .75, .13, ("mixed", "mugs", "mixed")[i], .13)); cupboard(s, 1.7, .85, .48, 3); s.block(0, .26, 1.75, .52, h=2.3)
    for a in (-1.95, -.05, .45, 2.4): s.box(a, 0, .03, .13, H, .06, "timber", skip="bu")
    frame(s, "frame-horse", -2.6, 1.75, .6)
with on_wall(s, W, D, "front"):
    frame(s, "frame-hill", .3, 1.75, 1.0); frame(s, "frame-man", -1.1, 1.8, .4)
    with s.at(2.4, 0, .5), s.props(): s.box(0, 0, 0, 1.3, .44, .5, "timber"); s.box(0, .44, 0, 1.36, .06, .56, "timber"); soft(s, 0, .5, 0, 1.2, .1, .5, "tan", 5)
    s.block(2.4, .5, 1.4, .6, h=.55)
    with s.at(-2.5, 0, 0): cupboard(s, 1.6, 1.0, .45, 3); s.block(0, .24, 1.65, .5, h=1.05)
    candle(s, -2.9, 1.05, .24, group="lamp", power=16)
    for a in (-1.6, 1.2): s.box(a, 0, .03, .13, H, .06, "timber", skip="bu")
# the table with the evidence on it
X, Z = .65, .1; h = table(s, X, Z, 1.9, 1.0, .78)
with s.at(X - .5, h, Z - .05):                                          # his helmet: tall, blue, with a silver badge
    s.lathe(0, 0, 0, [(.13, 0), (.185, .004), (.19, .018), (.15, .035), (.142, .1), (.135, .17), (.115, .24), (.075, .29), (.02, .31), (0, .31)], 22, "navy"); s.lathe(0, .036, 0, [(.151, 0), (.149, .032)], 22, "black"); s.lathe(0, .305, 0, [(.018, 0), (.022, .02), (0, .035)], 10, "silver")
    with s.at(0, .115, .142, 0, -8), s.props():
        P = [(math.sin(i / 16 * math.tau) * (.052 if i % 2 == 0 else .033), math.cos(i / 16 * math.tau) * (.052 if i % 2 == 0 else .033), .006) for i in range(16)]; s.face(P[::-1], "silver"); s.lathe(0, 0, .0, [(0, 0)], 3) if False else s.face([(math.sin(i / 10 * math.tau) * .02, math.cos(i / 10 * math.tau) * .02, .009) for i in range(10)][::-1], "brass")
with s.props():
    s.tube((X - .2, h + .024, Z + .26), (X + .26, h + .024, Z + .08), .017, .025, 10, "oak"); s.tube((X - .2, h + .024, Z + .26), (X - .29, h + .024, Z + .295), .023, .02, 10, "oak"); s.beam((X - .24, h + .02, Z + .28), (X - .3, h + .005, Z + .38), .012, .006, "leather")
papers(s, X + .5, h + .002, Z - .02, 3, 12, w=.25); coil(s, X + .78, h, Z + .24, .05, .06); ribbon(s, [(X + .78, Z + .29), (X + .7, Z + .38), (X + .56, Z + .36)], .045, y=h + .004, lift=.004)
oil_lamp(s, X + .1, 2.02, Z - .05, "lamp", 74, hang=.42)
chair(s, X + .1, 1.12, 176); chair(s, X - 1.35, Z + .1, 84); armchair(s, -2.35, -1.25, 38, "leather"); stool(s, -.15, -1.75, .46, .18)
logs(s, -3.45, -2.95, 90, (5, 4, 3)); fire_irons(s, .28 - .12, -2.75); s.round(.16, -2.75, .1, .7); rug(s, -1.5, -1.35, 2.3, 1.4, 6); rug(s, 2.1, -2.2, 1.2, .75, 0)
with s.props(): s.barrel(3.5, -2.9, .28, .7)
s.spot("helmet", (.05, 1.0), (X - .5, 1.0, Z - .05)); s.spot("truncheon", (.45, 1.75), (X + .02, .85, Z + .18)); s.spot("warrant", (1.2, 1.05), (X + .5, .85, Z)); s.spot("bandage", (1.95, .45), (X + .78, .88, Z + .24)); s.spot("hearth", (-1.55, -.35), (-2.35, .9, -1.25))
s.person("jaffers", 2.75, -.25, (1.4, 2.8), talk=(2.35, .95), pose="belt")
s.start("start", 2.0, -1.9, (-.4, 1.6)); s.start("village", 2.0, -1.95, (-.6, 1.5)); s.fx("dust", 0, 1.2, 0)
s.data["camera"] = {"dist": 2.6, "fov": 55, "pitch": .18}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 32 if fast else 112, sky=(.32, .42, .7), sky_power=.02, bounces=5, weights=lambda c, m: .55 if c.y > 2.55 else 1.3 if m == "flag" and c.y < .1 else 1)
