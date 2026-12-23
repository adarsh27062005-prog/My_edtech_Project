"use client";

import { useState } from "react";
import { Symbol, SymbolIcon } from "@/components/workshop/BoardView";
import { sfx } from "@/game/audio/sound";
import { allGaps, ends, type Board, type Gap, type Size } from "@/workshop/circuit";
import { drawnPart, NAMES, type Drawn } from "@/workshop/drawing";

const L = 100;
const PAD = 34;

/**
 * Paper for drawing a circuit diagram: choose a symbol, then click between two dots to draw it
 * there. Clicking the same symbol again turns a cell round; the rubber takes things off.
 * Sizes are in em, so the same pad fits the game's stage and an ordinary page.
 */
export default function CircuitPad({
  size,
  tools,
  board,
  onChange,
  look = [],
  locked = false,
  side = false,
  view = false,
  className = "",
}: {
  size: Size;
  tools: Drawn[];
  board: Board;
  onChange: (b: Board) => void;
  /** Dots to ring in red. */
  look?: string[];
  locked?: boolean;
  /** Symbols in two columns beside the paper, for a wide, low space. */
  side?: boolean;
  /** Only the finished diagram, with nothing to press. */
  view?: boolean;
  className?: string;
}) {
  const [tool, setTool] = useState<Drawn | "rubber">("wire");
  const W = (size.cols - 1) * L + PAD * 2;
  const H = (size.rows - 1) * L + PAD * 2;
  const xy = (post: string) => post.split(",").map((v) => Number(v) * L + PAD) as [number, number];
  const down = (g: Gap) => g[0] === "v";

  const tap = (g: Gap) => {
    if (locked) return;
    const have = board[g];
    const next = { ...board };
    if (tool === "rubber" || (have && have.kind === tool && tool !== "cell")) {
      if (!have) return;
      delete next[g];
      sfx.dial();
    } else if (have && have.kind === "cell" && tool === "cell") {
      next[g] = { ...have, flip: !have.flip };
      sfx.dial();
    } else {
      next[g] = drawnPart(tool);
      sfx.pin();
    }
    onChange(next);
  };
  const say = (g: Gap) => {
    const [d, c, r] = g.split(":");
    const where = d === "h" ? `Row ${Number(r) + 1}, space ${Number(c) + 1} across` : `Column ${Number(c) + 1}, space ${Number(r) + 1} down`;
    return `${where}: ${board[g] ? NAMES[board[g].kind as Drawn] : "empty"}`;
  };
  const meet = new Map<string, number>();
  for (const g of Object.keys(board)) for (const p of ends(g)) meet.set(p, (meet.get(p) ?? 0) + 1);
  const toolLook = (on: boolean) =>
    `flex flex-col items-center rounded-[0.4em] border px-[0.5em] py-[0.25em] leading-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d5f9a] disabled:opacity-50 ${on ? "border-[#2d5f9a] bg-[#dbe7f5]" : "border-[#231d18]/20 bg-white hover:bg-[#eef3f9]"}`;

  return (
    <div className={`text-[#1d2b45] ${side ? "flex items-center gap-[1em]" : ""} ${className}`}>
      {!view && (
        <div role="group" aria-label="Symbols to draw" className={side ? "grid shrink-0 grid-cols-2 gap-[0.4em]" : "mb-[0.6em] flex flex-wrap gap-[0.4em]"}>
          {tools.map((t) => (
            <button key={t} type="button" disabled={locked} aria-pressed={tool === t} onClick={() => setTool(t)} className={toolLook(tool === t)}>
              <SymbolIcon p={t === "key" ? { ...drawnPart(t), closed: true } : drawnPart(t)} className="h-[1.7em] w-[3.4em]" />
              <span className="text-[max(0.8em,10.5px)]">{NAMES[t]}</span>
            </button>
          ))}
          <button type="button" disabled={locked} aria-pressed={tool === "rubber"} onClick={() => setTool("rubber")} className={toolLook(tool === "rubber")}>
            <svg viewBox="0 -13 50 26" className="h-[1.7em] w-[3.4em]" aria-hidden>
              <rect x="10" y="-7" width="30" height="14" rx="3" fill="#e8a0a8" stroke="#1d2b45" strokeWidth="1.5" />
              <path d="M20 -7 V7" stroke="#1d2b45" strokeWidth="1.5" />
            </svg>
            <span className="text-[max(0.8em,10.5px)]">rubber</span>
          </button>
          <button
            type="button"
            disabled={locked || Object.keys(board).length === 0}
            onClick={() => {
              sfx.select();
              onChange({});
            }}
            className="self-center px-[0.5em] text-[max(0.9em,10.5px)] underline decoration-dotted underline-offset-4 disabled:opacity-40"
          >
            Start again
          </button>
        </div>
      )}
      <div className="relative min-w-0 flex-1 rounded-[0.4em] border border-[#231d18]/20 bg-[#fdfcf8]" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" fill="none" stroke="#1d2b45" strokeWidth="3.2" strokeLinecap="round" role="img" aria-label="Your diagram">
          {Object.entries(board).map(([g, p]) => {
            const [x, y] = xy(ends(g)[0]);
            return (
              <g key={g} transform={`translate(${x} ${y})${down(g) ? " rotate(90)" : ""}`} color="#1d2b45">
                <Symbol p={p} L={L} turn={down(g) ? 90 : 0} />
              </g>
            );
          })}
          {Array.from({ length: size.cols * size.rows }, (_, i) => `${i % size.cols},${Math.floor(i / size.cols)}`).map((p) => {
            const [x, y] = xy(p);
            if (view && !((meet.get(p) ?? 0) > 2)) return null;
            return (
              <g key={p} stroke="none">
                <circle cx={x} cy={y} r={(meet.get(p) ?? 0) > 2 ? 6 : 3} fill={meet.has(p) ? "#1d2b45" : "#9aa7bb"} />
                {look.includes(p) && <circle cx={x} cy={y} r="15" fill="none" stroke="#c0392b" strokeWidth="3.5" />}
              </g>
            );
          })}
        </svg>
        {!view && allGaps(size).map((g) => {
          const [x, y] = xy(ends(g)[0]);
          const [w, h] = down(g) ? [58, 66] : [66, 58];
          const [cx, cy] = down(g) ? [x, y + L / 2] : [x + L / 2, y];
          return (
            <button
              key={g}
              type="button"
              data-gap={g}
              disabled={locked}
              aria-label={say(g)}
              onClick={() => tap(g)}
              className="absolute rounded-[0.5em] transition-colors enabled:hover:bg-[#2d5f9a]/12 focus-visible:outline-2 focus-visible:outline-[#2d5f9a]"
              style={{ left: `${((cx - w / 2) / W) * 100}%`, top: `${((cy - h / 2) / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}
