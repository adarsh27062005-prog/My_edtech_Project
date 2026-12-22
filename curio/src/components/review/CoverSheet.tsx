"use client";

import { useEffect, useRef, useState } from "react";
import PrintButton from "./PrintButton";

/**
 * A revision sheet that can hide its answers. With them covered, the student says each one first and then taps to
 * check, which teaches more than reading the page again. Whatever is wrapped in <Say> can be covered.
 */
export default function CoverSheet({ nav, children }: { nav: React.ReactNode; children: React.ReactNode }) {
  const [covered, setCovered] = useState(false);
  const [left, setLeft] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const spots = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-say]") ?? [])];

  useEffect(() => {
    for (const el of spots()) {
      el.removeAttribute("data-open");
      if (covered) {
        el.setAttribute("role", "button");
        el.setAttribute("aria-label", "Covered. Show the answer");
        el.tabIndex = 0;
      } else {
        el.removeAttribute("role");
        el.removeAttribute("aria-label");
        el.removeAttribute("tabindex");
      }
    }
  }, [covered]);

  const open = (t: EventTarget) => {
    const el = (t as HTMLElement).closest<HTMLElement>("[data-say]");
    if (!covered || !el || el.hasAttribute("data-open")) return false;
    el.setAttribute("data-open", "");
    el.removeAttribute("aria-label");
    el.removeAttribute("role");
    setLeft(spots().filter((x) => !x.hasAttribute("data-open")).length);
    return true;
  };
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-5 text-sm print:hidden">
        {nav}
        <PrintButton />
      </div>
      <div className="sticky top-3 z-10 mb-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded bg-[#231d18] px-4 py-2.5 text-[#f4efe6] print:hidden">
        <p className="leading-snug">{covered ? (left ? `Say it, then tap to check. ${left} still covered.` : "All open. Cover them and go again.") : "Read it once. Then cover the answers and test yourself."}</p>
        <button
          type="button"
          aria-pressed={covered}
          onClick={() => {
            const all = covered && !left;
            if (all) spots().forEach((el) => el.removeAttribute("data-open"));
            setLeft(spots().length);
            if (!all) setCovered(!covered);
          }}
          className="rounded bg-[#e3a048] px-4 py-2 font-semibold text-[#1c1408] hover:bg-[#f3c98a]"
        >
          {!covered ? "Cover the answers" : left ? "Uncover everything" : "Cover again"}
        </button>
      </div>
      <div
        ref={root}
        data-covered={covered || undefined}
        onClick={(e) => open(e.target)}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && open(e.target)) e.preventDefault();
        }}
      >
        {children}
      </div>
    </>
  );
}
