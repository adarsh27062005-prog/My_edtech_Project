"use client";

import { CASE } from "@/game/state/store";
import { Keycap, useHasKeyboard } from "@/components/chapter/Keycap";

/** The instruction while following footprints; the prints themselves live in the scene. */
export default function TrailPrompt() {
  const keyboard = useHasKeyboard();
  if (!CASE.trail) return null;
  return (
    <div className="fade pointer-events-none absolute inset-x-0 top-[3cqh] z-30 flex justify-center" aria-live="polite">
      <p className="flex items-center gap-[0.8cqw] rounded-[0.3cqw] bg-[rgba(14,12,16,0.78)] px-[1.6cqw] py-[0.7cqw] font-fell text-[max(1.5cqw,11px)] text-[#f1ebdf] ring-1 ring-white/10">
        {CASE.trail.prompt}
        {keyboard && <Keycap>E</Keycap>}
      </p>
    </div>
  );
}
