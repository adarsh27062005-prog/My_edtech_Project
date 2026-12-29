"""The fuse room in the basement: two boxes on the wall, four pairs of wires, and the pictures from the cameras."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bombay import *

s = Set("fuses", 71); W, D, H, CEIL = 8.6, 6.4, 3.0, 2.7
s.group("bulb", BULB, 1.0, .06); s.group("cams", TUBE, 1.0, .1); s.group("live", RED, 1.0, .12); s.group("alarm", RED, 0, .3)
shell(s, W, D, H, "concrete", "concrete~wet", "concrete", skirt=False, holes={})
bulb(s, 0, 2.15, .2, "bulb", 120, 1.5, .8); bulb(s, -2.9, 2.2, -1.6, "bulb", 40, .9, .75)
with on_wall(s, W, D, "back"):
    s.box(.2, .9, .03, 4.4, 1.45, .06, "timber")
    for x, n in ((-.85, "12"), (1.25, "34")):
        s.picture(f"pic:fuse-box-{n}", x, .98, .06, 1.45, 1.27); s.block(x - .15, .26, 1.95, .5, h=2.3)
        with s.props(): s.lathe(x + .232, 2.25, .15, [(.036, 0), (.036, .012), (.030, .016)], 18, "brass"); s.lathe(x + .232, 2.264, .15, blown([(.028, 0), (.029, .016), (.018, .034), (0, .040)], 2), 18, "glow@2")          # the red lamp on its roof: this box is alive
        s.lamp(x + .232, 2.32, .19, RED, 3, .04, group="live", glow=.42)
    s.lamp(.43, 1.55, .62, RED, 12, .3, group="live", glow=0); s.spot("fuses", (.2, 1.35), (.2, 1.6, .1)); s.spot("fuses-2", (-.62, 1.35), (-.62, 1.6, .1))
    pipe(s, [(-.88, 2.25, .12), (-.88, 2.72, .12), (4.1, 2.72, .12)], .045, "iron"); pipe(s, [(1.22, 2.25, .12), (1.22, 2.6, .12), (-4.1, 2.6, .12)], .045, "iron")
    pipe(s, [(-4.1, .4, .14), (-2.6, .4, .14), (-2.6, 2.9, .14)], .075, "copper"); pipe(s, [(-3.1, 0, .16), (-3.1, 2.95, .16)], .09, "ironwork")
    s.picture("pic:gauge", -3.1, 1.35, .3, .5, .49); s.spot("gauge", (-3.1, 1.2), (-3.1, 1.6, .3))
with on_wall(s, W, D, "right"):                    # what the cameras see
    with s.at(.2, 0, .45): table(s, 0, 0, 2.2, .75, .76, mat="iron", top="timber")
    for i, (x, y) in enumerate(((-.62, .76), (.02, .76), (.66, .76), (-.3, 1.27), (.34, 1.27))):
        with s.props(): s.box(x, y, .36, .56, .46, .44, "pewter"); s.box(x - .05, y + .07, .585, .38, .31, .01, "glass"); s.lathe(x + .21, y + .3, .58, [(.02, 0), (.0, .02)], 8, "black")
        s.quad((x - .23, y + .08, .592), (x + .13, y + .08, .592), (x + .13, y + .37, .592), (x - .23, y + .37, .592), "steam"); s.lamp(x - .05, y + .22, .75, TUBE, 2.6, .15, group="cams", glow=.7)
    s.spot("cameras", (.2, 1.75), (.1, 1.3, .5)); chair(s, .5, 1.35, 200)
with on_wall(s, W, D, "left"):
    with s.at(-.6, 0, .42): table(s, 0, 0, 2.1, .7, .82, mat="timber", top="timber")
    with s.props():
        s.box(-1.1, .82, .4, .5, .2, .26, "red"); s.tube((-1.3, 1.1, .4), (-.9, 1.1, .4), .015, seg=6, mat="silver"); s.beam((-.4, .84, .3), (-.1, .84, .5), .03, .02, "steel"); s.beam((0, .84, .5), (.2, .84, .28), .025, .025, "orange"); s.lathe(.25, .82, .3, [(.09, 0), (.1, .16), (.09, .17), (0, .14)], 12, "tin"); coil(s, -.2, .83, .62, .1, .05, "black"); coil(s, .15, .83, .58, .08, .05, "red")
        s.box(-.6, 1.5, .02, 1.6, .8, .04, "panel")
        for i in range(6): x = -1.25 + i * .26; s.beam((x, 1.6, .06), (x + .01, 2.1, .06), .035, .02, "steel"); s.box(x, 1.55, .06, .05, .16, .03, ["red", "yellow", "blue"][i % 3])
    s.spot("bench", (-.6, 1.3), (-.6, 1.0, .4)); cage(s, 1.7, 2.35, .0, "bulb", 34)
with on_wall(s, W, D, "front"):
    s.box(1.6, 0, .04, 1.25, 2.25, .08, "steelplate"); s.box(1.6, 0, .02, 1.45, 2.36, .06, "iron")
    with s.props(): s.beam((1.15, 1.05, .12), (1.15, 1.25, .12), .03, .03, "brass")
    s.exit("up", (1.6, 1.1), (1.6, 1.3, .1)); pipe(s, [(-4.1, 2.2, .14), (-.2, 2.2, .14), (-.2, .1, .14)], .07, "copper")
for x, z, r, h, m in ((-3.75, 2.55, .33, .9, "blue"), (-3.0, 2.75, .3, .85, "maroon")): s.barrel(x, z, r, h, 0, m)
s.crate(3.6, 2.5, .7, .55, .6, ry=8, mat="floor"); s.crate(3.65, 2.5, .5, .4, .5, y=.55, ry=-12, mat="floor"); s.lamp(0, 2.6, 0, RED, 90, .4, group="alarm")
s.person("nani", 1.75, .1, (.2, -3), talk=(1.2, .9)); s.person("bunty", -1.6, -1.1, (-.4, -3), talk=(-1.0, -.4), pose="lean"); s.person("guard", 1.6, 4.2, (0, 0))
s.start("start", -.9, 1.5, (.2, -3)); s.data["wet"] = .7; s.fx("dust", 0, 0, 0); s.data["camera"] = {"dist": 2.6, "fov": 54, "pitch": .16}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 24 if fast else 128, sky=(.3, .4, .7), sky_power=.02, bounces=5, weights=lambda c, m: .5 if c.y > CEIL else 1)
