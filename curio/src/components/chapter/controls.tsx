"use client";

import { useEffect, useState } from "react";
import { isMuted, onMuteChange, setMuted } from "@/game/audio/sound";
import { isMusicOn, onMusicChange, setMusicOn } from "@/game/audio/music";
import { toggleFullScreen, useFullScreen } from "./fullscreen";

/**
 * Controls every chapter shares, whatever its framework: the small tool buttons, the
 * music, sound and full screen switches, and the two buttons on a chapter's opening screen.
 * They are sized in cqw, so they scale with the chapter's stage (`.stage`).
 */

const TOOL =
  "lamp-focus flex shrink-0 items-center gap-[0.5cqw] whitespace-nowrap rounded-[0.3cqw] bg-[rgba(14,12,18,0.72)] px-[0.9cqw] py-[0.5cqw] text-[max(1.02cqw,10.5px)] text-[#efe7da] shadow-[0_0.4cqw_1.4cqw_rgba(0,0,0,0.4)] backdrop-blur-[2px] transition-colors hover:bg-[rgba(40,34,44,0.9)] hover:text-lamp-soft";

export function ToolButton({
  onClick,
  label,
  short,
  sub,
  keyHint,
  disabled = false,
  className = "",
}: {
  onClick: () => void;
  label: string;
  /** A shorter name for the crowded bar on a phone. */
  short?: string;
  sub?: string;
  keyHint?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={keyHint ? `${label} (${keyHint})` : label}
      className={`${TOOL} ${className}`}
    >
      {short ? (
        <>
          <span className="pointer-coarse:hidden">{label}</span>
          <span className="hidden pointer-coarse:inline">{short}</span>
        </>
      ) : (
        label
      )}
      {sub !== undefined && <span className="rounded-full bg-lamp px-[0.45cqw] text-[max(0.85cqw,10.5px)] font-semibold text-[#21170c] tabular-nums">{sub}</span>}
    </button>
  );
}

/** Music, sound and full screen switches: in a chapter's top bar, and on its opening screen (framed). */
export function AudioSwitches({ framed = false }: { framed?: boolean }) {
  const ring = framed ? "ring-1 ring-white/20 pointer-coarse:px-[1.4cqw] pointer-coarse:py-[1cqw] pointer-coarse:text-[max(1.4cqw,11px)]" : "";
  const [muted, setM] = useState(isMuted());
  const [music, setMu] = useState(isMusicOn());
  useEffect(() => {
    const off = onMuteChange(setM);
    const offM = onMusicChange(setMu);
    return () => {
      off();
      offM();
    };
  }, []);
  return (
    <nav className="pointer-events-auto flex items-center gap-[0.6cqw]" aria-label="Sound and screen">
      <ToolButton onClick={() => setMusicOn(!music)} label={music ? "Music on" : "Music off"} className={ring} />
      <ToolButton onClick={() => setMuted(!muted)} label={muted ? "Sound off" : "Sound on"} className={ring} />
      <FullScreenButton named={framed} className={ring} />
    </nav>
  );
}

/** Four corners, pointing out to fill the screen or in to leave it. The name shows where there is room for it. */
function FullScreenButton({ named, className }: { named: boolean; className: string }) {
  const { on, can } = useFullScreen();
  if (!can) return null;
  const label = on ? "Leave full screen" : "Full screen";
  return (
    <button
      type="button"
      title={`${label} (F)`}
      aria-label={label}
      onClick={(e) => {
        // Let go of the button, so the next Enter or Space goes to the game.
        if (e.detail > 0) e.currentTarget.blur();
        void toggleFullScreen();
      }}
      className={`${TOOL} ${className}`}
    >
      {named && label}
      <svg viewBox="0 0 16 16" className="my-[0.225em] h-[1.1em] w-[1.1em]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={on ? "M6 1.5V6H1.5M10 1.5V6h4.5M6 14.5V10H1.5M10 14.5V10h4.5" : "M1.5 6V1.5H6M10 1.5h4.5V6M1.5 10v4.5H6M10 14.5h4.5V10"} />
      </svg>
    </button>
  );
}

/** The opening screen's main (lamp) and second (quiet) buttons. */
export function TitleButton({
  children,
  onClick,
  tone = "lamp",
  disabled,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: "lamp" | "quiet";
  disabled?: boolean;
  /** Enter presses this one when nothing is highlighted. */
  primary?: boolean;
}) {
  const look = tone === "lamp" ? "bg-lamp text-[#21170c] hover:bg-lamp-soft" : "bg-white/8 text-[#ece4d6] hover:bg-white/15 ring-1 ring-white/15";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-primary={primary || undefined}
      className={`lamp-focus rounded-[0.35cqw] px-[1.5cqw] py-[0.6cqw] text-[max(1.15cqw,10.5px)] pointer-coarse:px-[2cqw] pointer-coarse:py-[1.1cqw] pointer-coarse:text-[1.7cqw] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${look}`}
    >
      {children}
    </button>
  );
}
