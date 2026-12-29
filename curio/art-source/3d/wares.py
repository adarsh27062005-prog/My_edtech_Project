"""Clothes, a trophy and goods on shelves as real things, where painted cut-outs stood before: a coat and a gown on their
stands, coats and costumes on a rail, a stag's head, and what the food stalls keep behind the counter.

They fill the same rectangle as the picture: middle of the foot at the origin, facing +z, w wide and h high. The goods of the
stalls stand on the shelf that is there."""
from fronts import *
from bombay import hose
from machines import squash, torus


# ------------------------------------------------ how to sew
def bend(P, n=4):
    """A curve without corners through these points, n pieces between each two. Points may carry a radius or anything else behind x, y, z."""
    P = [P[0]] + list(P) + [P[-1]]; out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for i in range(n): t = i / n; out.append(tuple(.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - w) * t * t + (3 * q - p - 3 * r + w) * t ** 3) for p, q, r, w in zip(a, b, c, d)))
    return out + [tuple(P[-1])]


def bar(Q, up=(0, 0, 1), flat=1.):
    """The skin of a round bar through these points, as a function of (which point, angle), and how many pieces it has."""
    P = [Vector(q[:3]) for q in Q]; R = [max(0, q[3]) for q in Q]; n = len(P) - 1; T = [(P[min(n, i + 1)] - P[max(0, i - 1)]).normalized() for i in range(n + 1)]; A, B = [], []
    for t in T: a = t.cross(Vector(up)); A.append(a.normalized() if a.length > .05 or not A else A[-1]); B.append(A[-1].cross(t))
    return (lambda i, a: P[i] + (A[i] * math.cos(a) + B[i] * (math.sin(a) * flat)) * R[i]), n


def limb(s, Q, m, seg=10, up=(0, 0, 1), flat=1., caps="ab"):
    """A round bar whose thickness changes on the way: an arm, an antler, a scarf. Q: (x, y, z, radius); flat squeezes it along `up`."""
    f, n = bar(Q, up, flat); s.grid(lambda u, v: f(round(v * n), -math.tau * u), seg, n, m)
    for i, k in ((0, "a"), (n, "b")):
        if k in caps and Q[i][3] > .002: q = [f(i, math.tau * j / seg) for j in range(seg)]; s.face(q[::-1] if i else q, m, uvs=[(c[0], c[1]) for c in q])


def outline(rows, n=6):
    """rows: (height, half the width, half the depth, how far forward). Gives the last three for any height, without corners."""
    Q = np.array(bend(rows, n)); return lambda y: [float(np.interp(y, Q[:, 0], Q[:, k])) for k in range(1, 4)]


class Cut:
    """The shape of a garment: a tube round a body. t = the angle round it, 0 in front, a quarter turn to the viewer's right."""
    def __init__(self, rows, fold=0., waist=1.1, hem=.3, waves=(7, 11), seed=1): self.S, self.fold, self.waist, self.hem, self.waves, self.f = outline(rows), fold, waist, hem, waves, seed * 1.7
    def __call__(self, t, y, o=0.):
        a, b, z = self.S(y); A = self.fold * min(1, max(0, (self.waist - y) / (self.waist - self.hem))) ** 1.2; k = 1 + A * (math.cos(self.waves[0] * t + self.f) + .5 * math.cos(self.waves[1] * t + 2 * self.f)); return ((a * k + o) * math.sin(t), y, z + (b * k + o) * math.cos(t))
    def open(self, y, gap): return math.asin(min(.95, gap / self.S(y)[0]))


def lid(s, cut, y, m="soot", n=24, o=0.):
    """Closes a garment at this height, seen from above."""
    q = [cut(math.tau * i / n, y, o) for i in range(n)]; s.face(q, m, uvs=[(p[0], p[2]) for p in q])


def patch(s, cut, t0, t1, y0, y1, m, o=.008, nu=4, nv=3, k=1):
    """A piece sewn on: raised in the middle, its edges on the cloth. t0, t1: numbers or functions of the height."""
    F = lambda q: q if callable(q) else (lambda y: q); a, b = F(t0), F(t1); g = lambda v: 1 - abs(2 * v - 1) ** 5
    def f(u, v): u = u if k > 0 else 1 - u; y = y0 + (y1 - y0) * v; return cut(k * (a(y) + (b(y) - a(y)) * u), y, o * g(u) * g(v) + .0012)
    s.grid(f, nu, nv, m)


LAST = [(.024, .153, .010, .153, .008), (.041, .143, .000, .143, .026), (.051, .122, -.003, .122, .0385), (.058, .090, -.003, .088, .0465), (.069, .052, -.003, .046, .0455), (.084, .022, -.002, -.008, .0405)]          # a foot from the toe on: top y, z, bottom y, z, half the width
LOW = LAST + [(.093, .004, -.002, -.058, .0375), (.0945, -.003, -.001, -.104, .0365), (.0925, -.005, .030, -.1235, .0350), (.0885, -.006, .076, -.1180, .0325)]
HIGH = LAST + [(.102, .004, -.002, -.058, .0375), (.116, -.004, -.001, -.104, .0365), (.128, -.008, .030, -.1245, .0355), (.142, -.010, .080, -.120, .0355), (.160, -.010, .125, -.108, .0365), (.176, -.008, .172, -.110, .0385)]
TREAD = [(-.1290, 0), (-.1265, .0150), (-.1180, .0290), (-.1000, .0378), (-.0700, .0392), (-.0300, .0370), (0, .0395), (.0300, .0450), (.0600, .0500), (.0900, .0510), (.1150, .0455), (.1350, .0375), (.1500, .0260), (.1580, .0135), (.1605, 0)]          # the outline of the sole: z, half the width


def shoe(s, m="leather-black", high=False, side=1, inside="leather-tan", lace="soot"):
    """A laced shoe or ankle boot, .29 m long, its toe towards +z, standing on the ground. side: 1 for the left foot, -1 for the right."""
    R = np.array(bend(HIGH if high else LOW, 2)); n = len(R) - 1; seg = 16; X = Vector((1, 0, 0)); ease = lambda t: (lambda q: q * q * (3 - 2 * q))(min(1, max(0, t)))
    lift = lambda z: .0085 + .0165 * ease((.035 - z) / .080); lean = lambda z: side * -.0080 * max(0, (z - .01) / .14) ** 2          # the heel holds the back up; the toe turns in
    def P(v, a, o=0.):
        q = v * n; i = min(n - 1, int(q)); y1, z1, y0, z0, w = R[i] + (R[i + 1] - R[i]) * (q - i); A = Vector((0, (y1 - y0) / 2, (z1 - z0) / 2)); c, d = math.cos(a), math.sin(a); k = min(1, max(0, (v - .62) / .25)); e = .82 + .18 * k
        p = Vector((0, (y1 + y0) / 2, (z1 + z0) / 2)) + A * math.copysign(abs(c) ** (e if c > 0 else e * .72 + .28 * k), c) + X * (w * math.copysign(abs(d) ** e, d) * (1 - .13 * (1 - k) * c)) + (A.normalized() * c + X * d) * o
        return Vector((p.x + lean(p.z), p.y + lift(p.z), p.z))
    s.grid(lambda u, v: tuple(P(v, math.tau * u)), seg, n, m); q = [tuple(P(0, -math.tau * j / seg)) for j in range(seg)]; s.face(q, m, uvs=[(p[0], p[1]) for p in q])
    # the opening: a rolled edge, the lining going down, the sole inside
    limb(s, [(*P(1, math.pi + math.tau * j / seg), .0021) for j in range(seg + 1)], m, 5, up=(0, 1, 0), caps=""); O = (P(1, 0) + P(1, math.pi)) / 2; down = .050 if high else .034
    I = lambda a, t: tuple(O + (P(1, a) - O) * (.95 - .13 * t) - Vector((0, down * t, 0))); s.grid(lambda u, t: I(math.tau * u, t), seg, 1, inside); q = [I(math.tau * j / seg, 1) for j in range(seg)]; s.face(q, inside, uvs=[(p[0], p[2]) for p in q])
    # sole and heel
    L = [(w, z) for z, w in TREAD] + [(-w, z) for z, w in TREAD[-2:0:-1]]; N = len(L); K = len(TREAD) - 1
    s.grid(lambda u, v: (lambda x, z: (x + lean(z), lift(z) + .0008 - .0066 * v, z))(*L[round(u * N) % N]), N, 1, "leather-black")
    for y, k in ((.0008, -1), (-.0058, 1)): s.grid(lambda u, v: (lambda z, w: (lean(z) + k * (2 * u - 1) * w, lift(z) + y, z))(*TREAD[round(v * K)]), 1, K, "leather-black")
    H = [(-.0388, -.062)] + [(-w, z) for z, w in TREAD[4:0:-1]] + [(w, z) for z, w in TREAD[:5]] + [(.0388, -.062)]; s.grid(lambda u, v: (lambda x, z: (x * (1 - .05 * v), (1 - v) * (lift(z) - .0054), z))(*H[round(u * len(H)) % len(H)]), len(H), 1, "leather-black")
    # tongue, laces, bow
    v0 = .40 if high else .47; v1 = .97 if high else .88; i0 = round(v0 * n); da = math.tau / seg
    def flat(u, v): i = i0 + round(v * (n - i0)); k = 2 * u - 1; return tuple(P(i / n, 0, .0006) * (1 - abs(k) * .5) + P(i / n, da * (1 if k > 0 else -1), .0006) * abs(k) * .5)          # it lies on the leather's own facets
    s.grid(flat, 2, n - i0, "soot"); rows = 7 if high else 4
    for j in range(rows): v = v0 + .03 + (v1 - v0 - .03) * j / (rows - 1); limb(s, [(*P(v, a, o), .0015) for a, o in ((-.42, .0004), (-.2, .0022), (.2, .0022), (.42, .0004))], lace, 4)
    v = v1; k0 = P(v, 0, .0030); t = (P(v - .06, 0) - P(v, 0)).normalized(); g = X.cross(-t).normalized(); g = g if g.y > 0 else -g; at = lambda x, y, z: tuple(k0 + X * x + g * y + t * z)
    for k in (-1, 1):
        limb(s, bend([(*at(0, .0005, 0), .0013), (*at(k * .012, .0070, .003), .0013), (*at(k * .027, .0035, .009), .0013), (*at(k * .025, .0005, .015), .0013), (*at(k * .010, .0020, .008), .0013), (*at(0, .0010, .001), .0013)], 2), lace, 4)
        limb(s, bend([(*at(0, .0010, 0), .0013), (*at(k * .006, .0030, .012), .0013), (*at(k * .013, .0010, .026), .0010)], 2), lace, 4)


SHOULDERS = [(1.42, .232, .128, 0), (1.50, .222, .112, -.004), (1.56, .150, .092, -.008), (1.60, .085, .075, -.010)]


def coat(s, m="greatcoat", hem=.31, inside="soot", gap=(.070, .095), seg=34, rows=15, arm=(.312, .325, .84), thin=1., cuffs=None, buttons=True, seed=1, arms=True, wide=1., edge=None):
    """An overcoat, shoulders at 1.5 m. gap: half the opening in front, at the chest and at the hem. thin < 1: nobody is in it. arm: how far out elbow and hand are, how low the hand is."""
    d = 1.12 - hem; C = Cut([(hem, (.235 + .11 * d) * wide, .125 * thin + .09 * d, 0), (hem + d * .4, (.215 + .075 * d) * wide, .125 * thin + .055 * d, 0), (1.12, .205 * wide, .126 * thin, 0), (1.30, .220, .130 * thin, 0)] + [(y, a, b * thin, z) for y, a, b, z in SHOULDERS], .055, 1.12, hem, (7, 11), seed)
    G = lambda y: gap[0] + (gap[1] - gap[0]) * max(0, min(1, (1.3 - y) / (1.3 - hem))); T = lambda y: C.open(y, G(y)); Y = lambda v: hem + (1.60 - hem) * v; low = rows < 10
    def body(u, v, o=0.): y = Y(v); t = T(y); return C(t + (math.tau - 2 * t) * u, y, o)
    s.grid(body, seg, rows, m if edge is None else (lambda u, v: edge if v < 1 / rows or min(u, 1 - u) < 1.1 / seg else m))
    if gap[1]: s.grid(lambda u, v: body(1 - u, v, -.012 * min(1, 5 * u, 5 * (1 - u), 6 * v)), seg, rows, inside)
    s.face([(.074 * math.sin(a), 1.602, -.008 + .068 * math.cos(a)) for a in (math.tau * i / 16 for i in range(16))], inside)
    for k in (-1, 1):
        patch(s, C, T, lambda y: T(y) + .50 * max(0, (y - 1.20) / .30) ** .7 * (1 if y < 1.49 else .62), 1.20, 1.585, m, .014, 3 if low else 5, 4 if low else 8, k)
        if not low: patch(s, C, .72, 1.22, .925, .985, m, .010, 5, 4, k)
        if arms:
            Q = [(k * .150, 1.488, -.004, .062), (k * .236, 1.438, -.002, .076), (k * (arm[0] - .022), 1.28, 0, .071), (k * arm[0], 1.10, .012, .065), (k * (arm[0] + arm[1]) / 2, .97, .032, .060), (k * arm[1], arm[2], .055, .060)]; limb(s, bend(Q, 1 if low else 3), m, 7 if low else 12)
            if not low: a, b = Vector(Q[-2][:3]), Vector(Q[-1][:3]); e = b + (b - a).normalized() * .004; limb(s, [(*a.lerp(b, .22), .064), (*a.lerp(b, .30), .067), (*b, .068), (*e, .064), (*e, .05), (*(e - (b - a).normalized() * .02), .048)], cuffs or m, 12, caps=""); s.grid(lambda u, v, e=e: tuple(e - (b - a).normalized() * .02 + (Vector((1, 0, 0)) * math.cos(math.tau * u) + Vector((0, .3, .95)) * math.sin(math.tau * u)) * .05 * (1 - v)), 8, 1, inside)
    def collar(u, v): t = .30 + (math.tau - .60) * u; p, q, r = C(t, 1.560, .014), (.086 * math.sin(t), 1.664 - .030 * max(0, math.cos(t)), -.006 + .080 * math.cos(t)), (.070 * math.sin(t), 1.60, -.008 + .064 * math.cos(t)); return p if v < .2 else q if v < .8 else r
    s.grid(collar, 12 if low else 24, 2, m)
    if buttons: [disc(s, *C(-T(y) - .13, y, .002), [(.013, 0), (.012, .004), (0, .005)], "black", 8) for y in (1.13, 1.00, .87, .74) if y > hem + .1]
    return C


def stand(s, top, m="oak"):
    """The turned foot and pole a tailor's dummy stands on."""
    s.lathe(0, 0, 0, [(0, 0), (.195, 0), (.202, .010), (.200, .024), (.160, .042), (.085, .062), (.050, .085), (.036, .12), (.030, .17), (.040, .21), (.040, .225), (.026, .25), (.024, top)], 26, m)


def neck(s, y=1.56, r=.056):
    """The linen neck of a dummy and the knob it ends in."""
    s.lathe(0, y, -.008, [(r * 1.5, 0), (r * 1.12, .035), (r, .075), (r * .98, .135), (r * .90, .142), (0, .143)], 20, "linen"); s.lathe(0, y + .14, -.008, blown([(.030, 0), (.018, .012), (.017, .022), (.030, .042), (.027, .066), (.010, .082), (0, .084)], 2), 16, "oak")


@model("stand-coat")
def stand_coat(s, w, h, name):
    """An overcoat with a waistcoat and a red scarf on a dummy."""
    with s.at(0, 0, 0, s=h / 1.79), s.props():
        stand(s, 1.0); V = Cut([(.93, .120, .078, 0), (1.05, .146, .098, 0), (1.22, .156, .106, 0), (1.38, .172, .114, 0), (1.50, .165, .092, -.004), (1.60, .066, .062, -.008)]); s.grid(lambda u, v: V(math.tau * u, .93 + .67 * v), 24, 9, "felt"); s.face([V(math.tau * i / 24, .93) for i in range(24)], "soot")
        patch(s, V, lambda y: -.62 * max(0, (y - 1.31) / .27), lambda y: .62 * max(0, (y - 1.31) / .27), 1.315, 1.585, "linen", .004, 6, 5); limb(s, bend([(0, 1.575, .062, .020), (0, 1.545, .092, .026), (0, 1.50, .104, .022), (0, 1.42, .121, .030), (0, 1.36, .122, .020)], 2), "maroon", 8, flat=.45)
        [disc(s, *V(0, y, .001), [(.009, 0), (.008, .003), (0, .004)], "brass", 8) for y in (1.28, 1.21, 1.14, 1.07, 1.0)]; [s.lathe(k * .030, 1.565, .058, [(.030, 0), (.026, .035), (0, .04)], 8, "linen") for k in (-1, 1)]; neck(s); C = coat(s)
        limb(s, bend([(.092, 1.555, .070, .030), (.112, 1.60, .010, .034), (.075, 1.635, -.070, .036), (0, 1.645, -.095, .036), (-.075, 1.635, -.070, .036), (-.112, 1.60, .010, .034), (-.092, 1.555, .070, .030)], 3), "maroon", 9)
        for k, lo in ((-1, .80), (1, .93)):
            q = [(k * .088, 1.575, .066, .040), (k * .098, 1.52, .108, .046)] + [(k * (.104 + .010 * math.sin(y * 9)), y, C(.45, max(y, .5), .022)[2], .047) for y in np.linspace(1.42, lo, 6)]; limb(s, bend(q, 2), "maroon", 10, flat=.30); z = q[-1][2]; [s.beam((k * (.104 + .010 * math.sin(lo * 9)) + (i - 2.5) * .015, lo + .004, z), (k * .108 + (i - 2.5) * .016, lo - .055, z + .004), .006, .006, "maroon", ends=False) for i in range(6)]


def gown(s, m="gown", trim=None, inside="soot", tiers=0, sleeve=1.19, bustle=.10, seed=2, seg=44):
    """A lady's dress of the 1890s, shoulders at 1.5 m. tiers: so many flounces down the skirt, else a draped overskirt."""
    K = Cut([(.02, .470, .430, -.05), (.25, .430, .395, -.05), (.55, .360, .335, -.048), (.82, .275, .262, -.040), (1.00, .195, .185, -.022), (1.12, .136, .114, -.002)], .050, 1.02, .02, (13, 21), seed); B = Cut([(1.03, .172, .140, -.006), (1.11, .137, .114, 0), (1.24, .150, .122, .006), (1.37, .172, .142, .012), (1.45, .172, .124, .004), (1.515, .160, .094, -.004), (1.555, .098, .078, -.008)])
    back = lambda t, y: bustle * max(0, -math.cos(t)) ** 2 * math.exp(-((y - .88) / .17) ** 2); lift = lambda p, t, o: (p[0] + math.sin(t) * o, p[1], p[2] + math.cos(t) * o)
    s.grid(lambda u, v: (lambda t, y: lift(K(t, y), t, back(t, y)))(math.tau * u, .02 + 1.10 * v), seg, 12, m); s.grid(lambda u, v: K(math.tau * (1 - u), .02 + .25 * v, -.02 - .20 * v), seg, 2, "soot")
    def flounce(y0, y1, o0, o1, n, c, band=None): s.grid(lambda u, v: (lambda t: lift(K(t, y0), t, back(t, y0) + (o0 + .011 * math.cos(n * t) if v > .5 else 0)))(math.tau * u), n * 3, 1, band or c); s.grid(lambda u, v: (lambda t, y: lift(K(t, y), t, back(t, y) + o1 + (o0 - o1) * (1 - v) + .011 * (1 - v) * math.cos(n * t)))(math.tau * u, y0 + (y1 - y0) * v), n * 3, 3, (lambda u, v: band if v < .34 else c) if band else c)
    if tiers: [flounce(.03 + i * 1.0 / tiers * .92, .03 + (i + 1.18) / tiers * .92, .030, .004, 26 - i * 3, m, trim) for i in range(tiers)]
    else:
        flounce(.02, .115, .026, .006, 34, m); low = lambda t: .50 + .17 * math.cos(2 * t + .5) ** 2 - .05 * math.cos(t)
        def drape(u, v): t = math.tau * u; y = low(t) + (1.10 - low(t)) * v; p = K(t, y); return lift(p, t, back(t, y) + .012 + .024 * (1 - v) ** .5 + .011 * math.sin(v * 17 + 2.6 * math.cos(t - .5)) * min(1, 4 * v, 5 * (1 - v)))
        s.grid(drape, seg, 14, m); s.grid(lambda u, v: (lambda t: lift(K(t, low(t)), t, back(t, low(t)) + (.036 if v < .5 else .006)))(math.tau * u), seg, 1, m); [s.lathe(k * .245, .86, -.06, blown([(0, 0), (.055, .010), (.075, .045), (.050, .085), (0, .095)], 2), 12, m) for k in (-1,)]
    y = lambda t, v: 1.03 + .035 * (1 - math.cos(t)) * .5 + (1.555 - 1.03) * v
    s.grid(lambda u, v: B(math.tau * u, max(1.03, y(math.tau * u, v) - .055 * max(0, math.cos(math.tau * u)) ** 8 * (1 - v) ** 3)), 32, 11, m)
    patch(s, B, lambda q: -.70 * max(0, (q - 1.425) / .12) ** .6, lambda q: .70 * max(0, (q - 1.425) / .12) ** .6, 1.43, 1.552, "linen", .003, 7, 4); [limb(s, bend([(*B(k * .72 * max(.02, (q - 1.425) / .12) ** .6, q, .005), .008) for q in (1.432, 1.46, 1.50, 1.545)], 2), trim or m, 6) for k in (-1, 1)]
    [disc(s, *B(0, 1.075 + i * .046, .001), [(.008, 0), (.007, .004), (0, .005)], "black" if not trim else trim, 8) for i in range(8)]
    for k in (-1, 1): limb(s, bend([(k * .128, 1.505, -.004, .050), (k * .176, 1.488, -.004, .078), (k * .222, 1.41, 0, .086), (k * .240, 1.31, .010, .078), (k * .243, sleeve + .025, .022, .052), (k * .243, sleeve, .024, .050)], 3), m, 14); limb(s, [(k * .243, sleeve + .012, .023, .052), (k * .243, sleeve - .004, .025, .062), (k * .243, sleeve - .018, .026, .066), (k * .243, sleeve - .016, .026, .046)], trim or m, 14)
    lid(s, B, 1.5545, inside, 32); return B


@model("stand-dress")
def stand_dress(s, w, h, name):
    """A blue gown with a draped overskirt on a dummy."""
    with s.at(0, 0, 0, s=h / 1.775), s.props(): gown(s, inside="linen"); neck(s, 1.545, .054)


# ------------------------------------------------ on hangers
def hanger(s, up=.20):
    """A wooden hanger under a hook; shoulders at 1.5 m, the rail `up` above them."""
    hose(s, bend([(-.17, 1.495, 0), (0, 1.565, 0), (.17, 1.495, 0)], 2), .010, "oak", 6, (0, 0, 1)); hose(s, bend([(0, 1.56, 0), (0, 1.5 + up - .055, 0), (.018, 1.5 + up - .030, 0), (.022, 1.5 + up, 0), (0, 1.5 + up + .022, 0), (-.022, 1.5 + up, 0)], 2), .0035, "steel", 5, (0, 0, 1))


CLOTHS = ("charcoal", "felt", "navy", "greatcoat", "charcoal", "tan", "greatcoat", "maroon", "felt", "navy")


@model("rail-coats")
def rail_coats(s, w, h, name, step=.135):
    """Overcoats on a rail that runs along the top of this rectangle, seen from their sleeves."""
    r = s.rng; n = max(1, round(w / step)); i0 = r.randrange(10)
    with s.props():
        for i in range(n):
            k = r.uniform(.90, .96); up = .175
            with s.at((i + .5) * w / n - w / 2, h - (1.5 + up) * k, 0, r.uniform(54, 72), s=k): hanger(s, up); coat(s, CLOTHS[(i0 + i) % 10], r.choice((.42, .46, .52)), gap=(0, 0), seg=16, rows=8, arm=(.246, .240, .84), thin=.62, buttons=False, seed=r.random() * 4)


def jester(s):
    """Red, green and yellow diamonds from neck to ankle, with ruffs."""
    r = random.Random(4); hue = ("cloth-red", "cloth-teal", "cloth-gold", "cloth-orange")
    def suit(f, nu, nv):                                                                # each diamond: four triangles round one point
        P = lambda i, j: f((i % nu) / nu, j / nv); c = {}
        for j in range(nv):
            for i in range(nu):
                for a, b in (((i, j), 1), ((i + 1, j + 1), -1)) if (i + j) % 2 == 0 else (((i + 1, j), 1), ((i, j + 1), -1)):
                    q = (a[0] % nu, a[1]); m = c.setdefault(q, hue[(a[0] % nu // 1 + 2 * a[1]) % 4 if r.random() < .8 else r.randrange(4)]); x = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; k = x.index(a); t = [x[k - 1], x[k], x[(k + 1) % 4]]; s.face([P(*p) for p in t], m, uvs=[(p[0] * .1, p[1] * .1) for p in t], smooth=True)
    B = Cut([(.86, .185, .092, 0), (1.05, .178, .085, 0), (1.25, .196, .088, 0)] + [(y, a * .92, b * .72, z) for y, a, b, z in SHOULDERS], .02, 1.3, .8); suit(lambda u, v: B(math.tau * u, .86 + .74 * v), 16, 14)
    for k in (-1, 1):
        L = [Vector(p[:3]) for p in bend([(k * .092, .90, 0), (k * .098, .60, .005), (k * .100, .32, 0)], 6)]; suit(lambda u, v, k=k: (lambda y, q: (k * (.092 + .008 * (.90 - y)) + q * math.sin(math.tau * u), y, q * .85 * math.cos(math.tau * u)))(.90 - .60 * (1 - v), .090 - .030 * (1 - v)), 10, 12)
        f, n = bar(bend([(k * .275, .90, .012, .046), (k * .268, 1.10, .008, .055), (k * .245, 1.30, 0, .064), (k * .205, 1.45, 0, .066), (k * .12, 1.515, 0, .050)], 3)); suit(lambda u, v, f=f, n=n: tuple(f(round(v * n), -math.tau * u)), 10, n); [torus(s, x, y, 0, R, .020, "linen", 14, 6, True) for x, y, R in ((k * .27, .885, .044), (k * .098, .295, .062))]
    ruff = lambda u, v, y: (lambda t, q: (q * math.sin(t), y + (1.572 + .013 * math.cos(15 * t) - y) * v, q * .74 * math.cos(t)))(math.tau * u, .066 + .125 * v)
    s.grid(lambda u, v: ruff(u, 1 - v, 1.588), 60, 2, "linen"); s.grid(lambda u, v: ruff(u, v, 1.548), 60, 2, "linen"); lid(s, B, 1.585)


def hussar(s):
    """A red jacket with gold braid."""
    C = coat(s, "cloth-red", .86, gap=(0, 0), seg=26, rows=10, arm=(.285, .290, .86), thin=.72, cuffs="cloth-gold", buttons=False, seed=2, edge="cloth-gold")
    for i in range(6): y = 1.00 + i * .078; q = .62 + .05 * i; hose(s, [C(t, y - .010 * math.cos(t * 3), .010) for t in np.linspace(-q, q, 9)], .0065, "brass", 6); [disc(s, *C(t, y, .010), [(.012, 0), (.010, .007), (0, .009)], "brass", 9) for t in (-q, 0, q)]
    for k in (-1, 1):
        with s.at(k * .185, 1.545, -.004, 0, 0, -k * 26): s.lathe(0, 0, 0, [(0, -.004), (.062, 0), (.064, .010), (.050, .018), (0, .020)], 14, "brass"); [s.tube((.060 * math.cos(a), .002, .060 * math.sin(a)), (.066 * math.cos(a), -.036, .066 * math.sin(a)), .005, seg=5, mat="cloth-gold", caps="b") for a in (j / 12 * math.tau for j in range(12))]


def cape(s):
    """A purple cloak with a gold hem."""
    C = Cut([(.30, .330, .190, 0), (.75, .285, .150, 0), (1.15, .245, .112, 0), (1.40, .222, .096, 0), (1.52, .165, .078, -.004), (1.60, .080, .060, -.008)], .085, 1.45, .30, (9, 14), 3); G = lambda y: C.open(y, .012 + .035 * max(0, (1.3 - y)))
    f = lambda u, v, o=0.: (lambda y: C(G(y) + (math.tau - 2 * G(y)) * u, y, o))(.30 + 1.30 * v); s.grid(f, 44, 14, lambda u, v: "cloth-gold" if v < .072 or min(u, 1 - u) < .024 else "cloth-purple"); s.grid(lambda u, v: f(1 - u, v, -.010 * min(1, 6 * v, 6 * u, 6 - 6 * u)), 44, 14, "soot"); lid(s, C, 1.598)
    s.grid(lambda u, v: (lambda t: C(t, 1.555, .012) if v < .2 else (.105 * math.sin(t), 1.69, -.012 + .092 * math.cos(t)) if v < .8 else (.066 * math.sin(t), 1.60, -.008 + .055 * math.cos(t)))(.25 + (math.tau - .5) * u), 18, 2, "cloth-purple"); disc(s, 0, 1.555, C(0, 1.555, .014)[2], [(.020, 0), (.018, .008), (0, .010)], "brass", 12)


@model("rail-costumes")
def rail_costumes(s, w, h, name):
    """Four costumes on a rail along the top of this rectangle: a jester's suit, a red jacket, a purple cape, a white gown."""
    k = (h - .02) / 1.70
    with s.props():
        for x, turn, make, wide, deep in ((-.390, 24, jester, 1, 1), (-.140, 34, hussar, 1, 1), (.105, 30, cape, .9, .9), (.335, 20, lambda q: gown(q, "linen", "cloth-purple", tiers=4, sleeve=.98, bustle=.03, seg=36), .84, .50)):
            with s.at(x * w, h - 1.70 * k, 0, turn, s=k), squash(s, wide, 1, deep): hanger(s); make(s)


# ------------------------------------------------ on the wall
@model("stag")
def stag(s, w, h, name):
    """A stag's head on an oak shield. Measures are those of the old painting: 312 x 344."""
    u = w / 312; X = lambda x, y, z: (x * u, (344 - y) * u, z * u)
    with s.props():
        for q, z, m in ((1., 0, "oak"), (.86, 13, "walnut")):
            c = [(77 * q * a, 262 + (y - 262) * q) for a, y in ((-1, 262), (-.80, 302), (-.42, 330), (0, 343), (.42, 330), (.80, 302), (1, 262), (.99, 188), (.82, 180), (.42, 194), (0, 187), (-.42, 194), (-.82, 180), (-.99, 188))]; P = [X(x, y, z + 13) for x, y in c]; Q = [X(x, y, z) for x, y in c]
            s.face(P, m); [s.quad(Q[i], Q[(i + 1) % 14], P[(i + 1) % 14], P[i], m) for i in range(14)]
        def skin(rows, m, seg=20, caps=""):                                              # rings along a path: x, y, z, half width, half height, how far the ring leans
            R = bend(rows, 4); n = len(R) - 1
            def f(i, a): x, y, z, p, q, l = R[i]; c, d = math.cos(a) * p, math.sin(a) * q; l = math.radians(l); return X(x + c, y - d * math.cos(l), z + d * math.sin(l))
            s.grid(lambda g, v: f(round(v * n), math.tau * g), seg, n, m)
            for i in [q for q, k in ((0, "a"), (n, "b")) if k in caps]: q = [f(i, math.tau * j / seg) for j in range(seg)]; s.face(q if i else q[::-1], m)
            return f, n
        skin([(0, 262, 20, 50, 62, 0), (0, 250, 50, 44, 54, -12), (0, 226, 86, 36, 44, -32), (0, 198, 112, 31, 37, -44), (0, 184, 120, 27, 30, -46)], "hide", 22, "ab")
        f, n = skin([(0, 158, 92, 20, 16, 20), (0, 160, 104, 31, 27, 34), (0, 168, 126, 34, 31, 48), (0, 180, 146, 29, 28, 56), (0, 194, 165, 21.5, 23, 60), (0, 206, 181, 19, 20, 60), (0, 216, 194, 20.5, 18.5, 56), (0, 222, 203, 17, 14, 50), (0, 225, 209, 8, 6.5, 48)], "hide", 22, "ab")
        with s.at(0, (344 - 216) * u, 205 * u, 0, 38), squash(s, 1, .62, .72): s.lathe(0, 0, 0, blown([(0, -12 * u), (11 * u, -9 * u), (15.5 * u, 0), (11 * u, 9 * u), (0, 12 * u)], 2), 18, "black")
        [s.lathe(k * 7 * u, (344 - 219) * u, 213.5 * u, [(0, -2.6 * u), (2.8 * u, 0), (0, 2.6 * u)], 8, "soot") for k in (-1, 1)]; [hose(s, [Vector(f(i, math.radians(90 - k * e))) for i, e in zip(range(n - 2, n - 13, -2), (158, 146, 137, 131, 127, 124))], 1.3 * u, "soot", 5) for k in (-1, 1)]
        for k in (-1, 1):
            x, y, z = X(k * 29, 172, 134); s.lathe(x, y - 6 * u, z, blown([(0, 0), (4.4 * u, 1.6 * u), (6.4 * u, 6 * u), (4.4 * u, 10.4 * u), (0, 12 * u)], 2), 14, "lacquer"); limb(s, bend([(*X(k * 26, 164, 145), 1.2 * u), (*X(k * 32, 163, 137), 3.0 * u), (*X(k * 35, 167, 125), 1.2 * u)], 3), "hide", 7)
            e = bend([(*X(k * 27, 152, 98), 6 * u), (*X(k * 44, 146, 99), 12 * u), (*X(k * 64, 140, 97), 13 * u), (*X(k * 80, 134, 93), 6 * u), (*X(k * 87, 131, 91), .6 * u)], 3); limb(s, e, "hide", 10, flat=.40); limb(s, [(a, b, c + 4.6 * u, r * .62) for a, b, c, r in e[1:-2]], "tan", 8, flat=.32)
            A = lambda *P: limb(s, bend([(*X(k * x, y, z), r * u) for x, y, z, r in P], 4), "antler", 9)
            A((17, 150, 98, 7.5), (26, 132, 88, 7.2), (50, 110, 70, 6.6), (88, 94, 58, 6.2), (118, 74, 62, 5.6), (130, 44, 74, 4.6), (122, 16, 86, 3.0), (112, 1, 92, .8)); A((24, 134, 90, 5.2), (32, 118, 108, 4.4), (34, 98, 124, 3.0), (31, 84, 130, .8)); A((48, 112, 71, 4.8), (54, 94, 86, 3.8), (52, 76, 98, .8)); A((98, 90, 58, 4.8), (124, 80, 74, 3.8), (146, 62, 86, 2.6), (152, 44, 90, .8)); A((129, 54, 70, 4.2), (144, 34, 72, 3.0), (152, 14, 76, .8)); A((127, 30, 80, 3.4), (110, 22, 92, 2.4), (99, 6, 98, .8)); s.lathe(*X(k * 17, 153, 99), [(9.5 * u, -2 * u), (10.5 * u, 1 * u), (8 * u, 5 * u)], 12, "antler")


# ------------------------------------------------ behind the counter
def pot(s, x, y, z, r, h, m, fill=None, seg=24):
    """A round-bellied pot with a rolled rim."""
    P = blown([(.52 * r, 0), (.86 * r, .16 * h), (r, .46 * h), (.82 * r, .78 * h), (.70 * r, .88 * h), (.74 * r, .95 * h), (.82 * r, .985 * h)], 3); s.lathe(x, y, z, [(0, 0)] + P + [(.82 * r, h), (.76 * r, h), (.66 * r, .90 * h)], seg, m); fill and s.lathe(x, y + h * .90, z, [(.67 * r, 0), (.4 * r, .008), (0, .012)], seg, fill)


def cups(s, x, y, z, r, h, n, m, seg=16):
    """A stack of n beakers."""
    for i in range(n): b = y + i * h * .34; s.lathe(x, b, z, [(0, 0), (.70 * r, 0), (.74 * r, .02 * h), (.97 * r, .93 * h), (r, .95 * h), (r, h), (.92 * r, h), (.72 * r, .3 * h if i == n - 1 else .9 * h), (0, .3 * h if i == n - 1 else .9 * h)], seg, m)


@model("shelf-chai")
def shelf_chai(s, w, h, name):
    """A brass kettle, clay cups and three jars of biscuits."""
    from bombay import kettle; u = w / 376; y = 0
    with s.props():
        kettle(s, -128 * u, y, .13, 1.62 * w / 1.32, "brass", 24)
        for x, n in ((-49, 5), (-12, 6)): cups(s, x * u, y, .13, 17 * u, 50 * u, n, "clay")
        for i, x in enumerate((36, 95, 153)):
            X, R = x * u, 27 * u; s.lathe(X, y, .13, [(0, 0), (R * .96, 0), (R, .006), (R, 74 * u), (R * .86, 84 * u), (R * .84, 90 * u)], 24, "glass"); s.lathe(X, y + 88 * u, .13, [(R * .92, 0), (R * .94, .014), (R * .60, .026), (.012, .030), (.018, .044), (0, .052)], 22, "pewter")
            s.lathe(X, y + .004, .13, [(R * 1.004, .006), (R * 1.012, .012), (R * 1.012, 57 * u), (R * .8, 62 * u), (0, 64 * u)], 22, "biscuit"); s.lathe(X, y + 20 * u, .13, [(R * 1.02, 0), (R * 1.022, .002), (R * 1.022, 26 * u), (R * 1.02, 27 * u)], 22, "paper")


@model("shelf-chaat")
def shelf_chaat(s, w, h, name):
    """A basket heaped with golgappas, a covered brass pot, two bowls of chutney."""
    u = w / 352; y = 0; r = random.Random(5)
    with s.props():
        X = -86 * u; R = 84 * u; z = .15
        with s.at(X, y, z): s.lathe(0, 0, 0, [(0, 0), (.74 * R, 0), (.80 * R, .01), (.97 * R, 56 * u)], 28, "rope"); [torus(s, 0, (7 + i * 9.5) * u, 0, (.80 + .030 * i) * R, 4.6 * u, "tan", 28, 6, True) for i in range(6)]; torus(s, 0, 62 * u, 0, .985 * R, 6 * u, "tan", 30, 7, True); s.lathe(0, 54 * u, 0, [(.95 * R, 0), (.5 * R, .02), (0, .03)], 20, "tan")
        ball = lambda a, b, c, q: s.lathe(a, b - q * u, c, blown([(0, 0), (.70 * q * u, .28 * q * u), (q * u, q * u), (.72 * q * u, 1.70 * q * u), (0, 1.96 * q * u)], 2), 12, "biscuit")
        for n, q, up in ((13, 66, 74), (9, 44, 92), (5, 23, 110), (1, 0, 126)): f = r.random() * 6; [ball(X + math.cos(f + i / n * math.tau) * q * u, y + (up + r.uniform(-2, 2)) * u, z + math.sin(f + i / n * math.tau) * q * u, r.uniform(16.5, 19)) for i in range(n)]
        pot(s, 58 * u, y, .10, 57 * u, 92 * u, "brass"); s.lathe(58 * u, y + 90 * u, .10, blown([(50 * u, 0), (48 * u, 5 * u), (28 * u, 13 * u), (9 * u, 17 * u), (5 * u, 21 * u), (10 * u, 27 * u), (7 * u, 32 * u), (0, 34 * u)], 2), 24, "brass")
        for x, m in ((38, "green"), (128, "red")): s.lathe(x * u, y, .205, [(0, 0), (22 * u, 0), (24 * u, 3 * u), (36 * u, 22 * u), (41 * u, 46 * u), (43 * u, 48 * u), (40 * u, 50 * u), (36 * u, 40 * u)], 22, "brass"); s.lathe(x * u, y + 41 * u, .205, [(37 * u, 0), (18 * u, 3 * u), (0, 4 * u)], 18, m)
        s.beam((130 * u, y + 44 * u, .205), (152 * u, y + 78 * u, .23), .008, .008, "brass")


@model("shelf-lassi")
def shelf_lassi(s, w, h, name):
    """Steel beakers and two clay pots of curd."""
    u = w / 384; y = 0
    with s.props():
        for x, n in ((-168, 7), (-125, 7), (-83, 5)): cups(s, x * u, y, .13, 19 * u, 52 * u, n, "silver")
        for x in (2, 128): pot(s, x * u, y, .145, 61 * u, 116 * u, "clay", "white", 28)
