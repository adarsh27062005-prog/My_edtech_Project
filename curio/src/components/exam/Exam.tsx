"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MenuKeys } from "@/components/chapter/MenuKeys";
import { LOOK } from "@/components/review/look";
import { PAPERS, TOPICS } from "@/exam";
import { seeded } from "@/exam/make";
import { buildPaper, formsOf, isReady, markLearnt, minutesFor, nextOf, record, rightIn, saveAnswer, saveOpen, savePaper, type PaperScore } from "@/exam/store";
import { marksOf, type Question, type Topic } from "@/exam/types";
import type { Chapter } from "@/review/schedule";
import Sheet, { half, type Entry } from "./Sheet";
import StepView, { BTN, type Outcome } from "./Steps";

/**
 * Exam practice: every kind of question the chapter brings in an exam. Each starts with a worked
 * example, then questions of your own, with the marks where a marker would give them. Then
 * a timed paper. Rendered only in the browser (it reads this browser's progress).
 */

const WORDS: Record<Chapter, { title: string; intro: string; board: string }> = {
  footprints: { title: "Footprints without Feet", intro: "You know the story. An exam also wants it on paper: the right facts, in the right number of words, with a reason attached. Start with a worked example, then write your own.", board: "The marks and kinds of question follow CBSE's sample paper for 2026–27. There, the two storybooks and the poems share 40 marks: extracts, 3-mark answers and 6-mark answers. Any chapter can come." },
  heist: { title: "Pair of Linear Equations", intro: "The heist gave you the methods. Here you write them out the way a marker wants to see them, line by line, with new numbers every time.", board: "In CBSE's sample papers for 2026–27, this chapter is worth 5 marks: a one-mark question and a 4-mark case study in Standard, two one-mark questions and a 3-mark problem in Basic." },
  mela: { title: "Electricity", intro: "You fixed the fair. Now put it on paper: definitions, reasons, diagrams, derivations and sums, with the marks where a marker would give them.", board: "In CBSE's sample paper for 2026–27, this chapter is worth 6 marks: a one-mark question, a 2-mark question in two parts, and a 3-mark circuit to read from a figure." },
};
const LIGHT = "bg-[#f7f3ea] text-[#231d18]";
const LINK = "rounded py-2 underline decoration-dotted underline-offset-4";

type View =
  | { at: "home" }
  | { at: "learn"; topic: Topic }
  | { at: "practise"; topic: Topic; seed: number; n: number }
  | { at: "paper"; paper: number; seed: number; got: number[]; secs: number }
  | { at: "result"; score: PaperScore; seed: number; got: number[] };

const newSeed = () => Math.floor(Math.random() * 1e9);

export default function Exam({ chapter }: { chapter: Chapter }) {
  const look = LOOK[chapter];
  const [view, setView] = useState<View>({ at: "home" });
  const go = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0 });
  };
  const practise = (topic: Topic) => go({ at: "practise", topic, seed: newSeed(), n: nextOf(topic, record(chapter).topics[topic.id]) });
  return (
    <main className={`relative min-h-dvh w-full self-start ${look.wrap}`}>
      <MenuKeys />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={look.backdrop} alt="" className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-20" />
      <div data-menu className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        {view.at === "home" ? (
          <Home chapter={chapter} go={go} practise={practise} />
        ) : view.at === "learn" ? (
          <Learn key={view.topic.id} chapter={chapter} topic={view.topic} home={() => go({ at: "home" })} next={() => practise(view.topic)} />
        ) : view.at === "practise" ? (
          <Practise key={view.seed} chapter={chapter} {...view} home={() => go({ at: "home" })} again={() => practise(view.topic)} learn={() => go({ at: "learn", topic: view.topic })} />
        ) : view.at === "paper" ? (
          <Paper key={view.seed} chapter={chapter} {...view} home={() => go({ at: "home" })} done={(score, got) => go({ at: "result", score, seed: view.seed, got })} />
        ) : (
          <Result chapter={chapter} {...view} home={() => go({ at: "home" })} learn={(topic) => go({ at: "learn", topic })} />
        )}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------- the list of topics

function Home({ chapter, go, practise }: { chapter: Chapter; go: (v: View) => void; practise: (t: Topic) => void }) {
  const look = LOOK[chapter];
  const words = WORDS[chapter];
  const r = record(chapter);
  const topics = TOPICS[chapter];
  const state = (t: Topic) => r.topics[t.id];
  const ready = topics.filter((t) => isReady(t, state(t))).length;
  const next = topics.find((t) => !state(t)?.learnt) ?? topics.find((t) => !isReady(t, state(t)));
  const open = r.open && PAPERS[chapter][r.open.paper] ? r.open : undefined;
  return (
    <>
      <nav className="flex flex-wrap items-center gap-x-5 text-sm">
        <Link href="/chapters" transitionTypes={["step-out"]} className={LINK}>
          All chapters
        </Link>
        <Link href={look.play.href} className={LINK}>
          {look.play.text}
        </Link>
        <Link href={`/${chapter}/revise`} className={LINK}>
          Revision sheet
        </Link>
      </nav>
      <h1 className={`mt-4 text-4xl sm:text-5xl ${look.head}`}>Exam practice: {words.title}</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed">{words.intro}</p>
      <p className={`mt-3 max-w-2xl text-sm leading-relaxed ${chapter === "footprints" ? "text-[#ece4d6]/70" : look.muted}`}>
        {words.board} Another year&rsquo;s paper can ask other kinds, so practise them all.
      </p>

      <div className="mt-7 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className={`text-2xl ${look.head}`}>Question by question</h2>
        <p className="text-sm">
          {ready} of {topics.length} ready. You&rsquo;re ready for one when every sort of question in it has come out right.
        </p>
      </div>
      <ul className={`mt-3 divide-y divide-[#231d18]/12 rounded-md ${LIGHT}`}>
        {topics.map((t) => {
          const s = state(t);
          const done = isReady(t, s);
          const word = done ? "Ready" : s?.n ? `${rightIn(t, s)} of ${formsOf(t)} right` : s?.learnt ? "Example read" : "";
          return (
            <li key={t.id} className={`flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3.5 sm:px-6 ${t === next ? "bg-white" : ""}`}>
              <div className="min-w-0 flex-[1_1_18rem]">
                <h3 className="text-lg font-semibold leading-snug">
                  {t.title} <span className="whitespace-nowrap font-normal opacity-65">({half(t.marks)} {t.marks === 1 ? "mark" : "marks"})</span>
                </h3>
                <p className="leading-snug opacity-80">{t.about}</p>
                {t.asked && <p className="text-sm leading-snug text-[#7a4a12]">In the sample paper: {t.asked}</p>}
              </div>
              <p className={`text-sm ${done ? "font-semibold text-[#2c6e3d]" : "opacity-75"}`}>
                {done && "✓ "}
                {word}
              </p>
              <div className="flex gap-2">
                <button type="button" data-first={t === next && !s?.learnt ? "" : undefined} onClick={() => go({ at: "learn", topic: t })} className={`${BTN} px-4! py-2! ${t === next && !s?.learnt ? look.btn : "ring-1 ring-[#231d18]/30 hover:bg-[#231d18]/5"}`} aria-label={`Worked example: ${t.title}`}>
                  Example
                </button>
                <button type="button" data-first={t === next && s?.learnt ? "" : undefined} onClick={() => practise(t)} className={`${BTN} px-4! py-2! ${t === next && s?.learnt ? look.btn : "ring-1 ring-[#231d18]/30 hover:bg-[#231d18]/5"}`} aria-label={`Practise: ${t.title}`}>
                  Practise
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <h2 className={`mt-9 text-2xl ${look.head}`}>Practice papers</h2>
      <p className="mt-1 max-w-2xl leading-relaxed">
        20 marks from this chapter alone, in about {minutesFor(20)} minutes. One try at each step, like the real thing. The questions are new each time.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {PAPERS[chapter].map((ids, i) => {
          const best = r.scores.filter((s) => s.paper === i).sort((a, b) => b.got - a.got)[0];
          const mine = open?.paper === i;
          return (
            <div key={i} className={`rounded-md px-5 py-4 ${LIGHT}`}>
              <h3 className="text-lg font-semibold">Paper {i + 1}</h3>
              <p className="opacity-80">
                {ids.length} questions, 20 marks{best ? `. Your best: ${half(best.got)}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {mine ? (
                  <>
                    <button type="button" onClick={() => go({ at: "paper", ...open })} className={`${BTN} px-4! py-2! ${look.btn}`}>
                      Carry on at question {open.got.length + 1}
                    </button>
                    <button type="button" onClick={() => go({ at: "paper", paper: i, seed: newSeed(), got: [], secs: 0 })} className={LINK}>
                      Start again
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => go({ at: "paper", paper: i, seed: newSeed(), got: [], secs: 0 })} className={`${BTN} px-4! py-2! ring-1 ring-[#231d18]/30 hover:bg-[#231d18]/5`}>
                    Start paper {i + 1}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- the worked example

function Bar({ home, children }: { home: () => void; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-5">
      <button type="button" onClick={home} className={LINK}>
        Exam practice
      </button>
      {children}
    </div>
  );
}

function Learn({ chapter, topic, home, next }: { chapter: Chapter; topic: Topic; home: () => void; next: () => void }) {
  const look = LOOK[chapter];
  const l = topic.lesson;
  const [i, setI] = useState(0);
  const last = i === l.steps.length - 1;
  const entries: Entry[] = l.steps.slice(0, i + 1).map((s) => ({ lines: s.ink, board: s.draw, marks: s.marks ?? null }));
  const graph = [...l.steps.slice(0, i + 1)].reverse().find((s) => s.graph)?.graph;
  return (
    <>
      <Bar home={home}>
        <p>Worked example: {topic.title}</p>
      </Bar>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Sheet ask={l.ask} extract={l.extract} figure={l.figure} show={l.show} worth={topic.marks} entries={entries} graph={graph && { graph, done: [], shade: false }} />
        <section className={`self-start rounded-md p-5 sm:p-6 lg:sticky lg:top-6 ${LIGHT}`} aria-live="polite">
          <p className="text-sm opacity-70">
            Step {i + 1} of {l.steps.length}
          </p>
          <p className="mt-1 text-lg leading-relaxed">{l.steps[i].say}</p>
          {last && (
            <div className="mt-4 border-t border-[#231d18]/20 pt-3">
              <h2 className="font-semibold">To remember</h2>
              <p className="mt-1 leading-relaxed">{l.keep}</p>
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              key={i}
              type="button"
              autoFocus
              data-primary
              onClick={() => {
                if (!last) {
                  if (i + 1 === l.steps.length - 1) markLearnt(chapter, topic.id);
                  return setI(i + 1);
                }
                next();
              }}
              className={`${BTN} ${look.btn}`}
            >
              {last ? "Now you try one" : "Next step"}
            </button>
            {i > 0 && (
              <button type="button" onClick={() => setI(i - 1)} className={LINK}>
                Back
              </button>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- one question, on its sheet

function entryOf(q: Question, i: number, o: Outcome): Entry[] {
  const s = q.steps[i];
  const red = o.how === "shown";
  const marks = s.marks ? o.got : null;
  if (s.kind === "write") {
    const part = s.part ? `${s.part}.  ` : "";
    const own: Entry[] = o.text ? [{ text: part + o.text, marks }] : [];
    // The model answer follows, unless the student's own already earned everything.
    return o.text && o.got >= s.marks ? own : [...own, { lines: ["A good answer:"], marks: o.text ? null : marks, red: true }, { text: part + s.model, marks: null, red: true }];
  }
  if (s.kind === "draw") return [{ board: { board: o.board ?? s.answer, size: s.size }, marks, red }];
  if (s.kind === "order") return [{ lines: s.lines.map((l) => l.text), marks, red }];
  return s.ink.length || s.marks ? [{ lines: s.part ? [`${s.part}.  ${s.ink[0]}`, ...s.ink.slice(1)] : s.ink, marks, red }] : [];
}

/** A step that writes nothing (reading x off a graph) puts its marks on the line after it. */
function carry(entries: Entry[]) {
  const out: Entry[] = [];
  let held = 0;
  for (const e of entries) {
    if (!e.lines?.length && !e.text && !e.board) held += e.marks ?? 0;
    else {
      out.push(held && e.marks !== null ? { ...e, marks: e.marks + held } : e);
      held = 0;
    }
  }
  return out;
}

function Attempt({ q, once, btn, number, onFinish, children }: {
  q: Question;
  once: boolean;
  btn: string;
  number?: number;
  /** Called once, when the last step is done. */
  onFinish: (got: number) => void;
  /** What to show after that. */
  children: (got: number, outs: Outcome[]) => React.ReactNode;
}) {
  const [outs, setOuts] = useState<Outcome[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const i = outs.length;
  const step = q.steps[i];
  const got = outs.reduce((s, o) => s + o.got, 0);
  const last = outs[i - 1];
  const drawn = q.steps.flatMap((s, k) => (s.kind === "plot" && k < i ? [s.line] : []));
  const done = (o: Outcome) => {
    const all = [...outs, o];
    setOuts(all);
    if (all.length === q.steps.length) onFinish(all.reduce((s, x) => s + x.got, 0));
    // On a phone the sheet grows above the panel and would push the next step off the screen.
    requestAnimationFrame(() => {
      const box = panel.current?.getBoundingClientRect();
      if (box && (box.top < 0 || box.top > innerHeight * 0.45)) panel.current!.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
      <Sheet
        number={number}
        ask={q.ask}
        extract={q.extract}
        figure={q.figure}
        show={q.show}
        worth={marksOf(q)}
        entries={carry(outs.flatMap((o, k) => entryOf(q, k, o)))}
        graph={q.graph && { graph: q.graph, done: drawn, shade: !!q.graph.shade && i >= q.graph.shade.from }}
      />
      <section ref={panel} className={`scroll-mt-3 self-start rounded-md p-5 sm:p-6 lg:sticky lg:top-4 ${LIGHT}`}>
        {last && (
          <div role="status" className={`mb-4 rounded-md border-l-4 px-4 py-2.5 leading-relaxed ${last.how === "shown" || (last.text && last.got < q.steps[i - 1].marks / 2) ? "border-[#b8432f] bg-[#fbeae4]" : "border-[#3f8a52] bg-[#e6f2e6]"}`}>
            <p>
              <b>{verdict(last, q.steps[i - 1].marks, q.steps[i - 1].kind)}</b> {last.note}
            </p>
          </div>
        )}
        {step ? (
          <div key={i}>
            <h2 className="mb-3 text-lg font-semibold leading-snug">
              {step.ask} {step.marks > 0 && <span className="whitespace-nowrap font-normal opacity-65">({half(step.marks)})</span>}
            </h2>
            {step.given && (
              <div className="math mb-3 flex flex-col text-lg">
                {step.given.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
            )}
            <StepView step={step} q={q} drawn={drawn} once={once} btn={btn} done={done} />
          </div>
        ) : (
          children(got, outs)
        )}
      </section>
    </div>
  );
}
function verdict(o: Outcome, marks: number, kind: string) {
  if (kind === "write") return o.text ? `${half(o.got)} out of ${half(marks)}.` : "Read the answer in red, then try one like it.";
  if (o.how === "shown") return kind === "draw" ? "The right diagram is on your sheet." : "The right line is on your sheet, in red.";
  return o.how === "late" ? "Right now." : "Right.";
}

function Practise({ chapter, topic, seed, n, home, again, learn }: { chapter: Chapter; topic: Topic; seed: number; n: number; home: () => void; again: () => void; learn: () => void }) {
  const look = LOOK[chapter];
  const [q] = useState(() => topic.make(seeded(seed), n));
  const of = topic.marks;
  return (
    <>
      <Bar home={home}>
        <button type="button" onClick={learn} className={LINK}>
          See the example again
        </button>
      </Bar>
      <Attempt q={q} once={false} btn={look.btn} onFinish={(got) => saveAnswer(chapter, topic, n, got)}>
        {(got, outs) => {
          const now = record(chapter).topics[topic.id];
          const left = formsOf(topic) - rightIn(topic, now);
          const late = outs.filter((o, k) => o.how === "late" && q.steps[k].kind !== "write").length;
          return (
            <>
              <h2 className="text-3xl font-semibold">
                {half(got)} out of {half(of)}
              </h2>
              <p className="mt-2 leading-relaxed">
                {got >= of
                  ? left
                    ? left === 1
                      ? "Full marks. One more, a little different, and you're ready."
                      : `Full marks. ${left} more like this, each a little different, and you're ready.`
                    : "Full marks, and you've now had every sort of question in this set. You're ready for it."
                  : late
                    ? "You got there, but not at the first try, and in an exam nobody tells you to look again. Read your sheet once, then try a new one."
                    : "Read the red lines on your sheet. Then try a new one while it's fresh."}
              </p>
              <p className="mt-2 text-sm opacity-70">NCERT {q.ref}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button type="button" autoFocus data-primary onClick={again} className={`${BTN} ${look.btn}`}>
                  Another one
                </button>
                <button type="button" onClick={home} className={LINK}>
                  Choose another kind
                </button>
              </div>
            </>
          );
        }}
      </Attempt>
    </>
  );
}

// ---------------------------------------------------------------- the paper

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Paper({ chapter, paper, seed, got: before, secs: was, home, done }: { chapter: Chapter; paper: number; seed: number; got: number[]; secs: number; home: () => void; done: (s: PaperScore, got: number[]) => void }) {
  const look = LOOK[chapter];
  const [qs] = useState(() => buildPaper(chapter, paper, seed));
  const [got, setGot] = useState(before);
  const [at, setAt] = useState(before.length);
  const [secs, setSecs] = useState(was);
  useEffect(() => {
    const id = setInterval(() => !document.hidden && setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const total = qs.reduce((s, x) => s + x.topic.marks, 0);
  const time = minutesFor(total);
  const { topic, q, n } = qs[at];
  const last = at === qs.length - 1;
  return (
    <>
      <Bar home={home}>
        <p className="tabular-nums">
          Paper {paper + 1}. Question {at + 1} of {qs.length}.{" "}
          <span className={secs > time * 60 ? "text-[#ff9d8a]" : ""}>
            {clock(secs)} of {time}:00
          </span>
        </p>
      </Bar>
      <Attempt
        key={at}
        q={q}
        once
        number={at + 1}
        btn={look.btn}
        onFinish={(g) => {
          const all = [...got, g];
          setGot(all);
          saveAnswer(chapter, topic, n, g);
          if (last) savePaper(chapter, { paper, got: all.reduce((a, b) => a + b, 0), of: total, secs, at: Date.now() });
          else saveOpen(chapter, { paper, seed, got: all, secs });
        }}
      >
        {(g) => (
          <>
            <h2 className="text-2xl font-semibold">
              {half(g)} out of {half(topic.marks)}
            </h2>
            <p className="mt-1 text-sm opacity-70">NCERT {q.ref}</p>
            <button
              type="button"
              autoFocus
              data-primary
              onClick={() => {
                if (last) return done({ paper, got: got.reduce((a, b) => a + b, 0), of: total, secs, at: 0 }, got);
                setAt(at + 1);
                window.scrollTo({ top: 0 });
              }}
              className={`mt-4 ${BTN} ${look.btn}`}
            >
              {last ? "Add up my marks" : "Next question"}
            </button>
          </>
        )}
      </Attempt>
    </>
  );
}

function Result({ chapter, score, seed, got, home, learn }: { chapter: Chapter; score: PaperScore; seed: number; got: number[]; home: () => void; learn: (t: Topic) => void }) {
  const look = LOOK[chapter];
  const [qs] = useState(() => buildPaper(chapter, score.paper, seed));
  const lost = qs.map((x, i) => ({ ...x, miss: x.topic.marks - got[i] })).filter((x) => x.miss > 0);
  const weak = lost.filter((x, i) => lost.findIndex((y) => y.topic.id === x.topic.id) === i).sort((a, b) => b.miss - a.miss);
  const share = score.got / score.of;
  return (
    <>
      <Bar home={home} />
      <section className={`mx-auto max-w-2xl rounded-md p-6 sm:p-9 ${LIGHT}`}>
        <p className="opacity-70">Paper {score.paper + 1}, finished in {clock(score.secs)}</p>
        <h1 className="mt-1 text-5xl font-semibold">
          {half(score.got)} out of {score.of}
        </h1>
        <p className="mt-3 text-lg leading-relaxed">
          {share === 1
            ? "Every mark there was. Come back in a few days and see if it lasts."
            : share >= 0.8
              ? "A strong paper. The marks you lost are listed below, and each one can be won back."
              : share >= 0.5
                ? "You have the base. Work on the first two in the list below, then take a new paper."
                : "This paper shows you where to start. Take the first one in the list, read its example, and practise it until it's ready."}
        </p>
        <table className="mt-5 w-full text-left">
          <thead className="text-sm opacity-70">
            <tr>
              <th className="py-1 font-normal">Question</th>
              <th className="py-1 text-right font-normal">Marks</th>
            </tr>
          </thead>
          <tbody>
            {qs.map((x, i) => (
              <tr key={i} className="border-t border-[#231d18]/15">
                <td className="py-1.5">
                  {i + 1}. {x.topic.title}
                </td>
                <td className={`py-1.5 text-right tabular-nums ${got[i] < x.topic.marks ? "font-semibold text-[#a33521]" : ""}`}>
                  {half(got[i])} of {half(x.topic.marks)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {weak.length > 0 && (
          <>
            <h2 className={`mt-6 text-2xl ${look.head}`}>Win these back first</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {weak.slice(0, 4).map((x) => (
                <li key={x.topic.id}>
                  <button type="button" onClick={() => learn(x.topic)} className={`${BTN} w-full bg-white text-left font-normal! ring-1 ring-[#231d18]/25 hover:bg-[#eef3f9]`}>
                    <b>{x.topic.title}</b>: read the example, then practise
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <button type="button" data-primary onClick={home} className={`mt-6 ${BTN} ${look.btn}`}>
          Back to exam practice
        </button>
      </section>
    </>
  );
}
