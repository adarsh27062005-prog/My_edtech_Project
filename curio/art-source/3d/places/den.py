"""Seth's study: a green lamp on the desk, a safe behind his own portrait, and a lock with a smudged screen on the door."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bombay import *

s = Set("den", 83); W, D, H, CEIL = 8.8, 6.6, 3.3, 3.0
s.group("lamp", (1, .72, .36), 1.0, .02); s.group("screen", GREEN, 1.0, .06); s.group("alarm", RED, 0, .3)
shell(s, W, D, H, "damask", "floor", "plaster", dado=("panel", 1.15), cornice="walnut", holes={"back": [(-.1, .92, 1.0, 1.98)], "left": [(-.8, .95, .8, 2.75)], "right": [(-.6, 0, .6, 2.32)]}, beams=(-2.2, 2.2), reveal=.42, reveal_mat="iron", gaps={"back": [(-.25, 1.15)]})
s.data["blocks"].pop(1); s.block(W / 2 + .2, -D / 4 - .3, .45, D / 2 - .6); s.block(W / 2 + .2, D / 4 + .3, .45, D / 2 - .6)
with on_wall(s, W, D, "back"):                     # the safe in its hole, his portrait swinging away from it
    s.quad((-.1, .92, -.4), (1.0, .92, -.4), (1.0, 1.98, -.4), (-.1, 1.98, -.4), "iron")
    with s.mover("safe", -.08, .94, -.02, 0, w=1.06, ghost=True, open=-150): s.picture("pic:safe-door", .53, 0, .0, 1.06, 1.011); s.box(.53, .07, .005, .46, .17, .015, "brass", skip="b"); s.box(.53, .02, -.05, 1.03, .97, .08, "iron", skip="f"); s.box(.53, .10, -.096, .84, .80, .014, "steel", skip="f"); [s.tube((.96, y, -.05), (1.068, y, -.05), .024, seg=10, mat="steel") for y in (.22, .5, .78)]; s.box(.42, .40, -.112, .30, .22, .02, "brass", skip="f")
    with s.props(): s.box(.3, .93, -.22, .3, .05, .2, "paper"); s.box(.7, .93, -.22, .22, .12, .18, "maroon"); s.tube((.45, 1.0, -.15), (.58, 1.0, -.12), .012, seg=6, mat="brass")
    with s.mover("portrait", -.2, .8, .05, 0, w=1.3, ghost=True, open=-172): s.picture("pic:frame-seth", .65, 0, .05, 1.3, 1.59); s.box(.65, .02, .022, 1.24, 1.55, .04, "walnut", skip="fb"); s.quad((1.26, .03, .0), (.04, .03, .0), (.04, 1.56, .0), (1.26, 1.56, .0), "canvas"); [s.box(x, .03, -.006, .09, 1.53, .014, "floor", skip="f") for x in (.09, 1.21)]; [s.box(.65, y, -.006, 1.03, .09, .014, "floor", skip="f") for y in (.03, .75, 1.47)]          # the back of a painting: canvas on a wooden stretcher
    s.spot("safe", (.45, 1.15), (.45, 1.5, .1)); s.spot("portrait", (.45, 1.5), (.45, 1.65, .1))
    with s.at(-2.9, 0, .02): bookcase(s, 2.4, 2.65, .34, 5, .8)
    s.block(-2.9, .2, 2.5, .45, h=2.7); s.spot("books", (-2.9, 1.25), (-2.9, 1.5, .4))
    with s.at(3.2, 0, .02): bookcase(s, 1.7, 2.65, .34, 5, .8)
    s.block(3.2, .2, 1.8, .45, h=2.7); s.lamp(.45, 2.7, .7, BULB, 40, .1, kind="spot", area=70, group="lamp"); s.lamp(.45, 1.75, 1.0, BULB, 11, .16, kind="spot", area=62, aim=(0, -.18, -1), group="lamp")          # the picture light also reaches into the safe
with on_wall(s, W, D, "left"): glazing(s, 0, .95, 1.6, 1.8, "win-arch", .42, 30, color=NIGHT); drape(s, -1.5, -.75, .1, 2.95, .1, "velvet", 5, tie=1.3, side=-1); drape(s, .75, 1.5, .1, 2.95, .1, "velvet", 5, tie=1.3, side=1); s.beam((-1.6, 2.98, .1), (1.6, 2.98, .1), .05, .05, "brass")
with s.at(.45, 0, .5): h = desk(s, 0, 0, 1.9, .9, .78, 180, mat="walnut") or .78
with s.at(.45, .78, .5):
    with s.props():
        s.lathe(-.6, 0, -.1, [(.09, 0), (.1, .02), (.02, .05), (.018, .3), (.03, .32)], 12, "brass"); s.beam((-.75, .36, -.1), (-.45, .36, -.1), .05, .02, "brass"); s.grid(lambda u, v: (-.78 + .36 * u, .33 + .09 * math.sin(v * math.pi * .5 + .2), -.01 - .16 * v), 6, 5, "green"); s.grid(lambda u, v: (-.42 - .36 * u, .325 + .09 * math.sin(v * math.pi * .5 + .2), -.01 - .16 * v), 6, 5, "glow")
        s.lathe(.62, 0, -.2, [(.04, 0), (.045, .1), (0, .1)], 9, "maroon"); s.beam((.62, .05, -.2), (.66, .24, -.22), .008, .008, "red"); s.box(.35, 0, -.25, .3, .06, .2, "brass")
    s.lamp(-.6, .3, .0, (1, .72, .36), 34, .1, group="lamp", glow=1.1); sheet(s, "flat-ledger", .02, .006, .1, .5, .36, 4); papers(s, -.25, .004, .2, 2, 12)
    s.spot("diary", (.05, 1.1), (.02, .1, .1))
with s.mover("drawer", .95, .52, .98, 0, w=.5, ghost=True, slide=.26): s.box(0, 0, -.18, .5, .15, .36, "walnut"); s.box(0, .02, .005, .46, .11, .02, "oak"); s.lathe(0, .06, .015, [(.02, 0), (0, .02)], 8, "brass"); s.box(.13, .045, .02, .07, .07, .02, "steel")
s.spot("drawer", (1.1, 1.75), (.95, .62, 1.0)); chair(s, .1, 1.5, 180, "walnut", arms=True, cushion="leather"); armchair(s, -2.8, 1.3, 120); rug(s, .3, .9, 3.6, 2.2)
with s.at(-2.0, 0, 2.0):
    with s.props(): s.lathe(0, 0, 0, [(.2, 0), (.05, .04), (.035, .5), (.26, .54), (.26, .57), (0, .57)], 14, "walnut"); s.lathe(-.05, .57, 0, [(.05, 0), (.06, .12), (.02, .2), (.02, .26), (0, .26)], 10, "amber"); tumbler(s, .1, .57, .05)
    s.round(0, 0, .28, .7)
with on_wall(s, W, D, "right"):                    # the way in, seen from inside
    sconce(s, -1.6, 2.2, .02, "lamp", 34); s.picture("pic:frame-horse", -2.2, 1.4, .05, .9, .84)
C0, C1, CL = W / 2 + .42, W / 2 + 3.85, 2.9        # the passage outside, and the steel door between
s.quad((W / 2, 0, CL), (C1, 0, CL), (C1, 0, -CL), (W / 2, 0, -CL), "floor"); s.quad((C0, H, -CL), (C1, H, -CL), (C1, H, CL), (C0, H, CL), "plaster")
s.wall((C0, CL), (C0, -CL), 0, H, "damask", holes=[(CL - .6, 0, CL + .6, 2.32)]); s.wall((C1, -CL), (C1, CL), 0, H, "damask"); s.wall((C0, -CL), (C1, -CL), 0, H, "damask"); s.wall((C1, CL), (C0, CL), 0, H, "damask"); rug(s, (C0 + C1) / 2, .1, 4.7, 1.7, 90)
for x0, z0, x1, z1 in ((C0, CL, C0, .75), (C0, -.75, C0, -CL), (C1, -CL, C1, CL), (C0, -CL, C1, -CL), (C1, CL, C0, CL)):
    L = math.hypot(x1 - x0, z1 - z0)
    with s.at((x0 + x1) / 2, 0, (z0 + z1) / 2, -math.degrees(math.atan2(z1 - z0, x1 - x0))): s.quad((-L / 2, 0, .035), (L / 2, 0, .035), (L / 2, 1.0, .035), (-L / 2, 1.0, .035), "panel"); s.box(0, 1.0, .04, L, .06, .08, "timber", skip="b"); s.box(0, 0, .05, L, .15, .05, "timber", skip="bu"); s.box(0, H - .16, .05, L, .16, .1, "walnut", skip="t")
s.block(W / 2 + .2, 0, .4, 1.4, h=1.0); s.lintel(W / 2 + .21, 0, .46, 1.3, 2.32); s.block(C1 + .15, 0, .3, CL * 2); s.block((C0 + C1) / 2, -CL - .15, 3, .3); s.block((C0 + C1) / 2, CL + .15, 3, .3)
with s.at(C0, 0, 0, 90):
    for k in (-1, 1): s.box(k * .68, 0, .03, .16, 2.4, .1, "iron", skip="b")
    s.box(0, 2.32, .03, 1.52, .16, .1, "iron"); s.box(-1.22, 1.08, .05, .6, .72, .06, "steel"); screen(s, -1.22, 1.45, .08, .46, "screen", 9); s.spot("lock", (-1.15, 1.15), (-1.22, 1.45, .15)); sconce(s, 1.6, 2.2, .04, "lamp", 40)
    with s.mover("door", -.6, 0, -.16, 0, w=1.2, open=-96): s.box(.6, 0, 0, 1.19, 2.31, .08, "steelplate"); s.box(1.06, 1.0, .06, .05, .2, .05, "brass"); s.box(1.06, 1.0, -.06, .05, .2, .05, "brass")
with s.at(C1, 0, 0, -90): s.picture("pic:frame-hill", 0, 1.45, .05, 1.25, .87); sconce(s, -1.7, 2.2, .04, "lamp", 30); sconce(s, 1.85, 2.2, .04, "lamp", 30); palm_pot(s, -2.35, .55, 1.6); s.box(0, 0, .24, 1.0, .72, .4, "walnut"); s.box(0, .72, .24, 1.08, .04, .48, "walnut"); s.block(0, .24, 1.1, .5, h=.8)
with s.at(C1, 0, 0, -90), s.props(): s.lathe(-.28, .76, .24, [(.05, 0), (.07, .02), (.035, .06), (.09, .16), (.10, .24), (.05, .33), (.06, .36), (.045, .36)], 18, "brass"); s.lathe(.28, .76, .24, [(.10, 0), (.11, .02), (.11, .05), (.02, .06), (.02, .10), (.085, .13), (.06, .22), (0, .25)], 16, "brass")
s.lamp((C0 + C1) / 2, 2.8, 0, RED, 40, .3, group="alarm")
with on_wall(s, W, D, "front"): s.picture("pic:frame-modern", 0, 1.45, .05, 1.3, 1.15); sconce(s, -1.5, 2.1, .02, "lamp", 26); sconce(s, 1.5, 2.1, .02, "lamp", 26); palm_pot(s, -3.5, .7, 1.6); palm_pot(s, 3.5, .7, 1.5)
s.lamp(0, 2.9, .5, RED, 100, .4, group="alarm")
s.person("nani", 6.3, -.35, (4.8, .3), talk=(5.9, .5)); s.person("bunty", 5.35, -1.4, (4.9, .6), talk=(5.8, -.8)); s.person("guard", 6.4, -2.4, (6.2, 2))
s.person("nani-in", 2.5, -.9, (.45, -3), talk=(1.9, -.5)); s.person("bunty-in", -1.2, -1.75, (.45, -3), talk=(-.6, -1.4), pose="lean")
s.data["bounds"] = [(-W / 2 + .02, D / 2 - .02), (W / 2 - .02, D / 2 - .02), (W / 2 - .02, .58), (C0 + .02, .58), (C0 + .02, CL - .02), (C1 - .02, CL - .02), (C1 - .02, -CL + .02), (C0 + .02, -CL + .02), (C0 + .02, -.58), (W / 2 - .02, -.58), (W / 2 - .02, -D / 2 + .02), (-W / 2 + .02, -D / 2 + .02)]
s.start("start", 6.55, 1.55, (4.9, .95)); s.start("inside", 3.6, 0, (0, -1)); s.fx("dust", 0, 0, 0); s.data["camera"] = {"dist": 2.5, "fov": 54, "pitch": .17}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 24 if fast else 128, sky=(.3, .4, .7), sky_power=.02, bounces=5, weights=lambda c, m: .5 if c.y > CEIL else 1)
