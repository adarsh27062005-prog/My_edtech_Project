"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MenuKeys } from "@/components/chapter/MenuKeys";
import { FOOTPRINTS_QUESTIONS } from "@/review/footprints";
import { heistQuestions } from "@/review/heist";
import { melaQuestions } from "@/review/mela";
import { boxes, prioritise, recordReview, status, type Chapter } from "@/review/schedule";
import type { Question } from "@/review/types";
import { LOOK, type Look } from "./look";
import { Dots, QuestionCard, type Answered } from "./QuestionCard";

/**
 * A cold case: six quick questions from a finished chapter, a day or more later.
 * Wrong answers explain themselves and come back first next time.
 * Rendered only in the browser (it reads this browser's review schedule).
 */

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
  const [answered, setAnswered] = useState<Answered | null>(null);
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
              <Dots of={questions.length} at={i} results={results.map((r) => r.right)} />
              <QuestionCard
                key={q.id + i}
                q={q}
                look={look}
                answered={answered}
                onAnswer={answer}
                nextText={i + 1 < questions.length ? "Next" : "See how you did"}
                onNext={() => {
                  setAnswered(null);
                  setI((n) => Math.min(n + 1, questions.length - 1));
                }}
              />
            </>
          )}
        </div>
      </div>
    </main>
  );
}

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
        <Link href={`/${chapter}/exam`} className="underline decoration-dotted underline-offset-4">
          Exam practice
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
