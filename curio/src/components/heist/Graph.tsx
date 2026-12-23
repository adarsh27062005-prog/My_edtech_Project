"use client";

import { useId, useRef, useState } from "react";
import { beamEnds, type Point } from "@/heist/check";
import type { Equation } from "@/heist/math/linear";
import { parseQ, toNumber } from "@/heist/math/rational";
import type { Grid } from "@/heist/types";

export interface Beam {
  eq: Equation;
  slot: 0 | 1;
  /** Lies on top of the other beam: drawn as dashes along it, so both colours show on one line. */
  ghost?: boolean;
}

export interface Mark {
  p: Point;
  /** "blur": a crossing that falls between grid points, drawn fuzzy on purpose. */
  kind: "a" | "b" | "bad" | "cut" | "blur";
}

const COLORS = ["var(--beam-a)", "var(--beam-b)"];
/** Tallest the screen may be, in cqw (the stage is 56 cqw tall). */
const MAX_H = 32;

/**
 * The CCTV screen: a coordinate grid where equations show as laser beams.
 * Whole-number points are clickable when `onPick` is given; a typed-point box under the
 * screen does the same job for keyboard and screen-reader users.
 */
export function Graph({
  grid,
  letters,
  axisNames,
  beams,
  marks = [],
  onPick,
  size = 34,
  decimals = false,
}: {
  grid: Grid;
  letters: [string, string];
  axisNames?: [string, string];
  beams: Beam[];
  marks?: Mark[];
  onPick?: (p: Point) => void;
  /** Width in cqw. */
  size?: number;
  /** Typed points may fall between the grid lines. */
  decimals?: boolean;
}) {
  const [hover, setHover] = useState<Point | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const nx = grid.x[1] - grid.x[0];
  const ny = grid.y[1] - grid.y[0];
  const cell = 40;
  const pad = { l: 46, r: 22, t: 34, b: 44 };
  const W = pad.l + nx * cell + pad.r;
  const H = pad.t + ny * cell + pad.b;
  const X = (x: number) => pad.l + (x - grid.x[0]) * cell;
  const Y = (y: number) => pad.t + (grid.y[1] - y) * cell;
  const xs = Array.from({ length: nx + 1 }, (_, i) => grid.x[0] + i);
  const ys = Array.from({ length: ny + 1 }, (_, i) => grid.y[0] + i);
  /** The grid point nearest to where the pointer is. */
  const nearest = (e: { clientX: number; clientY: number }): Point | null => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const clamp = (v: number, r: [number, number]) => Math.min(r[1], Math.max(r[0], v));
    return { x: clamp(Math.round((q.x - pad.l) / cell) + grid.x[0], grid.x), y: clamp(grid.y[1] - Math.round((q.y - pad.t) / cell), grid.y) };
  };

  return (
    // Never taller than MAX_H, so a tall grid plus the typing row still fits above the feedback line.
    <div className="relative" style={{ width: `min(${size}cqw, ${((MAX_H * W) / H).toFixed(2)}cqw)` }}>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Camera screen grid">
        <defs>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
          <radialGradient id="screen" cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="#0f2b26" />
            <stop offset="100%" stopColor="#06120f" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width={W} height={H} rx="10" fill="url(#screen)" />
        {/* Scan lines, faint. */}
        <g opacity="0.07">
          {Array.from({ length: Math.ceil(H / 4) }, (_, i) => (
            <rect key={i} x="0" y={i * 4} width={W} height="1.2" fill="#bff5e0" />
          ))}
        </g>
        {xs.map((x) => (
          <line key={`gx${x}`} x1={X(x)} x2={X(x)} y1={Y(grid.y[0])} y2={Y(grid.y[1])} stroke="#8fe0c4" strokeOpacity={x === 0 ? 0.55 : 0.13} />
        ))}
        {ys.map((y) => (
          <line key={`gy${y}`} y1={Y(y)} y2={Y(y)} x1={X(grid.x[0])} x2={X(grid.x[1])} stroke="#8fe0c4" strokeOpacity={y === 0 ? 0.55 : 0.13} />
        ))}
        {xs.map((x) => (
          <text key={`lx${x}`} x={X(x)} y={Y(grid.y[0]) + 18} textAnchor="middle" fontSize="13" fill="#8fe0c4" opacity="0.75" className="math pointer-coarse:text-[20px]">
            {x}
          </text>
        ))}
        {ys.map((y) => (
          <text key={`ly${y}`} x={X(grid.x[0]) - 10} y={Y(y) + 4} textAnchor="end" fontSize="13" fill="#8fe0c4" opacity="0.75" className="math pointer-coarse:text-[20px]">
            {y}
          </text>
        ))}
        <text x={X(grid.x[1])} y={Y(grid.y[0]) + 38} textAnchor="end" fontSize="14" fill="#c9f5e4" className="math pointer-coarse:text-[20px]" fontStyle="italic">
          {letters[0]}
          {axisNames ? `: ${axisNames[0]}` : ""}
        </text>
        <text x={8} y={16} fontSize="14" fill="#c9f5e4" className="math pointer-coarse:text-[20px]" fontStyle="italic">
          {letters[1]}
          {axisNames ? `: ${axisNames[1]}` : ""}
        </text>

        {beams.map((b, i) => {
          const ends = beamEnds(b.eq, letters, grid);
          if (!ends) return null;
          // Two beams on one line: the first is drawn wide and the second as dashes inside it.
          const under = !b.ghost && beams.some((o) => o.ghost);
          const [p, q] = ends;
          const line = { x1: X(p.x), y1: Y(p.y), x2: X(q.x), y2: Y(q.y) };
          return (
            <g key={`${i}-${b.slot}-${b.ghost ? "g" : ""}`}>
              {!b.ghost && <line {...line} stroke={COLORS[b.slot]} strokeWidth="9" opacity="0.5" filter="url(#glow)" pathLength={1} className="beam-draw" />}
              <line
                {...line}
                stroke={COLORS[b.slot]}
                strokeWidth={under ? 7 : b.ghost ? 4 : 2.6}
                strokeLinecap={b.ghost ? "butt" : "round"}
                strokeDasharray={b.ghost ? "13 13" : undefined}
                pathLength={b.ghost ? undefined : 1}
                className={b.ghost ? "" : "beam-draw"}
              />
            </g>
          );
        })}

        {marks.map((m, i) => {
          const cx = X(m.p.x);
          const cy = Y(m.p.y);
          if (m.kind === "bad")
            return (
              <g key={i} stroke="#ff8a80" strokeWidth="3" strokeLinecap="round">
                <line x1={cx - 7} y1={cy - 7} x2={cx + 7} y2={cy + 7} />
                <line x1={cx - 7} y1={cy + 7} x2={cx + 7} y2={cy - 7} />
              </g>
            );
          if (m.kind === "blur")
            return (
              <g key={i} pointerEvents="none">
                <circle cx={cx} cy={cy} r="20" fill="#fff" opacity="0.22" filter="url(#glow)" />
                <circle cx={cx} cy={cy} r="14" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="3 4" opacity="0.85" />
                <text x={cx + 18} y={cy - 16} fontSize="15" fill="#fff" className="math">
                  ?
                </text>
              </g>
            );
          if (m.kind === "cut")
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r="13" fill="none" stroke="#fff" strokeWidth="2.5" />
                <circle cx={cx} cy={cy} r="5" fill="#fff" />
              </g>
            );
          return <circle key={i} cx={cx} cy={cy} r="7" fill={COLORS[m.kind === "a" ? 0 : 1]} stroke="#fff" strokeWidth="2" />;
        })}

        {onPick && (
          // One target over the whole grid: a tap or click picks the nearest grid point, so a
          // finger doesn't have to land on a dot a few pixels wide.
          <rect
            x={X(grid.x[0]) - cell / 2}
            y={Y(grid.y[1]) - cell / 2}
            width={nx * cell + cell}
            height={ny * cell + cell}
            fill="transparent"
            className="cursor-crosshair"
            onPointerMove={(e) => setHover(nearest(e))}
            onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
            onClick={(e) => {
              const p = nearest(e);
              if (p) onPick(p);
            }}
          />
        )}
        {onPick && hover && <circle cx={X(hover.x)} cy={Y(hover.y)} r={cell * 0.3} fill="rgba(201,245,228,0.18)" stroke="rgba(201,245,228,0.5)" pointerEvents="none" />}
        {onPick && hover && (
          <text x={X(hover.x) + 12} y={Y(hover.y) - 12} fontSize="14" fill="#fff" className="math" pointerEvents="none">
            ({hover.x}, {hover.y})
          </text>
        )}
      </svg>
      {onPick && <PointTyper grid={grid} letters={letters} onPick={onPick} decimals={decimals} />}
    </div>
  );
}

/** Type a point instead of clicking it: same rules, same `onPick`. */
function PointTyper({ grid, letters, onPick, decimals }: { grid: Grid; letters: [string, string]; onPick: (p: Point) => void; decimals: boolean }) {
  const id = useId();
  const [x, setX] = useState("");
  const [y, setY] = useState("");
  const [err, setErr] = useState("");
  const range = `${grid.x[0]} to ${grid.x[1]}`;
  const read = (s: string, r: [number, number]) => {
    const v = parseQ(s);
    if (!v || (v.d !== 1 && !decimals)) return null;
    const n = toNumber(v);
    return n >= r[0] && n <= r[1] ? n : null;
  };
  const box =
    "heist-focus math w-[4.2cqw] rounded-[0.35cqw] border border-[#8fe0c4]/40 bg-black/30 px-[0.5cqw] py-[0.25cqw] text-center text-[#c9f5e4] outline-none";
  return (
    <form
      className="mt-[0.7cqw] flex flex-wrap items-center gap-x-[0.5cqw] gap-y-[0.3cqw] text-[max(0.95em,10.5px)] text-[var(--chalk-dim)]"
      onSubmit={(e) => {
        e.preventDefault();
        const px = read(x, grid.x);
        const py = read(y, grid.y);
        if (px === null || py === null) {
          setErr(`Type ${decimals ? "numbers" : "whole numbers"}: ${letters[0]} from ${range}, ${letters[1]} from ${grid.y[0]} to ${grid.y[1]}.`);
          return;
        }
        setErr("");
        onPick({ x: px, y: py });
      }}
    >
      <span>Or type a point:</span>
      <span className="math text-[#c9f5e4]">(</span>
      <label htmlFor={`${id}x`} className="sr-only">
        {letters[0]}
      </label>
      <input id={`${id}x`} value={x} onChange={(e) => setX(e.target.value)} inputMode="numeric" autoComplete="off" placeholder={letters[0]} className={box} />
      <span className="math text-[#c9f5e4]">,</span>
      <label htmlFor={`${id}y`} className="sr-only">
        {letters[1]}
      </label>
      <input id={`${id}y`} value={y} onChange={(e) => setY(e.target.value)} inputMode="numeric" autoComplete="off" placeholder={letters[1]} className={box} />
      <span className="math text-[#c9f5e4]">)</span>
      <button type="submit" className="heist-focus ml-[0.4cqw] rounded-[0.35cqw] border border-[#8fe0c4]/50 px-[0.9cqw] py-[0.2cqw] text-[#c9f5e4] hover:bg-white/10">
        Place
      </button>
      {err && (
        <span role="alert" className="basis-full text-[#ffb4ab]">
          {err}
        </span>
      )}
    </form>
  );
}
