"use client";

import { useState } from "react";
import { beamEnds, type Point } from "@/heist/check";
import type { Equation } from "@/heist/math/linear";
import type { Grid } from "@/heist/types";

export interface Beam {
  eq: Equation;
  slot: 0 | 1;
  /** Drawn dashed and a hair apart, so two beams on top of each other both show. */
  ghost?: boolean;
}

export interface Mark {
  p: Point;
  kind: "a" | "b" | "bad" | "cut";
}

const COLORS = ["var(--beam-a)", "var(--beam-b)"];

/**
 * The CCTV screen: a coordinate grid where equations show as laser beams.
 * Whole-number points are clickable when `onPick` is given.
 */
export function Graph({
  grid,
  letters,
  axisNames,
  beams,
  marks = [],
  onPick,
  size = 34,
}: {
  grid: Grid;
  letters: [string, string];
  axisNames?: [string, string];
  beams: Beam[];
  marks?: Mark[];
  onPick?: (p: Point) => void;
  /** Width in cqw. */
  size?: number;
}) {
  const [hover, setHover] = useState<Point | null>(null);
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

  return (
    <div className="relative" style={{ width: `${size}cqw` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Camera screen grid">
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
          <text key={`lx${x}`} x={X(x)} y={Y(grid.y[0]) + 18} textAnchor="middle" fontSize="13" fill="#8fe0c4" opacity="0.75" className="math">
            {x}
          </text>
        ))}
        {ys.map((y) => (
          <text key={`ly${y}`} x={X(grid.x[0]) - 10} y={Y(y) + 4} textAnchor="end" fontSize="13" fill="#8fe0c4" opacity="0.75" className="math">
            {y}
          </text>
        ))}
        <text x={X(grid.x[1])} y={Y(grid.y[0]) + 36} textAnchor="end" fontSize="14" fill="#c9f5e4" className="math" fontStyle="italic">
          {letters[0]}
          {axisNames ? `: ${axisNames[0]}` : ""}
        </text>
        <text x={8} y={16} fontSize="14" fill="#c9f5e4" className="math" fontStyle="italic">
          {letters[1]}
          {axisNames ? `: ${axisNames[1]}` : ""}
        </text>

        {beams.map((b, i) => {
          const ends = beamEnds(b.eq, letters, grid);
          if (!ends) return null;
          const off = b.ghost ? 3 : 0;
          const [p, q] = ends;
          const line = { x1: X(p.x) + off, y1: Y(p.y) + off, x2: X(q.x) + off, y2: Y(q.y) + off };
          return (
            <g key={`${i}-${b.slot}-${b.ghost ? "g" : ""}`}>
              <line {...line} stroke={COLORS[b.slot]} strokeWidth="9" opacity="0.5" filter="url(#glow)" pathLength={1} className="beam-draw" />
              <line
                {...line}
                stroke={COLORS[b.slot]}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray={b.ghost ? "8 7" : undefined}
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
          if (m.kind === "cut")
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r="13" fill="none" stroke="#fff" strokeWidth="2.5" />
                <circle cx={cx} cy={cy} r="5" fill="#fff" />
              </g>
            );
          return <circle key={i} cx={cx} cy={cy} r="7" fill={COLORS[m.kind === "a" ? 0 : 1]} stroke="#fff" strokeWidth="2" />;
        })}

        {onPick &&
          xs.map((x) =>
            ys.map((y) => (
              <circle
                key={`h${x},${y}`}
                cx={X(x)}
                cy={Y(y)}
                r={cell * 0.42}
                fill={hover && hover.x === x && hover.y === y ? "rgba(201,245,228,0.16)" : "transparent"}
                className="cursor-crosshair"
                onPointerEnter={() => setHover({ x, y })}
                onPointerLeave={() => setHover(null)}
                onClick={() => onPick({ x, y })}
              />
            )),
          )}
        {onPick && hover && (
          <text x={X(hover.x) + 12} y={Y(hover.y) - 12} fontSize="14" fill="#fff" className="math" pointerEvents="none">
            ({hover.x}, {hover.y})
          </text>
        )}
      </svg>
    </div>
  );
}
