"use client";

import { currentObjective, isLocked, useGame } from "@/game/state/store";
import { AudioSwitches, ToolButton as HudButton } from "@/components/chapter/controls";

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
