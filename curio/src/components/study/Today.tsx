"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MenuKeys } from "@/components/chapter/MenuKeys";
import { LOOK } from "@/components/review/look";
import { Dots, QuestionCard, type Answered } from "@/components/review/QuestionCard";
import { CHAPTERS } from "@/lib/chapters";
import { status, type Chapter } from "@/review/schedule";
import { ALL, answer, build, choose, chosen, keep, shaky, start, today, type Five, type Pick } from "@/study/daily";
import { dayKey, days, streak } from "@/study/days";
import { NAMES } from "@/study/progress";
import { SKILLS } from "@/study/skills";

/**
 * Today's five, and the shaky-spots round (/today?shaky). The card takes on the look of whichever
 * chapter is asking, so a mixed round moves between the village, the hideout and the fair.
 */

const LINK = "py-2 underline decoration-dotted underline-offset-4";
const CARD = "rounded-lg p-6 shadow-[0_1rem_3rem_rgba(0,0,0,0.5)] sm:p-9";
const BTN = "rounded bg-[#e3a048] px-6 py-3 font-semibold text-[#1c1408] hover:bg-[#f3c98a] disabled:opacity-40";

export default function Today() {
  const [round] = useState<Pick[] | null>(() => (new URLSearchParams(location.search).has("shaky") ? shaky().slice(0, 6) : null));
  return round ? <Shaky picks={round} /> : <Daily />;
}

function Frame({ ch, children }: { ch?: Chapter; children: React.ReactNode }) {
  const look = ch && LOOK[ch];
  return (
    <main className={`relative min-h-dvh w-full self-start overflow-hidden ${look ? look.wrap : "landing"}`}>
      <MenuKeys />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {look && <img key={ch} src={look.backdrop} alt="" className="fade pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25" />}
      <div className="relative mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 py-10">
        <div data-menu className={`${CARD} ${look ? look.card : "paper"}`}>
          {children}
        </div>
      </div>
    </main>
  );
}

function Links() {
  return (
    <>
      <Link href="/progress" className={LINK}>
        My progress
      </Link>
      <Link href="/chapters" transitionTypes={["step-out"]} className={LINK}>
        All chapters
      </Link>
    </>
  );
}

// ---------------------------------------------------------------- the daily five

function Daily() {
  const [five, setFive] = useState<Five | null>(today);
  const [playing, setPlaying] = useState(false);
  if (!five || !playing) {
    if (five && five.results.length === five.picks.length) return <Done five={five} />;
    return <Intro five={five} go={(f) => (setFive(f), setPlaying(true))} />;
  }
  return <Round picks={five.picks} day={five.day} results={five.results} onAnswer={(right) => setFive((f) => answer(f!, right))} last="See how you did" after={() => <Done five={five} />} />;
}

function Round({ picks, day, results, onAnswer, last, after }: { picks: Pick[]; day: string; results: boolean[]; onAnswer: (right: boolean) => void; last: string; after: () => React.ReactNode }) {
  const questions = useMemo(() => build(picks, day), [picks, day]);
  // The place moves on when "Next" is pressed, not when the answer is saved.
  const [i, setI] = useState(results.length);
  const [answered, setAnswered] = useState<Answered | null>(null);
  if (i >= questions.length) return after();
  const q = questions[i], name = CHAPTERS.find((c) => c.id === q.ch)!.title;
  return (
    <Frame ch={q.ch}>
      <Dots of={questions.length} at={i} results={results} />
      <QuestionCard
        key={i}
        q={q}
        look={LOOK[q.ch]}
        prose={q.exam}
        from={q.exam ? `${NAMES[q.ch]}: as the exam asks it, for 1 mark` : `${name}: ${q.asker} asks`}
        answered={answered}
        onAnswer={(right, why, picked) => {
          setAnswered({ right, why, picked });
          onAnswer(right);
        }}
        nextText={i + 1 < questions.length ? "Next" : last}
        onNext={() => {
          setAnswered(null);
          setI(i + 1);
        }}
      />
    </Frame>
  );
}

function Intro({ five, go }: { five: Five | null; go: (f: Five) => void }) {
  const [chs, setChs] = useState(chosen);
  const run = streak(days());
  return (
    <Frame>
      <h1 className="font-fell text-4xl">Today&rsquo;s five</h1>
      <p className="mt-3 text-lg leading-relaxed">
        Five quick questions, mixed from the chapters you know. The ones you&rsquo;ve missed before come first, and the last is a one-mark question the way the exam prints it.
      </p>
      {five ? (
        <p className="mt-3 leading-relaxed">
          You&rsquo;ve answered {five.results.length} of {five.picks.length} today.
        </p>
      ) : (
        <fieldset className="mt-6">
          <legend className="font-semibold">Ask me about</legend>
          <div className="mt-2 flex flex-col gap-1">
            {CHAPTERS.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-baseline gap-3 rounded py-1.5">
                <input
                  type="checkbox"
                  className="size-4 translate-y-0.5 accent-[#9b2c24]"
                  checked={chs.includes(c.id)}
                  onChange={(e) => {
                    choose(c.id, e.target.checked);
                    setChs(chosen());
                  }}
                />
                <span>
                  <b>{c.title}</b> <span className="text-[#2b2420]/70">{c.book}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#2b2420]/70">Chapters you finish here are ticked for you. Tick one yourself if you&rsquo;ve studied it at school.</p>
        </fieldset>
      )}
      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" data-primary autoFocus={chs.length > 0} disabled={!five && !chs.length} onClick={() => go(five ?? start(chs))} className={BTN}>
          {five ? "Carry on" : "Start"}
        </button>
        <Links />
      </div>
      {run.now > 1 && <p className="mt-5 text-sm">You&rsquo;ve answered questions {run.now} days in a row.</p>}
    </Frame>
  );
}

function List({ picks, results }: { picks: Pick[]; results: boolean[] }) {
  return (
    <ul className="mt-5 divide-y divide-[#2b2420]/12">
      {picks.map((p, i) => (
        <li key={i} className="flex items-baseline gap-3 py-2">
          <span aria-hidden className={`w-4 shrink-0 text-center font-semibold ${results[i] ? "text-[#2c6e3d]" : "text-[#9b2c24]"}`}>
            {results[i] ? "✓" : "✗"}
          </span>
          <span className="flex-1">
            {p.id === "one" ? "A one-mark exam question" : SKILLS[p.ch][p.id]}
            <span className="sr-only">{results[i] ? ", right" : ", missed"}</span>
          </span>
          <span className="text-sm text-[#2b2420]/70">{NAMES[p.ch]}</span>
        </li>
      ))}
    </ul>
  );
}

function Done({ five }: { five: Five }) {
  const right = five.results.filter(Boolean).length, all = days(), run = streak(all);
  const missed = shaky().length;
  const due = ALL.find((c) => status(c).kind === "due");
  return (
    <Frame>
      <h1 className="text-3xl font-semibold">
        {right} of {five.picks.length} today
      </h1>
      <p className="mt-3 text-lg leading-relaxed">
        {right === five.picks.length ? "All of them." : "The ones you missed will come up again soon."} {run.now > 1 ? `That’s ${run.now} days in a row.` : "Five new ones tomorrow."}
      </p>
      <List picks={five.picks} results={five.results} />
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        {due ? (
          <Link href={`/${due}/review`} className={BTN}>
            Your {NAMES[due]} review is due
          </Link>
        ) : missed ? (
          <a href="/today?shaky" className={BTN}>
            Work on {missed === 1 ? "one shaky spot" : `${missed} shaky spots`}
          </a>
        ) : (
          <Link href="/chapters" transitionTypes={["step-out"]} className={BTN}>
            Back to the chapters
          </Link>
        )}
        <Links />
      </div>
    </Frame>
  );
}

// ---------------------------------------------------------------- only what was missed

function Shaky({ picks }: { picks: Pick[] }) {
  const [results, setResults] = useState<boolean[]>([]);
  // New numbers every round.
  const [seed] = useState(() => `${dayKey()} ${Math.random()}`);
  if (!picks.length)
    return (
      <Frame>
        <h1 className="font-fell text-4xl">Nothing shaky just now</h1>
        <p className="mt-3 text-lg leading-relaxed">Questions you miss in a review or in today&rsquo;s five are kept here until you get them right.</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a href="/today" className={BTN}>
            Today&rsquo;s five
          </a>
          <Links />
        </div>
      </Frame>
    );
  const right = results.filter(Boolean).length;
  return (
    <Round
      picks={picks}
      day={seed}
      results={results}
      onAnswer={(ok) => {
        keep(picks[results.length], ok);
        setResults([...results, ok]);
      }}
      last="Finish"
      after={() => (
        <Frame>
          <h1 className="text-3xl font-semibold">
            {right} of {picks.length} put right
          </h1>
          <p className="mt-3 text-lg leading-relaxed">{right === picks.length ? "They’ll come back in a later round, to see if they stay." : "The others stay on your list. Read their page in the revision sheet, then try again."}</p>
          <List picks={picks} results={results} />
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/progress" className={BTN}>
              My progress
            </Link>
            {[...new Set(picks.filter((_, i) => !results[i]).map((p) => p.ch))].map((c) => (
              <Link key={c} href={`/${c}/revise`} className={LINK}>
                {NAMES[c]} revision sheet
              </Link>
            ))}
          </div>
        </Frame>
      )}
    />
  );
}
