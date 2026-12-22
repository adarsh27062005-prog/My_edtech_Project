"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import PrintButton from "@/components/review/PrintButton";
import { CHAPTERS } from "@/lib/chapters";
import { ALL, shaky } from "@/study/daily";
import { dayKey, days, daysBefore, streak } from "@/study/days";
import { NAMES, daysTo, examDate, pack, plan, progress, restore, setExamDate, unpack, whatNext, type ChapterProgress } from "@/study/progress";
import { SKILLS } from "@/study/skills";

/**
 * What this browser knows about the student: what to do next, each chapter, the shaky spots and the days they studied.
 * Printed, the same page is a one-page report for a teacher or a parent.
 */

const PANEL = "rounded-md bg-[#f7f3ea] p-5 text-[#231d18] sm:p-7 print:rounded-none print:bg-white print:p-0";
const BTN = "rounded bg-[#e3a048] px-5 py-2.5 font-semibold text-[#1c1408] hover:bg-[#f3c98a]";
const LINK = "py-1 underline decoration-dotted underline-offset-4";
const H2 = "font-fell text-2xl";
const long = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export default function Progress() {
  const [all] = useState(() => ALL.map(progress));
  const [next] = useState(() => whatNext(all));
  const [weak] = useState(shaky);
  const [studied] = useState(days);
  const [name, setName] = useState(() => localStorage.getItem("curio-name") ?? "");
  const run = streak(studied), total = Object.values(studied).reduce((s, d) => s + d.q, 0);
  return (
    <main className="landing min-h-dvh w-full self-start print:bg-white! print:text-[#231d18]!">
      <nav className="flex items-center justify-between px-5 py-4 sm:px-10 sm:py-6 print:hidden">
        <Link href="/" transitionTypes={["nav-back"]} className="font-fell text-3xl text-[#f2ead9]" style={{ viewTransitionName: "curio-mark" }}>
          Curio
        </Link>
        <Link href="/chapters" transitionTypes={["nav-back"]} className="py-2 text-[0.95rem] text-[#d8cfbf] hover:text-white">
          Chapters
        </Link>
      </nav>
      <div className="mx-auto max-w-5xl space-y-5 px-4 pb-20 pt-4 sm:px-8 print:max-w-none print:space-y-4 print:p-0">
        <header>
          <h1 className="font-fell text-[clamp(2.4rem,4.4vw,3.6rem)] leading-tight text-[#f6efe1] print:text-3xl print:text-[#231d18]">
            <span className="print:hidden">My progress</span>
            <span className="hidden print:inline">Curio progress report{name && `: ${name}`}</span>
          </h1>
          <p className="hidden text-sm print:block">
            {long(new Date())}. CBSE Class 10. These are scores from practice in Curio, not school marks.
          </p>
        </header>

        <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-md border-l-4 border-[#e3a048] bg-[#16223a] px-5 py-5 sm:px-7 print:hidden">
          <div className="min-w-0 flex-[1_1_20rem]">
            <h2 className="text-xl font-semibold text-[#f6efe1]">Next: {next.text}</h2>
            <p className="mt-1 leading-relaxed text-[#cfc7b9]">{next.why}</p>
          </div>
          <Link href={next.href} className={BTN}>
            Go
          </Link>
        </section>

        <section className={PANEL}>
          <h2 className={H2}>Chapters</h2>
          <ul className="mt-2 divide-y divide-[#231d18]/12">
            {all.map((p) => (
              <Row key={p.ch} p={p} />
            ))}
          </ul>
        </section>

        <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr] print:grid-cols-2 print:gap-10">
          <section className={PANEL}>
            <h2 className={H2}>Shaky spots</h2>
            {weak.length ? (
              <>
                <p className="mt-1 leading-relaxed">Missed the last time they came up.</p>
                <ul className="mt-3 divide-y divide-[#231d18]/12">
                  {weak.slice(0, 10).map((w) => (
                    <li key={w.id} className="flex items-baseline justify-between gap-4 py-1.5">
                      <span>{SKILLS[w.ch][w.id]}</span>
                      <span className="text-sm opacity-70">{NAMES[w.ch]}</span>
                    </li>
                  ))}
                </ul>
                {weak.length > 10 && <p className="mt-2 text-sm opacity-75">And {weak.length - 10} more.</p>}
                <a href="/today?shaky" className={`mt-4 inline-block print:hidden ${BTN}`}>
                  Work on these
                </a>
              </>
            ) : (
              <p className="mt-1 leading-relaxed">{total ? "None just now. A question you miss is kept here until you get it right." : "Questions you miss in reviews and in today’s five will be listed here, so you know what to look at again."}</p>
            )}
          </section>
          <section className={PANEL}>
            <h2 className={H2}>Days studied</h2>
            <p className="mt-1 leading-relaxed">
              {total ? (
                <>
                  {total} {total === 1 ? "question" : "questions"} answered. {run.now > 0 && `${run.now} ${run.now === 1 ? "day" : "days"} in a row now${run.best > run.now ? `, ${run.best} at best` : ""}.`}
                </>
              ) : (
                "Answer one question and today is marked."
              )}
            </p>
            <Calendar studied={studied} />
            <Link href="/today" className={`mt-3 inline-block print:hidden ${LINK}`}>
              Today&rsquo;s five
            </Link>
          </section>
        </div>

        <Exam left={all.reduce((s, p) => s + p.topics - p.ready, 0)} />

        <section className={`print:hidden ${PANEL}`}>
          <h2 className={H2}>Show it to someone</h2>
          <p className="mt-1 max-w-2xl leading-relaxed">Print this page, or save it as a PDF, for a teacher or a parent. Your name goes on the paper and stays on this device.</p>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1 text-sm">
              Your name
              <input
                value={name}
                maxLength={40}
                onChange={(e) => {
                  setName(e.target.value);
                  localStorage.setItem("curio-name", e.target.value);
                }}
                className="w-60 rounded bg-white px-3 py-2 text-base ring-1 ring-[#231d18]/30"
              />
            </label>
            <PrintButton />
          </div>
        </section>
        <Move />
      </div>
    </main>
  );
}

/** Filled squares for finished parts of the game. */
function Parts({ p }: { p: ChapterProgress }) {
  return (
    <div className="flex gap-1" role="img" aria-label={`${p.played} of ${p.parts} ${p.part}s finished`}>
      {Array.from({ length: p.parts }, (_, i) => (
        <span key={i} className={`h-2.5 flex-1 rounded-[2px] ring-1 ring-inset ring-[#231d18]/35 [print-color-adjust:exact] ${i < p.played ? "bg-[#c47d22]" : ""}`} />
      ))}
    </div>
  );
}

/** How well the review questions are known, as one bar. */
function Memory({ p }: { p: ChapterProgress }) {
  const parts = [
    [p.firm, "bg-[#2c6e3d]", "firm"],
    [p.once, "bg-[#8fbf8f]", "right once"],
    [p.missed, "bg-[#b8432f]", "missed last time"],
  ] as const;
  const seen = p.firm + p.once + p.missed;
  return (
    <>
      <div className="flex h-2.5 overflow-hidden rounded-[2px] ring-1 ring-inset ring-[#231d18]/35" aria-hidden>
        {parts.map(([n, c]) => n > 0 && <span key={c} style={{ flexGrow: n }} className={`${c} basis-0 [print-color-adjust:exact]`} />)}
        {p.unseen > 0 && <span style={{ flexGrow: p.unseen }} className="basis-0" />}
      </div>
      <p className="mt-1 text-sm leading-snug">{seen ? parts.filter(([n]) => n).map(([n, , w]) => `${n} ${w}`).join(", ") + `, of ${seen + p.unseen}` : "Not asked yet"}</p>
    </>
  );
}

function Row({ p }: { p: ChapterProgress }) {
  const c = CHAPTERS.find((x) => x.id === p.ch)!;
  const when = p.status.kind === "due" ? "Review due today" : p.status.kind === "waiting" ? `Next review in ${p.status.days} ${p.status.days === 1 ? "day" : "days"}` : "";
  return (
    <li className="break-inside-avoid py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 className="text-xl font-semibold">{c.title}</h3>
        <p className="text-sm opacity-75">
          {c.subject}. {c.book}
        </p>
      </div>
      <dl className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-3 print:grid-cols-3">
        <div>
          <dt className="mb-1.5 text-sm font-semibold">Played</dt>
          <dd>
            <Parts p={p} />
            <p className="mt-1 text-sm leading-snug">{p.finished ? "Finished" : p.played ? `${p.played} of ${p.parts} ${p.part}s` : `No ${p.part} finished yet`}</p>
          </dd>
        </div>
        <div>
          <dt className="mb-1.5 text-sm font-semibold">Remembered</dt>
          <dd>
            <Memory p={p} />
          </dd>
        </div>
        <div>
          <dt className="mb-1.5 text-sm font-semibold">Ready for the exam</dt>
          <dd>
            <div className="h-2.5 overflow-hidden rounded-[2px] ring-1 ring-inset ring-[#231d18]/35" aria-hidden>
              <div className="h-full bg-[#2c5a8c] [print-color-adjust:exact]" style={{ width: `${(p.ready / p.topics) * 100}%` }} />
            </div>
            <p className="mt-1 text-sm leading-snug">
              {p.ready} of {p.topics} kinds of question{p.best ? `. Best paper: ${+p.best.got.toFixed(1)} of ${p.best.of}` : ""}
            </p>
          </dd>
        </div>
      </dl>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-5 text-sm print:hidden">
        <Link href={c.href} transitionTypes={["step-in"]} className={LINK}>
          {p.finished ? "Play again" : p.played ? "Carry on playing" : "Play"}
        </Link>
        <Link href={`/${p.ch}/exam`} className={LINK}>
          Exam practice{p.ready < p.topics && p.next ? `, next: ${p.next}` : ""}
        </Link>
        <Link href={`/${p.ch}/revise`} className={LINK}>
          Revision sheet
        </Link>
        {when && (
          <Link href={`/${p.ch}/review`} className={`${LINK} ${p.status.kind === "due" ? "font-semibold text-[#9b2c24]" : ""}`}>
            {when}
          </Link>
        )}
      </p>
    </li>
  );
}

/** The last five weeks, Monday first. */
function Calendar({ studied }: { studied: ReturnType<typeof days> }) {
  const cells = useMemo(() => {
    const now = new Date(), monday = (now.getDay() + 6) % 7;
    return Array.from({ length: 35 }, (_, i) => daysBefore(28 + monday - i, now));
  }, []);
  const now = dayKey();
  return (
    <table className="mt-4 w-full max-w-[21rem] table-fixed border-separate border-spacing-1 text-center text-sm">
      <thead>
        <tr>
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <th key={d} scope="col" className="font-normal opacity-70">
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[0, 1, 2, 3, 4].map((w) => (
          <tr key={w}>
            {cells.slice(w * 7, w * 7 + 7).map((d) => {
              const k = dayKey(d), q = studied[k]?.q ?? 0;
              return (
                <td key={k} title={q ? `${long(d)}: ${q} answered` : long(d)} className={`h-8 rounded-[3px] [print-color-adjust:exact] ${k > now ? "opacity-30" : q >= 5 ? "bg-[#c47d22] font-semibold text-white" : q ? "bg-[#ecc88f]" : "bg-[#231d18]/6"} ${k === now ? "outline-2 outline-[#231d18]" : ""}`}>
                  {d.getDate()}
                  {q > 0 && <span className="sr-only">, {q} answered</span>}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Exam({ left }: { left: number }) {
  const [date, setDate] = useState(examDate);
  const n = date ? daysTo(date) : null;
  return (
    <section className={`${PANEL} ${date ? "" : "print:hidden"}`}>
      <h2 className={H2}>{n === null ? "When is your exam?" : n > 0 ? `${n} ${n === 1 ? "day" : "days"} to your exam` : "Your exam"}</h2>
      <p className="mt-1 max-w-2xl leading-relaxed">{n === null ? "Set the date, and Curio works out how many kinds of question to get ready each day." : plan(left, n)}</p>
      <label className="mt-4 flex items-center gap-3 text-sm print:hidden">
        Exam date
        <input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setExamDate(e.target.value);
          }}
          className="rounded bg-white px-3 py-2 text-base ring-1 ring-[#231d18]/30"
        />
      </label>
    </section>
  );
}

/** Progress lives in one browser. A file carries it to another. */
function Move() {
  const file = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<ReturnType<typeof unpack>>(null);
  const [wrong, setWrong] = useState(false);
  const saveFile = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([pack()], { type: "application/json" }));
    a.download = `curio-progress-${dayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const when = found && !Number.isNaN(Date.parse(found.saved)) ? ` from ${long(new Date(found.saved))}` : "";
  return (
    <section className={`print:hidden ${PANEL}`}>
      <h2 className={H2}>Keep it safe, or move it</h2>
      <p className="mt-1 max-w-2xl leading-relaxed">Your progress is kept in this browser only. Save it to a file as a spare copy, or to open on another phone or laptop.</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" onClick={saveFile} className="rounded px-4 py-2 font-semibold ring-1 ring-[#231d18]/40 hover:bg-[#231d18]/6">
          Save to a file
        </button>
        <button type="button" onClick={() => file.current?.click()} className="rounded px-4 py-2 font-semibold ring-1 ring-[#231d18]/40 hover:bg-[#231d18]/6">
          Open a saved file
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="A saved progress file"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const got = f.size < 5e6 ? unpack(await f.text()) : null;
            setFound(got);
            setWrong(!got);
          }}
        />
      </div>
      {wrong && (
        <p role="alert" className="mt-3 text-[#9b2c24]">
          That isn&rsquo;t a Curio progress file. Look for one named curio-progress and a date.
        </p>
      )}
      {found && (
        <div role="alert" className="mt-4 rounded border-l-4 border-[#b8432f] bg-[#fbeae4] px-4 py-3">
          <p className="leading-relaxed">Replace everything in this browser with the progress{when}? What is here now will be lost.</p>
          <div className="mt-3 flex gap-4">
            <button
              type="button"
              onClick={() => {
                restore(found.data);
                location.reload();
              }}
              className="rounded bg-[#9b2c24] px-4 py-2 font-semibold text-white hover:bg-[#b8432f]"
            >
              Replace it
            </button>
            <button type="button" onClick={() => setFound(null)} className={LINK}>
              Keep what is here
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
