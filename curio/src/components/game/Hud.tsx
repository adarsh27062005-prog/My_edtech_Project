"use client";

import { useEffect, useRef, useState } from "react";
import { CASE, currentObjective, isLocked, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { useBook } from "./useBook";
import { BookButton } from "./BookIcon";
import { LogButton } from "@/components/chapter/StoryLog";
import { AudioSwitches, ToolButton as HudButton } from "@/components/chapter/controls";

export default function Hud() {
  const state = useGame();
  const objective = currentObjective(state);
  const locked = isLocked(state);
  const boardOpen = state.flags.includes("board-unlocked") && !state.flags.includes("board-solved");
  // While gathering cards for the board: how many are in, out of how many.
  const gathering = !!CASE.board && !!objective?.when.notFlags?.includes("board-unlocked");
  const needs = gathering ? CASE.boardNeeds.map((n) => state.evidence.includes(n.evidence)) : [];
  const fresh = useNewLead(objective?.id);
  const book = useBook();

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-[1.4cqw]">
      {objective ? (
        <div
          className={`fade max-w-[40cqw] rounded-[0.3cqw] bg-[rgba(14,12,18,0.72)] px-[1.1cqw] py-[0.7cqw] shadow-[0_0.4cqw_1.4cqw_rgba(0,0,0,0.4)] backdrop-blur-[2px] transition-opacity ${locked ? "opacity-0" : "opacity-100"}`}
          key={objective.id}
          style={fresh ? { boxShadow: "0 0 0 1px rgba(241,184,90,0.7), 0 0.4cqw 1.4cqw rgba(0,0,0,0.4)" } : undefined}
        >
          <div className={`font-fell text-[1.05cqw] italic text-lamp ${fresh ? "pulse-text" : ""}`}>{fresh ? "New lead" : "Your lead"}</div>
          <div className="text-[1.12cqw] leading-snug text-[#efe7da]">{objective.text}</div>
          {gathering && (
            <div className="mt-[0.55cqw] flex items-center gap-[0.6cqw] text-[0.98cqw] text-[#cfc6b6]">
              <span className="flex gap-[0.3cqw]" aria-hidden>
                {needs.map((have, i) => (
                  <span
                    key={i}
                    className={`h-[0.75cqw] w-[0.75cqw] rotate-45 rounded-[0.12cqw] transition-colors duration-500 ${have ? "bg-lamp shadow-[0_0_0.6cqw_rgba(241,184,90,0.7)]" : "border border-[#cfc6b6]/50"}`}
                  />
                ))}
              </span>
              Clues for the board: {needs.filter(Boolean).length} of {needs.length}
            </div>
          )}
        </div>
      ) : (
        <span />
      )}
      <div className="flex flex-col items-end gap-[0.9cqw]">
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
          <HudButton onClick={lookClosely} label="Look closely" keyHint="Q" disabled={locked} className={state.keen ? "ring-1 ring-lamp" : ""} />
          <HudButton onClick={() => state.hint()} label="Ask Wren" keyHint="H" disabled={locked} />
          <HudButton onClick={() => state.openModal("controls")} label="Controls" keyHint="?" disabled={locked} />
        </nav>
        <AudioSwitches />
        </div>
        {/* The chapter's book, under the sound switches. */}
        <div className={`flex items-center gap-[0.6cqw] transition-opacity ${locked ? "invisible opacity-0" : "pointer-events-auto opacity-100"}`}>
          <LogButton onOpen={() => state.openModal("log")} disabled={locked} />
          <BookButton fresh={book.fresh.length} onOpen={() => state.openModal("book")} disabled={locked} />
        </div>
      </div>
    </div>
  );
}

/** One press on the button is a good long look; the Q key works as long as it is held. */
function lookClosely() {
  useGame.setState({ keen: true });
  setTimeout(() => useGame.setState({ keen: false }), 5000);
}

/** True for a few seconds after the lead changes (not when the chapter first opens), with a soft chime. */
function useNewLead(id: string | undefined) {
  const last = useRef(id);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (id === last.current) return;
    const had = last.current;
    last.current = id;
    if (!had || !id) return;
    sfx.lead();
    setFresh(true);
    const t = setTimeout(() => setFresh(false), 5000);
    return () => clearTimeout(t);
  }, [id]);
  return fresh;
}
