"use client";

import { useEffect, useRef } from "react";

/**
 * A few faint flakes drifting over the dark side of the hero, so the painting's snow
 * reaches the words. Sparse on purpose: it sits behind the text and must never compete with it.
 * Pauses off screen and in background tabs; nothing at all with reduced motion.
 */
export default function SnowField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const b = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = b.width;
      h = b.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    resize();

    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const count = () => Math.round(Math.min(46, (w * h) / 26000));
    const flake = (top: boolean) => ({
      x: rand(0, w),
      y: top ? rand(-20, 0) : rand(0, h),
      r: rand(0.6, 1.7),
      v: rand(9, 22),
      a: rand(0.12, 0.42),
      p: rand(0, Math.PI * 2),
      s: rand(6, 16),
    });
    const flakes = Array.from({ length: count() }, () => flake(false));

    let raf = 0;
    let last = performance.now();
    let visible = true;
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#f4ecdc";
      for (const f of flakes) {
        f.y += f.v * dt;
        f.p += dt * 0.7;
        if (f.y > h + 4) Object.assign(f, flake(true));
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(f.p) * f.s, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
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
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none ${className}`} />;
}
