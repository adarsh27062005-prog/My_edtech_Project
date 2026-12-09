"use client";

import { useEffect, useState } from "react";
import { CASE, rank, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { Button } from "./parts";

export default function ActDone() {
  const stats = useGame((s) => s.stats);
  const begin = useGame((s) => s.begin);
  const back = useGame((s) => s.backToTitle);
  const startedAt = useGame((s) => s.startedAt);
  // Read the clock once, when the screen opens.
  const [minutes] = useState(() => (startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 60000)) : null));

  useEffect(() => {
    sfx.solved();
  }, []);

  return (
    <div className="fade absolute inset-0 z-50 overflow-y-auto bg-[rgba(10,9,14,0.9)]">
      <div className="mx-auto flex min-h-full max-w-[78cqw] gap-[4cqw] py-[5cqh]">
        <div className="w-[30cqw] shrink-0 pt-[2cqh]">
          <p className="font-fell text-[1.6cqw] italic text-lamp">{CASE.act}</p>
          <h2 className="rise mt-[0.6cqw] font-fell text-[4.6cqw] leading-[0.98] text-[#f6eee0]">Solved.</h2>
          <div className="mt-[2.4cqw] flex flex-col gap-[0.4cqw] text-[1.15cqw] text-[#ddd4c4]">
            <p>
              Your rank: <span className="font-fell text-[1.5cqw] text-lamp-soft">{rank(stats)}</span>
            </p>
            <p>
              Hints used: {stats.hints}. Wrong guesses: {stats.wrong}.{minutes ? ` About ${minutes} min.` : ""}
            </p>
          </div>
          <div className="mt-[3cqw] rounded-[0.3cqw] bg-white/5 p-[1.4cqw] ring-1 ring-white/10">
            <p className="font-fell text-[1.5cqw] text-[#f1ebdf]">Next: The Trail to London</p>
            <p className="mt-[0.4cqw] text-[1.05cqw] leading-relaxed text-[#bdb4a5]">
              Follow him back to where it began: a theatre shop in Drury Lane, a night in a London store, two boys and a line of muddy footprints.
            </p>
          </div>
          <div className="mt-[2.4cqw] flex gap-[0.8cqw]">
            <Button tone="quiet" onClick={() => begin(true)}>
              Play Act 1 again
            </Button>
            <Button tone="quiet" onClick={back}>
              Title screen
            </Button>
          </div>
        </div>

        <div className="paper rise flex-1 rounded-[0.4cqw] p-[2.4cqw] shadow-[0_1cqw_3cqw_rgba(0,0,0,0.5)]" style={{ animationDelay: "200ms" }}>
          <h3 className="font-fell text-[2.1cqw] leading-tight">What you now know</h3>
          <p className="mt-[0.3cqw] text-[1cqw] italic text-paper-ink/65">Every line here is in your NCERT chapter. Page numbers are from “Footprints without Feet”.</p>
          <ul className="mt-[1.4cqw] flex flex-col gap-[0.9cqw]">
            {CASE.learned.map((l) => (
              <li key={l.text} className="flex gap-[1cqw] text-[1.12cqw] leading-snug">
                <span className="mt-[0.55cqw] h-[0.45cqw] w-[0.45cqw] shrink-0 rounded-full bg-wax" />
                <span>
                  {l.text} <span className="whitespace-nowrap text-[0.9cqw] italic text-paper-ink/55">{l.page}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
