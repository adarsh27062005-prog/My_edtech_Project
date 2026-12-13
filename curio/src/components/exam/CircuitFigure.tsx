"use client";

import { Symbol } from "@/components/workshop/BoardView";
import type { CircuitDrawing } from "@/exam/types";
import { drawnPart } from "@/workshop/drawing";

/** A circuit printed in a question: resistors on slanting wires, the way exam papers draw them. */
export default function CircuitFigure({ figure, className = "" }: { figure: CircuitDrawing; className?: string }) {
  const meet = new Map<string, number>();
  for (const e of figure.edges) for (const p of [e.a, e.b]) meet.set(p, (meet.get(p) ?? 0) + 1);
  return (
    <svg viewBox={`0 0 ${figure.w} ${figure.h}`} className={`w-full text-[#231d18] ${className}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" role="img" aria-label={figure.alt}>
      {figure.edges.map((e) => {
        const [x, y] = figure.at[e.a], [u, v] = figure.at[e.b];
        const L = Math.hypot(u - x, v - y);
        const turn = (Math.atan2(v - y, u - x) * 180) / Math.PI;
        const [nx, ny] = [-(v - y) / L, (u - x) / L];
        const off = (e.kind === "battery" ? 36 : Math.abs(nx) > 0.3 ? 18 : 24) * (e.below ? 1 : -1);
        // Beside a slanting wire the label starts (or ends) clear of it, however long it is.
        const side = nx * off;
        return (
          <g key={e.a + e.b + (e.text ?? "")}>
            <g transform={`translate(${x} ${y}) rotate(${turn})`}>
              <Symbol p={e.kind === "battery" ? { ...drawnPart("cell"), volts: 6 } : drawnPart(e.kind)} L={L} turn={turn} />
            </g>
            {e.text && (
              <text x={(x + u) / 2 + nx * off} y={(y + v) / 2 + ny * off + 5} textAnchor={side > 6 ? "start" : side < -6 ? "end" : "middle"} fontSize="15" fill="currentColor" stroke="none">
                {e.text}
              </text>
            )}
          </g>
        );
      })}
      {Object.entries(figure.at).map(([name, [x, y]]) => (
        <g key={name} stroke="none" fill="currentColor">
          {(meet.get(name) ?? 0) > 2 && <circle cx={x} cy={y} r="3.6" />}
          {figure.names?.[name] && (
            <text x={x + figure.names[name][0]} y={y + figure.names[name][1]} textAnchor="middle" fontSize="17" fontWeight="700">
              {name}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
