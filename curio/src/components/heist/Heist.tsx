"use client";

import { TurnSideways } from "@/components/TurnSideways";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isMuted, onMuteChange, setAmbience, setMuted, sfx, unlockAudio } from "@/game/audio/sound";
import { speak, stopVoice } from "@/game/audio/voice";
import { isMusicOn, onMusicChange, playMusic, setMood, setMusicOn, stopMusic } from "@/game/audio/music";
import { fill } from "@/heist/check";
import { ALARM_MAX, JOB, rank, useHeist } from "@/heist/store";
import { markFinished } from "@/review/schedule";
import type { Beat, IntelBeat, SayBeat } from "@/heist/types";
import { AnswerBench, BlurBench, ChoiceBench, CrossBench, HallBench, PlotBench, RatioBench, VarsBench, WriteBench } from "./benches";
import { SolveBench } from "./SolveBench";
import { Btn, Face, PAINTED_BG } from "./ui";

const OUTDOOR = new Set(["heist-hideout", "heist-gate", "heist-getaway"]);

function Backdrop({ place, dim = 0.55 }: { place: string; dim?: number }) {
  return (
    <div className="absolute inset-0">
      {PAINTED_BG.has(place) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/game/bg/${place}.webp`} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="blueprint h-full w-full" />
      )}
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(6,14,24,${dim * 0.7}) 0%, rgba(6,14,24,${dim}) 100%)` }} />
    </div>
  );
}

function MusicButton() {
  const [on, setOn] = useState(isMusicOn);
  useEffect(() => {
    const off = onMusicChange(setOn);
    return () => {
      off();
    };
  }, []);
  return (
    <button
      type="button"
      onClick={() => setMusicOn(!on)}
      className="heist-focus rounded-full border border-[var(--chalk-dim)]/40 px-[0.9cqw] py-[0.2cqw] text-[0.85em] text-[var(--chalk-dim)] hover:bg-white/10 pointer-coarse:px-[1.6cqw] pointer-coarse:py-[1cqw] pointer-coarse:text-[1em]"
    >
      {on ? "Music on" : "Music off"}
    </button>
  );
}

function MuteButton() {
  const [muted, setM] = useState(isMuted);
  useEffect(() => {
    const off = onMuteChange(setM);
    return () => {
      off();
    };
  }, []);
  return (
    <button
      type="button"
      onClick={() => setMuted(!muted)}
      className="heist-focus rounded-full border border-[var(--chalk-dim)]/40 px-[0.9cqw] py-[0.2cqw] text-[0.85em] text-[var(--chalk-dim)] hover:bg-white/10 pointer-coarse:px-[1.6cqw] pointer-coarse:py-[1cqw] pointer-coarse:text-[1em]"
    >
      {muted ? "Sound off" : "Sound on"}
    </button>
  );
}

function AlarmMeter() {
  const alarm = useHeist((s) => s.alarm);
  return (
    <div className="flex items-center gap-[0.6cqw]" role="meter" aria-valuemin={0} aria-valuemax={ALARM_MAX} aria-valuenow={alarm} aria-label="Alarm">
      <span className="text-[0.85em] text-[var(--chalk-dim)]">Alarm</span>
      {Array.from({ length: ALARM_MAX }, (_, i) => (
        <span
          key={i}
          className={`h-[1.1cqw] w-[1.1cqw] rounded-full border ${i < alarm ? "bulb-on border-[#ff9b8f] bg-[var(--siren)] shadow-[0_0_0.8cqw_var(--siren)]" : "border-[var(--chalk-dim)]/40 bg-black/30"}`}
        />
      ))}
    </div>
  );
}

function TopBar() {
  const room = JOB.rooms[useHeist((s) => s.room)];
  return (
    <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-[rgba(6,14,24,0.8)] to-transparent px-[2cqw] pt-[1.4cqh] pb-[3cqh]">
      <div className="flex items-baseline gap-[1.2cqw]">
        <h1 className="font-rozha text-[1.9em] leading-none text-[var(--chalk)] drop-shadow">{room.name}</h1>
        <span className="text-[0.85em] text-[var(--chalk-dim)]">NCERT {room.teaches}</span>
      </div>
      <div className="flex items-center gap-[2cqw]">
        <AlarmMeter />
        <MusicButton />
        <MuteButton />
      </div>
    </header>
  );
}

function Dialogue({ beat, onDone }: { beat: SayBeat; onDone: () => void }) {
  const [i, setI] = useState(0);
  const line = beat.lines[i];
  const bind = useHeist((s) => s.bind);
  const text = fill(line.text, bind);
  const advance = () => {
    sfx.select();
    if (i + 1 < beat.lines.length) setI(i + 1);
    else {
      stopVoice();
      onDone();
    }
  };
  useEffect(() => speak(line.who, line.text), [line]);
  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        advanceRef.current();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const c = line.who === "narration" ? null : JOB.characters[line.who];
  return (
    <button type="button" onClick={advance} className="absolute inset-0 z-[5] flex cursor-pointer items-end justify-center pb-[3cqh] text-left" aria-label="Continue">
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
        <span className="self-end text-[0.8em] text-[var(--chalk-dim)]">
          {i + 1}/{beat.lines.length}
        </span>
      </div>
    </button>
  );
}

function Intel({ beat, onDone }: { beat: IntelBeat; onDone: () => void }) {
  useEffect(() => sfx.reveal(), []);
  const from = beat.from === "narration" ? null : JOB.characters[beat.from];
  return (
    <div className="absolute inset-0 z-[5] flex items-center justify-center">
      <div className="note w-[52cqw] rotate-[-1deg] rounded-[0.3cqw] px-[3cqw] pt-[2cqw] pb-[2.4cqw] shadow-[0_1.5cqw_4cqw_rgba(0,0,0,0.6)]">
        <p className="font-rozha mb-[0.6cqw] text-[1.5em] text-[#7a2d22]">{beat.title}</p>
        <p className="math whitespace-pre-line text-[1.3em] leading-[2.3cqw]">{beat.text}</p>
        <div className="mt-[1.8cqw] flex items-center justify-between">
          <span className="text-[0.9em] text-[#5b5346]">{from ? `Found by ${from.name}` : ""}</span>
          <Btn onClick={onDone}>Got it</Btn>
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
  useEffect(() => {
    if (!tick) return;
    const show = setTimeout(() => setShown(tick), 0);
    const hide = setTimeout(() => setShown(0), 2600);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [tick]);
  if (!shown) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div key={shown} className="sweep-flash absolute inset-0" />
      <p className="font-rozha absolute inset-x-0 top-[44%] text-center text-[2em] text-[#ffd2cc] drop-shadow-[0_0.3cqw_0.6cqw_#000]">
        Torchlight! The guards sweep past. Freeze… then carry on.
      </p>
    </div>
  );
}

function Room() {
  const { room, beat, next } = useHeist();
  const r = JOB.rooms[room];
  const b = r.beats[beat];
  useEffect(() => setAmbience(OUTDOOR.has(r.place) ? "rain" : "hum"), [r.place]);
  return (
    <>
      <Backdrop place={r.place} dim={b.kind === "say" || b.kind === "intel" ? 0.35 : 0.65} />
      <TopBar />
      <BeatView key={`${room}-${beat}`} beat={b} onDone={next} />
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
    <div className="blueprint absolute inset-0 flex flex-col px-[4cqw] pt-[5cqh] pb-[4cqh]">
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
              <span className="text-[0.75em] text-[var(--chalk-dim)]">{r.teaches}</span>
            </li>
          );
        })}
      </ol>
      <div className="flex items-center gap-[1.5cqw]">
        <Btn onClick={enterRoom}>Go in</Btn>
        <MusicButton />
        <MuteButton />
      </div>
    </div>
  );
}

function Title() {
  const { begin, restart, cleared, beat, room } = useHeist();
  const started = cleared > 0 || beat > 0 || room > 0;
  const go = (f: () => void) => {
    unlockAudio();
    setAmbience("rain");
    playMusic("heist");
    f();
  };
  return (
    <>
      <Backdrop place="heist-hideout" dim={0.5} />
      <div className="absolute inset-0 flex flex-col justify-end px-[5cqw] pb-[8cqh]">
        <p className="text-[1.05em] text-[var(--chalk-dim)]">
          {JOB.source}: {JOB.chapter}
        </p>
        <h1 className="font-rozha mt-[0.5cqw] text-[5.6em] leading-[0.95] text-[var(--chalk)] drop-shadow-[0_0.4cqw_1cqw_rgba(0,0,0,0.7)]">{JOB.title}</h1>
        <p className="mt-[1cqw] max-w-[46cqw] text-[1.3em] leading-snug">{JOB.tagline}</p>
        <div className="mt-[2.4cqw] flex items-center gap-[1.2cqw]">
          <Btn onClick={() => go(begin)}>{started ? "Continue the job" : "Begin the job"}</Btn>
          {started && (
            <Btn tone="ghost" onClick={() => go(restart)}>
              Start over
            </Btn>
          )}
          <Link href="/chapters" transitionTypes={["step-out"]} className="heist-focus ml-[1cqw] text-[var(--chalk-dim)] underline decoration-dotted underline-offset-4 hover:text-[var(--chalk)]">
            All chapters
          </Link>
        </div>
      </div>
    </>
  );
}

function Debrief() {
  const { scores, restart } = useHeist();
  const r = rank(scores);
  useEffect(() => {
    sfx.solved();
    markFinished("heist");
  }, []);
  return (
    <div className="blueprint absolute inset-0 flex gap-[4cqw] px-[4cqw] py-[5cqh]">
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
        </dl>
        <div className="mt-auto flex items-center gap-[1.2cqw]">
          <Btn onClick={restart}>Play again</Btn>
          <Link href="/chapters" transitionTypes={["step-out"]} className="heist-focus text-[var(--chalk-dim)] underline decoration-dotted underline-offset-4 hover:text-[var(--chalk)]">
            All chapters
          </Link>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <h2 className="font-rozha text-[1.6em]">What you can now do</h2>
        <p className="mt-[0.4cqw] text-[0.95em] text-[var(--chalk-dim)]">
          Nani will check you still have it tomorrow, then on day 3 and day 7: three minutes each, on the chapters page.{" "}
          <Link href="/heist/revise" className="heist-focus underline decoration-dotted underline-offset-4 hover:text-[var(--chalk)]">
            Revision sheet
          </Link>
        </p>
        <ul className="mt-[1cqw] flex flex-col gap-[0.8cqw]">
          {JOB.learned.map((l) => (
            <li key={l.text} className="border-l-[0.25cqw] border-[var(--brass)]/60 pl-[1.2cqw] leading-snug">
              {l.text} <span className="text-[0.85em] text-[var(--chalk-dim)]">NCERT {l.ref}</span>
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
  useEffect(() => stopMusic, []);
  return (
    <>
      <div className="stage heist">
        {screen === "title" ? <Title /> : screen === "map" ? <RouteMap /> : screen === "debrief" ? <Debrief /> : <Room />}
      </div>
      <TurnSideways />
    </>
  );
}
