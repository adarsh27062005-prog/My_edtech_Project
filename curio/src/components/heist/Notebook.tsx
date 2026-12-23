"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import BookShell from "@/components/chapter/book/BookShell";
import { beamEnds, fill, own } from "@/heist/check";
import { solvePair } from "@/heist/math/linear";
import { toNumber } from "@/heist/math/rational";
import { notes01, noteOpen, type Note, type NoteBlock, type Progress } from "@/heist/notes";
import { JOB, useHeist } from "@/heist/store";
import { TIPS, type Tip } from "@/heist/world/staging";
import type { Grid } from "@/heist/types";

/** Which notes the player has reached, and which of those are new since the last look. */
export function useNotes() {
  const { room, beat, screen, notesSeen } = useHeist();
  const at: Progress = { room, beat, inRoom: screen === "room", finished: screen === "debrief" };
  const open = notes01.filter((n) => noteOpen(n, at, JOB.rooms));
  const fresh = open.filter((n) => !notesSeen.includes(n.id)).map((n) => n.id);
  return { open, fresh, total: notes01.length };
}

/** The Brain's maths notebook: an exercise book whose pages fill as the job teaches. */
export default function Notebook({ onClose }: { onClose: () => void }) {
  const { open, fresh, total } = useNotes();
  const bind = useHeist((s) => s.bind);
  const markSeen = useHeist((s) => s.markNotesSeen);
  const { room, screen } = useHeist();

  // New notes keep their highlight for this visit; they count as seen on closing.
  const [freshAtOpen] = useState(fresh);
  const openNow = useRef<string[]>([]);
  useEffect(() => {
    openNow.current = open.map((n) => n.id);
  });
  useEffect(() => () => markSeen(openNow.current), [markSeen]);

  const found = useHeist((s) => s.tips);
  const tips = useMemo(() => TIPS.filter((t) => found.includes(t.id)), [found]);
  const flow = useMemo(() => <Flow notes={open} bind={bind} fresh={freshAtOpen} total={total} tips={tips} />, [open, bind, freshAtOpen, total, tips]);
  const target = freshAtOpen[0] ?? open[open.length - 1]?.id;
  const here = JOB.rooms[room];
  const next =
    screen === "debrief"
      ? "Job done. Every note from tonight is here for revision."
      : `Next: ${here.name}. ${here.blurb}`;

  return (
    <BookShell
      flow={flow}
      cover={<Cover />}
      openAt={target ? `n-${target}` : null}
      next={next}
      heads={["Maths, Chapter 3", "Pair of Linear Equations"]}
      look="notebook"
      textClass="nb-text"
      onClose={onClose}
    />
  );
}

function Cover() {
  return (
    <div className="nb-cover relative flex h-full flex-col items-center rounded-r-[0.9cqw] pt-[13cqh]">
      <div className="nb-label w-[21cqw] -rotate-1 rounded-[0.4cqw] px-[1.6cqw] pb-[1.4cqw] pt-[1cqw]">
        <p className="nb-printed text-[max(0.85cqw,10.5px)]">NAME</p>
        <p className="nb-ink -mt-[0.3cqw] border-b border-[#9db8d9] text-[1.7cqw] leading-[1.4]">The Brain</p>
        <p className="nb-printed mt-[0.5cqw] text-[max(0.85cqw,10.5px)]">SUBJECT</p>
        <p className="nb-ink -mt-[0.3cqw] border-b border-[#9db8d9] text-[max(1.45cqw,11px)] leading-[1.4]">Maths, Class 10</p>
        <p className="nb-printed mt-[0.5cqw] text-[max(0.85cqw,10.5px)]">TOPIC</p>
        <p className="nb-ink -mt-[0.3cqw] border-b border-[#9db8d9] text-[max(1.25cqw,10.5px)] leading-[1.4]">Ch. 3: Pair of Linear Equations</p>
      </div>
      <p className="nb-ink mt-auto mb-[9cqh] -rotate-2 text-[max(1.2cqw,10.5px)] text-[#2a3f66]/80">Notes from the Two-Line Job</p>
    </div>
  );
}

/** The notebook's text, in reading order. Page 0 is the inside front page. */
function Flow({ notes, bind, fresh, total, tips }: { notes: Note[]; bind: Record<string, string>; fresh: string[]; total: number; tips: Tip[] }) {
  const f = (t: string) => fill(t, bind);
  return (
    <>
      <section className="[break-after:column]">
        <p className="nb-title mt-[var(--lh)] text-center">My notebook</p>
        <p className="text-center">The Two-Line Job</p>
        <p className="mt-[var(--lh)]">Class 10 Maths, Chapter 3:</p>
        <p>Pair of Linear Equations in Two Variables</p>
        <p className="mt-[var(--lh)]">Written up while Nani explains, one lock at a time.</p>
        <p className="nb-red">Boxed in red = learn this.</p>
        <p className="mt-[var(--lh)] nb-pencil">
          {notes.length === 0 ? "Nothing written yet. The notes start on the rooftop." : `${notes.length} of ${total} notes written so far.`}
        </p>
      </section>
      {notes.map((n) => (
        <div key={n.id} data-at={`n-${n.id}`} className={fresh.includes(n.id) ? "nb-new" : ""}>
          {n.blocks.map((b, i) => (
            <Block key={i} b={b} f={f} bind={bind} />
          ))}
        </div>
      ))}
      {notes.length > 0 && notes.length < total && <p className="nb-pencil mt-[var(--lh)] text-center">(more notes as the job goes on)</p>}
      {tips.length > 0 && (
        <section className="mt-[var(--lh)]">
          <h3 className="nb-h keep">Exam tips I found lying about</h3>
          {tips.map((t) => (
            <p key={t.id} className="keep">
              <span className="nb-red">{t.label}.</span> {t.text}
            </p>
          ))}
        </section>
      )}
    </>
  );
}

function Block({ b, f, bind }: { b: NoteBlock; f: (t: string) => string; bind: Record<string, string> }) {
  switch (b.k) {
    case "h":
      return (
        <h3 className="nb-h keep mt-[var(--lh)] flex items-baseline justify-between">
          <span>{b.text}</span>
          <span className="nb-ref">NCERT {b.ref}</span>
        </h3>
      );
    case "sub":
      return <p className="nb-sub keep">{b.text}</p>;
    case "p":
      return <p>{f(b.text)}</p>;
    case "eq":
      return (
        <p className="nb-eq keep flex justify-between">
          <span>{f(b.text)}</span>
          {b.tag && <span className="nb-pencil">{b.tag}</span>}
        </p>
      );
    case "steps":
      return (
        <div className="nb-steps keep">
          {b.lines.map((l) => (
            <p key={l}>{f(l)}</p>
          ))}
        </div>
      );
    case "box":
      return <p className="nb-box keep whitespace-pre-line">{f(b.text)}</p>;
    case "sketch":
      return <Sketch equations={b.equations.map(f)} letters={b.letters} grid={b.grid} caption={b.caption.map(f)} bind={bind} />;
  }
}

const PEN = ["#c0392b", "#1f4f9c"];

/** A small hand sketch of a pair of lines, with the crossing ringed. Six ruled lines tall. */
function Sketch({ equations, letters, grid, caption, bind }: { equations: string[]; letters: [string, string]; grid: Grid; caption: string[]; bind: Record<string, string> }) {
  const W = 100;
  const H = 100;
  const sx = (x: number) => 8 + ((x - grid.x[0]) / (grid.x[1] - grid.x[0])) * (W - 14);
  const sy = (y: number) => H - 8 - ((y - grid.y[0]) / (grid.y[1] - grid.y[0])) * (H - 14);
  const eqs = equations.map((e) => own(e, letters, bind));
  const segs = eqs.map((e) => beamEnds(e, letters, grid));
  const meet = eqs.length === 2 ? solvePair(eqs[0], eqs[1], letters) : null;
  const same = segs.length === 2 && segs[0] && segs[1] && JSON.stringify(segs[0]) === JSON.stringify(segs[1]);
  return (
    <div className="keep flex h-[calc(var(--lh)*6)] items-center gap-[1.2cqw]">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-auto shrink-0 overflow-visible" aria-hidden>
        <defs>
          <filter id="nb-wobble">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" />
            <feDisplacementMap in="SourceGraphic" scale="1.6" />
          </filter>
        </defs>
        <g filter="url(#nb-wobble)" strokeLinecap="round" fill="none">
          {/* Axes, in pencil. */}
          <path d={`M8 ${H - 8}H${W - 2}M8 ${H - 8}V2`} stroke="#5d5a55" strokeWidth="1.1" />
          <path d={`M${W - 5} ${H - 10.5}l3 2.5-3 2.5M5.5 5l2.5-3 2.5 3`} stroke="#5d5a55" strokeWidth="1" />
          {segs.map(
            (s, i) =>
              s && (
                <path
                  key={i}
                  d={`M${sx(s[0].x)} ${sy(s[0].y)}L${sx(s[1].x)} ${sy(s[1].y)}`}
                  stroke={PEN[i % 2]}
                  strokeWidth={same && i === 1 ? 1.4 : 2}
                  strokeDasharray={same && i === 1 ? "5 4" : undefined}
                />
              ),
          )}
          {meet && <circle cx={sx(toNumber(meet[letters[0]]))} cy={sy(toNumber(meet[letters[1]]))} r="4.5" stroke="#2b2420" strokeWidth="1.2" />}
        </g>
        <text x={W - 3} y={H - 12} className="nb-axis">
          {letters[0]}
        </text>
        <text x={1} y={6} className="nb-axis">
          {letters[1]}
        </text>
      </svg>
      <div className="min-w-0">
        {caption.map((c) => (
          <p key={c}>{c}</p>
        ))}
      </div>
    </div>
  );
}
