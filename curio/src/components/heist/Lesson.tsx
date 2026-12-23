"use client";

import { useEffect, useMemo, useState } from "react";
import { focusSoon } from "@/components/chapter/MenuKeys";
import { logLine } from "@/components/chapter/logStore";
import { sfx } from "@/game/audio/sound";
import { speak } from "@/game/audio/voice";
import { kindOf, own } from "@/heist/check";
import type { LessonBeat } from "@/heist/types";
import { Graph, type Mark } from "./Graph";
import { Btn, Face, Rich } from "./ui";

/**
 * Nani teaches one idea with a worked example, before any lock asks for it. The numbers are never
 * the ones in the puzzle that follows. A question inside a lesson is practice: no alarm.
 */
export default function Lesson({ beat, onDone }: { beat: LessonBeat; onDone: () => void }) {
  const [i, setI] = useState(0);
  /** The option last tried at each step's question. */
  const [picks, setPicks] = useState<Record<number, number>>({});
  const last = i === beat.steps.length;
  const step = last ? null : beat.steps[i];
  const say = step ? step.say : beat.rule;
  const ask = step?.ask;
  const pick = picks[i];
  const passed = !ask || (pick !== undefined && !!ask.options[pick].right);

  useEffect(() => speak("nani", say), [say]);
  useEffect(
    () => logLine("heist", last ? { kind: "note", title: beat.title, text: say } : { kind: "line", who: "Nani", color: "#e3a048", text: say }),
    [beat.title, last, say],
  );

  const letters = beat.letters ?? (["x", "y"] as [string, string]);
  const shown = beat.steps.slice(0, i + 1);
  // The slate keeps every line so far; a step with `wipe` starts it clean.
  const from = shown.reduce((k, s, n) => (s.wipe ? n : k), 0);
  const lines = shown.slice(from).flatMap((s, n) => (s.write && (n + from < i || passed || !s.after) ? s.write : []));
  const graph = shown.slice(from).reverse().find((s) => s.graph)?.graph;
  const beams = useMemo(() => {
    if (!graph) return [];
    const eqs = graph.equations.map((e) => own(e, letters));
    const same = eqs.length === 2 && kindOf([eqs[0], eqs[1]], letters) === "infinite";
    return eqs.map((eq, k) => ({ eq, slot: (k ? 1 : 0) as 0 | 1, ghost: same && k === 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- letters only change with the beat
  }, [graph]);
  const marks: Mark[] = (graph?.points ?? []).map(([x, y]) => ({ p: { x, y }, kind: graph!.equations.length > 1 ? "cut" : "a" }));

  const go = (to: number) => {
    setI(to);
    focusSoon("[data-menu] [data-primary]");
  };

  return (
    <div className="absolute inset-x-0 bottom-[2.5cqh] top-[10cqh] flex justify-center">
      <section data-menu className="blueprint flex h-full w-[92cqw] items-stretch gap-[2.4cqw] rounded-[0.8cqw] border border-[var(--chalk-dim)]/30 px-[2.2cqw] py-[1.6cqw] shadow-[0_1.5cqw_4cqw_rgba(0,0,0,0.55)]">
        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-[1cqw]">
          {graph && <Graph grid={graph.grid} letters={letters} beams={beams} marks={marks} size={lines.length > 3 ? 27 : 33} />}
          {lines.length > 0 && (
            <ol
              aria-label="Worked example"
              className={`math w-[48cqw] rounded-[0.6cqw] border border-[var(--chalk-dim)]/25 bg-[#07131f]/75 px-[2cqw] ${graph ? "py-[0.8cqw] text-[1.2em]" : lines.length > 7 ? "py-[1.2cqw] text-[1.3em]" : "min-h-[22cqw] py-[1.6cqw] text-[1.55em]"}`}
            >
              {lines.map((l, k) => (
                <li key={`${from}-${k}`} className="rise leading-[1.7]">
                  <Rich text={l} letters={beat.letters ?? ["x", "y"]} />
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="flex w-[35cqw] shrink-0 flex-col">
          <p className="flex items-baseline gap-[1.2cqw] text-[var(--chalk-dim)]">
            <span>{beat.title}</span>
            <span className="math text-[max(0.9em,10.5px)] text-[var(--brass)]">
              {Math.min(i + 1, beat.steps.length)} of {beat.steps.length}
            </span>
          </p>
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-[1.2cqw]">
            <div key={i} className="rise" role="status" aria-live="polite">
              <div className="mb-[0.7cqw] flex items-center gap-[1cqw]">
                <Face who="nani" size={4} />
                <p className="font-rozha text-[1.25em] text-[var(--brass)]">{last ? "Keep this" : "Nani"}</p>
              </div>
              <p className={last ? "note rounded-[0.4cqw] px-[1.4cqw] py-[1cqw] text-[1.2em] font-medium leading-relaxed" : "text-[1.22em] leading-relaxed"}>
                <Rich text={say} letters={beat.letters ?? ["x", "y"]} />
              </p>
            </div>
            {ask && (
              <div className="flex flex-col gap-[0.6cqw]">
                <p className="font-medium text-[var(--brass)]">
                  <Rich text={ask.q} letters={beat.letters ?? ["x", "y"]} />
                </p>
                <div className="flex flex-wrap gap-[0.7cqw]">
                  {ask.options.map((o, k) => (
                    <button
                      key={o.text}
                      type="button"
                      disabled={passed}
                      onClick={() => {
                        setPicks({ ...picks, [i]: k });
                        if (o.right) sfx.pin();
                        else sfx.wrong();
                      }}
                      className={`heist-focus math rounded-[0.5cqw] border px-[1.2cqw] py-[0.5cqw] text-[1.15em] transition disabled:cursor-default ${pick === k ? (o.right ? "border-[var(--go)] bg-[var(--go)]/15 text-[var(--go)]" : "border-[#ff8a80]/70") : "border-[var(--chalk-dim)]/40 hover:bg-white/10 disabled:opacity-40"}`}
                    >
                      <Rich text={o.text} letters={beat.letters ?? ["x", "y"]} />
                    </button>
                  ))}
                </div>
                {pick !== undefined && (
                  <p key={pick} role="status" className="rise leading-snug" style={{ color: ask.options[pick].right ? "var(--go)" : "#ffb4ab" }}>
                    <Rich text={ask.options[pick].reply} letters={beat.letters ?? ["x", "y"]} />
                  </p>
                )}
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
              className="heist-focus text-[var(--chalk-dim)] underline decoration-dotted underline-offset-4 transition hover:text-[var(--chalk)] disabled:invisible pointer-coarse:py-[1cqw]"
            >
              Go back a step
            </button>
            <Btn primary={passed} disabled={!passed} onClick={() => (last ? onDone() : go(i + 1))}>
              {last ? "Got it" : "Next"}
            </Btn>
          </div>
        </div>
      </section>
    </div>
  );
}
