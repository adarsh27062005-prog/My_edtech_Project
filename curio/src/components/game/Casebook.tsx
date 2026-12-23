"use client";

import { useState } from "react";
import { CASE, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { Button, EvidenceCard, Portrait } from "./parts";

export default function Casebook() {
  const evidence = useGame((s) => s.evidence);
  const met = useGame((s) => s.met);
  const close = useGame((s) => s.closeModal);
  const [tab, setTab] = useState<"evidence" | "people">("evidence");
  const [picked, setPicked] = useState<string | null>(evidence[evidence.length - 1] ?? null);

  return (
    <div className="fade absolute inset-0 z-40 flex items-center justify-center bg-[rgba(8,7,11,0.78)]" onClick={close}>
      <div
        className="paper rise relative flex h-[84cqh] w-[86cqw] overflow-hidden rounded-[0.5cqw] shadow-[0_1.5cqw_4cqw_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        data-menu
        aria-label="Casebook"
      >
        {/* The notebook's spine. */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[2cqw] -translate-x-1/2 bg-[linear-gradient(90deg,rgba(60,45,30,0)_0%,rgba(60,45,30,0.22)_50%,rgba(60,45,30,0)_100%)]" />

        <section className="flex w-1/2 flex-col p-[2.2cqw] pr-[2.6cqw]">
          <div className="flex items-baseline justify-between">
            <h2 className="font-fell text-[2.4cqw] leading-none">Casebook</h2>
            <div className="flex gap-[0.4cqw] text-[max(1.05cqw,10.5px)]" role="tablist">
              {(["evidence", "people"] as const).map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => {
                    sfx.page();
                    setTab(t);
                  }}
                  className={`lamp-focus rounded-[0.25cqw] px-[0.7cqw] py-[0.15cqw] capitalize ${tab === t ? "bg-paper-ink text-paper" : "text-paper-ink/70 hover:bg-paper-ink/10"}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {tab === "evidence" ? (
            evidence.length ? (
              <div className="mt-[1.4cqw] grid grid-cols-3 gap-[1cqw] overflow-y-auto pb-[1cqw]">
                {evidence.map((id) => (
                  <button
                    key={id}
                    onClick={() => {
                      sfx.select();
                      setPicked(id);
                    }}
                    className={`lamp-focus text-left transition-transform hover:-translate-y-[0.2cqw] ${picked === id ? "-translate-y-[0.2cqw] rounded-[3px] ring-2 ring-wax" : ""}`}
                  >
                    <EvidenceCard id={id} size="sm" showSummary={false} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-[2cqw] text-[max(1.2cqw,10.5px)] italic text-paper-ink/70">No evidence yet. Talk to people and look around; what you find is kept here.</p>
            )
          ) : (
            <ul className="mt-[1.4cqw] flex flex-col gap-[0.8cqw] overflow-y-auto">
              {Object.values(CASE.characters)
                .filter((c) => c.id === "wren" || met.includes(c.id))
                .map((c) => (
                  <li key={c.id} className="flex items-center gap-[1cqw]">
                    <Portrait who={c.id} toward="right" className="h-[6cqw] w-[5cqw] rounded-[0.3cqw] bg-paper-ink/15" />
                    <div>
                      <div className="font-fell text-[max(1.45cqw,11px)] leading-tight">{c.name}</div>
                      <div className="text-[max(1cqw,10.5px)] text-paper-ink/75">{c.role}</div>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </section>

        <section className="flex w-1/2 flex-col p-[2.2cqw] pl-[2.6cqw]">
          {tab === "evidence" && picked ? (
            <EvidenceCard key={picked} id={picked} size="lg" className="rise !shadow-none !bg-transparent !p-0" />
          ) : (
            <div className="flex h-full flex-col justify-center">
              <p className="font-fell text-[1.8cqw] italic text-paper-ink/70">“{CASE.act}”</p>
              <p className="mt-[0.8cqw] text-[max(1.1cqw,10.5px)] text-paper-ink/70">{CASE.source}.</p>
            </div>
          )}
          <div className="mt-auto flex justify-end pt-[1cqw]">
            <Button tone="paper" onClick={close} autoFocus>
              Close casebook
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
