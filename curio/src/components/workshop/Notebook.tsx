"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import BookShell from "@/components/chapter/book/BookShell";
import { ammeter, battery, cell, fuse, key, voltmeter } from "@/workshop/jobs/parts";
import { noteOpen, notes01, type Note, type NoteBlock } from "@/workshop/notes";
import { JOB, useWorkshop } from "@/workshop/store";
import type { Part } from "@/workshop/circuit";
import { TIPS, type Tip } from "@/workshop/world/staging";
import { Diagram, SymbolIcon } from "./BoardView";

/** Which notes the player has reached, and which of those are new since the last look. */
export function useNotes() {
  const { stall, beat, lit, notesSeen } = useWorkshop();
  const at = { stall, beat, finished: lit >= JOB.stalls.length };
  const open = notes01.filter((n) => noteOpen(n, JOB.stalls, at));
  const fresh = open.filter((n) => !notesSeen.includes(n.id)).map((n) => n.id);
  return { open, fresh, total: notes01.length };
}

/** The apprentice's science notebook: its pages fill as Bua teaches. */
export default function Notebook({ onClose }: { onClose: () => void }) {
  const { open, fresh, total } = useNotes();
  const markSeen = useWorkshop((s) => s.markNotesSeen);
  const { stall, screen } = useWorkshop();

  // New notes keep their highlight for this visit; they count as seen on closing.
  const [freshAtOpen] = useState(fresh);
  const openNow = useRef<string[]>([]);
  useEffect(() => {
    openNow.current = open.map((n) => n.id);
  });
  useEffect(() => () => markSeen(openNow.current), [markSeen]);

  const found = useWorkshop((s) => s.tips);
  const tips = useMemo(() => TIPS.filter((t) => found.includes(t.id)), [found]);
  const flow = useMemo(() => <Flow notes={open} fresh={freshAtOpen} total={total} tips={tips} />, [open, freshAtOpen, total, tips]);
  const target = freshAtOpen[0] ?? open[open.length - 1]?.id;
  const here = JOB.stalls[stall];

  return (
    <BookShell
      flow={flow}
      cover={<Cover />}
      openAt={target ? `n-${target}` : null}
      next={screen === "end" ? "The mela is lit. Every note from tonight is here for revision." : `Next: ${here.name}. ${here.blurb}`}
      heads={["Science, Chapter 11", "Electricity"]}
      look="notebook"
      textClass="nb-text"
      onClose={onClose}
    />
  );
}

function Cover() {
  return (
    <div className="nb-cover relative flex h-full flex-col items-center rounded-r-[0.9cqw] pt-[13cqh]">
      <div className="nb-label w-[21cqw] rotate-1 rounded-[0.4cqw] px-[1.6cqw] pb-[1.4cqw] pt-[1cqw]">
        <p className="nb-printed text-[max(0.85cqw,10.5px)]">NAME</p>
        <p className="nb-ink -mt-[0.3cqw] border-b border-[#9db8d9] text-[1.7cqw] leading-[1.4]">The Apprentice</p>
        <p className="nb-printed mt-[0.5cqw] text-[max(0.85cqw,10.5px)]">SUBJECT</p>
        <p className="nb-ink -mt-[0.3cqw] border-b border-[#9db8d9] text-[max(1.45cqw,11px)] leading-[1.4]">Science, Class 10</p>
        <p className="nb-printed mt-[0.5cqw] text-[max(0.85cqw,10.5px)]">TOPIC</p>
        <p className="nb-ink -mt-[0.3cqw] border-b border-[#9db8d9] text-[max(1.25cqw,10.5px)] leading-[1.4]">Ch. 11: Electricity</p>
      </div>
      <p className="nb-ink mt-auto mb-[9cqh] -rotate-2 text-[max(1.2cqw,10.5px)] text-[#2a3f66]/80">Notes from the winter mela</p>
    </div>
  );
}

function Flow({ notes, fresh, total, tips }: { notes: Note[]; fresh: string[]; total: number; tips: Tip[] }) {
  return (
    <>
      <section className="[break-after:column]">
        <p className="nb-title mt-[var(--lh)] text-center">My notebook</p>
        <p className="text-center">Light Up the Mela</p>
        <p className="mt-[var(--lh)]">Class 10 Science, Chapter 11:</p>
        <p>Electricity</p>
        <p className="mt-[var(--lh)]">Written up while Bua teaches, one stall at a time.</p>
        <p className="nb-red">Boxed in red = learn this.</p>
        <p className="nb-pencil mt-[var(--lh)]">{notes.length === 0 ? "Nothing written yet. The notes start with Bua's torch." : `${notes.length} of ${total} notes written so far.`}</p>
      </section>
      {notes.map((n) => (
        <div key={n.id} data-at={`n-${n.id}`} className={fresh.includes(n.id) ? "nb-new" : ""}>
          {n.blocks.map((b, i) => (
            <Block key={i} b={b} />
          ))}
        </div>
      ))}
      {notes.length > 0 && notes.length < total && <p className="nb-pencil mt-[var(--lh)] text-center">(more notes as the night goes on)</p>}
      {tips.length > 0 && (
        <section className="mt-[var(--lh)]">
          <h3 className="nb-h keep">Exam tips I found at the fair</h3>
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

const SYMBOLS: [string, Part | "joint" | "cross"][] = [
  ["cell", cell()],
  ["battery", battery(6)],
  ["key, open", key()],
  ["key, closed", key(true)],
  ["bulb", { kind: "bulb", name: "bulb" }],
  ["resistor", { kind: "resistor", name: "resistor" }],
  ["rheostat", { kind: "rheostat", name: "rheostat" }],
  ["ammeter", ammeter()],
  ["voltmeter", voltmeter()],
  ["wires joined", "joint"],
  ["wires crossing", "cross"],
  ["fuse", fuse(5)],
];

function Block({ b }: { b: NoteBlock }) {
  switch (b.k) {
    case "h":
      return (
        <h3 className="nb-h keep mt-[var(--lh)] flex [break-after:avoid] items-baseline justify-between">
          <span>{b.text}</span>
          <span className="nb-ref">NCERT {b.ref}</span>
        </h3>
      );
    case "sub":
      return <p className="nb-sub keep [break-after:avoid]">{b.text}</p>;
    case "p":
      return <p>{b.text}</p>;
    case "eq":
      return (
        <p className="nb-eq keep flex justify-between">
          <span>{b.text}</span>
          {b.tag && <span className="nb-pencil">{b.tag}</span>}
        </p>
      );
    case "steps":
      return (
        <div className="nb-steps keep">
          {b.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      );
    case "box":
      return <p className="nb-box keep whitespace-pre-line">{b.text}</p>;
    case "table":
      return (
        <div className="keep">
          {b.rows.map(([x, y]) => (
            <p key={x} className="flex gap-[1cqw]">
              <span className="w-[42%] shrink-0 font-bold">{x}</span>
              <span>{y}</span>
            </p>
          ))}
        </div>
      );
    case "circuit":
      return (
        <div className="keep flex h-[calc(var(--lh)*5)] items-center gap-[1.4cqw] text-[#1f4f9c]">
          <div className="h-full w-[13cqw] shrink-0 py-[0.2cqw] [&_svg]:h-full [&_svg]:w-full">
            <Diagram board={b.board} names />
          </div>
          <div className="min-w-0 text-[#2b3a5c]">
            {b.caption.map((c) => (
              <p key={c}>{c}</p>
            ))}
          </div>
        </div>
      );
    case "graph":
      return (
        <div className="keep flex h-[calc(var(--lh)*5)] items-center gap-[1.4cqw]">
          <svg viewBox="0 0 110 90" className="h-full w-auto shrink-0" aria-hidden>
            <path d="M14 78 H104 M14 78 V6 M100 75 l4 3 l-4 3 M11 10 l3 -4 l3 4" fill="none" stroke="#5d5a55" strokeWidth="1.2" />
            <path d="M14 78 L94 14" stroke="#1f4f9c" strokeWidth="2" strokeLinecap="round" />
            {[1, 2, 3, 4].map((n) => (
              <circle key={n} cx={14 + 18 * n} cy={78 - 14.4 * n} r="2.6" fill="#c0392b" />
            ))}
            <text x="97" y="88" className="nb-axis">
              I
            </text>
            <text x="3" y="12" className="nb-axis">
              V
            </text>
          </svg>
          <div className="min-w-0">
            {b.caption.map((c) => (
              <p key={c}>{c}</p>
            ))}
          </div>
        </div>
      );
    case "symbols":
      return (
        <div className="keep grid h-[calc(var(--lh)*9)] grid-cols-2 items-center gap-x-[1cqw]">
          {SYMBOLS.map(([name, p]) => (
            <p key={name} className="flex items-center gap-[0.7cqw] leading-none">
              <SymbolIcon p={p} className="h-[2.4cqw] w-[4.8cqw] shrink-0 text-[#1f4f9c]" />
              {name}
            </p>
          ))}
        </div>
      );
  }
}
