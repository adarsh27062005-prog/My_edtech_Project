"""
What a painted person is made of, texel by texel: red = skin, green = roughness, blue = hair. The light in the game
(src/world/skin.ts) treats each differently: light soaks into skin, runs along hair, lies flat on cloth and shines on leather.
Also a sharper copy of the painting for close views.
"""
import numpy as np, cv2
from scipy import ndimage as ndi

SKIN = {"palm", "f1", "f2", "f3", "f4", "thumb", "ear", "neck", "nape"}
HAIR = {"bun", "braid", "plaitL", "plaitR", "fringe", "nape", "tail", "beard"}
ROUGH = {"shoe": .40, "foot": .40, "bootShaft": .38, "belt": .42, "pouch": .5, "peak": .24, "button": .3, "brooch": .2, "bowL": .6, "bowR": .6, "scarf": .96, "scarfEnd": .96, "end": .96, "shawl": .95, "coat": .92, "pallu": .62, "veil": .6, "turban": .8, "collar": .7}
MAYBE = {"head", "leg", "sleeve", "shoe", }      # painted cloth that may end on bare skin
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a + 1e-9), 0, 1))


def matter(tex, parts, extras, bare=None):
    """tex: the painted atlas (0..1); parts: [(name, (x, y, w, h))]; bare: {name: how far down (0..1) a piece of clothing has skin painted on it}. Returns rgb 0..1 of the same size."""
    n = tex.shape[0]; out = np.zeros((n, n, 3), np.float32); out[..., 1] = .9; lab = cv2.cvtColor(tex.astype(np.float32), cv2.COLOR_RGB2LAB); soft = cv2.GaussianBlur(lab, (0, 0), 1.2); boxes = dict(parts); eyes, mouth = extras.get("eyes"), extras.get("mouth"); ref = None
    if eyes and "head" in boxes:
        my = mouth[1]; c = np.concatenate([lab[int((ey + eh * 1.9) * n):int((ey + (my - ey) * .72) * n), int((ex - ew * .6) * n):int((ex + ew * .6) * n)].reshape(-1, 3) for ex, ey, ew, eh in eyes]); ref = np.median(c[c[:, 0] >= np.percentile(c[:, 0], 45)], 0)      # the cheeks
    yy, xx = np.mgrid[0:n, 0:n] / n
    for name, (x, y, w, h) in parts:
        s = np.s_[max(0, y - 3):y + h + 3, max(0, x - 3):x + w + 3]; L = soft[s]; skin = np.zeros(L.shape[:2]); hair = np.zeros_like(skin); rough = np.full_like(skin, ROUGH.get(name, .88))
        if ref is not None:
            d = np.hypot((L[..., 1] - ref[1]) / 1.0, (L[..., 2] - ref[2]) / 1.35); dl = L[..., 0] - ref[0]; like = (1 - smooth(9, 19, d)) * smooth(-44, -27, dl) * (1 - smooth(22, 34, dl))
            if name in SKIN: skin[:] = np.clip(.45 + like, 0, 1) if name in ("neck", "nape") else 1
            elif name in MAYBE:
                k = like > .5; k = ndi.binary_opening(k, iterations=2); lab_, m = ndi.label(k); big = np.bincount(lab_.ravel(), minlength=m + 1); big[0] = 0; k = np.isin(lab_, np.nonzero(big > (60 if name == "head" else .02 * w * h))[0]); skin = cv2.GaussianBlur((k * like).astype(np.float32), (0, 0), 1.0)
            elif name in (bare or {}):                # a neckline: skin down to where the cloth begins
                k = like > .35; k[int(bare[name] * h) + 3:] = False; k = ndi.binary_opening(k, iterations=2); lab_, m = ndi.label(k); big = np.bincount(lab_.ravel(), minlength=m + 1); big[0] = 0; k = ndi.binary_closing(np.isin(lab_, np.nonzero(big > .25 * big.max())[0]), iterations=4); skin = cv2.GaussianBlur(k.astype(np.float32), (0, 0), 1.0)
        if name in HAIR: hair[:] = 1; rough[:] = .42
        if name == "head":
            X, Y = xx[s], yy[s]; eye = np.zeros_like(skin); lips = np.zeros_like(skin)
            if eyes:
                for ex, ey, ew, eh in eyes: q = np.hypot((X - ex) / (ew * .92), (Y - ey) / (eh * 1.15)); eye = np.maximum(eye, 1 - smooth(.72, 1.0, q))
                mx, my, mw, mh = mouth; q = np.hypot((X - mx) / (mw * 1.5), (Y - my) / (mh * .8)); lips = 1 - smooth(.6, 1.1, q); face = 1 - smooth(.8, 1.25, np.hypot((X - mx) / (abs(eyes[0][0] - eyes[1][0]) * .95), (Y - (my + eyes[0][1]) / 2) / max(.001, (my - eyes[0][1]) * 1.1)))
                dark = smooth(8, -14, L[..., 0] - ref[0] + 24); red = np.clip(like + face * .7 * (1 - dark), 0, 1); skin = np.maximum(skin, red * face); skin = np.maximum(skin, lips * (1 - dark * .6))
            skin *= 1 - eye; hair = np.clip(1 - skin * 1.25, 0, 1) * (1 - eye); rough = .86 * (1 - hair) + .42 * hair; rough = rough * (1 - skin) + skin * .5; rough = rough * (1 - lips * .5 * (skin > .3)) ; rough = rough * (1 - eye) + .06 * eye
        else: rough = rough * (1 - skin) + skin * .52
        # where the painter put a light spot on skin it was a little oily, so it shines there now too
        hi = np.clip((lab[s][..., 0] - cv2.GaussianBlur(lab[s][..., 0], (0, 0), 9)) / 14, -1, 1); rough = np.clip(rough - hi * skin * .14, .05, 1)
        out[s] = np.stack([skin, rough, hair], -1)
    return np.clip(out, 0, 1)


def sharper(tex, k=4, back=6, edge=.5):
    """The painting at twice the size with clean edges: enlarged k times, corrected until it shrinks back to the original, edges drawn together, then brought down to twice the size so they stay smooth."""
    a = tex.astype(np.float32); h, w = a.shape[:2]; W, H = w * k, h * k; b = cv2.resize(a, (W, H), interpolation=cv2.INTER_CUBIC); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); B = lambda q, r: cv2.GaussianBlur(q, (0, 0), r)
    for _ in range(back): b += cv2.resize(a - cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA), (W, H), interpolation=cv2.INTER_CUBIC) * .7
    b = np.clip(b, 0, 1)
    for _ in range(5):
        g = B(b, k * .42).mean(-1); D = lambda i, j: cv2.Sobel(g, cv2.CV_32F, i, j, ksize=3); gx, gy = D(1, 0) / 8, D(0, 1) / 8; m = np.hypot(gx, gy) + 1e-6; nx, ny = gx / m, gy / m; curve = B((D(2, 0) * nx * nx + 2 * D(1, 1) * nx * ny + D(0, 2) * ny * ny) / 4, k * .25)
        t = np.tanh(curve * 90 * k) * smooth(.0012, .007, m) * edge; b = cv2.remap(b, xx - (nx * t).astype(np.float32), yy - (ny * t).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    b = cv2.resize(b, (w * 2, h * 2), interpolation=cv2.INTER_AREA); e = a - cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA); return np.clip(b + cv2.resize(e, (w * 2, h * 2), interpolation=cv2.INTER_CUBIC) * .7, 0, 1)


def twice(tex, parts):
    """The whole atlas at twice the size; faces with extra care."""
    n = tex.shape[0]; a = tex.astype(np.float32); b = cv2.resize(a, (2 * n, 2 * n), interpolation=cv2.INTER_CUBIC)
    for _ in range(6): b += cv2.resize(a - cv2.resize(b, (n, n), interpolation=cv2.INTER_AREA), (2 * n, 2 * n), interpolation=cv2.INTER_CUBIC) * .7
    for name, (x, y, w, h) in parts:
        if name == "head": q = 3; x0, y0, x1, y1 = max(0, x - q), max(0, y - q), min(n, x + w + q), min(n, y + h + q); b[2 * y0:2 * y1, 2 * x0:2 * x1] = sharper(a[y0:y1, x0:x1])
    return np.clip(b, 0, 1)


def write(folder, name, tex, parts, extras, bare=None):
    """<name>-m.webp: what it is made of. <name>-x.webp: the painting at twice the size, for machines that draw it large."""
    from PIL import Image
    m = cv2.resize(matter(tex, parts, extras, bare), (512, 512), interpolation=cv2.INTER_AREA); m = np.round(m * 20) / 20
    Image.fromarray((m * 255).round().astype(np.uint8)).save(f"{folder}/{name}-m.webp", lossless=True, method=6, quality=100)
    Image.fromarray((twice(tex, parts) * 255).round().astype(np.uint8)).save(f"{folder}/{name}-x.webp", quality=80, method=6)
