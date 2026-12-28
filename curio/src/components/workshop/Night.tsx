"use client";

import { useEffect, useRef, useState } from "react";
import { logLine } from "@/components/chapter/logStore";
import { byKey, focusSoon } from "@/components/chapter/MenuKeys";
import { setMood } from "@/game/audio/music";
import { sfx } from "@/game/audio/sound";
import { speak } from "@/game/audio/voice";
import { clockText, MIDNIGHT, minutesAt, MOST_LATE } from "@/workshop/clock";
import { JOB, useWorkshop } from "@/workshop/store";
import type { Line, Proof, ProofBeat, ShowdownBeat, SwitchBeat } from "@/workshop/types";
import { Btn, Face } from "./ui";

/** The clock on the gate. The bet runs out at midnight, and each slip costs a minute. */
export function Clock({ framed = false }: { framed?: boolean }) {
  const { stall, beat, wrong, burnt } = useWorkshop();
  const slips = wrong + burnt;
  const [start] = useState(slips);
  const m = minutesAt(JOB.stalls, stall, beat, slips);
  const cost = slips > start && slips <= MOST_LATE;
  useEffect(() => {
    if (cost) sfx.tick();
  }, [cost, slips]);
  const hand = (turn: number, long: number, w: number) => <line x1="50" y1="50" x2="50" y2={50 - long} stroke="#2b2236" strokeWidth={w} strokeLinecap="round" transform={`rotate(${turn} 50 50)`} style={{ transition: "transform 500ms" }} />;
  return (
    <span
      className={`relative flex items-center gap-[0.6cqw] whitespace-nowrap ${framed ? "rounded-[0.4cqw] bg-[var(--night)]/75 px-[0.8cqw] py-[0.35cqw]" : ""}`}
      role="img"
      aria-label={`The clock says ${clockText(m)}. The wheel must turn by midnight.`}
    >
      <svg viewBox="0 0 100 100" className="h-[2.3cqw] w-[2.3cqw]" aria-hidden>
        <circle cx="50" cy="50" r="46" fill="#f6ecd6" stroke="var(--marigold)" strokeWidth="7" />
        <circle cx="50" cy="13" r="5" fill="var(--rani)" />
        {hand((m % 60) * 6, 33, 6)}
        {hand(((m / 60 + 7) % 12) * 30, 22, 9)}
      </svg>
      <span className="math text-[1.1em]">{clockText(m)}</span>
      {stall > 0 && m < MIDNIGHT && <span className="text-[max(0.85em,10.5px)] text-[var(--cream-dim)]">wheel by 12:00</span>}
      {cost && (
        <span key={slips} className="late absolute left-[2.6cqw] top-full mt-[0.3cqw] rounded-[0.3cqw] bg-[var(--night)] px-[0.6cqw] py-[0.1cqw] text-[max(0.9em,10.5px)] font-semibold text-[#ffb3a6]">
          +1 minute
        </span>
      )}
    </span>
  );
}

/** One reading, on the cardboard tag it was written on. */
function Tag({ p, big = false }: { p: Proof; big?: boolean }) {
  return (
    <>
      <span className={`font-rozha block leading-tight text-[#8a2450] ${big ? "text-[1.7em]" : "text-[1.02em]"}`}>{p.title}</span>
      {p.reading.map((r) => (
        <span key={r} className={`math block leading-snug ${big ? "mt-[0.4cqw] text-[1.6em]" : "text-[max(0.92em,10.5px)]"}`}>
          {r}
        </span>
      ))}
    </>
  );
}

/** Something worth keeping: the reading goes into the player's pocket. */
export function ProofCard({ beat, onDone }: { beat: ProofBeat; onDone: () => void }) {
  const at = JOB.proofs.findIndex((p) => p.id === beat.card);
  const p = JOB.proofs[at];
  useEffect(() => {
    sfx.reveal();
    speak("bua", beat.say);
    logLine("mela", { kind: "note", title: p.title, text: p.reading.join("\n") });
  }, [beat, p]);
  return (
    <div data-menu className="absolute inset-0 z-[5] flex items-center justify-center pt-[6cqh]">
      <div className="flex w-[58cqw] flex-col items-center gap-[2cqw]">
        <div className="mela-tag rise w-[36cqw] rotate-[-1.5deg] px-[3cqw] pb-[2cqw] pt-[1.8cqw] text-[#2b2236]">
          <p className="mb-[0.6cqw] text-[max(0.9em,10.5px)] text-[#6b5a45]">
            Reading {at + 1} of {JOB.proofs.length}
          </p>
          <Tag p={p} big />
        </div>
        <div className="mela-panel flex w-full items-center gap-[1.4cqw] rounded-[0.9cqw] px-[1.6cqw] py-[1.1cqw]">
          <Face who="bua" size={4.4} />
          <p className="flex-1 text-[1.1em] leading-snug">{beat.say}</p>
          <Btn primary onClick={onDone} className="shrink-0">
            Keep it
          </Btn>
        </div>
      </div>
    </div>
  );
}

/** The stall is mended and still dark. The player pulls the switch, and watches it come back. */
export function SwitchOn({ beat, onPull, onDone }: { beat: SwitchBeat; onPull: () => void; onDone: () => void }) {
  const [down, setDown] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  // Time to look at what you did. Then the story goes on by itself, or sooner with a tap. It waits
  // while a book is open on top.
  const reading = useWorkshop((s) => s.notebook || s.log);
  useEffect(() => {
    if (!down || reading) return;
    const t = setTimeout(() => done.current(), 4600);
    return () => clearTimeout(t);
  }, [down, reading]);
  const pull = () => {
    if (down) return;
    setDown(true);
    sfx.lever();
    sfx.lights();
    setMood("tense");
    onPull();
    const s = beat.sound;
    if (s === "stage") sfx.drum();
    if (s === "glass") sfx.glass();
    if (s === "sizzle") sfx.sizzle();
    if (s === "wheel") sfx.motor();
    if (s !== "lamp") sfx.cheer(s === "wheel" ? 4 : s === "crowd" ? 3 : 1, s === "wheel" ? 2.6 : 1.9);
  };
  if (down)
    return (
      <div data-menu className="bleed z-[5]">
        <button type="button" data-primary aria-label="Continue" onClick={onDone} className="absolute inset-0 cursor-pointer outline-none" />
        <div className="throw-off pointer-events-none absolute inset-x-0 bottom-[7cqh] flex justify-center">
          <Knife down />
        </div>
      </div>
    );
  return (
    <div data-menu className="bleed z-[5] flex flex-col items-center justify-end gap-[1.4cqw] pb-[7cqh]">
      <p className="mela-panel rise max-w-[56cqw] rounded-[0.8cqw] px-[2cqw] py-[1cqw] text-center text-[1.25em] leading-snug">{beat.prompt}</p>
      <button type="button" data-primary onClick={pull} className="mela-focus group flex flex-col items-center rounded-[1cqw]">
        <Knife />
        <span className="mela-btn mt-[0.8cqw] rounded-[0.5cqw] px-[1.6cqw] py-[0.5cqw] text-[1.1em] font-semibold">Pull the switch</span>
      </button>
    </div>
  );
}

/** An old knife switch on a porcelain block. */
function Knife({ down = false }: { down?: boolean }) {
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!down) return;
    const f = requestAnimationFrame(() => setShut(true));
    return () => cancelAnimationFrame(f);
  }, [down]);
  return (
    <svg viewBox="-70 0 260 170" className="h-[13cqw] w-[20cqw] overflow-visible drop-shadow-[0_0.8cqw_1.4cqw_rgba(0,0,0,0.7)]" aria-hidden>
      <rect x="0" y="4" width="120" height="162" rx="12" fill="#efe6d2" stroke="#b9a98a" strokeWidth="3" />
      <rect x="9" y="13" width="102" height="144" rx="8" fill="none" stroke="#d8ccb2" strokeWidth="2" />
      {/* Jaws at the top, hinge at the foot. */}
      <path d="M48 24 V58 M72 24 V58" stroke="#b07a2c" strokeWidth="8" strokeLinecap="round" />
      <circle cx="60" cy="132" r="14" fill="#b07a2c" />
      <g className={shut ? "knife knife-down" : "knife"} style={{ transformOrigin: "60px 132px" }}>
        <path d="M60 132 V34" stroke="#e2a94c" strokeWidth="11" strokeLinecap="round" />
        <path d="M60 132 V34" stroke="#fbe0a1" strokeWidth="3" strokeLinecap="round" />
        <rect x="49" y="-22" width="22" height="54" rx="10" fill="#9c2330" stroke="#5f121c" strokeWidth="3" />
      </g>
      <circle cx="60" cy="132" r="6" fill="#6d4614" />
    </svg>
  );
}

/** Babu says five wrong things. The player answers each with a reading from tonight. */
export function Showdown({ beat, onDone }: { beat: ShowdownBeat; onDone: () => void }) {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [reply, setReply] = useState<{ right: boolean; line: Line } | null>(null);
  const [hint, setHint] = useState(false);
  const { miss, hint: asked } = useWorkshop();
  const r = beat.rounds[n];
  const last = n + 1 === beat.rounds.length;

  useEffect(() => setMood("tense"), []);
  useEffect(() => {
    const line: Line = reply?.line ?? { who: "babu", text: r.says };
    speak(line.who, line.text);
    const c = line.who === "narration" ? null : JOB.characters[line.who];
    logLine("mela", { kind: "line", who: c?.name ?? "", color: c?.color, text: line.text });
  }, [r, reply]);

  const show = () => {
    if (!pick) return;
    const right = r.answer.includes(pick);
    if (right) {
      sfx.solved();
      sfx.cheer(last ? 3 : 1, 0.2);
    } else {
      sfx.wrong();
      miss();
    }
    setReply({ right, line: right ? r.breaks : { who: "babu", text: r.rebut } });
  };
  const on = () => {
    if (reply?.right) {
      if (last) return onDone();
      setN(n + 1);
      setHint(false);
    }
    setPick(null);
    setReply(null);
  };
  const won = n + (reply?.right ? 1 : 0);
  return (
    <div data-menu className="absolute inset-0 isolate z-[5]">
      <div aria-hidden className="bleed -z-10 bg-[linear-gradient(90deg,rgba(20,13,32,0.15)_0%,rgba(20,13,32,0.88)_38%)]" />
      {/* With every answer he shrinks a little further into his waistcoat. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/game/ch/babu.webp"
        alt=""
        className={`pointer-events-none absolute left-[4cqw] max-w-none transition-all duration-700 ${reply?.right ? "brightness-[0.55]" : ""}`}
        style={{ height: "112cqh", top: `${14 + won * 5}cqh` }}
      />
      <div className="absolute inset-y-0 left-[35cqw] right-[3cqw] flex flex-col justify-center gap-[1.3cqw] pt-[7cqh]">
        <p className="flex items-center gap-[0.5cqw]" aria-label={`${beat.title}: ${n + 1} of ${beat.rounds.length}`}>
          {beat.rounds.map((_, i) => (
            <span key={i} className={`h-[0.7cqw] w-[2.4cqw] rounded-full ${i < won ? "bg-[var(--leaf)]" : i === n ? "bg-[var(--marigold)]" : "bg-white/20"}`} />
          ))}
          <span className="font-rozha ml-[0.7cqw] text-[1.2em] text-[var(--marigold)]">{beat.title}</span>
        </p>
        {reply ? (
          <>
            <div key={`${n}-reply`} className={`mela-panel flex items-center gap-[1.6cqw] rounded-[0.9cqw] px-[2cqw] py-[1.6cqw] ${reply.right ? "rise" : "shake"}`}>
              <Face who={reply.line.who} size={7} />
              <div>
                <p className="font-rozha text-[1.25em]" style={{ color: reply.line.who === "narration" ? undefined : JOB.characters[reply.line.who].color }}>
                  {reply.line.who === "narration" ? "" : JOB.characters[reply.line.who].name}
                </p>
                <p className="text-[1.3em] leading-snug">{reply.line.text}</p>
              </div>
            </div>
            <div>
              <Btn primary onClick={on}>
                {!reply.right ? "Try another card" : last ? "Put the cards away" : "What else, Babu?"}
              </Btn>
            </div>
          </>
        ) : (
          <>
            <blockquote key={n} className="rise">
              <p className="font-rozha text-[1.25em]" style={{ color: JOB.characters.babu.color }}>
                {JOB.characters.babu.name}
              </p>
              <p className="text-[1.6em] leading-snug">“{r.says}”</p>
            </blockquote>
            <p className="text-[var(--cream-dim)]">He&rsquo;s wrong. Which of your readings proves it?</p>
            <div className="grid grid-cols-4 gap-[0.7cqw]">
              {JOB.proofs.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  data-num={i + 1}
                  data-first={i === 0 || undefined}
                  aria-pressed={pick === p.id}
                  onClick={(e) => {
                    sfx.select();
                    setPick(p.id);
                    if (byKey(e)) focusSoon("[data-menu] [data-primary]");
                  }}
                  className={`mela-tag mela-focus flex min-h-[7.4cqw] flex-col items-start px-[0.9cqw] pb-[0.6cqw] pt-[0.7cqw] text-left text-[#2b2236] transition ${pick === p.id ? "-translate-y-[0.4cqw] ring-[0.25cqw] ring-[var(--marigold)]" : "opacity-85 hover:opacity-100"}`}
                >
                  <Tag p={p} />
                </button>
              ))}
            </div>
            <div className="flex min-h-[3.4cqw] items-center gap-[1.6cqw]">
              <Btn primary={!!pick} disabled={!pick} onClick={show} className="shrink-0">
                Show this card
              </Btn>
              {hint ? (
                <p className="rise leading-snug text-[#ffd18a]">{r.hint}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sfx.select();
                    asked();
                    setHint(true);
                    speak("bua", r.hint);
                  }}
                  className="mela-focus text-[max(0.95em,10.5px)] text-[var(--marigold)] underline decoration-dotted underline-offset-4 hover:text-[#ffd18a] pointer-coarse:py-[1cqw]"
                >
                  Ask Bua for a hint
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
