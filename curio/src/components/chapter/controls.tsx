"use client";

import { useEffect, useState } from "react";
import { isMuted, onMuteChange, setMuted } from "@/game/audio/sound";
import { isMusicOn, onMusicChange, setMusicOn } from "@/game/audio/music";

/**
 * Controls every chapter shares, whatever its framework: the small tool buttons, the
 * music and sound switches, and the two buttons on a chapter's opening screen.
 * They are sized in cqw, so they scale with the chapter's stage (`.stage`).
 */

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
      className={`lamp-focus flex shrink-0 items-center gap-[0.5cqw] whitespace-nowrap rounded-[0.3cqw] bg-[rgba(14,12,18,0.72)] px-[0.9cqw] py-[0.5cqw] text-[max(1.02cqw,10.5px)] text-[#efe7da] shadow-[0_0.4cqw_1.4cqw_rgba(0,0,0,0.4)] backdrop-blur-[2px] transition-colors hover:bg-[rgba(40,34,44,0.9)] hover:text-lamp-soft ${className}`}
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

/** Music and sound switches: in a chapter's top bar, and on its opening screen (framed). */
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
    <nav className="pointer-events-auto flex items-center gap-[0.6cqw]" aria-label="Sound">
      <ToolButton onClick={() => setMusicOn(!music)} label={music ? "Music on" : "Music off"} className={ring} />
      <ToolButton onClick={() => setMuted(!muted)} label={muted ? "Sound off" : "Sound on"} className={ring} />
    </nav>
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
