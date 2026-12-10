"use client";

import { useEffect, useState } from "react";
import { currentObjective, isLocked, useGame } from "@/game/state/store";
import { isMuted, onMuteChange, setMuted } from "@/game/audio/sound";
import { isMusicOn, onMusicChange, setMusicOn } from "@/game/audio/music";
import { getVoiceStyle, hasNaturalVoices, onVoiceStyleChange, setVoiceStyle } from "@/game/audio/voice";

export default function Hud() {
  const state = useGame();
  const objective = currentObjective(state);
  const locked = isLocked(state);
  const boardOpen = state.flags.includes("board-unlocked") && !state.flags.includes("board-solved");

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-[1.4cqw]">
      {objective ? (
        <div
          className={`fade max-w-[40cqw] rounded-[0.3cqw] bg-[rgba(14,12,18,0.72)] px-[1.1cqw] py-[0.7cqw] shadow-[0_0.4cqw_1.4cqw_rgba(0,0,0,0.4)] backdrop-blur-[2px] transition-opacity ${locked ? "opacity-0" : "opacity-100"}`}
          key={objective.id}
        >
          <div className="font-fell text-[1.05cqw] italic text-lamp">Your lead</div>
          <div className="text-[1.12cqw] leading-snug text-[#efe7da]">{objective.text}</div>
        </div>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-[0.6cqw]">
        {/* Case tools step aside while someone is talking; the sound switches never do. */}
        <nav
          className={`flex items-center gap-[0.6cqw] transition-opacity ${locked ? "invisible opacity-0" : "pointer-events-auto opacity-100"}`}
          aria-label="Case tools"
        >
          <HudButton onClick={() => state.openModal("casebook")} label="Casebook" sub={`${state.evidence.length}`} keyHint="C" disabled={locked} />
          {boardOpen && (
            <HudButton
              onClick={() => state.openModal("board")}
              label="Deduction board"
              keyHint="B"
              disabled={locked}
              className={state.boardFresh ? "pulse-lamp ring-1 ring-lamp" : ""}
            />
          )}
          <HudButton onClick={() => state.hint()} label="Ask Wren" keyHint="H" disabled={locked} />
        </nav>
        <AudioSwitches />
      </div>
    </div>
  );
}

/** Voices, music and sound switches: in the top bar throughout the case, and on the title screen. */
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
        <HudButton
          onClick={() => setVoiceStyle(voice === "natural" ? "classic" : "natural")}
          label={voice === "natural" ? "Voices: new" : "Voices: old"}
          disabled={false}
          className={ring}
        />
      )}
      <HudButton onClick={() => setMusicOn(!music)} label={music ? "Music on" : "Music off"} disabled={false} className={ring} />
      <HudButton onClick={() => setMuted(!muted)} label={muted ? "Sound off" : "Sound on"} disabled={false} className={ring} />
    </nav>
  );
}

function HudButton({
  onClick,
  label,
  sub,
  keyHint,
  disabled,
  className = "",
}: {
  onClick: () => void;
  label: string;
  sub?: string;
  keyHint?: string;
  disabled: boolean;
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
