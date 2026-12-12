"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MenuKeys } from "@/components/chapter/MenuKeys";
import { FOOTPRINTS_QUESTIONS } from "@/review/footprints";
import { heistQuestions } from "@/review/heist";
import { melaQuestions } from "@/review/mela";
import { boxes, prioritise, recordReview, status, type Chapter } from "@/review/schedule";
import type { Question } from "@/review/types";

/**
 * A cold case: six quick questions from a finished chapter, a day or more later.
 * Wrong answers explain themselves and come back first next time.
 * Rendered only in the browser (it reads this browser's review schedule).
 */

const LOOK = {
  footprints: {
    wrap: "bg-[#0d0c11] text-[#ece4d6]",
    backdrop: "/game/bg/village.webp",
    card: "paper",
    head: "font-fell",
    accent: "text-[#9b2c24]",
    muted: "text-[#2b2420]/65",
    option: "bg-white/40 ring-1 ring-[#2b2420]/15 hover:bg-white/70",
    btn: "bg-[#e3a048] text-[#21170c] hover:bg-[#f3c98a]",
    eq: "bg-white/50",
    title: "The case is reopened",
    blurb: "A few days on, Wren has questions about the invisible man. Six of them. Answer from memory.",
    play: { href: "/footprints", text: "Back to the case" },
  },
  heist: {
    wrap: "heist blueprint",
    backdrop: "/game/bg/heist-hideout.webp",
    card: "bg-[#0a1b2e]/92 ring-1 ring-[#9fb6ca]/25 text-[#e8eef3]",
    head: "font-rozha",
    accent: "text-[#d3a446]",
    muted: "text-[#9fb6ca]",
    option: "bg-white/5 ring-1 ring-[#9fb6ca]/25 hover:bg-white/12",
    btn: "bg-[#d3a446] text-[#1b1305] hover:bg-[#e6bd66]",
    eq: "bg-black/25",
    title: "Nani's refresher",
    blurb: "Before the next job, Nani wants to know you still have it. Six quick ones, with fresh numbers.",
    play: { href: "/heist", text: "Back to the job" },
  },
  mela: {
    wrap: "bg-[#1a1228] text-[#f8ecd4]",
    backdrop: "/game/bg/mela-fair.webp",
    card: "bg-[#24173a]/94 ring-1 ring-[#f2a73b]/30 text-[#f8ecd4]",
    head: "font-rozha",
    accent: "text-[#f2a73b]",
    muted: "text-[#c9b8ab]",
    option: "bg-white/5 ring-1 ring-[#f8ecd4]/25 hover:bg-white/12",
    btn: "bg-[#f2a73b] text-[#2b1605] hover:bg-[#ffc868]",
    eq: "bg-black/25",
    title: "Bua's bench test",
    blurb: "Bua doesn't let anyone near a board until she knows they still remember. Six quick ones, with fresh numbers.",
    play: { href: "/mela", text: "Back to the mela" },
  },
} as const;

function shuffle<T>(xs: T[]) {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function build(ch: Chapter): Question[] {
  const b = boxes(ch);
  const qs =
    ch === "footprints"
      ? prioritise(FOOTPRINTS_QUESTIONS.map((q) => q.id), b)
          .slice(0, 6)
          .map((id) => FOOTPRINTS_QUESTIONS.find((q) => q.id === id)!)
      : (ch === "heist" ? heistQuestions : melaQuestions)((ids) => prioritise(ids, b));
  return qs.map((q) => (q.kind === "choice" ? { ...q, options: shuffle(q.options) } : q));
}

export default function ColdCase({ chapter }: { chapter: Chapter }) {
  const look = LOOK[chapter];
  const [st] = useState(() => status(chapter));
  const questions = useMemo(() => build(chapter), [chapter]);
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<{ id: string; right: boolean }[]>([]);
  const [answered, setAnswered] = useState<{ right: boolean; why: string; picked?: number } | null>(null);
  const [counted, setCounted] = useState<boolean | null>(null);
  const done = results.length === questions.length && !answered;

  const answer = (right: boolean, why: string, picked?: number) => {
    setAnswered({ right, why, picked });
    const next = [...results, { id: questions[i].id, right }];
    setResults(next);
    if (next.length === questions.length) setCounted(recordReview(chapter, next));
  };

  const q = questions[i];

  return (
    <main className={`relative min-h-dvh w-full self-start overflow-hidden ${look.wrap}`}>
      <MenuKeys />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={look.backdrop} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="relative mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 py-10">
        <div data-menu className={`rounded-lg p-6 shadow-[0_1rem_3rem_rgba(0,0,0,0.5)] sm:p-9 ${look.card}`}>
          {!started ? (
            <Intro look={look} st={st} onStart={() => setStarted(true)} chapter={chapter} />
          ) : done ? (
            <Finish look={look} results={results} counted={counted} chapter={chapter} />
          ) : (
            <>
              <div className="flex items-center gap-1.5" aria-label={`Question ${i + 1} of ${questions.length}`}>
                {questions.map((x, k) => (
                  <span
                    key={k}
                    className={`h-1.5 w-7 rounded-full ${
                      k < results.length ? (results[k].right ? "bg-[#4f9a62]" : "bg-[#c0503f]") : k === i ? "bg-current opacity-60" : "bg-current opacity-15"
                    }`}
                  />
                ))}
              </div>
              <p className={`mt-6 text-sm ${look.muted}`}>{q.asker} asks</p>
              <h1 className={`mt-1 text-2xl leading-snug sm:text-[1.7rem] ${look.head}`}>{q.ask}</h1>
              {q.show && q.show.length > 0 && (
                <div className={`math mt-4 flex flex-col gap-1 rounded px-4 py-3 text-xl ${look.eq}`}>
                  {q.show.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
              )}
              {q.kind === "choice" ? (
                <ol className="mt-5 flex flex-col gap-2">
                  {q.options.map((o, k) => {
                    const mark = answered && (o.right ? "ring-2 ring-[#4f9a62]" : answered.picked === k ? "ring-2 ring-[#c0503f]" : "opacity-50");
                    return (
                      <li key={o.text}>
                        <button
                          type="button"
                          data-num={k + 1}
                          disabled={!!answered}
                          onClick={() => answer(!!o.right, o.why, k)}
                          className={`w-full rounded px-4 py-3 text-left leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${look.option} ${q.show ? "math" : ""} ${mark || ""}`}
                        >
                          {o.text}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <Solve key={q.id + i} q={q} look={look} disabled={!!answered} onAnswer={answer} />
              )}
              {answered && (
                <div className="mt-5" role="status">
                  <p className={`font-semibold ${answered.right ? "text-[#4f9a62]" : "text-[#c0503f]"}`}>{answered.right ? "Right." : "Not quite."}</p>
                  <p className="mt-1 leading-relaxed">{answered.why.replace(/^Right\. /, "")}</p>
                  <p className={`mt-1 text-sm ${look.muted}`}>NCERT {q.ref}</p>
                  <button
                    type="button"
                    autoFocus
                    onClick={() => {
                      setAnswered(null);
                      setI((n) => Math.min(n + 1, questions.length - 1));
                    }}
                    className={`mt-4 rounded px-5 py-2.5 font-semibold ${look.btn}`}
                  >
                    {i + 1 < questions.length ? "Next" : "See how you did"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}

type Look = (typeof LOOK)[Chapter];

function Intro({ look, st, onStart, chapter }: { look: Look; st: ReturnType<typeof status>; onStart: () => void; chapter: Chapter }) {
  const practice = st.kind !== "due";
  return (
    <>
      <p className={`text-sm ${look.muted}`}>{st.kind === "due" ? `Review ${st.round}` : "Practice round"}</p>
      <h1 className={`mt-1 text-4xl ${look.head}`}>{look.title}</h1>
      <p className="mt-3 text-lg leading-relaxed">{look.blurb}</p>
      {practice && (
        <p className={`mt-3 leading-relaxed ${look.muted}`}>
          {st.kind === "not-finished"
            ? "You haven't finished this chapter yet, so this is practice. Finish it to start your review schedule."
            : `Your next review is due in ${st.days} ${st.days === 1 ? "day" : "days"}. Waiting makes it stick better, but practice still helps your weak spots.`}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="button" autoFocus onClick={onStart} className={`rounded px-6 py-3 font-semibold ${look.btn}`}>
          {practice ? "Practise now" : "Start the review"}
        </button>
        <Link href={`/${chapter}/revise`} className="underline decoration-dotted underline-offset-4">
          Revision sheet
        </Link>
        <Link href="/chapters" transitionTypes={["step-out"]} className="underline decoration-dotted underline-offset-4">
          All chapters
        </Link>
      </div>
    </>
  );
}

function Finish({ look, results, counted, chapter }: { look: Look; results: { right: boolean }[]; counted: boolean | null; chapter: Chapter }) {
  const right = results.filter((r) => r.right).length;
  const next = status(chapter);
  return (
    <>
      <p className={`text-sm ${look.muted}`}>{counted ? "Review done" : "Practice done"}</p>
      <h1 className={`mt-1 text-4xl ${look.head}`}>
        {right} of {results.length}
      </h1>
      <p className="mt-3 text-lg leading-relaxed">
        {right === results.length
          ? "Every one. It's sticking."
          : right >= results.length - 2
            ? "Nearly all. The ones you missed will come back first next time."
            : counted
              ? "Some of this has slipped. That's normal after a few days. The ones you missed will come back first next time."
              : "The ones you missed will come back first next time. Have a look at the revision sheet before your next review."}
      </p>
      {next.kind === "waiting" && (
        <p className={`mt-2 ${look.muted}`}>
          Next review: in {next.days} {next.days === 1 ? "day" : "days"}. It will be waiting on the chapters page.
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Link href={`/${chapter}/revise`} className={`rounded px-6 py-3 font-semibold ${look.btn}`}>
          Revision sheet
        </Link>
        <Link href={look.play.href} className="underline decoration-dotted underline-offset-4">
          {look.play.text}
        </Link>
        <Link href="/chapters" transitionTypes={["step-out"]} className="underline decoration-dotted underline-offset-4">
          All chapters
        </Link>
      </div>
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
