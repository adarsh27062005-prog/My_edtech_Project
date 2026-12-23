"use client";

import { useEffect } from "react";
import { useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { Button, EvidenceCard } from "./parts";

export default function EvidenceReveal({ id }: { id: string }) {
  const close = useGame((s) => s.closeReveal);
  const count = useGame((s) => s.evidence.length);

  useEffect(() => {
    sfx.reveal();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        e.preventDefault();
        if (e.repeat) return;
        sfx.page();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div data-own-keys className="fade absolute inset-0 z-50 flex items-center justify-center bg-[radial-gradient(60%_60%_at_50%_50%,rgba(20,16,24,0.55),rgba(10,8,14,0.88))]">
      <div className="flex flex-col items-center gap-[1.6cqw]">
        <p className="rise font-fell text-[1.6cqw] italic text-lamp-soft">New evidence</p>
        <EvidenceCard id={id} size="lg" className="card-in w-[36cqw] rotate-[-1deg]" />
        <div className="rise flex items-center gap-[1.2cqw]" style={{ animationDelay: "500ms" }}>
          <Button
            autoFocus
            onClick={() => {
              sfx.page();
              close();
            }}
          >
            Add to casebook
          </Button>
          <span className="text-[max(1cqw,10.5px)] text-frost">
            {count} {count === 1 ? "card" : "cards"} collected
          </span>
        </div>
      </div>
    </div>
  );
}
