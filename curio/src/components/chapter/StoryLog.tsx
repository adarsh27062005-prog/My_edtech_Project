"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useCloseKey } from "./fullscreen";
import { useStoryLog, type LogEntry } from "./logStore";

const EMPTY: LogEntry[] = [];

/**
 * "Story so far": the lines this chapter has shown, oldest first, opened at the newest.
 * Shared by every chapter; each passes its own log key.
 */
export default function StoryLog({ chapter, onClose }: { chapter: string; onClose: () => void }) {
  const entries = useStoryLog((s) => s.logs[chapter] ?? EMPTY);
  const list = useRef<HTMLDivElement>(null);
  const closeKey = useCloseKey("L");

  // Open at the newest line, with the list focused so the arrow keys scroll it.
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    el.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "l" || e.key === "L") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      // Modal: nothing reaches the scene behind. Scrolling keys still scroll the list.
      if (e.key !== "Tab") e.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div className="fade absolute inset-0 z-40 flex items-center justify-center bg-[rgba(6,6,10,0.72)] backdrop-blur-[3px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Story so far"
        className="flex h-[84cqh] w-[52cqw] flex-col rounded-[0.8cqw] bg-[rgba(18,17,24,0.96)] text-[#ece6db] shadow-[0_2cqw_5cqw_rgba(0,0,0,0.6)] ring-1 ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-baseline justify-between border-b border-white/10 px-[2.2cqw] pb-[1.1cqw] pt-[1.6cqw]">
          <div>
            <h2 className="text-[1.9cqw] leading-tight">Story so far</h2>
            <p className="mt-[0.2cqw] text-[max(0.95cqw,10.5px)] text-[#ece6db]/55">Everything said so far. The newest is at the bottom.</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-[0.4cqw] bg-white/8 px-[1.1cqw] py-[0.45cqw] text-[max(1cqw,10.5px)] ring-1 ring-white/15 transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#e3a048]"
          >
            Close <span className="ml-[0.3cqw] text-[#ece6db]/50 pointer-coarse:hidden">{closeKey}</span>
          </button>
        </div>
        <div ref={list} tabIndex={0} className="log-scroll min-h-0 flex-1 overflow-y-auto px-[2.2cqw] py-[1.4cqw] outline-none">
          {entries.length === 0 ? (
            <p className="mt-[4cqh] text-center text-[max(1.15cqw,10.5px)] text-[#ece6db]/50">Nothing has been said yet.</p>
          ) : (
            <ol className="flex flex-col gap-[1cqw]">
              {entries.map((e, i) => (
                <li key={i}>
                  <Entry e={e} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function Entry({ e }: { e: LogEntry }) {
  if (e.kind === "place")
    return (
      <div className="mt-[0.8cqw] flex items-center gap-[1cqw] text-[max(0.95cqw,10.5px)] italic text-[#ece6db]/50">
        <span className="h-px flex-1 bg-white/12" />
        {e.text}
        <span className="h-px flex-1 bg-white/12" />
      </div>
    );
  if (e.kind === "note")
    return (
      <div className="rounded-[0.4cqw] bg-white/5 px-[1.2cqw] py-[0.8cqw] ring-1 ring-white/10">
        <p className="text-[max(0.95cqw,10.5px)] font-semibold text-[#e3a048]">{e.title}</p>
        <p className="whitespace-pre-line text-[max(1.15cqw,10.5px)] leading-snug">{e.text}</p>
      </div>
    );
  return (
    <div>
      {e.who && (
        <p className="text-[max(0.95cqw,10.5px)] font-semibold" style={{ color: e.color ?? "#e3a048" }}>
          {e.who}
        </p>
      )}
      <p className={`text-[max(1.2cqw,10.5px)] leading-snug ${e.who ? "" : "italic text-[#ece6db]/70"}`}>{e.text}</p>
    </div>
  );
}

/** Two speech bubbles: the "Story so far" icon. */
export function LogGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <path d="M14 6h20a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-2v5l-5-5H14a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="#cdbf9f" />
      <path d="M6 13h18a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H13l-5 5v-5H6a3 3 0 0 1-3-3V16a3 3 0 0 1 3-3z" fill="#efe5cc" stroke="#7a6748" strokeWidth="0.8" />
      <path d="M8 19h14M8 23h14M8 27h9" stroke="#7a6748" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** The "Story so far" button, shown beside the chapter's book icon. */
export function LogButton({ onOpen, disabled = false }: { onOpen: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={disabled}
      aria-label="Story so far (L)"
      className="lamp-focus group relative flex items-center rounded-[0.4cqw] bg-[rgba(14,12,18,0.72)] p-[0.55cqw] shadow-[0_0.4cqw_1.4cqw_rgba(0,0,0,0.4)] backdrop-blur-[2px] transition-colors hover:bg-[rgba(40,34,44,0.9)]"
    >
      <span className="pointer-events-none absolute right-full top-1/2 mr-[0.6cqw] -translate-y-1/2 whitespace-nowrap rounded-[0.3cqw] bg-[rgba(14,12,18,0.85)] px-[0.7cqw] py-[0.35cqw] text-[max(0.95cqw,10.5px)] text-[#efe7da] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
        Story so far <span className="ml-[0.3cqw] text-[#efe7da]/55">L</span>
      </span>
      <LogGlyph className="h-[3.3cqw] w-[3.3cqw] drop-shadow-[0_0.2cqw_0.3cqw_rgba(0,0,0,0.5)] transition-transform duration-200 group-hover:-translate-y-[0.15cqw]" />
    </button>
  );
}

/** A quiet link inside a dialogue box: read back what came before. */
export function EarlierLines({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      className="rounded-[0.3cqw] px-[0.5cqw] py-[0.2cqw] text-[max(0.85cqw,10.5px)] text-current opacity-55 underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-100 focus-visible:opacity-100"
    >
      Earlier lines<span className="pointer-coarse:hidden"> (L)</span>
    </button>
  );
}
