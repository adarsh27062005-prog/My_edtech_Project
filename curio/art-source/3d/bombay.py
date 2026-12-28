"""Bombay, 1975: what the heist and the fair are built from, on top of the London kit."""
from city import *
from rooms import *

BULB = (1, .62, .27); TUBE = (.72, .9, 1.0); RED = (1, .07, .03); GREEN = (.25, 1, .4); NIGHT = (.34, .48, .95)
SIDE = [(.0, .23, .31), (.028, .222, .58), (.105, .2, .642), (.206, .2, .676), (.262, .2, .72), (.34, .2, .955), (.435, .2, .994), (.52, .2, 1.0), (.612, .2, .983), (.69, .2, .945), (.768, .2, .735), (.79, .2, .682), (.89, .2, .653), (.967, .222, .597), (1.0, .24, .32)]


def bulb(s, x, y, z, group=None, power=26, glow=.9, cord=0., color=BULB, r=.042, light=True):
    """A bare bulb. y = its middle. cord = how far up its wire runs."""
    with s.props():
        s.lathe(x, y - r * 1.25, z, [(0, 0), (r * .7, r * .35), (r, r * 1.2), (r * .72, r * 2.1), (r * .4, r * 2.7), (r * .36, r * 3.1)], 10, "glow"); s.lathe(x, y + r * 1.6, z, [(r * .5, 0), (r * .55, r * .3), (r * .45, r * 1.5), (.008, r * 1.8)], 8, "brass")
        if cord: s.tube((x, y + r * 3.2, z), (x, y + cord, z), .008, seg=5, mat="black", caps="")
    if light: s.lamp(x, y - .02, z, color, power, .05, group=group, glow=glow)
    elif glow: s.fx("glow", x, y, z, size=glow, color=[round(c, 3) for c in color], **({"group": group} if group else {}))


def cage(s, x, y, z=.0, group=None, power=60, glow=1.3, color=BULB):
    """A workshop lamp in a wire cage on a wall facing +z. y = its top."""
    with s.props():
        s.box(x, y - .04, z + .05, .12, .14, .1, "iron"); s.lathe(x, y - .1, z + .13, [(.075, 0), (.08, .02), (.05, .07), (.02, .09)], 10, "iron"); s.lathe(x, y - .34, z + .13, [(0, 0), (.045, .03), (.055, .12), (.05, .24)], 10, "glow")
        for i in range(6): a = i / 6 * math.tau; c, k = math.cos(a) * .072, math.sin(a) * .072; s.beam((x + c, y - .1, z + .13 + k), (x + c * .75, y - .36, z + .13 + k * .75), .009, .009, "iron")
        s.lathe(x, y - .24, z + .13, [(.072, 0), (.078, .008), (.072, .016)], 12, "iron"); s.lathe(x, y - .375, z + .13, [(0, 0), (.055, .012), (.05, .02)], 10, "iron")
    s.lamp(x, y - .24, z + .24, color, power, .08, group=group, glow=glow)


def sconce(s, x, y, z=0., group=None, power=34, glow=1.1):
    """A brass wall light with a cloth shade."""
    with s.props():
        s.lathe(x, y - .16, z + .02, [(.02, 0), (.05, .03), (.055, .1), (.02, .16)], 10, "brass"); s.beam((x, y - .1, z + .03), (x, y - .1, z + .15), .018, .018, "brass"); s.beam((x, y - .1, z + .15), (x, y + .02, z + .15), .018, .018, "brass")
        s.lathe(x, y, z + .15, [(.1, 0), (.062, .16), (.055, .16), (.092, 0)], 14, "glow")
    s.lamp(x, y + .02, z + .3, BULB, power, .07, group=group, glow=glow)


def pipe(s, pts, r=.05, mat="copper", straps=True):
    """A pipe through a few corners, with collars at the bends."""
    with s.props():
        for a, b in zip(pts, pts[1:]): s.tube(a, b, r, seg=10, mat=mat, caps="")
        for p in pts[1:-1]: s.lathe(p[0], p[1] - r * 1.3, p[2], [(0, 0), (r * 1.0, r * .35), (r * 1.35, r * 1.3), (r * 1.0, r * 2.25), (0, r * 2.6)], 10, mat)
        if straps:
            for a, b in zip(pts, pts[1:]):
                A, B = Vector(a), Vector(b); L = (B - A).length
                for i in range(1, int(L / 1.1) + 1): q = A.lerp(B, i * 1.1 / L) if i * 1.1 < L - .1 else None; q and s.tube(tuple(q - (B - A).normalized() * .025), tuple(q + (B - A).normalized() * .025), r * 1.22, seg=10, mat="iron")


def spycam(s, x, y, z, ry=0, tilt=22, group=None):
    """A camera on a bracket, looking along +z."""
    with s.at(x, y, z, ry), s.props():
        s.beam((0, .12, -.22), (0, .02, 0), .04, .04, "iron")
        with s.at(0, 0, 0, 0, tilt): s.box(0, -.07, .06, .15, .15, .4, "pewter"); s.box(0, .075, .1, .2, .02, .5, "iron"); s.tube((0, .0, .26), (0, .0, .34), .055, .062, 12, "black"); s.lathe(.05, .03, .262, [(0, 0), (.014, .006), (0, .012)], 6, "red")
    s.fx("glow", x + .05, y + .03, z + .28, size=.22, color=[1, .08, .04], **({"group": group} if group else {}))


def palm_pot(s, x, z, h=1.5, name="palm-pot"):
    """A palm in a copper pot."""
    w = h * .854; r = w * .2
    s.lathe(x, 0, z, [(r * .55, 0), (r * .62, .02), (r * .95, h * .09), (r * 1.0, h * .17), (r * .8, h * .25), (r * .62, h * .29), (r * .78, h * .33), (r * .7, h * .34), (r * .5, h * .31), (0, h * .31)], 14, "copper")
    s.plant("areca", x, 0, z, h / 1.5)
    s.round(x, z, r + .05, 1)


def flat_block(s, x, z, h, base=0., ry=0, name="flats", w=None, d=5.0, mat="charcoal"):
    """A block of flats: its painted front, with a body behind it. x, z = middle of the front, facing +z."""
    with s.at(x, base, z, ry): fronts.FRONTS[name](s, w or h * .782, h, d)


def tube_rail(s, a, b, h=1.0, y=0., gap=.16, mat="iron", posts=2.2):
    """A plain painted railing between two points (x, z)."""
    A, B = Vector((a[0], y, a[1])), Vector((b[0], y, b[1])); L = (B - A).length
    with s.props():
        for k in (.1, h): s.beam(tuple(A + Vector((0, k, 0))), tuple(B + Vector((0, k, 0))), .045, .045, mat)
        for i in range(1, int(L / gap)): p = A.lerp(B, i * gap / L); s.beam((p.x, y + .1, p.z), (p.x, y + h, p.z), .018, .018, mat, ends=False)
        for i in range(int(L / posts) + 1): p = A.lerp(B, min(1, i * posts / L)); s.beam((p.x, y, p.z), (p.x, y + h + .04, p.z), .06, .06, mat)


def kettle(s, x, y, z, k=1., mat="pewter", ry=0):
    with s.at(x, y, z, ry, s=k), s.props():
        s.lathe(0, 0, 0, [(.1, 0), (.135, .03), (.14, .09), (.105, .16), (.06, .185), (.06, .2), (.02, .21), (.02, .235), (0, .24)], 16, mat); s.tube((.12, .07, 0), (.25, .17, 0), .026, .014, 8, mat)
        for i in range(7): a0, a1 = math.pi * i / 7, math.pi * (i + 1) / 7; s.beam((math.cos(a0) * .1, .15 + math.sin(a0) * .15, 0), (math.cos(a1) * .1, .15 + math.sin(a1) * .15, 0), .016, .016, "black")


def glasses(s, x, y, z, n=4, full=.6):
    """Small chai glasses in a row."""
    for i in range(n): tumbler(s, x + i * .085 + s.rng.uniform(-.01, .01), y, z + s.rng.uniform(-.02, .02), .03, .085, "glass", "amber" if s.rng.random() < full else None)


def wire(s, a, b, sag=.3, r=.008, n=10, mat="black"):
    """A slack wire."""
    A, B = Vector(a), Vector(b); P = [A.lerp(B, i / n) - Vector((0, sag * 4 * (i / n) * (1 - i / n), 0)) for i in range(n + 1)]
    with s.props():
        for p, q in zip(P, P[1:]): s.beam(tuple(p), tuple(q), r * 2, r * 2, mat, ends=False)
    return P


def cycle(s, mat="green", tyre="black"):
    """A black roadster at the origin, pointing along +z, front wheel at +z."""
    with s.props():
        for z in (-.55, .55):
            P = [(0, .34 + .33 * math.sin(i / 18 * math.tau), z + .33 * math.cos(i / 18 * math.tau)) for i in range(19)]
            for a, b in zip(P, P[1:]): s.beam(a, b, .035, .035, tyre, ends=False)
            for i in range(6): a = i / 6 * math.pi; s.beam((0, .34 + .32 * math.sin(a), z + .32 * math.cos(a)), (0, .34 - .32 * math.sin(a), z - .32 * math.cos(a)), .006, .006, "silver", ends=False)
        for a, b in (((0, .34, -.55), (0, .82, -.18)), ((0, .82, -.18), (0, .85, .36)), ((0, .34, .55), (0, 1.02, .3)), ((0, .34, -.55), (0, .32, -.02)), ((0, .32, -.02), (0, .92, -.22)), ((0, .32, -.02), (0, .82, .36))): s.tube(a, b, .018, seg=6, mat=mat)
        s.beam((-.28, 1.04, .26), (.28, 1.04, .26), .025, .025, "silver"); soft(s, 0, .92, -.24, .16, .06, .26, "leather", 3, nu=8, nv=4); s.beam((0, .72, -.8), (0, .72, -.35), .3, .03, "iron")


def screen(s, x, y, z=0., w=.42, group=None, power=7, name="lock-screen", ry=0):
    """A lock's green screen in its steel box, on a wall facing +z. y = middle."""
    h = w / 1.041
    with s.at(x, y - h / 2, z, ry): s.picture(f"pic:{name}", 0, 0, .07, w, h, .0); s.box(0, 0, .035, w * .98, h * .98, .068, "pewter", skip="f"); s.lamp(0, h / 2, .25, GREEN, power, .12, group=group, glow=w * 1.7)


def car(s, taxi=True, L=4.25, half=.8):
    """A Bombay taxi (or a black Ambassador) with its front looking along +z, middle at the origin."""
    H = L / 2.432; n = len(SIDE); Zs = [L / 2 - a * L for a, _, _ in SIDE]; top = [c * H for _, _, c in SIDE]; low = [b * H for _, b, _ in SIDE]
    ins = lambda y: half - .16 * smoothstep(.68 * H, H, y)                 # the cabin leans in
    for side in (-1, 1):
        pts = lambda x, y: (side * ins(y), y, L / 2 - x * L)
        for y0, y1 in ((0, .68), (.68, 1)):
            q = [pts(0, y0 * H), pts(1, y0 * H), pts(1, y1 * H), pts(0, y1 * H)]; uv = [(0, y0), (1, y0), (1, y1), (0, y1)]
            if side < 0: q, uv = q[::-1], uv[::-1]
            if taxi: s.face(q, "pic:taxi-side", uvs=uv)
    ring = [(low[0], Zs[0])] + [(t, z) for t, z in zip(top, Zs)] + [(low[-1], Zs[-1])]
    for i in range(len(ring) - 1):
        (y0, z0), (y1, z1) = ring[i], ring[i + 1]; w0, w1 = ins(y0) - .01, ins(y1) - .01; m = (z0 + z1) / 2; roof_ = min(y0, y1) > .93 * H
        q = [(-w0, y0, z0), (w0, y0, z0), (w1, y1, z1), (-w1, y1, z1)]
        if not taxi: s.face(q, "black" if not (.7 * H < (y0 + y1) / 2 < .93 * H) else "glass"); continue
        if roof_: s.face(q, "yellow"); continue
        if m > 0: s.face(q, "pic:taxi-front", uvs=[(.5 + x / (H * 1.167), y / H) for x, y in ((-w0, y0), (w0, y0), (w1, y1), (-w1, y1))])
        else: s.face(q, "pic:taxi-back", uvs=[(.5 - x / (H * 1.216), y / H) for x, y in ((-w0, y0), (w0, y0), (w1, y1), (-w1, y1))])
    if not taxi:
        for side in (-1, 1):
            for i in range(n - 1): q = [(side * ins(low[i]), low[i], Zs[i]), (side * ins(low[i + 1]), low[i + 1], Zs[i + 1]), (side * ins(top[i + 1]), top[i + 1], Zs[i + 1]), (side * ins(top[i]), top[i], Zs[i])]; s.face(q if side > 0 else q[::-1], "black")
    s.box(0, .2 * H, 0, half * 1.9, .06, L * .94, "black")
    for z in (L / 2 - .175 * L, L / 2 - .757 * L):
        for side in (-1, 1): s.tube((side * (half - .2), .3, z), (side * (half - .015), .3, z), .3, seg=16, mat="black")
    for z, m in ((L / 2 - .01, 1), (-L / 2 + .01, -1)): s.box(0, .27 * H, z, half * 2.06, .1, .12, "silver")
