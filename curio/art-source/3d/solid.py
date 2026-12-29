"""
Where the lens must not be. Walls and big things stop the camera by their blocks (kit.py: block, round, lintel, shy), but door surrounds,
bay windows, porches, fir branches, palms and shelves stick out of them. This makes a map of everything massive that a finished place is
made of, up to head height and a good way over it, and puts it into the place's file. pack.py does it after every bake.
    python solid.py [place ...]        put the map into files that are already there
"""
import gzip, io, json, struct, sys, time
from pathlib import Path
import numpy as np
OUT = Path(__file__).parent.parent.parent / "public" / "game" / "3d"


def keep(path, what, **how):
    """Write bytes or a picture. The running app may hold the old file for a moment, so try again instead of leaving half a place behind."""
    if not isinstance(what, bytes): b = io.BytesIO(); what.save(b, path.suffix[1:], **how); what = b.getvalue()
    for i in range(80):
        try: return path.write_bytes(what)
        except OSError:
            if i == 79: raise
            time.sleep(.25)


CELL, UP, LAYERS, EDGE = .125, .25, 19, 4.6          # metres to a cell, metres to a layer, how many layers, how far outside the walls the camera can get
NEAR, MUCH = .2, .05                                  # this many square metres of surface within this many metres of the lens are too much


def steps(b, at, comps, n, wide=False):
    """Undo put16 and put24 of pack.py."""
    t = comps * n; z = b[at:at + t].astype(np.int64) | (b[at + t:at + 2 * t].astype(np.int64) << 8)
    if wide: z |= b[at + 2 * t:at + 3 * t].astype(np.int64) << 16
    v = np.cumsum(np.where(z & 1, -((z + 1) >> 1), z >> 1).reshape(comps, n), axis=1); return v if wide else v & 65535


def shapes(raw, k):
    """Every triangle that stays where it is: the building, what stands in it and what grows there."""
    head = json.loads(raw[8:8 + k]); b = np.frombuffer(raw, np.uint8, offset=8 + k); out = []
    for p in head["parts"]:
        if p["name"].startswith("mover:"): continue
        v = (np.array(p["lo"])[:, None] + steps(b, p["pos"], 3, p["n"]) / 65535 * np.array(p["span"])[:, None]).T; i = steps(b, p["index"], 1, p["tris"] * 3, True)[0].reshape(-1, 3); keep = np.ones(len(i), bool)
        for m, a, n, *_ in p["groups"]:
            if m.startswith("pic:view-") or m.startswith("glow@"): keep[a // 3:(a + n) // 3] = False
        out.append(v[i[keep]])
    kinds = {}
    for g in head["place"].get("plants", []):
        if g["kind"] not in kinds:
            r = (OUT / "plants" / f"{g['kind']}.plant").read_bytes(); r = gzip.decompress(r) if r[:2] == b"\x1f\x8b" else r; n = struct.unpack("<I", r[4:8])[0]; s = json.loads(r[8:8 + n])["kinds"][0]; q = np.frombuffer(r, np.uint8, offset=8 + n)
            kinds[g["kind"]] = (np.array(s["lo"])[:, None] + steps(q, s["pos"], 3, s["n"]) / 65535 * np.array(s["span"])[:, None]).T[steps(q, s["index"], 1, s["tris"] * 3)[0].reshape(-1, 3)]
        t = np.radians(g["ry"]); v = kinds[g["kind"]] * np.array(g["s"]); out.append(np.stack([v[..., 0] * np.cos(t) + v[..., 2] * np.sin(t), v[..., 1], -v[..., 0] * np.sin(t) + v[..., 2] * np.cos(t)], -1) + np.array(g["at"]))
    return head, np.concatenate(out)


def survey(head, T):
    from scipy import ndimage as ndi
    P = head["place"]; B = np.array(P["bounds"]); lo, hi = B.min(0) - EDGE, B.max(0) + EDGE; nx, nz = (np.ceil((hi - lo) / CELL)).astype(int); top = UP * LAYERS; fine = CELL
    a, b = T.min(1), T.max(1); T = T[(a[:, 0] < hi[0]) & (b[:, 0] > lo[0]) & (a[:, 2] < hi[1]) & (b[:, 2] > lo[1]) & (a[:, 1] < top) & (b[:, 1] > 0)]
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); size = np.linalg.norm(n, axis=1); flat = n[:, 1] > .8 * size; T, size = T[~flat & (size > 1e-9)], size[~flat & (size > 1e-9)] / 2       # floors and table tops don't count: the camera rides over them
    many = np.clip(np.ceil(size / .0016), 1, 400000).astype(int); ny = round(top / fine); G = np.zeros(ny * nz * nx, np.float32); R = [(x, z, r, h) for x, z, r, h in P["rounds"] if r <= .6]
    for s in np.array_split(np.arange(len(T)), max(1, int(many.sum() // 3e6))):                                    # sprinkle points over the triangles, each worth its share of the surface
        w = np.repeat(s, many[s]); k = np.arange(len(w)) - np.repeat(np.cumsum(many[s]) - many[s], many[s]); u, v = (.5 + k * .7548776662) % 1, (.5 + k * .5698402910) % 1; o = u + v > 1; u, v = np.where(o, 1 - u, u), np.where(o, 1 - v, v)
        p = T[w, 0] + (T[w, 1] - T[w, 0]) * u[:, None] + (T[w, 2] - T[w, 0]) * v[:, None]; ok = np.ones(len(p), bool)
        for x, z, r, h in R: ok &= ~((np.hypot(p[:, 0] - x, p[:, 2] - z) < r + .06) & (p[:, 1] < h + .1))          # posts and pots push the camera aside (Floor.dodge)
        i, j, l = np.floor((p[:, 0] - lo[0]) / CELL).astype(int), np.floor((p[:, 2] - lo[1]) / CELL).astype(int), np.floor(p[:, 1] / fine).astype(int); ok &= (i >= 0) & (j >= 0) & (l >= 0) & (i < nx) & (j < nz) & (l < ny)
        G += np.bincount((l * nz + j)[ok] * nx + i[ok], (size / many)[w[ok]], minlength=len(G)).astype(np.float32)
    r = int(np.ceil(NEAR / CELL)); g = np.arange(-r, r + 1) * CELL; Y, Z, X = np.meshgrid(g, g, g, indexing="ij"); ball = np.clip((NEAR + CELL / 2 - np.sqrt(X * X + Y * Y + Z * Z)) / CELL, 0, 1)
    full = ndi.convolve(G.reshape(ny, nz, nx), ball.astype(np.float32), mode="constant") > MUCH; full = full.reshape(LAYERS, ny // LAYERS, nz, nx).any(1); return lo, nx, nz, full


def add(name):
    f = OUT / f"{name}.place"; raw = gzip.decompress(f.read_bytes()); k = struct.unpack("<I", raw[4:8])[0]; head, T = shapes(raw, k); body = raw[8 + k:]
    if "solid" in head: body = body[:head["solid"]["at"]]
    lo, nx, nz, full = survey(head, T); bits = np.packbits(full.reshape(LAYERS, -1), axis=1).tobytes()
    head["solid"] = {"x": round(float(lo[0]), 3), "z": round(float(lo[1]), 3), "nx": int(nx), "nz": int(nz), "ny": LAYERS, "cell": CELL, "up": UP, "at": len(body)}
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); was = f.stat().st_size; keep(f, gzip.compress(raw[:4] + struct.pack("<I", len(h)) + h + body + bits, 9))
    print(f"{name}: {nx} x {nz} x {LAYERS}, {100 * full.mean():.1f} % solid, file {was // 1024} -> {f.stat().st_size // 1024} KB", flush=True)


if __name__ == "__main__":
    for n in sys.argv[1:] or sorted(p.stem for p in OUT.glob("*.place")): add(n)
