"use client";

import { useState } from "react";
import { CASE, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { Button, Portrait } from "./parts";
import { byKey, focusSoon } from "@/components/chapter/MenuKeys";

export default function Reenactment() {
  const r = CASE.reenactment!;
  const wrong = useGame((s) => s.wrong);
  const solve = useGame((s) => s.solveReenactment);
  const n = r.order.length;
  const [slots, setSlots] = useState<(string | null)[]>(() => r.order.map(() => null));
  /** A placed card that has been picked up, by its slot. */
  const [held, setHeld] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const full = slots.every(Boolean);

  const add = (id: string) => {
    const at = held !== null && !slots[held] ? held : slots.indexOf(null);
    if (at < 0 || slots.includes(id)) return;
    sfx.select();
    setMsg(null);
    setSlots(slots.map((x, i) => (i === at ? id : x)));
  };
  /** Pick a placed card up, put it down in another place, or click it twice to take it off. */
  const tap = (i: number) => {
    if (held === null) {
      if (!slots[i]) return;
      sfx.select();
      setHeld(i);
      return;
    }
    setMsg(null);
    if (held === i) {
      sfx.page();
      setSlots(slots.map((x, k) => (k === i ? null : x)));
    } else {
      sfx.pin();
      const next = [...slots];
      const card = next[held];
      if (next[i]) {
        // Into a place that is taken: the cards between move up by one.
        next.splice(held, 1);
        next.splice(i, 0, card);
      } else {
        next[held] = null;
        next[i] = card;
      }
      setSlots(next);
    }
    setHeld(null);
  };
  const cols = n > 4 ? "grid-cols-5" : "grid-cols-4";
  const check = () => {
    setHeld(null);
    const right = slots.filter((id, i) => r.order[i] === id).length;
    if (right === n) {
      sfx.solved();
      solve();
      return;
    }
    sfx.wrong();
    wrong();
    // The first pair that is the wrong way round, and why.
    const at = (id: string) => slots.indexOf(id);
    const pair = r.order.findIndex((id, i) => i < n - 1 && at(id) > at(r.order[i + 1]));
    const why = r.clues?.[r.order[pair]] ?? r.wrong;
    setMsg(n > 4 ? `${why} (${right} of ${n} are in the right place.)` : why);
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const text = (id: string) => r.moments.find((m) => m.id === id)!.text;

  return (
    <div data-menu className="fade absolute inset-0 z-40 flex flex-col items-center justify-center bg-[radial-gradient(70%_70%_at_50%_50%,rgba(22,36,60,0.9),rgba(8,10,18,0.96))]" role="dialog" aria-label="Rebuild what happened">
      <div className="flex w-[78cqw] flex-col gap-[1.8cqw]">
        <div className="flex items-end gap-[1cqw]">
          <Portrait who="wren" toward="right" className="h-[8cqw] w-[6.5cqw] shrink-0 rounded-[0.4cqw] bg-black/25" />
          <div>
            <h2 className="font-fell text-[2.4cqw] leading-tight text-[#eaf2ff]">{r.title ?? "What happened in this room?"}</h2>
            <p className="text-[max(1.2cqw,10.5px)] text-[#c8d6ea]">
              {r.prompt} {held === null ? "To move a card, choose it, then choose its new place." : "Now choose its new place. Or choose it again to take it off."}
            </p>
          </div>
        </div>

        <ol className={`grid ${cols} gap-[1cqw] ${shake ? "shake" : ""}`}>
          {slots.map((id, i) => (
            <li key={i}>
              <button
                type="button"
                data-slot={i}
                disabled={!id && held === null}
                aria-pressed={held === i}
                aria-label={`Place ${i + 1}: ${id ? text(id) : "empty"}`}
                onClick={() => tap(i)}
                className={`lamp-focus flex ${n > 4 ? "h-[7.4cqw]" : "h-[10cqw]"} w-full flex-col rounded-[0.4cqw] p-[1cqw] text-left transition-[transform,box-shadow] ${
                  id ? "paper shadow-[0_0.5cqw_1.2cqw_rgba(0,0,0,0.45)]" : "border border-dashed border-[#9fb6d6]/50 text-[#9fb6d6]"
                } ${held === i ? "-translate-y-[0.5cqw] ring-2 ring-lamp" : held !== null ? "hover:ring-2 hover:ring-lamp/60" : ""}`}
              >
                <span className={`font-fell leading-none ${n > 4 ? "text-[max(1.5cqw,11px)]" : "text-[2cqw]"}`}>{i + 1}</span>
                <span className={`mt-auto leading-snug ${n > 4 ? "text-[max(0.98cqw,10.5px)]" : "text-[max(1.12cqw,10.5px)]"}`}>{id ? text(id) : i === 0 ? "First…" : i === n - 1 ? "Last…" : "Then…"}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className={`grid ${cols} gap-[1cqw] ${full ? "invisible" : ""}`}>
          {r.moments.map((m) => {
            const used = slots.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                data-moment
                data-first={used ? undefined : true}
                onClick={(e) => {
                  add(m.id);
                  if (byKey(e)) focusSoon(slots.filter(Boolean).length + 1 >= n ? "[data-finish]" : "[data-moment]:not(:disabled)");
                }}
                disabled={used}
                className={`lamp-focus rounded-[0.4cqw] bg-[rgba(170,205,255,0.1)] p-[1cqw] text-left ${n > 4 ? "text-[max(1cqw,10.5px)]" : "text-[max(1.15cqw,10.5px)]"} leading-snug text-[#eaf2ff] ring-1 ring-[#9fb6d6]/35 transition-all hover:bg-[rgba(170,205,255,0.2)] disabled:opacity-25`}
              >
                {m.text}
              </button>
            );
          })}
        </div>

        <div className="flex min-h-[3cqw] items-center justify-between gap-[2cqw]">
          <p className="text-[max(1.15cqw,10.5px)] italic text-[#ffd9a8]" aria-live="polite">
            {msg}
          </p>
          <Button finish onClick={check} disabled={!full} className="shrink-0">
            {r.replay ? "Replay it" : "Check the order"}
          </Button>
        </div>
      </div>
    </div>
  );
}
