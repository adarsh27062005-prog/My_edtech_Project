"""Bombay, 1975: what the heist and the fair are built from, on top of the London kit."""
from city import *
from rooms import *

BULB = (1, .62, .27); TUBE = (.72, .9, 1.0); RED = (1, .07, .03); GREEN = (.25, 1, .4); NIGHT = (.34, .48, .95)


def pear(r):
    """The glass of a bulb whose widest part has the radius r: a round belly that runs into a neck."""
    return [(r * math.cos(a), r * (1.15 + 1.15 * math.sin(a))) for a in (math.radians(-90 + 13 * i) for i in range(9))] + [(r * q, r * h) for q, h in blown([(.90, 1.68), (.74, 2.06), (.52, 2.48), (.40, 2.80), (.36, 3.1)], 2)]


def bulb(s, x, y, z, group=None, power=26, glow=.9, cord=0., color=BULB, r=.042, light=True):
    """A bare bulb. y = its middle. cord = how far up its wire runs."""
    with s.props():
        s.lathe(x, y - r * 1.25, z, pear(r), 22, "glow"); s.lathe(x, y + r * 1.6, z, [(r * .44, 0), (r * .5, r * .12), (r * .5, r * 1.3), (r * .4, r * 1.5), (.008, r * 1.8)], 16, "brass")
        if cord: s.tube((x, y + r * 3.2, z), (x, y + cord, z), .008, seg=5, mat="black", caps="")
    if light: s.lamp(x, y - .02, z, color, power, .05, group=group, glow=glow)
    elif glow: s.fx("glow", x, y, z, size=glow, color=[round(c, 3) for c in color], **({"group": group} if group else {}))


LETTERS = {  # strokes of a letter one unit high round its middle
    "A": [[(-.36, -.5), (0, .5), (.36, -.5)], [(-.23, -.14), (.23, -.14)]],
    "B": [[(-.30, -.5), (-.30, .5), (.06, .5), (.22, .44), (.28, .27), (.22, .10), (.06, .03), (-.30, .03)], [(.06, .03), (.27, -.05), (.34, -.24), (.27, -.43), (.06, -.5), (-.30, -.5)]],
    "C": [[(.40 * math.cos(a), .5 * math.sin(a)) for a in (math.radians(48 + 22 * i) for i in range(13))]],
    "1": [[(-.18, .30), (.05, .5), (.05, -.5)]],
    "2": [[(-.28, .26), (-.20, .43), (0, .5), (.20, .43), (.28, .25), (.22, .06), (-.30, -.5), (.31, -.5)]],
    "3": [[(-.26, .39), (-.08, .5), (.14, .46), (.25, .29), (.16, .11), (-.05, .04)], [(-.05, .04), (.20, -.05), (.30, -.24), (.18, -.44), (-.06, -.5), (-.30, -.38)]],
    "4": [[(.13, -.5), (.13, .5), (-.33, -.20), (.35, -.20)]],
}


def letter(s, ch, x, y, z, h, mat="black", w=.13):
    """A raised letter or number on a plate that faces +z. h = its height, w = the width of a stroke as a share of it."""
    with s.props():
        for line in LETTERS[ch]:
            for a, b in zip(line, line[1:]): up = abs(a[0] - b[0]) < 1e-6; s.beam((x + a[0] * h, y + a[1] * h, z), (x + b[0] * h, y + b[1] * h, z), w * h if up else .012, .012 if up else w * h, mat, ends=False)
            for p in line: s.tube((x + p[0] * h, y + p[1] * h, z - .006), (x + p[0] * h, y + p[1] * h, z + .006), w * h * .5, seg=12, mat=mat, caps="b")


def cage(s, x, y, z=.0, group=None, power=60, glow=1.3, color=BULB):
    """A workshop lamp in a wire cage on a wall facing +z. y = its top."""
    with s.props():
        s.box(x, y - .04, z + .05, .12, .14, .1, "iron"); s.lathe(x, y - .1, z + .13, [(.075, 0), (.08, .02), (.05, .07), (.02, .09)], 18, "iron"); s.lathe(x, y - .34, z + .13, blown([(0, 0), (.045, .025), (.055, .12), (.05, .24)], 3), 20, "glow")
        for i in range(6): a = i / 6 * math.tau; c, k = math.cos(a) * .072, math.sin(a) * .072; s.beam((x + c, y - .1, z + .13 + k), (x + c * .75, y - .36, z + .13 + k * .75), .009, .009, "iron")
        s.lathe(x, y - .24, z + .13, [(.072, 0), (.078, .008), (.072, .016)], 12, "iron"); s.lathe(x, y - .375, z + .13, [(0, 0), (.055, .012), (.05, .02)], 10, "iron")
    s.lamp(x, y - .24, z + .24, color, power, .08, group=group, glow=glow)


def sconce(s, x, y, z=0., group=None, power=34, glow=1.1):
    """A brass wall light with a cloth shade."""
    with s.props():
        s.lathe(x, y - .16, z + .02, [(.02, 0), (.05, .03), (.055, .1), (.02, .16)], 10, "brass"); s.beam((x, y - .1, z + .03), (x, y - .1, z + .15), .018, .018, "brass"); s.beam((x, y - .1, z + .15), (x, y + .02, z + .15), .018, .018, "brass")
        s.lathe(x, y, z + .15, [(.1, 0), (.062, .16), (.055, .16), (.092, 0)], 26, "glow")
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


def hose(s, P, r, mat="silver", seg=10, up=(0, 1, 0)):
    """A bent bar or pipe, smooth round its corners."""
    P = [Vector(q) for q in P]; n = len(P) - 1; T = [(P[min(n, i + 1)] - P[max(0, i - 1)]).normalized() for i in range(n + 1)]; A = [t.cross(Vector(up)).normalized() for t in T]; B = [a.cross(t) for a, t in zip(A, T)]
    f = lambda i, a: P[i] + (A[i] * math.cos(a) + B[i] * math.sin(a)) * r; s.grid(lambda u, v: f(round(v * n), -math.tau * u), seg, n, mat)
    for i in (0, n): q = [f(i, math.tau * k / seg) for k in range(seg)]; s.face(q[::-1] if i else q, mat, uvs=[(c[0], c[1]) for c in q])


AXLES, TYRE = (1.395, -1.07), .325                               # where the wheels of an Ambassador stand along it, and how big they are


def saloon(s, taxi=False, wheels=True):
    """An Ambassador, round all over: 4.3 m long, its front along +z, middle at the origin on the ground. taxi: the yellow roof, a carrier, a fare meter on the wing. Paint: "lacquer" and "cab".
    wheels=False leaves them out, for a car whose wheels turn (`wheel()`, each in a mover of its own)."""
    L, W, p, y0, black, roof = 4.31, .835, .42, .25, "lacquer", "cab" if taxi else "lacquer"; R = TYRE + .055
    tab = lambda rows: (lambda z: float(np.interp(z, [r[0] for r in rows], [r[1] for r in rows]))); bell = lambda x, w: math.exp(-(x / w) ** 2)
    top = tab([(-2.155, .64), (-2.12, .72), (-2.04, .80), (-1.9, .865), (-1.65, .925), (-1.4, .965), (-1.1, .985), (.7, .985), (1.0, .97), (1.35, .945), (1.65, .91), (1.86, .865), (2.0, .805), (2.09, .73), (2.155, .62)])
    side = tab([(-2.155, .56), (-2.12, .63), (-2.03, .70), (-1.85, .765), (-1.5, .81), (-1.1, W), (1.15, W), (1.5, .815), (1.8, .78), (1.98, .735), (2.09, .67), (2.155, .57)])
    def low(z):                                                                 # the lower edge, lifted over the wheels
        return max(y0, *[(.325 + math.sqrt(max(0, R * R - (z - a) ** 2))) if abs(z - a) < R else y0 for a in AXLES])
    def lump(x, z, Y):                                                          # the bonnet between its wings, and the lid behind
        hood, boot = smoothstep(.78, 1.05, z) * (1 - smoothstep(1.85, 2.1, z)), smoothstep(1.2, 1.45, -z) * (1 - smoothstep(1.85, 2.08, -z)); on = smoothstep(.82, .97, Y)
        return on * (hood * (.082 * bell(x, .33) + .05 * (bell(x - .6, .13) + bell(x + .6, .13)) - .022) + boot * (.055 * bell(x, .42) + .035 * (bell(x - .62, .12) + bell(x + .62, .12)) - .015))
    def swell(y, z): return .022 * bell(y - .58, .2) * (bell(z + 1.15, .55) + .8 * bell(z - 1.4, .5))   # the wings stand out a little over the wheels
    def across(z, y): Y = min(1, max(0, (y - y0) / (top(z) - y0))); return side(z) * (1 - Y ** (2 / p)) ** (p / 2) + swell(y, z)
    def over(x, z): Y = (1 - min(1, abs(x) / side(z)) ** (2 / p)) ** (p / 2); return y0 + (top(z) - y0) * Y + lump(x, z, Y)
    fine = np.linspace(0, math.pi, 1441); C, S = np.sign(np.cos(fine)) * np.abs(np.cos(fine)) ** p, np.abs(np.sin(fine)) ** p; NU = 58
    def spread(x, y, n):                                                        # n even steps along a line, closer together where it bends
        dx, dy = np.diff(x), np.diff(y); e = np.hypot(dx, dy); th = np.unwrap(np.arctan2(dy, dx)); d = np.concatenate([[0], np.cumsum(e + .10 * np.abs(np.diff(th, prepend=th[0])))]); return np.interp(np.linspace(0, d[-1], n + 1), d, np.arange(len(x)))
    def ring(z):                                                                # the sides below the wing's bend and the top are divided apart, so the rows of one ring meet those of the next although the wheel arch cuts it short
        w, t, b = side(z), top(z), low(z); Y = S; y = y0 + (t - y0) * Y; x = w * C; keep = y >= b - 1e-6; k0, k1 = int(np.argmax(keep)), len(y) - int(np.argmax(keep[::-1])); x, y, Y = x[k0:k1], y[k0:k1], Y[k0:k1]
        x = x + np.sign(x) * np.array([swell(a, z) for a in y[::1]]) * (np.abs(x) > .3); bend = y0 + (t - y0) * .7; m0, m1 = int(np.argmax(y >= bend)), len(y) - 1 - int(np.argmax(y[::-1] >= bend))
        at_ = np.concatenate([spread(x[:m0 + 1], y[:m0 + 1], 9)[:-1], m0 + spread(x[m0:m1 + 1], y[m0:m1 + 1], NU - 18), m1 + spread(x[m1:], y[m1:], 9)[1:]]); X, Q, YY = (np.interp(at_, np.arange(len(x)), q) for q in (x, y, Y))
        X[0], X[-1] = across(z, b), -across(z, b); Q[0] = Q[-1] = b; return [(float(a), float(c + lump(a, z, e)), z) for a, c, e in zip(X, Q, YY)]
    ZS = sorted({round(z, 4) for z in [2.155, 2.14, 2.115, 2.08, 2.03, 1.96, .85, .7, .5, .3, .1, -.1, -.3, -.5, -1.6, -1.7, -1.8, -1.9, -1.99, -2.05, -2.1, -2.135, -2.155] + [a + R * math.cos(t) for a in AXLES for t in np.linspace(0, math.pi, 19)] + [a + k * (R + e) for a in AXLES for k in (1, -1) for e in (.006, .07)]}, reverse=True); RG = [ring(z) for z in ZS]; NV = len(ZS) - 1
    s.grid(lambda u, v: RG[round(v * NV)][NU - round(u * NU)], NU, NV, black)
    for k in (1, -1):                                                           # the round nose and tail, closed to the middle
        r = RG[0 if k > 0 else -1]; z = k * L / 2; r = r + [(float(x), y0, z) for x in np.linspace(r[-1][0], r[0][0], 9)[1:]]; M = len(r) - 1
        q = lambda u, v, k=k, r=r, z=z, M=M: (lambda a, f: (a[0] * f, .47 + (a[1] - .47) * f, z + k * .06 * math.sin(v * math.pi / 2)))(r[round((u if k > 0 else 1 - u) * M)], 1 - v * .985); s.grid(q, M, 6, black)
        s.quad(*[(x, y0, zz) for x, zz in (((-.55, z), (.55, z), (.55, z - k * .3), (-.55, z - k * .3)) if k > 0 else ((.55, z), (-.55, z), (-.55, z + .3), (.55, z + .3)))][::-1], "soot")
    s.box(0, .245, 0, 1.36, .03, 3.4, "soot"); s.box(0, .247, .1625, 1.63, .03, 1.62, "soot")
    for a, b in ((-2.15, AXLES[1] - R), (AXLES[0] + R, 2.15)): s.grid(lambda u, v, a=a, b=b: ((2 * u - 1) * (across(a + (b - a) * v, y0) - .004), y0 + .001, a + (b - a) * v), 1, 6, "soot")
    for a in AXLES:                                                             # the dark wells the wheels stand in, and the lips round them
        for k in (1, -1):
            def g(u, v, a=a, k=k): t = min(1, max(0, (u * 20 - 1) / 18)); y, z = .325 + (R - .002) * math.sin(math.pi * t) - (.325 - y0) * (u < .01 or u > .99), a - (R - .002) * math.cos(math.pi * t) * k; e = across(z, y) - .003; return k * (e + (W - .37 - e) * v), y, z
            s.grid(g, 20, 1, "soot")
            s.quad(*[(k * (W - .37), y, a + z) for y, z in (((y0, R), (y0, -R), (.71, -R), (.71, R)) if k > 0 else ((y0, -R), (y0, R), (.71, R), (.71, -R)))], "soot")
            lip = [(k * (across(a + R * math.cos(t), .325 + R * math.sin(t)) + .002), .325 + R * math.sin(t), a + R * math.cos(t)) for t in np.linspace(-.2, math.pi + .2, 19)]
            hose(s, lip, .011, black, 8, (k, 0, 0))
    # ---- the cabin: rings from the belt to the crown, each cut at the same corners, so the pillars run straight up
    LV = [(.76, 1.0, -1.40, .772), (.965, .955, -1.37, .752), (1.015, .905, -1.335, .738), (1.12, .775, -1.225, .712), (1.24, .635, -1.09, .682), (1.365, .485, -.945, .645), (1.42, .41, -.87, .62), (1.475, .315, -.775, .57), (1.52, .185, -.645, .475), (1.547, .01, -.47, .33), (1.558, -.14, -.32, .15), (1.56, -.22, -.24, .01)]
    SIDEQ = [0, .03, .06, .09, .165, .24, .315, .39, .465, .485, .505, .525, .60, .675, .75, .82, .89, .925, .96, 1]; ENDQ = [0, .04, .08] + [.08 + .84 * i / 12 for i in range(1, 12)] + [.92, .96, 1]; n = .44; cut = []; f2 = np.linspace(-math.pi / 4, math.pi / 4, 361)
    def loop(y, f, b, w):
        out = []; e = lambda a: np.sign(a) * np.abs(a) ** n; m, h = (f + b) / 2, (f - b) / 2
        for c0, q in ((math.pi / 2, ENDQ), (math.pi, SIDEQ[::-1]), (-math.pi / 2, ENDQ), (0, SIDEQ[::-1])):   # front from left to right, the right side from front to back, the back, the left side
            a = c0 + (f2 if True else f2); x, z = w * e(np.cos(a)), m + h * e(np.sin(a)); d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(z)))]); t = np.array(q if q is ENDQ else [1 - v for v in q]) * d[-1]; out += list(zip(np.interp(t, d, x), [y] * len(t), np.interp(t, d, z)))[:-1]
        return out + out[:1]
    CR = [loop(*r) for r in LV]; NC, NR = len(CR[0]) - 1, len(LV) - 1; ne, ns = len(ENDQ) - 1, len(SIDEQ) - 1
    where = lambda i: ("front", (ENDQ[i] + ENDQ[i + 1]) / 2) if i < ne else ("right", (SIDEQ[i - ne] + SIDEQ[i - ne + 1]) / 2) if i < ne + ns else ("back", (ENDQ[i - ne - ns] + ENDQ[i - ne - ns + 1]) / 2) if i < 2 * ne + ns else ("left", 1 - (SIDEQ[i - 2 * ne - ns] + SIDEQ[i - 2 * ne - ns + 1]) / 2)
    def pane(u, v):
        i, j = int(u * NC), int(v * NR); i = NC - 1 - i
        if not 2 <= j < 6: return roof
        w, q = where(i); return "gone" if (w in ("front", "back") and .08 < q < .92) or (w in ("left", "right") and (.09 < q < .465 or .525 < q < .89)) else roof
    s.grid(lambda u, v: CR[round(v * NR)][NC - round(u * NC)], NC, NR, pane)
    t = s.target; keep = [m != "gone" for m in t.mat]
    for k in ("f", "uv", "mat", "smooth", "col"): setattr(t, k, [a for a, b in zip(getattr(t, k), keep) if b])
    dip = lambda q, d: (q[0] * (1 - d / .7), q[1], q[2] - math.copysign(d, q[2] + .2) * (1 if abs(q[2] + .2) > .55 else .25)); cols = [[i for i in range(NC) if where(i)[0] == w and a < where(i)[1] < b] for w, a, b in (("front", .08, .92), ("back", .08, .92), ("left", .09, .465), ("left", .525, .89), ("right", .09, .465), ("right", .525, .89))]
    for c in cols:                                                              # the panes lie a finger's breadth behind the frames
        i0, m = c[0], len(c); s.grid(lambda u, v, i0=i0, m=m: dip(CR[2 + round(v * 4)][i0 + m - round(u * m)], .016), m, 4, "glass")
        rim = [CR[2][i] for i in range(i0, i0 + m + 1)] + [CR[j][i0 + m] for j in range(3, 7)] + [CR[6][i] for i in range(i0 + m - 1, i0 - 1, -1)] + [CR[j][i0] for j in range(5, 1, -1)]
        for a, b in zip(rim, rim[1:]): A, B = dip(a, .02), dip(b, .02); s.quad(a, b, B, A, "soot"); s.quad(A, B, b, a, "soot")   # the little step down to the glass, then the frame
        hose(s, rim, .0095, "silver" if c in cols[:2] else "soot", 6, (0, .3, 1) if where(c[0])[0] in ("front", "back") else (1, .3, 0))
        if where(c[0])[1] < .5 and m == 5: i = i0 + (1 if where(c[0])[0] == "right" else m - 1); [s.tube(CR[j][i], CR[j + 1][i], .008, seg=6, mat="soot", caps="") for j in range(2, 6)]   # the quarter light
    gut = CR[6]
    hose(s, [(a[0] * 1.008, a[1] + .012, a[2]) for a in gut], .011, seg=8)
    with s.props():
        line = lambda P, r=.0045, m="soot": hose(s, P, r, m, 6, (1, 0, 0) if abs(P[0][0] - P[-1][0]) < .2 and abs(P[0][1] - P[-1][1]) > .3 else (0, 1, 0)); up = lambda z, a, b, k, N=9: [(k * (across(z, a + (b - a) * i / N) + .001), a + (b - a) * i / N, z) for i in range(N + 1)]
        for k in (1, -1):                                                       # doors, handles, a bright strip along the side
            line(up(.80, .30, .90, k)); line(up(-.12, .30, .90, k)); line([(k * (across(z, y) + .001), y, z) for y, z in [(.90, -.98), (.82, -.97), (.745, -.93)]] + [(k * (across(-1.07 + (R + .05) * math.cos(t), .325 + (R + .05) * math.sin(t)) + .001), .325 + (R + .05) * math.sin(t), -1.07 + (R + .05) * math.cos(t)) for t in np.linspace(1.25, .12, 8)] + [(k * across(-.63, .30), .30, -.63)])
            line([(k * (across(z, .30) + .001), .30, z) for z in np.linspace(.80, -.63, 9)]); line([(k * (across(z, .735) + .004), .735, z) for z in np.linspace(1.86, -1.0, 22)], .007, "silver")
            for z in (.0, -.83): X = k * (across(z, .805) + .032); s.tube((X, .805, z - .065), (X, .805, z + .065), .011, seg=8, mat="silver"); [s.tube((X, .805, z + e), (X - k * .035, .805, z + e), .009, seg=6, mat="silver", caps="") for e in (-.05, .05)]
            line([(k * .47, over(.47, z) + .002, z) for z in np.linspace(.93, 1.93, 12)]); line([(k * .53, over(.53, z) + .002, z) for z in np.linspace(-1.44, -2.05, 9)])
        line([(x, over(x, .93) + .002, .93) for x in np.linspace(-.47, .47, 13)]); line([(x, over(x, 1.93) + .002, 1.93) for x in np.linspace(-.47, .47, 13)]); line([(x, over(x, -1.44) + .002, -1.44) for x in np.linspace(-.53, .53, 13)])
        line([(0, over(0, z) + .004, z) for z in np.linspace(.97, 1.95, 12)], .008, "silver")
        for k in (1, -1):                                                       # bumpers with their horns
            P = [(x, .40, k * (2.155 + .115 - .16 * (abs(x) / .84) ** 3.2)) for x in np.linspace(-.84, .84, 17)]; P = [(P[0][0] - .01, .40, P[0][2] - k * .22)] + P + [(P[-1][0] + .01, .40, P[-1][2] - k * .22)]
            hose(s, P, .052, seg=14)
            for x in (-.34, .34): s.lathe(x, .30, k * (2.155 + .15), [(0, 0), (.03, .01), (.04, .06), (.036, .19), (.018, .235), (0, .24)], 12, "silver")
        lens = lambda x, y, z, r, m, tilt=90: s.at(x, y, z, rx=tilt)
        for x in (-.575, .575):
            with s.at(x, .665, 2.055, rx=90): s.lathe(0, 0, 0, [(.150, -.30), (.150, -.16), (.143, -.05), (.134, .045)], 32, black); s.lathe(0, 0, 0, [(.134, .040), (.137, .052), (.134, .074), (.122, .090), (.107, .094), (.107, .078)], 32, "silver"); s.lathe(0, .080, 0, [(.108, 0), (.09, .022), (.055, .037), (0, .044)], 28, "lens" if taxi else "glow")
            with s.at(x * 1.02, .515, 2.10, rx=90): s.lathe(0, 0, 0, [(.042, -.08), (.042, .04), (.034, .048)], 16, "silver"); s.lathe(0, .042, 0, [(.034, 0), (.022, .014), (0, .02)], 16, "amber")
            with s.at(x * 1.13, .70, -2.065, rx=-90): s.lathe(0, 0, 0, [(0, -.27), (.050, -.26), (.058, -.10), (.058, .035), (.048, .044)], 18, "silver"); s.lathe(0, .038, 0, [(.05, 0), (.034, .02), (0, .03)], 18, "tail" if taxi else "red")
        zf = lambda x, y: 2.212 - .10 * (abs(x) / .4) ** 2.6
        seat = lambda x, y: next((z for z in np.arange(2.15, 1.6, -.01) if over(x, z) >= y + .004), 1.6)
        G = [(lambda t: (.388 * (abs(math.cos(t)) ** .62) * (1 if math.cos(t) > 0 else -1) * (.90 if math.sin(t) < 0 else 1), .655 + .125 * (abs(math.sin(t)) ** .8) * (1 if math.sin(t) > 0 else -1)))(2 * math.pi * i / 40) for i in range(41)]; hose(s, [(x, y, zf(x, y)) for x, y in G], .015, seg=8, up=(0, 0, 1))
        J = [(x * 1.02, .655 + (y - .655) * 1.04, zf(x, y), seat(x * 1.02, .655 + (y - .655) * 1.04)) for x, y in G]; s.grid(lambda u, v: (lambda g: (g[0] * (1 + .05 * math.sin(v * 1.4)), g[1] + .012 * math.sin(v * 1.4), g[2] + (g[3] - .03 - g[2]) * v))(J[40 - round(u * 40)]), 40, 4, black)
        s.grid(lambda u, v: (lambda a, b: (a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, zf(a[0], 0) - .032))(G[20 + round(u * 20)], G[20 - round(u * 20)]), 20, 1, "soot")
        for i in range(8):
            y = .56 + i * .0275; w = .383 * max(0, 1 - (abs(y - .655) / .128) ** 2.5) ** (.31) * (.90 if y < .655 else 1); P = [(x, y, zf(x, y) - .006) for x in np.linspace(-w, w, 9)]
            hose(s, P, .0065, seg=6)
        for z, k in ((2.29, 1), (-2.205, -1)):                                  # number plates
            y = .315 if k > 0 else .565; c = [(-.17 * k, y, z), (.17 * k, y, z), (.17 * k, y + .105, z), (-.17 * k, y + .105, z)]; s.box(0, y - .008, z - k * .009, .36, .121, .014, "soot"); v = .5 if taxi else 0; s.face(c, "pic:number-plate", uvs=[(0, v), (1, v), (1, v + .5), (0, v + .5)])
        s.box(0, .685, -2.19, .16, .022, .03, "silver"); s.tube((-.46, .235, -1.9), (-.46, .235, -2.22), .02, seg=8, mat="iron")
        for x in (-.26, .30): s.beam((x, 1.02, .925), (x + .30, 1.10, .815), .011, .009, "soot"); s.lathe(x, .985, .93, [(.014, 0), (.014, .03), (0, .036)], 8, "silver")
        for k in (1, -1):                                                       # mirrors out on the wings
            y = over(.66, 1.42); s.tube((k * .66, y - .01, 1.42), (k * .70, y + .10, 1.40), .008, seg=8, mat="silver")
            with s.at(k * .705, y + .125, 1.39, rx=-90): s.lathe(0, 0, 0, [(0, 0), (.054, .003), (.057, .012), (.040, .036), (0, .047)], 20, "silver")
        if taxi:
            for y, a, b, w in ((1.60, .12, -.72, .47),):                        # the carrier on the roof
                for x in (-w, -w / 3, w / 3, w): s.tube((x, y, a), (x, y, b), .011, seg=8, mat="pewter")
                for z in (a, (2 * a + b) / 3, (a + 2 * b) / 3, b): s.tube((-w, y, z), (w, y, z), .011, seg=8, mat="pewter")
                for x in (-w, w):
                    s.tube((x, y + .07, a), (x, y + .07, b), .011, seg=8, mat="pewter")
                    for z in (a, (a + b) / 2, b): s.tube((x, 1.45, z), (x, y + .07, z), .010, seg=8, mat="pewter")
                for z in (a, b): s.tube((-w, y + .07, z), (w, y + .07, z), .011, seg=8, mat="pewter")
            with s.at(.64, over(.64, 1.0) - .02, 1.0, ry=8):                                     # the fare meter, with its flag up: free
                s.tube((0, 0, 0), (0, .10, 0), .012, seg=8, mat="iron"); s.box(0, .09, 0, .15, .17, .11, "iron"); s.box(0, .125, -.0565, .118, .085, .005, "cream"); [s.box(-.034 + i * .034, .148, -.0595, .022, .036, .003, "soot") for i in range(3)]
                s.lathe(0, .26, 0, [(.06, 0), (.05, .02), (0, .028)], 14, "iron"); s.beam((.085, .18, 0), (.085, .36, 0), .010, .010, "silver"); s.box(.085, .315, 0, .006, .055, .10, "red")
    if wheels:
        for a in AXLES:
            for k in (1, -1):
                with s.at(k * .705, TYRE, a, ry=0 if k > 0 else 180): wheel(s)


def wheel(s):
    """One wheel of an Ambassador, its outer face along +x, middle at the origin."""
    r = TYRE
    with s.at(0, 0, 0, rz=-90): s.lathe(0, -.085, 0, [(0, .02), (.20, 0), (r - .03, .004), (r - .006, .03), (r, .055), (r, .115), (r - .006, .14), (r - .035, .164), (.225, .172), (.212, .16)], 36, "tyre"); s.lathe(0, .062, 0, [(.214, .012), (.20, .02), (.185, .006), (.14, .0), (.125, .008)], 32, "lacquer"); s.lathe(0, .066, 0, [(.128, 0), (.12, .022), (.085, .042), (.03, .05), (0, .051)], 28, "silver"); s.lathe(0, -.085, 0, [(0, .02), (.205, .0)][::-1], 24, "soot")


