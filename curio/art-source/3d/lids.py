"""lids.py : closed eyes for everybody.

A blink needs something to show: the painter only ever painted eyes open. This finds the outline of each painted eye, fills it with the skin
round about, and writes down when the edge of the lid comes past each spot on its way down. Everybody's lids go into one small picture
(people/lids.webp: colour = the lid, alpha = the moment), and src/world/lids.ts says where they are and where they belong.

    python lids.py            all of them
    python lids.py --look     and a sheet to look at: open, half shut, shut (sheets/lids.jpg)
"""
import glob, json, os, struct, sys
import cv2, numpy as np
from PIL import Image
import ears

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, "..", "..", "public", "game", "3d", "people"); CODE = os.path.join(HERE, "..", "..", "src", "world", "lids.ts")
CELL = (128, 64); COLS = 8; WIDE, HIGH = 1.36, 1.75                 # a cell shows this much more than the eye itself
# Where brows, glasses or deep shadow lie too close to the eye to be told apart from it: read off by eye, for the left and the right eye in the
# picture. Left corner x y, right corner x y, highest and lowest point of the opening, all in eyeball sizes from the middle of the ball.
BY_EYE = {
    "babu": ((-.95, .06, .70, .12, -.44, .42), (-.98, -.05, 1.0, .10, -.44, .42)), "brain": ((-.98, -.08, .98, .42, -.64, .62), (-1.3, .38, 1.3, .08, -.68, .66)),
    "bua": ((-1.12, 0, .98, .40, -.74, .60), (-1.25, .30, 1.35, 0, -.70, .56)), "clergy-wife": ((-.88, .28, .88, .20, -.68, .46), (-.88, .20, .88, .28, -.68, .46)), "clergyman": ((-.78, .10, .74, .20, -.58, .50), (-.84, .02, 1.02, .12, -.58, .50)),
    "detective": ((-1.08, .42, 1.04, .60, -.52, 1.06), (-1.36, .70, 1.14, .60, -.44, 1.06)), "guard": ((-.84, -.28, .80, -.10, -.88, .08), (-.98, -.38, 1.08, -.10, -.92, .12)), "jaffers": ((-.74, -.08, .88, .02, -.50, .42), (-1.04, -.08, .94, .02, -.50, .34)),
    "landlord": ((-.70, .02, .80, .20, -.50, .37), (-.84, -.04, 1.04, .10, -.54, .32)), "nani": ((-1.12, .02, .68, .28, -.60, .46), (-.94, .20, 1.14, .10, -.60, .42)), "reporter": ((-.80, .08, .94, .20, -.66, .38), (-1.0, .10, 1.1, .05, -.66, .38)),
    "villager": ((-1.08, .02, .64, .20, -.64, .46), (-1.18, .10, 1.0, .10, -.60, .46)), "villager-f": ((-1.08, 0, .98, .48, -.66, .66), (-1.5, .40, 1.3, .08, -.70, .62)), "wren": ((-1.36, -.22, 1.04, .22, -1.0, .62), (-1.14, .30, 1.9, -.08, -1.0, .72)),
}
GLASSES = {"babu", "clergy-wife", "clergyman", "nani"}      # the frame stays where it is


def known(name):
    """Where people.py put the eyes."""
    return ears.read(os.path.join(GAME, name + ".glb"))[0]["scenes"][0].get("extras", {}).get("eyes") or []


def balls(name, boxes):
    """Both eyeballs. The material map tells the first time; after that it only knows the opening between the lids (see dry), so the numbers are kept with the person."""
    path = os.path.join(GAME, name + ".glb"); j, raw = ears.read(path); x = j["scenes"][0]["extras"]
    if "balls" not in x: x["balls"] = [[round(float(v), 6) for v in e] for e in round_eye(Image.open(os.path.join(GAME, name + "-m.webp")).convert("RGB"), boxes)]; ears.write(path, j, raw)
    return x["balls"]


def dry(name, boxes, open_):
    """The painter's helper made a whole ellipse wet. Only what shows between the lids is: the skin round it must not glint."""
    path = os.path.join(GAME, name + "-m.webp"); M = np.asarray(Image.open(path).convert("RGB")).astype(np.float32) / 255; h, w = M.shape[:2]; wet = cv2.resize(open_, (w, h), interpolation=cv2.INTER_AREA)[..., None]; y, x = (np.mgrid[0:h, 0:w] + .5) / np.array([h, w])[:, None, None]
    for bx, by, bw, bh in boxes: M[np.hypot((x - bx) / (bw * .92), (y - by) / (bh * 1.15)) < 1.02] = (.92, .5, 0)
    M = M * (1 - wet) + np.array([0, .06, 0]) * wet; Image.fromarray((np.round(M * 20) / 20 * 255).round().astype(np.uint8)).save(path, lossless=True, method=6, quality=100)


def round_eye(m, boxes):
    """Where the material map says 'wet' close to that: the middle and size of both eyeballs, left one in the picture first."""
    wet = (np.asarray(m)[..., 1] < 60).astype(np.uint8); n, lab, st, c = cv2.connectedComponentsWithStats(wet); h, w = wet.shape; k = []
    for b in boxes: k.append(min((i for i in range(1, n) if st[i, 4] > 24 and i not in k), key=lambda i: np.hypot((c[i][0] / w - b[0]), (c[i][1] / h - b[1]))))
    return [((c[i][0] + .5) / w, (c[i][1] + .5) / h, st[i, 2] / 2 / w, st[i, 3] / 2 / h) for i in sorted(k, key=lambda i: c[i][0])]


def outline(im, eye, o):
    """The painted eye: a mask in a window round it, and the window's corner."""
    H, W = im.shape[:2]; cx, cy, rx, ry = eye[0] * W, eye[1] * H, eye[2] * W, eye[3] * H; x0, x1, y0, y1 = (int(v) for v in (cx - rx * 3.6, cx + rx * 3.6, cy - ry * 3.2, cy + ry * 3.2)); win = im[y0:y1, x0:x1]; L = cv2.cvtColor(win.astype(np.float32) / 255, cv2.COLOR_RGB2LAB); h, w = L.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]; ex, ey = (xx - (cx - x0)) / rx, (yy - (cy - y0)) / ry; ring = (np.hypot(ex / 2.3, ey / 1.7) > 1) & (np.hypot(ex / 3.4, ey / 2.6) < 1) & (ey > -1.6); P = L[ring]; P = P[P[:, 0] > np.percentile(P[:, 0], 45)]; skin = np.median(P, axis=0)
    far = np.sqrt((((L - skin) * (.8, 1.1, 1.1)) ** 2).sum(axis=2)); hit = (far > o.get("far", 17)) | (np.hypot(ex, ey) < .95); thin = max(3, int(rx * o.get("thin", .26)) | 1); m = cv2.morphologyEx(hit.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (thin, thin)))
    m &= ((np.abs(ey) < o.get("tall", 1.5)) & (np.abs(ex) < o.get("wide", 2.7))).astype(np.uint8); n, lab = cv2.connectedComponents(m); m = (lab == lab[int(cy - y0), int(cx - x0)]).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * thin + 1,) * 2)); return m, (x0, y0), win, skin, (rx, ry)


def drawn(eye, o, shape):
    """The same from numbers read off by eye."""
    H, W = shape[:2]; cx, cy, rx, ry = eye[0] * W, eye[1] * H, eye[2] * W, eye[3] * H; x0, x1, y0, y1 = (int(v) for v in (cx - rx * 3.6, cx + rx * 3.6, cy - ry * 3.2, cy + ry * 3.2)); X = lambda u: cx - x0 + u * rx; Y = lambda v: cy - y0 + v * ry
    l, e = int(X(o[0])), int(X(o[2])); t = np.linspace(0, 1, e - l + 1); base = Y(o[1]) + (Y(o[3]) - Y(o[1])) * t; s = np.sin(np.pi * t) ** .8; return l, e, base + (Y(o[4]) - base[len(t) // 2]) * s, base + (Y(o[5]) - base[len(t) // 2]) * s, (x0, y0), (x1, y1), (rx, ry)


def arcs(m, r):
    """Its upper and lower edge as smooth curves between the two corners."""
    xs = np.where(m.any(axis=0))[0]; l, e = xs[0], xs[-1]; top = np.array([np.argmax(m[:, x]) for x in xs], float); bot = np.array([m.shape[0] - 1 - np.argmax(m[::-1, x]) for x in xs], float); t = (xs - l) / max(1, e - l); s = np.sin(np.pi * t)
    # corner to corner a line, and on it a bow of a few waves: no stray lash can bend it
    yl, ye = (top[:4].mean() + bot[:4].mean()) / 2, (top[-4:].mean() + bot[-4:].mean()) / 2; base = yl + (ye - yl) * t; A = np.stack([s, np.sin(2 * np.pi * t), np.sin(3 * np.pi * t)], 1); w = .3 + s
    fit = lambda y: base + A @ np.linalg.lstsq(A * w[:, None], (y - base) * w, rcond=None)[0]
    return l, e, fit(top), fit(bot)


def lid(win, m, skin, r, l, e, top, bot, tight):
    """The skin that comes down over the eye, and the moment its edge passes each spot."""
    h, w = m.shape; L = cv2.cvtColor(win.astype(np.float32) / 255, cv2.COLOR_RGB2LAB); grow = max(3, int(r[1] * (.10 if tight else .34)) | 1); hole = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow, grow))) > 0
    good = (~hole & (np.sqrt(((L - skin) ** 2).sum(axis=2)) < 19)).astype(np.float32); f = win.astype(np.float32); out = np.zeros_like(f); sure = np.zeros((h, w), np.float32)
    for k in (.22, .45, .9, 1.8, 4): g = cv2.GaussianBlur(good, (0, 0), r[1] * k); c = cv2.GaussianBlur(f * good[..., None], (0, 0), r[1] * k) / np.maximum(g, 1e-6)[..., None]; a = np.clip(g * 6, 0, 1) * (1 - sure); out += c * a[..., None]; sure += a
    out /= np.maximum(sure, 1e-6)[..., None]; out = cv2.GaussianBlur(out, (0, 0), r[1] * .16)
    x = np.arange(w); T = np.interp(x, np.arange(l, e + 1), top); B = np.interp(x, np.arange(l, e + 1), bot); tall = np.maximum(B - T, r[1] * .55); mid = (T + B) / 2; yy = np.arange(h)[:, None]; t = (yy - (mid - tall / 2)[None]) / tall[None]
    # the fold above it lies in shade, its middle bulges into the light
    side = np.clip(1 - np.abs((x - (l + e) / 2) / ((e - l) / 2)), 0, 1)[None] ** .5; shade = 1 - .20 * np.exp(-(((t + .02) / .13) ** 2)) * side + .05 * np.exp(-(((t - .5) / .25) ** 2)) * side - .07 * np.clip(t - .7, 0, .3) / .3 * side
    a = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), max(1., r[1] * .07))[..., None]; full = np.clip((f * (1 - a) + out * a) * np.where((t > -.3) & (t < 1.2), shade, 1)[..., None], 0, 255); return full, t


def run(look):
    names = sorted(os.path.basename(f)[:-7] for f in glob.glob(os.path.join(GAME, "*-m.webp"))); cells, table, sheet = [], {}, []
    for n in names:
        boxes = known(n); eyes = balls(n, boxes) if boxes else []; im = np.asarray(Image.open(os.path.join(GAME, n + "-x.webp")).convert("RGB")); H, W = im.shape[:2]
        if len(eyes) < 2: print(n, "has no eyes"); continue
        row = []; seen = np.zeros((H, W), np.float32)
        for k, eye in enumerate(eyes):
            m, (x0, y0), win, skin, r = outline(im, eye, {}); l, e, top, bot = arcs(m, r)
            if n in BY_EYE: l, e, top, bot, _, _, r = drawn(eye, BY_EYE[n][k], im.shape); yy = np.arange(m.shape[0])[:, None]; m = np.zeros_like(m); m[:, l:e + 1] = (yy >= top[None]) & (yy <= bot[None])
            yy = np.arange(m.shape[0])[:, None]; xx = np.arange(l, e + 1); mid = (top + bot) / 2; tall = (bot - top) / 2; q = np.clip((np.abs(yy - mid[None]) - tall[None] * (1. if n in BY_EYE else .86)) / 1.5, 0, 1); seen[y0:y0 + m.shape[0], x0 + l:x0 + e + 1] = np.maximum(seen[y0:y0 + m.shape[0], x0 + l:x0 + e + 1], (1 - q) * np.clip((1 - np.abs((xx - (l + e) / 2) / ((e - l) / 2)) ** 4) * 3, 0, 1)[None])
            full, t = lid(win, m, skin, r, l, e, top, bot, n in GLASSES); cx, cy = (l + e) / 2, (top.min() + bot.max()) / 2; hx, hy = (e - l) / 2 * WIDE, (bot.max() - top.min()) / 2 * HIGH
            px, py = np.meshgrid(cx + hx * ((np.arange(CELL[0]) + .5) / CELL[0] * 2 - 1), cy + hy * ((np.arange(CELL[1]) + .5) / CELL[1] * 2 - 1)); cut = lambda q: cv2.remap(q.astype(np.float32), px.astype(np.float32), py.astype(np.float32), cv2.INTER_AREA if q.ndim < 3 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            cells.append(np.dstack([cut(cv2.GaussianBlur(full.astype(np.float32), (0, 0), max(.3, hx * 2 / CELL[0] * .4))), (.35 + .65 * np.clip(cut(t) * .5 + .25, 0, 1)) * 255])); row.append([round(float(v), 5) for v in ((x0 + cx) / W, (y0 + cy) / H, hx / W, hy / H)])
            if look:
                U = lambda u: shut(win, full, t, l, e, u); big = lambda q: cv2.resize(q[int(max(0, cy - hy * 1.3)):int(cy + hy * 1.3), int(max(0, cx - hx * 1.15)):int(cx + hx * 1.15)].astype(np.uint8), (190, 105), interpolation=cv2.INTER_AREA); o = win.copy(); [cv2.circle(o, (int(x), int(y)), 1, c, -1) for c, q in (((0, 255, 0), top), ((255, 255, 0), bot)) for x, y in zip(range(l, e + 1), q)]; s = np.hstack([big(q) for q in (win, o, U(.45), U(1.))]); cv2.putText(s, n, (4, 12), cv2.FONT_HERSHEY_SIMPLEX, .4, (255, 255, 0), 1); sheet.append(s)
        dry(n, boxes, seen); table[n] = {"at": row, "eyes": [[round(float(v), 5) for v in e] for e in eyes], "cell": len(cells) - 2}
    rows = -(-len(cells) // COLS); big = np.zeros((rows * CELL[1], COLS * CELL[0], 4), np.uint8); big[..., 3] = 255
    for i, c in enumerate(cells): y, x = divmod(i, COLS); big[y * CELL[1]:(y + 1) * CELL[1], x * CELL[0]:(x + 1) * CELL[0]] = np.clip(c + .5, 0, 255)
    Image.fromarray(big, "RGBA").save(os.path.join(GAME, "lids.webp"), quality=90, alpha_quality=100, method=6, exact=True)
    body = "\n".join(f"  {json.dumps(n)}: {{ cell: {v['cell']}, at: {json.dumps(v['at'])}, ball: {json.dumps(v['eyes'])} }}," for n, v in table.items())
    open(CODE, "w", encoding="utf-8", newline="\n").write(f"""// Written by art-source/3d/lids.py. Not by hand.
export const LIDS_GRID = {{ cols: {COLS}, rows: {rows} }};
/** cell: which two cells of people/lids.webp hold somebody's lids. at: where each belongs on their painted skin (middle and half size). ball: the eyeball under it. */
export const LIDS: Record<string, {{ cell: number; at: number[][]; ball: number[][] }}> = {{
{body}
}};
""")
    print(len(table), "faces,", big.shape[1], "x", big.shape[0], os.path.getsize(os.path.join(GAME, "lids.webp")) // 1024, "kB")
    if look: k = 2; pad = np.zeros_like(sheet[0]); sheet += [pad] * (-len(sheet) % k); Image.fromarray(np.vstack([np.hstack(sheet[i:i + k]) for i in range(0, len(sheet), k)])).save(look if isinstance(look, str) else os.path.join(HERE, "sheets", "lids.jpg"), quality=90)


def shut(win, full, t, l, e, u):
    """What the game will show (skin.ts does the same)."""
    h, w = t.shape; x = np.abs((np.arange(w) - (l + e) / 2) / ((e - l) / 2)); S = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1)); on = S(-.03, .03, u - t) * S(-.5, -.3, t); lash = S(.15, .02, np.abs(t - u + .02)) * S(1.04, .80, x)[None]; q = win * (1 - on[..., None]) + full * on[..., None]; return q * (1 - lash[..., None] * .88) + np.array((26, 14, 10)) * lash[..., None] * .88


if __name__ == "__main__": run(sys.argv[2] if "--look" in sys.argv and len(sys.argv) > 2 else "--look" in sys.argv)
