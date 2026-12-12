"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TurnSideways } from "@/components/TurnSideways";
import ChapterTitle from "@/components/chapter/ChapterTitle";
import { AudioSwitches } from "@/components/chapter/controls";
import { logLine } from "@/components/chapter/logStore";
import { MenuKeys } from "@/components/chapter/MenuKeys";
import StoryLog, { EarlierLines, LogButton } from "@/components/chapter/StoryLog";
import { setAmbience, sfx, unlockAudio } from "@/game/audio/sound";
import { speak, stopVoice } from "@/game/audio/voice";
import { JOB, TIN, useWorkshop } from "@/workshop/store";
import type { Beat, SayBeat } from "@/workshop/types";
import { BuildBench, ChoiceBench, NumberBench, OhmBench } from "./benches";
import Fair from "./Fair";
import Lesson from "./Lesson";
import { Btn, Face } from "./ui";

const openLog = () => useWorkshop.getState().setLog(true);

function Dialogue({ beat, onDone }: { beat: SayBeat; onDone: () => void }) {
  const [i, setI] = useState(0);
  const line = beat.lines[i];
  const c = line.who === "narration" ? null : JOB.characters[line.who];
  const advance = () => {
    sfx.select();
    if (i + 1 < beat.lines.length) setI(i + 1);
    else {
      stopVoice();
      onDone();
    }
  };
  useEffect(() => speak(line.who, line.text), [line]);
  useEffect(() => logLine("mela", { kind: "line", who: c?.name ?? "", color: c?.color, text: line.text }), [c, line]);
  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      // One press, one line.
      if (!e.repeat) advanceRef.current();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <div role="button" tabIndex={-1} onClick={advance} aria-label="Continue" className="absolute inset-0 z-[5] flex cursor-pointer items-end justify-center pb-[3cqh] text-left outline-none">
      <div className="mela-panel flex w-[78cqw] items-start gap-[1.8cqw] rounded-[0.9cqw] px-[2cqw] py-[1.6cqw]">
        {c && <Face who={line.who} size={7} />}
        <div className="min-h-[7cqw] flex-1">
          {c && (
            <p className="font-rozha mb-[0.3cqw] text-[1.25em]" style={{ color: c.color }}>
              {c.name}
            </p>
          )}
          <p className={`text-[1.22em] leading-relaxed ${c ? "" : "italic text-[#dccdbb]"}`}>{line.text}</p>
        </div>
        <span className="flex flex-col items-end justify-between self-stretch text-[0.8em] text-[var(--cream-dim)]">
          <EarlierLines onOpen={openLog} />
          <span>
            {i + 1}/{beat.lines.length}
          </span>
        </span>
      </div>
    </div>
  );
}

function BeatView({ beat, onDone }: { beat: Beat; onDone: () => void }) {
  switch (beat.kind) {
    case "say":
      return <Dialogue beat={beat} onDone={onDone} />;
    case "lesson":
      return <Lesson beat={beat} onDone={onDone} />;
    case "build":
      return <BuildBench beat={beat} onDone={onDone} />;
    case "ohm":
      return <OhmBench beat={beat} onDone={onDone} />;
    case "number":
      return <NumberBench beat={beat} onDone={onDone} />;
    case "choice":
      return <ChoiceBench beat={beat} onDone={onDone} />;
  }
}

function StallScreen() {
  const { stall, beat, lit, next } = useWorkshop();
  const s = JOB.stalls[stall];
  const b = s.beats[beat];
  // A layout effect, so the stall's heading lands in the log before its first line does.
  useLayoutEffect(() => logLine("mela", { kind: "place", text: s.name }), [s.name]);
  // The stall lights up for its closing scene.
  const closing = beat === s.beats.length - 1;
  return (
    <>
      <Fair lit={Math.max(lit, closing ? stall + 1 : 0)} at={stall} dim={b.kind === "say" ? 0 : 0.55} />
      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-[rgba(20,13,32,0.85)] to-transparent px-[2.4cqw] pb-[3cqh] pt-[1.4cqh]">
        <div className="flex items-baseline gap-[1.2cqw]">
          <h1 className="font-rozha text-[1.9em] leading-none">{s.name}</h1>
          <span className="text-[0.85em] text-[var(--cream-dim)]">NCERT {s.teaches}</span>
        </div>
        <div className="flex items-center gap-[1.6cqw]">
          <AudioSwitches />
          <LogButton onOpen={openLog} />
        </div>
      </header>
      <BeatView key={`${stall}-${beat}`} beat={b} onDone={next} />
    </>
  );
}

function FairMap() {
  const { stall, lit, enter } = useWorkshop();
  const s = JOB.stalls[stall];
  return (
    <div data-menu className="absolute inset-0">
      <Fair lit={lit} names />
      <div className="absolute left-[3.4cqw] top-[6cqh] max-w-[40cqw]">
        <p className="text-[var(--cream-dim)]">
          {lit === 0 ? "Nothing lit yet" : lit === 1 ? "One light is back" : `${lit} stalls lit`}
        </p>
        <h2 className="font-rozha mt-[0.3cqw] text-[3em] leading-tight">Next: {s.name}</h2>
        <p className="mt-[0.4cqw] text-[1.15em] leading-snug text-[#dccdbb]">{s.blurb}</p>
        <div className="mt-[1.6cqw] flex items-center gap-[1.4cqw]">
          <Btn primary onClick={enter}>
            Get to work
          </Btn>
          <AudioSwitches framed />
          <LogButton onOpen={openLog} />
        </div>
      </div>
    </div>
  );
}

/** Where the build has reached: two stalls lit. The full ending comes with the giant wheel. */
function End() {
  const { lit, burnt, calls, called, wrong, hints, restart } = useWorkshop();
  useEffect(() => sfx.solved(), []);
  return (
    <div data-menu className="absolute inset-0">
      <Fair lit={lit} dim={0.74} />
      <div className="absolute inset-0 flex items-center justify-center gap-[3cqw] px-[4cqw]">
        <div className="w-[36cqw]">
          <h1 className="font-rozha text-[3.2em] leading-none text-[var(--marigold)]">Two stalls lit</h1>
          <p className="mt-[1cqw] text-[1.15em] leading-snug">
            The torch works and the puppets are dancing. Five more faults stand between you and the giant wheel. Those stalls are still being built.
          </p>
          <dl className="mt-[1.8cqw] grid grid-cols-[auto_auto] justify-start gap-x-[2cqw] gap-y-[0.4cqw] text-[1.05em]">
            <dt className="text-[var(--cream-dim)]">Predictions that came true</dt>
            <dd className="math">
              {called} of {calls}
            </dd>
            <dt className="text-[var(--cream-dim)]">Spares left in the tin</dt>
            <dd className="math">{Math.max(0, TIN - burnt)}</dd>
            <dt className="text-[var(--cream-dim)]">Wrong answers</dt>
            <dd className="math">{wrong}</dd>
            <dt className="text-[var(--cream-dim)]">Hints asked</dt>
            <dd className="math">{hints}</dd>
          </dl>
          <div className="mt-[2.4cqw] flex items-center gap-[1.4cqw]">
            <Btn onClick={restart}>Play again</Btn>
            <LogButton onOpen={openLog} />
            <Link data-first href="/chapters" transitionTypes={["step-out"]} className="mela-focus text-[#dccdbb] underline decoration-dotted underline-offset-4 hover:text-[var(--cream)]">
              All chapters
            </Link>
          </div>
        </div>
        <div className="mela-panel w-[48cqw] rounded-[0.9cqw] px-[2.2cqw] py-[1.8cqw]">
          <h2 className="font-rozha text-[1.6em]">What you can now do</h2>
          <ul className="mt-[0.8cqw] flex flex-col gap-[0.75cqw]">
            {JOB.learned.map((l) => (
              <li key={l.text} className="leading-snug">
                {l.text} <span className="whitespace-nowrap text-[0.85em] text-[var(--cream-dim)]">NCERT {l.ref}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Title() {
  const { begin, restart, lit, beat } = useWorkshop();
  const started = lit > 0 || beat > 0;
  return (
    <ChapterTitle
      title={JOB.title}
      titleClassName="font-rozha"
      blurb={JOB.tagline}
      source={`Based on ${JOB.source}, “${JOB.chapter}”`}
      noun="repairs"
      started={started}
      background={<Fair lit={lit} />}
      onBegin={(fresh) => {
        unlockAudio();
        setAmbience("wind");
        if (fresh && started) restart();
        else begin();
      }}
    />
  );
}

export default function Workshop() {
  const screen = useWorkshop((s) => s.screen);
  const log = useWorkshop((s) => s.log);
  // L opens "Story so far", except while typing an answer.
  useEffect(() => {
    if (screen === "title") return;
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "l" || e.target instanceof HTMLInputElement || useWorkshop.getState().log) return;
      e.preventDefault();
      openLog();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [screen]);
  useEffect(() => () => useWorkshop.getState().setLog(false), []);
  return (
    <>
      <div className="stage mela">
        {screen === "title" ? <Title /> : screen === "map" ? <FairMap /> : screen === "end" ? <End /> : <StallScreen />}
        {log && screen !== "title" && <StoryLog chapter="mela" onClose={() => useWorkshop.getState().setLog(false)} />}
      </div>
      <MenuKeys />
      <TurnSideways />
    </>
  );
}
