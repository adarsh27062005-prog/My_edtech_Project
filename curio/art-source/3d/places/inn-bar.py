"""The bar at the inn: fire and windows on the left, stairs up at the back, the long counter on the right, the street behind you.
The same room serves the last act at dusk: the game turns the lamps, fire and windows up or down by themselves."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from rooms import *

s = Set("inn-bar", 11); s.probe_step = .7
W, D, H = 11, 8.6, 3.3
s.group("fire", FIRE, 1.0, .32); s.group("lamps", WARM, 1.0, .05); s.group("window", COLD, 1.0, 0)
L = lambda z: -z                      # on the left wall x runs the other way

wins = [(2.95, 1.25, 1.55), (-1.75, .95, 1.4), (-3.0, .95, 1.4)]
shell(s, W, D, H, wall="plaster", floor="floor", ceil="plaster", dado=("panel", 1.02), beams=(-3.6, -1.2, 1.2, 3.6),
      holes={"left": [(L(z) - w / 2, 1.05, L(z) + w / 2, 1.05 + h) for z, w, h in wins], "front": [(-.1, 0, 1.1, 2.2), (2.2, 1.05, 3.6, 2.45)], "back": [(-2.75, 1.71, -1.75, 3.1), (3.9, 0, 4.9, 2.15)]})
s.box(0, H - .26, -.6, W, .24, .26, "timber", skip="t")                 # the great cross beam

with on_wall(s, W, D, "left"):
    for z, w, h in wins: glazing(s, L(z), 1.05, w, h, "win-tall-dark", power=34, group="window")
    fireplace(s, L(.75), H, w=2.15, ow=1.2, oh=1.05, d=.62, group="fire", power=170)
    with s.at(L(.75), 1.48, .5): sheet_y = 0
    with s.props(): s.picture("pic:clock", L(.75), 1.49, .52, .44, .31); s.box(L(.75), 1.49, .44, .4, .2, .12, "timber")
    candle(s, L(.75) - .62, 1.48, .5, group="lamps", power=12); tk = [tankard(s, L(.75) + .55 + i * .13, 1.48, .5, a=i) for i in range(3)]
    frame(s, "frame-horse", L(.75), 2.3, .72, z=.62)
    with s.props(): s.picture("pic:stag", L(-.62), 2.05, .004, .62, .68)
    for x in (L(4.05), L(-.95), L(-2.36), L(-3.75)): s.box(x, 1.08, .03, .14, H - 1.08, .07, "timber", skip="bu")

with on_wall(s, W, D, "front"):                                         # the wall behind you as you come in
    glazing(s, 2.9, 1.05, 1.4, 1.4, "win-wide-dark", power=26, group="window")
    pegs(s, -1.4, 1.75, ("coat", "scarf", "hat"), .95)
    frame(s, "frame-hill", -3.6, 1.95, .95)
    s.face([(-.1, 0, -.24), (1.1, 0, -.24), (1.1, 2.2, -.24), (-.1, 2.2, -.24)], "black")
    leaf(s, "door", .5, "door-inn", 1.2, 2.2, -.04)
    for k in (-1, 1): s.box(.5 + k * .68, 0, .03, .16, 2.24, .1, "timber", skip="bu")
    s.box(.5, 2.2, .04, 1.6, .18, .13, "timber", skip="b")
    s.exit("to-street", (.5, 1.0), (.5, 1.45, .1), door="door")
rug(s, -.5, 3.35, 1.3, .75, 2)

# ------------------------------------------------ the stairs, up along the back wall to a curtained door
SX, LY = 1.05, 1.71
with s.at(SX, 0, -3.78, 90):
    stairs(s, 9, 1.0, .19, .27, rail_=(True, False))
s.box(-2.21, LY - .1, -3.78, 1.64, .1, 1.04, "floor", skip="b", turn=True); s.box(-2.21, LY - .24, -3.28, 1.66, .15, .07, "timber")
s.quad((-3.03, 0, -3.28), (-1.38, 0, -3.28), (-1.38, LY - .1, -3.28), (-3.03, LY - .1, -3.28), "panel"); s.quad((-3.03, 0, -4.3), (-3.03, 0, -3.28), (-3.03, LY - .1, -3.28), (-3.03, LY - .1, -4.3), "panel")
banister(s, (-1.42, -3.28), (-3.0, -3.28), LY); banister(s, (-3.0, -3.28), (-3.0, -4.25), LY); newel(s, -3.0, -3.28, LY); newel(s, -1.42, -3.28, LY)
s.block(-.98, -3.78, 4.1, 1.06, h=1.6); s.block(-2.2, -3.78, 1.7, 1.1, h=2.4)
with on_wall(s, W, D, "back"):
    s.face([(-2.75, LY, -.24), (-1.75, LY, -.24), (-1.75, 3.1, -.24), (-2.75, 3.1, -.24)], "black")
    for k in (-1, 1): s.box(-2.25 + k * .56, LY, .03, .12, 1.42, .08, "timber", skip="b")
    s.box(-2.25, 3.09, .03, 1.24, .12, .09, "timber", skip="b")
    drape(s, -2.72, -1.95, LY + .02, 3.06, .1, folds=6, deep=.035, tie=2.35, side=-1)
    frame(s, "frame-man", -.62, 2.42, .44); frame(s, "frame-hill", .42, 2.3, .82)
    with s.props(): s.picture("pic:stag", 1.5, 1.95, .004, .74, .82)
    frame(s, "frame-horse", 2.2, 1.6, .42)
    s.face([(3.9, 0, -.24), (4.9, 0, -.24), (4.9, 2.15, -.24), (3.9, 2.15, -.24)], "black"); door_in(s, 4.4, "door-cottage", 1.0, 2.1, z=-.02)
    for x in (-4.3, -1.32, 1.0, 2.62): s.box(x, 1.08, .03, .15, H - 1.08, .07, "timber", skip="bu")
    s.box(-.2, 2.95, .03, 2.4, .15, .07, "timber", skip="b")
    for a, b in (((1.02, 2.2), (1.75, 2.98)), ((2.6, 2.2), (1.85, 2.98))): brace(s, a, b, .14, .06, .035)
s.exit("to-room", (1.62, -3.35), (-.1, 1.75, -3.7))

# ------------------------------------------------ the bar
CX, CH = 3.1, 1.08
with s.at(CX, 0, -.95, -90):                                            # its front looks into the room
    panels(s, 6.7, 0, CH - .05, 8, .31, "timber", "panel"); s.quad((3.35, 0, -.31), (-3.35, 0, -.31), (-3.35, CH - .05, -.31), (3.35, CH - .05, -.31), "panel")
    s.box(0, 0, .33, 6.7, .16, .07, "timber", skip="b"); s.box(0, CH - .05, .02, 6.78, .06, .78, "floor", turn=True)
    s.tube((-3.3, .19, .45), (3.3, .19, .45), .032, seg=10, mat="timber")
    for i in range(6): s.beam((-3.1 + i * 1.24, .19, .45), (-3.1 + i * 1.24, .17, .34), .03, .03, "iron")
s.block(CX, -.95, .8, 6.7, h=CH)
for z in (-3.0, .2, 2.3): s.block(CX + .02, z, .14, .14, h=3)           # the posts on the counter: they block the camera, nobody walks there
with s.at(4.45, 0, 2.55):                                               # and turns the corner to the wall
    panels(s, 2.1, 0, CH - .05, 3, .28, "timber", "panel"); s.box(-.2, CH - .05, 0, 2.5, .06, .7, "floor", turn=True)
s.block(4.4, 2.55, 2.4, .66, h=CH); s.box(CX, 0, 2.55, .66, CH - .05, .62, "timber", skip="tu")
for z in (-3.0, .2, 2.3): s.box(CX + .02, CH, z, .12, H - CH - .2, .12, "timber", skip="tu")
s.box(CX + .02, H - .62, -.9, .18, .34, 6.7, "timber"); s.box(CX - .05, H - .98, -.9, .05, .1, 6.4, "timber")
with s.props():
    for i in range(15): tankard(s, CX - .1, H - 1.13, -3.8 + i * .43, a=math.pi / 2 + s.rng.uniform(-.4, .4))
    for z0, z1 in ((-3.9, -1.7), (-.9, .5)):
        with s.at(CX + .16, 0, 0, 90): crockery(s, CH + .01, -z1, -z0, 0, step=.19)
    for z, k in ((1.55, .1), (1.72, -.05), (2.0, .12)): tankard(s, CX + k, CH + .01, z, a=z * 9)
with s.mover("glass", CX - .12, CH + .01, 1.2): tumbler(s, 0, 0, 0, .036, .1, full="amber")
with s.props(): tumbler(s, CX - .16, CH + .01, -1.35, full="amber"); s.box(CX + .1, CH + .008, .95, .3, .012, .22, "linen", ry=14)
candle(s, CX + .12, CH + .01, 2.42, group="lamps", power=14)
with on_wall(s, W, D, "right"):
    shelves(s, 5.6, 1.55, .26, [1.22, 1.62, 2.02], 1.1, stock=lambda i, y, r: crockery(s, y, -2.7 if i else -2.7, 2.7, .13, ("mixed", "mixed", "mugs")[i], .115))
    with s.at(0, 0, 0): cupboard(s, 5.6, .98, .5, 8)
    for k in (-1.5, .4, 1.9): s.barrel(k, .78, .2, .5, y=0) if False else None
s.block(5.2, 0, .6, 5.7, h=2.7)
with s.props(): s.barrel(4.95, 2.05 + .0, .27, .78)
with s.at(4.95, 1.05, -3.35, 90), s.props(): s.barrel(0, 0, .22, .5)
stool(s, 2.2, -2.3); stool(s, 2.24, .35 - 1.6); stool(s, 2.2, 2.35)
s.spot("counter", (2.28, 1.35), (CX - .1, 1.2, 1.2)); s.spot("glass", (2.28, 1.35), (CX - .12, 1.22, 1.2))
s.person("landlord", 4.2, -.35, (2.2, -.1), talk=(2.22, -.25), pose="lean"); s.person("mrs-hall", 1.55, 1.25, (.3, 3.0), talk=(.75, 2.35))

# ------------------------------------------------ tables, and everything lying about
h = table(s, -3.35, -2.0, 1.35, .85, ry=4); chair(s, -4.2, -2.1, 82); chair(s, -2.5, -1.95, -96, tilt=0); chair(s, -3.3, -1.28, 176)
h = table(s, .75, -1.75, 1.15, .8, ry=-6); chair(s, 1.62, -1.7, -84); chair(s, -.12, -1.85, 100); 
h = table(s, -3.2, 3.62, 1.1, .76); chair(s, -2.35, 3.6, -104)
with s.props():
    for x, z in ((-3.6, -2.1), (-3.0, -1.85), (.55, -1.6), (-3.2, 3.5)): tankard(s, x, .74, z, a=x * 5)
    bottle(s, 1.0, .74, -1.9, .3, "bottle", label=True); bottle(s, -3.58, .74, 3.46, .28, "amber", label=True); tumbler(s, .85, .74, -1.62, full="amber")
candle(s, -3.3, .74, -2.05, group="lamps", power=16); candle(s, .72, .74, -1.95, group="lamps", power=16); candle(s, -3.38, .74, 3.68, group="lamps", power=14)
armchair(s, -3.15, 1.58, 125, "leather"); logs(s, -4.95, 2.12, 8); fire_irons(s, -4.75, -.5); s.round(-4.75, -.5, .1, .7)
rug(s, -3.35, .75, 1.7, 1.05, 90)
oil_lamp(s, 2.35, 2.2, .75, "lamps", 70, hang=.62); oil_lamp(s, -3.5, 2.28, -1.55, "lamps", 60, hang=.55); lantern(s, -.55, 2.3, -.6, power=85, r=.12, glow=2.2, hang=.55, group="lamps")
oil_lamp(s, 4.35, 2.25, -2.2, "lamps", 46, hang=.6)
s.spot("fireplace", (-3.55, .1), (-5.0, .8, .75)); s.spot("bar-window", (-4.5, 2.8), (-5.5, 1.75, 2.95))
s.start("start", .3, 2.35, (-.1, -4)); s.start("village", .3, 2.35, (-.1, -4)); s.start("inn-room", 1.75, -2.75, (.2, 2.5))
s.fx("dust", 0, 1.2, 0)
s.data["camera"] = {"dist": 2.75, "fov": 54, "pitch": .16}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 32 if fast else 112, sky=(.5, .42, .36), sky_power=.0, bounces=5, weights=lambda c, m: .55 if c.y > 3.0 else 1.3 if m == "floor" and c.y < .1 else 1)
