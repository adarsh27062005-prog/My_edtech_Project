"use client";

import { isLocked, spotHasNews, useGame } from "@/game/state/store";
import { Keycap, useHasKeyboard } from "@/components/chapter/Keycap";
import { onWorld } from "@/components/chapter/onWorld";

/**
 * The person, object or door the player is standing next to, named above it: press E, or tap
 * the prompt, to use it. Walking close is enough; nobody has to hunt with the mouse.
 */
export default function NearPrompt() {
  const near = useGame((s) => s.near);
  const locked = useGame(isLocked);
  const keyboard = useHasKeyboard();
  // Looked at already, and nothing new there now: say so, so nobody walks back for nothing.
  const done = useGame((s) => {
    if (!s.near?.spot || !s.examined.includes(s.near.spot)) return false;
    const [loc, spot] = s.near.spot.split(":");
    return !spotHasNews(loc, spot, s);
  });
  if (!near || locked) return null;
  return (
    <div className="pointer-events-none absolute z-20" style={{ ...onWorld(near.x, near.y), transform: "translate(-50%, -100%)" }}>
      <button
        type="button"
        key={near.label}
        onClick={() => near.use()}
        className="rise lamp-focus pointer-events-auto mb-[0.6cqw] flex items-center gap-[0.6cqw] whitespace-nowrap rounded-[0.35cqw] bg-[rgba(14,12,18,0.88)] py-[0.4cqw] pl-[0.45cqw] pr-[0.9cqw] text-[max(1.1cqw,10.5px)] text-[#f1ebdf] shadow-[0_0.3cqw_1.2cqw_rgba(0,0,0,0.55)] ring-1 ring-lamp/50 hover:ring-lamp"
      >
        {keyboard ? <Keycap>E</Keycap> : <span className="rounded-[0.25cqw] bg-lamp px-[0.45cqw] py-[0.1cqw] text-[max(0.9cqw,10.5px)] font-semibold text-[#21170c]">Tap</span>}
        <span className={done ? "text-[#bdb3a3]" : ""}>{near.label}</span>
        {done && (
          <span className="text-[max(0.95cqw,10.5px)] text-[#9fc79a]" title="Already looked at">
            ✓ seen
          </span>
        )}
      </button>
    </div>
  );
}
