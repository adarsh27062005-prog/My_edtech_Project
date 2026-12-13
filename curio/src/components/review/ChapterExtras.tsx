"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { status, type Chapter } from "@/review/schedule";

const noop = () => () => {};

/** Under a chapter card on the library page: the cold case when it's due, the revision sheet and the exam practice. */
export default function ChapterExtras({ chapter }: { chapter: Chapter }) {
  // Read once in the browser; the server renders nothing here.
  const st = useSyncExternalStore(noop, () => JSON.stringify(status(chapter)), () => "null");
  const s = JSON.parse(st) as ReturnType<typeof status> | null;
  if (!s) return null;
  const quiet = "text-[#b9b0a2] underline decoration-dotted underline-offset-4 hover:text-[#ece4d6]";
  const exam = (
    <Link transitionTypes={["step-in"]} href={`/${chapter}/exam`} className={quiet}>
      Exam practice
    </Link>
  );
  if (s.kind === "not-finished") return <div className="mt-3 px-1 text-sm">{exam}</div>;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-sm">
      {s.kind === "due" ? (
        <Link transitionTypes={["step-in"]} href={`/${chapter}/review`} className="rounded bg-[#e3a048] px-4 py-2 font-semibold text-[#21170c] hover:bg-[#f3c98a]">
          {{ footprints: "The case is reopened", heist: "Nani's refresher", mela: "Bua's bench test" }[chapter]}: 3-minute review
        </Link>
      ) : (
        <span className="text-[#b9b0a2]">
          Next review in {s.days} {s.days === 1 ? "day" : "days"}.{" "}
          <Link transitionTypes={["step-in"]} href={`/${chapter}/review`} className="underline decoration-dotted underline-offset-4 hover:text-[#ece4d6]">
            Practise now
          </Link>
        </span>
      )}
      <Link transitionTypes={["step-in"]} href={`/${chapter}/revise`} className={quiet}>
        Revision sheet
      </Link>
      {exam}
    </div>
  );
}
