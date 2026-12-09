"""Turn raw generated art into game-ready files.

Backgrounds (bg-*.png)  -> public/game/bg/<name>.webp
Characters  (ch-*.png)  -> public/game/ch/<name>.png  (green screen removed, trimmed)

Run from anywhere:  python curio/art-source/process_art.py
Re-running is safe: it rebuilds every output from art-source/raw.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent

# Painted lettering to blur out, per raw background: (left, top, right, bottom).
SCRUB = {
    "bg-village": [(500, 420, 632, 458)],
}
RAW = HERE / "raw"
PUBLIC = HERE.parent / "public" / "game"
BG_OUT = PUBLIC / "bg"
CH_OUT = PUBLIC / "ch"


def key_green(img: Image.Image) -> Image.Image:
    """Remove a chroma-green background with soft edges and green-spill cleanup."""
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # How much greener than the other channels each pixel is.
    greenness = g - np.maximum(r, b)
    # Fully transparent above 90, fully opaque below 28, smooth between.
    lo, hi = 28.0, 90.0
    t = np.clip((greenness - lo) / (hi - lo), 0.0, 1.0)
    alpha = 1.0 - t * t * (3 - 2 * t)

    # Despill: pull green down towards the other channels wherever green leaks.
    limit = np.maximum(r, b) + 6.0
    g_fixed = np.where(g > limit, limit, g)
    out = np.dstack([r, g_fixed, b, alpha * 255.0])

    # Erode the alpha by one pixel to kill the thin green halo.
    a = out[..., 3]
    shrunk = a.copy()
    shrunk[1:, :] = np.minimum(shrunk[1:, :], a[:-1, :])
    shrunk[:-1, :] = np.minimum(shrunk[:-1, :], a[1:, :])
    shrunk[:, 1:] = np.minimum(shrunk[:, 1:], a[:, :-1])
    shrunk[:, :-1] = np.minimum(shrunk[:, :-1], a[:, 1:])
    out[..., 3] = (a * 0.4 + shrunk * 0.6)

    result = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")
    bbox = result.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    if bbox:
        pad = 6
        x0, y0, x1, y1 = bbox
        result = result.crop((max(0, x0 - pad), max(0, y0 - pad),
                              min(result.width, x1 + pad), min(result.height, y1 + pad)))
    return result


def main() -> None:
    BG_OUT.mkdir(parents=True, exist_ok=True)
    CH_OUT.mkdir(parents=True, exist_ok=True)
    for path in sorted(RAW.glob("*.png")):
        name = path.stem
        img = Image.open(path)
        if name.startswith("bg-"):
            dest = BG_OUT / f"{name[3:]}.webp"
            rgb = img.convert("RGB")
            for box in SCRUB.get(name, []):
                # Canon rule: NCERT never names the inn, so blur away painted lettering.
                region = rgb.crop(box).filter(ImageFilter.GaussianBlur(9))
                rgb.paste(region, box[:2])
            rgb.save(dest, "WEBP", quality=90, method=6)
        elif name.startswith("ch-"):
            dest = CH_OUT / f"{name[3:]}.webp"
            cut = key_green(img)
            if cut.height > 900:  # plenty for a 768px-tall stage
                cut = cut.resize((round(cut.width * 900 / cut.height), 900), Image.LANCZOS)
            cut.save(dest, "WEBP", quality=92, method=6)
        else:
            continue
        print(f"{name:20s} -> {dest.relative_to(HERE.parent)}  {Image.open(dest).size}")


if __name__ == "__main__":
    main()
