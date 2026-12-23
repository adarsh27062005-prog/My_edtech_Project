"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { JOB } from "@/workshop/store";

/**
 * The fairground. Every scene is one painting, made with all its lights on. Shown twice: once
 * darkened, and once as painted on top, wherever the player has brought the light back.
 */
const W = 1536;
const H = 864;

/** Where each stall stands in the big painting, and how far its light reaches. */
const SPOTS = [
  { x: 122, y: 470, rx: 150, ry: 260 },
  { x: 345, y: 470, rx: 150, ry: 260 },
  { x: 560, y: 470, rx: 150, ry: 260 },
  { x: 812, y: 440, rx: 190, ry: 340 },
  { x: 1047, y: 490, rx: 140, ry: 230 },
  { x: 1246, y: 480, rx: 150, ry: 250 },
  { x: 1440, y: 490, rx: 150, ry: 250 },
  { x: 1045, y: 205, rx: 270, ry: 250 },
];
const pc = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`;
const pool = (s: (typeof SPOTS)[number]) => `radial-gradient(ellipse ${pc(s.rx, W)} ${pc(s.ry, H)} at ${pc(s.x, W)} ${pc(s.y, H)}, #000 45%, transparent 100%)`;
const masked = (m: string): CSSProperties => ({ maskImage: m, WebkitMaskImage: m });

/** A painting that fills the stage. */
function Scene({ src, className = "", style }: { src: string; className?: string; style?: CSSProperties }) {
  return <div className={`absolute inset-0 bg-cover bg-center ${className}`} style={{ backgroundImage: `url(/game/bg/mela-${src}.webp)`, ...style }} />;
}

/** Lights running round the wheel, over the painted bulbs. */
function Chase({ big }: { big: boolean }) {
  const rings = big
    ? [
        { cx: 761, cy: 323, rx: 389, ry: 286, c: "#fff3c4", n: 22 },
        { cx: 772, cy: 306, rx: 298, ry: 219, c: "#ffd3e2", n: 18 },
        { cx: 779, cy: 293, rx: 232, ry: 171, c: "#d6fff0", n: 14 },
      ]
    : [
        { cx: 1042, cy: 215, rx: 158, ry: 163, c: "#ffe6f2", n: 16 },
        { cx: 1042, cy: 215, rx: 104, ry: 107, c: "#e1f4ff", n: 12 },
      ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="wheel-chase absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <mask id="wheel-legs">
          <rect width={W} height={H} fill="#fff" />
          {big ? <path d="M742 345 H775 L640 800 H530 z M825 345 H858 L1150 860 H1050 z" fill="#000" /> : <path d="M655 180 H968 V700 H655 z" fill="#000" />}
        </mask>
      </defs>
      <g mask="url(#wheel-legs)">
        {rings.map((r, i) => (
          <ellipse
            key={i}
            cx={r.cx}
            cy={r.cy}
            rx={r.rx}
            ry={r.ry}
            transform={big ? `rotate(24 ${r.cx} ${r.cy})` : undefined}
            fill="none"
            stroke={r.c}
            strokeWidth={big ? 17 : 7}
            strokeLinecap="round"
            pathLength={r.n * 10}
            strokeDasharray="0.1 9.9"
          />
        ))}
      </g>
    </svg>
  );
}

/** Bua's torch, in the player's hand: a patch of light that follows the pointer over a dark stall. */
function Torch({ src }: { src: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = box.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--tx", `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty("--ty", `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <div ref={box} className="absolute inset-0">
      <Scene src={src} style={{ opacity: 0.85, ...masked("radial-gradient(ellipse 17% 30% at var(--tx, 50%) var(--ty, 34%), #000 25%, transparent 100%)") }} />
    </div>
  );
}

export default function Fair({
  lit,
  at = null,
  names = false,
  dim = 0,
  ended = false,
  ride = false,
  out = false,
}: {
  lit: number;
  /** The stall we're standing at; without it, the whole fairground. */
  at?: number | null;
  names?: boolean;
  /** How far to darken the picture, when something else matters more. */
  dim?: number;
  /** The whole night is over: the mela from the top of the wheel. */
  ended?: boolean;
  /** The main fuse has gone: everything that was lit is dark again. */
  out?: boolean;
  /** Up on the giant wheel. */
  ride?: boolean;
}) {
  if (ended || ride)
    return (
      <div className="absolute inset-0 overflow-hidden bg-[#0c0817]">
        <div className={ride ? "ride-in absolute inset-0" : "absolute inset-0"}>
          <Scene src="ride" />
        </div>
        {dim > 0 && <div className="absolute inset-0 bg-[#140d20]" style={{ opacity: dim }} />}
      </div>
    );
  const all = lit >= SPOTS.length;
  const close = at;
  const src = close === null ? "fair" : JOB.stalls[close].id;
  const on = close !== null && close < lit;
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0c0817]">
      <div key={src} className="fair-in absolute inset-0">
        <Scene src={src} className="fair-dark" />
        {close === null && !out && (all ? <Scene src={src} /> : SPOTS.slice(0, lit).map((s, i) => <Scene key={i} src={src} className={i === lit - 1 ? "fair-lit" : ""} style={masked(pool(s))} />))}
        {close !== null && (on ? <Scene src={src} className="fair-lit" /> : close > 0 && dim === 0 && <Torch src={src} />)}
        {(close === null ? all : close === SPOTS.length - 1 && on) && <Chase big={close !== null} />}
      </div>
      {names && (
        <>
          {SPOTS.map((s, i) => {
            const wheel = i === SPOTS.length - 1;
            return (
              <div
                key={i}
                className="absolute flex w-[13cqw] -translate-x-1/2 flex-col items-center text-center"
                style={{ left: pc(s.x, W), top: wheel ? "10.5%" : "75.5%" }}
              >
                {i === lit && !wheel && <span className="ring-post absolute -top-[3.4cqh] text-[max(1.5cqw,11px)] leading-none text-[var(--marigold)]">▲</span>}
                <span
                  className={`rounded-[0.35cqw] px-[0.6cqw] py-[0.15cqw] text-[max(1.02cqw,10.5px)] font-semibold leading-tight [text-shadow:0_0.1cqw_0.4cqw_#000] ${i < lit && !out ? "text-[#ffd98a]" : i === lit ? "bg-[var(--night)]/80 text-[var(--cream)]" : "text-[#b7a8c6]"}`}
                >
                  {JOB.stalls[i].name.replace(/^The /, "").replace(/^./, (c) => c.toUpperCase())}
                </span>
                {i === lit && wheel && <span className="ring-post text-[max(1.5cqw,11px)] leading-none text-[var(--marigold)]">▼</span>}
              </div>
            );
          })}
        </>
      )}
      {dim > 0 && <div className="absolute inset-0 bg-[#140d20]" style={{ opacity: dim }} />}
    </div>
  );
}
