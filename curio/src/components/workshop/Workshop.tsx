"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TurnSideways } from "@/components/TurnSideways";
import ChapterTitle from "@/components/chapter/ChapterTitle";
import { AudioSwitches } from "@/components/chapter/controls";
import { logLine } from "@/components/chapter/logStore";
import { MenuKeys } from "@/components/chapter/MenuKeys";
import StoryLog, { EarlierLines, LogButton } from "@/components/chapter/StoryLog";
import { BookButton } from "@/components/game/BookIcon";
import { playMusic, setMood } from "@/game/audio/music";
import { setAmbience, sfx, unlockAudio } from "@/game/audio/sound";
import { speak, stopVoice } from "@/game/audio/voice";
import { markFinished } from "@/review/schedule";
import { clockText, MIDNIGHT, minutesAt } from "@/workshop/clock";
import { taunts } from "@/workshop/jobs/night";
import { tinkerBench } from "@/workshop/jobs/tinker";
import { JOB, useWorkshop } from "@/workshop/store";
import type { Beat, SayBeat, Speaker } from "@/workshop/types";
import { useWalk } from "@/workshop/world/state";
import { BuildBench, ChoiceBench, NumberBench, OhmBench } from "./benches";
import { DrawBench, MatchBench, ProbeBench, WireBench } from "./benches2";
import Fair from "./Fair";
import { Clock, ProofCard, Showdown, SwitchOn } from "./Night";
import Lesson from "./Lesson";
import Still from "@/components/chapter/Still";
import MelaScreen from "./MelaScreen";
import Notebook, { useNotes } from "./Notebook";
import { Btn } from "./ui";

const openLog = () => useWorkshop.getState().setLog(true);

let tipPlayed = false;
/** True for a few seconds, the first time `when` is: it introduces the notebook, it doesn't follow the player round. */
function useOnce(when: boolean) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (!when || tipPlayed) return;
    const show = setTimeout(() => {
      tipPlayed = true;
      setUp(true);
    }, 0);
    return () => clearTimeout(show);
  }, [when]);
  useEffect(() => {
    if (!up) return;
    const hide = setTimeout(() => setUp(false), 9000);
    return () => clearTimeout(hide);
  }, [up]);
  return up && when;
}

/** The apprentice's notebook: every lesson gets written in it, with its working. */
function NotebookButton({ tip = true }: { tip?: boolean }) {
  const setNotebook = useWorkshop((s) => s.setNotebook);
  const neverOpened = useWorkshop((s) => s.notesSeen.length === 0);
  const { fresh } = useNotes();
  const tipUp = useOnce(tip && neverOpened && fresh.length > 0);
  return (
    <span className="relative">
      <BookButton glyph="notebook" name="Notebook" unit={["note", "notes"]} fresh={fresh.length} onOpen={() => setNotebook(true)} />
      {tipUp && (
        <span
          className="rise pointer-events-none absolute right-0 top-full z-20 mt-[0.9cqw] w-[19cqw] rounded-[0.5cqw] bg-[var(--marigold)] px-[1cqw] py-[0.6cqw] text-left text-[max(0.95cqw,10.5px)] leading-snug text-[#2b1605] shadow-[0_0.6cqw_1.6cqw_rgba(0,0,0,0.45)]"
        >
          Your notebook. What Bua teaches gets written in here, sums and all. Open it any time<span className="pointer-coarse:hidden">: <b>J</b></span>.
        </span>
      )}
    </span>
  );
}

/** Who is standing here: Bua on the left, and on the right whoever she is talking to. */
const STANDS: Record<Exclude<Speaker, "narration">, { tall: number; top: number }> = {
  bua: { tall: 106, top: 19 },
  pinky: { tall: 80, top: 37 },
  babu: { tall: 112, top: 14 },
  chachi: { tall: 100, top: 21 },
  halwai: { tall: 108, top: 16 },
};
function Cast({ lines, i }: { lines: SayBeat["lines"]; i: number }) {
  const soFar = lines.slice(0, i + 1).map((l) => l.who);
  const other = soFar.filter((w) => w !== "bua" && w !== "narration").at(-1);
  const here = [soFar.includes("bua") ? ("bua" as const) : undefined, other as Exclude<Speaker, "bua" | "narration"> | undefined];
  return (
    <>
      {here.map(
        (who, side) =>
          who && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={who}
              src={`/game/ch/${who}.webp`}
              alt=""
              className={`cast pointer-events-none absolute max-w-none ${side ? "right-[7cqw]" : "left-[7cqw]"} ${lines[i].who === who ? "cast-on" : ""}`}
              style={{ height: `${STANDS[who].tall}cqh`, top: `${STANDS[who].top}cqh` }}
            />
          ),
      )}
    </>
  );
}

function Dialogue({ beat, onDone }: { beat: SayBeat; onDone: () => void }) {
  const [i, setI] = useState(0);
  const line = beat.lines[i];
  // In the 3D fair the camera turns to whoever speaks; the painted one shows them as cut-outs.
  const simple = useWalk((s) => s.simple);
  useEffect(() => useWalk.setState({ line: { who: line.who, i, of: beat.lines.length } }), [line, i, beat]);
  useEffect(() => () => useWalk.setState({ line: null }), []);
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
    <div role="button" tabIndex={-1} onClick={advance} aria-label="Continue" className="bleed z-[5] flex cursor-pointer items-end justify-center pb-[3cqh] text-left outline-none">
      {simple && <Cast lines={beat.lines} i={i} />}
      <div className="mela-panel relative flex w-[78cqw] items-start gap-[1.8cqw] rounded-[0.9cqw] px-[2cqw] py-[1.6cqw]">
        <div className="min-h-[7cqw] flex-1">
          {c && (
            <p className="font-rozha mb-[0.3cqw] text-[1.25em]" style={{ color: c.color }}>
              {c.name}
            </p>
          )}
          <p className={`text-[1.22em] leading-relaxed ${c ? "" : "italic text-[#dccdbb]"}`}>{line.text}</p>
        </div>
        <span className="flex flex-col items-end justify-between self-stretch text-[max(0.8em,10.5px)] text-[var(--cream-dim)]">
          <EarlierLines onOpen={openLog} />
          <span>
            {i + 1}/{beat.lines.length}
          </span>
        </span>
      </div>
    </div>
  );
}

function BeatView({ beat, onPull, onDone }: { beat: Beat; onPull: () => void; onDone: () => void }) {
  switch (beat.kind) {
    case "say":
      return <Dialogue beat={beat} onDone={onDone} />;
    case "proof":
      return <ProofCard beat={beat} onDone={onDone} />;
    case "switch":
      return <SwitchOn beat={beat} onPull={onPull} onDone={onDone} />;
    case "showdown":
      return <Showdown beat={beat} onDone={onDone} />;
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
    case "draw":
      return <DrawBench beat={beat} onDone={onDone} />;
    case "wire":
      return <WireBench beat={beat} onDone={onDone} />;
    case "match":
      return <MatchBench beat={beat} onDone={onDone} />;
    case "probe":
      return <ProbeBench beat={beat} onDone={onDone} />;
  }
}

/** The painted fair, for devices that can't show the 3D one: which picture, and how much of it is lit. */
function PaintedFair() {
  const { screen, stall, beat, lit, taunt } = useWorkshop();
  const pulled = useWalk((s) => s.pulled);
  if (screen === "title") return <Still of="mela" />;
  if (screen === "map") return <Fair lit={lit} names out={JOB.stalls[stall].id === "mainbox"} />;
  if (screen === "bench") return <Fair lit={lit} dim={0.6} />;
  if (screen === "end") return <Fair lit={lit} dim={0.15} ended />;
  const s = JOB.stalls[stall];
  const b = s.beats[beat];
  const closing = pulled === `${stall}-${beat}` || beat > s.beats.findIndex((x) => x.kind === "switch");
  return <Fair lit={Math.max(lit, closing ? stall + 1 : 0)} at={stall} ride={b.kind === "say" && b.place === "ride"} dim={TALK.includes(b.kind) && taunt === null ? 0 : 0.55} />;
}
/** Beats that are looked at, not worked on: the picture behind them stays bright. */
const TALK: Beat["kind"][] = ["say", "switch", "showdown"];

/** The fairground, in 3D where the device can: it stays while the player goes from stall to stall. */
function World() {
  const { screen, stall, beat, taunt } = useWorkshop();
  const open = useWalk((s) => s.open);
  const simple = useWalk((s) => s.simple);
  const b = JOB.stalls[stall].beats[beat];
  const dim = simple || !open ? 0 : screen === "bench" ? 0.45 : screen === "stall" && taunt === null && !TALK.includes(b.kind) ? 0.45 : 0;
  return <MelaScreen fallback={<PaintedFair />} dim={dim} />;
}

function StallScreen() {
  const { stall, beat, next, taunt, tauntOver } = useWorkshop();
  const pulled = useWalk((s) => s.pulled);
  /** Someone is still walking to where this happens. */
  const walking = !useWalk((s) => s.open || s.simple);
  const s = JOB.stalls[stall];
  const b = s.beats[beat];
  // A layout effect, so the stall's heading lands in the log before its first line does.
  useLayoutEffect(() => logLine("mela", { kind: "place", text: s.name }), [s.name]);
  // The stall stays dark until the player pulls its switch.
  const closing = pulled === `${stall}-${beat}` || beat > s.beats.findIndex((x) => x.kind === "switch");
  // Lively when a stall lights up, thin and quiet at the bench.
  useEffect(() => setMood(closing || b.kind === "showdown" ? "tense" : "calm"), [closing, b.kind]);
  // Wind in the dark; people, and hot oil, once there's light. Under the wheel the crowd is already waiting.
  const sound = closing ? (s.id === "jalebi" ? "sizzle" : s.id === "torch" ? "wind" : "fair") : s.id === "wheel" ? "fair" : "wind";
  useEffect(() => setAmbience(sound), [sound]);
  // Nobody goes on talking about a puzzle that's finished.
  useEffect(() => stopVoice, [stall, beat]);
  return (
    <>
      <header className="bleed-top z-10 flex items-center justify-between bg-gradient-to-b from-[rgba(20,13,32,0.85)] to-transparent px-[2.4cqw] pb-[3cqh] pt-[1.4cqh]">
        <div className="flex items-baseline gap-[1.2cqw]">
          <h1 className="font-rozha text-[1.9em] leading-none">{s.name}</h1>
          <span className="text-[max(0.85em,10.5px)] text-[var(--cream-dim)]">NCERT {s.teaches}</span>
        </div>
        <div className="flex items-center gap-[1.6cqw]">
          <Clock />
          <AudioSwitches />
          <LogButton onOpen={openLog} />
          <NotebookButton tip={(b.kind === "say" || walking) && stall === 0} />
        </div>
      </header>
      {taunt !== null ? (
        <Dialogue key={`taunt-${taunt}`} beat={taunts[taunt]} onDone={tauntOver} />
      ) : walking ? null : (
        <BeatView key={`${stall}-${beat}`} beat={b} onPull={() => useWalk.setState({ pulled: `${stall}-${beat}` })} onDone={next} />
      )}
    </>
  );
}

/** Between two stalls. In 3D it is a walk; on the painted fair it is a map with a button. */
function FairMap() {
  const { stall, lit, enter, tinker } = useWorkshop();
  const simple = useWalk((s) => s.simple);
  useEffect(() => setMood("calm"), []);
  // The fair finds its voice again as the lights come back. After the main fuse goes, it's dark once more.
  useEffect(() => setAmbience(lit >= 2 && JOB.stalls[stall].id !== "mainbox" ? "fair" : "wind"), [lit, stall]);
  const s = JOB.stalls[stall];
  const out = s.id === "mainbox";
  if (!simple)
    return (
      <header className="bleed-top z-10 flex items-center justify-between bg-gradient-to-b from-[rgba(20,13,32,0.85)] to-transparent px-[2.4cqw] pb-[3cqh] pt-[1.4cqh]">
        <h1 className="font-rozha text-[1.9em] leading-none">The winter mela</h1>
        <div className="flex items-center gap-[1.6cqw]">
          <Clock />
          <AudioSwitches />
          <LogButton onOpen={openLog} />
          <NotebookButton />
        </div>
      </header>
    );
  return (
    <div data-menu className="absolute inset-0">
      <div className="absolute left-[3.4cqw] top-[4.5cqh] max-w-[46cqw]">
        <p className="text-[var(--cream-dim)]">
          {out ? "Every light is out" : lit === 0 ? "Nothing lit yet" : lit === 1 ? "One light is back" : `${lit} stalls lit`}
        </p>
        <h2 className="font-rozha mt-[0.1cqw] whitespace-nowrap text-[2.6em] leading-tight">Next: {s.name}</h2>
        <p className="mt-[0.4cqw] text-[1.15em] leading-snug text-[#dccdbb]">{s.blurb}</p>
        <div className="mt-[1.1cqw] flex items-center gap-[1.4cqw]">
          <Btn primary onClick={enter}>
            Get to work
          </Btn>
          {lit >= 2 && (
            <Btn tone="ghost" className="bg-[var(--night)]/60" onClick={() => tinker(true)}>
              Bua&rsquo;s own bench
            </Btn>
          )}
        </div>
      </div>
      <div className="absolute right-[2.4cqw] top-[3cqh] flex items-center gap-[1.2cqw]">
        <Clock framed />
        <AudioSwitches framed />
        <LogButton onOpen={openLog} />
        <NotebookButton />
      </div>
    </div>
  );
}

/** A board with no job on it: build anything, burn anything. */
function Tinker() {
  const tinker = useWorkshop((s) => s.tinker);
  return (
    <>
      <header className="bleed-top z-10 flex items-center justify-between px-[2.4cqw] pt-[1.4cqh]">
        <h1 className="font-rozha text-[1.9em] leading-none">Bua&rsquo;s own bench</h1>
        <div className="flex items-center gap-[1.6cqw]">
          <AudioSwitches />
          <NotebookButton tip={false} />
        </div>
      </header>
      <BuildBench beat={tinkerBench} onDone={() => tinker(false)} />
    </>
  );
}

/** What Bua makes of your night's work. */
function verdict(wrong: number, hints: number, burnt: number) {
  const slips = wrong + hints + burnt;
  if (slips <= 6) return { title: "Master electrician", line: "Bua says she has nothing left to teach you about this chapter. She does not say that often." };
  if (slips <= 20) return { title: "Bua's right hand", line: "You slipped, you looked again, and you mended it. That's the whole trade." };
  return { title: "Apprentice, and a stubborn one", line: "Every stall is lit, and you lit it. Play again in a few days and see how much faster it goes." };
}

function End() {
  const { burnt, calls, called, wrong, hints, restart, tinker } = useWorkshop();
  const v = verdict(wrong, hints, burnt);
  const wheel = JOB.stalls.length - 1;
  const at = minutesAt(JOB.stalls, wheel, JOB.stalls[wheel].beats.length - 1, wrong + burnt);
  useEffect(() => {
    sfx.solved();
    setMood("tense");
    setAmbience("fair");
    markFinished("mela");
  }, []);
  return (
    <div data-menu className="absolute inset-0">
      <div aria-hidden className="bleed bg-gradient-to-r from-[var(--night)]/90 via-[var(--night)]/65 to-[var(--night)]/10" />
      <div className="absolute inset-0 flex items-center justify-center gap-[3cqw] px-[4cqw]">
        <div className="w-[35cqw]">
          <p className="text-[1.05em] text-[#dccdbb]">
            The wheel turned at {clockText(at)}, with {MIDNIGHT - at} minutes to spare. Tonight you were
          </p>
          <h1 className="font-rozha mt-[0.3cqw] text-[3em] leading-[1.05] text-[var(--marigold)]">{v.title}</h1>
          <p className="mt-[0.9cqw] text-[1.12em] leading-snug">{v.line}</p>
          <dl className="mt-[1.5cqw] grid grid-cols-[auto_auto] justify-start gap-x-[2cqw] gap-y-[0.35cqw] text-[1.05em]">
            <dt className="text-[var(--cream-dim)]">Predictions that came true</dt>
            <dd className="math">
              {called} of {calls}
            </dd>
            <dt className="text-[var(--cream-dim)]">Parts burnt</dt>
            <dd className="math">{burnt}</dd>
            <dt className="text-[var(--cream-dim)]">Wrong answers</dt>
            <dd className="math">{wrong}</dd>
            <dt className="text-[var(--cream-dim)]">Hints asked</dt>
            <dd className="math">{hints}</dd>
          </dl>
          <p className="mt-[1.5cqw] rounded-[0.5cqw] border border-[var(--rani)]/70 bg-[var(--rani)]/15 px-[1cqw] py-[0.7cqw] leading-snug">
            <b>At home:</b> cells and small batteries are safe to learn with. The wires in the wall carry 220 V. Those are only for a trained electrician.
          </p>
          <div className="mt-[1.8cqw] flex flex-wrap items-center gap-x-[1.4cqw] gap-y-[0.8cqw]">
            <Link href="/mela/exam" className="mela-focus mela-btn rounded-[0.5cqw] px-[1.3cqw] py-[0.55cqw] font-semibold leading-tight">
              Exam practice
            </Link>
            <Btn tone="ghost" onClick={restart}>
              Play again
            </Btn>
            <Btn tone="ghost" onClick={() => tinker(true)}>
              Bua&rsquo;s own bench
            </Btn>
            <NotebookButton tip={false} />
            <LogButton onOpen={openLog} />
            <Link data-first href="/chapters" transitionTypes={["step-out"]} className="mela-focus text-[#dccdbb] underline decoration-dotted underline-offset-4 hover:text-[var(--cream)]">
              All chapters
            </Link>
          </div>
        </div>
        <div className="mela-panel max-h-[90cqh] w-[53cqw] overflow-y-auto rounded-[0.9cqw] px-[2cqw] py-[1.5cqw]">
          <h2 className="font-rozha text-[1.5em]">What you can now do</h2>
          <p className="mt-[0.2cqw] leading-snug text-[var(--cream-dim)]">
            Bua will ask you again tomorrow, then on day 3 and day 7: three minutes each, on the chapters page.{" "}
            Use exam practice to write it the way an exam wants it, and keep the{" "}
            <Link href="/mela/revise" className="mela-focus text-[#dccdbb] underline decoration-dotted underline-offset-4 hover:text-[var(--cream)]">
              revision sheet
            </Link>{" "}
            for the night before.
          </p>
          <ul className="mt-[0.7cqw] flex flex-col gap-[0.4cqw] text-[max(0.9em,10.5px)]">
            {JOB.learned.map((l) => (
              <li key={l.text} className="leading-snug">
                {l.text} <span className="whitespace-nowrap text-[max(0.85em,10.5px)] text-[var(--cream-dim)]">NCERT {l.ref}</span>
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
  const loaded = useWalk((s) => (s.simple ? 1 : s.loaded));
  return (
    <ChapterTitle
      title={JOB.title}
      titleClassName="font-rozha"
      blurb={JOB.tagline}
      source={`Based on ${JOB.source}, “${JOB.chapter}”`}
      noun="repairs"
      started={started}
      ready={loaded >= 1}
      loading={`Loading the fair… ${Math.round(loaded * 100)}%`}
      onBegin={(fresh) => {
        unlockAudio();
        setAmbience("wind");
        playMusic("mela");
        if (fresh && started) restart();
        else begin();
      }}
    />
  );
}

export default function Workshop() {
  const screen = useWorkshop((s) => s.screen);
  const log = useWorkshop((s) => s.log);
  const notebook = useWorkshop((s) => s.notebook);
  // L opens "Story so far" and J the notebook, except while typing an answer.
  useEffect(() => {
    if (screen === "title") return;
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const s = useWorkshop.getState();
      if ((k !== "l" && k !== "j") || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || s.log || s.notebook) return;
      e.preventDefault();
      if (k === "l") openLog();
      else s.setNotebook(true);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [screen]);
  useEffect(
    () => () => {
      useWorkshop.getState().setLog(false);
      useWorkshop.getState().setNotebook(false);
    },
    [],
  );
  return (
    <>
      <div className="stage mela">
        <World />
        {screen === "title" ? <Title /> : screen === "map" ? <FairMap /> : screen === "end" ? <End /> : screen === "bench" ? <Tinker /> : <StallScreen />}
        {notebook && screen !== "title" && <Notebook onClose={() => useWorkshop.getState().setNotebook(false)} />}
        {log && screen !== "title" && <StoryLog chapter="mela" onClose={() => useWorkshop.getState().setLog(false)} />}
      </div>
      <MenuKeys />
      <TurnSideways />
    </>
  );
}
