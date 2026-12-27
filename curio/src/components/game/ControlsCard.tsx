"use client";

import { useEffect } from "react";
import { markControlsSeen, useGame } from "@/game/state/store";
import { Keycap, useHasKeyboard } from "@/components/chapter/Keycap";
import { BookGlyph } from "./BookIcon";
import { LogGlyph } from "@/components/chapter/StoryLog";
import { useFullScreen } from "@/components/chapter/fullscreen";

type Row = { what: string; keys: React.ReactNode; or?: string };

const Or = ({ children }: { children: React.ReactNode }) => <span className="text-[max(0.95cqw,10.5px)] italic text-[#a99f8f]">{children}</span>;

/**
 * How to play, the way games show it before you start: every key on one card, with the
 * mouse or touch alternative beside it. Opens once on its own; "Controls" or ? brings it back.
 */
export default function ControlsCard() {
  const close = useGame((s) => s.closeModal);
  const keyboard = useHasKeyboard();
  const { can } = useFullScreen();

  const done = () => {
    markControlsSeen();
    close();
  };

  // Any key closes it (after a moment, so the key that ended the last line doesn't).
  useEffect(() => {
    const opened = performance.now();
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || performance.now() - opened < 400) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      markControlsSeen();
      close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [close]);

  const rows: Row[] = keyboard
    ? [
        {
          what: "Walk",
          keys: (
            <>
              <Keycap>W</Keycap>
              <Keycap>A</Keycap>
              <Keycap>S</Keycap>
              <Keycap>D</Keycap>
              <Or>or</Or>
              <Keycap>↑</Keycap>
              <Keycap>←</Keycap>
              <Keycap>↓</Keycap>
              <Keycap>→</Keycap>
            </>
          ),
          or: "or click the ground",
        },
        { what: "Look around", keys: <Or>move the mouse; the wheel comes closer</Or> },
        {
          what: "Run, jump",
          keys: (
            <>
              <Keycap wide>Shift</Keycap>
              <Or>held while you walk,</Or>
              <Keycap wide>Space</Keycap>
            </>
          ),
        },
        { what: "Look closely: clues stand out", keys: <Keycap>Q</Keycap>, or: "held" },
        { what: "Talk, look, or go through a door", keys: <Keycap>E</Keycap>, or: "when its name shows above it, or click it" },
        {
          what: "Next line",
          keys: (
            <>
              <Keycap wide>Enter</Keycap>
              <Keycap wide>Space</Keycap>
            </>
          ),
          or: "or click",
        },
        {
          what: "Choose a question or an answer",
          keys: (
            <>
              <Keycap>↑</Keycap>
              <Keycap>↓</Keycap>
              <Or>then</Or>
              <Keycap wide>Enter</Keycap>
            </>
          ),
          or: "or press its number",
        },
        { what: "Ask Wren for a hint", keys: <Keycap>H</Keycap>, or: "or click Wren" },
        { what: "Casebook: every clue so far", keys: <Keycap>C</Keycap> },
        { what: "The book: the chapter's own words, up to where you are", keys: <BookKeys>J</BookKeys> },
        { what: "Story so far: read back every line", keys: <LogKeys>L</LogKeys> },
        { what: "Deduction board, once it opens", keys: <Keycap>B</Keycap> },
        { what: "Close a window", keys: <Keycap wide>Esc</Keycap>, or: "or its own key again" },
        ...(can ? [{ what: "Full screen", keys: <Keycap>F</Keycap>, or: "or the corners, top right" }] : []),
      ]
    : [
        { what: "Walk", keys: <Tap>Drag on the left side, or tap the ground</Tap> },
        { what: "Run, jump", keys: <Tap>Drag past the ring; the Jump button</Tap> },
        { what: "Look around", keys: <Tap>Drag on the right side</Tap> },
        { what: "Look closely: clues stand out", keys: <Tap>Look closely, at the top</Tap> },
        { what: "Talk, look, or go through a door", keys: <Tap>Tap it, or the name above it</Tap> },
        { what: "Next line", keys: <Tap>Tap the words</Tap> },
        { what: "Ask Wren for a hint", keys: <Tap>Tap Wren</Tap> },
        { what: "Casebook: every clue so far", keys: <Tap>Casebook, at the top</Tap> },
        { what: "The book: the chapter's own words, up to where you are", keys: <BookKeys>Tap it, top right</BookKeys> },
        { what: "Story so far: read back every line", keys: <LogKeys>Tap it, beside the book</LogKeys> },
        ...(can ? [{ what: "Full screen", keys: <Tap>Tap the corners, top right</Tap> }] : []),
      ];

  return (
    <div data-own-keys className="fade absolute inset-0 z-40 flex items-center justify-center bg-[rgba(8,7,11,0.74)]" onClick={done}>
      <div
        className="rise w-[58cqw] rounded-[0.6cqw] bg-[rgba(20,17,24,0.96)] px-[3cqw] pb-[1.7cqw] pt-[1.8cqw] text-[#efe7da] shadow-[0_1.5cqw_4cqw_rgba(0,0,0,0.6)] ring-1 ring-lamp/30"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="How to play"
      >
        <h2 className="font-fell text-[2.6cqw] leading-none text-lamp-soft">How to play</h2>
        <dl className="mt-[1.2cqw] grid grid-cols-[1fr_auto] items-center gap-x-[2cqw] gap-y-[0.48cqw] text-[max(1.16cqw,10.5px)]">
          {rows.map((r) => (
            <div key={r.what} className="contents">
              <dt>{r.what}</dt>
              <dd className="flex items-center justify-end gap-[0.35cqw]">
                {r.keys}
                {r.or && <Or>{r.or}</Or>}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-[1.1cqw] border-t border-white/10 pt-[0.9cqw] text-[max(1.1cqw,10.5px)] leading-snug text-[#cfc6b6]">
          Not sure where to go? Stand still for a moment and glowing footprints show the way to your next lead.
        </p>
        <div className="mt-[1cqw] flex items-center justify-between">
          <span className="text-[max(0.95cqw,10.5px)] text-[#a99f8f]">
            {keyboard ? "Open this again any time with ? or the Controls button." : "Open this again from the Controls button."}
          </span>
          <button
            type="button"
            onClick={done}
            className="lamp-focus rounded-[0.35cqw] bg-lamp px-[1.6cqw] py-[0.6cqw] text-[max(1.2cqw,10.5px)] font-semibold text-[#21170c] hover:bg-lamp-soft"
          >
            {keyboard ? "Press any key to play" : "Start playing"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Tap({ children }: { children: React.ReactNode }) {
  return <span className="text-[max(1.1cqw,10.5px)] text-lamp-soft">{children}</span>;
}

/** The book icon as it appears top right, with its key (or how to tap it). */
function BookKeys({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-[0.6cqw]">
      <BookGlyph className="h-[2.4cqw] w-auto drop-shadow-[0_0.15cqw_0.25cqw_rgba(0,0,0,0.5)]" />
      {children === "J" ? <Keycap>J</Keycap> : <Tap>{children}</Tap>}
    </span>
  );
}

function LogKeys({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-[0.6cqw]">
      <LogGlyph className="h-[2.2cqw] w-[2.2cqw] drop-shadow-[0_0.15cqw_0.25cqw_rgba(0,0,0,0.5)]" />
      {children === "L" ? <Keycap>L</Keycap> : <Tap>{children}</Tap>}
    </span>
  );
}
