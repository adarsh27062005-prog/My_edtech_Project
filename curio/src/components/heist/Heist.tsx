"use client";

import { TurnSideways } from "@/components/TurnSideways";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { setAmbience, sfx, unlockAudio } from "@/game/audio/sound";
import { speak, stopVoice } from "@/game/audio/voice";
import { playMusic, setMood } from "@/game/audio/music";
import ChapterTitle from "@/components/chapter/ChapterTitle";
import { AudioSwitches } from "@/components/chapter/controls";
import { fill } from "@/heist/check";
import { ALARM_MAX, JOB, rank, useHeist } from "@/heist/store";
import { markFinished } from "@/review/schedule";
import type { Beat, IntelBeat, SayBeat } from "@/heist/types";
import { AnswerBench, BlurBench, ChoiceBench, CrossBench, HallBench, PlotBench, RatioBench, VarsBench, WriteBench } from "./benches";
import Lesson from "./Lesson";
import { SolveBench } from "./SolveBench";
import { Btn, Face, PAINTED_BG } from "./ui";
import { BookButton } from "@/components/game/BookIcon";
import Notebook, { useNotes } from "./Notebook";
import { MenuKeys } from "@/components/chapter/MenuKeys";
import StoryLog, { EarlierLines, LogButton } from "@/components/chapter/StoryLog";
import { logLine } from "@/components/chapter/logStore";
import { TIPS } from "@/heist/world/staging";
import { useWalk } from "@/heist/world/state";
import HeistScreen from "./HeistScreen";
import Still from "@/components/chapter/Still";

/** Paintings whose unpainted paper shows at the rim: drawn a little larger, so the frame crops it. */
const PAPER_EDGE = new Set(["heist-vault", "heist-getaway"]);
const OUTDOOR = new Set(["heist-hideout", "heist-gate", "heist-getaway"]);

function Backdrop({ place, dim = 0.55 }: { place: string; dim?: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {PAINTED_BG.has(place) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/game/bg/${place}.webp`} alt="" className={`h-full w-full object-cover ${PAPER_EDGE.has(place) ? "scale-[1.09]" : ""}`} />
      ) : (
        <div className="blueprint h-full w-full" />
      )}
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(6,14,24,${dim * 0.7}) 0%, rgba(6,14,24,${dim}) 100%)` }} />
    </div>
  );
}

function AlarmMeter() {
  const alarm = useHeist((s) => s.alarm);
  return (
    <div className="flex items-center gap-[0.6cqw]" role="meter" aria-valuemin={0} aria-valuemax={ALARM_MAX} aria-valuenow={alarm} aria-label="Alarm">
      <span className="text-[max(0.85em,10.5px)] text-[var(--chalk-dim)]">Alarm</span>
      {Array.from({ length: ALARM_MAX }, (_, i) => (
        <span
          key={i}
          className={`h-[1.1cqw] w-[1.1cqw] rounded-full border ${i < alarm ? "bulb-warn border-[#ff9b8f] bg-[var(--siren)] shadow-[0_0_0.8cqw_var(--siren)]" : "border-[var(--chalk-dim)]/40 bg-black/30"}`}
        />
      ))}
    </div>
  );
}

function TopBar() {
  const room = JOB.rooms[useHeist((s) => s.room)];
  return (
    <header className="bleed-top z-10 flex items-start justify-between bg-gradient-to-b from-[rgba(6,14,24,0.8)] to-transparent px-[2cqw] pt-[1.4cqh] pb-[3cqh]">
      <div className="flex items-baseline gap-[1.2cqw]">
        <h1 className="font-rozha text-[1.9em] leading-none text-[var(--chalk)] drop-shadow">{room.name}</h1>
        <span className="text-[max(0.85em,10.5px)] text-[var(--chalk-dim)]">NCERT {room.teaches}</span>
      </div>
      <div className="flex flex-col items-end gap-[0.9cqw]">
        <div className="flex items-center gap-[2cqw]">
          <AlarmMeter />
          <AudioSwitches />
        </div>
        <div className="flex items-center gap-[0.6cqw]">
          <LogButton onOpen={() => useHeist.getState().setLog(true)} />
          <NotebookButton />
        </div>
      </div>
    </header>
  );
}

let tipPlayed = false;
/** True for a few seconds, the first time `when` is. The tip should introduce the notebook, not follow the player around. */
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

/** The notebook icon: the Brain's notes, which fill as the job teaches. */
function NotebookButton({ tip = "below" }: { tip?: "below" | "above" }) {
  const setNotebook = useHeist((s) => s.setNotebook);
  const neverOpened = useHeist((s) => s.notesSeen.length === 0);
  const { fresh } = useNotes();
  const tipUp = useOnce(neverOpened && fresh.length > 0);
  return (
    <span className="relative">
      <BookButton glyph="notebook" name="Notebook" unit={["note", "notes"]} fresh={fresh.length} onOpen={() => setNotebook(true)} />
      {/* Until it is first opened, say what the notebook is. */}
      {tipUp && (
        <span
          className={`rise pointer-events-none absolute right-0 w-[19cqw] rounded-[0.5cqw] bg-[var(--brass)] px-[1cqw] py-[0.6cqw] text-left text-[max(0.95cqw,10.5px)] leading-snug text-[var(--bp-deep)] shadow-[0_0.6cqw_1.6cqw_rgba(0,0,0,0.45)] ${tip === "below" ? "top-full mt-[0.9cqw]" : "bottom-full mb-[0.9cqw]"}`}
        >
          Your notebook. What Nani teaches gets written in here, sums and all. Open it any time<span className="pointer-coarse:hidden">: <b>J</b></span>.
        </span>
      )}
    </span>
  );
}

function Dialogue({ beat, onDone }: { beat: SayBeat; onDone: () => void }) {
  const [i, setI] = useState(0);
  const line = beat.lines[i];
  const bind = useHeist((s) => s.bind);
  const text = fill(line.text, bind);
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
  // The 3D camera turns to whoever speaks.
  useEffect(() => {
    useWalk.setState({ line: { who: line.who, i, of: beat.lines.length } });
    return () => useWalk.setState({ line: null });
  }, [line, i, beat]);
  // Every line goes into "Story so far", so it can be read again during the puzzles.
  useEffect(() => {
    logLine("heist", { kind: "line", who: c?.name ?? "", color: c?.color, text });
  }, [c, text]);
  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        // One press, one line: holding the key down must not race through the story.
        if (!e.repeat) advanceRef.current();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  return (
    // A div, not a button, so the "Earlier lines" button can sit inside it. Enter and Space are
    // handled once, by the window listener above.
    <div
      role="button"
      tabIndex={-1}
      onClick={advance}
      className="bleed z-[5] flex cursor-pointer items-end justify-center pb-[3cqh] text-left outline-none"
      aria-label="Continue"
    >
      <div className="flex w-[78cqw] items-start gap-[1.8cqw] rounded-[0.8cqw] border border-[var(--chalk-dim)]/25 bg-[var(--bp-deep)]/92 px-[2cqw] py-[1.6cqw] shadow-[0_1cqw_3cqw_rgba(0,0,0,0.6)]">
        {c && <Face who={line.who} size={7} />}
        <div className="flex-1">
          {c && (
            <p className="font-rozha mb-[0.3cqw] text-[1.2em]" style={{ color: c.color }}>
              {c.name}
            </p>
          )}
          <p className={`text-[1.22em] leading-relaxed ${c ? "" : "italic text-[var(--chalk-dim)]"}`}>{text}</p>
        </div>
        <span className="flex flex-col items-end gap-[0.4cqw] self-stretch justify-between text-[max(0.8em,10.5px)] text-[var(--chalk-dim)]">
          <EarlierLines onOpen={() => useHeist.getState().setLog(true)} />
          <span>
            {i + 1}/{beat.lines.length}
          </span>
        </span>
      </div>
    </div>
  );
}

function Intel({ beat, onDone }: { beat: IntelBeat; onDone: () => void }) {
  useEffect(() => sfx.reveal(), []);
  useEffect(() => logLine("heist", { kind: "note", title: beat.title, text: beat.text }), [beat]);
  const from = beat.from === "narration" ? null : JOB.characters[beat.from];
  return (
    <div data-menu className="absolute inset-0 z-[5] flex items-center justify-center">
      <div className="note w-[52cqw] rotate-[-1deg] rounded-[0.3cqw] px-[3cqw] pt-[2cqw] pb-[2.4cqw] shadow-[0_1.5cqw_4cqw_rgba(0,0,0,0.6)]">
        <p className="font-rozha mb-[0.6cqw] text-[1.5em] text-[#7a2d22]">{beat.title}</p>
        <p className="math whitespace-pre-line text-[1.3em] leading-[2.3cqw]">{beat.text}</p>
        <div className="mt-[1.8cqw] flex items-center justify-between">
          <span className="text-[max(0.9em,10.5px)] text-[#5b5346]">{from ? `Found by ${from.name}` : ""}</span>
          <Btn primary onClick={onDone}>
            Got it
          </Btn>
        </div>
      </div>
    </div>
  );
}

function BeatView({ beat, onDone }: { beat: Beat; onDone: () => void }) {
  switch (beat.kind) {
    case "say":
      return <Dialogue beat={beat} onDone={onDone} />;
    case "intel":
      return <Intel beat={beat} onDone={onDone} />;
    case "lesson":
      return <Lesson beat={beat} onDone={onDone} />;
    case "vars":
      return <VarsBench beat={beat} onDone={onDone} />;
    case "write":
      return <WriteBench beat={beat} onDone={onDone} />;
    case "plot":
      return <PlotBench beat={beat} onDone={onDone} />;
    case "cross":
      return <CrossBench beat={beat} onDone={onDone} />;
    case "hall":
      return <HallBench beat={beat} onDone={onDone} />;
    case "ratio":
      return <RatioBench beat={beat} onDone={onDone} />;
    case "solve":
      return <SolveBench beat={beat} onDone={onDone} />;
    case "answer":
      return <AnswerBench beat={beat} onDone={onDone} />;
    case "choice":
      return <ChoiceBench beat={beat} onDone={onDone} />;
    case "blur":
      return <BlurBench beat={beat} onDone={onDone} />;
  }
}

function SweepFlash() {
  const tick = useHeist((s) => s.sweepTick);
  const [shown, setShown] = useState(0);
  // Each room mounts this afresh: a sweep from an earlier room must not play again.
  const [seen] = useState(tick);
  useEffect(() => {
    if (tick === seen) return;
    const show = setTimeout(() => setShown(tick), 0);
    const hide = setTimeout(() => setShown(0), 2600);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [tick, seen]);
  if (!shown) return null;
  return (
    <div className="bleed pointer-events-none z-20">
      <div key={shown} className="sweep-flash absolute inset-0" />
      <p className="font-rozha absolute inset-x-0 top-[44%] text-center text-[2em] text-[#ffd2cc] drop-shadow-[0_0.3cqw_0.6cqw_#000]">
        Torchlight! The guards sweep past. Freeze… then carry on.
      </p>
    </div>
  );
}

/** The 3D house, or the painted one where there is no 3D, behind everything but the last screen. */
function World() {
  const { screen, room, beat } = useHeist();
  const r = JOB.rooms[room];
  const b = r.beats[beat];
  const open = useWalk((s) => s.open);
  const simple = useWalk((s) => s.simple);
  const talk = b?.kind === "say";
  return (
    <HeistScreen
      fallback={screen === "title" ? <Still of="heist" /> : <Backdrop place={r.place} dim={talk || b?.kind === "intel" ? 0.35 : 0.65} />}
      dim={screen === "room" && open && !simple && !talk ? 0.5 : 0}
    />
  );
}

function Room() {
  const { room, beat, next } = useHeist();
  const r = JOB.rooms[room];
  const b = r.beats[beat];
  const open = useWalk((s) => s.open);
  useEffect(() => setAmbience(OUTDOOR.has(r.place) ? "rain" : "hum"), [r.place]);
  // A layout effect, so the room's heading lands in the log before its first line does.
  useLayoutEffect(() => logLine("heist", { kind: "place", text: r.name }), [r.name]);
  return (
    <>
      <TopBar />
      {open && <BeatView key={`${room}-${beat}`} beat={b} onDone={next} />}
      <SweepFlash />
    </>
  );
}

/** Where each room sits on the floor plan (viewBox 0 0 720 340). */
const PLAN: Record<string, [number, number]> = {
  hideout: [40, 52],
  gate: [118, 300],
  hall: [300, 196],
  fuses: [236, 282],
  study: [520, 120],
  vault: [520, 232],
  box: [560, 262],
  getaway: [676, 312],
};

/** A drafting-style floor plan of Bhandari House, with tonight's route drawn on it. */
function MansionPlan({ at }: { at: number }) {
  const line = "rgba(214,232,247,0.75)";
  const faint = "rgba(214,232,247,0.35)";
  const route = JOB.rooms.map((r) => PLAN[r.id]).filter(Boolean);
  const done = route.slice(0, at + 1);
  return (
    <svg viewBox="0 0 720 340" className="h-auto w-full" role="img" aria-label="Floor plan of Bhandari House with the route">
      {/* Compound wall, with the gate gap. */}
      <path d="M100 318 H20 V150 M136 318 H700 V20 H200" fill="none" stroke={line} strokeWidth="3" />
      <text x="24" y="140" fill={faint} fontSize="12" className="math" fontStyle="italic">
        garden wall
      </text>
      {/* The house. */}
      <rect x="190" y="70" width="440" height="210" fill="rgba(214,232,247,0.04)" stroke={line} strokeWidth="2.5" />
      <line x1="410" y1="70" x2="410" y2="280" stroke={line} strokeWidth="1.5" />
      <line x1="190" y1="160" x2="410" y2="160" stroke={line} strokeWidth="1.5" />
      <line x1="410" y1="175" x2="630" y2="175" stroke={line} strokeWidth="1.5" />
      {/* Doors: little arcs. */}
      {[
        [250, 160],
        [330, 160],
        [370, 160],
      ].map(([x, y]) => (
        <path key={x} d={`M${x} ${y} a14 14 0 0 1 14 -14`} fill="none" stroke={faint} />
      ))}
      {/* Basement fuse room, dashed: it is below ground. */}
      <rect x="196" y="250" width="90" height="56" fill="none" stroke={faint} strokeDasharray="6 5" />
      {/* Vault walls, thick. */}
      <rect x="470" y="200" width="110" height="70" fill="none" stroke={line} strokeWidth="6" />
      {/* Palms in the garden. */}
      {[
        [70, 230],
        [160, 40],
        [660, 60],
        [660, 250],
      ].map(([x, y]) => (
        <g key={`${x}${y}`} stroke={faint} fill="none">
          <circle cx={x} cy={y} r="12" />
          <path d={`M${x - 12} ${y} H${x + 12} M${x} ${y - 12} V${y + 12}`} />
        </g>
      ))}
      <text x="214" y="92" fill={faint} fontSize="12" className="math" fontStyle="italic">
        gallery
      </text>
      <text x="430" y="92" fill={faint} fontSize="12" className="math" fontStyle="italic">
        study
      </text>
      <text x="486" y="216" fill={faint} fontSize="12" className="math" fontStyle="italic">
        vault
      </text>
      <text x="204" y="300" fill={faint} fontSize="11" className="math" fontStyle="italic">
        basement
      </text>
      {/* Tonight's route. */}
      <polyline points={route.map((p) => p.join(",")).join(" ")} fill="none" stroke="rgba(211,164,70,0.35)" strokeWidth="2" strokeDasharray="5 6" />
      <polyline points={done.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--brass)" strokeWidth="3" />
      {route.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i === at ? 9 : 5}
          fill={i < at ? "var(--go)" : i === at ? "var(--brass)" : "var(--bp-deep)"}
          stroke={i <= at ? "none" : "rgba(214,232,247,0.5)"}
          className={i === at ? "bulb-on" : ""}
        />
      ))}
    </svg>
  );
}

function RouteMap() {
  const { room, enterRoom } = useHeist();
  const rooms = JOB.rooms;
  const here = rooms[room];
  return (
    <div data-menu className="absolute inset-0 isolate flex flex-col px-[4cqw] pt-[5cqh] pb-[4cqh]">
      <div aria-hidden className="blueprint bleed -z-10" />
      <p className="text-[var(--chalk-dim)]">Bhandari House, Malabar Hill. Route for tonight</p>
      <h2 className="font-rozha mt-[0.4cqw] text-[2.6em] leading-tight">Next: {here.name}</h2>
      <p className="max-w-[60cqw] text-[1.15em] text-[var(--chalk-dim)]">{here.blurb}</p>
      <div className="absolute top-[3cqh] right-[3cqw] w-[56cqw]">
        <MansionPlan at={room} />
      </div>

      <ol className="relative mt-auto mb-[6cqh] flex items-start justify-between">
        <div className="absolute top-[1.7cqw] right-[3cqw] left-[3cqw] border-t-[0.2cqw] border-dashed border-[var(--chalk-dim)]/40" aria-hidden />
        {rooms.map((r, i) => {
          const state = i < room ? "done" : i === room ? "here" : "ahead";
          return (
            <li key={r.id} className="relative flex w-[11cqw] flex-col items-center gap-[0.6cqw] text-center">
              <span
                className={`flex h-[3.4cqw] w-[3.4cqw] items-center justify-center rounded-full border-[0.2cqw] text-[1.1em] ${
                  state === "done"
                    ? "border-[var(--go)] bg-[var(--bp-deep)] text-[var(--go)]"
                    : state === "here"
                      ? "border-[var(--brass)] bg-[var(--brass)] text-[var(--bp-deep)] shadow-[0_0_1.5cqw_var(--brass)]"
                      : "border-[var(--chalk-dim)]/40 bg-[var(--bp-deep)] text-[var(--chalk-dim)]"
                }`}
              >
                {state === "done" ? "✓" : i}
              </span>
              <span className={`font-rozha text-[1.02em] leading-tight ${state === "ahead" ? "text-[var(--chalk-dim)]/70" : ""}`}>{r.name}</span>
              <span className="text-[max(0.75em,10.5px)] text-[var(--chalk-dim)]">{r.teaches}</span>
            </li>
          );
        })}
      </ol>
      <div className="flex items-center gap-[1.5cqw]">
        <Btn primary onClick={enterRoom}>
          Go in
        </Btn>
        <AudioSwitches framed />
        <LogButton onOpen={() => useHeist.getState().setLog(true)} />
        <NotebookButton tip="above" />
      </div>
    </div>
  );
}

function Title() {
  const { begin, restart, cleared, beat, room } = useHeist();
  const started = cleared > 0 || beat > 0 || room > 0;
  const loaded = useWalk((s) => (s.simple ? 1 : s.loaded));
  return (
    <ChapterTitle
      title={JOB.title}
      titleClassName="font-rozha"
      blurb={JOB.tagline}
      source={`Based on ${JOB.source}, “${JOB.chapter}”`}
      noun="job"
      started={started}
      ready={loaded >= 1}
      loading={`Loading the hideout… ${Math.round(loaded * 100)}%`}
      onBegin={(fresh) => {
        unlockAudio();
        setAmbience("rain");
        playMusic("heist");
        if (fresh && started) restart();
        else begin();
      }}
    />
  );
}

function Debrief() {
  const { scores, restart, tips } = useHeist();
  const r = rank(scores);
  useEffect(() => {
    sfx.solved();
    markFinished("heist");
  }, []);
  return (
    <div data-menu className="absolute inset-0 isolate flex gap-[4cqw] px-[4cqw] py-[5cqh]">
      <div aria-hidden className="blueprint bleed -z-10" />
      <div className="flex w-[34cqw] shrink-0 flex-col">
        <p className="text-[var(--chalk-dim)]">The job is done. Your crew name:</p>
        <h1 className="font-rozha mt-[0.4cqw] text-[3.4em] leading-none text-[var(--brass)]">{r.title}</h1>
        <p className="mt-[1cqw] text-[1.15em]">{r.line}</p>
        <dl className="mt-[2cqw] grid grid-cols-[auto_auto] gap-x-[2cqw] gap-y-[0.4cqw] self-start text-[1.05em]">
          <dt className="text-[var(--chalk-dim)]">Wrong answers</dt>
          <dd className="math">{r.wrong}</dd>
          <dt className="text-[var(--chalk-dim)]">Hints asked</dt>
          <dd className="math">{r.hints}</dd>
          <dt className="text-[var(--chalk-dim)]">Guard sweeps</dt>
          <dd className="math">{r.sweeps}</dd>
          <dt className="text-[var(--chalk-dim)]">Exam tips found</dt>
          <dd className="math">
            {tips.length} of {TIPS.length}
          </dd>
        </dl>
        <div className="mt-auto flex flex-wrap items-center gap-x-[1.2cqw] gap-y-[0.8cqw]">
          <Link href="/heist/exam" className="heist-focus brass-btn rounded-[0.5cqw] px-[1.5cqw] py-[0.6cqw] font-semibold">
            Exam practice
          </Link>
          <Btn tone="ghost" onClick={restart}>
            Play again
          </Btn>
          <NotebookButton tip="above" />
          {/* Not "Play again": tapping Enter past the last line must not restart the job. */}
          <Link
            data-first
            href="/chapters"
            transitionTypes={["step-out"]}
            className="heist-focus text-[var(--chalk-dim)] underline decoration-dotted underline-offset-4 hover:text-[var(--chalk)]"
          >
            All chapters
          </Link>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <h2 className="font-rozha text-[1.6em]">What you can now do</h2>
        <p className="mt-[0.4cqw] text-[max(0.95em,10.5px)] text-[var(--chalk-dim)]">
          Nani will check you still have it tomorrow, then on day 3 and day 7: three minutes each, on the chapters page.{" "}
          Use exam practice to write it the way an exam wants it, and keep the{" "}
          <Link href="/heist/revise" className="heist-focus underline decoration-dotted underline-offset-4 hover:text-[var(--chalk)]">
            revision sheet
          </Link>{" "}
          for the night before.
        </p>
        <ul className="mt-[1cqw] flex flex-col gap-[0.8cqw]">
          {JOB.learned.map((l) => (
            <li key={l.text} className="border-l-[0.25cqw] border-[var(--brass)]/60 pl-[1.2cqw] leading-snug">
              {l.text} <span className="text-[max(0.85em,10.5px)] text-[var(--chalk-dim)]">NCERT {l.ref}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Heist() {
  const screen = useHeist((s) => s.screen);
  // Music turns tense as the alarm nears a sweep; it stops when leaving the chapter.
  const alarm = useHeist((s) => s.alarm);
  useEffect(() => setMood(screen === "room" && alarm >= 2 ? "tense" : "calm"), [screen, alarm]);
  // J opens the notebook (the notebook itself closes on J or Esc), except while typing an answer.
  const notebook = useHeist((s) => s.notebook);
  const setNotebook = useHeist((s) => s.setNotebook);
  useEffect(() => {
    if (screen === "title") return;
    const key = (e: KeyboardEvent) => {
      const j = e.key === "j" || e.key === "J";
      const l = e.key === "l" || e.key === "L";
      if (!j && !l) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const s = useHeist.getState();
      if (s.notebook || s.log) return;
      e.preventDefault();
      if (j) setNotebook(true);
      else s.setLog(true);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [screen, setNotebook]);
  const log = useHeist((s) => s.log);
  useEffect(
    () => () => {
      setNotebook(false);
      useHeist.getState().setLog(false);
    },
    [setNotebook],
  );
  return (
    <>
      <div className="stage heist">
        {screen !== "debrief" && <World />}
        {screen === "title" ? <Title /> : screen === "map" ? <RouteMap /> : screen === "debrief" ? <Debrief /> : <Room />}
        {notebook && screen !== "title" && <Notebook onClose={() => setNotebook(false)} />}
        {log && screen !== "title" && <StoryLog chapter="heist" onClose={() => useHeist.getState().setLog(false)} />}
      </div>
      <MenuKeys />
      <TurnSideways />
    </>
  );
}
