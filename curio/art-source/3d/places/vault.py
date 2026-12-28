"""The vault in the basement: a round door with two dials, a cage behind it, and at the very back one small steel box."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bombay import *

s = Set("vault", 97); W, D, H, CEIL = 9.4, 6.8, 3.4, 3.1; s.probe_step = .8
s.group("lamps", BULB, 1.0, .03); s.group("inside", BULB, 1.0, .05); s.group("alarm", RED, 0, .3)
R, CY, HW = 1.17, 1.2, 1.24
shell(s, W, D, H, "steelplate", "concrete~wet", "concrete", skirt=False, reveal=.7, reveal_mat="iron", holes={"back": [(-HW, 0, HW, 2.46)]})
s.data["blocks"].pop(0); B = -D / 2
for k in (-1, 1): s.block(k * (W / 4 + HW / 2), B - .3, W / 2 - HW, .65)
def ring(z, face):                                  # the steel round the round hole, seen from both sides
    n = 40; P = [(math.cos(i / n * math.tau), math.sin(i / n * math.tau)) for i in range(n + 1)]
    def out(c, k): t = min(HW / max(abs(c), 1e-6), ((2.46 - CY) if k > 0 else CY) / max(abs(k), 1e-6)); return c * t, CY + k * t
    for (c0, k0), (c1, k1) in zip(P, P[1:]):
        q = [(c0 * R * .97, CY + k0 * R * .97, z), (*out(c0, k0), z), (*out(c1, k1), z), (c1 * R * .97, CY + k1 * R * .97, z)]; s.face(q if face > 0 else q[::-1], "steel")
ring(B - .02, 1); ring(B - .66, -1)
n = 40
for i in range(n):
    a, b = i / n * math.tau, (i + 1) / n * math.tau; r = R * .97
    s.face([(math.cos(a) * r, CY + math.sin(a) * r, B - .66), (math.cos(b) * r, CY + math.sin(b) * r, B - .66), (math.cos(b) * r, CY + math.sin(b) * r, B - .02), (math.cos(a) * r, CY + math.sin(a) * r, B - .02)][::-1], "pewter")
s.box(0, 0, B - .34, 1.0, .06, .72, "steelplate", skip="b")
with s.mover("vault", 1.08, 0, B + .05, 0, w=2.3, ghost=True, open=105):
    with s.at(-1.08, 0, 0):
        s.picture("pic:vault-door", 0, CY - 1.24, .15, 2.45, 2.48)
        for i in range(32):
            a, b = i / 32 * math.tau, (i + 1) / 32 * math.tau; q = 1.14; s.face([(math.cos(a) * q, CY + math.sin(a) * q, -.12), (math.cos(b) * q, CY + math.sin(b) * q, -.12), (math.cos(b) * q, CY + math.sin(b) * q, .148), (math.cos(a) * q, CY + math.sin(a) * q, .148)][::-1], "steel"); s.face([(0, CY, -.12), (math.cos(b) * q, CY + math.sin(b) * q, -.12), (math.cos(a) * q, CY + math.sin(a) * q, -.12)], "pewter")
        with s.props():
            for i in range(8): a = i / 8 * math.tau; s.tube((math.cos(a) * .7, CY + math.sin(a) * .7, -.17), (math.cos(a) * 1.1, CY + math.sin(a) * 1.1, -.17), .04, seg=8, mat="silver")
s.block(0, B + .1, 2.4, .5, h=1.0); s.lintel(0, B - .34, 2.5, .72, 2.1)
s.spot("dials", (-.2, B + 1.5), (-.2, 1.5, B + .2)); s.spot("lever", (-.2, B + 1.5), (0, 1.0, B + .2))
with on_wall(s, W, D, "back"):
    for x in (-3.0, 3.0): cage(s, x, 2.75, .02, "lamps", 190); pipe(s, [(x * 1.25, 0, .12), (x * 1.25, 3.3, .12)], .06, "copper")
with on_wall(s, W, D, "left"):
    for x in (-1.75, 0, 1.75): s.picture("pic:deposit", x, .35, .3, 1.7, 1.285); s.picture("pic:deposit", x, 1.64, .3, 1.7, 1.285); s.box(x, .3, .15, 1.72, 2.66, .29, "pewter", skip="fb")
    s.box(0, 0, .16, 5.3, .35, .34, "iron", skip="b"); s.block(0, .15, 5.4, .4)
with on_wall(s, W, D, "right"):
    with s.at(-.5, 0, .5): h = desk(s, 0, 0, 1.8, .8, .78, 0, mat="walnut") or .78
    with s.at(-.5, .78, .5):
        sheet(s, "flat-ledger", -.1, .006, .08, .62, .44, 3); papers(s, .55, .004, 0, 3, 14)
        with s.props(): s.lathe(-.68, 0, -.15, [(.1, 0), (.11, .02), (.02, .05), (.018, .36), (.03, .38)], 12, "brass"); s.lathe(-.68, .36, -.15, [(.15, 0), (.06, .12), (.03, .15)], 14, "green"); s.lathe(.4, 0, -.22, [(.04, 0), (.045, .1), (0, .1)], 9, "maroon")
        s.lamp(-.68, .34, -.12, BULB, 40, .08, group="lamps", glow=.8)
    s.spot("ledger", (-.5, 1.5), (-.55, .9, .55)); chair(s, .8, 1.3, 215, "walnut"); s.picture("pic:frame-modern", 2.0, 1.4, .05, 1.0, .886); cage(s, 1.9, 2.8, .02, "lamps", 130)
with on_wall(s, W, D, "front"):
    s.box(-2.2, 0, .04, 1.25, 2.3, .08, "timber"); s.box(-2.2, 0, .02, 1.5, 2.42, .06, "iron"); s.exit("up", (-2.2, 1.1), (-2.2, 1.3, .1)); cage(s, 0, 2.8, .02, "lamps", 170); pipe(s, [(-4.6, 2.9, .12), (-.9, 2.9, .12), (-.9, .2, .12)], .06, "ironwork")
for x, z, r in ((3.9, 2.6, 8), (3.2, 2.85, -14)): s.crate(x, z, .62, .5, .55, ry=r, mat="floor")
# behind the door: the cage and the box
IW, I0, I1 = 5.0, B - .7, B - 7.0
s.quad((-IW / 2, 0, I0), (IW / 2, 0, I0), (IW / 2, 0, I1), (-IW / 2, 0, I1), "steelplate"); s.quad((-IW / 2, H, I1), (IW / 2, H, I1), (IW / 2, H, I0), (-IW / 2, H, I0), "concrete")
s.wall((-IW / 2, I1), (IW / 2, I1), 0, H, "steelplate"); s.wall((-IW / 2, I0), (-IW / 2, I1), 0, H, "steelplate"); s.wall((IW / 2, I1), (IW / 2, I0), 0, H, "steelplate"); s.wall((IW / 2, I0), (-IW / 2, I0), 0, H, "steelplate", holes=[(IW / 2 - HW, 0, IW / 2 + HW, 2.46)])
for x0, z0, w, d in ((-IW / 2 - .1, (I0 + I1) / 2, .3, 6.6), (IW / 2 + .1, (I0 + I1) / 2, .3, 6.6), (0, I1 - .1, IW, .3)): s.block(x0, z0, w, d)
for k in (-1, 1):
    with s.at(k * IW / 2, 0, (I0 + I1) / 2, -90 * k):
        for x in (-2.3, -.6, 1.1): s.picture("pic:deposit", x, .3, .3, 1.68, 1.27); s.picture("pic:deposit", x, 1.57, .3, 1.68, 1.27); s.box(x, .26, .15, 1.7, 2.6, .29, "pewter", skip="fb")
        s.block(-.6, .15, 5.2, .4)
GZ = I0 - 2.2                                       # the cage: bars from wall to wall, a gate in the middle
with s.props():
    for y in (.04, 1.15, 2.6): s.beam((-IW / 2 + .3, y, GZ), (-.62, y, GZ), .05, .06, "iron"); s.beam((.62, y, GZ), (IW / 2 - .3, y, GZ), .05, .06, "iron")
    s.beam((-.62, 2.6, GZ), (.62, 2.6, GZ), .05, .06, "iron")
    for i in range(11):
        for k in (-1, 1): x = k * (.62 + i * .155); s.tube((x, 0, GZ), (x, 2.65, GZ), .022, seg=7, mat="steel", caps="")
for k in (-1, 1): s.block(k * 1.4, GZ, 1.6, .14)
s.block(0, GZ, 1.2, .14, h=1.0)
with s.mover("cage", -.6, 0, GZ, 0, w=1.2), s.props():
    for y in (.06, 1.15, 2.5): s.beam((0, y, 0), (1.18, y, 0), .05, .06, "iron")
    for i in range(8): s.tube((.03 + i * .16, .05, 0), (.03 + i * .16, 2.52, 0), .022, seg=7, mat="steel", caps="")
    s.box(1.0, .98, .02, .3, .36, .09, "brass"); s.lathe(1.0, 1.24, .07, [(0, 0), (.05, .01), (.0, .02)], 10, "iron")
s.spot("cage", (0, GZ + 1.05), (.35, 1.2, GZ + .05)); s.spot("latch", (.1, GZ + .95), (.4, .85, GZ + .05))
with s.at(0, 0, I1 + .95):
    s.box(0, 0, 0, 1.3, .8, .7, "concrete", skip="u"); s.box(0, .8, 0, 1.4, .06, .8, "steelplate"); s.block(0, 0, 1.4, .8, h=1)
    s.box(0, .86, 0, .74, .6, .5, "pewter", skip="fut")
    with s.mover("lid", -.37, .86, .25, 0, w=.74, ghost=True, open=-150): s.picture("pic:strongbox", .37, 0, .012, .74, .664); s.box(.37, .01, -.01, .73, .64, .04, "steel", skip="f")
    s.box(0, 1.46, 0, .76, .05, .52, "steel"); s.quad((-.35, .87, -.23), (.35, .87, -.23), (.35, 1.46, -.23), (-.35, 1.46, -.23), "iron")
    with s.props(): s.box(0, .87, -.02, .5, .05, .3, "maroon"); s.box(.02, .92, -.02, .34, .03, .24, "paper")
    s.spot("box", (0, 1.15), (0, 1.2, .28)); s.spot("lid", (.05, 1.15), (0, 1.48, .1))
for z in (I0 - 1.1, I1 + 1.4): bulb(s, 0, 2.7, z, "inside", 230, 1.2, .6)
s.lamp(0, 3.1, .5, RED, 130, .4, group="alarm"); s.lamp(0, 3.0, I0 - 3.6, RED, 60, .3, group="alarm")
s.data["bounds"] = [(-W / 2 + .02, D / 2 - .02), (W / 2 - .02, D / 2 - .02), (W / 2 - .02, B + .02), (.72, B + .02), (.72, I0 - .02), (IW / 2 - .02, I0 - .02), (IW / 2 - .02, I1 + .02), (-IW / 2 + .02, I1 + .02), (-IW / 2 + .02, I0 - .02), (-.72, I0 - .02), (-.72, B + .02), (-W / 2 + .02, B + .02)]
s.person("nani", 1.9, -1.2, (0, -4), talk=(1.2, -.5)); s.person("bunty", -2.2, -1.5, (0, -4), talk=(-1.5, -.8), pose="lean"); s.person("nani-in", 1.35, GZ - .9, (0, I1), talk=(.7, GZ - 1.2)); s.person("bunty-in", -1.4, I1 + 1.7, (0, I1 + .9), talk=(-.8, I1 + 2.2)); s.person("guard", 0, 5, (0, 0))
s.start("start", -1.6, 1.9, (.3, -3)); s.start("inside", 0, I0 - .9, (0, I1)); s.fx("dust", 0, 0, 0); s.data["wet"] = .5; s.data["camera"] = {"dist": 2.7, "fov": 54, "pitch": .16}

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; fast = "fast" in a
    build(s, 1024 if fast else 1536, 24 if fast else 128, sky=(.3, .4, .7), sky_power=.02, bounces=5, weights=lambda c, m: .5 if c.y > CEIL else 1)
