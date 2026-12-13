"use client";

import type { CircuitDrawing, Extract, Graph } from "@/exam/types";
import type { Board, Size } from "@/workshop/circuit";
import CircuitFigure from "./CircuitFigure";
import CircuitPad from "./CircuitPad";
import GraphPad from "./GraphPad";
import Passage from "./Passage";

/** 1.5 is written 1½ on a marked sheet. */
export const half = (m: number) => (m % 1 ? `${Math.floor(m) || ""}½` : String(m));

export interface Entry {
  /** Lines of handwriting. */
  lines?: string[];
  /** A longer answer in the student's own words. */
  text?: string;
  board?: { board: Board; size: Size };
  /** Marks in the margin: earned, or null for a step that has none. */
  marks: number | null;
  /** Written by the marker, in red. */
  red?: boolean;
}

/** The answer sheet: the printed question on top, and the student's working on ruled paper under it. */
export default function Sheet({ ask, extract, figure, show, worth, entries, graph, number }: {
  ask: string;
  extract?: Extract;
  figure?: CircuitDrawing;
  show?: string[];
  worth: number;
  entries: Entry[];
  graph?: { graph: Graph; done: number[]; shade: boolean };
  number?: number;
}) {
  return (
    <section aria-label="Answer sheet" className="self-start overflow-hidden rounded-sm bg-[#fdfcf6] text-[#231d18] shadow-[0_1rem_3rem_rgba(0,0,0,0.45)]">
      <header className="flex gap-4 border-b border-[#231d18]/25 px-4 py-4 sm:px-6">
        {number && <span className="font-semibold">{number}.</span>}
        <div className="min-w-0 flex-1">
          <h1 className="text-lg leading-relaxed">{ask}</h1>
          {extract && <Passage extract={extract} />}
          {figure && <CircuitFigure figure={figure} className="mt-3 max-w-md" />}
          {show && (
            <div className="math mt-2 flex flex-col gap-0.5 text-lg">
              {show.map((s) => (
                <span key={s} className="whitespace-pre-wrap">{s}</span>
              ))}
            </div>
          )}
        </div>
        <span className="font-semibold" aria-label={`Worth ${half(worth)} marks`}>
          [{half(worth)}]
        </span>
      </header>
      <div className="exam-ruled relative min-h-48 pb-8" aria-live="polite">
        {graph && graph.done.length + graph.graph.lines.filter((l) => l.given).length > 0 && (
          <div className="px-4 pt-4 pb-3 pl-16 sm:pr-6">
            <GraphPad graph={graph.graph} done={graph.done} shade={graph.shade} className="max-w-md" />
          </div>
        )}
        {entries.map((e, i) => (
          <div key={i} className="exam-in relative pl-16 pr-4 sm:pr-6">
            {e.marks !== null && (
              <span className="nb-ink absolute left-0 top-0 w-12 text-center text-xl font-bold leading-8 text-[#c0392b]!" aria-label={`${half(e.marks)} marks`}>
                {half(e.marks)}
              </span>
            )}
            {e.lines?.map((l, k) => (
              <p key={k} className={`nb-ink min-h-8 whitespace-pre-wrap text-lg leading-8 ${e.red ? "text-[#b3321f]!" : "text-[#1d3f8f]!"}`}>
                {l.replace(/ +… \(/, "  …\u00a0(")}
              </p>
            ))}
            {e.text && <p className={`nb-ink whitespace-pre-wrap text-lg leading-8 ${e.red ? "text-[#b3321f]!" : "text-[#1d3f8f]!"}`}>{e.text}</p>}
            {e.board && (
              <div className="max-w-md py-3 text-sm">
                <CircuitPad size={e.board.size} tools={[]} board={e.board.board} onChange={() => {}} locked view />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
