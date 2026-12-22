"""The detective: long belted coat, flat cap, scarf, tall boots. Numbers are read off sheets/detective.png."""
import sys
from pathlib import Path
import numpy as np
HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
from sculpt import *

CX, SZ, FOOT = 260, 770, 837
sh = Sheet(HERE / "sheets/detective.png", front=CX, side=SZ, back=1270.5, foot=FOOT, top=16, height=1.74, side_split=(560, 980))
H = lambda y: FOOT - y            # sheet row -> height
F = lambda x: SZ - x              # side-view column -> forward

rig = Rig()
rig.add("root", None, (0, 0, 0)).add("hips", "root", (0, H(415), F(768))).add("spine", "hips", (0, H(328), F(758)))
rig.add("chest", "spine", (0, H(255), F(764))).add("neck", "chest", (0, H(165), F(772))).add("head", "neck", (0, H(126), F(766)))
for side, s in (("L", 1), ("R", -1)):
    rig.add("shoulder" + side, "chest", (s * 26, H(188), F(776))).add("upperArm" + side, "shoulder" + side, (s * 78, H(203), F(781)))
    rig.add("foreArm" + side, "upperArm" + side, (s * 115, H(304), F(780))).add("hand" + side, "foreArm" + side, (s * 156, H(420), F(752)))
    rig.add("fingers" + side, "hand" + side, (s * 165, H(460), F(745)))
    rig.add("thigh" + side, "hips", (s * 31, H(418), F(772))).add("shin" + side, "thigh" + side, (s * 60, H(604), F(774)))
    rig.add("foot" + side, "shin" + side, (s * 69, H(795), F(784))).add("toe" + side, "foot" + side, (s * 84, H(824), F(714)))

# ---------------------------------------------------------------- coat
def body_weights(y):
    """hips -> spine -> chest -> neck, by height (sheet rows)."""
    hips = smooth(312, 345, y); chest = 1 - smooth(228, 300, y); neck = (1 - smooth(156, 176, y)) * 0.5
    spine = np.clip(1 - hips - chest, 0, 1)
    return hips, spine, chest - np.minimum(neck, chest), neck

W_TOP = [(156, 47), (162, 58), (168, 67), (174, 74), (181, 77.5), (190, 77.5), (205, 76.5), (225, 75), (245, 73), (265, 70), (282, 68.5), (294, 68.5), (302, 65), (315, 62.5), (326, 64)]
FR = [(156, 745), (164, 733), (172, 725), (182, 716), (195, 710), (215, 706), (240, 703), (270, 699), (294, 698), (304, 701), (326, 701)]
BK = [(156, 801), (164, 806), (172, 811), (182, 816), (195, 820), (215, 823), (240, 822.5), (270, 819), (294, 815.5), (304, 812), (326, 812.5)]
rows = [156, 159, 163, 168, 174, 181, 190, 202, 216, 232, 248, 264, 278, 288, 296, 303, 311, 320, 328, 336, 350, 368, 388, 410, 434, 460, 488, 516, 544, 570, 592, 606]
S = 40
st = []
for y in rows:
    if y <= 326:
        w, f, b = table(W_TOP, y), table(FR, y), table(BK, y); n = 2.55
    else:
        l, r = sh.run("front", y, CX, lo=CX - 126, hi=CX + 126)
        w = min((r - l) / 2, 126); sl, srr = sh.run("side", y, 770)
        # Rows near the hem curve away at the sides: keep growing instead.
        if y > 575: w = 121 + (y - 575) * 0.05
        f = sl; b = min(srr, table([(326, 813), (420, 843), (606, 854)], y)); n = 2.25
        if y > 590: f, b = 667.5, 853
    st.append(dict(y=H(y), w=float(w), z=F((f + b) / 2), d=float((b - f) / 2), n=n))
coat = tube("coat", st, S)
ang = ring_angles(S)
yy = np.array(rows, float)[:, None]
# Soft folds that deepen towards the hem, and a hem that dips at the front and back as it is painted.
c = coat.P.mean(1, keepdims=True)
fold = 0.022 * np.sin(ang * 7 + 0.6) * smooth(335, 560, yy) + 0.012 * np.sin(ang * 13 + 2) * smooth(400, 606, yy) + 0.02 * np.sin(ang * 15) * np.exp(-((yy - 294) / 9) ** 2) + 0.02 * np.sin(ang * 15 + 1) * np.exp(-((yy - 334) / 9) ** 2)
coat.P[..., [0, 2]] = c[..., [0, 2]] + (coat.P[..., [0, 2]] - c[..., [0, 2]]) * (1 + fold[..., None])
coat.P[..., 1] += np.where(yy > 560, (np.abs(np.sin(ang)) ** 2) * 13 * smooth(560, 606, yy), 0)

CH = [22, 68, 112, 158, 202, 248, 292, 338]        # chain directions, degrees from the back
hips, spine, chest, neck = body_weights(yy)
arm = smooth(58, 84, np.abs(coat.P[..., 0])) * (1 - smooth(176, 236, yy)) * 0.55
deg = np.degrees(ang)[None]
down = smooth(334, 372, yy)                          # how much the skirt has a life of its own
low = smooth(440, 520, yy)
bones = [("spine", spine), ("neck", neck), ("chest", chest * (1 - arm))]
for side, m in (("L", coat.P[..., 0] > 0), ("R", coat.P[..., 0] <= 0)): bones.append(("upperArm" + side, chest * arm * m))
split = smooth(415, 470, yy)
for k, a in enumerate(CH):
    # Shared between the two nearest chains; across the back vent and the front opening only while the coat is still closed there.
    prev, nxt = CH[k - 1] - (360 if k == 0 else 0), CH[(k + 1) % 8] + (360 if k == 7 else 0)
    d = (deg - a + 180) % 360 - 180
    w = np.where(d < 0, 1 + d / (a - prev), 1 - d / (nxt - a)); w = np.clip(w, 0, 1)
    bones += [(f"skirt{k}a", hips * down * (1 - low), w), (f"skirt{k}b", hips * down * low, w)]
fixed = []
for b in bones:
    if len(b) == 2: fixed.append(b); continue
    fixed.append((b[0], np.broadcast_to(b[1], (len(rows), S + 1)) * b[2]))
fixed.append(("hips", np.broadcast_to(hips * (1 - down), (len(rows), S + 1))))
# The vent: the first and last columns are the two sides of the opening at the back.
for i, (b, w) in enumerate(fixed):
    w = np.broadcast_to(w, (len(rows), S + 1)).copy()
    if b.startswith("skirt"):
        k = int(b[5]); mine, other = (0, 7) if k in (0, 7) else (None, None)
        if k == 0: w[:, 0] = lerp(w[:, 0], (hips * down * (low if b[6] == "b" else 1 - low))[:, 0], split[:, 0]); w[:, -1] *= 1 - split[:, 0]
        if k == 7: w[:, -1] = lerp(w[:, -1], (hips * down * (low if b[6] == "b" else 1 - low))[:, 0], split[:, 0]); w[:, 0] *= 1 - split[:, 0]
    fixed[i] = (b, w)
coat.bones = fixed
clean = sh.mirror(278, 160, 316, 268)
coat.paint = {"rgb": {"front": clean}, "views": ("front", "back", "side"), "side_swatch": ("front", 290, 420, 352, 560), "erode": 4, "sharp": 2.2,
              "gain": {"side": 0.9}}
for k, a in enumerate(CH):
    t = np.radians(a)
    ring = lambda y: st[int(np.argmin(np.abs(np.array(rows) - y)))]
    for tag, y, par in (("a", 336, "hips"), ("b", 478, f"skirt{k}a")):
        r = ring(y); rig.add(f"skirt{k}{tag}", par, (np.sin(t) * r["w"] * 0.95, H(y), r["z"] - np.cos(t) * r["d"] * 0.95))

belt_rows = [303, 305, 309, 316, 323, 327, 329]
bulge = [0.5, 3, 4, 4.2, 4, 3, 0.5]
belt = tube("belt", [dict(y=H(y), w=float(table(W_TOP, min(y, 326))) + g, z=F((table(FR, min(y, 326)) + table(BK, min(y, 326))) / 2), d=float((table(BK, min(y, 326)) - table(FR, min(y, 326))) / 2) + g, n=2.55) for y, g in zip(belt_rows, bulge)], S)
bw = body_weights(np.array(belt_rows, float)[:, None])
belt.bones = [("hips", bw[0]), ("spine", bw[1]), ("chest", bw[2])]
belt.paint = {"erode": 2, "sharp": 2}

# ---------------------------------------------------------------- arms (built on the character's left, shared with the right)
def scan(cx, cy, nx, ny, most):
    out = []
    for sgn in (1, -1):
        k = 0.0
        while k < most:
            x, y = cx + nx * k * sgn, cy + ny * k * sgn
            if sh.a[int(round(y)), int(round(x))] < 0.5: break
            k += 0.5
        out.append(k)
    return out
A0, A1 = np.array([338.0, 203.0]), np.array([409.0, 412.0])
axis = (A1 - A0) / np.linalg.norm(A1 - A0); nrm = np.array([axis[1], -axis[0]])       # outwards
arm_st = []
L = np.linalg.norm(A1 - A0)
for t in [0.0, .07, .15, .24, .33, .42, .48, .54, .62, .70, .78, .84, .86, .90, .95, 1.0, 1.035]:
    p = A0 + axis * L * t
    o, i = scan(p[0], p[1], nrm[0], nrm[1], 40)
    if t < 0.36: i = min(i, lerp(25, 28, t / .36)); o = min(o, 30)
    cpt = p + nrm * (o - i) / 2; w = (o + i) / 2 - 0.5
    zz = F(table([(200, 782), (300, 780), (360, 772), (420, 758)], cpt[1]))
    arm_st.append([cpt[0] - CX, H(cpt[1]), zz, w, w * 1.0])
top = arm_st[0]
cap = [[top[0] - 17, top[1] + 21, top[2], 3, 3], [top[0] - 14.5, top[1] + 19.5, top[2], 13, 15], [top[0] - 9, top[1] + 14, top[2], 21, 23], [top[0] - 4, top[1] + 7, top[2], 25, 26]]
last = arm_st[-1]
lip = [[last[0] - 1, last[1] + 3, last[2], last[3] * .72, last[4] * .72], [last[0] - 4, last[1] + 14, last[2] - 2, last[3] * .55, last[4] * .6]]
arm_all = cap + arm_st + lip
sleeve = limb("sleeve", arm_all, 20)
ya = FOOT - np.array([a[1] for a in arm_all])[:, None]
up = 1 - smooth(278, 330, ya); inn = (1 - smooth(182, 226, ya)) * 0.6
sleeve.bones = [("chest", inn), ("upperArmL", np.clip(up - inn, 0, 1)), ("foreArmL", 1 - up)]
sleeve.paint = {"erode": 4, "sharp": 2}

def finger(name, x, y, z, length, r, lean, zlean, bone, n=6):
    pts = []
    for t in (0, .3, .55, .8, .95, 1.0):
        rr = r * (1.05 - 0.28 * t) if t < .9 else r * (.6 if t < 1 else .04)
        pts.append([x + lean * t - 3.2 * t * t, H(y + length * t), z + zlean * t, rr * .92, rr])
    p = limb(name, pts, 8); p.bones = [(bone, np.ones((len(pts), 1)))]; return p
SKIN = {"swatch": ("side", 733, 436, 756, 458)}
palm = limb("palm", [[151, H(404), F(757), 9, 13], [155, H(416), F(754), 10, 15], [158.5, H(428), F(749), 10.5, 18], [162, H(440), F(746), 10.5, 20.5], [165, H(452), F(744.5), 9.5, 21], [167.5, H(461), F(744), 8, 20], [168.5, H(466), F(744), 4, 15]], 12)
yp = FOOT - np.array([404, 416, 428, 440, 452, 461, 466], float)[:, None] * 0 + 0
palm.bones = [("foreArmL", np.array([.8, .5, .1, 0, 0, 0, 0])[:, None]), ("handL", np.array([.2, .5, .9, 1, .85, .6, .5])[:, None]), ("fingersL", np.array([0, 0, 0, 0, .15, .4, .5])[:, None])]
hand = [palm,
        finger("f1", 167, 458, F(729.5), 37, 5.0, 4, 3, "fingersL"), finger("f2", 168, 460, F(739), 43, 5.2, 4.5, 1, "fingersL"),
        finger("f3", 167.5, 459, F(748.5), 39, 5.0, 4, -1, "fingersL"), finger("f4", 166, 456, F(757.5), 31, 4.5, 3, -3, "fingersL"),
        finger("thumb", 158, 432, F(735), 42, 5.6, -4, 9, "handL")]
for p in hand: p.paint = SKIN; p.texel = .8

# ---------------------------------------------------------------- legs and boots
legrows = [418, 450, 490, 530, 570, 604, 622, 638, 652, 664, 674, 682, 690]
ls = []
for y in legrows:
    if y < 612:
        x = table([(418, 33), (604, 62)], y); w = table([(418, 36), (500, 33), (604, 29)], y); f, b = 770 - table([(418, 40), (604, 33)], y), 770 + table([(418, 44), (604, 40)], y)
    elif y < 686:
        l, r = sh.run("front", y, 325); x = (l + r) / 2 - CX; w = (r - l) / 2 - .5
        f, b = table([(612, 742), (650, 750), (668, 747), (682, 755)], y), sh.run("side", y, 790)[1]
    else: x, w, f, b = 67, 21, 760, 811
    ls.append([float(x), H(y), F((f + b) / 2), float(w), float((b - f) / 2)])
leg = limb("trouser", ls, 16)
yl = np.array(legrows, float)[:, None]
hipw = (1 - smooth(405, 470, yl)) * .5; knee = smooth(575, 632, yl)
leg.bones = [("hips", hipw), ("thighL", np.clip(1 - hipw - knee, 0, 1)), ("shinL", knee)]
leg.paint = {"erode": 3, "sharp": 2}
br = [682, 684, 696, 712, 728, 744, 760, 772, 784, 796]
bs = []
for y in br:
    l, r = sh.run("front", min(y, 776), 330); r = min(r, 354 + max(0, y - 770) * .3)
    f, b = table([(684, 754), (700, 757), (740, 758), (760, 757), (775, 752), (796, 748)], y), table([(684, 816), (700, 814), (740, 809), (760, 812), (775, 815), (796, 816)], y)
    k = .8 if y == 682 else 1
    bs.append([(l + r) / 2 - CX, H(y), F((f + b) / 2), (r - l) / 2 * k, (b - f) / 2 * k])
shaft = limb("bootShaft", bs, 16)
yb = np.array(br, float)[:, None]
fo = smooth(768, 800, yb); shaft.bones = [("shinL", 1 - fo), ("footL", fo)]
shaft.paint = {"erode": 3, "sharp": 2}

def foot(rows, heel, toe, sole=836, S=18):
    """rows: (side-view column, top row, half width); laid along the line from heel to toe (x, z)."""
    heel, toe = np.array(heel, float), np.array(toe, float)
    d = toe - heel; d /= np.linalg.norm(d); e = np.array([d[1], -d[0]])     # towards +X
    out = []
    for x, top, hw in rows:
        z = F(x); along = (z - heel[1]) / d[1]; c = heel + d * along
        t = np.linspace(0, TAU, S + 1); s_, c_ = np.sin(t), np.cos(t)
        n_up, n_dn = 2.3, 4.5
        n = np.where(c_ > 0, n_dn, n_up)            # start underneath
        a = np.sign(s_) * np.abs(s_) ** (2 / n); b = -np.sign(c_) * np.abs(c_) ** (2 / n)
        mid, half = (sole + top) / 2, (sole - top) / 2
        y = H(mid) + b * half; wide = hw * np.where(b < -.55, 1.04, 1)
        out.append(np.stack([c[0] + e[0] * a * wide, y, c[1] + e[1] * a * wide], -1))
    return np.array(out)
FT = [(818, 822, 3), (817, 806, 12), (814, 791, 18), (806, 780, 22), (792, 771, 24), (775, 768, 25), (758, 770, 25.5), (744, 775.5, 26.5), (730, 782, 28.5), (716, 786, 30), (704, 790.5, 30), (695, 797, 27.5), (688.5, 805, 22), (684.5, 813, 14), (683, 821, 4)]
shoe = Part("foot", foot(FT, (65, F(812)), (92, F(690))), True)
zf = np.array([F(r[0]) for r in FT], float)[:, None]
tw = smooth(F(730), F(702), zf); shoe.bones = [("footL", 1 - tw), ("toeL", tw)]
shoe.paint = {"views": ("front", "side", "back"), "erode": 2, "sharp": 1.6, "gain": {"front": 1.2}}

# ---------------------------------------------------------------- head
HS = 44
face_w = [(46, 38), (70, 38.5), (80, 38), (92, 37.5), (101, 36.5), (110, 34), (116, 31.2), (121, 28), (126, 23.5), (130.5, 18.8), (135, 13.8), (139, 8.8), (142, 4.4), (143.6, .6)]
hair_w = [(46, 45), (66, 47), (78, 48.5), (90, 47.5), (100, 44.5), (108, 41), (116, 35.5), (121, 30), (126, 23.5)]
centre_line = [(46, 716), (60, 713.5), (72, 711.5), (80, 711), (86, 712.6), (92, 715), (100, 715), (107, 714), (112, 711.6), (115.5, 709.6), (118.6, 707.6), (121.2, 710.3), (124, 709.4), (127, 712.4), (130.5, 714.4), (134, 713.8), (138, 714.6), (141, 717.5), (143.6, 726)]
side_line = [(46, 718), (70, 714.5), (82, 715), (92, 717), (104, 716), (116, 715), (126, 715.5), (134, 716.5), (139, 718.5), (143.6, 727)]
nose = [(84, 0), (88, 1.2), (92, 3.4), (96, 6.4), (100, 9.6), (104, 12.4), (107, 13.2), (109.4, 11), (111.2, 5.6), (113, 1.2), (115, 0)]
nose_s = [(84, 3), (92, 3.6), (100, 4.8), (106, 6.6), (110, 7.8), (115, 8)]
back_x = [(46, 803), (70, 807), (84, 808), (96, 809), (106, 805), (113, 799), (118, 790), (122, 776), (126, 764), (130.5, 752), (135, 743), (139, 735), (142, 729), (143.6, 727.5)]
hr = [46, 54, 62, 68, 73, 77, 81, 84.5, 87.5, 90.5, 94, 98, 102, 105, 107.5, 109.7, 111.6, 114, 116.4, 118.8, 121.2, 124, 127, 130.5, 134, 137.5, 140.5, 142.6, 143.6]
t = np.concatenate([np.linspace(0, 100, 13)[:-1], np.linspace(100, 180, 13)]); t = np.radians(np.concatenate([t, 360 - t[-2::-1]]))
HS = len(t) - 1
rng = np.random.default_rng(3)
hp = []
for y in hr:
    s_, c_ = np.sin(t), -np.cos(t)                       # c_ = +1 at the front
    n = 2.25
    fx = np.sign(s_) * np.abs(s_) ** (2 / n) * table(face_w, y)
    zb, zf0 = F(table(back_x, y)), None
    cc, sc = table(centre_line, y), table(side_line, y)
    zfront = F(lerp(sc, cc, np.exp(-(fx / 11.5) ** 2)))
    zc = min(F(757), 0) if False else lerp(F(757), (F(table(side_line, y)) + zb) / 2, smooth(112, 126, y))
    zc = max(zc, zb + 1)
    front = np.clip(c_, 0, 1) ** (2 / n)
    z = zc + (zfront - zc) * front
    z += table(nose, y) * np.exp(-(fx / table(nose_s, y)) ** 2) * (c_ > 0)
    eye = np.exp(-((np.abs(fx) - 20.5) / 9.5) ** 2 - ((y - 88) / 5.2) ** 2)
    z -= 3.4 * eye * (c_ > 0)
    z += (2.0 * np.exp(-((np.abs(fx) - 20.5) / 6.2) ** 2 - ((y - 90) / 3.6) ** 2) + 1.3 * np.exp(-((np.abs(fx) - 17) / 12) ** 2 - ((y - 78.5) / 3.4) ** 2) + 1.6 * np.exp(-((np.abs(fx) - 25) / 9) ** 2 - ((y - 103) / 8) ** 2)) * (c_ > 0)
    bx = np.sign(s_) * np.abs(s_) ** (2 / 2.2) * table(hair_w, y); bz = zc + (zb - zc) * np.clip(-c_, 0, 1) ** (2 / 2.2)
    m = smooth(-.18, .22, c_)                             # 0 = hair round the back, 1 = face
    x = lerp(bx, fx, m); z = np.where(c_ >= 0, z, bz)
    hairy = (1 - m) * smooth(66, 78, y) * (1 - smooth(120, 126, y))
    j = rng.uniform(-1, 1, HS + 1); j[-1] = j[0]
    r = 1 + hairy * j * .055
    hp.append(np.stack([x * r, np.full(HS + 1, H(y)) + hairy * np.roll(j, 1) * 1.6, zc + (z - zc) * r], -1))
head = Part("head", np.array(hp), True)
head.bones = [("head", np.ones((len(hr), 1)))]
head.paint = {"erode": 2, "sharp": 2.6, "gain": {"side": 1.15}}
head.texel = 1.7

ear = tube("ear", [dict(y=H(y), x=43.5 + o, z=F(769.5 + b), w=w, d=d) for y, w, d, o, b in ((84, .6, .8, 1, 2), (86, 3.6, 5, 1.4, 1.6), (91, 5.4, 7.6, 2, 1), (98, 5.4, 7.6, 1, 0), (105, 4.6, 6.2, -1.2, -1.6), (110.5, 3.2, 4.2, -3.4, -3.6), (113.5, .8, 1, -4.6, -4.6))], 12)
ear.bones = [("head", np.ones((7, 1)))]; ear.paint = {"erode": 1, "sharp": 1.4, "views": ("side", "front")}; ear.texel = 1.5

capst = [(76, .36, 13, 46, 47), (72, .34, 13, 49.5, 50.5), (65.5, .33, 13, 50.5, 51.5), (62, .27, 11, 55.5, 57.5), (57, .21, 9, 58.5, 60), (48.5, .16, 8, 56, 57), (39, .10, 6, 49.5, 51), (30, .05, 4.5, 37.5, 39), (24, .02, 3.5, 23, 24), (21, 0, 3, 9, 9), (20.4, 0, 3, .1, .1)]
hat = tube("cap", [dict(y=H(y), tilt=tl, z=z, w=w, d=d, n=2.1) for y, tl, z, w, d in capst], 32)
hat.bones = [("head", np.ones((len(capst), 1)))]; hat.paint = {"erode": 3, "sharp": 1.6}; hat.texel = 1.3; hat.flip = False
button = tube("button", [dict(y=H(y), z=3, w=w, d=w) for y, w in ((22, 7.4), (19.5, 7.8), (17, 6.6), (15.8, 3.5), (15.6, .1))], 12)
button.bones = [("head", np.ones((5, 1)))]; button.paint = {"swatch": ("front", 236, 28, 256, 44)}
bp = []
phi = np.radians(np.linspace(-78, 78, 21))
for tt, dy in ((0, 0), (.45, -.6), (.9, -.2), (1.0, 1.3), (.95, 3.0), (.45, 2.6), (0, 2.4)):
    ext = 30 * np.clip(np.cos(phi * 1.13), 0, 1) ** .75
    xin, zin = 48.5 * np.sin(phi), 13 + 49.5 * np.cos(phi)
    yin = 69 - .35 * 49.5 * np.cos(phi) - 1.6
    xo, zo = xin + ext * .42 * np.sin(phi), zin + ext * np.cos(phi * .55)
    yo = yin + 5.5 * np.cos(phi) ** 2 + 1.5 * np.sin(np.abs(phi)) ** 2
    bp.append(np.stack([lerp(xin, xo, tt), H(lerp(yin, yo, tt) - 1.6 * np.sin(np.pi * min(tt, 1)) * np.cos(phi) + dy), lerp(zin, zo, tt)], -1))
brim = strip("brim", np.array(bp)); brim.bones = [("head", np.ones((7, 1)))]; brim.paint = {"views": ("front", "side"), "erode": 2, "sharp": 1}; brim.flip = True; brim.texel = 1.2

fr = []
fx = np.linspace(-40, 40, 23)
zz = 13 + 46.5 * np.sqrt(np.clip(1 - (fx / 49) ** 2, 0, 1))
jag = 5.5 * np.abs(((np.arange(23) * .5) % 1) - .5) * 2 + rng.uniform(-1, 1.6, 23)
for k_, ys in enumerate((57, 65, 71)):
    drop = 0 if k_ < 2 else jag + 5 * smooth(18, 38, np.abs(fx))
    fr.append(np.stack([fx * (1 + .03 * k_), H(ys + drop + 4 * smooth(20, 40, np.abs(fx))), zz + [1.5, 4.5, 3.2][k_]], -1))
fringe = strip("fringe", np.array(fr)); fringe.bones = [("head", np.ones((3, 1)))]; fringe.paint = {"swatch": ("front", 250, 62, 280, 74)}; fringe.flip = True

neckp = tube("neck", [dict(y=H(y), z=F(z), w=w, d=d) for y, z, w, d in ((116, 764, 21, 24), (130, 765, 21, 23), (146, 768, 22, 23), (164, 772, 25, 25))], 12)
neckp.bones = [("head", np.array([.7, .4, 0, 0])[:, None]), ("neck", np.array([.3, .6, 1, .6])[:, None]), ("chest", np.array([0, 0, 0, .4])[:, None])]; neckp.paint = {"swatch": ("side", 735, 112, 752, 124)}

scst = [(142, -.38, 9, 29, 32), (133, -.38, 9, 34, 38), (133.5, -.33, 9, 39.5, 43), (141, -.27, 9, 43.5, 45.2), (147, -.26, 9, 43, 43.4), (151, -.25, 9, 46.5, 44.6), (158, -.24, 9, 50.5, 46.6), (166, -.22, 9, 48, 43), (169, -.22, 9, 38, 35)]
scarf = tube("scarf", [dict(y=H(y), tilt=tl, z=z, w=w, d=d, n=2.15) for y, tl, z, w, d in scst], 28)
a28 = ring_angles(28)
scarf.P[..., 1] += np.sin(a28 * 3 + 1)[None] * 1.4
k_ = np.array([.55, .55, .5, .4, .3, .2, .1, 0, 0])[:, None]
scarf.bones = [("head", k_ * .5), ("neck", 1 - k_ * .5 - .25), ("chest", np.full((9, 1), .25))]; scarf.paint = {"erode": 3, "sharp": 1.8}; scarf.texel = 1.1

end = limb("scarfEnd", [[36, H(163), 47, 13, 3], [36, H(170), 55, 15, 4], [36, H(185), 60.5, 15.6, 3.6], [36, H(202), 65, 15.8, 3.4], [36, H(220), 69, 16, 3.4], [36, H(238), 72.5, 16.2, 3.4], [36, H(254), 75.5, 16.4, 3.2], [36.4, H(265), 77.5, 16.6, 2]], 12)
ys = np.array([163, 170, 185, 202, 220, 238, 254, 265], float)[:, None]
s1, s2 = smooth(180, 212, ys), smooth(212, 246, ys); base = 1 - smooth(163, 182, ys)
end.bones = [("chest", base), ("scarf1", np.clip(1 - base - s1, 0, 1)), ("scarf2", np.clip(s1 - s2, 0, 1)), ("scarf3", s2)]
end.paint = {"views": ("front",), "erode": 2}
rig.add("scarf1", "chest", (36, H(172), 56)).add("scarf2", "scarf1", (36, H(203), 65)).add("scarf3", "scarf2", (36, H(234), 71.5))

rename = lambda b: b[:-1] + "R" if b.endswith("L") else b
own = [coat, belt, sleeve, *hand, leg, shaft, shoe, head, ear, hat, button, brim, fringe, neckp, scarf, end]
pairs = [flipped(p, p.name + "R", rename) for p in [sleeve, *hand, leg, shaft, shoe, ear]]

if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent.parent / "public/game/3d/people/detective.glb"
    size = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
    tex, k = pack(own, sh, size)
    Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8)).save(out.with_suffix(".atlas.jpg") if "scratch" in str(out) else HERE / "sheets/detective-atlas.jpg", quality=90)
    print("texture scale", round(k, 2), glb(out, own + pairs, rig, tex, sh.mpp, name="detective"))
