"""The three puppets of the fair on their strings, and what actors put over their faces: masks, a false nose, whiskers.

A puppet is about a metre tall, its hem at the origin, facing +z. Each function gives back where the strings are tied: top of the head,
one hand, the other hand. A mask fills its real size (about 20 cm) round the origin, facing +z."""
from fronts import *
from machines import torus, roll, squash
from wares import bend, limb, outline, Cut


# ------------------------------------------------ painting and sewing on a round body
def lifted(f):
    """A turned body f(angle, height) with a third number: how far off its surface. Angle 0 is in front, growing to the viewer's right."""
    def g(t, y, o=0.):
        p = Vector(f(t, y)); a = Vector(f(t + .03, y)) - Vector(f(t - .03, y)); b = Vector(f(t, y + .004)) - Vector(f(t, y - .004)); return tuple(p + a.cross(b).normalized() * o) if o else tuple(p)
    return g


def decal(s, g, t, y, w, h, m, o=.002, n=10, shape=None):
    """Something painted on: a round or almond patch, w (an angle) to each side and h up and down. shape(angle) -> (across, up) of its edge, 1 = full size."""
    f = shape or (lambda a: (math.cos(a), math.sin(a))); s.grid(lambda u, v: (lambda q: g(t + q[0] * w * (1 - v), y + q[1] * h * (1 - v), o))(f(math.tau * u)), n, 1, m)


almond = lambda a: (math.cos(a), math.sin(a) * (abs(math.sin(a)) ** .35) * (1 if math.sin(a) > 0 else .72))


def stud(s, g, t, y, r, m, o=.004, n=8, tall=1.):
    """A small round thing sewn on, r in metres: a mirror, a button, a petal."""
    c = Vector(g(t, y, o)); a = (Vector(g(t + .03, y, o)) - Vector(g(t - .03, y, o))).normalized(); b = Vector(g(t, y + .004, o)) - Vector(g(t, y - .004, o)); b = (b - a * b.dot(a)).normalized(); s.face([tuple(c + a * (math.cos(w) * r) + b * (math.sin(w) * r * tall)) for w in (math.tau * (i + .5) / n for i in range(n))], m)


def mirror_(s, g, t, y, r, o=.004): stud(s, g, t, y, r * 1.42, "cloth-gold", o, 8); stud(s, g, t, y, r, "silver", o + .0016, 8)


def flower(s, g, t, y, r, m, o=.004, k=1.):
    """Five petals and a middle."""
    R = Vector(g(t, y)); w = (Vector(g(t + .05, y)) - R).length / .05
    for i in range(5): a = math.pi / 2 + math.tau * i / 5; stud(s, g, t + math.cos(a) * r * .62 / w, y + math.sin(a) * r * .62, r * .40, m, o + i * .0002, 6)
    stud(s, g, t, y, r * .30, "cloth-red" if m != "cloth-red" else "cloth-gold", o + .0016, 6)


def pleated(rows, n, deep, waist, hem=0., lean=0.):
    """A skirt as a turned body: rows (height, half across, half through), n pleats that die out at the waist."""
    S = outline([(*r, 0) for r in rows]); 
    def f(t, y): a, b, _ = S(y); k = 1 + deep * min(1, max(0, (waist - y) / (waist - hem))) ** .8 * (math.cos(n * t) + .25 * math.cos(2 * n * t + 1)); return (a * k * math.sin(t), y, b * k * math.cos(t) + lean * (waist - y))
    return lifted(f)


def bands(s, g, levels, mats, seg, main=None, inside="soot"):
    """The skin of a turned body in stripes: mats[i] between levels[i] and levels[i + 1]; main(column) paints whatever has no colour."""
    k = len(mats); s.grid(lambda u, v: g(math.tau * u, levels[round(v * k)]), seg, k, lambda u, v: mats[int(v * k)] or main(int(u * seg)))
    if inside: s.grid(lambda u, v: g(math.tau * (1 - u), levels[0] + .16 * v, -.004 - .05 * v), seg // 2, 1, inside)


# ------------------------------------------------ carved and painted wood
def head(s, y, rx=.076, ry=.098, rz=.080, brows=.0, lady=False):
    """A face carved from mango wood: large eyes, sharp nose. Gives back the turned body, so that hair and turbans can sit on it."""
    def f(t, q):
        c = max(-1, min(1, (q - y) / ry)); w = math.sqrt(max(0, 1 - c * c)); j = 1 - .13 * max(0, -c) ** 1.5; return (rx * w * j * math.sin(t), q, rz * w * math.cos(t) * (1 - .06 * max(0, -c)))
    g = lifted(f); s.grid(lambda u, v: f(math.tau * u, y - ry * math.cos(math.pi * v)), 24, 14, "doll")
    F = lambda q, o: Vector(g(0, q, o)); b, t = y + .16 * ry, y - .20 * ry                                        # bridge and tip of the nose
    z = .80 if lady else 1; limb(s, bend([(*F(b + .012, -.002), .004 * z), (*F(b - .004, .003), .0062 * z), (*F(t + .010, .010 * z), .0086 * z), (*F(t, .0135 * z), .0105 * z), (*F(t - .008, .006), .0085 * z), (*F(t - .012, -.002), .004 * z)], 2), "doll", 10)
    for k in (-1, 1):
        e, q = k * .42, y + .13 * ry; W, H = .225, .0135 if not lady else .0145
        decal(s, g, e + k * .015, q + .0008, W * 1.20, H * 1.28, "black", .0012, 14, almond); decal(s, g, e, q, W, H, "white", .0024, 14, almond); stud(s, g, e, q + .0005, .0098, "black", .0036, 12); stud(s, g, e + .03, q + .004, .0024, "white", .0046, 6)
        limb(s, bend([(*g(k * (.16 + .13 * i), q + .021 + brows + (.010 * math.sin(i / 4 * 2.6) if not lady else .0045 + .007 * math.sin(i / 4 * 3.0)), .001), (.0016, .0036, .0042, .0034, .0010)[i]) for i in range(5)], 2), "black", 6, up=(0, 1, 0))
        limb(s, [(k * (rx - .004), y + .020, -.006, .006), (k * (rx + .006), y + .014, -.006, .0125), (k * (rx + .006), y - .004, -.004, .011), (k * (rx + .001), y - .020, .000, .006)], "doll", 8)
        torus(s, k * (rx + .008), y - .036, .000, .0125, .0028, "brass", 12, 5); s.lathe(k * (rx + .008), y - .062, 0, [(0, 0), (.0065, .004), (.008, .010), (.004, .016), (0, .018)], 8, "brass")
    decal(s, g, 0, y - .46 * ry, .19, .0062, "gloss-red", .0022, 12, lambda a: (math.cos(a), math.sin(a) * (1 if math.sin(a) < 0 else .55 + .45 * abs(math.cos(a)) ** 2)))
    return g


def hair(s, g, t0, y0, y1, m="ink"):
    """Hair from ear to ear round the back; its edges end under the skin."""
    s.grid(lambda u, v: g(t0 + (math.tau - 2 * t0) * u, y0 + (y1 - y0) * v, (.0070 + .004 * math.cos(9 * u * math.tau)) * min(1, 16 * u, 16 * (1 - u), 5 * v) - .0012), 24, 5, m)


def moustache(s, g, y, m="black", w=1., up=1.):
    for k in (-1, 1): limb(s, bend([(*g(0, y, .009), .0055), (*g(k * .16 * w, y - .003, .010), .0088), (*g(k * .40 * w, y - .001, .009), .0078), (*g(k * .66 * w, y + .012 * up, .009), .0050), (*g(k * .84 * w, y + .030 * up, .011), .0028), (*g(k * .86 * w, y + .043 * up, .013), .0008)], 3), m, 8)


def turban(s, y, z, R, rolls, m, m2="cloth-gold", tilt=9, seed=0):
    """Wound cloth: rolls (how high, how wide, how thick), each a little tilted the other way, with a stripe running round it."""
    for i, (h, r, q) in enumerate(rolls):
        with s.at(0, y + h, z, 0, (tilt if i % 2 else -tilt) * .45 - 4, tilt * (1 if i % 2 else -1)):
            n, seg = 26, 8
            def f(u, v, r=r, q=q, i=i): a = math.tau * v; b = math.tau * u + a * (3 if i % 2 else -3); e = q * (1 + .07 * math.cos(3 * b + 5 * a + i)); p, w = R * r + e * math.cos(b), e * math.sin(b); return (p * math.cos(a), w, p * math.sin(a))
            s.grid(f, seg, n, lambda u, v: m2 if int(u * seg) == 0 else m)


def hand(s, p, d, k, m="doll", side=(1, 0, 0), spread=1.):
    """A wooden hand from the wrist p along d; the thumb on the side k."""
    p, d = Vector(p), Vector(d).normalized(); a = (Vector(side) - d * Vector(side).dot(d)).normalized() * k; n = tuple(d.cross(a))
    limb(s, bend([(*p, .0105), (*(p + d * .016), .0155), (*(p + d * .036), .0165), (*(p + d * .056), .0125), (*(p + d * .066), .004)], 2), m, 8, up=n, flat=.52); limb(s, [(*(p + d * .012 + a * .010), .0065), (*(p + d * .026 + a * .021), .0062), (*(p + d * .040 + a * .024), .0025)], m, 6)


def sleeve(s, P, m, trim="cloth-gold", r=(.034, .031, .025, .021), seg=10):
    """An arm in its sleeve through shoulder, elbow and wrist, with bands of gold above the elbow and at the wrist."""
    a, b, c = (Vector(q) for q in P); Q = bend([(*a, r[0]), (*a.lerp(b, .5), r[1]), (*b, r[2] * 1.06), (*b.lerp(c, .5), r[2]), (*c, r[3])], 2); limb(s, Q, m, seg)
    for (p, q, t), e in (((a, b, .60), r[1] * 1.03), ((b, c, .90), r[3] * 1.06)): d = (q - p).normalized(); o = p.lerp(q, t); limb(s, [(*(o - d * .012), e), (*(o - d * .010), e * 1.13), (*(o + d * .010), e * 1.11), (*(o + d * .012), e * .98)], trim, seg, caps="")


def necklace(s, g, y, w, drop, m="brass", n=13, r=.0042):
    for i in range(n): t = -w + 2 * w * i / (n - 1); p = g(t, y - drop * (1 - (t / w) ** 2), .004); s.lathe(p[0], p[1] - r, p[2], [(0, 0), (r * .9, r * .5), (r * .9, r * 1.5), (0, 2 * r)], 6, m)


# ------------------------------------------------ the three of them
def king(s):
    """Orange skirt with mirrors, blue coat, a tall red turban, whiskers like the horns of a bull."""
    G = pleated([(0, .262, .205), (.10, .232, .185), (.25, .172, .142), (.40, .108, .090), (.485, .072, .060)], 16, .050, .47)
    bands(s, G, [0, .014, .048, .060, .098, .110, .20, .30, .40, .485], ["cloth-red", "cloth-gold", "cloth-red", "gown", "cloth-gold"] + [None] * 4, 64, lambda i: "cloth-gold" if i % 8 == 4 else "cloth-orange")
    for i in range(16): t = math.tau * i / 16; mirror_(s, G, t, .031, .0085, .005); mirror_(s, G, t + math.pi / 16, .079, .0085, .005)
    for i in range(8): t = math.tau * i / 8; flower(s, G, t, .165, .030, "cloth-gold", .005); mirror_(s, G, t, .245, .0125, .005); flower(s, G, t, .318, .020, "cloth-red", .005); mirror_(s, G, t, .378, .0075, .005)
    B = lifted((lambda S: lambda t, y: (lambda q: (q[0] * math.sin(t), y, q[1] * math.cos(t)))(S(y)))(outline([(.465, .078, .066, 0), (.50, .074, .062, 0), (.57, .088, .066, 0), (.63, .100, .064, 0), (.665, .088, .056, 0), (.69, .040, .038, 0)])))
    s.grid(lambda u, v: B(math.tau * u, .465 + .225 * v), 24, 8, "gown"); limb(s, bend([(*B(t, .485 + .004 * math.cos(3 * t), .004), .0125) for t in np.linspace(0, math.tau, 17)], 1), "cloth-red", 8, up=(0, 1, 0), caps=""); [limb(s, bend([(*B(t, .485 + e, .012), .0036) for t in np.linspace(0, math.tau, 17)], 1), "cloth-gold", 6, up=(0, 1, 0), caps="") for e in (-.011, .011)]
    c = B(0, .485, .016)
    with s.at(*c): disc(s, 0, 0, 0, [(.021, 0), (.020, .006), (.014, .008), (.012, .006), (0, .010)], "brass", 16); disc(s, 0, 0, .006, [(.0095, 0), (.007, .005), (0, .007)], "gloss-red", 10)
    for k in (-1, 1): limb(s, bend([(*B(k * (.02 + .62 * ((y - .50) / .18) ** .8), y, .002), .0062) for y in (.503, .54, .58, .62, .655, .680)], 2), "cloth-gold", 6)
    [mirror_(s, B, k * (.42 + .1 * i), .53 + .045 * i, .0065, .003) for k in (-1, 1) for i in range(3)]; [stud(s, B, 0, y, .0055, "brass", .004, 8) for y in (.515, .540, .565)]
    s.lathe(0, .672, 0, [(.040, 0), (.030, .012), (.028, .045)], 14, "doll"); s.lathe(0, .678, 0, [(.0440, 0), (.0465, .004), (.0455, .013), (.0400, .016), (.0290, .013)], 18, "cloth-gold"); necklace(s, B, .668, .95, .050, r=.0050); necklace(s, B, .672, .80, .018, "gloss-red", 9, .0040)
    y = .795; g = head(s, y); moustache(s, g, y - .034); decal(s, g, 0, y + .050, .045, .012, "gloss-red", .002, 8)
    hair(s, g, 1.45, y - .085, y + .065)
    for k in (-1, 1): limb(s, bend([(*g(k * 1.36, y + .045, .004), .008), (*g(k * 1.34, y + .008, .008), .0085), (*g(k * 1.42, y - .030, .009), .0080), (*g(k * 1.30, y - .062, .012), .0062), (*g(k * 1.46, y - .078, .014), .0020)], 3), "ink", 7)
    turban(s, y + .055, -.004, .068, [(0, 1.04, .0235), (.030, 1.02, .0245), (.060, .86, .0235), (.088, .62, .0215)], "cloth-red"); s.lathe(0, y + .125, -.004, blown([(.050, 0), (.050, .022), (.030, .046), (.017, .058), (.020, .072), (.012, .088), (0, .094)], 2), 14, "cloth-red")
    with s.at(0, y + .092, .095, 0, -10): disc(s, 0, 0, 0, [(.024, -.004), (.024, .004), (.018, .008), (.016, .006), (0, .009)], "brass", 16); disc(s, 0, 0, .006, [(.0115, 0), (.009, .006), (0, .008)], "gloss-green", 12); limb(s, bend([(0, .020, .002, .007), (0, .046, .004, .0098), (.002, .070, .002, .0062), (.010, .088, -.004, .0012)], 3), "brass", 8, flat=.45); [s.lathe(k * .013, -.040 - abs(k) * -.004, .004, [(0, 0), (.0052, .005), (.0040, .012), (0, .016)], 7, "white") for k in (-1, 0, 1)]
    out = []
    for k in (-1, 1): W = Vector((k * .214, .372, .036)); sleeve(s, [(k * .083, .652, 0), (k * .150, .512, -.004), W], "gown"); d = Vector((k * .30, -.92, .26)); hand(s, W, d, -k); out.append(tuple(W + Vector((0, 0, .012))))
    return [(0, y + .218, -.004), *out]


def queen(s):
    """Red skirt full of mirrors, pink blouse, a green veil with a gold edge."""
    G = pleated([(0, .345, .255), (.09, .325, .242), (.22, .262, .200), (.36, .178, .142), (.47, .106, .088), (.545, .068, .058)], 20, .042, .53)
    bands(s, G, [0, .012, .030, .040, .088, .098, .115, .20, .30, .40, .49, .545], ["cloth-gold", "cloth-green", "cloth-gold", "cloth-green", "cloth-gold", "cloth-pink"] + [None] * 5, 80, lambda i: "cloth-gold" if i % 8 == 4 else "cloth-red")
    for i in range(20): t = math.tau * i / 20; mirror_(s, G, t, .064, .0100, .005)
    for i in range(10):
        t = math.tau * i / 10; mirror_(s, G, t, .160, .0140, .005); flower(s, G, t, .222, .021, "cloth-gold", .005); mirror_(s, G, t, .285, .0105, .005); flower(s, G, t, .338, .015, "cloth-gold", .005); mirror_(s, G, t, .390, .0070, .005)
        for k in (-1, 1): stud(s, G, t + k * .105, .19, .0062, "cloth-gold", .005, 6)
    B = lifted((lambda S: lambda t, y: (lambda q: (q[0] * math.sin(t), y, q[1] * math.cos(t) + .016 * math.exp(-((y - .625) / .030) ** 2) * max(0, math.cos(t)) ** 2))(S(y)))(outline([(.530, .070, .060, 0), (.565, .066, .057, 0), (.62, .080, .064, 0), (.67, .086, .058, 0), (.700, .076, .050, 0), (.722, .036, .034, 0)])))
    s.grid(lambda u, v: B(math.tau * u, .530 + .192 * v), 24, 8, lambda u, v: "doll" if .125 < v < .25 else "cloth-pink"); limb(s, bend([(*B(t, .540, .004), .0110) for t in np.linspace(0, math.tau, 17)], 1), "cloth-green", 8, up=(0, 1, 0), caps=""); [limb(s, bend([(*B(t, y, .003), .0036) for t in np.linspace(0, math.tau, 17)], 1), "cloth-gold", 6, up=(0, 1, 0), caps="") for y in (.530, .552, .580)]
    [flower(s, B, k * .55, .630, .013, "cloth-gold", .003) for k in (-1, 1)]
    for k in (-1, 1): limb(s, bend([(*B(k * (.02 + .60 * ((y - .625) / .085) ** .9), y, .002), .0050) for y in (.627, .65, .675, .700, .712)], 2), "cloth-gold", 6)
    s.lathe(0, .705, 0, [(.036, 0), (.026, .012), (.025, .045)], 14, "doll"); s.lathe(0, .712, 0, [(.0400, 0), (.0420, .004), (.0410, .010), (.0365, .013), (.0260, .010)], 18, "cloth-gold"); necklace(s, B, .704, 1.0, .062, r=.0044); necklace(s, B, .706, .85, .032, "gloss-green", 9, .0040); necklace(s, B, .708, .75, .010, "brass", 9, .0036)
    y = .818; g = head(s, y, .066, .087, .070, .002, True); decal(s, g, 0, y + .042, .060, .0045, "gloss-red", .002, 10); stud(s, g, 0, y + .042, .0016, "brass", .0035, 6); torus(s, .0135, y - .021, .0815, .0062, .0011, "brass", 12, 5)
    s.grid(lambda u, v: (lambda t: (lambda q: g(t, q, .0055 if v > .01 else -.002))((y + .030 + .055 * math.cos(t) ** 2 if math.cos(t) > 0 else y + .030 - .10 * math.cos(t) ** 2) * (1 - v) + (y + .0865) * v))(math.tau * u), 28, 5, "ink")
    limb(s, [(*g(0, y + .078, .008), .003), (*g(0, y + .064, .010), .0042), (*g(0, y + .054, .010), .0060), (*g(0, y + .047, .009), .0030)], "brass", 8)
    # the veil: over the hair, open in front, falling behind the arms
    V = Cut([(.255, .300, .150, -.045), (.40, .262, .150, -.045), (.56, .190, .132, -.036), (.70, .124, .108, -.022), (.80, .094, .100, -.010), (.88, .080, .092, -.004), (.925, .054, .064, -.004), (.945, .022, .028, -.004), (.950, .002, .003, -.004)], .050, .80, .25, (9, 14), 2)
    def edge(q): return 0. if q > .905 else .98 * math.sqrt((.905 - q) / .085) if q > .82 else .98 + .62 * ((.82 - q) / .565) ** .8
    Y = [.255, .275, .33, .40, .47, .54, .61, .68, .74, .79, .83, .86, .882, .897, .912, .930, .943, .950]; n = len(Y) - 1
    f = lambda u, v, o=0.: (lambda q: V(edge(q) + (math.tau - 2 * edge(q)) * u, q, o))(Y[round(v * n)]); s.grid(f, 40, n, lambda u, v: "cloth-gold" if (min(u, 1 - u) < 1.2 / 40 and v < 13.9 / n) or v < 1 / n else "cloth-green"); s.grid(lambda u, v: f(1 - u, v, -.0055), 40, n, "cloth-green"); [s.grid(lambda u, v, e=e: f(e, v, -.0055 * (u if e else 1 - u)), 1, n, "cloth-gold") for e in (0, 1)]; s.grid(lambda u, v: f(u, 0, -.0055 * (1 - v)), 40, 1, "cloth-gold")
    W = lifted(lambda t, q: V(t, q)); [stud(s, W, math.pi + (i - 4) * .36, q, .0085, "cloth-gold", .004, 6) for j, q in enumerate((.36, .50, .64)) for i in range(9)]
    out = []
    for k in (-1, 1):
        w = Vector((k * .178, .428, .066)); a, b = Vector((k * .074, .688, 0)), Vector((k * .134, .560, .004)); limb(s, bend([(*a, .029), (*a.lerp(b, .5), .027), (*a.lerp(b, .8), .024)], 2), "cloth-pink", 10); limb(s, bend([(*a.lerp(b, .7), .0195), (*b, .0175), (*b.lerp(w, .5), .0155), (*w, .0110)], 2), "doll", 9)
        d = (b - a).normalized(); o = a.lerp(b, .80); limb(s, [(*(o - d * .010), .0245), (*(o - d * .008), .0272), (*(o + d * .006), .0268), (*(o + d * .008), .022)], "cloth-gold", 10, caps="")
        d = (w - b).normalized(); [limb(s, [(*(w - d * (.012 + .0085 * i)), .0125 + .0006 * i), (*(w - d * (.0095 + .0085 * i)), .0152 + .0006 * i), (*(w - d * (.0065 + .0085 * i)), .0152 + .0006 * i), (*(w - d * (.0040 + .0085 * i)), .0125 + .0006 * i)], ("brass", "gloss-red", "brass", "gloss-green", "brass")[i], 10, caps="") for i in range(5)]
        hand(s, w, (k * .34, -.86, .38), -k); out.append(tuple(w + Vector((0, 0, .012))))
    return [(0, .950, -.004), *out]


def drummer(s):
    """Blue coat, white dhoti, curled shoes, and a dholak on a strap."""
    C = pleated([(.155, .182, .138), (.26, .152, .118), (.38, .106, .086), (.465, .080, .068)], 9, .030, .45, .155)
    bands(s, C, [.155, .172, .186, .26, .33, .40, .47], ["cloth-gold", "cloth-red"] + [None] * 4, 36, lambda i: "cloth-gold" if i in (0, 35) else "gown"); [flower(s, C, math.tau * (i + .5) / 9, y, r, "cloth-gold", .004) for i in range(9) for y, r in ((.222, .017), (.300, .013))]
    B = lifted((lambda S: lambda t, y: (lambda q: (q[0] * math.sin(t), y, q[1] * math.cos(t)))(S(y)))(outline([(.455, .083, .071, 0), (.50, .082, .070, 0), (.57, .092, .072, 0), (.63, .102, .068, 0), (.668, .088, .058, 0), (.695, .040, .038, 0)])))
    s.grid(lambda u, v: B(math.tau * u, .455 + .24 * v), 24, 8, "gown"); [limb(s, bend([(*B(k * .30, y, .001), .0060) for y in np.linspace(.46, .685, 6)], 1), "cloth-gold", 6) for k in (-1, 1)]; [stud(s, B, 0, y, .0058, "brass", .004, 8) for y in (.56, .59, .62, .65)]; [flower(s, B, k * .75, y, .012, "cloth-gold", .003) for k in (-1, 1) for y in (.56, .625)]
    s.lathe(0, .672, 0, [(.043, 0), (.044, .016), (.030, .018), (.028, .050)], 14, "cloth-gold")
    for k in (-1, 1):
        limb(s, bend([(k * .062, .205, 0, .066), (k * .070, .150, .002, .068), (k * .070, .100, .004, .058), (k * .066, .060, .004, .034), (k * .066, .040, .004, .025)], 3), "linen", 14); limb(s, bend([(k * .066, .040, .000, .0185), (k * .068, .020, .010, .0215), (k * .070, .013, .045, .0195), (k * .072, .014, .075, .0130), (k * .072, .030, .096, .0060), (k * .072, .044, .092, .0015)], 3), "cloth-red", 10, up=(0, 1, 0)); torus(s, k * .066, .041, .001, .022, .0036, "cloth-gold", 12, 5, True)
    y = .800; g = head(s, y, .078, .098, .080, .003); moustache(s, g, y - .036, w=.92, up=.6); decal(s, g, 0, y + .046, .055, .005, "gloss-red", .002, 10)
    hair(s, g, 1.50, y - .072, y + .063)
    turban(s, y + .056, -.004, .070, [(0, 1.06, .0245), (.031, 1.05, .0255), (.061, .80, .0250), (.086, .42, .0230)], "cloth-red", "cloth-gold", 13); s.lathe(0, y + .128, -.004, blown([(.036, 0), (.030, .018), (.018, .028), (.016, .036), (0, .043)], 2), 12, "cloth-gold")
    limb(s, bend([(-.070, y + .066, -.050, .014), (-.088, y + .010, -.066, .017), (-.098, y - .060, -.070, .019), (-.110, y - .120, -.066, .016)], 3), "cloth-red", 8, up=(1, 0, 0), flat=.45)
    # the drum hangs from its strap and leans a little
    X, R = .132, .080; D = lambda q: R * (1 - .16 * (q / X) ** 2 * 1.4)
    with s.at(.014, .432, .150, 0, 0, -7):
        roll(s, 0, 0, 0, [(D(q), q) for q in np.linspace(-X, X, 9)], "oak", 24)
        for k in (-1, 1):
            e = D(X); roll(s, 0, 0, 0, [(e * 1.02, k * (X - .010)), (e * 1.09, k * (X - .006)), (e * 1.09, k * (X + .002)), (e * 1.00, k * (X + .005))][::k], "cloth-gold", 24); roll(s, 0, 0, 0, [(e, k * (X + .004)), (e * .97, k * (X + .0065)), (0, k * (X + .0070))][::k], "cream", 24); roll(s, 0, 0, 0, [(e * .46, k * (X + .0071)), (e * .44, k * (X + .0085)), (0, k * (X + .0090))][::k], "black", 16)
        n = 12; P = lambda i, q: (q, D(q) * 1.022 * math.cos(math.tau * i / n), D(q) * 1.022 * math.sin(math.tau * i / n))
        for i in range(n):
            for a, b in ((i, i + .5), (i + 1, i + .5)): limb(s, [(*P(a + (b - a) * t, -(X - .012) + 2 * (X - .012) * t), .0024) for t in (0, .5, 1)], "linen", 4, up=(0, 0, 1), caps="")
            torus_at = P(i + .5, X * .52); s.lathe(torus_at[0], torus_at[1] - .004, torus_at[2], [(0, 0), (.0050, .002), (.0050, .006), (0, .008)], 6, "brass")
    for k in (-1, 1): limb(s, bend([(k * .118, .500, .152, .009), (k * .108, .560, .118, .010), (k * .076, .640, .076, .010), (k * .052, .684, .030, .010), (k * .040, .690, -.030, .010), (0, .678, -.062, .010)], 3), "cloth-red", 8, up=(0, 0, 1), flat=.4)
    a = Vector((-.172, .425, .150)); sleeve(s, [(-.085, .652, 0), (-.176, .530, -.010), a], "gown"); hand(s, a, (.40, -.10, .22), 1, side=(0, 1, 0)); b = Vector((.194, .400, .140)); sleeve(s, [(.085, .652, 0), (.182, .522, -.010), b], "gown"); hand(s, b, (-.42, .06, .20), -1, side=(0, 1, 0))
    limb(s, [(-.185, .470, .205, .0035), (-.150, .425, .180, .0042), (-.112, .385, .160, .0036)], "oak", 6)
    return [(0, y + .170, -.004), tuple(a), tuple(b)]


PUPPETS = {"king": king, "queen": queen, "drummer": drummer}


def on_strings(s, name, top=1.52):
    """A puppet with its strings and the bar that somebody up there holds."""
    with s.props(): P = PUPPETS[name](s)
    for (x, y, z), k in zip(P, (0, -1, 1)): s.beam((x, y, z), (k * .115, top, 0), .0045, .0045, "linen", ends=False)
    s.tube((-.135, top + .012, 0), (.135, top + .012, 0), .0125, seg=8, mat="oak")


# ------------------------------------------------ in the shop of the costumier
def eyehole(k, s, F, out, eye, m, trim, rows=4, n=26, back="linen", paint=None):
    """Half of a mask, k = -1 for the viewer's left: from the edge of the eye to the outline. F(x, y) -> z is the shape of the face under it."""
    P = [Vector((x, y, 0)) for x, y in out]; L = [0.]
    for a, b in zip(P, P[1:] + P[:1]): L.append(L[-1] + (b - a).length)
    X, Y = [q.x for q in P] + [P[0].x], [q.y for q in P] + [P[0].y]; ex, ey, w, h, tilt = eye
    def f(u, v, o=0.):
        d = (u % 1) * L[-1]; x, y = float(np.interp(d, L, X)), float(np.interp(d, L, Y)); a = math.atan2(y - ey, x - ex) - tilt; c, q = math.cos(a), math.sin(a); r = 1 / math.sqrt((c / w) ** 2 + (q / h) ** 2) * (1 - .12 * abs(c) ** 6); a += tilt; p, e = ex + r * math.cos(a), ey + r * math.sin(a); x, y = p + (x - p) * v, e + (y - e) * v; return (k * x, y, F(x, y) + o)
    lift = lambda v: .0022 if v < .12 or v > .90 else 0
    paint_ = lambda u, v: trim if v < .16 or v > .86 else (paint(u, v) if paint else m)
    s.grid(lambda u, v: f(u if k > 0 else 1 - u, v, lift(v)), n, 7, paint_); s.grid(lambda u, v: f(1 - u if k > 0 else u, v, -.0035), n, 3, back)
    for v, o in ((1, 1), (0, -1)): s.grid(lambda u, q: f(u if (k > 0) == (o > 0) else 1 - u, v, -.0035 + (.0035 + lift(v)) * (1 - q)), n, 1, trim)


FACE = lambda x, y: .030 - 3.6 * x * x - 1.2 * y * y + .024 * math.exp(-(x / .011) ** 2 - ((y + .022) / .024) ** 2)
HALF = [(0, .030), (.018, .040), (.045, .050), (.075, .056), (.104, .066), (.103, .040), (.098, .012), (.086, -.012), (.066, -.030), (.044, -.038), (.026, -.040), (.012, -.030), (0, -.020)]
EYE = (.036, .002, .0225, .0125, .22)


def domino(s, m="white", trim="brass"):
    """A half mask for a ball, with a gold edge."""
    for k in (-1, 1): eyehole(k, s, FACE, HALF, EYE, m, trim); limb(s, bend([(k * .006, .027, FACE(.006, .027) + .001, .0010), (k * .030, .034, FACE(.03, .034) + .001, .0022), (k * .062, .034, FACE(.062, .034) + .001, .0024), (k * .088, .046, FACE(.088, .046) + .001, .0008)], 3), trim, 6)


def fool(s):
    """A jester's mask: red and gold, three horns with bells."""
    F = lambda x, y: .036 - 3.4 * x * x - .9 * y * y + .034 * math.exp(-(x / .012) ** 2 - ((y + .030) / .024) ** 2)
    out = [(0, .070), (.030, .072), (.060, .062), (.082, .040), (.090, .010), (.084, -.024), (.070, -.052), (.048, -.072), (.026, -.066), (.016, -.050), (0, -.046)]
    for k in (-1, 1):
        eyehole(k, s, F, out, (.037, .004, .0215, .0120, .16), "cloth-red", "brass", paint=lambda u, v, k=k: "gloss-red" if (int(u * 13) + int(v * 3.5)) % 2 else "gloss-yellow"); Q = bend([(k * .044, .060, .018, .030), (k * .070, .098, .010, .0290), (k * .108, .112, .006, .0215), (k * .134, .088, .008, .0130), (k * .140, .058, .012, .0050)], 4); limb(s, Q, "gloss-red" if k < 0 else "gloss-yellow", 12); torus(s, k * .1405, .050, .012, .0050, .0014, "brass", 10, 5); s.lathe(k * .1405, .026, .012, blown([(0, 0), (.0085, .003), (.0115, .010), (.0085, .017), (0, .020)], 2), 12, "brass")
    Q = bend([(0, .064, .020, .030), (.004, .105, .012, .0260), (.010, .142, .010, .0160), (.022, .164, .014, .0050)], 4); limb(s, Q, "gloss-purple", 12); s.lathe(.026, .158, .016, blown([(0, 0), (.0085, .003), (.0115, .010), (.0085, .017), (0, .020)], 2), 12, "brass")
    limb(s, [(.084 * math.cos(a), .042 + .030 * math.sin(a), F(.084 * math.cos(a), .042 + .030 * math.sin(a)) + .002, .0060) for a in (math.pi * i / 16 for i in range(17))], "brass", 7, up=(0, 0, 1))


def goggles(s, z=.046, y=0.):
    """Round dark spectacles, seen from the front, with their side pieces."""
    for k in (-1, 1): torus(s, k * .036, y, z, .0245, .0022, "steel", 26, 6); disc(s, k * .036, y, z - .001, [(.0240, 0), (.016, .0022), (0, .003)], "lacquer", 24); disc_back(s, k * .036, y, z - .0012, .0240, "lacquer"); limb(s, [(k * .0605, y + .004, z, .0018), (k * .072, y + .005, z - .008, .0017), (k * .076, y + .004, z - .060, .0016), (k * .077, y - .014, z - .088, .0014)], "steel", 6)
    limb(s, bend([(-.012, y + .002, z, .0018), (0, y + .009, z + .003, .0019), (.012, y + .002, z, .0018)], 3), "steel", 6)


def disc_back(s, x, y, z, r, m, n=24): s.face([(x + r * math.cos(-math.tau * i / n), y + r * math.sin(-math.tau * i / n), z) for i in range(n)], m)


def false_nose(s):
    """A long false nose of wax under dark glasses, with whiskers on both cheeks: how to stop being yourself."""
    goggles(s); limb(s, bend([(0, .006, .030, .0085), (0, -.010, .050, .0115), (0, -.026, .072, .0150), (0, -.040, .086, .0165), (0, -.050, .080, .0120), (0, -.052, .066, .0030)], 3), "flesh", 14); [limb(s, bend([(k * .010, -.036, .060, .0060), (k * .0165, -.040, .062, .0082), (k * .012, -.047, .060, .0040)], 2), "flesh", 8) for k in (-1, 1)]
    whiskers(s, "brown", 1.0, (0, -.066, .050))


def whiskers(s, m, w=1., at=(0, 0, 0), curl=1., seed=3):
    """A moustache: two bundles of hair combed outwards."""
    r = random.Random(seed); x, y, z = at
    for k in (-1, 1):
        for i in range(9):
            t = i / 8; a, b = .010 * (t - .5), .006 * math.sin(math.pi * t); e = r.uniform(.9, 1.1) * w
            limb(s, bend([(x - k * .003, y + a * .8, z + b, .0026), (x + k * .024 * e, y + a * 1.5 - .003, z + b * 1.5 + .003, .0044), (x + k * .048 * e, y + a * 1.7 - .007 + .004 * curl, z + b + .000, .0036), (x + k * .066 * e, y + a * .9 + .004 * curl, z - .006, .0018), (x + k * .074 * e, y + a * .4 + .013 * curl, z - .010, .0005)], 2), m, 5)


def card(s, m, kind="cloth-red", w=1., curl=1., seed=3):
    """Whiskers sewn to a card that leans on its foot, the way a shop keeps them."""
    with s.at(0, .002, 0, 0, -14): s.box(0, 0, -.004, .19, .115, .004, "cream"); rim_ = .004; [s.box(0, q, -.0012, .19, .004, .002, kind) for q in (.004, .107)]; [s.box(k * .091, .004, -.0012, .004, .107, .002, kind) for k in (-1, 1)]; whiskers(s, m, w, (0, .060, .004), curl, seed)
    s.beam((0, .085, -.026), (0, .001, -.066), .02, .003, "tan")


def on_stand(s, make, h=.20):
    """Something for the face on a small brass stand, h from the board to the middle of the face."""
    s.lathe(0, 0, 0, [(.052, 0), (.054, .004), (.046, .010), (.014, .016), (.007, .026), (.0055, .060)], 18, "brass"); s.tube((0, .055, 0), (0, h + .02, 0), .0048, seg=8, mat="brass"); limb(s, bend([(-.036, h + .012, .018, .0032), (-.018, h + .004, .002, .0032), (0, h, 0, .0036), (.018, h + .004, .002, .0032), (.036, h + .012, .018, .0032)], 2), "brass", 6)
    with s.at(0, h, 0): make(s)


# ------------------------------------------------ wigs
SEEN = 2.65                                                             # wigs stand before a wall: hair further round than this (0 = the face) is left out
round_ = lambda t: abs((t + math.pi) % math.tau - math.pi)


def curls(s, at, r, m, rows, seed=1):
    """Rolls of hair laid round a head like bricks. at: middle of the head; r: its three radii; rows: (height as an angle, how many, roll radius, how far round)."""
    q = random.Random(seed); c = Vector(at); R = Vector(r)
    for j, (e, n, k, far) in enumerate(rows):
        for i in range(n):
            t = -far + 2 * far * (i + (.5 if j % 2 else 0)) / (n - (0 if j % 2 else 1) or 1) + math.pi; t += q.uniform(-.05, .05); a = e + q.uniform(-.04, .04)
            if round_(t) > SEEN and e < 1.2: continue
            d = Vector((math.cos(a) * math.sin(t), math.sin(a), math.cos(a) * math.cos(t))); p = c + Vector((d.x * R.x, d.y * R.y, d.z * R.z)); u = Vector((math.cos(t), 0, -math.sin(t))); w = k * .82 * R.x * math.cos(a) * far / max(1, n) * 2.0; w = max(.012, min(.034, w)); up = Vector((0, 1, 0)); g = k * q.uniform(.9, 1.12)
            limb(s, [(*(p - u * w), g * .55), (*(p - u * w * .8), g * .95), (*p, g), (*(p + u * w * .8), g * .95), (*(p + u * w), g * .55)], m, 7, up=tuple(up))


def ringlet(s, p, L, r, m, turns=3, seed=0, out=(0, 0, 1)):
    """One long curl hanging down: a cord wound like a spring."""
    o = Vector(out); a = Vector((0, 1, 0)).cross(o).normalized(); n = round(turns * 4.6); Q = []
    for i in range(n + 1): t = i / n; w = seed + turns * math.tau * t; e = r * .62 * (1 - .35 * t); Q.append((*(Vector(p) + Vector((0, -L * t, 0)) + o * (math.cos(w) * e) + a * (math.sin(w) * e)), r * .62 * (1 - .5 * t) * min(1, .5 + 5 * t)))
    limb(s, Q, m, 4)


def wig(s, kind="judge"):
    """A wig on its wooden head, about .44 m high, facing +z: judge (grey rolls), black and red (short curls), brown (long)."""
    s.lathe(0, 0, 0, [(0, 0), (.085, 0), (.088, .006), (.080, .016), (.050, .027), (.026, .036), (.021, .058), (.029, .070), (.030, .078), (.021, .094), (.024, .125), (.036, .140), (.036, .165), (0, .165)], 14, "oak"); y = .250; E = lambda k: (lambda t, v: (k[0] * math.sin(math.pi * v) * math.sin(t) * (1 - .16 * max(0, math.cos(math.pi * v)) ** 1.5), y - k[1] * math.cos(math.pi * v), k[2] * math.sin(math.pi * v) * math.cos(t) + k[3]))
    f = E((.073, .112, .088, 0)); s.grid(lambda u, v: f(math.tau * u, v), 18, 11, "linen"); limb(s, bend([(0, y + .012, .084, .004), (0, y - .012, .094, .0075), (0, y - .026, .098, .0100), (0, y - .034, .088, .004)], 2), "linen", 8)
    m = {"judge": "ash-hair", "black": "charcoal", "red": "ginger", "brown": "brown"}[kind]; h = (.083, .121, .099, -.007); H = E(h); top = 1.0 if kind != "brown" else 1.04
    low = lambda t: .33 + .36 * (1 - max(0, math.cos(t) + .15) ** .8 / 1.12); s.grid(lambda u, v: (lambda t: H(t, 1 - (1 - v) * low(t)))(math.tau * u), 24, 7, m)
    limb(s, [(*H(t, 1 - low(t)), .0085) for t in np.linspace(math.pi, 3 * math.pi, 25)], m, 6, up=(0, 1, 0), caps="")          # its ends meet at the back
    c = (0, y, h[3]); r = (h[0], h[1], h[2])
    if kind == "judge":
        curls(s, c, r, m, [(1.30, 5, .0155, 2.9), (1.02, 9, .0160, 3.05), (.74, 11, .0160, 2.75), (.46, 11, .0160, 2.42), (.18, 11, .0155, 2.2), (-.10, 11, .0150, 2.05), (-.38, 10, .0145, 1.95)], 2)
        for k in (-1, 1): [roll(s, k * .074, y - .075 - i * .030, .022 - i * .004, [(0, -.020), (.0125, -.019), (.0145, -.012), (.0145, .012), (.0125, .019), (0, .020)], m, 12) for i in range(3)]
        limb(s, bend([(0, y - .070, -.100, .012), (0, y - .115, -.108, .016), (0, y - .160, -.104, .010)], 3), m, 9); torus(s, 0, y - .108, -.107, .017, .004, "black", 12, 5, True)
    elif kind in ("black", "red"):
        q = random.Random(5 if kind == "red" else 8)
        for j, (e, n, far) in enumerate(((1.34, 4, 3.14), (1.05, 8, 3.14), (.74, 11, 2.85), (.42, 12, 2.45), (.10, 11, 2.22), (-.22, 10, 2.08), (-.52, 8, 1.95))):
            for i in range(n):
                t = math.pi - far + 2 * far * (i + .5 * (j % 2)) / n + q.uniform(-.07, .07); a = e + q.uniform(-.07, .07)
                if round_(t) > SEEN and e < 1.2: continue
                d = Vector((math.cos(a) * math.sin(t), math.sin(a), math.cos(a) * math.cos(t))); p = Vector(c) + Vector((d.x * r[0], d.y * r[1], d.z * r[2])) * 1.02; ringlet(s, tuple(p + Vector((0, .012, 0))), q.uniform(.052, .068), .0165, m, 1.5, q.uniform(0, 6), tuple(Vector((d.x, 0, d.z)).normalized()))
    else:
        q = random.Random(4)
        for i in range(17): t = math.pi - 2.25 + 4.5 * i / 16; d = Vector((math.sin(t), 0, math.cos(t))); p = Vector((d.x * r[0] * .98, y + .030, d.z * r[2] * .98 + h[3])); ringlet(s, tuple(p), .235 + q.uniform(-.02, .03), .0175, m, 3.0, q.uniform(0, 6), tuple(d))
        for i in range(13):
            t = math.pi - 2.1 + 4.2 * i / 12
            if round_(t) > SEEN: continue
            d = Vector((math.sin(t), 0, math.cos(t))); p = Vector((d.x * r[0] * 1.10, y - .004, d.z * r[2] * 1.10 + h[3])); ringlet(s, tuple(p), .180 + q.uniform(-.02, .03), .0160, m, 2.4, q.uniform(0, 6), tuple(d))
        for k in (-1, 1): [limb(s, bend([(k * .003, y + .121 - .0016 * (i + .5) ** 2, -.010 + .020 * i, .011), (k * .040, y + .108 - .0018 * (i + .5) ** 2, -.004 + .020 * i, .0135), (k * .074, y + .066 - .001 * i * i, -.002 + .017 * i, .0135), (k * .089, y + .012, -.004 + .012 * i, .0120), (k * .091, y - .040, -.006 + .010 * i, .0060)], 3), m, 8) for i in range(-3, 4)]
