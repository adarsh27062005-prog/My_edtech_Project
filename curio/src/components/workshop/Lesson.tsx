"use client";

import { useEffect, useState } from "react";
import { focusSoon } from "@/components/chapter/MenuKeys";
import { logLine } from "@/components/chapter/logStore";
import { sfx } from "@/game/audio/sound";
import { speak } from "@/game/audio/voice";
import { burn, solve, type Board, type Gap } from "@/workshop/circuit";
import type { LessonBeat, LessonStep } from "@/workshop/types";
import BoardView, { PartIcon, SymbolIcon } from "./BoardView";
import { Btn, Face } from "./ui";

const openKeys = (b: Board): Board => Object.fromEntries(Object.entries(b).map(([g, p]) => [g, p.kind === "key" ? { ...p, closed: false } : p]));

/** The board after a step has been done. A short circuit sparks and throws the key out. */
function after(b: Board, s: LessonStep): { board: Board; hot: Gap | null } {
  let next = { ...b };
  if (s.slide) next[s.slide.gap] = { ...next[s.slide.gap], ohms: s.slide.to };
  if (s.tap) {
    const { gap, key, put, swap, off, turn } = s.tap;
    if (key) next[gap] = { ...next[gap], closed: !next[gap].closed };
    if (put ?? swap) next[gap] = (put ?? swap)!;
    if (turn) next[gap] = { ...next[gap], flip: !next[gap].flip };
    if (off) delete next[gap];
  }
  const hot = burn(next, solve(next));
  // What burnt stays burnt, and the key comes out.
  if (hot && hot.why !== "short") next[hot.gap] = { ...next[hot.gap], dead: true };
  if (hot) next = openKeys(next);
  return { board: next, hot: hot?.gap ?? null };
}

/** Bua teaches one idea at a time: look at this, tap that, see what happened. Nothing here can go wrong. */
export default function Lesson({ beat, onDone }: { beat: LessonBeat; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [slid, setSlid] = useState<number | null>(null);
  const [nudge, setNudge] = useState(0);
  const last = i === beat.steps.length;
  const step: LessonStep = last ? { say: beat.rule } : beat.steps[i];

  // The board is worked out from the steps so far, so going back always shows what it showed before.
  let board: Board = beat.board ?? {};
  let hot: Gap | null = null;
  for (const s of beat.steps.slice(0, i)) ({ board, hot } = after(board, s));
  if (step.slide && slid !== null) board = { ...board, [step.slide.gap]: { ...board[step.slide.gap], ohms: slid } };

  const slate = beat.steps.slice(0, i + 1).flatMap((s) => (s.write ? [s.write] : []));
  const symbols = beat.steps.slice(0, i + 1).flatMap((s) => (s.symbol ? [s.symbol] : []));
  const many = beat.steps.filter((s) => s.symbol).length > 4;
  const sliding = !!step.slide && slid !== step.slide.to;

  useEffect(() => speak("bua", step.say), [step.say]);
  useEffect(() => logLine("mela", last ? { kind: "note", title: beat.title, text: step.say } : { kind: "line", who: "Bijli Bua", color: "#f2b04a", text: step.say }), [beat.title, last, step.say]);

  const go = (to: number) => {
    setI(to);
    setSlid(null);
    setNudge(0);
    const next = beat.steps[to];
    focusSoon(next?.tap ? `[data-gap="${next.tap.gap}"]` : "[data-menu] [data-primary]");
  };
  const tap = (g: Gap) => {
    if (g !== step.tap?.gap) return setNudge(nudge + 1);
    const made = after(board, step);
    if (made.hot) sfx.slam();
    else if (step.tap.key && !board[g].closed) sfx.lever();
    else if (step.tap.put || step.tap.swap) sfx.pin();
    else sfx.dial();
    go(i + 1);
  };

  return (
    <div className="absolute inset-x-0 bottom-[2.5cqh] top-[10cqh] flex justify-center">
      <section data-menu className="mela-panel flex h-full w-[94cqw] items-center gap-[2cqw] rounded-[0.9cqw] px-[2cqw] py-[1.3cqw]">
        <div className="flex h-full min-w-0 flex-1 items-center justify-center">
          {beat.board && beat.size ? (
            <BoardView
              size={beat.size}
              board={board}
              solved={solve(board)}
              burst={hot ? { gap: hot, n: i } : null}
              point={step.tap ? [step.tap.gap] : step.slide ? [step.slide.gap] : (step.point ?? [])}
              press={step.tap?.gap}
              onGap={step.tap ? tap : undefined}
              className={beat.size.rows === 2 ? (beat.size.cols === 3 ? "w-[44cqw]" : "w-[52cqw]") : "h-[38cqw]"}
            />
          ) : symbols.length > 0 ? (
            <div className={`flex w-[46cqw] flex-col ${many ? "gap-[0.5cqw]" : "gap-[0.8cqw]"}`}>
              {symbols.map((p, k) => (
                <div key={k} className={`rise flex items-center gap-[1.6cqw] rounded-[0.6cqw] bg-[#f6ecd6] px-[1.4cqw] text-[#2b2236] ${many ? "py-[0.3cqw]" : "py-[0.5cqw]"}`}>
                  <span className="rounded-[0.4cqw] bg-[#6a3d20] px-[0.8cqw]">
                    <PartIcon p={p} className={many ? "h-[4.4cqw] w-[8.2cqw]" : "h-[6cqw] w-[8.2cqw]"} />
                  </span>
                  <span className="w-[11cqw] text-[1.15em] font-medium">{p === "joint" ? "wires joined" : p === "cross" ? "wires crossing" : p.kind === "resistor" ? "resistor" : (p.volts ?? 0) > 2 ? "battery" : p.name}</span>
                  <SymbolIcon p={p} className={many ? "h-[4.4cqw] w-[12cqw]" : "h-[6cqw] w-[12cqw]"} />
                </div>
              ))}
            </div>
          ) : (
            <Slate lines={slate} big />
          )}
        </div>

        <div className="flex h-full w-[36cqw] shrink-0 flex-col">
          <p className="flex items-baseline justify-between text-[var(--cream-dim)]">
            <span>{beat.title}</span>
            <span className="math text-[max(0.9em,10.5px)]">
              {Math.min(i + 1, beat.steps.length)} of {beat.steps.length}
            </span>
          </p>
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-[1.4cqw]">
            <div key={i} className="rise" role="status" aria-live="polite">
              <div className="mb-[0.8cqw] flex items-center gap-[1cqw]">
                <Face who="bua" size={4} />
                <p className="font-rozha text-[1.25em] text-[var(--marigold)]">{last ? "Keep this" : "Bijli Bua"}</p>
              </div>
              <p className={`leading-relaxed ${last ? "rounded-[0.5cqw] bg-[#f6ecd6] px-[1.4cqw] py-[1cqw] text-[1.25em] font-medium text-[#2b2236]" : "text-[1.3em]"}`}>{step.say}</p>
            </div>
            {beat.board && slate.length > 0 && <Slate lines={slate} />}
            {step.tap && (
              <p key={`do-${i}-${nudge}`} className={`text-[1.2em] font-semibold text-[#ffd35c] ${nudge ? "shake" : ""}`}>
                {step.tap.label}
              </p>
            )}
            {step.slide && (
              <div className="flex items-center gap-[1.2cqw]">
                <Btn
                  primary={sliding}
                  disabled={!sliding}
                  onClick={() => {
                    sfx.dial();
                    const s = step.slide!;
                    setSlid(Math.max(s.to, (slid ?? board[s.gap].ohms!) - s.by));
                  }}
                >
                  {step.slide.label}
                </Btn>
                <span className="math text-[1.2em] text-[var(--marigold)]">{board[step.slide.gap].ohms} Ω</span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={i === 0}
              onClick={() => {
                sfx.select();
                go(i - 1);
              }}
              className="mela-focus text-[var(--cream-dim)] underline decoration-dotted underline-offset-4 transition hover:text-[var(--cream)] disabled:invisible pointer-coarse:py-[1cqw]"
            >
              Go back a step
            </button>
            {!step.tap && (
              <Btn primary={!sliding} disabled={sliding} onClick={() => (last ? onDone() : go(i + 1))}>
                {last ? "Got it" : "Next"}
              </Btn>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

/** Bua's slate: the working, one line at a time. */
function Slate({ lines, big = false }: { lines: string[]; big?: boolean }) {
  return (
    <ol className={`math rounded-[0.6cqw] border-[0.4cqw] border-[#7c4a28] bg-[#1f2a2a] text-[#f4f1e4] ${big ? "min-h-[26cqw] w-[44cqw] px-[2.6cqw] py-[2cqw] text-[1.7em]" : "px-[1.2cqw] py-[0.7cqw] text-[1.1em]"}`}>
      {lines.map((l, i) => (
        <li key={i} className="rise leading-[1.75]">
          {l}
        </li>
      ))}
    </ol>
  );
}
