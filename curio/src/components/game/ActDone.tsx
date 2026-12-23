"use client";

import { useEffect, useState } from "react";
import { ACTS, actStats, CASE, rank, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { Button } from "./parts";
import Link from "next/link";
import { markFinished } from "@/review/schedule";

export default function ActDone() {
  const all = useGame((s) => s.stats);
  const actStart = useGame((s) => s.actStart);
  const stats = actStats({ stats: all, actStart });
  const begin = useGame((s) => s.begin);
  const startAct = useGame((s) => s.startAct);
  const next = CASE.next;
  // The last act closes the whole chapter: everything learned, from every act.
  const finale = !next;
  const learned = finale ? Object.values(ACTS).map((a) => ({ act: a.act, items: a.learned })) : [{ act: CASE.act, items: CASE.learned }];
  const back = useGame((s) => s.backToTitle);
  const replayAct = useGame((s) => s.replayAct);
  const act = useGame((s) => s.act);
  const startedAt = useGame((s) => s.startedAt);
  // Read the clock once, when the screen opens.
  const [minutes] = useState(() => (startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 60000)) : null));

  useEffect(() => {
    sfx.solved();
    if (finale) markFinished("footprints");
  }, [finale]);

  return (
    <div data-menu className="fade absolute inset-0 z-50 overflow-y-auto bg-[rgba(10,9,14,0.9)]">
      <div className="mx-auto flex min-h-full max-w-[78cqw] gap-[4cqw] py-[5cqh]">
        <div className="w-[30cqw] shrink-0 pt-[2cqh]">
          <p className="font-fell text-[1.6cqw] italic text-lamp">{CASE.act}</p>
          <h2 className="rise mt-[0.6cqw] font-fell text-[4.6cqw] leading-[0.98] text-[#f6eee0]">{finale ? "Case closed." : "Solved."}</h2>
          <div className="mt-[2.4cqw] flex flex-col gap-[0.4cqw] text-[max(1.15cqw,10.5px)] text-[#ddd4c4]">
            <p>
              Your rank: <span className="font-fell text-[max(1.5cqw,11px)] text-lamp-soft">{rank(stats)}</span>
            </p>
            <p>
              Hints used: {stats.hints}. Wrong guesses: {stats.wrong}.{minutes && !finale ? ` About ${minutes} min.` : ""}
            </p>
            {finale && (
              <p>
                Whole case: <span className="font-fell text-[max(1.5cqw,11px)] text-lamp-soft">{rank(all)}</span> ({all.hints} {all.hints === 1 ? "hint" : "hints"}, {all.wrong} wrong)
              </p>
            )}
          </div>
          {next && (
            <div className="mt-[3cqw] rounded-[0.3cqw] bg-white/5 p-[1.4cqw] ring-1 ring-white/10">
              <p className="font-fell text-[max(1.5cqw,11px)] text-[#f1ebdf]">{next.title}</p>
              <p className="mt-[0.4cqw] text-[max(1.05cqw,10.5px)] leading-relaxed text-[#bdb4a5]">{next.teaser}</p>
              {next.act && (
                <Button className="mt-[1.2cqw]" autoFocus onClick={() => startAct(next.act!)}>
                  Continue the case
                </Button>
              )}
            </div>
          )}
          {finale && (
            <p className="mt-[3cqw] text-[max(1.1cqw,10.5px)] leading-relaxed text-[#bdb4a5]">
              You followed Griffin from a burnt house in London to a village inn in Iping. That is the whole of “Footprints without Feet”.
            </p>
          )}
          {finale && (
            <p className="mt-[1.4cqw] text-[max(1.1cqw,10.5px)] leading-relaxed text-[#bdb4a5]">
              The case will be reopened tomorrow for a 3-minute review, and again on day 3 and day 7. That is how it stays in your memory for the exam.{" "}
              Use exam practice to write it the way an exam wants it, and keep the{" "}
              <Link href="/footprints/revise" className="text-lamp-soft underline decoration-dotted underline-offset-4">
                revision sheet
              </Link>{" "}
              for the night before.
            </p>
          )}
          <div className="mt-[2.4cqw] flex flex-wrap gap-[0.8cqw]">
            {finale && (
              <Link href="/footprints/exam" className="lamp-focus rounded-[0.35cqw] bg-lamp px-[1.5cqw] py-[0.6cqw] text-[max(1.15cqw,10.5px)] font-medium text-[#21170c] transition-colors hover:bg-lamp-soft">
                Exam practice
              </Link>
            )}
            <Button tone="quiet" onClick={() => (finale || act === 1 ? begin(true) : replayAct())}>
              {finale ? "Play the case again" : `Play Act ${act} again`}
            </Button>
            {/* Not "Play again": tapping Enter past the last line must not restart the case. */}
            <Button tone="quiet" first onClick={back}>
              Title screen
            </Button>
          </div>
        </div>

        <div className="paper rise flex-1 rounded-[0.4cqw] p-[2.4cqw] shadow-[0_1cqw_3cqw_rgba(0,0,0,0.5)]" style={{ animationDelay: "200ms" }}>
          <h3 className="font-fell text-[2.1cqw] leading-tight">What you now know</h3>
          <p className="mt-[0.3cqw] text-[max(1cqw,10.5px)] italic text-paper-ink/65">Every line here is in your NCERT chapter. Page numbers are from “Footprints without Feet”.</p>
          {learned.map((group) => (
            <section key={group.act}>
              {finale && <h4 className="mt-[1.4cqw] font-fell text-[max(1.4cqw,11px)] italic text-paper-ink/75">{group.act}</h4>}
              <ul className={`flex flex-col ${finale ? "mt-[0.6cqw] gap-[0.5cqw]" : "mt-[1.4cqw] gap-[0.9cqw]"}`}>
                {group.items.map((l) => (
                  <li key={l.text} className={`flex gap-[1cqw] leading-snug ${finale ? "text-[max(1cqw,10.5px)]" : "text-[max(1.12cqw,10.5px)]"}`}>
                    <span className="mt-[0.5cqw] h-[0.45cqw] w-[0.45cqw] shrink-0 rounded-full bg-wax" />
                    <span>
                      {l.text} <span className="whitespace-nowrap text-[max(0.9cqw,10.5px)] italic text-paper-ink/55">{l.page}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
