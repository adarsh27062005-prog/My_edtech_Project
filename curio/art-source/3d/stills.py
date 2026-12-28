"""The pictures that stand in for the worlds, taken with the game's own camera: python stills.py [names]. Titles 2160 x 900 (+ half size), as wide as the picture ever gets, and 1290 x 1152 (-t), as tall as it gets; cards 1280 wide.
Needs the app on http://localhost:3000 and Playwright for Python."""
import os, sys, io
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "game", "stills", ""); os.makedirs(OUT, exist_ok=True)
JOBS = {  # name: (chapter, view or None for the title's own first view, js before, seconds to wait)
    "footprints": ("footprints", None, "", 1.2), "heist": ("heist", None, "", 1.2), "mela": ("mela", None, "", 1.2),
    "footprints-card": ("footprints", dict(**{"from": [-9, 1.7, 7.5]}, at=[.4, 3.0, -5.0], fov=46), "", 1.6),
    "heist-card": ("heist", dict(**{"from": [2.6, 1.9, 4.0]}, at=[-1.9, 1.75, -4.6], fov=46), "", 1.6),
    "mela-card": ("mela", dict(**{"from": [4.2, 9.5, 15]}, at=[-1.6, 5.0, -12], fov=50), "d.high=true", 1.6),
}
names = sys.argv[1:] or list(JOBS)
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    for ch in dict.fromkeys(JOBS[n][0] for n in names):
        pg = b.new_page(viewport={"width": 2160, "height": 900}); pg.goto(f"http://localhost:3000/{ch}", wait_until="commit"); pg.wait_for_function("() => { const b = [...document.querySelectorAll('button')].find(b => /Begin|Continue/.test(b.textContent)); return b && !b.disabled; }", timeout=90000)
        pg.evaluate("document.querySelectorAll('nextjs-portal').forEach(e=>e.remove()); document.querySelectorAll('[data-menu]').forEach(e=>e.style.display='none'); document.querySelectorAll('[aria-hidden] img').forEach(e=>e.remove());")
        for n in [n for n in names if JOBS[n][0] == ch]:
            _, v, js, sec = JOBS[n]; pg.set_viewport_size({"width": 1920, "height": 1080} if v else {"width": 2160, "height": 900}); pg.wait_for_timeout(400)
            pg.evaluate("([v, js]) => { const d = window.__director, s = window.__stage; if (js) (new Function('S', 'd', js))(s, d); d.tour(v ? [{ ...v, sec: 99, drift: 0 }] : d.views); }", [v, js]); pg.wait_for_timeout(int(sec * 1000))
            im = Image.open(io.BytesIO(pg.screenshot(type="png"))).convert("RGB")
            if v: im.resize((1280, 720), Image.LANCZOS).save(OUT + n + ".webp", quality=82, method=6)
            else:
                im.save(OUT + n + ".webp", quality=80, method=6); im.resize((1080, 450), Image.LANCZOS).save(OUT + n + "-s.webp", quality=80, method=6)
                pg.set_viewport_size({"width": 1290, "height": 1152}); pg.wait_for_timeout(400); pg.evaluate("() => { const d = window.__director; d.tour(d.views); }"); pg.wait_for_timeout(int(sec * 1000))
                Image.open(io.BytesIO(pg.screenshot(type="png"))).convert("RGB").save(OUT + n + "-t.webp", quality=80, method=6)
            print(n, os.path.getsize(OUT + n + ".webp") // 1024, "KB")
        pg.close()
    b.close()
