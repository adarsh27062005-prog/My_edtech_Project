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

def tiles(sheet, names, ov=72, size=512, flat=.85):
    im = np.asarray(Image.open(HERE / f"surfaces/{sheet}.png").convert("RGB")).astype(np.float32) / 255
    h, w = im.shape[0] // 2, im.shape[1] // 2
    for i, n in enumerate(names):
        if not n: continue
        y, x = divmod(i, 2)
        t = im[y * h + 3:(y + 1) * h - 3, x * w + 3:(x + 1) * w - 3]
        t = level(seamless(t, ov), flat)
        OUT.mkdir(parents=True, exist_ok=True)
        Image.fromarray((np.clip(t, 0, 1) * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS).save(OUT / f"{n}.webp", quality=82, method=6)

# Things painted with more than we need: keep this part of the cut-out (left, top, right, bottom, each 0 to 1).
TRIM = {"sign-inn": (.066, .305, .83, 1.)}

def parts(sheet, names, longest=384):
    """Cut a sheet of separate things on a clear background into one picture each, reading order."""
    im = Image.open(HERE / f"surfaces/{sheet}.png").convert("RGBA"); a = np.asarray(im)
    m = ndi.binary_closing(a[..., 3] > 110, iterations=3)
    lab, n = ndi.label(m); obj = ndi.find_objects(lab)
    area = ndi.sum(m, lab, range(1, n + 1))
    keep = [(i, o) for i, o in enumerate(obj) if area[i] > a.shape[0] * a.shape[1] * .002]
    keep.sort(key=lambda t: t[1][0].start)
    rows = []
    for i, o in keep:
        cy = (o[0].start + o[0].stop) / 2
        for r in rows:
            if abs(r[0] - cy) < a.shape[0] * .12: r[1].append((i, o)); break
        else: rows.append([cy, [(i, o)]])
    flat = [t for r in rows for t in sorted(r[1], key=lambda t: t[1][1].start)]
    assert len(flat) == len(names), f"{sheet}: found {len(flat)} things, expected {len(names)}"
    sizes = {}
    for (i, o), nm in zip(flat, names):
        c = im.crop((o[1].start, o[0].start, o[1].stop, o[0].stop))
        if nm in TRIM: l, t, r, b = TRIM[nm]; c = c.crop((round(c.width * l), round(c.height * t), round(c.width * r), round(c.height * b)))
        k = min(1, longest / max(c.size)); c = c.resize((max(4, round(c.width * k / 4) * 4), max(4, round(c.height * k / 4) * 4)), Image.LANCZOS)
        OUT.mkdir(parents=True, exist_ok=True); c.save(OUT / f"{nm}.webp", quality=86, method=6); sizes[nm] = c.size
    return sizes

def sky(sheet, name, width=1536, top=0., cut=1.):
    """A painted sky strip. The engine mirrors it round the horizon, so its ends need not match."""
    im = Image.open(HERE / f"surfaces/{sheet}.png").convert("RGB"); w, h = im.size
    im = im.crop((0, round(h * top), w, round(h * cut))); im = im.resize((width, round(im.height * width / im.width / 4) * 4), Image.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True); im.save(OUT / f"{name}.webp", quality=84, method=6)
    return im.size

SHEETS = {
    "village-a": ("tiles", ["stone", "floor", "slate", "trodden"]),
    "village-b": ("tiles", ["plaster", "timber", "road", "thatch"]),
    "village-c": ("tiles", ["brick", "ashlar", "snow", "hedge"]),
    "village-parts": ("parts", ["win-tall-lit", "win-tall-dark", "win-wide-lit", "win-wide-dark", "door-inn", "door-green", "win-church", "door-cottage"]),
    "village-trees": ("parts", ["tree-oak", "tree-oak2", "tree-fir", "sign-inn"], 640),
    "village-sky": ("sky", ["sky-village"]),
}
if __name__ == "__main__":
    for s in (sys.argv[1:] or SHEETS):
        kind, names, *more = SHEETS[s]
        r = {"tiles": tiles, "parts": parts}[kind](s, names, *more) if kind != "sky" else sky(s, names[0], *more)
        print(s, names, r or "")
