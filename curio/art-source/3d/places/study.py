"""The clergyman's study: books, a cold fireplace, a desk with one drawer pulled out, a tall window behind velvet curtains."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from rooms import *

s = Set("study", 31); s.probe_step = .7
W, D, H = 8.6, 7.4, 3.2
s.group("candles", WARM, 1.2, .16); s.group("window", COLD, 1.25, 0)
shell(s, W, D, H, wall="lime", floor="flag", ceil="plaster", dado=None, beams=(-2.6, 0, 2.6), reveal=.4, reveal_mat="lime", cornice="timber",
      holes={"back": [(1.35, .72, 3.25, 2.85)], "front": [(-3.35, 0, -2.25, 2.2)], "right": [(-.4, .95, .7, 2.5)]})
with on_wall(s, W, D, "back"):
    x, y, w, h = 2.3, .72, 1.9, 2.13
    s.picture("pic:view-church", x, y - .3, -1.3, 2.9, 3.4); s.box(x, y - .07, -.1, w + .2, .07, .62, "timber")
    with s.props():
        for i in range(5): X = x - w / 2 + .03 + i * (w - .06) / 4; s.box(X, y, -.32, .06 if i in (0, 2, 4) else .03, h, .06, "timber", skip="ut")
        for j in range(6): s.beam((x - w / 2, y + .03 + j * (h - .06) / 5, -.32), (x + w / 2, y + .03 + j * (h - .06) / 5, -.32), .05 if j in (0, 5) else .02, .05 if j in (0, 5) else .02, "timber" if j in (0, 5) else "lead")
    s.lamp(x, y + h * .5, .3, COLD, 145, kind="area", area=(w * .7, h * .85), aim=(-.1, -.5, 1), group="window")
    s.tube((x - 1.55, 2.98, .16), (x + 1.55, 2.98, .16), .025, seg=8, mat="brass")
    drape(s, x - 1.5, x - .5, .03, 2.97, .16, folds=6, deep=.06, tie=1.15, side=-1); drape(s, x + .5, x + 1.5, .03, 2.97, .16, folds=6, deep=.06, tie=1.15, side=1)
    with s.at(-2.35, 0, 0): bookcase(s, 2.6, 2.85, .3, 4, .72); s.block(0, .2, 2.65, .45, h=2.9)
    with s.at(.12, 0, 0): bookcase(s, 1.7, 2.85, .3, 4, .72); s.block(0, .2, 1.75, .45, h=2.9)
    with s.props(): books_flat(s, -1.6, 2.94, .2, 3, 20); books_flat(s, .4, 2.94, .2, 4, -10); s.barrel if False else None
with on_wall(s, W, D, "left"):                                          # x runs from the front (-) to the back (+)
    fireplace(s, .35, H, w=2.2, ow=1.2, oh=1.08, d=.55, lit=False, mat="stone")
    candle(s, .35 - .82, 1.51, .48, group="candles", power=24, glow=1.3); s.lamp(.35 - .5, 1.95, .8, WARM, 34, size=.15, group="candles")
    with s.props(): s.picture("pic:clock", .4, 1.51, .5, .46, .32); s.box(.4, 1.51, .42, .42, .22, .12, "timber"); s.lathe(1.1, 1.51, .48, [(.05, 0), (.055, .01), (.015, .03), (.02, .14), (.012, .16), (.03, .2), (0, .2)], 10, "brass"); bottle(s, -.12, 1.51, .5, .12, "amber", .03, True); s.box(.85, 1.51, .5, .1, .06, .07, "maroon")
    frame(s, "frame-cross", .35, 2.35, .6, z=.55)
    fire_irons(s, -.98, .82); s.spot("poker", (-1.35, 1.25), (-.98, .5, .82))
    with s.at(-2.5, 0, 0): bookcase(s, 1.5, 2.5, .3, 4, .6); s.block(0, .2, 1.55, .45, h=2.6)
    frame(s, "frame-hill", 2.75, 1.7, .9)
with on_wall(s, W, D, "front"):
    s.face([(-3.35, 0, -.38), (-2.25, 0, -.38), (-2.25, 2.2, -.38), (-3.35, 2.2, -.38)], "black"); leaf(s, "door", -2.8, "door-green", 1.1, 2.2, -.05)
    for k in (-1, 1): s.box(-2.8 + k * .62, 0, .03, .15, 2.22, .1, "timber", skip="bu")
    s.box(-2.8, 2.2, .04, 1.46, .18, .13, "timber", skip="b"); s.exit("to-street", (-2.75, 1.0), (-2.8, 1.35, .1), door="door")
    pegs(s, -1.2, 1.75, ("coat", "hat"), .9); frame(s, "frame-man", .6, 2.0, .5); frame(s, "frame-horse", 1.6, 1.95, .7)
    with s.at(2.9, 0, 0): cupboard(s, 1.5, .95, .45, 3); s.block(0, .24, 1.55, .5, h=1)
    with s.props(): books_flat(s, 2.5, 1.0, .24, 4, 8); s.lathe(3.2, 1.0, .24, [(.06, 0), (.1, .07), (.12, .16), (.08, .25), (.05, .3), (.07, .33), (.05, .33), (0, .2)], 14, "blue")
with on_wall(s, W, D, "right"):
    glazing(s, .15, .95, 1.1, 1.55, "win-tall-dark", reveal=.4, power=26, group="window")
    with s.at(-2.4, 0, 0): bookcase(s, 1.6, 2.5, .3, 4, .6); s.block(0, .2, 1.65, .45, h=2.6)
    frame(s, "frame-horse", 2.3, 1.85, .8)
# the desk, seen from the door: its drawers look towards the room
h = desk(s, -.35, -.75, 1.9, .95, drawer=.3)
Z = -.75
papers(s, -1.0, h, Z + .1, 5, 5); papers(s, -.45, h, Z - .02, 4, -8, w=.21); sheet(s, "notebook", -.1, h + .004, Z + .16, .4, .28, -6); quill(s, .22, h, Z - .12); books_flat(s, .5, h, Z + .02, 4, 6)
with s.props(): s.box(-.72, h, Z + .28, .16, .03, .09, "leather"); s.beam((-.35, h + .012, Z + .3), (-.12, h + .012, Z + .34), .012, .008, "silver"); s.box(.05, h, Z - .3, .2, .035, .1, "brass")
candle(s, -1.12, h, Z - .28, group="candles", power=24, glow=1.0); s.lamp(-.95, h + .55, Z, WARM, 26, size=.14, group="candles")
chair(s, -.45, -1.75, 0, arms=True, cushion="maroon")
armchair(s, 3.1, -1.1, -58); s.block(3.1, -1.1, .8, .8, -58, 1.1); rug(s, .1, .95, 3.9, 2.35, 3); rug(s, -3.0, -.35, 1.7, 1.05, 90)
with s.at(2.2, 0, -.2): s.lathe(0, 0, 0, [(.2, 0), (.2, .02), (.035, .06), (.03, .5), (.05, .56), (.27, .6), (.27, .63), (0, .63)], 16, "oak"); s.round(0, 0, .28, .63)
candle(s, 2.24, .63, -.24, group="candles", power=22, glow=1.0); books_flat(s, 2.1, .63, -.1, 2, 30)
logs(s, -3.95, -2.1, 90)
s.spot("desk", (.75, .15), (.25, .85, -.5)); s.spot("curtains", (1.35, -2.75), (1.05, 1.5, -3.5)); s.spot("fireplace", (-2.75, -.35), (-3.9, .8, -.35)); s.spot("books", (-1.4, -2.65), (-1.5, 1.6, -3.5))
s.person("clergyman", -1.75, .35, (-1.9, 3.4), talk=(-1.75, 1.45), pose="hips"); s.person("clergy-wife", 2.55, .95, (-1.6, 2.6), talk=(1.5, 1.5), pose="stand")
s.start("start", -2.6, 2.5, (.4, -1.5)); s.start("village", -2.6, 2.5, (.4, -1.5)); s.fx("dust", 0, 1.2, 0)
s.data["camera"] = {"dist": 2.75, "fov": 54, "pitch": .16}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 32 if fast else 112, sky=(.32, .42, .7), sky_power=.02, bounces=5, weights=lambda c, m: .55 if c.y > 3.0 else 1.3 if m == "flag" and c.y < .1 else 1)
