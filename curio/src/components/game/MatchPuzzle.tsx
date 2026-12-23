"use client";

import { useEffect, useState } from "react";
import { CASE, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { stopVoice } from "@/game/audio/voice";
import { Button, Portrait } from "./parts";
import { byKey, focusSoon } from "@/components/chapter/MenuKeys";

/** Where each slot sits on the empty head, in % of the figure box. */
const SPOT: Record<string, { x: number; y: number }> = {
  top: { x: 50, y: 8 },
  forehead: { x: 50, y: 30 },
  eyes: { x: 50, y: 45 },
  middle: { x: 50, y: 59 },
  cheeks: { x: 50, y: 73 },
};

/**
 * Dress the empty space above the stranger's shoulders: pick a stolen item,
 * then the part of the face it hid.
 */
export default function MatchPuzzle() {
  const m = CASE.match!;
  const wrong = useGame((s) => s.wrong);
  const solve = useGame((s) => s.solveMatch);
  const close = useGame((s) => s.closeModal);
  const [held, setHeld] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, string>>({}); // slot -> item
  const [msg, setMsg] = useState<string | null>(null);
  const [shake, setShake] = useState<string | null>(null);

  useEffect(() => stopVoice, []);

  const used = new Set(Object.values(placed));
  const done = Object.keys(placed).length === m.items.length;

  const drop = (slot: string, key = false) => {
    if (!held || placed[slot]) return;
    if (m.answer[held] === slot) {
      sfx.pin();
      setPlaced({ ...placed, [slot]: held });
      setHeld(null);
      setMsg(null);
      // From the keyboard, the highlight goes back for the next item (or on to the finish).
      if (key) focusSoon("[data-item]:not(:disabled), [data-finish]:not(:disabled)");
    } else {
      sfx.wrong();
      wrong();
      setShake(slot);
      setTimeout(() => setShake(null), 450);
      setMsg(m.wrong);
    }
  };

  const itemText = (id: string) => m.items.find((i) => i.id === id)!.text;

  return (
    <div data-menu className="fade absolute inset-0 z-40 flex items-center justify-center bg-[rgba(14,11,10,0.86)]" role="dialog" aria-label="Match the stolen disguise">
      <div className="flex w-[84cqw] gap-[3cqw]">
        <div className="flex w-[30cqw] shrink-0 flex-col gap-[1.2cqw]">
          <div className="flex items-end gap-[1cqw]">
            <Portrait who="wren" toward="right" className="h-[8cqw] w-[6.5cqw] shrink-0 rounded-[0.4cqw] bg-black/25" />
            <h2 className="font-fell text-[2.3cqw] leading-tight text-[#f6eee0]">The stock book</h2>
          </div>
          <p className="text-[max(1.2cqw,10.5px)] leading-relaxed text-[#d8cfbf]">{m.prompt}</p>
          <ul className="flex flex-col gap-[0.6cqw]">
            {m.items.map((it) => (
              <li key={it.id}>
                <button
                  type="button"
                  disabled={used.has(it.id)}
                  aria-pressed={held === it.id}
                  data-item
                  onClick={(e) => {
                    sfx.select();
                    setHeld(held === it.id ? null : it.id);
                    if (byKey(e) && held !== it.id) focusSoon("[data-slot]:not(:disabled)");
                  }}
                  className={`lamp-focus w-full rounded-[0.3cqw] px-[1.2cqw] py-[0.7cqw] text-left font-fell text-[max(1.45cqw,11px)] transition-all disabled:line-through disabled:opacity-30 ${
                    held === it.id ? "paper translate-x-[0.6cqw] ring-2 ring-lamp" : "bg-white/7 text-[#efe7da] ring-1 ring-white/12 hover:bg-white/13"
                  }`}
                >
                  {it.text}
                </button>
              </li>
            ))}
          </ul>
          <p className="min-h-[3cqw] text-[max(1.1cqw,10.5px)] italic text-[#ffd9a8]" aria-live="polite">
            {msg ?? (held ? `Now choose where ${itemText(held).toLowerCase()} would go.` : "")}
          </p>
          <div className="flex gap-[0.8cqw]">
            <Button finish onClick={solve} disabled={!done}>
              That&apos;s him
            </Button>
            {!done && (
              <Button tone="quiet" onClick={close}>
                Later
              </Button>
            )}
          </div>
        </div>

        <div className="relative flex-1">
          <p className="mb-[0.6cqw] text-center font-fell text-[max(1.3cqw,10.5px)] italic text-[#bfb5a4]">The stranger at Iping, as Mrs Hall saw him</p>
          <div className="relative mx-auto aspect-[3/4] h-[44cqw]">
            <EmptyHead />
            {m.slots.map((s) => {
              const at = SPOT[s.id] ?? { x: 50, y: 50 };
              const item = placed[s.id];
              return (
                <button
                  key={s.id}
                  type="button"
                  data-slot
                  onClick={(e) => drop(s.id, byKey(e))}
                  disabled={!!item}
                  style={{ left: `${at.x}%`, top: `${at.y}%` }}
                  className={`lamp-focus absolute w-[22cqw] -translate-x-1/2 -translate-y-1/2 rounded-[0.3cqw] px-[1cqw] py-[0.55cqw] text-center text-[max(1.1cqw,10.5px)] transition-all ${
                    item
                      ? "paper font-fell text-[max(1.3cqw,10.5px)] shadow-[0_0.4cqw_1cqw_rgba(0,0,0,0.5)]"
                      : `border border-dashed border-[#e3c08a]/60 bg-black/45 text-[#e9dcc4] ${held ? "hover:bg-lamp/25" : ""}`
                  } ${shake === s.id ? "shake" : ""}`}
                >
                  {item ? itemText(item) : s.text}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Shoulders and a coat collar with nothing above them. */
function EmptyHead() {
  return (
    <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b3430" />
          <stop offset="1" stopColor="#1d1917" />
        </linearGradient>
      </defs>
      {/* where a head should be */}
      <ellipse cx="150" cy="175" rx="78" ry="110" fill="none" stroke="#e3c08a" strokeOpacity="0.28" strokeWidth="2" strokeDasharray="6 7" />
      <path d="M20 400 C30 330 70 305 112 298 L150 318 L188 298 C230 305 270 330 280 400 Z" fill="url(#coat)" />
      <path d="M112 298 L132 346 L150 318 L168 346 L188 298 L170 290 L150 305 L130 290 Z" fill="#4a413b" />
    </svg>
  );
}
