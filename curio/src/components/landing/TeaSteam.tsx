"use client";

import { useEffect, useRef } from "react";

/**
 * Steam rising from the cup of chai on the hero painting's desk.
 *
 * A small canvas sits over the cup in the painting's own 1536×864 coordinates (the box below),
 * so it stays on the cup at any crop. Soft puffs leave the tea's surface, grow and fade as they
 * rise, and are bent by one shared, slowly changing draught, so neighbouring puffs curl together
 * into wisps instead of scattering like dots.
 *
 * Always gentle, a touch fuller while the painting is awake. Pauses off screen and in background
 * tabs; nothing with reduced motion (the painted steam is still there).
 */

// The canvas box in painting pixels: from above the lamp's base down to the tea's surface.
const BOX = { x: 1390, y: 165, w: 146, h: 300 };
// The tea's surface inside that box.
const SURFACE = { x0: 42, x1: 132, y: 288 };

export default function TeaSteam() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // One soft puff, drawn once and stamped many times.
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const s = sprite.getContext("2d")!;
    const g = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,246,232,1)");
    g.addColorStop(0.45, "rgba(255,240,222,0.45)");
    g.addColorStop(1, "rgba(255,236,214,0)");
    s.fillStyle = g;
    s.fillRect(0, 0, 64, 64);

    let scale = 1;
    const resize = () => {
      const b = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(b.width * dpr));
      cv.height = Math.max(1, Math.round(b.height * dpr));
      scale = cv.width / BOX.w;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    resize();

    type Puff = { x: number; y: number; age: number; life: number; vy: number; r0: number; peak: number; spin: number };
    const puffs: Puff[] = [];
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const spawn = (): Puff => ({
      x: rand(SURFACE.x0 + 10, SURFACE.x1 - 10),
      y: SURFACE.y + rand(-4, 2),
      age: 0,
      life: rand(3.6, 5.6),
      vy: rand(15, 24),
      r0: rand(5, 9),
      peak: rand(0.14, 0.22),
      spin: rand(-1, 1),
    });

    const awake = () => !!cv.closest("[data-awake]");
    // The shared draught: a sideways push that depends on height and time.
    const draught = (y: number, t: number) => Math.sin(y * 0.035 - t * 0.55) * 7 + Math.sin(y * 0.011 + t * 0.23) * 5;

    let raf = 0;
    let last = performance.now();
    let carry = 0;
    let visible = true;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now / 1000;

      carry += dt * (awake() ? 13 : 9);
      while (carry >= 1 && puffs.length < 90) {
        puffs.push(spawn());
        carry -= 1;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.age += dt;
        const k = p.age / p.life;
        if (k >= 1) {
          puffs.splice(i, 1);
          continue;
        }
        p.y -= p.vy * dt * (1 - k * 0.35); // slows as it cools
        const rise = SURFACE.y - p.y;
        const x = p.x + draught(p.y, t) * Math.min(1, rise / 60) + p.spin * rise * 0.12;
        const r = p.r0 + rise * 0.17;
        const fadeIn = Math.min(1, k / 0.18);
        const fadeOut = 1 - Math.pow(k, 1.6);
        const top = Math.min(1, p.y / 60); // never reach the canvas's top edge
        ctx.globalAlpha = p.peak * fadeIn * fadeOut * top;
        ctx.drawImage(sprite, x - r, p.y - r, r * 2, r * 2);
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(cv);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    // Start with steam already in the air rather than a bare cup.
    for (let i = 0; i < 40; i++) {
      const p = spawn();
      p.age = Math.random() * p.life * 0.9;
      p.y -= p.vy * p.age * 0.85;
      puffs.push(p);
    }
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute"
      style={{
        left: `${(BOX.x / 1536) * 100}%`,
        top: `${(BOX.y / 864) * 100}%`,
        width: `${(BOX.w / 1536) * 100}%`,
        height: `${(BOX.h / 864) * 100}%`,
      }}
    />
  );
}
