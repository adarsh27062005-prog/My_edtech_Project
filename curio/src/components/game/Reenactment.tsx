"use client";

import { useState } from "react";
import { CASE, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { Button, Portrait } from "./parts";

export default function Reenactment() {
  const r = CASE.reenactment;
  const wrong = useGame((s) => s.wrong);
  const solve = useGame((s) => s.solveReenactment);
  const [order, setOrder] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const add = (id: string) => {
    if (order.includes(id) || order.length >= r.order.length) return;
    sfx.select();
    setMsg(null);
    setOrder([...order, id]);
  };
  const remove = (id: string) => {
    sfx.page();
    setOrder(order.filter((x) => x !== id));
  };
  const check = () => {
    if (order.every((id, i) => r.order[i] === id)) {
      sfx.solved();
      solve();
      return;
    }
    sfx.wrong();
    wrong();
    setMsg(r.wrong);
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const text = (id: string) => r.moments.find((m) => m.id === id)!.text;

  return (
    <div className="fade absolute inset-0 z-40 flex flex-col items-center justify-center bg-[radial-gradient(70%_70%_at_50%_50%,rgba(22,36,60,0.9),rgba(8,10,18,0.96))]" role="dialog" aria-label="Rebuild what happened">
      <div className="flex w-[78cqw] flex-col gap-[2cqw]">
        <div className="flex items-end gap-[1cqw]">
          <Portrait who="wren" toward="right" className="h-[8cqw] w-[6.5cqw] shrink-0 rounded-[0.4cqw] bg-black/25" />
          <div>
            <h2 className="font-fell text-[2.4cqw] leading-tight text-[#eaf2ff]">What happened in this room?</h2>
            <p className="text-[1.2cqw] text-[#c8d6ea]">{r.prompt} Click a numbered step to take it back.</p>
          </div>
        </div>

        <ol className={`grid grid-cols-4 gap-[1cqw] ${shake ? "shake" : ""}`}>
          {r.order.map((_, i) => {
            const id = order[i];
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={!id}
                  onClick={() => id && remove(id)}
                  className={`lamp-focus flex h-[10cqw] w-full flex-col rounded-[0.4cqw] p-[1cqw] text-left transition-colors ${
                    id ? "paper shadow-[0_0.5cqw_1.2cqw_rgba(0,0,0,0.45)]" : "border border-dashed border-[#9fb6d6]/50 text-[#9fb6d6]"
                  }`}
                >
                  <span className="font-fell text-[2cqw] leading-none">{i + 1}</span>
                  <span className="mt-auto text-[1.12cqw] leading-snug">{id ? text(id) : i === 0 ? "First…" : i === 3 ? "Last…" : "Then…"}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="grid grid-cols-4 gap-[1cqw]">
          {r.moments.map((m) => {
            const used = order.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => add(m.id)}
                disabled={used}
                className="lamp-focus rounded-[0.4cqw] bg-[rgba(170,205,255,0.1)] p-[1cqw] text-left text-[1.15cqw] leading-snug text-[#eaf2ff] ring-1 ring-[#9fb6d6]/35 transition-all hover:bg-[rgba(170,205,255,0.2)] disabled:opacity-25"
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
          <Button onClick={check} disabled={order.length < r.order.length}>
            Replay it
          </Button>
        </div>
      </div>
    </div>
  );
}
