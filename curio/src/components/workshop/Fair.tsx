"use client";

import { JOB } from "@/workshop/store";

/**
 * The fairground, drawn in plain shapes until the paintings are made. Stalls stay dark until
 * they're mended, then light up and stay lit. The "camera" can move in on one stall.
 */
const GROUND = 640;
const SPOTS = [
  { x: 190, cloth: "#c8423a", trim: "#f3d9a0" },
  { x: 400, cloth: "#3c6db0", trim: "#f5c45a" },
  { x: 590, cloth: "#b8467a", trim: "#f7e3c2" },
  { x: 770, cloth: "#2f8a6b", trim: "#f3c14e" },
  { x: 950, cloth: "#d07a2b", trim: "#f9ead0" },
  { x: 1120, cloth: "#7a4fa3", trim: "#f2b94b" },
  { x: 1275, cloth: "#5d6b78", trim: "#d9d2c2" },
];
const ALL = [...JOB.stalls.map((s) => s.name), ...JOB.soon.map((s) => s.name)];

function Stall({ i, lit }: { i: number; lit: boolean }) {
  const { x, cloth, trim } = SPOTS[i];
  const w = 132;
  const top = GROUND - 150;
  const strips = 6;
  return (
    <g transform={`translate(${x} 0)`}>
      {lit && (
        <g className="fair-lit">
          <ellipse cx="0" cy={GROUND + 8} rx="150" ry="34" fill="url(#pool)" />
          <circle cx="0" cy={GROUND - 70} r="170" fill="url(#halo)" />
        </g>
      )}
      <rect x={-w / 2 + 6} y={top + 30} width={w - 12} height={GROUND - top - 30} fill={lit ? "#7c4b28" : "#120c1d"} />
      {lit && <rect x={-w / 2 + 14} y={top + 40} width={w - 28} height="66" fill="#ffcf73" className="fair-lit" />}
      {/* A few shapes inside, so each stall is its own. */}
      <g fill={lit ? "#5a2a18" : "#1d1430"}>
        {i === 0 && <path d={`M-38 ${GROUND - 46} h76 v8 h-76 z M-24 ${GROUND - 46} v-18 h16 v18 z M6 ${GROUND - 46} l22 -20 l8 8 l-14 12 z`} />}
        {i === 1 && [-30, 0, 30].map((d) => <path key={d} d={`M${d} ${top + 40} v20 m-8 22 l8 -18 l8 18 z`} stroke={lit ? "#5a2a18" : "#1d1430"} strokeWidth="3" />)}
        {i > 1 && [-34, -6, 22].map((d, k) => <rect key={d} x={d} y={GROUND - 62 - 8 * (k % 2)} width="18" height={18 + 8 * (k % 2)} rx="4" />)}
      </g>
      <rect x={-w / 2} y={GROUND - 44} width={w} height="44" fill={lit ? "#8a5730" : "#1a1228"} />
      <rect x={-w / 2} y={GROUND - 46} width={w} height="6" fill={lit ? "#c98b4f" : "#2a1d3d"} />
      {Array.from({ length: strips }, (_, k) => {
        const a = -w / 2 - 12 + (k * (w + 24)) / strips;
        const b = a + (w + 24) / strips;
        const colour = k % 2 ? trim : cloth;
        return (
          <path
            key={k}
            d={`M${a * 0.72} ${top} L${b * 0.72} ${top} L${b} ${top + 34} q${-(b - a) / 2} 14 ${-(b - a)} 0 z`}
            fill={colour}
            opacity={lit ? 1 : 0.2}
          />
        );
      })}
      <line x1={-w / 2 + 2} y1={top + 30} x2={-w / 2 + 2} y2={GROUND} stroke={lit ? "#d9a441" : "#2a1d3d"} strokeWidth="5" />
      <line x1={w / 2 - 2} y1={top + 30} x2={w / 2 - 2} y2={GROUND} stroke={lit ? "#d9a441" : "#2a1d3d"} strokeWidth="5" />
    </g>
  );
}

export default function Fair({ lit, at = null, names = false, dim = 0 }: { lit: number; at?: number | null; names?: boolean; dim?: number }) {
  // Move in on the stall, keeping the picture's edges off the screen.
  const zoom = at === null ? 1 : 2.1;
  const fx = at === null ? 688 : Math.min(1376 - 688 / zoom, Math.max(688 / zoom, SPOTS[at].x + 60));
  const fy = at === null ? 384 : Math.min(768 - 384 / zoom, Math.max(384 / zoom, GROUND - 110));
  return (
    <div className="absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 1376 768" className="h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#140e28" />
            <stop offset="0.6" stopColor="#33214f" />
            <stop offset="0.86" stopColor="#6b3b5c" />
          </linearGradient>
          <radialGradient id="halo">
            <stop offset="0" stopColor="#ffc860" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ff9d2e" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="pool">
            <stop offset="0" stopColor="#ffcf73" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffcf73" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="fair-cam" style={{ transform: `translate(688px, 384px) scale(${zoom}) translate(${-fx}px, ${-fy}px)` }}>
          <rect width="1376" height="768" fill="url(#sky)" />
          {Array.from({ length: 46 }, (_, i) => (
            <circle key={i} cx={(i * 367) % 1376} cy={(i * 149) % 380} r={i % 5 ? 1.3 : 2.2} fill="#fff2d6" opacity={0.25 + (i % 4) * 0.15} />
          ))}
          <path d="M1130 92 a46 46 0 1 0 44 66 a38 38 0 1 1 -44 -66 z" fill="#f8ecd4" opacity="0.85" />
          {/* The giant wheel, stopped halfway round. */}
          <g transform="translate(905 318)" stroke="#1c1230" fill="none">
            <path d="M0 0 L-92 330 M0 0 L92 330" strokeWidth="11" />
            <circle r="212" strokeWidth="8" />
            <circle r="186" strokeWidth="4" />
            {Array.from({ length: 12 }, (_, i) => {
              const t = (i * Math.PI) / 6 + 0.16;
              const [x, y] = [212 * Math.cos(t), 212 * Math.sin(t)];
              return (
                <g key={i}>
                  <line x1="0" y1="0" x2={x} y2={y} strokeWidth="4" />
                  <path d={`M${x - 17} ${y + 12} h34 l-5 20 h-24 z`} fill="#1c1230" strokeWidth="2" />
                </g>
              );
            })}
            <circle r="15" fill="#1c1230" />
          </g>
          <path d="M0 610 q200 -34 430 -10 t480 -6 t466 4 V768 H0 z" fill="#1b1230" />
          {/* Strings of bulbs between poles. */}
          {SPOTS.slice(0, -1).map((s, i) => {
            const b = SPOTS[i + 1];
            const m = (s.x + b.x) / 2;
            const on = i + 1 < lit;
            return (
              <g key={i}>
                <path d={`M${s.x} 470 Q${m} 516 ${b.x} 470`} fill="none" stroke="#0e0918" strokeWidth="2.5" />
                {[0.18, 0.34, 0.5, 0.66, 0.82].map((t) => (
                  <circle key={t} cx={s.x + (b.x - s.x) * t} cy={474 + 92 * t * (1 - t)} r="4.5" fill={on ? "#ffd76a" : "#382852"} className={on ? "fair-lit" : undefined} />
                ))}
              </g>
            );
          })}
          <rect y={GROUND} width="1376" height="128" fill="#150e24" />
          {SPOTS.map((_, i) => (
            <Stall key={i} i={i} lit={i < lit} />
          ))}
          {names &&
            SPOTS.map((s, i) => (
              <g key={i}>
                <text x={s.x} y={GROUND + 30} textAnchor="middle" fontSize="17" fontWeight="600" fill={i < lit ? "#ffd98a" : i === lit ? "#f8ecd4" : "#a695b5"}>
                  {ALL[i].replace(/^The /, "").replace(/^./, (c) => c.toUpperCase())}
                </text>
                {i === lit && <path d={`M${s.x - 11} 446 h22 l-11 15 z`} fill="#f2a73b" className="ring-post" />}
              </g>
            ))}
        </g>
      </svg>
      {dim > 0 && <div className="absolute inset-0 bg-[#140d20]" style={{ opacity: dim }} />}
    </div>
  );
}
