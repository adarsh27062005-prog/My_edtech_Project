"use client";

import { useState } from "react";
import type { Question } from "@/review/types";
import type { Look } from "./look";

export interface Answered {
  right: boolean;
  why: string;
  picked?: number;
}

/** How far along a round is: green for right, red for missed. */
export function Dots({ of, at, results }: { of: number; at: number; results: boolean[] }) {
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`Question ${at + 1} of ${of}`}>
      {Array.from({ length: of }, (_, k) => (
        <span key={k} className={`h-1.5 w-7 rounded-full ${k < results.length ? (results[k] ? "bg-[#4f9a62]" : "bg-[#c0503f]") : k === at ? "bg-current opacity-60" : "bg-current opacity-15"}`} />
      ))}
    </div>
  );
}

/** One quick question, its answer, and why. Shared by the reviews and the daily five. */
export function QuestionCard({ q, look, from, prose, answered, onAnswer, onNext, nextText }: {
  q: Question;
  look: Look;
  /** Shown in place of who is asking. */
  from?: string;
  /** Its lines are sentences, not equations. */
  prose?: boolean;
  answered: Answered | null;
  onAnswer: (right: boolean, why: string, picked?: number) => void;
  onNext: () => void;
  nextText: string;
}) {
  return (
    <>
      <p className={`mt-6 text-sm ${look.muted}`}>{from ?? `${q.asker} asks`}</p>
      <h1 className={`mt-1 text-2xl leading-snug sm:text-[1.7rem] ${look.head}`}>{q.ask}</h1>
      {q.show && q.show.length > 0 && (
        <div className={`mt-4 flex flex-col rounded px-4 py-3 ${prose ? "gap-2 text-lg leading-snug" : "math gap-1 text-xl"} ${look.eq}`}>
          {q.show.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      )}
      {q.kind === "choice" ? (
        <ol className="mt-5 flex flex-col gap-2">
          {q.options.map((o, k) => {
            const mark = answered && (o.right ? "ring-2! ring-[#5fb877]!" : answered.picked === k ? "ring-2! ring-[#d9604c]!" : "opacity-50");
            return (
              <li key={o.text}>
                <button
                  type="button"
                  data-num={k + 1}
                  disabled={!!answered}
                  onClick={() => onAnswer(!!o.right, o.why, k)}
                  className={`w-full rounded px-4 py-3 text-left leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${look.option} ${q.show && !prose ? "math" : ""} ${mark || ""}`}
                >
                  {o.text}
                  {answered && (o.right || answered.picked === k) && (
                    <span className={`float-right pl-3 font-semibold ${o.right ? "text-[#4f9a62]" : "text-[#d9604c]"}`}>
                      <span aria-hidden>{o.right ? "✓" : "✗"}</span>
                      <span className="sr-only">{o.right ? "Right answer" : "Your answer"}</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <Solve q={q} look={look} disabled={!!answered} onAnswer={onAnswer} />
      )}
      {answered && (
        <div className="mt-5" role="status">
          <p className={`font-semibold ${answered.right ? "text-[#4f9a62]" : "text-[#c0503f]"}`}>{answered.right ? "Right." : "Not quite."}</p>
          <p className="mt-1 leading-relaxed">{answered.why.replace(/^Right\. /, "")}</p>
          <p className={`mt-1 text-sm ${look.muted}`}>NCERT {q.ref}</p>
          <button
            type="button"
            autoFocus
            onClick={onNext}
            className={`mt-4 rounded px-5 py-2.5 font-semibold ${look.btn}`}
          >
            {nextText}
          </button>
        </div>
      )}
    </>
  );
}

function Solve({
  q,
  look,
  disabled,
  onAnswer,
}: {
  q: Extract<Question, { kind: "solve" }>;
  look: Look;
  disabled: boolean;
  onAnswer: (right: boolean, why: string) => void;
}) {
  const [vals, setVals] = useState(q.letters.map(() => ""));
  const parse = (s: string) => Number(s.trim().replace(/[−–]/g, "-").replace(/,/g, ""));
  const same = (a: number, b: number) => Math.abs(a - b) <= Math.abs(b) * 0.005 + 1e-9;
  const ready = vals.every((v) => v.trim() !== "" && Number.isFinite(parse(v)));
  return (
    <form
      className="mt-5 flex flex-wrap items-end gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready || disabled) return;
        const right = q.answer.every((a, i) => same(parse(vals[i]), a));
        onAnswer(right, q.why);
      }}
    >
      {q.letters.map((l, k) => (
        <label key={l} className="flex items-center gap-2 text-xl">
          <i className="math">{l}</i> =
          <input
            inputMode="decimal"
            autoFocus={k === 0}
            disabled={disabled}
            value={vals[k]}
            onChange={(e) => setVals((v) => v.map((x, j) => (j === k ? e.target.value : x)))}
            className={`math w-24 rounded px-3 py-2 text-xl ${look.option}`}
            aria-label={`${l} equals`}
          />
          {q.units && <span className="math text-lg">{q.units[k]}</span>}
        </label>
      ))}
      <button type="submit" disabled={!ready || disabled} className={`rounded px-5 py-2.5 font-semibold disabled:opacity-40 ${look.btn}`}>
        Check
      </button>
    </form>
  );
}
