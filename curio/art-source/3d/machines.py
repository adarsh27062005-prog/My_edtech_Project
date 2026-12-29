"""Machines and wares as real things: fuse boxes, switches, meters, a generator, a van, sweets, bangles, tools, balloons.

Like the doors and windows in fronts.py, most of them stand in for a painted picture and fill the same rectangle: middle of
the foot at the origin, facing +z, w wide and h high. The knife switch has a lever of its own (a mover): upright it is on,
leaning out it is off."""
from fronts import *
from bombay import TYRE, hose, letter, wheel


# ------------------------------------------------ small tools
@contextmanager
def squash(s, x, y, z):
    """Everything built inside is stretched by these three numbers."""
    old = s.M; s.M = old @ Matrix.Diagonal((x, y, z, 1))
    try: yield s
    finally: s.M = old


def roll(s, x, y, z, profile, m, seg=24, uvk=None):
    """Something turned on a lathe that lies along x. profile: (radius, how far along)."""
    with s.at(x, y, z, rz=-90): s.lathe(0, 0, 0, profile, seg, m, uvk=uvk)


def plate(s, pts, z, d, m):
    """A flat shape cut out of a sheet d thick, its back at z. Corners anticlockwise."""
    s.face([(x, y, z + d) for x, y in pts], m)
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]): s.quad((ax, ay, z), (bx, by, z), (bx, by, z + d), (ax, ay, z + d), m)


def rim(s, x0, y0, x1, y1, w, z, d, m):
    """Four rails just inside a rectangle, w wide, from z to z + d."""
    for y in (y0, y1 - w): s.box((x0 + x1) / 2, y, z + d / 2, x1 - x0, w, d, m)
    for x in (x0 + w / 2, x1 - w / 2): s.box(x, y0 + w, z + d / 2, w, y1 - y0 - 2 * w, d, m, skip="tu")


def torus(s, x, y, z, R, r, m, n=24, seg=8, flat=False):
    """A closed ring of round bar, facing the viewer or lying flat."""
    def f(u, v): a, b = math.tau * v, math.tau * (u if flat else -u); q, e = R + r * math.cos(b), r * math.sin(b); return (x + q * math.cos(a), y + e, z + q * math.sin(a)) if flat else (x + q * math.cos(a), y + q * math.sin(a), z + e)
    s.grid(f, seg, n, m)


def meter(s, x, y, z, r, at=.62, edge="black", face="cream", red=False, n=10):
    """A round instrument with a needle. at: where the needle stands, 0 to 1."""
    disc(s, x, y, z, [(r * 1.17, 0), (r * 1.17, r * .16), (r * 1.10, r * .24), (r * 1.0, r * .24), (r * .985, r * .08)], edge, 32); disc(s, x, y, z + r * .10, [(r, 0), (0, .0004)], face, 32)
    A = lambda t: math.radians(222 - 264 * t); f = lambda a, R, e, d=.0: (x + (math.cos(a) * R - math.sin(a) * e) * r, y + (math.sin(a) * R + math.cos(a) * e) * r, z + r * .10 + .0015 + d)
    if red:
        for i in range(8): a, b = A(.76 + .24 * i / 8), A(.76 + .24 * (i + 1) / 8); s.face([f(b, .78, 0), f(a, .78, 0), f(a, .90, 0), f(b, .90, 0)][::-1], "red")
    for i in range(n * 2 + 1): a = A(i / (2 * n)); k, e = (.68, .017) if i % 2 == 0 else (.80, .009); s.face([f(a, k, e, .0006), f(a, k, -e, .0006), f(a, .90, -e, .0006), f(a, .90, e, .0006)], "black")
    for i in range(24): a, b = A(i / 24), A((i + 1) / 24); s.face([f(b, .895, 0, .0004), f(a, .895, 0, .0004), f(a, .925, 0, .0004), f(b, .925, 0, .0004)][::-1], "black")
    a = A(at); s.face([f(a, -.24, .045, .006), f(a, -.24, -.045, .006), f(a, .80, -.008, .006), f(a, .80, .008, .006)], "black"); disc(s, x, y, z + r * .10 + .005, [(r * .11, 0), (r * .09, .006), (0, .008)], "brass", 14)
    disc(s, x, y - r * .52, z + r * .10, [(r * .07, 0), (r * .06, .003), (0, .004)], "brass", 10)


def cartridge(s, x, y0, y1, z, r):
    """A porcelain fuse with brass ends, standing."""
    L = y1 - y0; c = r * 1.3
    s.lathe(x, y0, z, [(0, 0), (r * .9, 0), (r, r * .12), (r, c - r * .1), (r * .93, c), (r * .8, c)], 18, "brass"); s.lathe(x, y0 + c, z, [(r * .88, 0), (r * .90, L * .03), (r * .90, L * .97 - 2 * c), (r * .88, L - 2 * c)], 18, "white"); s.lathe(x, y1 - c, z, [(r * .8, 0), (r * .93, 0), (r, r * .1), (r, c - r * .12), (r * .9, c), (0, c)], 18, "brass")


def tumbler(s, x, y, z, b, on=True):
    """A tumbler switch: a black block b wide with a brass collar, and a knob that stands up when it's on. y = its middle."""
    s.box(x, y - b * .8, z + b * .14, b, b * 1.6, b * .28, "black"); bolts(s, [(x, y + q * b * .62) for q in (-1, 1)], z + b * .28, b * .09, "brass"); disc(s, x, y, z + b * .28, [(b * .30, 0), (b * .30, b * .05), (b * .24, b * .10), (b * .14, b * .10)], "brass", 18)
    with s.at(x, y, z + b * .30, rx=52 if on else 128): s.lathe(0, 0, 0, [(b * .07, 0), (b * .085, b * .25), (b * .13, b * .46), (b * .12, b * .56), (0, b * .60)], 12, "cream")


# ------------------------------------------------ the electrician's boards
def knife_switch(s, h, name=None, tilt=66):
    """A three-pole knife switch on a slab of slate, h high with its lever up. name: the lever becomes a mover the game can throw."""
    k = h / .62; blades = (-.066, 0, .066)
    with s.at(0, 0, 0, s=k), s.props():
        s.box(0, 0, -.022, .305, .42, .044, "timber"); s.box(0, .035, .008, .25, .35, .018, "slab"); bolts(s, [(a, b) for a in (-.108, .108) for b in (.054, .366)], .017, .009, "brass")
        for i, a in enumerate(blades):
            for y, e in ((.105, -1), (.31, 1)):
                s.box(a, y - .022, .021, .036, .044, .010, "copper"); s.box(a, y + e * .042 - .016, .020, .022, .032, .006, "brass"); disc(s, a, y + e * .044, .023, [(.0085, 0), (.008, .004), (0, .006)], "steel", 8)
                for q in (-1, 1): s.box(a + q * .0095, y - .016, .044, .005, .032, .038, "copper")
            s.tube((a - .018, .105, .052), (a + .018, .105, .052), .005, seg=8, mat="steel"); hose(s, [(a, .058, .024), (a, .030, .032), (a * .92, -.004, .027), (a * .75, -.05, .012), (a * .6, -.10, .0)], .0075, ("gloss-red", "gloss-yellow", "gloss-blue")[i], 7, (1, 0, 0))
        def lever():
            for a in blades: s.box(a, -.012, 0, .0078, .262, .022, "copper")
            s.box(0, .238, 0, .19, .030, .030, "black"); s.tube((0, .266, 0), (0, .292, 0), .007, seg=8, mat="steel", caps=""); s.lathe(0, .280, 0, [(0, 0), (.0145, 0), (.0145, .012), (0, .014)], 14, "steel"); s.lathe(0, .286, 0, blown([(0, 0), (.013, .004), (.0175, .035), (.0145, .10), (.0195, .155), (.012, .178), (0, .182)], 3), 16, "gloss-red")
        if name is None:
            with s.at(0, .105, .052): lever()
        else:
            q = (Matrix.Rotation(math.radians(s.turn()), 3, "Y") @ Matrix.Rotation(math.radians(tilt), 3, "X")).to_euler("ZYX")          # the same turn as one the bake understands
            with s.mover(name, 0, .105, .052, pose=[0, 0, 0, round(q.x, 4), round(q.y, 4), round(q.z, 4)]), s.at(0, 0, 0, s=k): lever()


FUSES = (.16, .198)                                       # where the middle of the cupboard lies in the width of a fuse box, and how far apart its fuses are


@model("fuse-box", "fuse-box-12", "fuse-box-34")
def fuse_box(s, w, h, name):
    """A steel cupboard with its door standing open: four cartridge fuses, a tumbler switch under each. It comes .15 m out of the wall.
    fuse-box-12 and fuse-box-34 carry the numbers of their two pairs."""
    W = w * .66; cx = w * FUSES[0]; k = W / .957; x0, x1 = cx - W / 2, cx + W / 2; D = .15 * min(1, k * 1.2); z = .032
    with s.props():
        s.box(cx, 0, .004, W, h, .008, "lead"); s.box(cx, h * .07, .022, W * .86, h * .86, .020, "walnut"); bolts(s, [(cx + a * W * .40, b * h) for a in (-1, 1) for b in (.095, .905)], z, .012 * k, "brass")
        for x in (x0 + .006, x1 - .006): s.box(x, 0, D / 2, .012, h, D, "ironwork")
        for y in (0, h - .012): s.box(cx, y, D / 2, W, .012, D, "ironwork")
        rim(s, x0, 0, x1, h, .028 * k, D, .008, "ironwork"); s.box(cx, h * .816, z + .006 * k, W * .76, .024 * k, .010 * k, "copper"); y0, y1, ys = h * .475, h * .765, h * .255; zf = z + .052 * k
        for x, ch in zip((cx - W * FUSES[1], cx + W * FUSES[1]), name[9:]): disc(s, x, h * .89, z, [(.047 * k, 0), (.047 * k, .005 * k), (.041 * k, .008 * k), (0, .008 * k)], "white", 28); letter(s, ch, x, h * .89, z + .0055 * k, .056 * k, "black", .16)
        for i in range(4):
            x = cx + (i - 1.5) * W * FUSES[1]; cartridge(s, x, y0, y1, zf, .034 * k)
            for y in (y0 + .022 * k, y1 - .022 * k):
                s.box(x, y - .02 * k, z + .008 * k, .085 * k, .04 * k, .014 * k, "brass")
                for q in (-1, 1): s.box(x + q * .037 * k, y - .018 * k, zf - .008 * k, .006 * k, .036 * k, .066 * k, "copper")
            s.box(x, y1 - .01 * k, z + .005 * k, .020 * k, h * .826 - y1, .006 * k, "copper"); tumbler(s, x, ys, z, .118 * k); c = ("gloss-red", "gloss-yellow", "gloss-blue", "black")[i]; a = 1 if i % 2 else -1
            hose(s, [(x, y0 - .004 * k, z + .016 * k), (x, y0 - .03 * k, z + .035 * k), (x + a * .012 * k, (y0 + ys) / 2 + .05 * k, z + .040 * k), (x + a * .010 * k, ys + .13 * k, z + .036 * k), (x, ys + .088 * k, z + .020 * k)], .0068 * k, c, 7, (1, 0, 0))
            hose(s, [(x, ys - .088 * k, z + .020 * k), (x, ys - .12 * k, z + .036 * k), (cx + (x - cx) * .62, h * .10, z + .040 * k), (cx + (x - cx) * .32, h * .05, z + .040 * k), (cx + (x - cx) * .30, .008, z + .040 * k)], .0068 * k, c, 7, (1, 0, 0))
        for y in (h * .16, h * .84): s.tube((x0 - .004, y - .045 * k, D + .004), (x0 - .004, y + .045 * k, D + .004), .011 * k, seg=10, mat="steel")
        with s.at(x0 - .002, 0, D + .006, -156):                                       # the door, with the plan of the wires on its inside
            s.box(W / 2, .004, 0, W - .008, h - .008, .008, "ironwork")
            for y in (.004, h - .024): s.box(W / 2, y, -.012, W - .008, .020, .018, "ironwork")
            for x in (.014, W - .014): s.box(x, .024, -.012, .020, h - .048, .018, "ironwork")
            a, b, c, d = W * .24, W * .78, h * .30, h * .74; s.quad((b, c, -.0055), (a, c, -.0055), (a, d, -.0055), (b, d, -.0055), "paper"); P = lambda u, v: (b + (a - b) * u, c + (d - c) * v)
            def pen(u0, v0, u1, v1, e=.0022): (px, py), (qx, qy) = P(u0, v0), P(u1, v1); s.quad((max(px, qx) + e, min(py, qy) - e, -.0062), (min(px, qx) - e, min(py, qy) - e, -.0062), (min(px, qx) - e, max(py, qy) + e, -.0062), (max(px, qx) + e, max(py, qy) + e, -.0062), "ink")
            pen(.12, .88, .88, .88)
            for i in range(4): u = .17 + i * .22; pen(u, .88, u, .70); pen(u - .04, .48, u - .04, .70); pen(u + .04, .48, u + .04, .70); pen(u - .04, .70, u + .04, .70); pen(u - .04, .48, u + .04, .48); pen(u, .48, u, .34); pen(u, .22, u, .12)
            pen(.17, .12, .83, .12); q = h * .11; m = (W * .51, h * .87)
            s.face([(m[0] + q * .5, m[1] - q * .43, -.0056), (m[0] - q * .5, m[1] - q * .43, -.0056), (m[0], m[1] + q * .43, -.0056)], "gloss-yellow"); s.face([(m[0] - q * dx, m[1] + q * dy, -.0064) for dx, dy in ((.10, .20), (-.10, -.06), (.01, -.06), (-.04, -.32), (.12, .02), (.02, .02))], "black")
            with s.at(W - .055 * k, h * .5, -.004, 180): knob(s, 0, 0, 0, .020 * k)


@model("switchboard")
def switchboard(s, w, h, name):
    """Three meters, four switches and four porcelain fuses on a varnished board."""
    with s.props():
        s.box(0, 0, -.012, w, h, .026, "walnut"); rim(s, -w / 2, 0, w / 2, h, .034, .001, .014, "walnut"); bolts(s, [(a * (w / 2 - .055), b) for a in (-1, 1) for b in (.055, h - .055)], .001, .013, "brass"); z = .001
        for i, at in enumerate((.70, .45, .58)): meter(s, (i - 1) * w * .30, h * .815, z, w * .105, at)
        for y in (h * .665, h * .385): s.box(0, y, z + .004, w * .80, .020, .008, "copper"); bolts(s, [((i - 1.5) * w * .235, y + .010) for i in range(4)], z + .008, .009, "steel")
        for i in range(4):
            x = (i - 1.5) * w * .235; b = w * .098; tumbler(s, x, h * .535, z, b); s.box(x, h * .535 + b * .7, z + .003, .014, h * .665 - h * .535 - b * .7, .006, "copper"); s.box(x, h * .385, z + .003, .014, h * .535 - b * .7 - h * .385, .006, "copper")
            y0, L, r = h * .115, h * .215, w * .048; s.lathe(x, y0, z + r * .75, [(0, 0), (r * .85, 0), (r, L * .06), (r, L * .28), (r * .84, L * .34), (r * .84, L * .66), (r, L * .72), (r, L * .94), (r * .85, L), (0, L)], 20, "white")
            for y in (y0 - .020, y0 + L - .012): s.box(x, y, z + .006, .030, .032, .012, "brass")
            s.box(x, y0 + L, z + .003, .014, h * .385 - y0 - L, .006, "copper"); disc(s, x, y0 + L / 2, z + r * 1.56, [(r * .22, 0), (r * .18, .004), (0, .005)], "brass", 10); s.box(x, h * .045, z + .003, w * .12, .030, .006, "brass")
            if i < 3: hose(s, [((i - 1) * w * .30, h * .815 - w * .118, z + .006), ((i - 1) * w * .30, h * .72, z + .016), ((i - 1) * w * .28, h * .70, z + .014), ((i - 1) * w * .27, h * .683, z + .008)], .005, ("gloss-red", "gloss-yellow", "gloss-blue")[i], 6, (1, 0, 0))


@model("gauge")
def gauge(s, w, h, name):
    """A pressure gauge in brass, on a drum that reaches .19 m back to the wall."""
    r = w * .41; y = h / 2
    with s.props(): disc(s, 0, y, -.19, [(r * .55, 0), (r * .95, .015), (r * 1.02, .03), (r * 1.02, .185), (r * 1.10, .19)], "iron", 32); meter(s, 0, y, 0, r, .70, "brass", "cream", True); bolts(s, [(r * 1.085 * math.cos(i / 8 * math.tau + .39), y + r * 1.085 * math.sin(i / 8 * math.tau + .39)) for i in range(8)], r * .19, .013, "steel")


def generator(s):
    """A diesel set on its skid, 1.55 m long and .8 deep: the alternator to the left, the engine, the radiator to the right."""
    g = "paint-green"
    with s.props():
        for k in (-1, 1): s.box(0, .055, k * .33, 1.55, .025, .09, "iron"); s.box(0, .08, k * .355, 1.55, .075, .02, "iron"); s.box(0, .15, k * .33, 1.55, .018, .09, "iron")
        for x in (-.70, -.25, .25, .70): s.box(x, 0, 0, .11, .055, .80, "iron")
        # the alternator: a ribbed drum
        roll(s, -.74, .47, 0, [(0, 0), (.09, 0), (.10, .012), (.10, .03), (.19, .035), (.215, .06), (.225, .09), (.225, .40), (.215, .43), (.19, .455)], g, 32); roll(s, -.755, .47, 0, [(0, 0), (.03, 0), (.035, .008), (.035, .02)], "steel", 14)
        for i in range(9): roll(s, -.625 + i * .032, .47, 0, [(.224, 0), (.238, .004), (.238, .012), (.224, .016)], g, 32)
        for i in range(10): a = i / 10 * math.tau; s.beam((-.706, .47 + math.sin(a) * .125, math.cos(a) * .125), (-.690, .47 + math.sin(a) * .185, math.cos(a) * .185), .022, .012, "soot")
        for x in (-.60, -.40): s.box(x, .165, 0, .07, .11, .34, g)
        s.box(-.52, .685, 0, .28, .15, .24, g); s.box(-.52, .835, 0, .30, .014, .26, g); bolts(s, [(-.52 + a * .115, .70 + b * .12) for a in (-1, 1) for b in (.12, .95)], .121, .010, "steel"); meter(s, -.565, .765, .120, .042, .66, n=6); tumbler(s, -.455, .765, .120, .045)
        hose(s, [(-.52, .74, -.11), (-.52, .74, -.17), (-.52, .66, -.24), (-.50, .40, -.31), (-.46, .16, -.40), (-.42, .03, -.46), (-.30, .016, -.56)], .016, "black", 9, (1, 0, 0))
        roll(s, -.285, .47, 0, [(.18, 0), (.245, .02), (.245, .075), (.215, .09), (.215, .12), (0, .12)], g, 32); [roll(s, -.268, .47 + math.sin(a) * .228, math.cos(a) * .228, [(0, 0), (.012, 0), (.012, .05), (0, .052)], "steel", 6) for a in (i / 8 * math.tau for i in range(8))]
        # the engine
        s.box(.055, .24, 0, .45, .33, .29, g); s.box(.055, .165, 0, .40, .08, .22, "iron"); s.box(.055, .57, 0, .43, .095, .25, g); s.tube((-.14, .685, 0), (.25, .685, 0), .082, seg=20, mat=g)
        for i in range(5): s.box(.055, .40 + i * .034, 0, .47, .013, .325, g)
        bolts(s, [(-.12 + i * .117, .30) for i in range(4)] + [(-.12 + i * .117, .375) for i in range(4)], .145, .011, "steel")
        for x in (-.06, .17): s.lathe(x, .755, 0, [(.014, 0), (.02, .008), (.014, .022), (0, .024)], 8, "brass")
        for i in range(3): x = -.08 + i * .13; hose(s, [(x, .615, .115), (x, .615, .165), (x + .02, .610, .195), (x + .05, .605, .205)], .024, "rust", 10)
        s.tube((-.09, .605, .205), (.25, .605, .205), .030, seg=14, mat="rust"); hose(s, [(.25, .605, .205), (.285, .612, .205), (.30, .64, .205), (.30, .70, .20), (.30, .86, .18), (.30, .92, .175)], .026, "rust", 12, (0, 0, 1))
        s.lathe(.30, .90, .175, [(.026, 0), (.056, .025), (.058, .03), (.058, .235), (.056, .24), (.026, .265)], 20, "rust"); [s.lathe(.30, y, .175, [(.058, 0), (.0615, .004), (.0615, .016), (.058, .02)], 20, "iron") for y in (.95, 1.09)]; hose(s, [(.30, 1.15, .175), (.30, 1.24, .175), (.305, 1.30, .175), (.33, 1.34, .175), (.37, 1.365, .175), (.40, 1.375, .175)], .022, "rust", 12, (0, 0, 1))
        s.lathe(-.10, .76, -.14, [(.03, -.09), (.03, 0), (.075, .012), (.078, .03), (.078, .115), (.06, .14), (.015, .145), (.012, .165), (0, .167)], 20, "black"); s.lathe(-.115, .24, .205, [(0, 0), (.038, .004), (.04, .02), (.04, .11), (.03, .125), (0, .127)], 16, "gloss-yellow"); s.box(-.115, .36, .175, .07, .03, .09, "iron")
        s.box(.12, .30, .178, .17, .085, .065, "iron"); [s.lathe(.065 + i * .055, .385, .185, [(.012, 0), (.012, .025), (.006, .03), (0, .03)], 8, "steel") for i in range(3)]; [hose(s, [(.065 + i * .055, .41, .185), (.065 + i * .055, .46, .20), (-.04 + i * .12, .52, .185), (-.04 + i * .12, .58, .135)], .0045, "copper", 6, (1, 0, 0)) for i in range(3)]
        roll(s, .285, .335, 0, [(0, 0), (.095, 0), (.10, .008), (.082, .018), (.10, .028), (.095, .036), (0, .036)], "iron", 24); roll(s, .285, .52, 0, [(0, 0), (.055, 0), (.06, .008), (.048, .018), (.06, .028), (.055, .036), (0, .036)], "iron", 20)
        for k in (-1, 1): s.beam((.303, .335, k * .088), (.303, .52, k * .052), .012, .006, "tyre", ends=False)
        for i in range(6):                                                             # the fan
            with s.at(.345, .52, 0, rx=i * 60): s.quad((-.02, .04, -.04), (.02, .04, .04), (.02, .20, .055), (-.02, .20, -.055), "iron"); s.quad((.017, .04, .04), (-.023, .04, -.04), (-.023, .20, -.055), (.017, .20, .055), "iron")
        # the radiator
        s.box(.555, .168, 0, .19, .60, .54, g); s.box(.555, .768, 0, .17, .07, .50, g); s.box(.445, .24, 0, .05, .48, .47, "soot"); s.lathe(.555, .835, .12, [(.03, 0), (.03, .02), (.042, .022), (.042, .038), (0, .042)], 14, "brass"); hose(s, [(.18, .74, 0), (.24, .775, .02), (.34, .80, .03), (.44, .80, .03), (.50, .80, .02)], .022, "tyre", 10)
        s.quad((.6515, .24, .22), (.6515, .24, -.22), (.6515, .72, -.22), (.6515, .72, .22), "soot"); [s.box(.655, .235 + i * .049, 0, .010, .010, .45, g) for i in range(11)]; [s.box(.657, .235, -.22 + i * .11, .012, .50, .010, g) for i in range(5)]
        for k in (-1, 1): [s.box(.555, .30 + i * .062, k * .270, .13, .022, .006, "soot") for i in range(7)]; s.beam((-.70, .985, k * .30), (.62, .985, k * .30), .028, .028, "iron"); [s.beam((x, .165, k * .30), (x, .985, k * .30), .028, .028, "iron") for x in (-.70, .62)]
        for x in (-.70, .62): s.beam((x, .985, -.30), (x, .985, .30), .028, .028, "iron")   # the lifting frame


SHEAVE = (.32, .80, -.50, .27)                                                         # the motor's belt pulley: x, y, z, radius


def sheave(s, x, y, z, r, w, m="iron", bolts_=6):
    """A pulley that faces the viewer, with the belt in its groove."""
    def turned(P, c): s.grid(lambda u, v: (lambda i, a: (x + P[i][0] * math.cos(a), y + P[i][0] * math.sin(a), z + P[i][1]))(round(v * (len(P) - 1)), math.tau * u), 36, len(P) - 1, c)
    turned([(r + .035, -w / 2 - .018), (r + .035, -w / 2), (r, -w / 2 + .004)], m); turned([(r + .008, w / 2 - .004), (r + .008, -w / 2 + .004)][::-1], "tyre"); turned([(r, w / 2 - .004), (r + .035, w / 2), (r + .035, w / 2 + .018)], m)
    disc(s, x, y, z + w / 2, [(r + .035, .018), (r - .01, .018), (r - .03, -.02), (.12, -.02), (.10, .030), (.045, .034), (.040, .060), (0, .062)], m, 36); [disc(s, x + math.cos(a) * (.08 + r) / 2, y + math.sin(a) * (.08 + r) / 2, z + w / 2 - .02, [(r * .16, .001), (0, .002)], "soot", 14) for a in (i / bolts_ * math.tau for i in range(bolts_))]
    s.grid(lambda u, v: (lambda a, q: (x + q * math.cos(a), y + q * math.sin(a), z - w / 2 - .018))(-math.tau * u, (r + .035) * (1 - v)), 30, 1, m)


def belt(s, a, b, z, w, m="tyre"):
    """The two straight runs of a belt between two pulleys (x, y, radius) in the plane at z."""
    A, B = Vector((a[0], a[1], 0)), Vector((b[0], b[1], 0)); d = (B - A).length; u = (B - A) / d; v = Vector((-u.y, u.x, 0)); c = (a[2] - b[2]) / d; e = math.sqrt(1 - c * c)
    for k in (-1, 1): n = u * c + v * (k * e); s.beam(tuple(A + n * a[2] + Vector((0, 0, z))), tuple(B + n * b[2] + Vector((0, 0, z))), *((.016, w) if abs(n.x) > abs(n.y) else (w, .016)), m, ends=False)


def motor(s):
    """What turns the giant wheel: an electric motor and its gearbox on a concrete plinth, 1.5 m long, a pulley behind, the brake to the right."""
    g = "paint-blue"; y = .80; c = "maroon"
    with s.props():
        s.box(0, 0, 0, 1.62, .24, .94, "concrete")
        for k in (-1, 1): s.box(0, .24, k * .27, 1.44, .025, .10, "iron"); s.box(0, .265, k * .30, 1.44, .09, .02, "iron"); s.box(0, .355, k * .27, 1.44, .02, .10, "iron")
        for x in (-.66, -.05, .62): s.box(x, .24, 0, .09, .115, .52, "iron")
        # the motor: a drum with fins along it, a cowl over its fan
        roll(s, -.60, y - .11, 0, [(.17, 0), (.205, .010), (.21, .03), (.21, .47), (.19, .50), (.10, .53), (.06, .535), (.06, .60)], g, 30)
        for i in range(26):
            a = i / 26 * math.tau
            if abs(math.sin(a) - 1) > .06: s.beam((-.555, y - .11 + math.sin(a) * .222, math.cos(a) * .222), (-.145, y - .11 + math.sin(a) * .222, math.cos(a) * .222), .012 + .026 * abs(math.cos(a)), .012 + .026 * abs(math.sin(a)), g)
        roll(s, -.755, y - .11, 0, [(.0, .0), (.055, 0), (.055, .004)], g, 20); [roll(s, -.755, y - .11, 0, [(q, .0), (q + .012, -.004), (q + .024, 0), (q + .012, .012)], g, 30) for q in (.075, .110, .145)]; roll(s, -.748, y - .11, 0, [(0, 0), (.185, 0)], "soot", 24); roll(s, -.757, y - .11, 0, [(.170, .0), (.195, .003), (.215, .022), (.222, .05), (.222, .165), (.204, .168)], g, 34)
        for a in range(4): t = a / 4 * math.tau + math.pi / 4; s.beam((-.758, y - .11 + math.sin(t) * .05, math.cos(t) * .05), (-.758, y - .11 + math.sin(t) * .18, math.cos(t) * .18), .012, .012, g)
        for x in (-.50, -.20): [s.box(x, .375, k * .15, .085, .12, .09, g) for k in (-1, 1)]; bolts(s, [(x, .388)], .196, .013, "steel")
        s.box(-.35, y + .10, .02, .24, .125, .20, g); s.box(-.35, y + .225, .02, .26, .014, .22, g); bolts(s, [(-.35 + a * .10, y + .125 + b * .075) for a in (-1, 1) for b in (0, 1)], .121, .009, "steel"); s.face([(-.40, y + .135, .1215), (-.30, y + .135, .1215), (-.30, y + .195, .1215), (-.40, y + .195, .1215)], "brass")
        s.tube((-.35, y + .16, -.08), (-.35, y + .16, -.12), .026, seg=12, mat="brass"); hose(s, [(-.35, y + .16, -.10), (-.35, y + .16, -.20), (-.36, y + .02, -.31), (-.42, .40, -.36), (-.50, .27, -.42), (-.62, .262, -.50), (-.74, .06, -.58), (-.95, .018, -.66)], .017, "black", 9, (1, 0, 0))
        roll(s, -.03, y - .11, 0, [(0, 0), (.115, 0), (.12, .006), (.12, .035), (.095, .040), (.095, .048), (.12, .053), (.12, .082), (.115, .088), (0, .088)], "iron", 26); [roll(s, -.05, y - .11 + math.sin(a) * .092, math.cos(a) * .092, [(0, 0), (.013, 0), (.013, .13), (0, .132)], "steel", 6) for a in (i / 6 * math.tau for i in range(6))]
        # the gearbox: a round-topped case with ribs, its shaft going back to the pulley
        s.box(.32, .375, 0, .42, y - .375, .40, c); s.tube((.32, y, -.197), (.32, y, .197), .21, seg=30, mat=c); s.box(.32, .375, 0, .54, .035, .46, c); bolts(s, [(.08, .392), (.56, .392)], .231, .013, "steel")
        s.box(.32, y - .13, 0, .50, .030, .46, c); bolts(s, [(.32 + a * .222, y - .098) for a in (-1, 1)], .20, .012, "steel"); [s.box(.32 + k * .13, .41, .205, .022, .25, .04, c) for k in (-1, 0, 1)]
        disc(s, .32, y, .20, [(.150, 0), (.150, .022), (.135, .030), (.070, .034), (.062, .055), (0, .058)], c, 30); bolts(s, [(.32 + math.cos(a) * .118, y + math.sin(a) * .118) for a in (i / 6 * math.tau for i in range(6))], .232, .011, "steel"); s.lathe(.25, y + .195, .06, [(.028, 0), (.028, .02), (.018, .026), (.018, .05), (0, .054)], 12, "brass"); disc(s, .47, .50, .20, [(.024, 0), (.022, .010), (.010, .012), (0, .012)], "brass", 12)
        X, Y, Z, R = SHEAVE; s.tube((X, Y, -.18), (X, Y, Z - .10), .045, seg=16, mat="steel"); sheave(s, X, Y, Z, R, .14)
        # the brake: a long lever on a quadrant
        q = .70; [s.box(q, .24, .20 + k * .028, .05, .24, .014, "iron") for k in (-1, 1)]; s.beam((q, .42, .20), (q + .10, 1.30, .23), .028, .016, "steel"); s.lathe(q + .098, 1.27, .23, [(0, -.02), (.021, -.018), (.024, .02), (.021, .13), (.012, .145), (0, .147)], 14, "gloss-red"); disc(s, q, .435, .236, [(.024, 0), (.022, .012), (0, .014)], "brass", 12); s.beam((q, .46, .20), (.44, .52, -.30), .014, .014, "steel")


# ------------------------------------------------ wares
@model("jalebi")
def jalebis(s, w, h, name):
    """A heap of jalebis in a brass dish on four feet."""
    r = random.Random(8); a, b = w / 2, w * .25; y0, up = .145, h * .46; Y = lambda q: y0 + up * (1 - q * q) ** .8
    with s.props():
        with squash(s, a, 1, b): s.lathe(0, .028, 0, [(0, 0), (.76, 0), (.81, .014), (.92, .112), (.985, .120), (1.0, .127), (1.0, .135), (.985, .139), (.905, .128), (.77, .022), (0, .022)], 48, "brass", uvk=.4); s.lathe(0, 0, 0, [(.90, y0 - .02)] + [(q, Y(q) - .034) for q in (.84, .74, .60, .42, .22)] + [(0, Y(0) - .034)], 32, "amber")
        for x in (-.56, .56):
            for z in (-.5, .5): s.lathe(x * a, 0, z * b, [(0, 0), (.022, .006), (.028, .020), (.016, .042)], 10, "brass")
        def curl(q, c, R):
            n = 31; T = 2.1 + r.random() * .3; f = r.random() * 6; P = []; e = .02; x, z = math.cos(c) * q, math.sin(c) * q; dx, dz = [(Y(min(.96, math.hypot(x + e * i, z + e * j))) - Y(q)) / (e * k) for i, j, k in ((1, 0, a), (0, 1, b))]
            for i in range(n + 1): t = i / n; k = R * (1 - .80 * t) * (1 + .06 * math.sin(t * 23 + f)); g = t * T * math.tau; P.append((k * math.cos(g), .010 * math.sin(t * 17 + f) * (1 - t) + .010 * t, k * math.sin(g)))
            with s.at(x * a, Y(q) + r.uniform(-.006, .008), z * b, 0, math.degrees(math.atan(-dz)) * .85 + r.uniform(-8, 8), math.degrees(math.atan(dx)) * .85 + r.uniform(-8, 8)), s.at(0, 0, 0, r.uniform(0, 360)): hose(s, P, .0165, "syrup", 6); hose(s, [(-R * .72, .014, R * .30), (-R * .2, .026, .01), (R * .35, .024, -R * .16), (R * .78, .012, -R * .34)], .0125, "syrup", 6)
        for n, q in ((15, .83), (11, .63), (8, .43), (4, .22), (1, .0)):
            f = r.random() * 6; [curl(q, f + i / n * math.tau, r.uniform(.100, .118)) for i in range(n)]


@model("bangles")
def bangles(s, w, h, name):
    """A rack of glass bangles on velvet rolls, four shelves of three."""
    hue = (("red pink", "yellow red", "red pink"), ("green yellow", "yellow green", "green yellow"), ("blue purple", "purple yellow", "blue purple"), ("red yellow", "orange red", "green red")); n = 14; p = .0258; y0, step = .06, (h - .10) / 4; D = .17
    with s.props():
        for k in (-1, 1): s.box(k * (w / 2 - .035), 0, D / 2, .07, h - .05, D, "walnut"); s.lathe(k * (w / 2 - .035), h - .05, D / 2, [(.022, 0), (.036, .008), (.030, .02), (.036, .040), (.02, .06), (0, .066)], 14, "walnut")
        for j in range(5): s.box(0, y0 - .028 + j * step, D / 2, w - .14, .028, D - .01, "walnut")
        s.quad((-w / 2 + .07, y0, .006), (w / 2 - .07, y0, .006), (w / 2 - .07, y0 + 4 * step, .006), (-w / 2 + .07, y0 + 4 * step, .006), "maroon"); r = step * .37
        for j in range(4):
            y = y0 + (3 - j) * step + r * 1.02
            for i in range(3):
                x = (i - 1) * (w - .14) / 3; L = n * p; roll(s, x - L / 2 - .014, y, D * .55, [(0, 0), (r * .78, 0), (r * .84, .008), (r * .84, L + .020), (r * .78, L + .028), (0, L + .028)], "maroon", 18); one, two = hue[j][i].split()
                for q in range(n): roll(s, x - L / 2 + q * p, y, D * .55, [(r * .85, .0015), (r, p * .5), (r * .85, p - .0015)], "brass" if q % 5 == 4 else "gloss-" + (two if 5 <= q <= 8 else one), 20)


@model("tool-board")
def tool_board(s, w, h, name):
    """An electrician's tools on their nails."""
    st = "steel"
    with s.props():
        s.box(0, 0, -.012, w, h, .026, "timber"); rim(s, -w / 2, 0, w / 2, h, .036, .001, .016, "oak"); bolts(s, [(a * (w / 2 - .07), b) for a in (-1, 1) for b in (.07, h - .07)], .001, .012, "steel")
        peg = lambda x, y: (s.tube((x, y, .0), (x, y, .045), .005, seg=7, mat="iron"), disc(s, x, y, .043, [(.009, 0), (.008, .004), (0, .005)], "iron", 8))
        Y = h * .90
        def pliers(x, y, m, cut=False):                                                # y = the joint; the jaws point up
            peg(x, y + .052); disc(s, x, y, .012, [(.023, 0), (.023, .016), (.018, .020), (.008, .020), (0, .022)], st, 16)
            for k in (-1, 1):
                plate(s, [(x + k * q, y + v) for q, v in ((.002, .008), (.018, .006), (.022, .030), ((.016, .056) if cut else (.012, .085)), (.0015, (.060 if cut else .090)))][::k], .012, .016, st)
                hose(s, [(x + k * .006, y - .008, .020), (x + k * .020, y - .035, .020), (x + k * .036, y - .075, .020), (x + k * .036, y - .13, .020), (x + k * .024, y - .19, .020)], .0085, m, 9, (0, 0, 1))
        pliers(-w * .425, Y - .06, "gloss-red"); pliers(-w * .335, Y - .06, "gloss-blue", True)
        def driver(x, L, m):                                                           # hangs from its handle
            peg(x, Y + .012); s.lathe(x, Y - .125, .024, blown([(.007, 0), (.014, .010), (.017, .040), (.015, .085), (.018, .112), (.010, .128), (0, .130)], 3), 12, m); s.tube((x, Y - .125 - L, .024), (x, Y - .12, .024), .0042, seg=8, mat=st); s.box(x, Y - .137 - L, .024, .011, .016, .003, st)
        for x, L, m in ((-.262, .20, "gloss-green"), (-.205, .15, "gloss-yellow"), (-.150, .11, "gloss-orange")): driver(w * x, L, m)
        def spanner(x, L, q):
            y1, y0 = Y - q, Y - q - L; torus(s, x, y1, .020, q * .80, q * .30, st, 16, 8); peg(x, y1 + q * .50); s.box(x, y0 + q * .8, .020, q * .62, L - q * 1.5, .010, st); plate(s, [(x + q * a, y0 + q * b) for a, b in ((.34, .95), (-.34, .95), (-.95, .35), (-1.0, -.35), (-.62, -.88), (-.42, -.82), (-.42, .05), (0, .30), (.42, .05), (.42, -.82), (.62, -.88), (1.0, -.35), (.95, .35))], .012, .016, st)
        for x, L, q in ((-.085, .30, .036), (-.018, .25, .031), (.045, .20, .026)): spanner(w * x, L, q)
        def coil(x, y, R, m):
            peg(x, y + R * .86); [torus(s, x + dx, y + dy, .018 + i * .009, R + e, .0065, m, 28, 6) for i, (dx, dy, e) in enumerate(((0, 0, 0), (.004, -.007, -.006), (-.005, -.004, .005), (.003, -.010, -.002), (-.002, -.006, -.010)))]
            for a in (200, 335): c, d = math.cos(math.radians(a)), math.sin(math.radians(a)); s.tube((x + c * R - d * .008, y + d * R + c * .008, .034), (x + c * R + d * .008, y + d * R - c * .008, .034), .024, seg=8, mat="rope")
        coil(w * .20, Y - .15, .135, "copper"); coil(w * .385, Y - .15, .125, "gloss-red"); coil(w * .385, h * .27, .115, "gloss-green")
        y = h * .30                                                                    # hammer, saw and tape below
        peg(-w * .40, y + .075); peg(-w * .33, y + .075); s.tube((-w * .365, y - .24, .024), (-w * .365, y + .07, .024), .013, .011, 12, "oak"); roll(s, -w * .365 - .062, y + .085, .024, [(0, 0), (.015, 0), (.019, .008), (.019, .034), (.014, .044), (.016, .052), (.016, .076), (.006, .118), (0, .119)], st, 16)
        X0, X1 = -w * .22, w * .06; peg(X0 + .07, y + .066); peg(X1 - .07, y + .066); hose(s, [(X0, y - .02, .020), (X0, y + .03, .020), (X0 + .012, y + .052, .020), (X0 + .035, y + .06, .020), (X1 - .035, y + .06, .020), (X1 - .012, y + .052, .020), (X1, y + .03, .020), (X1, y - .02, .020)], .0065, st, 8, (0, 0, 1)); s.box((X0 + X1) / 2, y - .022, .020, X1 - X0 + .012, .013, .0022, st)
        with s.at(X1 + .004, y - .015, .020, rz=-78): s.lathe(0, 0, 0, blown([(.008, 0), (.012, .012), (.016, .045), (.014, .085), (.017, .112), (0, .125)], 3), 12, "gloss-yellow")
        peg(w * .175, y + .038); disc(s, w * .175, y, .004, [(.058, .002), (.058, .030), (.055, .034), (.030, .034), (.030, 0)], "black", 28); disc(s, w * .175, y, .004, [(.031, .035), (.027, .035), (.027, 0)], "cream", 24)
        for i, m in enumerate(("gloss-blue", "gloss-red", "gloss-yellow")): x = -w * .22 + i * .075; s.lathe(x, h * .055, .035, [(0, 0), (.026, 0), (.026, .008), (.012, .010), (.012, .052), (.026, .054), (.026, .062), (0, .062)], 16, "oak"); s.lathe(x, h * .055 + .009, .035, [(.0225, 0), (.0235, .010), (.0235, .034), (.0225, .044)], 16, m)
        s.box(-w * .22 + .075, h * .055 - .016, .040, .26, .016, .085, "oak")


def balloons(s, x, y, z, n=15):
    """A bunch of balloons on strings that meet at (x, y, z)."""
    hue = ("gloss-red", "gloss-yellow", "gloss-blue", "gloss-green", "gloss-pink", "gloss-orange", "gloss-purple"); r = random.Random(5); skin = blown([(0, 0), (.010, .004), (.022, .022), (.082, .10), (.138, .20), (.152, .28), (.134, .36), (.078, .425), (0, .445)], 2)
    with s.props():
        for i in range(n):
            t = (i + .5) / n; a = i * 2.39996; q = math.sqrt(1 - (1 - t) ** 2) if t < .5 else math.sqrt(max(0, 1 - (2 * t - 1) ** 2 * .9)); c = Vector((x + math.cos(a) * .36 * q, y + .60 + t * .68, z + math.sin(a) * .36 * q)); lean = Vector((c.x - x, 0, c.z - z)) * 46; k = r.uniform(.86, 1.04)
            with s.at(c.x, c.y, c.z, 0, lean.z, -lean.x, s=k): s.lathe(0, 0, 0, skin, 16, hue[i % 7]); s.lathe(0, -.014, 0, [(.013, 0), (.006, .010), (.010, .018)], 8, hue[i % 7])
            m = c.lerp(Vector((x, y, z)), .5) + Vector((r.uniform(-.03, .03), -.02, r.uniform(-.03, .03))); P = [c, m, Vector((x, y, z))]; [s.tube(P[j], P[j + 1], .0022, seg=3, mat="linen", caps="") for j in range(2)]
        s.tube((x, y - .05, z), (x, y + .04, z), .024, seg=8, mat="rope")


def van(s):
    """Babu's delivery van, round all over: 3.9 m long, its front along +z, middle at the origin on the ground. Cream above the belt, blue below, a ladder on its roof."""
    up, lo, y0, belt = "paint-cream", "paint-blue", .30, .98; AX = (1.18, -1.12); R = TYRE + .06; tab = lambda rows: (lambda z: float(np.interp(z, [q[0] for q in rows], [q[1] for q in rows])))
    top = tab([(-1.95, 1.72), (-1.93, 1.83), (-1.88, 1.90), (-1.78, 1.945), (-1.6, 1.97), (-.6, 1.985), (.5, 1.975), (.80, 1.95), (.93, 1.90), (1.02, 1.82), (1.12, 1.70), (1.45, 1.26), (1.52, 1.20), (1.62, 1.155), (1.78, 1.10), (1.88, 1.04), (1.93, .97), (1.95, .90)])
    half = tab([(-1.95, .715), (-1.93, .745), (-1.86, .775), (-1.7, .79), (1.0, .79), (1.4, .775), (1.7, .74), (1.85, .69), (1.92, .64), (1.95, .60)])
    def sill(z): return max(y0, *[(TYRE + math.sqrt(max(0, R * R - (z - a) ** 2))) if abs(z - a) < R else y0 for a in AX])
    def side(y, z): return half(z) * (1 - .055 * max(0, (y - 1.0) / .9) ** 1.8 - .035 * max(0, (.75 - y) / .45) ** 2)
    ZS = sorted({round(z, 4) for z in [1.95, 1.93, 1.90, 1.86, 1.78, 1.70, 1.62, 1.55, 1.50, 1.45, 1.38, 1.30, 1.21, 1.12, 1.06, 1.02, .97, .93, .87, .80, .70, .55, .35, .15, -.05, -.25, -.45, -.62, -1.62, -1.70, -1.78, -1.84, -1.88, -1.915, -1.935, -1.95] + [a + R * math.cos(t) for a in AX for t in np.linspace(0, math.pi, 17)] + [a + k * (R + e) for a in AX for k in (1, -1) for e in (.006, .06)]}, reverse=True)
    LOW, HIGH, ARC, ROOF = 5, 5, 6, 10; NU = 2 * (LOW + HIGH + ARC) + ROOF
    def ring_(z):                                                                      # from the right sill over the roof to the left one
        t, b = top(z), sill(z); m = min(belt, max(b + .02, t - .10)) if t - .10 < belt else belt; r = min(.17, max(.03, (t - m) * .42)); P = [(side(b + (m - b) * i / LOW, z), b + (m - b) * i / LOW) for i in range(LOW)] + [(side(m + (t - r - m) * i / HIGH, z), m + (t - r - m) * i / HIGH) for i in range(HIGH)]
        w = side(t - r, z); q = r * 1.25; P += [(w - q + q * math.cos(a), t - r + (r - .018) * math.sin(a)) for a in (math.pi / 2 * i / ARC for i in range(ARC))]; e = w - q; P += [(e * (1 - 2 * i / ROOF), t - .018 * abs(1 - 2 * i / ROOF) ** 2) for i in range(ROOF // 2 + 1)]
        P = P + [(-x, y) for x, y in P[:-1][::-1]]; return [(x, y, z) for x, y in P]
    RG = [ring_(z) for z in ZS]; NV = len(ZS) - 1; assert len(RG[0]) == NU + 1, (len(RG[0]), NU)
    with s.props():
        s.grid(lambda u, v: RG[round(v * NV)][NU - round(u * NU)], NU, NV, lambda u, v: lo if min(u, 1 - u) * NU < LOW else up)
        for k in (1, -1):                                                              # the front and the back, closed to the middle
            r = RG[0 if k > 0 else -1]; z = k * 1.95; r = r + [(float(x), y0, z) for x in np.linspace(r[-1][0], r[0][0], 9)[1:]]; M = len(r) - 1; mid, deep = (.62, .035) if k > 0 else (1.0, .018)
            s.grid(lambda u, v, k=k, r=r, z=z, mid=mid, deep=deep: (lambda a, f: (a[0] * f, mid + (a[1] - mid) * f, z + k * deep * math.sin(v * math.pi / 2)))(r[round((u if k > 0 else 1 - u) * M)], 1 - v * .985), M, 8, (lambda u, v: lo) if k > 0 else (lambda u, v, r=r, M=M: lo if min(int((1 - u) * M), M) < LOW or int((1 - u) * M) >= NU - LOW else up))
        s.box(0, y0 + .005, 0, 1.18, .50, 3.5, "soot"); s.box(0, y0 - .02, .03, 1.42, .03, 1.44, "soot")
        for a in AX:                                                                   # the dark wells the wheels stand in, and the lips round them
            for k in (1, -1):
                def well(u, v, a=a, k=k): t = min(1, max(0, (u * 18 - 1) / 16)); y, z = TYRE + (R - .002) * math.sin(math.pi * t) - (TYRE - y0) * (u < .01 or u > .99), a - (R - .002) * math.cos(math.pi * t) * k; e = side(y, z) - .003; return k * (e + (.58 - e) * v), y, z
                s.grid(well, 18, 1, "soot"); hose(s, [(k * (side(TYRE + R * math.sin(t), a + R * math.cos(t)) + .002), TYRE + R * math.sin(t), a + R * math.cos(t)) for t in np.linspace(-.05, math.pi + .05, 17)], .012, lo, 7, (k, 0, 0))
        line = lambda P, r=.0042, m="soot": hose(s, P, r, m, 6, (1, 0, 0) if abs(P[0][1] - P[-1][1]) > .3 else (0, 1, 0)); on = lambda y, z, k, e=.001: (k * (side(y, z) + e), y, z)
        def glass(k, corners, n=5):                                                    # a pane that follows the side: corners (z, y) of its foot and its head
            (a, b), (c, d) = corners[0], corners[1]; (e, f), (g, i) = corners[3], corners[2]; f_ = lambda u, v, o=.006: (lambda z, y: on(y, z, k, o))((a + (c - a) * u) * (1 - v) + (e + (g - e) * u) * v, (b + (d - b) * u) * (1 - v) + (f + (i - f) * u) * v)
            s.grid((lambda u, v: f_(1 - u, v)) if k > 0 else f_, n, 4, "glass"); rim = [f_(t, 0, .005) for t in np.linspace(0, 1, n + 1)] + [f_(1, t, .005) for t in np.linspace(.25, 1, 4)] + [f_(t, 1, .005) for t in np.linspace(1 - 1 / n, 0, n)] + [f_(0, t, .005) for t in np.linspace(.75, 0, 4)]; hose(s, rim, .011, "soot", 7, (k, 0, 0))
        for k in (1, -1):
            glass(k, ((.34, 1.13), (1.02, 1.13), (.90, 1.60), (.34, 1.60))); glass(k, ((1.07, 1.13), (1.33, 1.13), (1.03, 1.56), (.96, 1.56)), 3)          # the door's window and the quarter light
            line([on(y, .27, k) for y in np.linspace(.32, 1.74, 12)]); line([on(1.74, z, k) for z in np.linspace(.27, .86, 7)]); line([on(1.05, z, k, .004) for z in np.linspace(1.80, -1.90, 26)], .009, "silver"); line([on(.32, z, k) for z in np.linspace(.78, -.70, 10)])
            line([on(y, -.66, k) for y in np.linspace(.78, 1.74, 9)]); line([on(1.74, z, k) for z in np.linspace(-.66, .27, 8)])
            for z, y in ((.40, 1.0), (.14, 1.0)): X = side(y, z) + .030; s.tube((k * X, y - .02, z - .055), (k * X, y - .02, z + .055), .010, seg=8, mat="silver"); [s.tube((k * X, y - .02, z + e), (k * (X - .032), y - .02, z + e), .008, seg=6, mat="silver", caps="") for e in (-.045, .045)]
            hose(s, [(k * side(1.15, 1.22), 1.15, 1.22), (k * (side(1.15, 1.22) + .08), 1.20, 1.26), (k * (side(1.15, 1.22) + .13), 1.24, 1.28)], .007, "silver", 7)
            with s.at(k * (side(1.15, 1.22) + .14), 1.24, 1.275, rx=-90): s.lathe(0, 0, 0, [(0, -.03), (.055, -.018), (.068, 0), (.064, .006), (0, .007)], 20, "silver")
        W = lambda x, z: top(z) - .018 * (abs(x) / half(z)) ** 2 + .006                 # the windscreen in two halves, on the sloping front
        for k in (1, -1):
            pane_ = lambda u, v: (lambda z: (lambda x: (x, W(x, z), z + .004))(k * (.025 + (.60 - .035 * v) * u)))(1.435 - .325 * v); s.grid(pane_ if k > 0 else (lambda u, v: pane_(1 - u, v)), 6, 5, "glass"); rim = [pane_(t, 0) for t in np.linspace(0, 1, 7)] + [pane_(1, t) for t in np.linspace(.2, 1, 5)] + [pane_(t, 1) for t in np.linspace(5 / 6, 0, 6)] + [pane_(0, t) for t in np.linspace(.8, 0, 5)]; hose(s, rim, .011, "soot", 7, (0, .6, .8))
            q = .32 + .10 * (1 - k); s.beam((k * q, W(q, 1.44) + .012, 1.445), (k * q + .17, W(k * q + .17, 1.20) + .014, 1.205), .008, .008, "iron")
            for x in (.565,):                                                          # lamps
                with s.at(k * x * .93, .80, 1.93, rx=90): s.lathe(0, 0, 0, [(.128, -.12), (.128, .015), (.120, .035)], 28, lo); s.lathe(0, .012, 0, [(.120, .018), (.124, .030), (.118, .046), (.098, .052), (.096, .040)], 28, "silver"); s.lathe(0, .046, 0, [(.097, 0), (.082, .018), (.05, .030), (0, .036)], 24, "lens")
                with s.at(k * x * .93, .60, 1.95, rx=90): s.lathe(0, 0, 0, [(.040, -.04), (.040, .02), (.032, .028)], 16, "silver"); s.lathe(0, .022, 0, [(.032, 0), (.021, .013), (0, .018)], 16, "amber")
                with s.at(k * .60, .72, -1.955, rx=-90): s.lathe(0, 0, 0, [(.056, -.05), (.056, .022), (.046, .030)], 18, "silver"); s.lathe(0, .024, 0, [(.047, 0), (.032, .018), (0, .026)], 18, "tail")
        s.box(0, .60, 1.968, .62, .25, .02, "soot"); [hose(s, [(-.31, .625 + i * .04, 1.985), (-.10, .625 + i * .04, 1.998), (.10, .625 + i * .04, 1.998), (.31, .625 + i * .04, 1.985)], .0085, "silver", 7) for i in range(6)]
        disc(s, 0, .965, 1.93, [(.052, 0), (.050, .012), (.040, .016), (0, .018)], "silver", 22)
        for k, e in ((1, 2.03), (-1, 2.03)):                                           # bumpers
            P = [(x, .42, k * (e - .15 * (abs(x) / .78) ** 3.2)) for x in np.linspace(-.78, .78, 15)]; P = [(P[0][0] - .01, .42, P[0][2] - k * .18)] + P + [(P[-1][0] + .01, .42, P[-1][2] - k * .18)]; hose(s, P, .045, "silver", 12)
        for x in (-1, 1):                                                              # the back doors
            c = [(x * .06, 1.18), (x * .50, 1.18), (x * .47, 1.60), (x * .06, 1.60)][::x]; s.face([(-a, b, -1.972) for a, b in c], "glass"); edge = [(-a, b, -1.972) for a, b in c + c[:1]]; [s.tube(p, q, .012, seg=7, mat="soot") for p, q in zip(edge, edge[1:])]
            for y in (.62, 1.05, 1.66): s.tube((x * .655, y - .05, -1.957), (x * .655, y + .05, -1.957), .012, seg=8, mat="silver")
        s.tube((0, .42, -1.969), (0, 1.74, -1.969), .005, seg=6, mat="soot"); s.box(.06, .98, -1.982, .10, .022, .022, "silver"); c = [(.17, .56, -1.986), (-.17, .56, -1.986), (-.17, .665, -1.986), (.17, .665, -1.986)]; s.box(0, .552, -1.972, .36, .121, .016, "soot"); s.face(c, "pic:number-plate", uvs=[(0, 0), (1, 0), (1, .5), (0, .5)]); s.box(0, .30, 1.99, .36, .121, .016, "soot"); s.face([(-.17, .308, 2.0), (.17, .308, 2.0), (.17, .413, 2.0), (-.17, .413, 2.0)], "pic:number-plate", uvs=[(0, 0), (1, 0), (1, .5), (0, .5)])
        for x in (-.52, .52):                                                          # a rack and a ladder on the roof
            s.tube((x, 2.07, -1.70), (x, 2.07, .72), .014, seg=8, mat="iron"); [s.tube((x, 1.93, z), (x, 2.07, z), .011, seg=6, mat="iron", caps="") for z in (-1.6, -.9, -.2, .6)]
        for z in (-1.6, -.9, -.2, .6): s.tube((-.52, 2.07, z), (.52, 2.07, z), .012, seg=7, mat="iron")
        for x in (.02, .36): s.tube((x, 2.115, -2.05), (x, 2.115, 1.0), .026, .022, 10, "culm")
        for i in range(9): s.tube((.02, 2.115, -1.85 + i * .34), (.36, 2.115, -1.85 + i * .34), .014, seg=7, mat="culm", caps="")
        for i, (z, m) in enumerate(((-1.25, "gloss-red"), (-.95, "black"))): [torus(s, -.27, 2.095 + j * .022, z, .125 + .006 * (j % 2), .011, m, 24, 7, True) for j in range(3)]
        for a in AX:
            for k in (1, -1):
                with s.at(k * .665, TYRE, a, ry=0 if k > 0 else 180): wheel(s)


# ------------------------------------------------ the giant wheel's cabins
def petal(s, x, y, z, w, L, deg, m, out=.012, nu=4, nv=6):
    """A pointed petal lying on a wall that faces +z, its foot at x, y, growing along deg."""
    a = math.radians(deg); d, e = (math.cos(a), math.sin(a)), (math.sin(a), -math.cos(a)); k = lambda v: .22 * (1 - v) + math.sin(math.pi * v ** .8) ** .8 * (1 - .10 * v)
    def f(u, v): q = (2 * u - 1) * w * k(v); return (x + d[0] * L * v + e[0] * q, y + d[1] * L * v + e[1] * q, z + out * math.sin(math.pi * min(1, .08 + v)) * (1 - .8 * (2 * u - 1) ** 2))
    s.grid(f, nu, nv, m)


def lotus(s, x, y, z, k, fine):
    """A lotus in raised paint: petals from the outside in, each with a dark line round it, and three leaves below."""
    for i, (deg, w, L, m) in enumerate(((-128, .034, .15, "gloss-green"), (-52, .034, .15, "gloss-green"), (-90, .030, .13, "gloss-green"), (162, .044, .235, "gloss-pink"), (18, .044, .235, "gloss-pink"), (140, .054, .275, "cloth-pink"), (40, .054, .275, "cloth-pink"), (116, .062, .305, "gloss-pink"), (64, .062, .305, "gloss-pink"), (90, .070, .330, "cloth-pink"))):
        q = z + i * .0016
        if fine: petal(s, x, y - .004 * k, q, w * k * 1.17, L * k * 1.05, deg, "maroon", .010 * k, 4, 6)
        petal(s, x, y, q + .0014, w * k, L * k, deg, m, .016 * k, *((4, 6) if fine else (2, 4)))


def gondola(s, bulb, fine=True):
    """A cabin that hangs from the origin: eight sides, teal panels with a lotus, gold posts and rails, a scalloped canopy. bulb: what its lamp glows with."""
    W, D, C, B = .70, .59, .20, -1.947; P = [(-(W - C), D), (W - C, D), (W, D - C), (W, C - D), (W - C, -D), (C - W, -D), (-W, C - D), (-W, D - C)]; gold = "gloss-yellow"
    at = lambda i, k, h: (P[i % 8][0] * k, B + h, P[i % 8][1] * k); sides = range(8)
    def belt_(k, h, w, t, m=gold): [s.beam(at(i, k, h), at(i + 1, k, h), w, t, m) for i in sides]
    def wall(k0, h0, k1, h1, m, turn=False): [s.quad(*((at(i, k0, h0), at(i + 1, k0, h0), at(i + 1, k1, h1), at(i, k1, h1)) if not turn else (at(i + 1, k0, h0), at(i, k0, h0), at(i, k1, h1), at(i + 1, k1, h1))), m) for i in sides]
    s.face([at(-i, .74, 0) for i in sides], "timber"); wall(.74, 0, .97, .13, "teal"); wall(.985, .13, 1., .80, "teal"); wall(.955, .16, .965, .80, "plank", True)
    belt_(.99, .150, .05, .05); belt_(.995, .780, .075, .085)
    # the panels: a lotus on the two broad sides and a smaller one on the narrow ones, a sprig on the cut corners
    for ry, z, k in ((0, D, 1.), (180, D, 1.), (90, W, .74), (-90, W, .74)):
        with s.at(0, 0, 0, ry):
            lotus(s, 0, B + .335 + .03 * (1 - k), z + .001, k * 1.2, fine)
            if fine and k == 1:
                for x, h, m in ((-.37, .29, "gloss-orange"), (.37, .29, "gloss-orange"), (-.38, .62, "gloss-purple"), (.38, .62, "gloss-purple")): [petal(s, x, B + h, z + .001, .017, .056, 90 + 72 * j, m, .006, 2, 3) for j in range(5)]; disc(s, x, B + h, z + .004, [(.012, 0), (.009, .005), (0, .007)], gold, 8)
    if fine:
        for i in (1, 3, 5, 7):
            a, b = Vector(at(i, 1, 0)), Vector(at(i + 1, 1, 0)); c = (a + b) / 2; ry = math.degrees(math.atan2(c.x, c.z))
            with s.at(c.x, 0, c.z, math.degrees(math.atan2(-(b - a).z, (b - a).x))): [petal(s, 0, B + h, .001, .016, .054, 90 + 72 * j, m, .006, 2, 3) for h, m in ((.30, "gloss-pink"), (.47, "gloss-yellow"), (.64, "gloss-pink")) for j in range(5)]
    # posts, rails
    for i in sides: s.beam(at(i, .985, .80), at(i, 1.0, 1.56), .048, .048, gold, ends=False)
    belt_(.985, .955, .030, .030)
    for i in sides:
        a, b = Vector(at(i, .985, .80)), Vector(at(i + 1, .985, .80)); n = 5 if i in (0, 4) else 4 if i in (2, 6) else 1
        for j in range(1, n + 1): p = a.lerp(b, j / (n + 1)); s.beam(tuple(p), (p.x, B + .95, p.z), .020, .020, gold, ends=False)
    # the canopy: scallops with a gold hem, a gold band, a teal dome with ribs, a knob
    for i in sides:
        n = 5 if i in (0, 4) else 4 if i in (2, 6) else 2; q = 6 if fine else 4; low = lambda u: 1.560 - .062 * math.sqrt(max(0, 1 - (2 * ((u * n) % 1 if u < 1 else 1) - 1) ** 2)); lv = (0, .16, 1) if not fine else (0, .15, .55, 1)
        def f(u, v, o=0.): t = lv[round(v * (len(lv) - 1))]; h = low(u) + (1.70 - low(u)) * t; k = 1.085 - .045 * t + o; a, b = at(i, k, h), at(i + 1, k, h); return tuple(p + (r - p) * u for p, r in zip(a, b))
        s.grid(f, n * q, len(lv) - 1, lambda u, v: "cloth-gold" if v < 1 / (len(lv) - 1) else "cloth-pink"); s.grid(lambda u, v: f(1 - u, v, -.0015), n * q, len(lv) - 1, "cloth-pink")
    s.face([at(-i, 1.02, 1.69) for i in sides], "walnut"); belt_(1.045, 1.705, .035, .040)
    R = [(1.045, 1.72), (.95, 1.768), (.74, 1.822), (.46, 1.864), (.16, 1.888), (0, 1.893)]; m = 3 if fine else 2
    for i in sides:
        def f(u, v): k, h = R[round(v * 5)]; a, b = at(i, k, h), at(i + 1, k, h); r = 1 + .035 * math.sin(math.pi * u) * v; return (a[0] + (b[0] - a[0]) * u) * r, a[1], (a[2] + (b[2] - a[2]) * u) * r
        s.grid(f, m, 5, "teal")
        if fine: [s.beam(at(i, *a), at(i, *b), .018, .012, gold, ends=False) for a, b in zip(R[:4], R[1:5])]
    s.lathe(0, B, 0, [(.105, 1.874), (.100, 1.898), (.062, 1.915), (.034, 1.920), (.034, 1.932), (0, 1.946)], 14 if fine else 8, gold)
    # inside: a floor, two benches with backs, a bulb under the roof
    s.box(0, B + .125, 0, W * 1.62, .05, D * 1.72, "timber")
    for k in (-1, 1): s.box(0, B + .525, k * .30, 1.06, .045, .34, "plank"); s.box(0, B + .17, k * .30, .96, .355, .05, "teal")
    s.tube((0, B + 1.60, 0), (0, B + 1.69, 0), .008, seg=6, mat="black"); s.lathe(0, B + 1.525, 0, [(0, 0), (.020, .006), (.030, .026), (.026, .046), (.013, .066), (.012, .080)], 12 if fine else 8, bulb); s.lathe(0, B + 1.598, 0, [(.0135, 0), (.0145, .004), (.0145, .024), (0, .026)], 10 if fine else 6, "brass")
    s.beam((0, -.10, 0), (0, .02, 0), .05, .05, "iron")
