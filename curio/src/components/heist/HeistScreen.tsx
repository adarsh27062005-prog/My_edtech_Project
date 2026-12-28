"use client";

import { useEffect, useState } from "react";
import { stopVoice, speak } from "@/game/audio/voice";
import { Keycap, useHasKeyboard } from "@/components/chapter/Keycap";
import { useFullScreen } from "@/components/chapter/fullscreen";
import { logLine } from "@/components/chapter/logStore";
import { JOB, useHeist } from "@/heist/store";
import { HeistWorld } from "@/heist/world/heist";
import { TIPS } from "@/heist/world/staging";
import { useWalk } from "@/heist/world/state";
import type { Stage } from "@/world/stage";
import { WorldView } from "@/world/WorldView";
import Still from "@/components/chapter/Still";
import { onWorld } from "@/components/chapter/onWorld";
import { Btn, Face } from "./ui";

const create = (stage: Stage) => new HeistWorld(stage);
const SEEN_KEY = "curio-heist-controls";

/** The painted view: nothing to walk through, so every beat opens at once. */
function Painted({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    useWalk.setState({ open: true, simple: true });
    return () => useWalk.setState({ open: false, simple: false });
  }, []);
  return (
    <div data-painted className="contents">
      {children}
    </div>
  );
}

/**
 * The heist's rooms in 3D, and the small signs over them: what is near, what to do next, who has seen you.
 * It is there from the opening screen on, and rests while the plan of the house covers it.
 */
export default function HeistScreen({ fallback, dim }: { fallback: React.ReactNode; dim: number }) {
  const screen = useHeist((s) => s.screen);
  const resting = useHeist((s) => s.notebook || s.log || s.screen === "map");
  return (
    <>
      <WorldView create={create} paused={resting} fallback={<Painted>{fallback}</Painted>} still={screen === "title" && <Still of="heist" />} />
      <div aria-hidden className="bleed pointer-events-none transition-opacity duration-500" style={{ opacity: dim, background: "rgb(6,14,24)" }} />
      {screen === "room" && (
        <>
          <Signs />
          <TipCard />
          <Controls />
        </>
      )}
    </>
  );
}

function Signs() {
  const { near, hover, task, open, seen, toast, tip, simple } = useWalk();
  const found = useHeist((s) => s.tips);
  const id = JOB.rooms[useHeist((s) => s.room)].id;
  const keyboard = useHasKeyboard();
  if (simple || open || tip) return null;
  const here = TIPS.filter((t) => t.room === id);
  return (
    <>
      {task && (
        <div className="pointer-events-none absolute left-[calc(2cqw-var(--bx))] top-[calc(12.5cqh-var(--by))] z-10 max-w-[35cqw]">
          <p className="rise rounded-[0.4cqw] border-l-[0.3cqw] border-[var(--brass)] bg-[rgba(6,14,24,0.82)] px-[1.1cqw] py-[0.6cqw] text-[1.05em] leading-snug" role="status">
            {task}
          </p>
          <p className="mt-[0.5cqw] flex items-center gap-[1cqw] pl-[0.2cqw] text-[max(0.82em,10.5px)] text-[var(--chalk-dim)]">
            {here.length > 0 && (
              <span>
                Exam tips here: {here.filter((t) => found.includes(t.id)).length} of {here.length}
              </span>
            )}
            <button type="button" className="pointer-events-auto underline decoration-dotted underline-offset-4 hover:text-[var(--chalk)]" onClick={() => useWalk.setState({ controls: true })}>
              How to play
            </button>
          </p>
        </div>
      )}
      {seen !== null && (
        <div className="pointer-events-none absolute left-1/2 top-[13cqh] z-10 w-[20cqw] -translate-x-1/2 text-center" role="meter" aria-label="How much the guard has seen" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(seen * 100)}>
          <span className="text-[max(0.85em,10.5px)] text-[var(--chalk)]">{seen > 0.05 ? "He's seen something" : "Out of sight"}</span>
          <span className="mt-[0.3cqw] block h-[0.55cqw] overflow-hidden rounded-full bg-black/55 ring-1 ring-white/20">
            <span className="block h-full rounded-full transition-[width] duration-150" style={{ width: `${seen * 100}%`, background: seen > 0.6 ? "var(--siren)" : "var(--brass)" }} />
          </span>
        </div>
      )}
      {near && (
        <div className="pointer-events-none absolute z-20" style={{ ...onWorld(near.x, near.y), transform: "translate(-50%, -100%)" }}>
          <button
            type="button"
            key={near.label}
            onClick={() => near.use()}
            className="rise pointer-events-auto mb-[0.6cqw] flex items-center gap-[0.6cqw] whitespace-nowrap rounded-[0.35cqw] bg-[rgba(6,14,24,0.9)] py-[0.4cqw] pl-[0.45cqw] pr-[0.9cqw] text-[1em] text-[var(--chalk)] shadow-[0_0.3cqw_1.2cqw_rgba(0,0,0,0.55)] ring-1 ring-[var(--brass)]/60 hover:ring-[var(--brass)]"
          >
            {keyboard ? <Keycap>E</Keycap> : <span className="rounded-[0.25cqw] bg-[var(--brass)] px-[0.45cqw] py-[0.1cqw] text-[max(0.82em,10.5px)] font-semibold text-[#21170c]">Tap</span>}
            <span>{near.label}</span>
            {near.done && <span className="text-[max(0.85em,10.5px)] text-[var(--go)]">✓ read</span>}
          </button>
        </div>
      )}
      {hover && hover.label !== near?.label && (
        <div className="pointer-events-none absolute z-20 whitespace-nowrap rounded-[0.25cqw] bg-[rgba(6,14,24,0.88)] px-[0.7cqw] py-[0.3cqw] text-[max(0.95em,10.5px)]" style={{ ...onWorld(hover.x, hover.y), transform: `translate(${hover.x > 72 ? "calc(-100% - 1.2cqw)" : "1.4cqw"}, -130%)` }}>
          {hover.label}
        </div>
      )}
      {toast && (
        <p className="rise pointer-events-none absolute bottom-[7cqh] left-1/2 z-20 max-w-[62cqw] -translate-x-1/2 rounded-[0.5cqw] bg-[rgba(6,14,24,0.92)] px-[1.6cqw] py-[0.9cqw] text-center text-[1.1em] leading-snug" role="status">
          {toast}
        </p>
      )}
    </>
  );
}

function TipCard() {
  const tip = useWalk((s) => s.tip);
  if (!tip) return null;
  return <Tip key={tip.id} />;
}

function Tip() {
  const tip = useWalk((s) => s.tip)!;
  const c = JOB.characters[tip.who];
  useEffect(() => {
    speak(tip.who, tip.text);
    logLine("heist", { kind: "line", who: c.name, color: c.color, text: tip.text });
    const opened = performance.now();
    const key = (e: KeyboardEvent) => {
      if (!["Enter", " ", "Escape", "e", "E"].includes(e.key) || e.repeat || performance.now() - opened < 250) return;
      e.preventDefault();
      close();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [tip, c]);
  return (
    <div role="button" tabIndex={-1} aria-label="Close the tip" onClick={close} className="bleed z-[15] flex cursor-pointer items-end justify-center pb-[3cqh] text-left outline-none">
      <div className="rise flex w-[70cqw] items-start gap-[1.8cqw] rounded-[0.8cqw] border border-[var(--brass)]/50 bg-[var(--bp-deep)]/94 px-[2cqw] py-[1.5cqw] shadow-[0_1cqw_3cqw_rgba(0,0,0,0.6)]">
        <Face who={tip.who} size={6.4} />
        <div className="flex-1">
          <p className="font-rozha text-[1.15em]" style={{ color: c.color }}>
            {c.name}
            <span className="ml-[1cqw] font-sans text-[max(0.72em,10.5px)] text-[var(--brass)]">Exam tip, kept in your notebook</span>
          </p>
          <p className="mt-[0.3cqw] text-[1.18em] leading-relaxed">{tip.text}</p>
        </div>
      </div>
    </div>
  );
}
function close() {
  stopVoice();
  useWalk.setState({ tip: null });
}

/** The keys, once before the first walk, and again whenever they are asked for. */
function Controls() {
  const { controls, simple, task } = useWalk();
  const { can } = useFullScreen();
  const keyboard = useHasKeyboard();
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (asked || simple || !task) return;
    const id = setTimeout(() => {
      setAsked(true);
      if (!localStorage.getItem(SEEN_KEY)) useWalk.setState({ controls: true });
    }, 350);
    return () => clearTimeout(id);
  }, [asked, simple, task]);
  if (!controls || simple) return null;
  const done = () => {
    localStorage.setItem(SEEN_KEY, "1");
    useWalk.setState({ controls: false });
  };
  const rows: [string, React.ReactNode][] = keyboard
    ? [
        ["Walk", <span key="w" className="flex items-center gap-[0.35cqw]"><Keycap>W</Keycap><Keycap>A</Keycap><Keycap>S</Keycap><Keycap>D</Keycap> or click the ground</span>],
        ["Look around", "Move the mouse; the wheel comes closer"],
        ["Run", <span key="r" className="flex items-center gap-[0.4cqw]"><Keycap wide>Shift</Keycap> held. Guards can hear it</span>],
        ["Jump", <Keycap key="s" wide>Space</Keycap>],
        ["Use what is named", <Keycap key="e">E</Keycap>],
        ["Next line", <Keycap key="n" wide>Enter</Keycap>],
        ["Notebook, story so far", <span key="j" className="flex items-center gap-[0.35cqw]"><Keycap>J</Keycap><Keycap>L</Keycap></span>],
        ...(can ? [["Full screen", <Keycap key="f">F</Keycap>] as [string, React.ReactNode]] : []),
      ]
    : [
        ["Walk", "Drag on the left side, or tap the ground"],
        ["Run, jump", "Drag past the ring; the Jump button"],
        ["Look around", "Drag on the right side"],
        ["Use what is named", "Tap it, or the name above it"],
        ["Next line", "Tap the words"],
        ...(can ? [["Full screen", "Tap the corners, top right"] as [string, React.ReactNode]] : []),
      ];
  return (
    <div data-menu className="fade bleed z-40 flex items-center justify-center bg-[rgba(6,10,18,0.72)]" role="dialog" aria-label="How to play">
      <div className="rise w-[52cqw] rounded-[0.8cqw] border border-[var(--chalk-dim)]/25 bg-[var(--bp-deep)] px-[2.8cqw] py-[1.8cqw]">
        <h2 className="font-rozha text-[2em] leading-none">How to play</h2>
        <dl className="mt-[1.3cqw] grid grid-cols-[auto_1fr] items-center gap-x-[2.4cqw] gap-y-[0.75cqw] text-[1.05em]">
          {rows.map(([what, how]) => (
            <div key={what} className="contents">
              <dt>{what}</dt>
              <dd className="text-[var(--chalk-dim)]">{how}</dd>
            </div>
          ))}
        </dl>
        <p className="mb-[1.3cqw] mt-[1.2cqw] text-[1em] leading-snug text-[var(--chalk-dim)]">A gold marker shows where the next lock is. Things that glint hold an exam tip.</p>
        <Btn primary onClick={done}>
          Start walking
        </Btn>
      </div>
    </div>
  );
}
