"use client";

import { useId, useState } from "react";
import type { Graph } from "@/exam/types";

const C = 30;
const INK = ["#1d3f8f", "#0f7a5c"];
const show = (v: number) => String(Number(v.toFixed(2))).replace("-", "−");

/**
 * Squared paper with axes. Lines that are done are drawn in full; while one is being plotted,
 * a click (or the arrow keys and Enter) marks the nearest corner of a square.
 */
export default function GraphPad({ graph, done, dots, onMark, shade, className = "" }: {
  graph: Graph;
  /** Which lines are finished. */
  done: number[];
  /** Points marked so far on the line being plotted. */
  dots?: { x: number; y: number }[];
  onMark?: (p: { x: number; y: number }) => void;
  shade?: boolean;
  className?: string;
}) {
  const id = useId();
  const { x: [x0, x1], y: [y0, y1], xStep = 1, yStep = 1 } = graph;
  const [nx, ny] = [Math.round((x1 - x0) / xStep), Math.round((y1 - y0) / yStep)];
  const [L, T, R, B] = [40, 22, 40, 34];
  const [W, H] = [nx * C + L + R, ny * C + T + B];
  const px = (x: number) => L + ((x - x0) / xStep) * C;
  const py = (y: number) => T + ((y1 - y) / yStep) * C;
  const [at, setAt] = useState<{ i: number; j: number } | null>(null);
  const point = (i: number, j: number) => ({ x: Number((x0 + i * xStep).toFixed(4)), y: Number((y0 + j * yStep).toFixed(4)) });
  const near = (e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round((((e.clientX - r.left) / r.width) * W - L) / C);
    const j = Math.round((T + ny * C - ((e.clientY - r.top) / r.height) * H) / C);
    return i >= 0 && i <= nx && j >= 0 && j <= ny ? { i, j } : null;
  };
  const key = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    const now = at ?? { i: Math.round(-x0 / xStep), j: Math.round(-y0 / yStep) };
    if (step) setAt({ i: Math.min(nx, Math.max(0, now.i + step[0])), j: Math.min(ny, Math.max(0, now.j + step[1])) });
    else if (e.key === "Enter" || e.key === " ") onMark?.(point(now.i, now.j));
    else return;
    e.preventDefault();
  };
  // A line goes past its points to the edge of the paper, as a drawn one should.
  const long = (l: Graph["lines"][number]) => {
    const [a, b] = [l.points[0], l.points[l.points.length - 1]];
    const [dx, dy] = [px(b.x) - px(a.x), py(b.y) - py(a.y)];
    const k = (W + H) / Math.hypot(dx, dy);
    return { x1: px(a.x) - dx * k, y1: py(a.y) - dy * k, x2: px(b.x) + dx * k, y2: py(b.y) + dy * k };
  };
  // The label sits beside the last point that has room for it.
  const tag = (l: Graph["lines"][number]) => l.points[l.points.length - 1];
  const cursor = at && onMark ? point(at.i, at.j) : null;

  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={`block w-full select-none rounded bg-[#fffefb] ring-1 ring-[#2b2420]/20 ${onMark ? "cursor-crosshair touch-manipulation focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2d5f9a]" : ""}`}
        role={onMark ? "application" : "img"}
        aria-label={onMark ? "Graph paper. Move with the arrow keys and press Enter to mark a point." : `Graph of ${graph.yName} against ${graph.xName}`}
        tabIndex={onMark ? 0 : undefined}
        onPointerMove={onMark && ((e) => e.pointerType === "mouse" && setAt(near(e)))}
        onPointerLeave={onMark && (() => setAt(null))}
        onClick={onMark && ((e) => {
          const g = near(e);
          if (g) onMark(point(g.i, g.j));
        })}
        onKeyDown={onMark && key}
        data-x0={x0} data-y1={y1} data-c={C} data-xs={xStep} data-ys={yStep}
      >
        <clipPath id={`${id}c`}>
          <rect x={L} y={T} width={nx * C} height={ny * C} />
        </clipPath>
        <g stroke="#9cc3b4" strokeWidth="1">
          {Array.from({ length: nx + 1 }, (_, i) => <path key={`x${i}`} d={`M${L + i * C} ${T}V${T + ny * C}`} />)}
          {Array.from({ length: ny + 1 }, (_, j) => <path key={`y${j}`} d={`M${L} ${T + j * C}H${L + nx * C}`} />)}
        </g>
        {shade && graph.shade && <polygon points={graph.shade.points.map((p) => `${px(p.x)},${py(p.y)}`).join(" ")} fill="#e0b040" opacity="0.4" />}
        <g stroke="#231d18" strokeWidth="2" fill="none">
          <path d={`M${L} ${py(0)}H${L + nx * C + 9}m-6 -4l6 4l-6 4`} />
          <path d={`M${px(0)} ${T + ny * C}V${T - 9}m-4 6l4 -6l4 6`} />
        </g>
        <g fontSize="12" fill="#231d18" textAnchor="middle">
          {Array.from({ length: nx + 1 }, (_, i) => x0 + i * xStep).filter((v) => Math.abs(v) > 1e-9).map((v) => <text key={v} x={px(v)} y={py(0) + 15}>{show(v)}</text>)}
          {Array.from({ length: ny + 1 }, (_, j) => y0 + j * yStep).filter((v) => Math.abs(v) > 1e-9).map((v) => <text key={v} x={px(0) - 6} y={py(v) + 4} textAnchor="end">{show(v)}</text>)}
          <text x={px(0) - 7} y={py(0) + 15}>0</text>
          <text x={px(0) + (y0 < 0 ? 12 : 8)} y={T - 8} textAnchor="start" fontStyle="italic" fontSize="14">{graph.yName}</text>
          <text x={W - 4} y={py(0) - 8} textAnchor="end" fontStyle="italic" fontSize="14">{graph.xName}</text>
        </g>
        <g clipPath={`url(#${id}c)`} strokeWidth="2.6">
          {graph.lines.map((l, k) => (l.given || done.includes(k)) && <line key={k} {...long(l)} stroke={INK[k % 2]} />)}
        </g>
        {graph.lines.map((l, k) =>
          l.given || done.includes(k) ? (
            <g key={k} fill={INK[k % 2]}>
              {l.points.map((p) => <circle key={`${p.x},${p.y}`} cx={px(p.x)} cy={py(p.y)} r="4.5" />)}
              <text x={Math.min(px(tag(l).x) + 8, W - 4 - l.label.length * 6.6)} y={py(tag(l).y) - 9} fontSize="13" fontWeight="600" stroke="#fffefb" strokeWidth="4" paintOrder="stroke">{l.label}</text>
            </g>
          ) : null,
        )}
        {dots?.map((p) => <circle key={`${p.x},${p.y}`} cx={px(p.x)} cy={py(p.y)} r="5" fill="#1d3f8f" />)}
        {cursor && (
          <g pointerEvents="none">
            <circle cx={px(cursor.x)} cy={py(cursor.y)} r="8" fill="none" stroke="#c0392b" strokeWidth="2" />
          </g>
        )}
      </svg>
      {onMark && (
        <p className="mt-1 h-5 text-sm opacity-75" aria-live="polite">
          {cursor ? `Here: (${show(cursor.x)}, ${show(cursor.y)})` : "Point at a corner of a square to see where it is."}
        </p>
      )}
    </div>
  );
}
