"""
Turns painted 2 x 2 material sheets into tiles that repeat without a seam, and part sheets into cut-outs.
Each edge is joined along the path where the two sides differ least, so stones and boards stay whole.
"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = Path(__file__).parent
OUT = HERE.parent.parent / "public/game/3d/tex"

def join(a, ov):
    """Make the left and right edges of a meet: overlap them by ov pixels along the cheapest path."""
    h, w = a.shape[:2]
    L, R = a[:, :ov], a[:, w - ov:]
    e = ((L - R) ** 2).sum(-1)
    # the path must start and end at the same column, or the top edge won't match the bottom one
    cost = ndi.gaussian_filter(e, (1, .5))
    best = None
    for start in range(ov // 6, ov - ov // 6, max(1, ov // 14)):
        c = np.full((h, ov), 1e9); c[0, start] = cost[0, start]
        back = np.zeros((h, ov), int)
        for y in range(1, h):
            p = np.stack([np.r_[1e9, c[y - 1, :-1]], c[y - 1], np.r_[c[y - 1, 1:], 1e9]])
            k = p.argmin(0); back[y] = k - 1; c[y] = cost[y] + p.min(0)
        if best is None or c[-1, start] < best[0]:
            path = [start]
            for y in range(h - 1, 0, -1): path.append(path[-1] + back[y, path[-1]])
            best = (c[-1, start], path[::-1])
    path = np.array(best[1])[:, None]
    m = np.clip((np.arange(ov)[None] - path) / 3 + .5, 0, 1)[..., None]      # 0: keep the right-hand strip, 1: the left
    out = a[:, :w - ov].copy()
    out[:, :ov] = R * (1 - m) + L * m
    return out

def seamless(a, ov):
    a = join(a, ov)
    return join(a.transpose(1, 0, 2), ov).transpose(1, 0, 2)

def level(a, amount):
    """Even out big soft light and dark areas, so the repeat doesn't show from a distance."""
    g = np.stack([ndi.gaussian_filter(a[..., k], 60, mode="wrap") for k in range(3)], -1)
    return np.clip(a - (g - g.mean((0, 1))) * amount, 0, 1)

# A pattern on a strict grid must be cut on its own lines, not joined: (left, top, right, bottom) inside its quarter of the sheet.
CUT = {"marble": (82, 85, 426, 429)}

def tiles(sheet, names, ov=72, size=512, flat=.85):
    im = np.asarray(Image.open(HERE / f"surfaces/{sheet}.png").convert("RGB")).astype(np.float32) / 255
    h, w = im.shape[0] // 2, im.shape[1] // 2
    for i, n in enumerate(names):
        if not n: continue
        y, x = divmod(i, 2)
        if n in CUT: l, u, r, b = CUT[n]; t = im[y * h + u:y * h + b, x * w + l:x * w + r]
        else: t = level(seamless(im[y * h + 3:(y + 1) * h - 3, x * w + 3:(x + 1) * w - 3], ov), flat)
        OUT.mkdir(parents=True, exist_ok=True)
        Image.fromarray((np.clip(t, 0, 1) * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS).save(OUT / f"{n}.webp", quality=82, method=6)

# Things painted with more than we need: keep this part of the cut-out (left, top, right, bottom, each 0 to 1).
TRIM = {"sign-inn": (.066, .305, .83, 1.)}

def parts(sheet, names, longest=384, grid=None):
    """Cut a sheet of separate things on a clear background into one picture each, reading order.
    grid = (rows, columns) when a thing is made of several loose pieces: everything in one cell stays together."""
    im = Image.open(HERE / f"surfaces/{sheet}.png").convert("RGBA"); a = np.asarray(im); h, w = a.shape[:2]
    m = ndi.binary_closing(a[..., 3] > 110, iterations=3)
    lab, n = ndi.label(m); obj = ndi.find_objects(lab)
    area = ndi.sum(m, lab, range(1, n + 1)); least = h * w * (.00012 if grid else .002)
    boxes = [(o[1].start, o[0].start, o[1].stop, o[0].stop) for i, o in enumerate(obj) if area[i] > least]
    if grid:
        cells = {}
        for x0, y0, x1, y1 in boxes:
            k = (int((y0 + y1) / 2 / h * grid[0]), int((x0 + x1) / 2 / w * grid[1])); q = cells.get(k, (w, h, 0, 0)); cells[k] = (min(q[0], x0), min(q[1], y0), max(q[2], x1), max(q[3], y1))
        flat = [cells[k] for k in sorted(cells)]
    else:
        rows = []
        for b in sorted(boxes, key=lambda b: b[1]):
            cy = (b[1] + b[3]) / 2
            for r in rows:
                if abs(r[0] - cy) < h * .12: r[1].append(b); break
            else: rows.append([cy, [b]])
        flat = [t for r in rows for t in sorted(r[1])]
    assert len(flat) == len(names), f"{sheet}: found {len(flat)} things, expected {len(names)}"
    sizes = {}
    for b, nm in zip(flat, names):
        if not nm: continue
        c = im.crop(b)
        if nm in TRIM: l, t, r, q = TRIM[nm]; c = c.crop((round(c.width * l), round(c.height * t), round(c.width * r), round(c.height * q)))
        big = longest.get(nm, 384) if isinstance(longest, dict) else longest
        k = min(1, big / max(c.size)); c = c.resize((max(4, round(c.width * k / 4) * 4), max(4, round(c.height * k / 4) * 4)), Image.LANCZOS)
        OUT.mkdir(parents=True, exist_ok=True); c.save(OUT / f"{nm}.webp", quality=86, method=6); sizes[nm] = c.size
    return sizes

def sky(sheet, name, width=1536, top=0., cut=1.):
    """A painted sky strip. The engine mirrors it round the horizon, so its ends need not match."""
    im = Image.open(HERE / f"surfaces/{sheet}.png").convert("RGB"); w, h = im.size
    im = im.crop((0, round(h * top), w, round(h * cut))); im = im.resize((width, round(im.height * width / im.width / 4) * 4), Image.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True); im.save(OUT / f"{name}.webp", quality=84, method=6)
    return im.size

def tinted(name, src, dark, light, gamma=1.0):
    """A tile made from the brushwork of another one in new colours."""
    a = np.asarray(Image.open(OUT / f"{src}.webp").convert("RGB")).astype(np.float32) / 255; l = a @ np.array([.3, .55, .15], np.float32); lo, hi = np.percentile(l, (2, 98)); l = np.clip((l - lo) / (hi - lo), 0, 1)[..., None] ** gamma
    Image.fromarray((np.clip(np.array(dark) + (np.array(light) - np.array(dark)) * l, 0, 1) * 255).astype(np.uint8)).save(OUT / f"{name}.webp", quality=84, method=6)


def bare(name, src, bark=(.20, .165, .15)):
    """A winter tree without its snow: every pale spot becomes wet bark."""
    a = np.asarray(Image.open(OUT / f"{src}.webp").convert("RGBA")).astype(np.float32) / 255; l = a[..., :3] @ np.array([.3, .55, .15], np.float32); k = np.clip((l - .34) / .16, 0, 1)[..., None]; n = ndi.gaussian_filter(np.random.default_rng(3).random(l.shape), 1.2); n = (n - n.min()) / np.ptp(n)
    c = a[..., :3] * .86 * (1 - k) + np.array(bark, np.float32) * (.7 + .8 * n[..., None]) * k; Image.fromarray((np.clip(np.dstack([c, a[..., 3]]), 0, 1) * 255).astype(np.uint8)).save(OUT / f"{name}.webp", quality=86, method=6)


SHEETS = {
    "town-trees": ("bare", ["tree-plane", "tree-bare"], ["tree-oak", "tree-oak2"]),
    "mud": ("tinted", ["mud"], "trodden", (.13, .10, .075), (.42, .35, .27), 1.25),
    "sootbrick": ("tinted", ["sootbrick"], "brick", (.055, .05, .055), (.26, .215, .20), 1.1),
    "portland": ("tinted", ["portland"], "lime", (.30, .28, .255), (.66, .62, .55), 1.3),
    "village-a": ("tiles", ["stone", "floor", "slate", "trodden"]),
    "village-b": ("tiles", ["plaster", "timber", "road", "thatch"]),
    "village-c": ("tiles", ["brick", "ashlar", "snow", "hedge"]),
    "village-parts": ("parts", ["win-tall-lit", "win-tall-dark", "win-wide-lit", "win-wide-dark", "door-inn", "door-green", "win-church", "door-cottage"]),
    "village-trees": ("parts", ["tree-oak", "tree-oak2", "tree-fir", "sign-inn"], 640),
    "village-sky": ("sky", ["sky-village"]),
    "rooms-a": ("tiles", ["panel", "flag", "quilt", "lime"]),
    "rooms-b": ("tiles", ["damask", "marble", "velvet", "leather"]),
    "rooms-parts": ("parts", ["books-a", "books-b", "carpet", "curtain", "stag", "frame-man", "frame-horse", "frame-hill", "frame-cross", "clock", "warrant", "notebook"], {"carpet": 512, "books-a": 512, "books-b": 512}, (3, 4)),
    "london-a": ("tiles", ["stock", "setts", "paving", "charred"]),
    "london-parts": ("parts", ["sash-dark", "sash-lit", "shop-coats-lit", "shop-masks-lit", "door-black", "door-store-lit", "door-shop", "win-burnt"], {"shop-coats-lit": 640, "shop-masks-lit": 640, "door-store-lit": 448}, (2, 4)),
    "stock-parts": ("parts", ["s-quilts", "s-hats", "s-boots", "s-cloth", "s-jars", "s-food", "s-wigs", "s-masks", "rail-coats", "rail-costumes", "stand-coat", "stand-dress"], {"rail-coats": 448, "rail-costumes": 448}, (3, 4)),
    "london-sky": ("sky", ["sky-london"]),
    "flat-parts": ("parts", ["flat-coat", "flat-clothes", "flat-bandages", "flat-gloves", "flat-notes", "flat-burnt", "flat-ledger", "flat-news", "flat-boxes", "flat-meal", "flat-sweets", "flat-money"], 384, (3, 4)),
    "heist-a": ("tiles", ["concrete", "stucco", "steelplate", "leaves"]),
    "heist-b": ("tiles", ["asphalt", "tin", "tarp", "bamboo"]),
    "heist-parts": ("parts", ["door-teak", "win-arch", "frame-seth", "vault-door", "safe-door", "fuse-box", "deposit", "palm-pot", "frame-modern", "lock-screen", "gauge", "strongbox"], {"door-teak": 512, "win-arch": 512, "vault-door": 640, "deposit": 512, "frame-seth": 448}, (3, 4)),
    "bombay-parts": ("parts", ["flats", "arcade", "taxi-front", "taxi-side", "taxi-back", "tree-palm", "tree-rain", "bougain", "gate-leaf", "shutter", "plan-board", "win-slats"], {"flats": 640, "arcade": 640, "taxi-side": 640, "taxi-front": 448, "taxi-back": 448, "tree-palm": 640, "tree-rain": 768, "gate-leaf": 512, "bougain": 512, "plan-board": 512}, (3, 4)),
    "bombay-sky": ("sky", ["sky-bombay"]),
    "dawn-sky": ("sky", ["sky-dawn"]),
    "mela-a": ("tiles", ["fairground", "canvas", "print", "plank"]),
    "mela-parts": ("parts", ["pup-king", "pup-queen", "pup-drummer", "pup-curtain", "bangles", "front-magenta", "garland", "gate-top", "jalebi", "generator", "gondola", "switchboard"], {"pup-curtain": 640, "bangles": 640, "front-magenta": 512, "gate-top": 640, "gondola": 448, "switchboard": 512}, (3, 4)),
    "mela-parts2": ("parts", ["front-orange", "front-green", "front-purple", "tool-board", "shelf-chai", "shelf-chaat", "shelf-lassi", "balloons", "tree-banyan", "pennant", "van-side", "knife-switch"], {"front-orange": 512, "front-green": 512, "front-purple": 512, "tool-board": 512, "tree-banyan": 640, "van-side": 640}, (3, 4)),
    "mela-sky": ("sky", ["sky-mela"]),
}
if __name__ == "__main__":
    for s in (sys.argv[1:] or SHEETS):
        kind, names, *more = SHEETS[s]
        r = {"tiles": tiles, "parts": parts}[kind](s, names, *more) if kind in ("tiles", "parts") else tinted(names[0], *more) if kind == "tinted" else [bare(*q) for q in zip(names, *more)] and "" if kind == "bare" else sky(s, names[0], *more)
        print(s, names, r or "")
