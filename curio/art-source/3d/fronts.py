"""Windows, doors, house fronts and bank steel as real things.

The first worlds used painted cut-outs for these. Now, where a place asks for a picture that has a model here, the model
stands in its spot instead (Set.picture in kit.py looks it up). Every model fills the same rectangle as its picture: middle of
the foot at the origin, facing +z, w wide and h high, so no place had to be rearranged.

Panes are "room:<kind>|<across>x<up>": the game works out a furnished room behind the glass (ROOM in src/world/paint.ts)."""
from kit import *

WINTER = {"village", "inn-bar", "inn-room", "study", "jaffers"}                     # frost on the glass
BOMBAY = {"gate", "getaway", "rooftop", "hall", "den", "vault", "fuses", "mela"}
MODELS = {}


def model(*names):
    def put(f):
        for n in names: MODELS[n] = f
        return f
    return put


# ------------------------------------------------ small tools
def V(s, x, y0, y1, w, d, z, m, ends=False): s.beam((x, y0, z), (x, y1, z), w, d, m, ends=ends)
def H(s, x0, x1, y, h, d, z, m, ends=False): s.beam((x0, y, z), (x1, y, z), d, h, m, ends=ends)


def ring(s, x0, y0, x1, y1, w, d, z, m):
    """Four rails just inside a rectangle."""
    H(s, x0, x1, y0 + w / 2, w, d, z, m); H(s, x0, x1, y1 - w / 2, w, d, z, m); V(s, x0 + w / 2, y0 + w, y1 - w, w, d, z, m); V(s, x1 - w / 2, y0 + w, y1 - w, w, d, z, m)


def bars(s, x0, y0, x1, y1, nx, ny, w, d, z, m):
    for i in range(1, nx): V(s, x0 + (x1 - x0) * i / nx, y0, y1, w, d, z, m)
    for j in range(1, ny): H(s, x0, x1, y0 + (y1 - y0) * j / ny, w, d * .8, z, m)


def hoop(s, x, y, z, R, r, m, n=12, a0=0., a1=360., seg=5):
    """A ring of round bar standing upright, or a piece of one."""
    P = [(x + R * math.cos(t), y + R * math.sin(t), z) for t in (math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1))]
    for a, b in zip(P, P[1:]): s.tube(a, b, r, seg=seg, mat=m, caps="")


def disc(s, x, y, z, profile, m, seg=16, uvk=None):
    """Something turned on a lathe, facing the viewer. profile: (radius, how far it stands out)."""
    with s.at(x, y, z, 0, 90): s.lathe(0, 0, 0, profile, seg, m, uvk=uvk)


def slab(s, x0, y0, x1, y1, z, m, turn=False): s.quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), m, turn=turn)


def sort(s, lit):
    if s.data.get("indoor") and not lit: return "out-frost" if s.name in WINTER else "out"
    return ("bombay" if lit else "bombay-dim") if s.name in BOMBAY else ("warm" if lit else "dim") + ("-frost" if s.name in WINTER else "")


def pane(s, x0, y0, x1, y1, z, kind, grid=(1, 1), whole=None, shape=None, same=False):
    """Glass with a room behind it. whole: the rectangle of the entire window when this is one part of it; same: part of the last window."""
    if not same: s.rooms = getattr(s, "rooms", 0) + 1
    k = (s.rooms * 7) % 61; X0, Y0, X1, Y1 = whole or (x0, y0, x1, y1); e = .003; pts = shape or [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    s.face([(x, y, z) for x, y in pts], f"room:{kind}|{grid[0]}x{grid[1]}", uvs=[(k + e + (1 - 2 * e) * (x - X0) / (X1 - X0), e + (1 - 2 * e) * (y - Y0) / (Y1 - Y0)) for x, y in pts])


# ------------------------------------------------ windows
@model("win-tall-lit", "win-tall-dark")
def win_tall(s, w, h, name):
    """An oak casement, three panes by four."""
    t = w * .10; k = sort(s, name.endswith("lit")); x, y0, y1 = w / 2 - t, h * .05, h - h * .055
    pane(s, -x, y0, x, y1, -.018, k, (3, 4))
    with s.props():
        for sg in (-1, 1): V(s, sg * (w / 2 - t / 2), 0, h, t, .10, .02, "timber")
        H(s, -w / 2 - .02, w / 2 + .02, h - h * .0275, h * .055, .13, .03, "timber", True); H(s, -w / 2 - .02, w / 2 + .02, h * .025, h * .05, .16, .04, "timber", True)
        ring(s, -x, y0, x, y1, .038, .045, .006, "oak"); bars(s, -x, y0, x, y1, 3, 4, .018, .03, .0, "oak")


@model("win-wide-lit", "win-wide-dark")
def win_wide(s, w, h, name):
    """Three oak lights side by side, over a stone sill."""
    t = w * .055; k = sort(s, name.endswith("lit")); y0, y1 = h * .13, h * .925; x = w / 2 - t; n = 3 if w / h > 1.05 else 2; L = (2 * x - (n - 1) * t) / n
    for i in range(n): a = -x + i * (L + t); pane(s, a, y0, a + L, y1, -.018, k, (2 * n, 3), (-x, y0, x, y1), same=i > 0)
    with s.props():
        for i in range(n + 1): V(s, -x - t / 2 + i * (L + t), y0, y1, t, .10, .02, "timber")
        H(s, -w / 2 - .02, w / 2 + .02, (h + y1) / 2, h - y1, .13, .03, "timber", True); s.box(0, 0, .05, w + .06, y0, .2, "timber" if s.data.get("indoor") else "ashlar", skip="b")
        for i in range(n): a = -x + i * (L + t); ring(s, a, y0, a + L, y1, .034, .045, .006, "oak"); bars(s, a, y0, a + L, y1, 2, 3, .017, .03, .0, "oak")


@model("sash-lit", "sash-dark")
def sash_(s, w, h, name):
    """A London sash window: two painted frames that slide past each other, the upper one in front."""
    t = w * .085; k = sort(s, name.endswith("lit")); x, y0, y1 = w / 2 - t, h * .055, h * .955; mid = (y0 + y1) / 2; whole = (-x, y0, x, y1)
    pane(s, -x, mid, x, y1, -.006, k, (3, 4), whole); pane(s, -x, y0, x, mid, -.030, k, (3, 4), whole, same=True)
    with s.props():
        for sg in (-1, 1): V(s, sg * (w / 2 - t / 2), y0, h, t, .10, .01, "white")
        H(s, -w / 2, w / 2, (h + y1) / 2, h - y1, .12, .015, "white", True); H(s, -w / 2 - .02, w / 2 + .02, y0 / 2, y0, .17, .04, "white", True)
        ring(s, -x, mid - .02, x, y1, .036, .03, .012, "white"); ring(s, -x, y0, x, mid + .02, .036, .03, -.014, "white")
        bars(s, -x, mid, x, y1, 3, 2, .015, .022, .008, "white"); bars(s, -x, y0, x, mid, 3, 2, .015, .022, -.018, "white")


def round_top(x, y0, spring, n=14): return [(-x, y0), (x, y0)] + [(x * math.cos(math.pi * i / n), spring + x * math.sin(math.pi * i / n)) for i in range(n + 1)]


@model("win-arch")
def win_arch(s, w, h, name):
    """A tall teak window with a round head, its bars spread like a fan."""
    t = w * .075; x = w / 2 - t; spring = h - w / 2; m = "walnut"; pane(s, -x, t, x, h - t, -.02, sort(s, False), (4, 5), shape=round_top(x, t, spring))
    if s.data.get("indoor"):                               # the wall's hole is square: teak fills the corners
        A = [(w / 2 * math.cos(math.pi * i / 14), spring + w / 2 * math.sin(math.pi * i / 14)) for i in range(15)]
        for a, b in zip(A, A[1:]): s.face([(b[0], b[1], .03), (a[0], a[1], .03), (a[0], h, .03), (b[0], h, .03)], "panel")
    with s.props():
        for sg in (-1, 1): V(s, sg * (w / 2 - t / 2), 0, spring, t, .11, .02, m)
        R = w / 2 - t / 2; P = [(R * math.cos(math.pi * i / 14), spring + R * math.sin(math.pi * i / 14), .02) for i in range(15)]
        for a, b in zip(P, P[1:]): s.beam(a, b, .11, t, m, ends=False)
        H(s, -w / 2, w / 2, t / 2, t, .15, .035, m, True); H(s, -x, x, spring, .05, .06, .015, m); V(s, 0, t, spring, .05, .06, .015, m)
        for sg in (-1, 1): bars(s, min(0, sg * x), t, max(0, sg * x), spring, 2, 4, .02, .03, .0, m)
        for i in range(1, 6): a = math.pi * i / 6; s.beam((x * .30 * math.cos(a), spring + x * .30 * math.sin(a), .0), (x * math.cos(a), spring + x * math.sin(a), .0), .03, .02, m, ends=False)
        hoop(s, 0, spring, .0, x * .30, .014, m, 8, 0, 180, 4)


@model("win-slats")
def win_slats(s, w, h, name):
    """Louvred shutters behind a small iron balcony, a lamp on inside."""
    W, y0, y1 = w * .60, h * .125, h * .90; m = s.rng.choice(["teal", "green", "brown"]); lit = s.rng.random() < .75; pane(s, -W / 2, y0, W / 2, y1, .012, sort(s, lit), (2, 3))
    for sg in (-1, 1): s.box(sg * (W / 2 + .07), y0, .05, .14, y1 - y0, .14, "concrete", skip="b")
    s.box(0, y1, .07, W + .34, .12, .2, "concrete", skip="b"); s.box(0, y1 + .12, .1, W + .5, .07, .3, "concrete", skip="b"); s.box(0, y0 - .12, .3, w, .12, .62, "concrete", skip="b")
    with s.props():
        for sg in (-1, 1):
            s.box(sg * w * .34, y0 - .34, .16, .14, .22, .32, "concrete", skip="b"); L = W / 2 - .02; swing = 0 if sg < 0 or s.rng.random() < .5 else s.rng.uniform(20, 70)
            with s.at(sg * W / 2, y0, .05, swing * sg):
                X = -sg * L / 2; ring(s, X - L / 2, 0, X + L / 2, y1 - y0, .055, .035, 0, m); H(s, X - L / 2, X + L / 2, (y1 - y0) * .45, .07, .035, 0, m)
                n = int((y1 - y0) / .085)
                for i in range(1, n):
                    y = i * (y1 - y0) / n; a, b = X - L / 2 + .05, X + L / 2 - .05; s.face([(a, y, .016), (b, y, .016), (b, y + .062, -.016), (a, y + .062, -.016)], m); s.face([(b, y, .014), (a, y, .014), (a, y + .062, -.018), (b, y + .062, -.018)], m)
        z, Y0, Y1 = .56, y0 + .06, y0 + .92; q = w / 2 - .04
        for a, b in (((-q, z), (q, z)), ((-q, .02), (-q, z)), ((q, z), (q, .02))):
            for y, r in ((Y1, .02), (Y0, .013), (Y0 + .14, .010)): s.beam((a[0], y, a[1]), (b[0], y, b[1]), r * 2, r * 2, "iron", ends=False)
            k = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / .14))
            for i in range(k + 1): f = i / k; X, Z = a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f; s.tube((X, Y0, Z), (X, Y1, Z), .009, seg=4, mat="iron", caps="")


@model("win-burnt")
def win_burnt(s, w, h, name):
    """What the fire left of a sash window, with boards nailed over it."""
    t = w * .10; x, y0, y1 = w * .40, h * .10, h * .84; pane(s, -x, y0, x, y1, .0, "burnt")
    with s.props():
        for sg in (-1, 1): V(s, sg * (x + t / 2), y0, y1, t, .1, .03, "soot")
        H(s, -x - t, x + t, y1 + .05, .12, .14, .04, "soot", True); H(s, -x - t - .04, x + t + .04, y0 - .05, .12, .2, .06, "ash", True); H(s, -x, x * .4, (y0 + y1) / 2, .04, .04, .02, "soot", True); V(s, -x * .33, (y0 + y1) / 2 - .3, y1, .03, .03, .015, "soot"); s.beam((x * .3, y1, .015), (x * .1, y1 - .5, .03), .03, .03, "soot")
        for y, a in ((h * .66, -.16), (h * .30, .17), (h * .50, -.05)):
            s.beam((-w * .47, y - a * w / 2, .10), (w * .47, y + a * w / 2, .105), .028, .17, "timber")
            for sg in (-1, 1): disc(s, sg * w * .43, y + sg * a * w * .43, .118, [(.012, 0), (.008, .005), (0, .006)], "iron", 6)


# ------------------------------------------------ doors
def knob(s, x, y, z, r=.032, m="brass"): disc(s, x, y, z, [(r * 1.3, 0), (r * 1.3, .008), (r * .45, .014), (r * .4, .035), (r * .95, .05), (r, .068), (r * .6, .085), (0, .088)], m, 14)
def ring_pull(s, x, y, z, r=.055, m="iron"): disc(s, x, y + r * .8, z, [(r * .55, 0), (r * .5, .012), (r * .2, .03), (0, .032)], m, 10); hoop(s, x, y, z + .022, r, .009, m, 12)


def frame_of(s, w, h, m, t, d=.12, z=.02, head=None, over=.05):
    for sg in (-1, 1): V(s, sg * (w / 2 - t / 2), 0, h - (head or t), t, d, z, m)
    H(s, -w / 2 - over, w / 2 + over, h - (head or t) / 2, head or t, d + .05, z + .025, m, True)


def boards(s, x0, x1, y0, y1, z, m="timber", n=5):
    """Upright planks, none of them quite level with its neighbour."""
    b = (x1 - x0) / n
    for i in range(n): V(s, x0 + (i + .5) * b, y0, y1, b - .007, .04, z + s.rng.uniform(-.003, .003), m, True)
    slab(s, x0, y0, x1, y1, z - .012, "soot")


def strap(s, x, y, L, z, sg=1):
    """A long iron hinge that ends in a point."""
    s.beam((x, y, z), (x + sg * L, y, z), .012, .045, "iron"); s.face([(x + sg * L, y + sg * .045, z + .006), (x + sg * L, y - sg * .045, z + .006), (x + sg * (L + .10), y, z + .006)], "iron")
    for i in range(3): disc(s, x + sg * L * (.15 + .33 * i), y, z + .006, [(.011, 0), (.007, .006), (0, .007)], "iron", 6)


def ledges(s, x, H1, z):
    """What holds a plank door together on the inside: three boards across and a brace between the lower two."""
    for y in (.22, H1 * .46, H1 - .24): H(s, -x + .04, x - .04, y, .15, .03, z + .012, "timber", True)
    s.beam((x - .10, .30, z + .010), (-x + .10, H1 * .46 - .08, z + .010), .026, .11, "timber")


@model("door-cottage")
def door_cottage(s, w, h, name, leaf=False, back=False):
    t = 0 if leaf else w * .10; H1 = h - (0 if leaf else h * .075); x = w / 2 - t; q = w * .12; y = h * .64; m = "timber"; hole = (-q, y, q, y + q * 1.75)
    with s.props():
        if not leaf: frame_of(s, w, h, m, t, .16, .02, h * .075)
        boards(s, -x, x, .012, H1, .0, m, max(4, round(2 * x / .19))); z = .024
        if back: ledges(s, x, H1, z)
        else:
            for a, b in ((-x + .02, y - .25), (-x + .02, .32)): strap(s, a, b, 2 * x * .72, z, 1)
        ring(s, hole[0] - .04, hole[1] - .04, hole[2] + .04, hole[3] + .04, .045, .035, z + .004, "oak"); bars(s, *hole, 2, 2, .018, .022, z + .014, "iron"); ring_pull(s, x * .74, h * .45, z)
        pane(s, *hole, z + .003, sort(s, not s.data.get("indoor")), (2, 2))


@model("door-inn")
def door_inn(s, w, h, name, leaf=False, back=False):
    t = 0 if leaf else w * .10; H1 = h - (0 if leaf else h * .08); x = w / 2 - t; q = w * .13; y = h * .64; m = "timber"
    with s.props():
        if not leaf: frame_of(s, w, h, m, t, .18, .03, h * .08)
        boards(s, -x, x, .012, H1, .0, m, max(4, round(2 * x / .2))); z = .024
        if back: ledges(s, x, H1, z)
        else:
            for b in (H1 - .24, .28): strap(s, -x + .01, b, 2 * x * .74, z, 1)
        D = [(0, y - q * 1.25), (q, y), (0, y + q * 1.25), (-q, y)]; pane(s, -q, y - q * 1.25, q, y + q * 1.25, z + .003, sort(s, not s.data.get("indoor")).replace("-frost", ""), (1, 1), shape=D)
        for a, b in zip(D, D[1:] + D[:1]): s.beam((*a, z + .006), (*b, z + .006), .03, .035, "oak")
        for k in (-.33, .33): s.beam((q * (k - .5), y + q * 1.25 * (k + .5) - .0, z + .01), (q * (k + .5), y + q * 1.25 * (k - .5), z + .01), .008, .012, "lead", ends=False); s.beam((q * (k - .5), y - q * 1.25 * (k + .5), z + .01), (q * (k + .5), y - q * 1.25 * (k - .5), z + .01), .008, .012, "lead", ends=False)
        ring_pull(s, x * .74, h * .45, z, .062)


def panelled(s, x0, y0, x1, y1, z, m, rows, cols=2, stile=.11, rail=.12):
    """A joiner's door: stiles and rails with raised panels between them. rows: heights of the panels, from below, as shares."""
    W = (x1 - x0 - stile * (cols + 1)) / cols; free = y1 - y0 - rail * (len(rows) + 1); k = free / sum(rows); slab(s, x0, y0, x1, y1, z - .012, m)
    for c in range(cols + 1): V(s, x0 + stile / 2 + c * (W + stile), y0, y1, stile, .04, z, m)
    y = y0
    for i, r in enumerate([*rows, None]):
        for c in range(cols): a = x0 + stile + c * (W + stile); H(s, a, a + W, y + rail / 2, rail, .038, z, m)
        if r is None: break
        for c in range(cols):
            a, b, c0, d0 = x0 + stile + c * (W + stile), x0 + stile + c * (W + stile) + W, y + rail, y + rail + r * k; e = min(.045, W * .18); I = [(a + e, c0 + e), (b - e, c0 + e), (b - e, d0 - e), (a + e, d0 - e)]; O = [(a, c0), (b, c0), (b, d0), (a, d0)]
            for j in range(4): n = (j + 1) % 4; s.face([(*O[j], z - .010), (*O[n], z - .010), (*I[n], z + .012), (*I[j], z + .012)], m)
            s.face([(*q, z + .012) for q in I], m)
        y += rail + r * k


@model("door-green")
def door_green(s, w, h, name, leaf=False, back=False):
    t = 0 if leaf else w * .12; H1 = h - (0 if leaf else h * .07); x = w / 2 - t
    with s.props():
        panelled(s, -x, .01, x, H1, .0, "green", (.8, 1.25)); z = .02
        if not leaf:
            frame_of(s, w, h, "white", t, .12, .02, h * .07, .06)
            for sg in (-1, 1): s.box(sg * (w / 2 - t / 2), 0, .03, t + .03, h * .12, .17, "white", skip="bu")
        ring_pull(s, 0, h * .60, z, .05, "brass"); knob(s, x * .82, h * .42, z)


@model("door-black")
def door_black(s, w, h, name, leaf=False, back=False):
    """A London front door: six panels, a fan of glass over it, a stone arch round it."""
    t = w * .115; x = w / 2 - t; spring = h - w / 2; D = spring - .03
    A = [((w / 2 - t / 2) * math.cos(math.pi * i / 12), spring + (w / 2 - t / 2) * math.sin(math.pi * i / 12), .03) for i in range(13)]
    pane(s, -x, spring, x, spring + x, .0, sort(s, True), (4, 1), shape=[(x * math.cos(math.pi * i / 12), spring + x * math.sin(math.pi * i / 12)) for i in range(13)])
    with s.props():
        for sg in (-1, 1): V(s, sg * (w / 2 - t / 2), 0, spring, t, .14, .03, "ashlar"); s.box(sg * (w / 2 - t / 2), 0, .04, t + .03, h * .09, .2, "ashlar", skip="bu"); s.box(sg * (w / 2 - t / 2), spring - .05, .04, t + .05, .08, .2, "ashlar", skip="b")
        for a, b in zip(A, A[1:]): s.beam(a, b, .14, t, "ashlar", ends=False)
        s.box(0, h - t - .03, .045, .16, t + .08, .2, "ashlar", skip="b"); H(s, -x, x, spring - .005, .06, .08, .02, "white")
        for i in range(1, 6): a = math.pi * i / 6; s.beam((x * .22 * math.cos(a), spring + .03 + x * .22 * math.sin(a), .008), (x * math.cos(a), spring + x * math.sin(a), .008), .025, .018, "white", ends=False)
        hoop(s, 0, spring + .03, .008, x * .22, .012, "white", 6, 0, 180, 4)
        panelled(s, -x, .012, x, D, .0, "black", (.62, 1.0, .42), 2, .10, .10); z = .021; knob(s, 0, D * .42, z, .036); ring_pull(s, 0, D * .70, z, .055, "brass"); disc(s, 0, D * .70 + .07, z, [(.045, 0), (.04, .02), (.02, .035), (0, .038)], "brass", 12); H(s, -.11, .11, D * .53, .055, .012, z, "brass", True)


@model("door-shop")
def door_shop(s, w, h, name, leaf=False, back=False):
    """A green shop door, glass above and a panel below. The bell hangs from its bracket."""
    side = 0 if leaf else w * .21; W = w - side; cx = -side / 2; t = 0 if leaf else W * .09; H1 = h - (0 if leaf else h * .055); x = W / 2 - t; g0, g1 = h * .38, H1 - .13; m = "green"
    with s.at(cx, 0, 0), s.props():
        if not leaf: frame_of(s, W, h, m, t, .14, .03, h * .055)
        slab(s, -x, .01, x, g0, -.01, m); V(s, -x + .06, .01, H1, .12, .045, 0, m); V(s, x - .06, .01, H1, .12, .045, 0, m); H(s, -x + .12, x - .12, .09, .17, .043, 0, m); H(s, -x + .12, x - .12, g0 - .06, .13, .043, 0, m); H(s, -x + .12, x - .12, H1 - .065, .13, .043, 0, m)
        panelled(s, -x + .12, .17, x - .12, g0 - .12, .0, m, (1,), 1, .02, .02); ring(s, -x + .12, g0, x - .12, g1, .02, .03, .016, m); knob(s, -x + .06, h * .41, .022)
        pane(s, -x + .12, g0, x - .12, g1, .004, "out" if s.data.get("indoor") else "shop", (1, 1))
        if not leaf: s.beam((W / 2, h * .93, .05), (W / 2 + side * .72, h * .93, .05), .012, .02, "iron"); hoop(s, W / 2 + side * .3, h * .90, .05, side * .24, .006, "iron", 6, 0, 180, 4); s.lathe(W / 2 + side * .62, h * .80, .05, [(.0, .01), (side * .30, 0), (side * .24, .03), (side * .17, .09), (side * .13, .13), (.012, .15), (.01, h * .13)], 12, "brass")


@model("door-store-lit")
def door_store(s, w, h, name, leaf=False, back=False):
    """The big store's double doors, light behind the glass."""
    t = w * .10; m = "black"; x = w / 2 - t; H1 = h * .925; g0, g1 = h * .39, H1 - .14; whole = (-x, g0, x, g1)
    with s.props():
        for sg in (-1, 1): V(s, sg * (w / 2 - t / 2), 0, h * .94, t, .16, .02, m); s.box(sg * (w / 2 - t / 2), 0, .04, t + .04, h * .09, .22, m, skip="bu"); s.box(sg * (w / 2 - t / 2), h * .87, .04, t + .05, h * .07, .22, m, skip="b")
        H(s, -w / 2 - .06, w / 2 + .06, h * .968, h * .064, .24, .05, m, True)
        for sg in (-1, 1):
            a, b = (-x, -.006) if sg < 0 else (.006, x); V(s, a + .055, .01, H1, .11, .05, 0, m); V(s, b - .055, .01, H1, .11, .05, 0, m)
            for y, r in ((.10, .19), (g0 - .06, .13), (H1 - .07, .14)): H(s, a + .11, b - .11, y, r, .048, 0, m)
            panelled(s, a + .11, .19, b - .11, g0 - .12, .0, m, (1,), 1, .02, .02); ring(s, a + .11, g0, b - .11, g1, .018, .03, .018, "brass"); pane(s, a + .11, g0, b - .11, g1, .004, "out" if s.data.get("indoor") else "shop", (2, 1), whole, same=sg > 0)
            X = -.06 if sg < 0 else .06; s.tube((X, h * .30, .07), (X, h * .56, .07), .016, seg=8, mat="brass")
            for y in (h * .32, h * .54): s.tube((X, y, .02), (X, y, .07), .012, seg=6, mat="brass", caps="")


@model("door-teak")
def door_teak(s, w, h, name, leaf=False, back=False):
    """Carved teak double doors between two pilasters. The carving itself is still the painter's: it is pressed into the panels."""
    m = "oak"; t = w * .13; x = w / 2 - t; top = h * .845; pic = "pic:door-teak"
    crop = lambda u0, v0, u1, v1: [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    s.face([(-x, 0, -.012), (x, 0, -.012), (x, top, -.012), (-x, top, -.012)], "panel")
    for sg in (-1, 1):
        a, b = (-x, -.004) if sg < 0 else (.004, x); W = b - a; e = W * .17
        for v0, v1, y0, y1 in ((.445, .80, h * .42, top - .10), (.075, .30, .16, h * .33)):
            s.face([(a + e, y0, .006), (b - e, y0, .006), (b - e, y1, .006), (a + e, y1, .006)], pic, uvs=crop(.215, v0, .43, v1) if sg < 0 else crop(.565, v0, .78, v1))
        with s.props():
            V(s, a + e / 2, 0, top, e, .05, 0, m); V(s, b - e / 2, 0, top, e, .05, 0, m)
            for y0, y1 in ((0, .16), (h * .33, h * .42), (top - .10, top)): H(s, a + e, b - e, (y0 + y1) / 2, y1 - y0, .048, 0, m)
            for y0, y1 in ((h * .42, top - .10), (.16, h * .33)): ring(s, a + e, y0, b - e, y1, .022, .03, .018, m)
            X = -.055 if sg < 0 else .055; s.tube((X, h * .33, .075), (X, h * .47, .075), .014, seg=8, mat="brass")
            for y in (h * .335, h * .465): disc(s, X, y, .025, [(.028, 0), (.024, .012), (.012, .02), (.011, .05), (0, .051)], "brass", 10)
    with s.props():
        for sg in (-1, 1):
            X = sg * (w / 2 - t / 2); V(s, X, 0, top + .02, t, .12, .03, m); s.box(X, 0, .05, t + .03, h * .10, .2, m, skip="bu"); s.box(X, h * .28, .05, t + .02, .05, .18, m, skip="b"); s.box(X, top - .12, .055, t + .05, .13, .21, m, skip="b")
            for k in (-1, 0, 1): V(s, X + k * t * .26, h * .33, top - .13, t * .13, .02, .096, m)
        H(s, -w / 2 - .02, w / 2 + .02, top + .055, .09, .2, .05, m, True); H(s, -w / 2 - .06, w / 2 + .06, top + .125, .05, .28, .08, m, True); H(s, -w * .36, w * .36, top + .17, .04, .16, .04, m, True)
        for i in range(9): a = math.pi * (i + .5) / 9; s.beam((0, top + .19, .05), (w * .155 * math.cos(a), top + .19 + (h - top - .2) * math.sin(a), .035), .05, .045, m)
        hoop(s, 0, top + .19, .045, (h - top - .2) * .98, .016, m, 9, 0, 180, 5)


# ------------------------------------------------ iron and steel
@model("shutter")
def shutter(s, w, h, name):
    """A rolling shutter pulled down for the night."""
    t = w * .055; top = h * .85
    with s.props():
        for sg in (-1, 1): V(s, sg * (w / 2 - t / 2), 0, top, t, .1, .03, "ironwork")
        s.box(0, top, .08, w, h - top, .26, "ironwork", skip="b"); n = 26; b = (top - .06) / n
        for i in range(n):
            y = .06 + i * b
            for (y0, z0), (y1, z1) in (((0, .0), (b * .28, .016)), ((b * .28, .016), (b * .72, .016)), ((b * .72, .016), (b, .0))): s.quad((-w / 2 + t, y + y0, z0), (w / 2 - t, y + y0, z0), (w / 2 - t, y + y1, z1), (-w / 2 + t, y + y1, z1), "ironwork")
        H(s, -w / 2 + t, w / 2 - t, .035, .07, .04, .015, "iron", True); s.box(0, .05, .045, .22, .035, .03, "iron")
        for sg in (-1, 1): s.box(sg * w * .36, .03, .05, .07, .08, .05, "iron"); disc(s, sg * w * .36, .055, .075, [(.02, 0), (.018, .012), (0, .013)], "brass", 8)


def gate_leaf(s, w, h, sg):
    """One leaf of a wrought-iron gate, hung at x = 0 and reaching to x = sg * w. Its top sweeps down towards the middle."""
    m = "iron"; top = lambda u: h * (.90 - .085 * (1 - math.cos(math.pi * u)))
    s.tube((0, 0, 0), (0, h * .93, 0), .045, seg=8, mat=m, caps="b"); s.lathe(0, h * .93, 0, [(.055, 0), (.06, .02), (.03, .04), (.045, .08), (0, .19)], 8, m); s.tube((sg * w, .04, 0), (sg * w, top(1) + .02, 0), .024, seg=6, mat=m)
    for y in (.09, h * .20): s.beam((0, y, 0), (sg * w, y, 0), .03, .045, m, ends=False)
    P = [(sg * w * i / 10, top(i / 10)) for i in range(11)]
    for d, r in ((0, .036), (-h * .14, .032)):
        for a, b in zip(P, P[1:]): s.beam((a[0], a[1] + d, 0), (b[0], b[1] + d, 0), .026, r, m, ends=False)
    n = max(5, round(w / .21))
    for i in range(1, n):
        x = sg * w * i / n; y = top(i / n); s.tube((x, .09, 0), (x, y + .02, 0), .013, seg=5, mat=m, caps=""); s.lathe(x, y + .02, 0, [(.014, 0), (.028, .02), (.012, .05), (.03, .09), (0, .20)], 5, m, smooth=False); hoop(s, x, h * .145, 0, .045, .007, m, 8, 0, 360, 4)
        if i < n: X = sg * w * (i - .5) / n; hoop(s, X, top((i - .5) / n) - h * .07, 0, .055, .007, m, 8, 0, 360, 4)


def dial(s, x, y, z, r, m="black", brass=False):
    """A combination dial with a hundred on its rim."""
    disc(s, x, y, z, [(r * 1.12, 0), (r * 1.12, .012), (r * 1.0, .018)], "pewter", 24); disc(s, x, y, z + .010, [(r, 0), (r * .97, .014), (r * .62, .020), (r * .60, .040), (r * .50, .052), (0, .054)], m, 24); disc(s, x, y, z + .062, [(r * .34, 0), (r * .30, .012), (0, .014)], "brass" if brass else "steel", 14)
    for i in range(20):
        a = i / 20 * math.tau; k = .74 if i % 5 == 0 else .82; c, d = math.sin(a), math.cos(a); e = r * (.022 if i % 5 == 0 else .012); f = lambda R, sg: (x + c * R * r + d * e * sg, y + d * R * r - c * e * sg, z + .0275 - (R - .62) * .012)
        s.face([f(k, -1), f(.94, -1), f(.94, 1), f(k, 1)][::-1], "white")
    s.face([(x - r * .05, y + r * 1.02, z + .02), (x + r * .05, y + r * 1.02, z + .02), (x, y + r * .93, z + .03)][::-1], "red")


def bolts(s, pts, z, r=.014, m="pewter"):
    for x, y in pts: disc(s, x, y, z, [(r, 0), (r * .85, r * .5), (0, r * .75)], m, 7)


@model("safe-door")
def safe_door(s, w, h, name):
    """The safe in the den: steel, two dials."""
    e = w * .075
    with s.props():
        s.box(0, 0, -.01, w, h, .05, "steel", skip="b"); s.box(0, e, .02, w - 2 * e, h - 2 * e, .03, "steel", skip="b"); ring(s, -w / 2 + e, e, w / 2 - e, h - e, .02, .02, .032, "pewter")
        for sg in (-1, 1): dial(s, sg * w * .165 - w * .02, h * .57, .036, w * .105)
        s.box(-w * .02, h * .24, .042, w * .24, h * .12, .014, "brass", skip="b"); bolts(s, [(a * (w / 2 - e * .5), b) for a in (-1, 1) for b in (e * .5, h / 2, h - e * .5)], .016)
        for y in (h * .24, h * .74): s.tube((w / 2 - .01, y - h * .07, .03), (w / 2 - .01, y + h * .07, .03), .026, seg=10, mat="steel")


@model("strongbox")
def strongbox(s, w, h, name):
    e = w * .10
    with s.props():
        s.box(0, 0, -.01, w, h, .04, "steel", skip="b"); s.box(0, e, .015, w - 2 * e, h - 2 * e, .025, "steel", skip="b"); ring(s, -w / 2 + e, e, w / 2 - e, h - e, .014, .016, .026, "pewter")
        for sg in (-1, 1): dial(s, sg * w * .19, h * .5, .029, w * .125, brass=True)
        bolts(s, [(a * (w / 2 - e * .5), b) for a in (-1, 1) for b in (e * .5, h - e * .5)], .011, .011)


@model("deposit")
def deposit(s, w, h, name):
    """A wall of deposit boxes, six by six, each with its own handle and name plate."""
    n = 6; a, b = w / n, h / n; s.quad((-w / 2, 0, -.004), (w / 2, 0, -.004), (w / 2, h, -.004), (-w / 2, h, -.004), "lead")
    with s.props():
        for i in range(n):
            for j in range(n):
                x, y = -w / 2 + (i + .5) * a, j * b; s.box(x, y + .006, .004, a - .012, b - .012, .022, "steel", skip="b"); s.box(x, y + b * .30, .024, a * .42, b * .22, .012, "brass", skip="b"); s.box(x, y + b * .33, .031, a * .32, b * .13, .004, "cream", skip="b"); s.beam((x - a * .13, y + b * .66, .034), (x + a * .13, y + b * .66, .034), .012, .012, "brass"); disc(s, x + a * .33, y + b * .5, .015, [(.010, 0), (.008, .006), (0, .007)], "brass", 7)


@model("vault-door")
def vault_door(s, w, h, name):
    """The round door of the strongroom: a hand's breadth of steel with a five-armed wheel and two dials."""
    R = h / 2 * .94; cx, cy = -w * .035, h / 2
    with s.props():
        disc(s, cx, cy, -.10, [(R * 1.05, 0), (R * 1.05, .05), (R * 1.0, .08)], "steel", 48); disc(s, cx, cy, -.02, [(R, 0), (R, .07), (R * .975, .10), (R * .86, .10), (R * .85, .085), (0, .085)], "steel", 48); disc(s, cx, cy, .06, [(R * .85, 0), (R * .85, .028), (R * .835, .034), (R * .825, .02)], "pewter", 48)
        bolts(s, [(cx + R * .92 * math.cos(i / 24 * math.tau), cy + R * .92 * math.sin(i / 24 * math.tau)) for i in range(24)], .08, .026)
        for sg in (-1, 1): dial(s, cx - R * .50, cy + sg * R * .33, .066, R * .19, brass=False)
        s.box(cx - R * .50, cy - R * .025, .066, R * .30, R * .05, .012, "brass")                       # the maker's plate between the two dials
        with s.at(cx + R * .20, cy, .066):
            disc(s, 0, 0, 0, [(.12, 0), (.115, .03), (.06, .05), (.055, .10), (.085, .11), (.08, .15), (.03, .17), (0, .172)], "steel", 20)
            for a in range(18, 378, 72): c, d = math.cos(math.radians(a)), math.sin(math.radians(a)); s.tube((c * .07, d * .07, .13), (c * R * .47, d * R * .47, .15), .026, .021, 10, "steel", caps="b"); disc(s, c * R * .47, d * R * .47, .118, [(0, 0), (.034, .01), (.042, .034), (.034, .058), (0, .068)], "brass", 12)
            hoop(s, 0, 0, .14, R * .35, .020, "steel", 32)
        X = w / 2 - w * .055
        for y in (h * .24, h * .74): s.box((cx + R * .80 + X) / 2, y - h * .055, .085, X - cx - R * .80 + .02, h * .11, .07, "steel"); bolts(s, [(cx + R * .84, y + k * h * .035) for k in (-1, 1)], .122, .02)
        s.tube((X, h * .10, .09), (X, h * .90, .09), .062, seg=16, mat="steel"); [s.lathe(X, y, .09, [(.075, 0), (.08, .02), (.08, .07), (.075, .09)], 16, "pewter") for y in (h * .16, h * .30, h * .66, h * .80)]


@model("clock")
def clock(s, w, h, name):
    """A mantel clock in a walnut case."""
    r = h * .36; cy = h * .50; m = "walnut"; P = [(-w * .44, h * .09), (w * .44, h * .09), (w * .40, h * .17), (w * .30, h * .24), (w * .265, h * .36)] + [(h * .425 * math.cos(a), cy + h * .425 * math.sin(a)) for a in (math.pi * i / 12 for i in range(13))] + [(-w * .265, h * .36), (-w * .30, h * .24), (-w * .40, h * .17)]
    with s.props():
        d = .10; s.face([(x, y, 0) for x, y in P], m)
        for a, b in zip(P, P[1:] + P[:1]): s.quad((a[0], a[1], 0), (a[0], a[1], -d), (b[0], b[1], -d), (b[0], b[1], 0), m)
        s.box(0, 0, -d / 2 + .01, w, h * .06, d + .05, m); s.box(0, h * .06, -d / 2 + .008, w * .92, h * .035, d + .03, m)
        A = [(r * math.cos(t), r * math.sin(t)) for t in (i / 24 * math.tau for i in range(24))]; s.face([(x, cy + y, .008) for x, y in A], "pic:clock", uvs=[(.5 + x / r * .197, .565 + y / r * .284) for x, y in A]); disc(s, 0, cy, 0, [(r * 1.13, 0), (r * 1.12, .012), (r * 1.05, .02), (r * .97, .012), (r * .96, .004)], "brass", 24)


# ------------------------------------------------ shop windows: the painter's display, set back behind real bars
@model("shop-coats-lit", "shop-masks-lit")
def shop_window(s, w, h, name):
    coats = name.startswith("shop-coats"); m = "black" if coats else "green"; t = w * (.09 if coats else .075); y0, y1 = h * (.255 if coats else .275), h * .885; x = w / 2 - t; deep = .16; crop = (.095, .235, .905, .875) if coats else (.085, .27, .915, .865)
    s.face([(-x, y0, -.05), (x, y0, -.05), (x, y1, -.05), (-x, y1, -.05)], f"pic:{name}", uvs=[(crop[0], crop[1]), (crop[2], crop[1]), (crop[2], crop[3]), (crop[0], crop[3])]); z = deep
    s.quad((-x, y0, z), (x, y0, z), (x, y0, -.05), (-x, y0, -.05), "oak"); s.quad((-x, y0, -.05), (-x, y0, z), (-x, y1, z), (-x, y1, -.05), "oak"); s.quad((x, y0, z), (x, y0, -.05), (x, y1, -.05), (x, y1, z), "oak"); s.quad((-x, y1, -.05), (x, y1, -.05), (x, y1, z), (-x, y1, z), "oak")
    with s.props():
        for sg in (-1, 1): V(s, sg * (w / 2 - t / 2), 0, h * .93, t, .16, z - .04, m); s.box(sg * (w / 2 - t / 2), 0, z - .02, t + .04, h * .07, .24, m, skip="bu"); s.box(sg * (w / 2 - t / 2), h * .86, z - .02, t + .05, h * .06, .24, m, skip="b")
        H(s, -w / 2 - .05, w / 2 + .05, h * .955, h * .09, .30, z - .02, m, True); H(s, -x, x, y0 - .035, .07, .24, z - .02, m); H(s, -x, x, y1 + .02, .05, .1, z - .02, m)
        panelled(s, -x, .02, x, y0 - .07, z - .06, m, (1,), 3, .09, .08); n = 3 if coats else 4
        for i in range(1, n): V(s, -x + 2 * x * i / n, y0, y1, .035, .05, z - .02, m)
        if not coats: H(s, -x, x, (y0 + y1) / 2, .035, .05, z - .02, m)


# ------------------------------------------------ whole house fronts of Bombay
def flats(s, w, h, d=5., lit=.42, near=True):
    """Flats of the thirties: balconies left and right of a stair tower with pierced screens, a water tank on the roof."""
    r = s.rng; n = max(3, round(h / 2.75)); F = (h - .9) / n; wall = r.choice(["portland", "stucco", "concrete"]); trim = "concrete"; s.box(0, 0, -d / 2, w, h - .5, d, wall, skip="u")
    T = w * .20; s.box(0, 0, .16, T, h + .2, .36, wall if wall == "stucco" else "stucco", skip="bu"); s.box(0, h + .2, .16, T + .16, .12, .56, trim)
    for y in range(1, n + 1): s.box(0, y * F - .10, .05, w + .12, .14, .18, trim, skip="b")
    s.box(0, h - .5, .05, w + .16, .62, .22, trim, skip="b"); s.box(w * .22, h, -d * .55, 2.0, 1.5, 1.7, trim); [s.box(w * .22 + a, h - .5, -d * .55 + b, .16, .55, .16, trim) for a in (-.8, .8) for b in (-.65, .65)]
    bay = (w - T) / 2; B = bay * .86
    for j in range(n):
        y0 = j * F
        if j == 0: s.box(0, 2.35, .7, T + .5, .14, 1.4, trim); pane(s, -T * .32, .05, T * .32, 2.15, .345, sort(s, True), (2, 1)); ring_ = (-T * .36, 0, T * .36, 2.22)
        else: pane(s, -T * .30, y0 + .45, T * .30, y0 + F - .35, .345, sort(s, r.random() < .7), (1, 1)); ring_ = (-T * .34, y0 + .40, T * .34, y0 + F - .30)
        with s.props():
            ring(s, *ring_, .07, .1, .37, trim)
            if j: bars(s, -T * .30, y0 + .45, T * .30, y0 + F - .35, 5, 7, .035, .06, .36, trim)
            else: V(s, 0, .05, 2.15, .06, .05, .36, "oak")
        for sg in (-1, 1):
            cx = sg * (T / 2 + bay / 2); on = r.random() < lit; W = min(1.7, B * .5); a = cx - sg * B * .14
            pane(s, a - W / 2, y0 + (.08 if j else .5), a + W / 2, y0 + 2.12, .012, sort(s, on), (3, 2)); s.box(a, y0 + 2.2, .3, W + .7, .07, .62, trim, skip="b")
            if j: s.box(cx, y0 - .1, .55, B, .12, 1.1, trim, skip="b")
            with s.props():
                m = r.choice(["teal", "white", "brown", "green"]); ring(s, a - W / 2 - .06, y0 + (.04 if j else .44), a + W / 2 + .06, y0 + 2.2, .07, .09, .03, m); [V(s, a + W * (q - .5), y0 + (.08 if j else .5), y0 + 2.14, .05, .05, .025, m) for q in (1 / 3, 2 / 3)]; H(s, a - W / 2, a + W / 2, y0 + 1.62, .045, .05, .025, m)
                if j:
                    q = B / 2 - .04; Z = 1.06; Y0, Y1 = y0 + .06, y0 + .98
                    for p0, p1 in (((-q, Z), (q, Z)), ((-q, .02), (-q, Z)), ((q, Z), (q, .02))):
                        for yy, t in ((Y1, .05), (Y0 + .04, .028)): s.beam((cx + p0[0], yy, p0[1]), (cx + p1[0], yy, p1[1]), t, t, "iron", ends=False)
                        k = max(1, round(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / (.2 if near else .34)))
                        for i in range(k + 1): f = i / k; X, ZZ = cx + p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f; s.tube((X, Y0, ZZ), (X, Y1, ZZ), .012, seg=4, mat="iron", caps="")
                    if r.random() < .42:                    # washing left out over night
                        yy = y0 + 1.85; s.beam((cx - q, yy, .85), (cx + q, yy, .85), .012, .012, "rope", ends=False); x = cx - q + .15
                        while x < cx + q - .6:
                            c = r.uniform(.35, .75); L = r.uniform(.5, .95); m2 = r.choice(["linen", "orange", "teal", "pink", "white", "yellow", "navy"]); G = [(x + c * i / 3, .85 + .03 * math.sin(i * 2.1 + x * 3)) for i in range(4)]
                            for (xa, za), (xb, zb) in zip(G, G[1:]): Q = [(xa, yy - L, za + .02), (xb, yy - L, zb + .02), (xb, yy, zb), (xa, yy, za)]; s.face(Q, m2 + "~wind", col=[1, 1, 0, 0]); s.face([(p[0], p[1], p[2] - .008) for p in Q[::-1]], m2 + "~wind", col=[0, 0, 1, 1])
                            x += c + r.uniform(.06, .35)
            if j and r.random() < .4: s.plant(r.choice(["areca", "areca", "weed"]), cx + sg * B * .36, y0 - (.24 if j else 0), .75, r.uniform(.42, .6))
    with s.props():
        x = -w * .3; s.tube((x, h - .5, -1.2), (x, h + 2.4, -1.2), .025, seg=5, mat="iron")
        for i in range(5): H(s, x - .5 + i * .05, x + .5 - i * .05, h + 1.5 + i * .2, .015, .015, -1.2, "iron")
        for sg in (-1, 1): s.tube((sg * (w / 2 - .12), 0, .10), (sg * (w / 2 - .12), h - .5, .10), .055, seg=6, mat="iron", caps="")


def arcade(s, w, h, d=5., lit=.3, near=True):
    """A merchant's house of the last century: three floors of pointed arches with stone balustrades."""
    r = s.rng; m = "ashlar"; n = 3; bays = max(3, round(w / 3.4)); F = (h - 1.0) / n; B = w / bays; p = B * .15; a = B / 2 - p; D = 1.15; seg = 6
    s.box(0, 0, -D - d / 2, w, h - .3, d, "stucco", skip="uf"); [s.quad((sg * w / 2, 0, 0 if sg > 0 else -D), (sg * w / 2, 0, -D if sg > 0 else 0), (sg * w / 2, h - .9, -D if sg > 0 else 0), (sg * w / 2, h - .9, 0 if sg > 0 else -D), "stucco") for sg in (-1, 1)]
    c = a * .35; R = a + c; rise = math.sqrt(R * R - c * c); half = []
    for i in range(seg + 1): t = math.atan2(rise, c) * i / seg; half.append((a - (R - R * math.cos(t)), R * math.sin(t)))
    for j in range(n):
        y0, y1 = j * F, (j + 1) * F; sp = y0 + F * .50; k = min(1., (F * .38) / rise); arc = [(x, sp + y * k) for x, y in half]; arc = arc + [(-x, y) for x, y in arc[-2::-1]]
        s.quad((-w / 2, y0 + .02, 0), (w / 2, y0 + .02, 0), (w / 2, y0 + .02, -D), (-w / 2, y0 + .02, -D), "paving"); s.quad((-w / 2, y1 - .05, -D), (w / 2, y1 - .05, -D), (w / 2, y1 - .05, 0), (-w / 2, y1 - .05, 0), "plaster"); s.quad((-w / 2, y0, -D), (w / 2, y0, -D), (w / 2, y1, -D), (-w / 2, y1, -D), "stucco")
        for i in range(bays):
            with s.at(-w / 2 + (i + .5) * B, 0, 0):
                f = lambda pts: s.face([(x, y, 0) for x, y in pts], m)
                f([(-B / 2, y0), (-a, y0), (-a, sp), (-B / 2, sp)]); f([(a, y0), (B / 2, y0), (B / 2, sp), (a, sp)]); f([(-B / 2, sp), (-a, sp), (-a, y1), (-B / 2, y1)]); f([(a, sp), (B / 2, sp), (B / 2, y1), (a, y1)])
                for q0, q1 in zip(arc, arc[1:]): f([q1, q0, (q0[0], y1), (q1[0], y1)]); s.quad((q0[0], q0[1], 0), (q1[0], q1[1], 0), (q1[0], q1[1], -.45), (q0[0], q0[1], -.45), m)
                for sg in (-1, 1): s.quad((sg * a, y0, 0 if sg < 0 else -.45), (sg * a, y0, -.45 if sg < 0 else 0), (sg * a, sp, -.45 if sg < 0 else 0), (sg * a, sp, 0 if sg < 0 else -.45), m)
                W = min(1.15, a * 1.2); on = r.random() < lit; pane(s, -W / 2, y0 + .05, W / 2, y0 + F * .62, -D + .02, sort(s, on), (2, 3))
                with s.props():
                    for q0, q1 in zip(arc, arc[1:]): s.beam((q0[0] * 1.04, q0[1] + .04, .03), (q1[0] * 1.04, q1[1] + .04, .03), .09, .12, m, ends=False)
                    mm = r.choice(["teal", "green", "brown"]); ring(s, -W / 2 - .05, y0 + .03, W / 2 + .05, y0 + F * .62 + .06, .08, .08, -D + .05, mm); V(s, 0, y0 + .05, y0 + F * .62, .06, .05, -D + .04, mm)
                    for sg in (-1, 1): s.box(sg * (a + p * .5), sp - .06, .02, p * 1.15, .12, .16, m, skip="b"); s.box(sg * (a + p * .5), y0, .03, p * 1.15, .22, .18, m, skip="bu")
                    if j:
                        H(s, -a, a, y0 + .12, .09, .16, -.12, m); H(s, -a, a, y0 + .86, .10, .20, -.12, m); q = max(3, round(2 * a / (.24 if near else .36)))
                        for i2 in range(q): s.lathe(-a + (i2 + .5) * 2 * a / q, y0 + .16, -.12, [(.05, 0), (.05, .05), (.03, .09), (.062, .26), (.03, .46), (.045, .58), (.045, .66)], 6, m)
        s.box(0, y1 - .14, .07, w + .2, .16, .24, m, skip="b"); s.box(0, y1 + .02, .11, w + .34, .08, .34, m, skip="b")
    y = n * F + .1; s.box(0, y, -.02, w + .1, .16, .3, m); s.box(0, y + .74, -.02, w + .1, .10, .32, m)
    with s.props():
        for i in range(bays + 1): X = -w / 2 + i * B; s.box(X, y + .16, -.02, .3, .72, .34, m, skip="u"); s.lathe(X, y + .88, -.02, [(.12, 0), (.14, .06), (.06, .14), (.12, .30), (.09, .42), (.03, .52), (0, .72)], 8, m)
        for i in range(int(w / .3)): X = -w / 2 + .15 + i * .3; s.box(X, y + .16, -.02, .10, .6, .12, m, skip="tu")


FRONTS = {"flats": flats, "arcade": arcade}
