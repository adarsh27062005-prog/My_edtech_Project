"use client";

import { onWorld } from "@/components/chapter/onWorld";
import { isLocked, useGame } from "@/game/state/store";

const verbs = { look: "Look", talk: "Talk", go: "Go", hint: "Hint" } as const;

export default function HoverTag() {
  const hover = useGame((s) => s.hover);
  const locked = useGame(isLocked);
  const near = useGame((s) => s.near);
  // The prompt already names it.
  if (!hover || locked || hover.label === near?.label) return null;
  const flipX = hover.x > 72;
  return (
    <div
      className="pointer-events-none absolute z-20 whitespace-nowrap rounded-[0.25cqw] bg-[rgba(14,12,18,0.86)] px-[0.7cqw] py-[0.3cqw] text-[max(1.02cqw,10.5px)] text-[#f1ebdf] shadow-[0_0.3cqw_1cqw_rgba(0,0,0,0.5)]"
      style={{
        ...onWorld(hover.x, hover.y),
        transform: `translate(${flipX ? "calc(-100% - 1.2cqw)" : "1.4cqw"}, -130%)`,
      }}
    >
      <span className="mr-[0.5cqw] text-[max(0.9cqw,10.5px)] text-lamp">{verbs[hover.kind]}</span>
      {hover.label}
    </div>
  );
}
