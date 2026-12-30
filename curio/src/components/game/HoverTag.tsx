"use client";

import WorldSign from "@/components/chapter/WorldSign";
import { isLocked, useGame } from "@/game/state/store";

const verbs = { look: "Look", talk: "Talk", go: "Go", hint: "Hint" } as const;

export default function HoverTag() {
  const hover = useGame((s) => s.hover);
  const locked = useGame(isLocked);
  const near = useGame((s) => s.near);
  // The prompt already names it.
  if (!hover || locked || hover.label === near?.label) return null;
  return (
    <WorldSign x={hover.x} y={hover.y} side={hover.x > 72 ? "left" : "right"}>
      <div className="mx-[1.3cqw] mb-[0.6cqw] shrink-0 whitespace-nowrap rounded-[0.25cqw] bg-[rgba(14,12,18,0.86)] px-[0.7cqw] py-[0.3cqw] text-[max(1.02cqw,10.5px)] text-[#f1ebdf] shadow-[0_0.3cqw_1cqw_rgba(0,0,0,0.5)]">
        <span className="mr-[0.5cqw] text-[max(0.9cqw,10.5px)] text-lamp">{verbs[hover.kind]}</span>
        {hover.label}
      </div>
    </WorldSign>
  );
}
