"use client";

import { useEffect, useRef } from "react";
import TeaSteam from "./TeaSteam";

/**
 * The landing painting, made a little alive.
 *
 * The painting sits in a box cropped exactly like `object-fit: cover` would crop it
 * (see .hero-canvas in globals.css), so everything drawn over it uses the painting's own
 * 1536×864 pixel coordinates and stays on the painted lamp, beams and footprints at any size.
 *
 * - Snow keeps falling, faintly, over the English village page.
 * - When the pointer rests on the painting (and once, shortly after the page loads), it "wakes":
 *   the lamp warms, the two laser beams over Bombay re-arm, the painting leans a few pixels
 *   toward the pointer, and an unseen walker leaves puffs of snow up the trail of bare footprints.
 * - Steam curls up from the cup of chai on the desk (TeaSteam).
 * - Reduced motion: no snow, no walker, no lean, no steam; the lamp and beams still brighten on hover.
 */

const W = 1536;
const H = 864;

/** The painted footprints, bottom of the trail to the top, in painting pixels. */
const PRINTS: [number, number][] = [
  [717, 612],
  [697, 586],
  [727, 567],
  [712, 546],
  [733, 531],
  [722, 514],
  [742, 501],
  [733, 488],
  [749, 478],
  [742, 468],
  [759, 459],
  [755, 451],
  [768, 443],
  [775, 436],
  [784, 428],
  [794, 420],
];

/** The village page, where snow falls. */
const SNOW_AREA: [number, number][] = [
  [478, 20],
  [902, 20],
  [906, 420],
  [882, 650],
  [432, 612],
  [468, 280],
];

type Flake = {
  x: number;
  y: number;
  r: number;
  v: number;
  a: number;
  phase: number;
  sway: number;
};
type Press = { x: number; y: number; d: number; born: number };
type Puff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  born: number;
  life: number;
};

const STEP_MS = 290;

export default function HeroArt({ alt }: { alt: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = frame.current;
    const st = stage.current as HTMLDivElement;
    const cv = canvas.current;
    if (!el || !st || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // ---- wake / sleep: drives the CSS for lamp and beams, and starts the walker ----
    let sleepTimer = 0;
    let walkStart = -1;
    const walkLength = PRINTS.length * STEP_MS + 900;
    const wake = (holdMs?: number) => {
      el.dataset.awake = "";
      window.clearTimeout(sleepTimer);
      if (holdMs) sleepTimer = window.setTimeout(() => delete el.dataset.awake, holdMs);
      const now = performance.now();
      if (!still && (walkStart < 0 || now - walkStart > walkLength)) walkStart = now;
      kick();
    };
    const sleep = () => {
      window.clearTimeout(sleepTimer);
      delete el.dataset.awake;
      target.x = 0;
      target.y = 0;
      target.z = 1;
      kick();
    };

    // ---- the lean toward the pointer ----
    const target = { x: 0, y: 0, z: 1 };
    const now_ = { x: 0, y: 0, z: 1 };
    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      target.x = ((e.clientX - b.left) / b.width) * 2 - 1;
      target.y = ((e.clientY - b.top) / b.height) * 2 - 1;
      target.z = 1.025;
      kick();
    };

    // ---- snow ----
    const flakes: Flake[] = [];
    const puffs: Puff[] = [];
    const presses: Press[] = [];
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const newFlake = (top: boolean): Flake => ({
      x: rand(440, 905),
      y: top ? rand(-30, 0) : rand(0, 640),
      r: rand(0.7, 2),
      v: rand(14, 34),
      a: rand(0.35, 0.85),
      phase: rand(0, Math.PI * 2),
      sway: rand(4, 12),
    });
    for (let i = 0; i < 70; i++) flakes.push(newFlake(false));

    // ---- canvas sizing: the canvas covers the cropped painting box exactly ----
    let scale = 1;
    let dpr = 1;
    const resize = () => {
      const b = st.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      scale = b.width / W;
      cv.width = Math.round(b.width * dpr);
      cv.height = Math.round(b.height * dpr);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(st);
    resize();

    // ---- one loop for everything; it stops itself when nothing moves or nobody can see it ----
    let raf = 0;
    let last = 0;
    let visible = true;
    let lastStep = -1;
    function kick() {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }

    function tick(t: number) {
      raf = 0;
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      let busy = false;

      // lean
      if (!still) {
        const k = 1 - Math.pow(0.0015, dt); // smooth, frame-rate independent
        now_.x += (target.x - now_.x) * k;
        now_.y += (target.y - now_.y) * k;
        now_.z += (target.z - now_.z) * k;
        st.style.transform = `translate3d(${(-now_.x * 9).toFixed(2)}px, ${(-now_.y * 6).toFixed(2)}px, 0) scale(${now_.z.toFixed(4)})`;
        if (Math.abs(target.x - now_.x) + Math.abs(target.y - now_.y) + Math.abs(target.z - now_.z) > 0.001) busy = true;
      }

      if (!ctx) return;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (!still) {
        // snow, kept to the village page
        ctx.save();
        ctx.beginPath();
        SNOW_AREA.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = "#fffaf0";
        for (const f of flakes) {
          f.y += f.v * dt;
          f.phase += dt * 0.9;
          const x = f.x + Math.sin(f.phase) * f.sway + now_.x * 4 * f.r;
          if (f.y > 650) Object.assign(f, newFlake(true));
          const edge = Math.min(1, Math.max(0, (905 - x) / 50)) * Math.min(1, Math.max(0, (650 - f.y) / 60));
          ctx.globalAlpha = f.a * edge;
          ctx.beginPath();
          ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        busy = true;

        // the unseen walker: one puff of snow at each print, bottom to top
        if (walkStart >= 0) {
          const step = Math.floor((t - walkStart) / STEP_MS);
          for (let s = lastStep + 1; s <= Math.min(step, PRINTS.length - 1); s++) {
            const [px, py] = PRINTS[s];
            const depth = 0.45 + (0.55 * (py - 410)) / 200;
            presses.push({ x: px, y: py, d: depth, born: t });
            for (let i = 0; i < 9; i++) {
              puffs.push({
                x: px + rand(-5, 5) * depth,
                y: py + rand(-2, 2) * depth,
                vx: rand(-14, 14) * depth,
                vy: rand(-34, -12) * depth,
                r: rand(1, 2.3) * depth,
                born: t,
                life: rand(650, 1000),
              });
            }
          }
          lastStep = step;
          if (step >= PRINTS.length && puffs.length === 0 && presses.length === 0) {
            walkStart = -1;
            lastStep = -1;
          }
        }
        // each print darkens for a moment, as if just pressed into fresh snow
        for (let i = presses.length - 1; i >= 0; i--) {
          const q = presses[i];
          const age = (t - q.born) / 1500;
          if (age >= 1) {
            presses.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = 0.5 * Math.min(1, age * 8) * (1 - age) * (1 - age);
          ctx.fillStyle = "#2a1a12";
          ctx.beginPath();
          ctx.ellipse(q.x, q.y, 7 * q.d, 4.2 * q.d, -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "rgba(40, 50, 80, 0.55)";
        ctx.shadowBlur = 2 * scale * dpr;
        for (let i = puffs.length - 1; i >= 0; i--) {
          const p = puffs[i];
          const age = (t - p.born) / p.life;
          if (age >= 1) {
            puffs.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 30 * dt; // the snow settles back down
          ctx.globalAlpha = 0.9 * (1 - age) * Math.min(1, age * 6);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1 + age * 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }

      if (busy) raf = requestAnimationFrame(tick);
    }

    // ---- pause when off screen or in a background tab ----
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(el);
    const onVis = () => (document.hidden ? (cancelAnimationFrame(raf), (raf = 0)) : kick());
    document.addEventListener("visibilitychange", onVis);

    const onEnter = () => wake();
    if (finePointer) {
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointerleave", sleep);
      if (!still) el.addEventListener("pointermove", onMove);
    }
    // Once, after the painting has settled in, so phones see it too.
    const intro = window.setTimeout(() => wake(5200), 1900);
    kick();

    return () => {
      window.clearTimeout(intro);
      window.clearTimeout(sleepTimer);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", sleep);
      el.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div
      ref={frame}
      className="hero-frame hero-art relative aspect-[5/4] w-full sm:aspect-[16/9] md:absolute md:inset-y-0 md:right-0 md:-z-10 md:aspect-auto md:h-full md:w-[82%] lg:w-[74%]"
    >
      <div ref={stage} className="hero-canvas">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/landing/hero.webp"
          srcSet="/landing/hero-960.webp 960w, /landing/hero.webp 1536w"
          sizes="(min-width: 768px) 80vw, 100vw"
          alt={alt}
          className="absolute inset-0 h-full w-full"
        />
        <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="hero-light absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="lamp-glow" cx="1305" cy="82" r="300" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.85" />
              <stop offset="0.35" stopColor="#ffb85c" stopOpacity="0.28" />
              <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="lamp-pool" cx="1040" cy="575" r="430" gradientTransform="matrix(1 0 0 0.42 0 333.5)" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#ffc47a" stopOpacity="0.3" />
              <stop offset="1" stopColor="#ffc47a" stopOpacity="0" />
            </radialGradient>
            <filter id="beam-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.2" />
            </filter>
          </defs>
          <g className="hero-lamp">
            <circle className="hero-lamp-breath" cx="1305" cy="82" r="300" fill="url(#lamp-glow)" />
            <rect className="hero-lamp-pool" x="560" y="380" width="960" height="400" fill="url(#lamp-pool)" />
          </g>
          <g className="hero-beams" stroke="#ff4a3d" strokeLinecap="round" fill="none">
            <g filter="url(#beam-glow)" strokeWidth="5" opacity="0.8">
              <path pathLength={1} d="M1040 140 L1120 221" />
              <path pathLength={1} d="M1186 140 L1120 221" />
            </g>
            <g strokeWidth="1.4" stroke="#ffd2c8">
              <path pathLength={1} d="M1040 140 L1120 221" />
              <path pathLength={1} d="M1186 140 L1120 221" />
            </g>
          </g>
        </svg>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        <TeaSteam />
      </div>
    </div>
  );
}
