"""Pieces of a town: brick terraces with sash windows, railings, stone steps, awnings, gas lamps, wet streets."""
from builds import *

SASH = .533                      # width / height of the painted sash windows; their stone frame is part of the picture


def sash(s, x, y, h=1.95, lit=False, power=20, color=WARM, group=None, sill=True, dark="sash-dark", keystone=True):
    """A sash window in a brick wall facing +z. y = bottom of the frame."""
    w = h * SASH; s.picture(f"pic:{'sash-lit' if lit else dark}", x, y, .05, w, h, .05, "ashlar")
    if sill: s.box(x, y - .11, .09, w + .2, .12, .26, "ashlar")
    if keystone:
        s.box(x, y + h, .05, w + .26, .24, .1, "ashlar"); s.box(x, y + h - .02, .08, .2, .32, .14, "ashlar")
    if lit: s.lamp(x, y + h * .5, .3, color, power * w * h, kind="area", area=(w * .8, h * .8), aim=(0, -.35, 1), group=group)


def quoins(s, x, y0, y1, side, h=.31, z=0., mat="ashlar"):
    """Stone blocks up a corner. side = +1 when the wall ends to the right of x."""
    n = int((y1 - y0) / h)
    for i in range(n):
        w = .46 if i % 2 else .3; s.box(x - side * (w / 2 - .03), y0 + i * h + .012, z - .06, w, h - .024, .2, mat, skip="b")


def band(s, x0, x1, y, h=.2, out=.12, mat="ashlar", z=0.):
    """A stone course along a wall."""
    s.box((x0 + x1) / 2, y, z + out / 2 - .02, x1 - x0, h, out + .04, mat, skip="b")


def cornice(s, x0, x1, y, out=.3, mat="ashlar", z=0.):
    s.box((x0 + x1) / 2, y, z + out * .3, x1 - x0, .14, out * .6 + .04, mat, skip="b"); s.box((x0 + x1) / 2, y + .14, z + out / 2, x1 - x0 + .1, .12, out + .04, mat, skip="b")


def drainpipe(s, x, y0, y1, z=.09, mat="iron"):
    with s.props():
        s.tube((x, y0, z), (x, y1, z), .05, seg=6, mat=mat, caps=""); s.lathe(x, y1 - .1, z, [(.06, 0), (.13, .16), (.13, .3)], 6, mat); s.tube((x, y0, z), (x, y0 - .02, z + .16), .055, seg=6, mat=mat)
        for i in range(int((y1 - y0) / 1.7)): s.box(x, y0 + .7 + i * 1.7, z - .02, .17, .06, .1, mat)


def railings(s, a, b, h=1.15, gap=.17, y=0., mat="iron", block=True, y2=None, plinth=.12):
    """Spear-topped iron railings from a to b (x, z), rising to y2 at the far end when given."""
    ax, az = a; bx, bz = b; L = math.hypot(bx - ax, bz - az); ry = -math.degrees(math.atan2(bz - az, bx - ax)); n = max(1, round(L / gap)); y2 = y if y2 is None else y2; Y = lambda t: y + (y2 - y) * t
    with s.at((ax + bx) / 2, 0, (az + bz) / 2, ry):
        if plinth and y == y2: s.box(0, y - .02, 0, L, plinth, .2, "ashlar", skip="u")
        with s.props():
            for i in range(n + 1):
                t = i / n; x = -L / 2 + L * t; big = i % 9 == 0; r = .019 if big else .012; q = Y(t)
                s.tube((x, q + (plinth if y == y2 else 0), 0), (x, q + h, 0), r, seg=4, mat=mat, caps="", smooth=False); s.lathe(x, q + h, 0, [(r, 0), (r * 2.4, .035), (0, .15 if big else .12)], 4, mat, smooth=False)
            for k in (.2, h - .1): s.beam((-L / 2, Y(0) + k, 0), (L / 2, Y(1) + k, 0), .045, .02, mat)
        if block: s.block(0, 0, L, .16, h=h)


def steps(s, x, z, w, n=6, rise=.16, run=.3, landing=.9, mat="ashlar", y=0., cheek=True, rail=True, wet=""):
    """Stone steps from z (the wall) down towards +z, w wide between the cheek walls. Returns the height of the landing."""
    H = n * rise
    for i in range(n):
        d = landing + run * i; s.box(x, y + H - rise * (i + 1), z + d / 2 + (run if i else 0) * 0, w, rise, d, mat + wet, skip="bu" if i else "bu")
    s.data.setdefault("levels", [])
    ox, oz = s.xz(x, z); L = landing + run * (n - 1)
    s.data["levels"] += [[round(ox - w / 2 - .1, 3), round(oz - .3, 3), round(ox + w / 2 + .1, 3), round(oz + landing, 3), round(y + H, 3), round(y + H, 3), "x"], [round(ox - w / 2 - .1, 3), round(oz + landing, 3), round(ox + w / 2 + .1, 3), round(oz + L + .12, 3), round(y + H, 3), round(y, 3), "z"]]
    if cheek:
        for k in (-1, 1):
            X = x + k * (w / 2 + .14); top = [(0, H + .12), (landing, H + .12), (L + .05, .3), (L + .05, 0), (0, 0)]
            for sg in (1, -1):
                pts = [(X + sg * .14, y + b, z + a) for a, b in top]; s.face(pts if sg > 0 else pts[::-1], mat)
            s.quad((X - .14, y + H + .12, z + landing), (X + .14, y + H + .12, z + landing), (X + .14, y + H + .12, z), (X - .14, y + H + .12, z), mat); s.face([(X - .14, y + .3, z + L + .05), (X + .14, y + .3, z + L + .05), (X + .14, y + H + .12, z + landing), (X - .14, y + H + .12, z + landing)], mat)
            s.box(X, y, z + L + .16, .42, .62, .42, mat, skip="u"); s.box(X, y + .62, z + L + .16, .52, .1, .52, mat); s.lathe(X, y + .72, z + L + .16, [(.09, 0), (.07, .05), (.16, .16), (.17, .24), (.1, .36), (0, .4)], 10, mat)
            if rail:
                with s.props():
                    s.beam((X, y + H + .95, z + .05), (X, y + H + .95, z + landing), .04, .03, "iron"); s.beam((X, y + H + .95, z + landing), (X, y + 1.2, z + L + .02), .04, .03, "iron")
                    for i in range(int(L / .15) + 1):
                        a = .06 + i * .15; b = H + .12 if a <= landing else H + .12 + (.3 - H - .12) * (a - landing) / (L + .05 - landing); c = H + .95 if a <= landing else H + .95 + (1.2 - H - .95) * (a - landing) / (L + .02 - landing)
                        s.tube((X, y + b, z + a), (X, y + c, z + a), .012, seg=4, mat="iron", caps="", smooth=False)
            s.block(X, z + (L + .4) / 2, .3, L + .4, h=1.1)
    return y + H


def door_case(s, x, y, w=1.15, kind="door-black", pediment=True, mat="ashlar"):
    """A front door with a stone case round it. y = the doorstep."""
    h = w / .531; s.picture(f"pic:{kind}", x, y, .06, w, h)
    for k in (-1, 1):
        X = x + k * (w / 2 + .17); s.box(X, y, .08, .32, .3, .28, mat, skip="b"); s.box(X, y + .3, .07, .26, h - .3, .22, mat, skip="b"); s.box(X, y + h - .02, .09, .36, .16, .3, mat, skip="b")
    s.box(x, y + h + .13, .1, w + .78, .26, .32, mat, skip="b"); s.box(x, y + h + .39, .16, w + 1.0, .1, .44, mat, skip="b")
    if pediment:
        W = w / 2 + .5; y1 = y + h + .49; r = .42
        s.face([(x - W, y1, .3), (x + W, y1, .3), (x, y1 + r, .3)], mat)
        for k in (-1, 1): s.beam((x + k * (W + .04), y1 + .02, .2), (x, y1 + r + .05, .2), .42, .1, mat)
    return y + h


def terrace(s, x0, x1, z, d, H, mat="stock", parapet=.55, pitch=32, chimneys=(), party=(), roof_mat="slate", h=9, block=True, sides="LR", smoke=(), over=.0, back=None):
    """The body of a row of houses: side walls, cornice, parapet, low slate roof, chimney stacks on the party walls. The front wall is yours to fill (facade())."""
    w = x1 - x0; m = (x0 + x1) / 2; b = z - d
    if "L" in sides: s.quad((x0, 0, b), (x0, 0, z), (x0, H, z), (x0, H, b), mat)
    if "R" in sides: s.quad((x1, 0, z), (x1, 0, b), (x1, H, b), (x1, H, z), mat)
    if back: s.quad((x1, 0, b), (x0, 0, b), (x0, H, b), (x1, H, b), back)
    with s.at(0, 0, z): cornice(s, x0 - .02, x1 + .02, H - .3, .3)
    s.box(m, H - .04, z - .14, w, parapet, .28, mat, skip="u"); s.box(m, H - .04 + parapet, z - .14, w + .06, .1, .38, "ashlar")
    t = math.tan(math.radians(pitch)); R = d / 2 * t; y0 = H + .1
    for sg in (1, -1):
        f = lambda u, v, sg=sg: (m + (u - .5) * w * sg, y0 + R * v - .05 * math.sin(math.pi * u) + .02 * math.sin(u * w * 1.7), b + d / 2 + sg * (d / 2 - .2) * (1 - v)); s.grid(f, max(3, int(w / 1.2)), 3, roof_mat, smooth=False)
    for x in (x0, x1):
        k = 1 if x == x1 else -1; tri = [(x, H, z), (x, H, b), (x, y0 + R, b + d / 2)]; s.face(tri if k > 0 else [tri[1], tri[0], tri[2]], mat)
    for p in (*party, x0 + .12, x1 - .12):
        for sg in (1, -1): s.beam((p, y0 + .1, b + d / 2 + sg * (d / 2 - .1)), (p, y0 + R + .12, b + d / 2), .24, .2, "ashlar")
    for c in chimneys: chimney(s, c, y0 + R * .55, b + d / 2 + .1, 1.9, 1.3, .62, mat, smoke=c in smoke, pots=4, snow=False)
    if block: s.block(m, z - d / 2, w, d, h=h)
    return y0 + R


def awning(s, x0, x1, y, drop=.62, out=1.35, n=12, colors=("red", "linen"), torn=(), z=.06, scallop=.26):
    """A striped shop blind on iron arms. torn = stripes with a rip in them."""
    w = (x1 - x0) / n; r = s.rng
    for i in range(n):
        a, b = x0 + i * w, x0 + (i + 1) * w; m = colors[i % len(colors)]; sag = lambda v: -.07 * math.sin(math.pi * v)
        for j in range(4):
            v0, v1 = j / 4, (j + 1) / 4
            if i in torn and j == 2: continue
            P = lambda x, v: (x, y - drop * v + sag(v), z + out * v)
            c1, c0 = (.35 * math.sin(math.pi * q) for q in (v1, v0)); s.face([P(a, v1), P(b, v1), P(b, v0), P(a, v0)], m + "~wind", col=[c1, c1, c0, c0]); s.face([P(b, v1), P(a, v1), P(a, v0), P(b, v0)], m + "~wind", col=[c1, c1, c0, c0])
        yb = y - drop; zb = z + out; L = scallop * r.uniform(.8, 1.1) * (.45 if i in torn else 1); q = [(a, yb, zb), (a, yb - L * .55, zb + .01), (a + w * .25, yb - L * .92, zb + .015), ((a + b) / 2, yb - L, zb + .02), (b - w * .25, yb - L * .92, zb + .015), (b, yb - L * .55, zb + .01), (b, yb, zb)]
        c = [0, .45, .8, .9, .8, .45, 0]; s.face(q, m + "~wind", col=c); s.face(q[::-1], m + "~wind", col=c[::-1])
    with s.props():
        for x in (x0 + .04, x1 - .04): s.beam((x, y - drop - .02, z), (x, y - drop - .03, z + out), .03, .03, "iron"); s.beam((x, y - .02, z), (x, y - drop - .02, z + out), .03, .03, "iron")
        s.tube((x0, y - drop - .01, z + out), (x1, y - drop - .01, z + out), .022, seg=6, mat="iron")


def shopfront(s, x0, x1, H=3.2, mat="green", panes=(), door=None, fascia="oak", stall=.62, exit=None, stand=1.2, lit=True, power=18, group=None):
    """Wooden shop front between x0 and x1. panes = [(from, to, picture, ...)]; door = (x, kind, w)."""
    s.box((x0 + x1) / 2, H - .52, .16, x1 - x0, .46, .3, fascia, skip="b"); s.box((x0 + x1) / 2, H - .06, .24, x1 - x0 + .16, .12, .46, mat, skip="b")
    for x in (x0, x1): s.box(x, 0, .12, .3, H - .06, .26, mat, skip="b"); s.box(x, H - .62, .2, .36, .56, .4, mat, skip="b"); s.box(x, 0, .16, .38, .3, .34, mat, skip="b")
    for a, b, pic in panes:
        s.box((a + b) / 2, 0, .06, b - a, stall, .18, mat, skip="b"); n = max(1, round((b - a) / .8))
        for i in range(n): u = a + (b - a) * (i + .5) / n; s.box(u, .12, .16, (b - a) / n - .16, stall - .24, .03, mat, skip="b")
        s.box((a + b) / 2, stall, .12, b - a, .08, .3, mat, skip="b"); s.picture(f"pic:{pic}", (a + b) / 2, stall + .08, .08, b - a - .06, H - .52 - stall - .08)
        if lit: s.lamp((a + b) / 2, 1.7, .45, WARM, power * (b - a) * 1.8, kind="area", area=(b - a - .2, 1.6), aim=(0, -.4, 1), group=group)
    if door:
        x, kind, w = door; h = H - .56; s.picture(f"pic:{kind}", x, .02, .05, w, h)
        for k in (-1, 1): s.box(x + k * (w / 2 + .05), 0, .1, .12, H - .5, .2, mat, skip="b")
        s.box(x, 0, .3, w + .2, .1, .5, "ashlar")
        if exit: s.exit(exit, (x, stand), (x, 1.5, .1))


def pillar_box(s, x, z, ry=0):
    with s.at(x, 0, z, ry), s.props():
        s.lathe(0, 0, 0, [(.24, 0), (.24, .12), (.21, .14), (.21, 1.28), (.25, 1.32), (.25, 1.4), (.18, 1.48), (.05, 1.54), (0, 1.56)], 14, "red"); s.box(0, 1.1, .2, .22, .045, .05, "ink"); s.box(0, .8, .205, .17, .13, .02, "cream"); s.box(0, 0, 0, .56, .05, .56, "soot")
    s.round(x, z, .26, 1.5)


def bollard(s, x, z, h=.85):
    with s.props(): s.lathe(x, 0, z, [(.13, 0), (.13, .08), (.085, .14), (.075, h - .2), (.1, h - .17), (.1, h - .13), (.07, h - .1), (.08, h - .04), (0, h)], 8, "iron")
    s.round(x, z, .13, h)


def kerb(s, a, b, y=.13, w=.24, mat="ashlar~wet", side=1):
    """A line of kerbstones; the road is on the left of the walk from a to b when side is 1."""
    ax, az = a; bx, bz = b; L = math.hypot(bx - ax, bz - az); ry = -math.degrees(math.atan2(bz - az, bx - ax)); n = max(1, round(L / 1.15))
    with s.at((ax + bx) / 2, 0, (az + bz) / 2, ry):
        for i in range(n):
            t = s.rng.uniform(-.006, .008); s.box(-L / 2 + (i + .5) * L / n, -.05, side * -w / 2, L / n - .012, y + .055 + t, w, mat, skip="u")


def edge(s, x, z0, z1, y=.13, w=.16, mat="ashlar~wet"):
    """Kerbstones along z where a pavement stops at an alley."""
    n = max(1, round((z1 - z0) / 1.1))
    for i in range(n): s.box(x, -.05, z0 + (i + .5) * (z1 - z0) / n, w, y + .055, (z1 - z0) / n - .012, mat, skip="u")


def mist_row(s, x0, x1, z, H=9, ry=0, lit=.35, mat="stock", floors=3, bay=2.3, chimneys=True, door_every=3):
    """Houses far off in the fog: a flat front with windows, enough to be a silhouette."""
    m, w = (x0 + x1) / 2, x1 - x0; r = s.rng
    with s.at(m, 0, z, ry):
        s.quad((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, H, 0), (-w / 2, H, 0), mat); s.box(0, H - .1, .1, w, .3, .4, "ashlar", skip="b"); n = int(w / bay); fh = H / floors
        s.face([(-w / 2, H, 0), (w / 2, H, 0), (w / 2, H + 2.2, -3.6), (-w / 2, H + 2.2, -3.6)], "slate")
        for i in range(n):
            x = -w / 2 + (i + .5) * w / n
            for f in range(floors):
                if f == 0 and i % door_every == 1: s.picture("pic:door-black", x, .1, .04, 1.15, 2.17); continue
                on = r.random() < lit; h = 1.85 if f < 2 else 1.5; s.picture(f"pic:{'sash-lit' if on else 'sash-dark'}", x, f * fh + .75, .04, h * SASH, h)
        if chimneys:
            for i in range(max(2, int(w / 6.5)) + 1): chimney(s, -w / 2 + i * w / max(2, int(w / 6.5)), H + 1.2, -2.6, 1.8, 1.3, .6, mat, smoke=i % 2 == 0, pots=4, snow=False)


def sooty(s, W, y0, y1, holes=(), soot=lambda x, y: 0, a="brick", b="sootbrick", c="charred", step=.32, z=0., thick=.36, reveal="charred"):
    """A wall in its own frame facing +z, with holes (x0, y0, x1, y1) and soot painted over the bricks (0 clean, .5 black)."""
    us = sorted({-W / 2, W / 2, *[h[0] for h in holes], *[h[2] for h in holes]}); vs = sorted({y0, y1, *[h[1] for h in holes], *[h[3] for h in holes]}); mat = f"mix:{a}|{b}|{c}|w"
    for x0, x1 in zip(us, us[1:]):
        for v0, v1 in zip(vs, vs[1:]):
            if any(h[0] < (x0 + x1) / 2 < h[2] and h[1] < (v0 + v1) / 2 < h[3] for h in holes): continue
            nx, ny = max(1, round((x1 - x0) / step)), max(1, round((v1 - v0) / step)); X = lambda u, x0=x0, x1=x1: x0 + (x1 - x0) * u; Y_ = lambda v, v0=v0, v1=v1: v0 + (v1 - v0) * v
            s.grid(lambda u, v, X=X, Y_=Y_: (X(u), Y_(v), z), nx, ny, mat, uv=lambda u, v, X=X, Y_=Y_: (X(u), Y_(v)), smooth=False, col=lambda u, v, X=X, Y_=Y_: soot(X(u), Y_(v)))
            s.quad((x1, v0, z - thick), (x0, v0, z - thick), (x0, v1, z - thick), (x1, v1, z - thick), "charred")
    for x0, v0, x1, v1 in holes:
        for q in ([(x0, v0), (x0, v1)], [(x1, v1), (x1, v0)], [(x0, v1), (x1, v1)], [(x1, v0), (x0, v0)]):
            (a0, b0), (a1, b1) = q; s.face([(a0, b0, z), (a0, b0, z - thick), (a1, b1, z - thick), (a1, b1, z)], reveal)


def street_row(s, w, H=8.6, mat="brick", floors=3, bay=2.35, lit=.3, doors=(1,), rail=True, area=1.25, y=.13, chims=2, power=13, base=.75, lights=None):
    """A plain row of houses in its own frame, front at z=0: sash windows with sills and lintels, doors on two steps, railings. lights = which windows are lit, or a chance."""
    r = s.rng; n = max(1, round(w / bay)); fh = (H - .5) / floors; s.quad((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, H, 0), (-w / 2, H, 0), mat); terrace(s, -w / 2, w / 2, 0, 8, H, mat, chimneys=[-w / 2 + (i + .5) * w / chims for i in range(chims)], smoke=[-w / 2 + .5 * w / chims], block=False)
    band(s, -w / 2, w / 2, fh + .28, .2, .1); quoins(s, -w / 2, y, H - .4, -1); quoins(s, w / 2, y, H - .4, 1); k = 0; gaps = []
    for i in range(n):
        x = -w / 2 + (i + .5) * w / n
        for f in range(floors):
            if f == 0 and i in doors:
                door_case(s, x, y + .2, 1.1, pediment=False); s.box(x, 0, .5, 1.6, y + .2, 1.0, "ashlar~wet", skip="u"); s.box(x, 0, 1.15, 1.6, y + .08, .4, "ashlar~wet", skip="u"); gaps.append(x); continue
            on = (k in lights) if lights is not None else r.random() < lit; k += 1; h = (1.9, 1.85, 1.45, 1.3)[f]; sash(s, x, f * fh + (base if f == 0 else .62), h, on, power=power)
    if rail:
        edges = [-w / 2] + [e for g in gaps for e in (g - .85, g + .85)] + [w / 2]
        for a, b in zip(edges[::2], edges[1::2]):
            if b - a > .5: railings(s, (a, area), (b, area), y=y, block=False)
        for g in gaps:
            for k in (-.85, .85): railings(s, (g + k, .1), (g + k, area), y=y, block=False, plinth=0)
    s.block(0, -4 + (area + .1 if rail else 0) / 2, w, 8 + (area + .1 if rail else 0), h=9)
