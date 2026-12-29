"""What a room sees through its windows: our own streets, photographed with the game's own engine through a long lens and
kept as pictures. python views.py [names] writes public/game/3d/tex/<name>.webp; python views.py try <name> <folder> only
shows how one would look. Needs the app on http://localhost:3000 and Playwright for Python.

A picture of a street lies on its side (its height runs along the short side of 512), its see-through part is sky, and it keeps
light brighter than white: what is stored is x / (1 + x). The shader (ROOM in paint.ts) turns all of that round again. The two
pictures that hang outside a window stand upright and have their own sky (PIC in paint.ts)."""
import io, math, os, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "..", "public", "game", "3d", "tex", "")
FOOT = .4   # the pictures begin this high above the ground
JOBS = {  # place, middle (x), metres across and up (the same numbers stand in the shader), z of the lens, z of the house fronts, everything nearer than this z is left out, by day?
    "view-row": dict(place="london-street", x=0, wide=14, high=12.8, lens=46, front=-4.6, cut=-.2),
    "view-row-day": dict(place="london-street", x=0, wide=14, high=12.8, lens=46, front=-4.6, cut=-.2, day=True),
    "view-flats": dict(place="gate", x=0, wide=20, high=16, lens=-45, front=15.5, cut=-1.2, foot=1.3),
    "view-lane": dict(place="village", x=-13.4, wide=16, high=12.8, lens=46, front=-4.6, cut=0),
    # seen from one spot, for the two windows with a picture hung outside (vista() in rooms.py): from where, at what, angle, shape
    "view-street": dict(place="village", eye=(6.4, 4.6, 3.6), at=(16.4, 4.4, -9.5), fov=60, shape=2.5 / 2.62),
    "view-church": dict(place="village", eye=(20.2, 3.0, -19.6), at=(17.0, 6.0, -36.0), fov=58, shape=2.9 / 3.4),
}
BEFORE = """([J]) => { const s = window.__stage, V = window.__THREE.Vector3, F = s.picture.film; s.paused = true;
  document.querySelectorAll('nextjs-portal').forEach((e) => e.remove()); s.player.root.visible = false; s.place.drift.group.visible = false; s.mood.u.uRain.value = 0; if (!J.eye) s.mood.u.uFogAt.value.set(1e5, 2e5); F.on.air = F.on.streak = F.on.soft = false;
  for (const o of s.place.group.children) if (/^(sky|dome|clouds|smoke|steam|mist)/.test(o.material?.name ?? '') && !J.eye || (J.day && o.material?.name === 'glow')) o.visible = false;
  if (J.day) { /* no lamp, no lit room, even light from a grey sky */ s.mood.u.uFill.value.set(.62, .65, .68); s.place.group.traverse((o) => { if (!Array.isArray(o.material)) return; for (const m of o.material) if (m.uniforms?.uLightMax) m.uniforms.uLightMax = { value: 0 }; const L = o.geometry.getAttribute('look'), G = o.geometry.getAttribute('made'), I = o.geometry.index; if (!L) return; for (const g of o.geometry.groups) { const d = o.material[g.materialIndex]?.defines ?? {}; if ('SHINE' in d || 'ROOM' in d) for (let k = g.start; k < g.start + g.count; k++) { if ('SHINE' in d) G.setX(I.getX(k), 1 / 255); else L.setX(I.getX(k), 0); } } L.needsUpdate = G.needsUpdate = true; }); }
  if (J.eye) { s.eye.show({ from: new V(...J.eye), at: new V(...J.at), fov: J.fov, drift: 0, cut: true, time: .01 }); window.__take = () => { for (let i = 0; i < 40; i++) s.tick(1 / 60); }; return; }
  const fov = 2 * Math.atan(J.high / 2 / Math.abs(J.lens - J.front)) * 180 / Math.PI, y = J.high / 2 + J.foot; s.eye.show({ from: new V(J.x, y, J.lens), at: new V(J.x, y, J.front), fov, drift: 0, cut: true, time: .01 });
  const set = s.renderer.setClearColor.bind(s.renderer); window.__clear = 0; s.renderer.setClearColor = (c, a) => set(window.__clear, a);
  window.__take = (clear, bloom) => { window.__clear = clear; F.on.bloom = bloom; const c = s.eye.cam; for (let i = 0; i < 3; i++) { s.mood.u.uFogAt.value.set(1e5, 2e5); c.near = Math.abs(J.lens - J.cut); c.far = c.near + 60; c.updateProjectionMatrix(); s.tick(1 / 60); } }; }"""


def light(im):
    """From the finished picture back to the light in the scene: the film curve the other way round."""
    y = np.clip(np.asarray(im, np.float32) / 255, 0, 1); y = np.where(y <= .04045, y / 12.92, ((y + .055) / 1.055) ** 2.4); y = np.clip(y, 0, .985)
    a, b, c = 2.43 * y - 2.51, .59 * y - .03, .14 * y; return np.maximum((-b - np.sqrt(np.maximum(b * b - 4 * a * c, 0))) / (2 * a), 0)


def take(pg, name, J):
    look = "&look=high"; up = 1152; pg.set_viewport_size({"width": round(up * (J.get("shape") or 16 / 9)), "height": up}); pg.goto(f"http://localhost:3000/lab?place={J['place']}&who=detective{look}", wait_until="commit"); pg.wait_for_function("window.__ready === true", timeout=90000); pg.evaluate(BEFORE, [{"foot": FOOT, **J}])
    def shot(clear, bloom):
        pg.evaluate("([c, b]) => window.__take(c, b)", [clear, bloom]); im = Image.open(io.BytesIO(pg.screenshot(type="png"))).convert("RGB")
        if J.get("eye"): return im
        w = im.height * J["wide"] / J["high"] / 2; return im.crop((round(im.width / 2 - w), 0, round(im.width / 2 + w), im.height))
    if J.get("eye"): x = light(shot(0, True)); return x, None
    dark, white, full = shot(0, False), shot(0xffffff, False), shot(0, True)
    sky = np.clip((np.asarray(white, np.float32) - np.asarray(dark, np.float32)).mean(2) / 160, 0, 1); x = light(full); return x, 1 - sky


def keep(x, a, path):
    flat = a is None; a = np.ones(x.shape[:2]) if flat else a; p = x / (1 + x); p = np.where(p <= .0031308, p * 12.92, 1.055 * np.power(np.maximum(p, 1e-6), 1 / 2.4) - .055); im = Image.fromarray(np.uint8(np.round(np.dstack([p, a]) * 255)), "RGBA")
    im = im.convert("RGB").resize((512, 640), Image.LANCZOS) if flat else im.resize((640, 512), Image.LANCZOS).transpose(Image.ROTATE_90); im.save(path, quality=88, alpha_quality=90, method=6); print(os.path.basename(path), os.path.getsize(path) // 1024, "KB")


if __name__ == "__main__":
    ask = sys.argv[1:]; trial = ask[:1] == ["try"]; names = ask[1:-1] if trial else ask or list(JOBS)
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        for n in names:
            pg = b.new_page(); bad = []; pg.on("pageerror", lambda e: bad.append(str(e)[:300])); pg.on("console", lambda m: bad.append(m.text[:300]) if m.type == "error" else None); x, a = take(pg, n, JOBS[n])
            if trial:
                a = np.ones(x.shape[:2]) if a is None else a
                q = x * a[..., None] + np.array([.05, .06, .10]) * (1 - a[..., None]); q = np.clip(q * (2.51 * q + .03) / (q * (2.43 * q + .59) + .14), 0, 1) ** (1 / 2.2); Image.fromarray(np.uint8(q * 255)).save(os.path.join(ask[-1], n + ".jpg"), quality=88)
            else: keep(x, a, OUT + n + ".webp")
            print(n, "sky", 0 if a is None else round(float((1 - a).mean()), 2), "brightest", round(float(x.max()), 1), bad[:3]); pg.close()
        b.close()
