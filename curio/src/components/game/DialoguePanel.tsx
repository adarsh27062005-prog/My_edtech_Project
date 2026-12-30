"use client";

import { useEffect, useRef, useState } from "react";
import { canConfront, CASE, stagecraft, topicsFor, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { speak, stopVoice } from "@/game/audio/voice";
import { Portrait, speakerName } from "./parts";
import { EarlierLines } from "@/components/chapter/StoryLog";
import { logLine } from "@/components/chapter/logStore";
import { MenuHint } from "@/components/chapter/MenuKeys";
import { useHasKeyboard } from "@/components/chapter/Keycap";
import { useCloseKey } from "@/components/chapter/fullscreen";

const CPS = 58; // characters per second

export default function DialoguePanel() {
  const d = useGame((s) => s.dialogue);
  const blocked = useGame((s) => s.reveals.length > 0 || s.modal !== null || s.arriving);
  if (!d || blocked) return null;
  return d.menu ? <TopicMenu /> : <LineView key={`${d.npc ?? "x"}-${d.lines.length}-${d.lines[0]?.text}-${d.i}`} />;
}

function LineView() {
  const d = useGame((s) => s.dialogue)!;
  const advance = useGame((s) => s.advance);
  const line = d.lines[d.i];
  const [shown, setShown] = useState(0);
  const done = shown >= line.text.length;
  /** Set once the player asks for the whole line, so the typing doesn't carry on underneath. */
  const skipped = useRef(false);
  const reduce = useRef(typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Speak the line; moving on (or closing) cuts it off.
  useEffect(() => {
    speak(line.who, line.text);
    return stopVoice;
  }, [line.who, line.text]);
  // Every line goes into "Story so far", so it can be read again later.
  useEffect(() => {
    const who = speakerName(line.who) ?? "";
    logLine("footprints", { kind: "line", who, color: line.who === "detective" ? "#c9d4e0" : CASE.characters[line.who]?.tint, text: line.text });
  }, [line.who, line.text]);
  const openLog = useGame((s) => s.openModal);

  useEffect(() => {
    if (reduce.current) {
      setShown(line.text.length);
      return;
    }
    let raf = 0;
    const start = performance.now();
    let last = 0;
    const tick = (now: number) => {
      if (skipped.current) return;
      // Two letters at a time: every change has the browser paint the panel again, over a world it is drawing at the same time.
      const n = Math.min(line.text.length, Math.floor((((now - start) / 1000) * CPS) / 2) * 2);
      if (n !== last) {
        if (Math.floor(n / 3) !== Math.floor(last / 3)) sfx.type();
        last = n;
        setShown(n);
      }
      if (n < line.text.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [line.text]);

  const next = () => {
    if (!done) {
      skipped.current = true;
      setShown(line.text.length);
    } else advance();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        // One press, one step: holding the key down must not race through the story.
        if (!e.repeat) next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const name = speakerName(line.who);
  const tint = CASE.characters[line.who]?.tint;
  const isDetective = line.who === "detective";
  // Someone standing right there needs no painted portrait beside their words.
  const portrait = !!name && !isDetective && !stagecraft.seen(line.who);

  return (
    // A div, not a button: Space/Enter are handled once, by the window listener above.
    <div
      role="button"
      tabIndex={-1}
      onClick={next}
      className="ink-fade absolute inset-x-0 bottom-[calc(-1*var(--by))] z-30 flex h-[31cqh] cursor-pointer items-end text-left outline-none"
      aria-live="polite"
    >
      {portrait && <Portrait who={line.who} toward="right" className="rise absolute bottom-0 left-[2.5cqw] h-[29cqh] w-[17cqw]" key={line.who} />}
      <div className={`relative mb-[3.4cqh] mr-[6cqw] max-w-[62ch] ${portrait ? "ml-[21cqw]" : "ml-[16cqw]"}`}>
        {name && (
          <div className="font-fell mb-[0.4cqw] text-[1.7cqw]" style={{ color: isDetective ? "#c9d4e0" : tint }}>
            {name}
          </div>
        )}
        <p className={`text-[max(1.42cqw,11px)] leading-[1.6] ${line.who === "narration" ? "italic text-[#d9d2c4]" : "text-[#f1ebdf]"}`}>
          {line.text.slice(0, shown)}
          <span className="opacity-0">{line.text.slice(shown)}</span>
        </p>
      </div>
      <span className={`absolute bottom-[3cqh] right-[2.6cqw] text-[max(1cqw,10.5px)] text-lamp transition-opacity ${done ? "opacity-90" : "opacity-0"}`}>
        <span className="pointer-coarse:hidden">Click</span>
        <span className="hidden pointer-coarse:inline">Tap</span> to continue
      </span>
      <span className="absolute bottom-[6.2cqh] right-[2.2cqw] text-[#efe7da]">
        <EarlierLines onOpen={() => openLog("log")} />
      </span>
    </div>
  );
}

function TopicMenu() {
  const d = useGame((s) => s.dialogue)!;
  const state = useGame();
  const npc = d.npc!;
  const c = CASE.characters[npc];
  const portrait = !stagecraft.seen(npc);
  const topics = topicsFor(npc, state);
  const confront = canConfront(npc, state);
  const items: { id: string; text: string; heard: boolean; special?: boolean }[] = [
    ...(confront ? [{ id: "__confront", text: "I know what really happened.", heard: false, special: true }] : []),
    ...topics.map((t) => ({ id: t.id, text: t.ask, heard: state.heard.includes(`${npc}:${t.id}`) })),
  ];

  // The first question not asked yet starts highlighted (or "Leave", once they all are), so
  // Enter carries the conversation on. Arrows, Enter and number keys are handled by MenuKeys.
  const keyboard = useHasKeyboard();
  const backKey = useCloseKey("0");
  const start = useRef<HTMLButtonElement>(null);
  const next = items.findIndex((it) => !it.heard);
  useEffect(() => {
    if (keyboard) start.current?.focus({ preventScroll: true });
  }, [keyboard]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === "Escape" || e.key === "0") state.leaveConversation();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div data-menu="list" className="ink-fade-tall absolute inset-x-0 bottom-[calc(-1*var(--by))] z-30 flex h-[46cqh] items-end">
      {portrait && <Portrait who={npc} toward="right" className="absolute bottom-0 left-[2.5cqw] h-[29cqh] w-[17cqw]" />}
      <div className={`mb-[3cqh] mr-[4cqw] flex-1 ${portrait ? "ml-[21cqw]" : "ml-[14cqw]"}`}>
        <div className="font-fell mb-[0.6cqw] text-[1.7cqw]" style={{ color: c.tint }}>
          {c.name}
        </div>
        <ol className="flex flex-col gap-[0.25cqw]">
          {items.map((it, i) => (
            <li key={it.id}>
              <button
                type="button"
                ref={i === next ? start : undefined}
                data-num={i + 1}
                // One highlight, shared by mouse and keys.
                onMouseEnter={(e) => e.currentTarget.focus({ preventScroll: true })}
                onClick={() => {
                  sfx.select();
                  state.ask(it.id);
                }}
                className={`menu-row group flex w-full items-baseline gap-[0.9cqw] rounded-[0.3cqw] px-[0.6cqw] py-[0.3cqw] text-left text-[max(1.35cqw,10.5px)] transition-colors ${
                  it.special ? "text-lamp" : it.heard ? "text-[#a59d90]" : "text-[#f1ebdf]"
                }`}
              >
                <span className="w-[1.2cqw] shrink-0 text-right text-[max(1cqw,10.5px)] text-[#8c8478] tabular-nums">{i + 1}</span>
                <span className="group-focus:text-lamp-soft">{it.text}</span>
                {it.heard && <span className="text-[max(0.95cqw,10.5px)] italic text-[#7f786d]">asked</span>}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              ref={next < 0 ? start : undefined}
              onMouseEnter={(e) => e.currentTarget.focus({ preventScroll: true })}
              onClick={() => state.leaveConversation()}
              className="menu-row flex w-full items-baseline gap-[0.9cqw] rounded-[0.3cqw] px-[0.6cqw] py-[0.3cqw] text-left text-[max(1.2cqw,10.5px)] text-[#8f887c] focus:text-[#d9d2c4]"
            >
              <span className="w-[1.2cqw] shrink-0" />
              Leave the conversation
            </button>
          </li>
        </ol>
      </div>
      <MenuHint select="Ask" back="Leave" backKey={backKey} className="absolute bottom-[3.6cqh] right-[2.6cqw]" />
    </div>
  );
}
