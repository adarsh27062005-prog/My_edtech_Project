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
  const [order, setOrder] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const add = (id: string) => {
    if (order.includes(id) || order.length >= r.order.length) return;
    sfx.select();
    setMsg(null);
    setOrder((o) => (o.includes(id) || o.length >= r.order.length ? o : [...o, id]));
  };
  const remove = (id: string) => {
    sfx.page();
    setOrder((o) => o.filter((x) => x !== id));
  };
  const n = r.order.length;
  const cols = n > 4 ? "grid-cols-5" : "grid-cols-4";
  const check = () => {
    const right = order.filter((id, i) => r.order[i] === id).length;
    if (right === n) {
      sfx.solved();
      solve();
      return;
    }
    sfx.wrong();
    wrong();
    setMsg(n > 4 ? `${r.wrong} (${right} of ${n} are in the right place.)` : r.wrong);
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const text = (id: string) => r.moments.find((m) => m.id === id)!.text;

  return (
    <div data-menu className="fade absolute inset-0 z-40 flex flex-col items-center justify-center bg-[radial-gradient(70%_70%_at_50%_50%,rgba(22,36,60,0.9),rgba(8,10,18,0.96))]" role="dialog" aria-label="Rebuild what happened">
      <div className="flex w-[78cqw] flex-col gap-[2cqw]">
        <div className="flex items-end gap-[1cqw]">
          <Portrait who="wren" toward="right" className="h-[8cqw] w-[6.5cqw] shrink-0 rounded-[0.4cqw] bg-black/25" />
          <div>
            <h2 className="font-fell text-[2.4cqw] leading-tight text-[#eaf2ff]">{r.title ?? "What happened in this room?"}</h2>
            <p className="text-[1.2cqw] text-[#c8d6ea]">{r.prompt} Choose a numbered step to take it back.</p>
          </div>
        </div>

        <ol className={`grid ${cols} gap-[1cqw] ${shake ? "shake" : ""}`}>
          {r.order.map((_, i) => {
            const id = order[i];
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={!id}
                  onClick={() => id && remove(id)}
                  className={`lamp-focus flex ${n > 4 ? "h-[7.4cqw]" : "h-[10cqw]"} w-full flex-col rounded-[0.4cqw] p-[1cqw] text-left transition-colors ${
                    id ? "paper shadow-[0_0.5cqw_1.2cqw_rgba(0,0,0,0.45)]" : "border border-dashed border-[#9fb6d6]/50 text-[#9fb6d6]"
                  }`}
                >
                  <span className={`font-fell leading-none ${n > 4 ? "text-[1.5cqw]" : "text-[2cqw]"}`}>{i + 1}</span>
                  <span className={`mt-auto leading-snug ${n > 4 ? "text-[0.98cqw]" : "text-[1.12cqw]"}`}>{id ? text(id) : i === 0 ? "First…" : i === n - 1 ? "Last…" : "Then…"}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className={`grid ${cols} gap-[1cqw]`}>
          {r.moments.map((m) => {
            const used = order.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                data-moment
                data-first={used ? undefined : true}
                onClick={(e) => {
                  add(m.id);
                  if (byKey(e)) focusSoon(order.length + 1 >= n ? "[data-finish]" : "[data-moment]:not(:disabled)");
                }}
                disabled={used}
                className={`lamp-focus rounded-[0.4cqw] bg-[rgba(170,205,255,0.1)] p-[1cqw] text-left ${n > 4 ? "text-[1cqw]" : "text-[1.15cqw]"} leading-snug text-[#eaf2ff] ring-1 ring-[#9fb6d6]/35 transition-all hover:bg-[rgba(170,205,255,0.2)] disabled:opacity-25`}
              >
                {m.text}
              </button>
            );
          })}
        </div>

        <div className="flex min-h-[3cqw] items-center justify-between gap-[2cqw]">
          <p className="text-[1.15cqw] italic text-[#ffd9a8]" aria-live="polite">
            {msg}
          </p>
          <Button finish onClick={check} disabled={order.length < r.order.length}>
            {r.replay ? "Replay it" : "Check the order"}
          </Button>
        </div>
      </div>
    </div>
  );
}
