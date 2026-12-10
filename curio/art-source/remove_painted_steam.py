"""Remove the painted steam above the chai cup by bridging each (slightly slanted) row from clean
wood/brass on the left of the steam to clean wood/brass on its right, then restoring fine texture.
Usage: python desteam3.py src.png out.png"""
import sys, cv2, numpy as np
src, out = sys.argv[1], sys.argv[2]
im = cv2.imread(src); f = im.astype(np.float32)
smooth = cv2.GaussianBlur(f, (0, 0), 1.2)
detail = f - cv2.GaussianBlur(f, (0, 0), 2.0)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
pale = np.clip((0.6 - hsv[..., 1] / 255) / 0.25, 0, 1)[..., None]
final = f.copy()

def bridge(XL, XR, Y0, Y1, poly, slant_range, damp):
    colL = smooth[:, XL - 3:XL + 1].mean(axis=1)   # (H, 3)
    colR = smooth[:, XR:XR + 4].mean(axis=1)
    # the bands slant a little: find the vertical offset that best lines the two sides up
    V = lambda c: c.mean(axis=1)
    best = min(slant_range, key=lambda d: np.abs(V(colL[Y0:Y1]) - V(colR[Y0 + d:Y1 + d])).mean())
    print("slant (px over the gap):", best)
    res = final.copy()
    for y in range(Y0, Y1):
        for x in range(XL, XR):
            t = (x - XL) / (XR - XL)
            # follow the slant: the left sample at y lines up with the right sample at y+best
            yl = int(round(y - best * t)); yr = int(round(y + best * (1 - t)))
            res[y, x] = colL[yl] * (1 - t) + colR[yr] * t
    # restore the painting's fine texture, damped where it is pale and grey (the steam's own edges)
    res = res + detail * (1 - damp * pale)
    # shape of the repair: a soft column that fades out at its left/right/top edges and at the rim
    mask = np.zeros(im.shape[:2], np.float32)
    cv2.fillPoly(mask, [np.array(poly)], 1)
    m = cv2.GaussianBlur(mask, (0, 0), 3)[..., None]
    return res * m + final * (1 - m)

final = bridge(1446, 1529, 326, 421, [(1474, 328), (1518, 328), (1526, 368), (1526, 421), (1450, 421), (1453, 384), (1465, 348)], range(-14, 15), 0.8)
final = bridge(1455, 1511, 419, 470, [(1459, 421), (1508, 421), (1508, 468), (1459, 468)], range(-3, 4), 0.95)
outim = final
cv2.imwrite(out, np.clip(outim, 0, 255).astype(np.uint8))
