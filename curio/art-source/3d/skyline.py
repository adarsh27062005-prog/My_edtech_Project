"""
The far land of every painted sky, cut out along its roofs and trees: tex/land-<name>.webp. The sky and the sea are made
in the game now (src/world/sky.ts), and these stand in front of them. Alpha: 1 land, 0 sky or water. The strip runs from
`top` down to the foot of the painting; the horizon lies at the row `line`. sky.ts knows the same two numbers.
"""
import sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
HERE = Path(__file__).parent; OUT = HERE.parent.parent / "public/game/3d/tex"
# top: where the strip begins; line: the horizon (both 0..1 of the painting); dark: how much darker than the sky behind it a roof is; mist: how soft the horizon is where nothing stands on it;
# grow: how fast a thing may widen upwards, in points a row (smoke and clouds that touch a roof stay out); shore: an outline drawn by hand instead
# Two shores outlined by hand (points of the strip): behind them the harbour is open water.
SHORE = {"bombay": """0,44 25,38 35,38 40,46 100,46 101,22 110,10 120,22 121,44 150,46 205,44 224,44 226,58 270,62 300,70 316,76 318,101 345,99 378,100 380,84 381,75 386,72 386,60 395,50 404,44 404,30 409,15 415,30 416,44 426,50 436,60 437,72 441,75
441,100 500,100 510,98 545,104 549,100 549,92 553,84 564,72 575,84 578,92 579,100 579,112 615,114 622,108 640,108 660,100 690,100 704,108 706,122 750,122 752,112 768,110 770,112 788,114 790,128 810,126 830,126 832,140 925,140 925,134 955,134
972,144 1030,146 1060,140 1064,122 1080,118 1090,122 1101,124 1101,99 1126,87 1152,99 1152,106 1200,104 1215,92 1230,86 1250,92 1280,100 1290,94 1318,94 1320,76 1328,76 1328,102 1345,102 1345,51 1368,48 1368,38 1415,38 1415,48 1435,51 1436,102
1480,102 1480,72 1498,68 1525,70 1536,72""",
    "dawn": """0,84 15,84 30,90 34,76 50,72 64,74 74,86 79,78 79,68 83,60 87,68 87,80 108,84 109,62 112,58 117,58 118,48 125,38 136,32 140,18 144,32 155,38 163,48 164,58 170,62 172,82 194,84 195,70 199,60 203,70 204,90 210,84 250,84 262,80 290,84
308,84 308,70 320,70 321,75 337,75 338,66 346,62 355,68 356,88 380,92 385,84 428,82 429,56 440,38 443,38 452,56 455,60 455,92 498,98 498,88 541,88 542,106 580,102 614,102 640,104 642,94 650,100 658,104 660,92 670,94 672,106 707,104 708,92 714,82
720,94 722,108 768,106 804,102 806,90 812,82 818,92 819,112 850,122 878,134 886,160 928,160 932,156 955,150 957,130 960,146 975,138 1024,134 1028,118 1040,112 1044,112 1046,92 1049,82 1053,92 1054,99 1062,98 1066,84 1070,98 1083,98 1088,80 1093,98
1103,98 1107,82 1111,92 1112,112 1126,114 1128,130 1156,130 1157,118 1164,112 1182,116 1182,130 1212,130 1213,116 1238,114 1240,124 1258,126 1266,108 1290,106 1306,114 1313,104 1318,108 1322,98 1328,104 1345,102 1357,98 1358,80 1364,72 1368,58 1378,48
1382,28 1384,22 1388,32 1392,48 1402,58 1407,74 1410,84 1412,104 1433,104 1434,90 1480,94 1481,106 1494,104 1496,84 1512,84 1513,104 1520,104 1528,96 1536,88"""}
CUT = {
    "village": dict(top=.84, line=.875, dark=.035, mist=5),
    "london": dict(top=.68, line=.875, dark=.030, mist=16, grow=1),
    "bombay": dict(top=.68, line=.742, dark=.05, mist=3, shore=SHORE["bombay"]),
    "dawn": dict(top=.74, line=.895, dark=.075, mist=7, shore=SHORE["dawn"]),
    "mela": dict(top=.70, line=.93, dark=.045, mist=6),
}
WIDE = 2048


def rises(dark, foot, grow):
    """Only what stands on the horizon rises above it."""
    out = np.zeros_like(dark); out[foot:] = True; run = dark[foot] | dark[foot + 1]
    for r in range(foot - 1, -1, -1): run = dark[r] & ndi.binary_dilation(run, iterations=grow); out[r] = run
    return out


def shored(rgb, line):
    """Everything under a hand-drawn outline, its edge then moved onto the painted one."""
    h, w = rgb.shape[:2]; P = np.array([[float(v) for v in q.split(",")] for q in line.split()]) * [w / 1536, 1]; m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.round(np.vstack([P, [w, h], [0, h]])).astype(np.int32)], 1)
    g = np.full((h, w), cv2.GC_PR_FGD, np.uint8); g[cv2.erode(m, np.ones((7, 7), np.uint8), borderValue=1) == 1] = cv2.GC_FGD; g[cv2.dilate(m, np.ones((9, 9), np.uint8)) == 0] = cv2.GC_BGD; g[(m == 0) & (g == cv2.GC_PR_FGD)] = cv2.GC_PR_BGD
    im = cv2.bilateralFilter((np.clip(rgb, 0, 1) * 255).astype(np.uint8), 7, 20, 5); out = np.zeros((h, w), np.float32)
    # In windows, because one model of "land" for lit domes and black trees fits neither.
    for x in range(0, w, 192):
        a, b = max(0, x - 40), min(w, x + 232); q = g[:, a:b].copy(); cv2.grabCut(im[:, a:b].copy(), q, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); out[:, x:min(w, x + 192)] = np.isin(q, (1, 3))[:, x - a:x - a + min(192, w - x)]
    out = ndi.binary_fill_holes(ndi.binary_opening(out > .5, iterations=1)); lab, _ = ndi.label(out); return cv2.GaussianBlur((lab == lab[-1, 5]).astype(np.float32), (0, 0), .8)


def cut(name):
    c = CUT[name]; a = np.asarray(Image.open(HERE / f"surfaces/{name}-sky.png").convert("RGB")).astype(np.float32) / 255; h, w = a.shape[:2]; y0, H0 = round(h * c["top"]), round(h * c["line"]) - round(h * c["top"]); rgb = a[y0:]; n = h - y0; y = np.arange(n)[:, None]
    l = cv2.GaussianBlur(rgb, (0, 0), 1.0) @ np.array([.3, .5, .2], np.float32); wide = cv2.GaussianBlur(a, (0, 0), 1.0) @ np.array([.3, .5, .2], np.float32)
    # What the sky would be there: the light half of the wider neighbourhood.
    back = ndi.percentile_filter(wide[y0:, ::8], 72, size=(1, 61)); back = cv2.GaussianBlur(cv2.resize(back, (w, n), interpolation=cv2.INTER_LINEAR), (0, 0), 12)
    m = np.clip((back - l - c["dark"] * .5) / (c["dark"] * .7), 0, 1); solid = m > .5; solid[H0:] = True; lab, _ = ndi.label(solid); keep = ndi.binary_fill_holes(lab == lab[H0 + 1, 0])
    if "grow" in c: keep &= rises(keep, H0 - 1, c["grow"])
    keep = ndi.binary_opening(keep, iterations=1) & (y < H0); hard = cv2.GaussianBlur((keep | (y >= H0)).astype(np.float32), (0, 0), .8)
    # Where there is no roof on the horizon its edge is mist, not a line.
    k = c["mist"]; mist = np.clip((y - H0 + k) / (2 * k), 0, 1); mist = mist * mist * (3 - 2 * mist); A = np.where(y >= H0 + k, 1, np.maximum(cv2.GaussianBlur(keep.astype(np.float32), (0, 0), .8), mist))
    stand = ndi.binary_dilation(keep[H0 - 2:H0 - 1], iterations=1); A = np.where((y >= H0 - 2) & (y < H0 + k) & stand, 1, A)
    if "shore" in c: A = hard = shored(rgb, c["shore"])
    # Colour under a soft edge comes from the land, or a light seam would show.
    d = ndi.distance_transform_edt(hard < .95, return_distances=False, return_indices=True); rgb = np.where((hard < .95)[..., None], rgb[d[0], d[1]], rgb)
    s = WIDE / w; H = round(n * s / 4) * 4; im = np.dstack([cv2.resize(rgb, (WIDE, H), interpolation=cv2.INTER_LANCZOS4), cv2.resize(A.astype(np.float32), (WIDE, H), interpolation=cv2.INTER_LINEAR)])
    Image.fromarray((np.clip(im, 0, 1) * 255).round().astype(np.uint8)).save(OUT / f"land-{name}.webp", quality=84, method=6, exact=True); return im


if __name__ == "__main__":
    S = []
    for n in (sys.argv[1:] or CUT):
        im = cut(n); print(n, im.shape, (OUT / f"land-{n}.webp").stat().st_size // 1024, "KB"); S.append(im[..., :3] * im[..., 3:] + np.array([.9, .2, .7]) * (1 - im[..., 3:]))
    S = np.concatenate(S, 0); Image.fromarray((np.clip(S, 0, 1) * 255).astype(np.uint8)).save(HERE.parent.parent.parent / "tools/scratch/3d/look/land.jpg", quality=88)
