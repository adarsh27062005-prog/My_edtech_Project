"""The theatre shop in Drury Lane: wigs, whiskers, hats and costumes by lamplight, and a till with nothing in it."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import players
from rooms import *

s = Set("drury-lane", 41); s.probe_step = .7
W, D, H = 9.8, 7.8, 3.5
s.group("lamps", WARM, 1.25, .08); s.group("window", COLD, 1.0, 0)
UP = 1.4                                                   # the stairs meet the back wall this high
shell(s, W, D, H, wall="plaster", floor="floor", ceil="lime", dado=("panel", .95), beams=(-3.1, 0, 3.1), reveal=.3, cornice="timber",
      holes={"back": [(3.42, UP, 4.62, 3.36)], "front": [(-.62, 0, .62, 2.3), (-3.75, .55, -1.35, 2.6), (1.35, .55, 3.75, 2.6)]})
r = s.rng


def hatbox(x, y, z, rad, h, mat, band_="cream"):
    s.lathe(x, y, z, [(rad, 0), (rad, h * .74)], 18, mat); s.lathe(x, y + h * .72, z, [(rad * 1.05, 0), (rad * 1.05, h * .26), (rad * .98, h * .28), (0, h * .28)], 18, mat); s.lathe(x, y + h * .74, z, [(rad * 1.06, 0), (rad * 1.06, .03)], 18, band_)
    s.box(x, y, z + rad * 1.0, .035, h * .74, .012, band_)


def top_hat(x, y, z, mat="black", tilt=0, ry=0, k=1.0):
    with s.at(x, y, z, ry, tilt, s=k), s.props(): headgear(s, mat, .152, .083, [(.0815, .06), (.0820, .12), (.0865, .178), (.0850, .189), (.0780, .1925), (0, .1915)], .026, 0., "maroon" if mat != "black" else "charcoal", .034, 28)


def wig(x, y, z, kind, ry=0, k=1.):
    """A wig on its wooden head."""
    with s.at(x, y, z, ry, s=k), s.props(): players.wig(s, kind)


def shown(x, y, z, what, ry=0, k=1., h=.20):
    """Something for the face on its brass stand."""
    with s.at(x, y, z, ry, s=k), s.props(): players.on_stand(s, what, h)


def whiskers(x, y, z, m, ry=0, **k):
    with s.at(x, y, z, ry), s.props(): players.card(s, m, **k)


with on_wall(s, W, D, "back"):
    # wigs and whiskers, floor to ceiling on the left
    with s.at(-3.75, 0, 0):
        shelves(s, 2.1, 2.55, .42, [.98, 1.5, 2.02], .0, back="panel"); cupboard(s, 2.02, .9, .4, 3)
        for j, (m, k) in enumerate((("black", {}), ("brown", dict(kind="cloth-green", w=1.12, curl=-.6)), ("ginger", dict(w=.9, curl=1.6)), ("ash-hair", dict(kind="navy", w=1.1, curl=.4)))): whiskers(-.74 + j * .49, .98, .26, m, r.uniform(-7, 7), seed=j + 3, **k)
        for j in range(3): whiskers(-.50 + j * .49, .98, .09, ("ginger", "black", "brown")[j], r.uniform(-5, 5), w=(1.1, .8, 1.)[j], curl=(-.5, 1.4, .6)[j], seed=j + 9)
        for i, (y, kinds) in enumerate(((1.5, ("black", "judge", "brown", "red")), (2.02, ("red", "brown", "black", "judge")))):
            for j, k in enumerate(kinds): wig(-.72 + j * .48, y, .2 + r.uniform(-.02, .02), k, r.uniform(-16, 16), .96)
        hatbox(-.6, 2.62, .22, .19, .24, "navy"); hatbox(.0, 2.62, .2, .22, .2, "green"); hatbox(.55, 2.62, .23, .17, .27, "maroon"); s.lathe(.55, 2.9, .23, [(.13, 0), (.13, .15), (0, .15)], 16, "tan")
        s.block(0, .24, 2.15, .52, h=2.6)
    # the rail of costumes
    with s.at(-1.55, 0, 0):
        s.box(0, 2.12, .3, 2.2, .05, .62, "timber"); s.quad((-1.1, 0, .01), (1.1, 0, .01), (1.1, 2.12, .01), (-1.1, 2.12, .01), "panel"); s.tube((-1.08, 1.98, .3), (1.08, 1.98, .3), .016, seg=8, mat="brass")
        s.picture("pic:rail-costumes", 0, .12, .30, 2.12, 1.86); s.lamp(0, 2.0, .9, WARM, 30, size=.2, group="lamps")
        [shown(x, 2.17, .30, w, ry, k, h) for x, w, ry, k, h in ((-.86, players.domino, 10, 1.25, .17), (-.40, players.fool, 4, 1.2, .15), (.06, players.false_nose, -3, 1.25, .16), (.50, players.domino, -8, 1.25, .17), (.92, players.fool, -12, 1.2, .15))]; s.box(0, .0, .3, 2.1, .1, .55, "timber")
        s.block(0, .3, 2.25, .65, h=2.2)
    # hats
    with s.at(1.15, 0, 0):
        shelves(s, 2.4, 2.45, .42, [.98, 1.36, 1.74, 2.1], .0); cupboard(s, 2.3, .9, .4, 3)
        with s.props():
            for i, y in enumerate((.98, 1.36, 1.74)):
                for j in range(6 if i != 1 else 5):
                    if (i, j) in ((1, 3), (0, 1)): continue                              # gaps where something is missing
                    top_hat(-.98 + j * (.39 if i != 1 else .48), y, .21, ("black", "felt", "black", "charcoal", "black", "greatcoat")[(j + i) % 6], ry=r.uniform(0, 90), k=1.05)
            hatbox(-.85, 2.1, .22, .17, .26, "tan"); hatbox(-.38, 2.1, .2, .19, .22, "teal"); hatbox(.55, 2.1, .22, .2, .27, "maroon"); hatbox(.98, 2.1, .2, .15, .2, "enamel")
            hatbox(-.7, 2.52, .24, .23, .27, "green"); hatbox(-.66, 2.8, .24, .18, .2, "navy"); hatbox(.1, 2.52, .24, .21, .24, "tan"); hatbox(.72, 2.52, .24, .22, .28, "maroon")
        s.block(0, .24, 2.45, .52, h=2.6)
    # bare pegs: the big coat and the large hat are gone
    with s.at(2.88, 0, 0):
        for y in (1.72, 2.3): s.box(0, y, .03, .82, .1, .035, "oak", skip="b"); [s.beam((-.3 + i * .2, y + .05, .04), (-.3 + i * .2, y + .08, .13), .02, .02, "brass") for i in range(4)]
        with s.props(): f = lambda u, v: (-.31 + .2 * (u - .5) * (.55 + .6 * (1 - v)), 1.76 - .82 * (1 - v), .1 + .05 * math.sin(u * 8) * (1 - v)); s.grid(f, 8, 5, "brown"); s.grid(lambda u, v: f(1 - u, v), 8, 5, "brown")
# the stairs to the storeroom, going on up behind the wall
with s.at(4.02, 0, -D / 2 + 7 * .27): stairs(s, 7, 1.1, .2, .27, rail_=(True, False)); s.block(0, -.95, 1.2, 1.95, h=2.2)
with s.at(4.02, UP, -D / 2 - .02):
    for i in range(6): s.box(0, i * .2, -.3 - i * .27 - .13, 1.14, .2, .27, "oak", skip="btu"); s.box(0, (i + 1) * .2 - .035, -.3 - i * .27 - .11, 1.18, .035, .32, "floor")
    s.quad((-.6, 0, 0), (.6, 0, 0), (.6, .0, -.32), (-.6, .0, -.32), "floor")
    for k in (-1, 1): q = [(k * .6, 0, 0), (k * .6, 0, -2.2), (k * .6, 3.2, -2.2), (k * .6, 3.2, 0)]; s.face(q if k < 0 else q[::-1], "plaster")
    s.quad((-.6, 0, -2.2), (.6, 0, -2.2), (.6, 3.2, -2.2), (-.6, 3.2, -2.2), "plaster"); s.quad((-.6, 3.2, -2.2), (.6, 3.2, -2.2), (.6, 3.2, 0), (-.6, 3.2, 0), "soot"); s.lamp(.1, 2.6, -1.6, WARM, 14, size=.1, group="lamps")
with s.at(4.02, 0, -D / 2):
    for k in (-1, 1): s.box(k * .67, UP - .02, .02, .13, 2.0, .1, "oak", skip="b")
    s.box(0, 3.36, .02, 1.5, .12, .1, "oak", skip="b")
s.spot("stairs", (3.05, -1.35), (3.95, 1.55, -3.1))

with on_wall(s, W, D, "right"):
    # wall lamp, an umbrella stand, a tall mirror
    with s.props(): s.box(.35, 1.8, .03, .12, .3, .05, "brass"); s.beam((.35, 1.92, .04), (.35, 1.86, .24), .03, .03, "brass"); s.lathe(.35, 1.84, .26, [(0, 0), (.06, .01), (.075, .05), (.045, .1), (.03, .12)], 20, "brass"); s.lathe(.35, 1.96, .26, blown([(.03, 0), (.052, .06), (.034, .15), (.027, .26)], 4), 20, "glow")
    s.lamp(.35, 2.06, .3, WARM, 58, size=.08, group="lamps", glow=1.7)
    with s.at(1.75, 0, 0):
        with s.props(): s.lathe(0, 0, .3, [(.17, 0), (.18, .02), (.16, .05), (.17, .5), (.19, .52), (.165, .5), (.15, .06), (0, .05)], 14, "brass")
        with s.props():
            for a, L, m in ((-.06, .95, "black"), (.05, 1.0, "walnut"), (.0, .9, "maroon"), (.09, .88, "green")): s.tube((a, .06, .3 + a * .6), (a * 2.4, L, .3 - a * 1.4), .016 if m == "walnut" else .034, .012, 7, m); s.tube((a * 2.4, L, .3 - a * 1.4), (a * 2.4 + .06, L + .05, .3 - a * 1.4), .012, seg=6, mat="oak")
        s.round(0, .3, .2, .9)
    with s.at(-1.75, .02, .32, 14):
        s.box(0, .16, 0, .86, 1.75, .05, "oak"); s.quad((-.36, .24, .028), (.36, .24, .028), (.36, 1.83, .028), (-.36, 1.83, .028), "steel"); s.box(0, 1.91, 0, .95, .07, .08, "oak")
        for k in (-1, 1): s.beam((k * .5, 0, -.1), (k * .47, 1.45, 0), .06, .06, "oak"); s.beam((k * .5, .03, -.26), (k * .5, .03, .26), .07, .06, "oak")
    s.block(-1.75, .32, 1.05, .5, 14, 1.9)
with on_wall(s, W, D, "left"):
    # dress stands and a trunk of velvet
    for x, n, w in ((2.55, "stand-dress", .98), (1.5, "stand-coat", .82)):
        with s.at(x, 0, .55, 12 - 24 * (x < 2)): s.picture(f"cut:{n}", 0, 0, 0, w, w / (.552 if n == "stand-dress" else .458)); s.round(0, 0, .3, 1.7)
    frame(s, "frame-man", -.3, 2.05, .62); frame(s, "frame-horse", -1.25, 2.15, .55); frame(s, "frame-hill", .35, 1.5, .42)
    with s.at(-1.15, 0, .5):
        s.box(0, 0, 0, 1.15, .5, .62, "oak"); s.box(0, .08, 0, 1.18, .05, .65, "brass"); s.box(0, .4, 0, 1.18, .05, .65, "brass")
        with s.at(0, .52, -.3, 0, -68): s.box(0, 0, .31, 1.15, .1, .62, "oak")
        soft(s, -.2, .44, .02, .8, .22, .48, "velvet"); soft(s, .28, .45, .0, .5, .2, .44, "purple"); s.block(0, 0, 1.2, .7, h=.8)
    with s.props(): g = lambda u, v: (-.75 + .3 * u, .5 - .42 * v, .84 + .05 * math.sin(v * 5 + u * 3)); s.grid(lambda u, v: g(u, 1 - v), 5, 6, "enamel")

with on_wall(s, W, D, "front"):                                         # x here runs right to left of the plan
    s.face([(-.62, 0, -.28), (.62, 0, -.28), (.62, 2.3, -.28), (-.62, 2.3, -.28)], "black"); leaf(s, "door", 0, "door-shop", 1.24, 2.3, -.05)
    for k in (-1, 1): s.box(k * .69, 0, .03, .15, 2.32, .1, "oak", skip="bu")
    s.box(0, 2.3, .04, 1.6, .18, .13, "oak", skip="b"); s.exit("to-street", (0, 1.05), (0, 1.4, .1), door="door")
    for x in (-2.55, 2.55):
        # the display platforms, seen from behind their curtains
        s.box(x, .5, -.12, 2.5, .06, .4, "floor"); fronts.pane(s, x - 1.2, .55, x + 1.2, 2.6, -.29, "out", (4, 2))
        for d, what, ry in ((-.70, "judge", 14), (-.35, players.domino, 6), (.0, players.false_nose, 0), (.35, "red", -6), (.72, players.fool, -14)) if x < 0 else ((-.72, players.domino, 14), (-.36, "brown", 8), (.02, players.fool, 0), (.38, "black", -8), (.72, players.false_nose, -14)):
            wig(x + d, .56, -.11, what, ry, 1.05) if isinstance(what, str) else shown(x + d, .56, -.09, what, ry, 1.3, .18)
        whiskers(x - .53, .56, .02, "black" if x < 0 else "ginger", 10, curl=1.4); whiskers(x + .17, .56, .02, "brown", -4, kind="cloth-green", w=1.1, curl=-.5, seed=5)
        with s.props(): [s.box(x - 1.2 + i * .6, .55, -.27, .05, 2.05, .04, "green", skip="b") for i in range(5)]; s.box(x, 1.6, -.27, 2.4, .05, .04, "green", skip="b")
        s.tube((x - 1.4, 2.72, .12), (x + 1.4, 2.72, .12), .022, seg=8, mat="brass"); drape(s, x - 1.38, x - .72, .5, 2.7, .12, folds=5, deep=.05, tie=1.3, side=-1); drape(s, x + .72, x + 1.38, .5, 2.7, .12, folds=5, deep=.05, tie=1.3, side=1)
        s.lamp(x, 1.75, .22, COLD, 60, kind="area", area=(1.5, 1.6), aim=(0, -.3, 1), group="window"); panels(s, 2.6, 0, .5, 4, .04, "oak", "panel") if False else None

# ------------------------------------------------ the counter
cx, cz, cw, cd, ch = .35, -.95, 4.5, .78, 1.0
with s.at(cx, 0, cz):
    s.box(0, ch - .05, 0, cw + .1, .06, cd + .1, "floor", turn=True); s.box(0, 0, -cd / 2 + .02, cw, ch - .05, .04, "oak"); s.box(0, 0, .02, cw + .02, .16, cd - .04, "oak", skip="tu")
    for k in (-1, 1): s.box(k * (cw / 2 - .03), .16, 0, .06, ch - .21, cd, "oak")
    for i in range(4): s.box(-cw / 2 + .04 + i * (cw - .08) / 3, .16, cd / 2 - .04, .08, ch - .21, .08, "oak", skip="tu")
    s.box(0, ch - .13, cd / 2 - .04, cw, .08, .08, "oak", skip="tu"); s.box(0, .16, .02, cw - .1, .03, cd - .1, "felt", skip="u"); s.box(0, .52, -.03, cw - .1, .025, cd - .2, "steam")
    s.quad((-cw / 2, .16, -cd / 2 + .06), (cw / 2, .16, -cd / 2 + .06), (cw / 2, ch - .1, -cd / 2 + .06), (-cw / 2, ch - .1, -cd / 2 + .06), "felt")
    with s.props():
        def nose(x, y, z, k=1.0): s.lathe(x, y, z, [(.03 * k, 0), (.032 * k, .012), (.02 * k, .035 * k), (.017 * k, .055 * k), (0, .068 * k)], 9, "flesh")
        def specs(x, y, z, m="ink"):
            for k in (-1, 1): s.tube((x + k * .035, y + .028, z - .004), (x + k * .035, y + .028, z + .004), .026, seg=12, mat=m); s.beam((x + k * .062, y + .035, z), (x + k * .066, y + .035, z - .1), .006, .006, "brass")
            s.beam((x - .012, y + .034, z), (x + .012, y + .034, z), .006, .006, "brass")
        for i, x in enumerate((-1.9, -1.72, -1.55, -1.2)): nose(x, .545, .1 + .04 * (i % 2), 1.3)
        for x in (-1.85, -1.5, -1.15): s.box(x, .19, .08, .24, .1, .2, "maroon"); s.box(x, .29, .08, .2, .01, .16, "cream")
        for x in (-.55, -.25, .08, .4): specs(x, .545, .1, "ink" if x != .08 else "steel")
        for x in (-.5, -.05, .4): s.lathe(x, .19, .06, [(.1, 0), (.1, .12), (0, .12)], 14, "green" if x else "tan")
        def roll(x, y, z, r=.032, h=.07, a=0):
            """A rolled bandage lying down, its end hanging loose."""
            with s.at(x, y + r, z, a, 90): s.lathe(0, -h / 2, 0, [(0, 0), (r * .25, 0), (r * .3, .002), (r * .96, 0), (r, .004), (r, h - .004), (r * .96, h), (r * .3, h - .002), (r * .25, h), (0, h)], 12, "linen"); s.lathe(0, h / 2 - .001, 0, [(r * .62, 0), (r * .66, .003)], 12, "tan")
            with s.at(x, y, z, a): s.quad((0, .003, h / 2), (r * 2.4, .003, h / 2), (r * 2.4, .003, -h / 2), (0, .003, -h / 2), "linen")
        for i, x in enumerate((.95, 1.1, 1.25, 1.4)): roll(x, .545, .12, a=8 * (i % 3) - 6)
        for i, x in enumerate((1.02, 1.17, 1.32)): roll(x, .609, .12, a=5 - 7 * (i % 2))
        for i, x in enumerate((1.0, 1.2, 1.4, 1.62, 1.82)): roll(x, .19, .07, .042, .09, 6 - 9 * (i % 2))
        for i, x in enumerate((1.1, 1.3)): roll(x, .274, .07, .042, .09, 4)
        # on top
        nose(-1.05, ch + .01, .16, 1.35); nose(-1.25, ch + .01, .06, 1.2); specs(-.62, ch + .01, .2); roll(-.2, ch + .01, .14, .034, .055, 20); ribbon(s, [(-.18, .16), (-.06, .24), (.04, .2), (.12, .26)], .05, "linen", ch + .012, .015)
        s.lathe(-1.78, ch + .01, -.06, [(.1, 0), (.105, .015), (.03, .03), (.024, .12), (.06, .17), (.075, .22), (.045, .27), (.036, .29)], 14, "brass"); s.lathe(-1.78, ch + .29, -.06, blown([(.036, 0), (.06, .07), (.04, .18), (.032, .3)], 4), 20, "glow")
        for q in range(3): s.box(-2.05 + q * .06, ch + .01 + q * .05, .18 - q * .01, .3, .05, .22, ("green", "tan", "maroon")[q], ry=q * 9)
    s.lamp(-1.78, ch + .48, -.02, WARM, 66, size=.09, group="lamps", glow=1.6)
    sheet(s, "flat-ledger", .42, ch + .016, .1, .56, .35, -3)
    # the till, its drawer hanging open
    with s.at(1.6, ch + .01, -.06):
        s.box(0, 0, 0, .52, .12, .42, "brass"); s.box(0, .12, -.03, .46, .3, .34, "enamel"); s.box(0, .42, -.05, .5, .05, .36, "brass"); s.box(0, .47, -.06, .36, .1, .06, "brass"); s.quad((-.15, .485, -.028), (.15, .485, -.028), (.15, .555, -.028), (-.15, .555, -.028), "cream")
        with s.at(0, .13, .15, 0, -26):
            for i in range(3):
                for j in range(4): s.lathe(-.16 + j * .107, .05 + i * .08, .0, [(.022, 0), (.022, .012), (0, .014)], 9, "cream" if i else "ink")
        s.box(.28, .22, 0, .03, .03, .03, "brass"); s.beam((.29, .24, 0), (.34, .3, .1), .02, .02, "brass"); s.lathe(.34, .3, .1, [(.02, 0), (.025, .03), (0, .06)], 7, "walnut")
        # nothing in it
        with s.at(0, .015, .21, 0, 7):
            s.box(0, 0, .15, .46, .015, .32, "oak"); s.box(0, 0, .31, .46, .09, .02, "brass"); s.box(-.225, 0, .15, .015, .08, .32, "oak"); s.box(.225, 0, .15, .015, .08, .32, "oak")
            for x in (-.11, 0, .11): s.box(x, .01, .15, .01, .05, .3, "oak")
            s.lathe(0, .03, .325, [(.018, 0), (.018, .02), (0, .03)], 8, "brass")
s.block(cx, cz, cw + .1, cd + .1, h=1.05)
oil_lamp(s, -.75, 2.42, -.55, group="lamps", power=150, hang=.78, glow=2.2); oil_lamp(s, 2.75, 2.5, 1.1, group="lamps", power=90, hang=.7, glow=1.9); oil_lamp(s, -3.2, 2.5, .9, group="lamps", power=90, hang=.7, glow=1.9); oil_lamp(s, -3.5, 2.46, -2.55, group="lamps", power=46, hang=.74, glow=1.5); oil_lamp(s, 1.35, 2.46, -2.55, group="lamps", power=46, hang=.74, glow=1.5)
rug(s, -.2, 1.35, 3.6, 2.1, 0)
# signs of a struggle: a chair knocked over, a hatbox rolled away, papers
with s.at(-2.75, .22, .35, 35, 0, 84): chair(s, 0, 0, 0, block=False)
s.block(-2.75, .3, .7, .6, 35, .5)
with s.at(1.9, .19, .55, 20, 88): hatbox(0, -.12, 0, .19, .24, "teal")
top_hat(2.2, .012, 1.25, "black", 0, 30); sheet(s, "flat-news", -1.9, .014, .9, .42, .36, 30)
with s.props():
    for x, z, a in ((-1.35, .55, 20), (-2.2, 1.35, 75), (1.2, .4, 140)): 
        with s.at(x, .014, z, a): s.quad((-.1, 0, .07), (.1, 0, .07), (.1, 0, -.07), (-.1, 0, -.07), "paper")

s.spot("stock-book", (.77, .1), (.77, 1.1, -.84)); s.spot("till", (1.95, .1), (1.95, 1.25, -.9)); s.spot("wigs", (-3.5, -2.35), (-3.7, 1.75, -3.6))
s.person("shopkeeper", -.55, -1.95, (-.5, 2), talk=(-.45, .12), pose="stand")
s.start("start", 0, 2.6, (.2, -1)); s.start("london-street", 0, 2.6, (.2, -1)); s.fx("dust", 0, 1.2, 0)
s.data["camera"] = {"dist": 2.8, "fov": 54, "pitch": .15}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 768 if fast else 1536, 24 if fast else 112, sky=(.05, .055, .07), sky_power=.5, bounces=5)
