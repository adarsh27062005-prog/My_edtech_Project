"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { chosen, today } from "@/study/daily";
import { days, streak } from "@/study/days";

const noop = () => () => {};
const read = () => {
  const f = today();
  return JSON.stringify({ done: f?.results.length ?? 0, of: f?.picks.length ?? 5, knows: chosen().length, run: streak(days()).now });
};

/** Above the chapters: today's five questions, and the way to the progress page. */
export default function TodayStrip() {
  // Read once in the browser; the server leaves the space empty.
  const raw = useSyncExternalStore(noop, read, () => "");
  const s = raw ? (JSON.parse(raw) as { done: number; of: number; knows: number; run: number }) : null;
  const finished = !!s && s.done >= s.of;
  return (
    <aside aria-label="Today" className="mt-8 flex min-h-[5.5rem] flex-wrap items-center gap-x-8 gap-y-3 rounded-md border-l-4 border-[#e3a048] bg-[#16223a] px-5 py-4 sm:px-7">
      {s && (
        <>
          <div className="min-w-0 flex-[1_1_18rem]">
            <h2 className="text-lg font-semibold text-[#f6efe1]">{finished ? "Today’s five: done" : "Today’s five"}</h2>
            <p className="leading-relaxed text-[#cfc7b9]">
              {finished ? "Five new ones tomorrow." : s.done ? `${s.done} of ${s.of} answered.` : s.knows ? "Five quick questions from the chapters you know, shaky ones first." : "Five quick questions a day, once you know a chapter."}
              {s.run > 1 && ` ${s.run} days in a row.`}
            </p>
          </div>
          {!finished && (
            <Link href="/today" transitionTypes={["step-in"]} className={s.knows ? "rounded bg-[#e3a048] px-5 py-2.5 font-semibold text-[#1c1408] hover:bg-[#f3c98a]" : "py-2 underline decoration-dotted underline-offset-4"}>
              {s.done ? "Carry on" : s.knows ? "Answer them" : "See how it works"}
            </Link>
          )}
          <Link href="/progress" transitionTypes={["step-in"]} className="py-2 underline decoration-dotted underline-offset-4">
            My progress
          </Link>
        </>
      )}
    </aside>
  );
}
