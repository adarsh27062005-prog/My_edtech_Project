"use client";

import { useEffect, useState } from "react";
import { isMuted, onMuteChange, setMuted } from "@/game/audio/sound";
import { isMusicOn, onMusicChange, setMusicOn } from "@/game/audio/music";
import { getVoiceStyle, hasNaturalVoices, onVoiceStyleChange, setVoiceStyle } from "@/game/audio/voice";

/**
 * Controls every chapter shares, whatever its framework: the small tool buttons, the
 * voices/music/sound switches, and the two buttons on a chapter's opening screen.
 * They are sized in cqw, so they scale with the chapter's stage (`.stage`).
 */

export function ToolButton({
  onClick,
  label,
  sub,
  keyHint,
  disabled = false,
  className = "",
}: {
  onClick: () => void;
  label: string;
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
      className={`lamp-focus flex items-center gap-[0.5cqw] rounded-[0.3cqw] bg-[rgba(14,12,18,0.72)] px-[0.9cqw] py-[0.5cqw] text-[1.02cqw] text-[#efe7da] shadow-[0_0.4cqw_1.4cqw_rgba(0,0,0,0.4)] backdrop-blur-[2px] transition-colors hover:bg-[rgba(40,34,44,0.9)] hover:text-lamp-soft ${className}`}
    >
      {label}
      {sub !== undefined && <span className="rounded-full bg-lamp px-[0.45cqw] text-[0.85cqw] font-semibold text-[#21170c] tabular-nums">{sub}</span>}
    </button>
  );
}

/** Voices, music and sound switches: in a chapter's top bar, and on its opening screen (framed). */
export function AudioSwitches({ voices = true, framed = false }: { voices?: boolean; framed?: boolean }) {
  const ring = framed ? "ring-1 ring-white/20" : "";
  const [muted, setM] = useState(isMuted());
  const [voice, setV] = useState(getVoiceStyle());
  const [music, setMu] = useState(isMusicOn());
  useEffect(() => {
    const off = onMuteChange(setM);
    const offV = onVoiceStyleChange(setV);
    const offM = onMusicChange(setMu);
    return () => {
      off();
      offV();
      offM();
    };
  }, []);
  return (
    <nav className="pointer-events-auto flex items-center gap-[0.6cqw]" aria-label="Sound">
      {voices && hasNaturalVoices && (
        <ToolButton
          onClick={() => setVoiceStyle(voice === "natural" ? "classic" : "natural")}
          label={voice === "natural" ? "Voices: new" : "Voices: old"}
          className={ring}
        />
      )}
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
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: "lamp" | "quiet";
  disabled?: boolean;
}) {
  const look = tone === "lamp" ? "bg-lamp text-[#21170c] hover:bg-lamp-soft" : "bg-white/8 text-[#ece4d6] hover:bg-white/15 ring-1 ring-white/15";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`lamp-focus rounded-[0.35cqw] px-[1.5cqw] py-[0.6cqw] text-[1.15cqw] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${look}`}
    >
      {children}
    </button>
  );
}
