"""The stranger's room, upstairs at the inn. The bed on the left, his work table under the open window, the bolted door on the right.
The hat, the chair and the door move by themselves when the haunting is played back."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from rooms import *

s = Set("inn-room", 21); s.probe_step = .6
W, D, H = 7.2, 6.4, 2.75
s.group("candle", WARM, 1.25, .22); s.group("window", COLD, 1.6, 0)
shell(s, W, D, H, wall="lime", floor="floor", ceil="lime", dado=("panel", .95), beams=(-2.3, .4, 2.6), reveal=.3, reveal_mat="lime",
      holes={"back": [(.35, 1.12, 1.6, 2.45), (2.1, 0, 3.1, 2.15)]})
s.box(0, H - .22, -.9, W, .22, .2, "timber", skip="t")
with on_wall(s, W, D, "back"):
    # the open window: snow, roofs and the road beyond
    x, y, w, h = .975, 1.12, 1.25, 1.33
    vista(s, "pic:view-street", x + .02, y - .35, -1.05, 2.5, 2.62, back=-.32)
    s.box(x, y - .06, -.05, w + .18, .06, .42, "timber")
    for k in (-1, 1): s.box(x + k * (w / 2 - .03), y, -.24, .06, h, .07, "timber", skip="ut"); s.box(x + k * (w / 2 + .05), y - .02, .015, .1, h + .1, .05, "timber", skip="b")
    s.box(x, y + h - .06, -.24, w, .06, .07, "timber"); s.box(x, y, -.24, w, .05, .07, "timber"); s.box(x, y + h, .02, w + .3, .13, .07, "timber", skip="b"); s.box(x, y, -.24, .05, h, .07, "timber", skip="ut")
    def lattice(w, h, n=5, m=7):
        with s.props():
            for a, b in (((-w / 2, 0, 0), (-w / 2, h, 0)), ((w / 2, 0, 0), (w / 2, h, 0)), ((-w / 2, .02, 0), (w / 2, .02, 0)), ((-w / 2, h - .02, 0), (w / 2, h - .02, 0))): s.beam(a, b, .045, .045)
            st = w / n * 1.0
            for sgn in (-1, 1):
                c = -h
                while c < w + h:
                    p = []
                    for X, Y_ in ((0, (0 - c) * sgn if sgn > 0 else c), (w, (w - c) if sgn > 0 else c - w)): p.append((X, Y_))
                    (x0, y0), (x1, y1) = p
                    # cut the slanting lead to the frame
                    t0, t1 = 0.0, 1.0; dy = y1 - y0
                    for lim, up in ((0, True), (h, False)):
                        if dy:
                            t = (lim - y0) / dy
                            if (dy > 0) == up: t0 = max(t0, t)
                            else: t1 = min(t1, t)
                    if t1 - t0 > .03: s.beam((x0 + (x1 - x0) * t0 - w / 2, y0 + dy * t0, 0), (x0 + (x1 - x0) * t1 - w / 2, y0 + dy * t1, 0), .009, .009, "lead", ends=False)
                    c += st
    with s.at(x + w / 4, y + .05, -.22): lattice(w / 2 - .05, h - .12, 4)
    with s.at(x - w / 2 + .04, y + .05, -.2, -108), s.at(w / 4, 0, 0): lattice(w / 2 - .05, h - .12, 4)
    s.lamp(x, y + h * .55, .12, COLD, 105, kind="area", area=(w * .85, h * .85), aim=(-.12, -.55, 1), group="window"); s.lamp(-.9, 2.3, 2.6, COLD, 22, kind="area", area=(3, 1.5), aim=(0, -1, .6), group="window")
    # the door, bolted from the inside
    s.face([(2.1, 0, -.3), (3.1, 0, -.3), (3.1, 2.15, -.3), (2.1, 2.15, -.3)], "black")
    def bolts(x):
        for yy in (1.74, .72): s.beam((x - .48, yy, .08), (x - .1, yy, .08), .035, .035, "steel"); s.box(x - .4, yy - .035, .065, .05, .07, .03, "iron"); s.box(x - .2, yy - .035, .065, .05, .07, .03, "iron")
        s.box(x - .36, 1.02, .07, .17, .2, .05, "iron"); s.lathe(x - .36, 1.1, .1, [(.018, 0), (.018, .012), (0, .012)], 8, "brass"); s.beam((x - .36, 1.08, .12), (x - .36, .93, .125), .012, .012, "brass"); s.beam((x - .39, .93, .125), (x - .33, .93, .125), .02, .012, "brass")
    leaf(s, "door", 2.6, "door-cottage", 1.0, 2.15, -.05, hinge=1, on=bolts)
    for k in (-1, 1): s.box(2.6 + k * .57, 0, .03, .14, 2.18, .1, "timber", skip="bu")
    s.box(2.6, 2.15, .04, 1.38, .17, .13, "timber", skip="b")
    frame(s, "frame-hill", -.55, 1.72, .62)
    for a in (-3.5, 1.86): s.box(a, .98, .03, .14, H - .98, .07, "timber", skip="bu")
s.exit("to-bar", (2.45, -1.95), (2.6, 1.3, -3.2), door="door"); s.spot("lock", (2.15, -1.95), (2.24, 1.1, -3.12))

bed(s, -2.35, -1.95, 1.4, 2.1)
with s.mover("hat", -1.65, 1.2, -3.0, 0): hat(s, 0, 0, 0, rz=-28, rx=14)
with s.mover("chair", -.95, 0, -2.35, 14, pose=[1.2, .85, .1, -1.25, 1.75, 0]):            # it flies when they think back
    chair(s, 0, 0, 0, arms=True, block=False, cushion="tan")
s.round(-.95, -2.35, .3, .9)
h = table(s, .95, -2.62, 1.45, .72, drawer=True, block=True)
T = -2.62
with s.props():
    flask(s, .38, h, T - .1, .26); flask(s, .55, h, T - .2, .2); flask(s, .5, h, T + .1, .15); bottle(s, .72, h, T - .18, .2, "amber", .034, True); bottle(s, .82, h, T - .1, .16, "brown", .03, True); bottle(s, .92, h, T - .22, .22, "bottle", .032); bottle(s, .28, h, T + .12, .13, "teal", .028); s.lathe(.66, h, T + .05, [(.05, 0), (.052, .012), (0, .012)], 12, "glass")
sheet(s, "notebook", .98, h + .006, T + .12, .42, .29, 8); papers(s, 1.35, h + .003, T + .1, 3, 24)
candle(s, 1.3, h, T - .16, group="candle", power=30, glow=1.1); s.lamp(1.3, h + .5, T + .25, WARM, 26, size=.12, group="candle")
quill(s, 1.12, h, T - .2); books_flat(s, .12 + .2, h, T + .0 + .02, 0)
with s.props(): books_flat(s, 1.92, 0, -2.9, 5, 12)
# his clothes, and the bandages he always wore, left lying on the floor
heap(s, .55, -1.15, 1.25, .8, .2, "charcoal", 20, 5); heap(s, 1.05, -.88, .62, .48, .13, "brown", -30, 8); heap(s, -.35, -1.2, .5, .4, .1, "navy", 70, 11)
with s.props():
    s.beam((.16, .05, -.98), (-.18, .03, -.62), .13, .06, "charcoal"); s.beam((.9, .05, -1.38), (1.32, .03, -1.5), .13, .06, "charcoal")
ribbon(s, [(-.55, -.75), (-.2, -.5), (.1, -.72), (.42, -.42), (.8, -.55), (1.05, -.3)]); ribbon(s, [(1.5, -1.3), (1.78, -1.05), (1.6, -.72), (1.95, -.5), (2.2, -.72)]); ribbon(s, [(-.9, -1.15), (-.7, -.85), (-1.0, -.6), (-.72, -.35)]); coil(s, .28, .01, -.42); coil(s, 1.62, .05, -1.32, rx=90); coil(s, -.6, .01, -.95, .05, .055); coil(s, 1.98, .01, -1.02)
rug(s, .2, .75, 2.2, 1.35, 4)
with on_wall(s, W, D, "left"):
    with s.at(-.2, 0, 0): cupboard(s, 1.15, .88, .5, 2); 
    with s.props(): s.lathe(-.35, .92, .28, [(.1, 0), (.17, .06), (.19, .1), (.17, .1), (.09, .02), (0, .02)], 16, "white"); s.lathe(.1, .92, .26, [(.07, 0), (.1, .08), (.09, .17), (.05, .24), (.065, .28), (.05, .28), (0, .2)], 14, "white"); s.box(-.62, .92, .2, .2, .03, .3, "linen")
    frame(s, "frame-man", -.2, 1.75, .42); s.block(-.2, .25, 1.2, .56, h=.9)
with on_wall(s, W, D, "right"):
    pegs(s, 1.4, 1.75, ("coat",), .8)
    with s.at(-.8, 0, .32), s.props(): s.box(0, 0, 0, 1.0, .42, .5, "timber"); s.box(0, .42, 0, 1.04, .1, .54, "timber"); [s.box(k, 0, 0, .05, .53, .56, "brass") for k in (-.38, .38)]; s.box(0, .34, .27, .12, .14, .02, "brass")
    s.block(-.8, .32, 1.05, .56, h=.5)
with on_wall(s, W, D, "front"): frame(s, "frame-horse", 1.6, 1.8, .55); frame(s, "frame-hill", -1.4, 1.75, .8)
chair(s, 2.9, 2.2, -140)
s.spot("bed", (-1.2, -1.1), (-2.2, .65, -1.9)); s.spot("hat", (-1.12, -1.45), (-1.62, 1.25, -2.98)); s.spot("chair", (-.72, -1.55), (-.95, .75, -2.4)); s.spot("clothes", (.45, .05), (.55, .15, -1.1)); s.spot("table", (.2, -1.95 + .15), (.9, .9, -2.6)); s.spot("reenact", (.75, 1.65), (.75, .05, 1.65))
s.start("start", 1.9, -1.45, (0, 1.2)); s.start("inn-bar", 1.95, -1.55, (-.3, .6)); s.fx("dust", 0, 1.2, 0)
s.data["camera"] = {"dist": 2.5, "fov": 56, "pitch": .2}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 32 if fast else 112, sky=(.32, .42, .7), sky_power=.035, bounces=5, weights=lambda c, m: .55 if c.y > 2.5 else 1.3 if m == "floor" and c.y < .1 else 1)
