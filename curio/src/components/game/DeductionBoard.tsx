"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { CASE, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { Button, cropStyle, Portrait } from "./parts";
import { byKey, focusSoon } from "@/components/chapter/MenuKeys";

type Pins = Record<string, string[]>;
type Str = { key: string; d: string };

const MAX_PINS = 3;
const tilt = (id: string, i: number) => ((id.length * 7 + i * 13) % 7) - 3;

export default function DeductionBoard() {
  const board = CASE.board!;
  const evidence = useGame((s) => s.evidence);
  const many = evidence.length > 10;
  const crowd = evidence.length > 18;
  const close = useGame((s) => s.closeModal);
  const wrong = useGame((s) => s.wrong);
  const solveBoard = useGame((s) => s.solveBoard);

  const [pins, setPins] = useState<Pins>(() => Object.fromEntries(board.claims.map((c) => [c.id, []])));
  const [solved, setSolved] = useState<string[]>([]);
  const [held, setHeld] = useState<string | null>(null);
  const [say, setSay] = useState<string>(board.intro.map((l) => l.text).join(" "));
  const [shaking, setShaking] = useState<string | null>(null);
  const [strings, setStrings] = useState<Str[]>([]);

  const rootRef = useRef<HTMLDivElement>(null);
  const anchors = useRef(new Map<string, HTMLElement>());
  const setAnchor = (key: string) => (el: HTMLElement | null) => {
    if (el) anchors.current.set(key, el);
    else anchors.current.delete(key);
  };

  // Red string from each statement's pin to every card pinned under it.
  const measure = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const r = root.getBoundingClientRect();
    const out: Str[] = [];
    for (const c of board.claims) {
      const top = anchors.current.get(`claim:${c.id}`);
      if (!top) continue;
      const a = top.getBoundingClientRect();
      const ax = a.left + a.width / 2 - r.left;
      const ay = a.top + a.height / 2 - r.top;
      for (const id of pins[c.id]) {
        const el = anchors.current.get(`pin:${c.id}:${id}`);
        if (!el) continue;
        const b = el.getBoundingClientRect();
        const bx = b.left + b.width / 2 - r.left;
        const by = b.top + b.height / 2 - r.top;
        const sag = Math.min(40, Math.abs(bx - ax) * 0.25 + 14);
        out.push({ key: `${c.id}:${id}`, d: `M ${ax} ${ay} Q ${(ax + bx) / 2} ${Math.max(ay, by) + sag} ${bx} ${by}` });
      }
    }
    setStrings(out);
  }, [board.claims, pins]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (rootRef.current) ro.observe(rootRef.current);
    return () => ro.disconnect();
  }, [measure]);

  const pinTo = (claimId: string, key = false) => {
    if (!held || solved.includes(claimId)) return;
    const list = pins[claimId];
    if (list.includes(held)) return;
    if (list.length >= MAX_PINS) {
      setSay("That statement already has three cards. Take one off first: choose a pinned card to remove it.");
      return;
    }
    sfx.pin();
    setPins({ ...pins, [claimId]: [...list, held] });
    setHeld(null);
    // From the keyboard, the highlight goes back to the tray for the next card.
    if (key) focusSoon(`[data-card="${held}"]`);
  };

  const unpin = (claimId: string, id: string) => {
    if (solved.includes(claimId)) return;
    sfx.page();
    setPins({ ...pins, [claimId]: pins[claimId].filter((x) => x !== id) });
  };

  const checkClaim = (claimId: string) => {
    const c = board.claims.find((x) => x.id === claimId)!;
    const pinned = pins[claimId];
    const bad = pinned.find((id) => !c.valid.includes(id));
    if (bad) {
      sfx.wrong();
      wrong();
      setShaking(claimId);
      setTimeout(() => setShaking(null), 450);
      setSay(c.wrong[bad] ?? board.wrongDefault);
      return;
    }
    if (pinned.length < c.min || c.required.some((r) => !pinned.includes(r))) {
      setSay(
        pinned.length === 0
          ? "Pin at least two cards that prove this one."
          : "True so far, but not enough to prove it. What else shows this?",
      );
      return;
    }
    sfx.solved();
    const next = [...solved, claimId];
    setSolved(next);
    setSay(next.length === board.claims.length ? `${c.solved} That's all three. We've cracked it.` : c.solved);
  };

  const allSolved = solved.length === board.claims.length;

  return (
    <div ref={rootRef} data-menu className="fade absolute inset-0 isolate z-40 flex flex-col" role="dialog" aria-label="Deduction board">
      <div aria-hidden className="cork bleed -z-10" />
      {/* The question, and Wren's running commentary. */}
      <header className="relative flex items-start gap-[2cqw] px-[3cqw] pt-[2.2cqh]">
        <div className="paper relative max-w-[40cqw] rotate-[-1.2deg] rounded-[2px] px-[1.6cqw] py-[1cqw] shadow-[0_0.6cqw_1.4cqw_rgba(0,0,0,0.45)]">
          <Tack />
          <h2 className="font-fell text-[2.15cqw] leading-tight">{board.question}</h2>
        </div>
        <div className="flex flex-1 items-end gap-[0.8cqw]">
          <Portrait who="wren" toward="left" className="h-[8cqw] w-[6.5cqw] shrink-0 rounded-[0.4cqw] bg-black/25" />
          <p key={say} className="rise rounded-[0.4cqw] bg-[rgba(14,12,18,0.82)] px-[1.1cqw] py-[0.8cqw] text-[max(1.15cqw,10.5px)] leading-snug text-[#f1ebdf]" aria-live="polite">
            {say}
          </p>
        </div>
        <Button tone="quiet" onClick={close} className="shrink-0 !text-[max(1cqw,10.5px)]">
          Close board
        </Button>
      </header>

      {/* Statements and their pinned proof. */}
      <section className="grid flex-1 grid-cols-3 gap-[2.4cqw] px-[3cqw] pt-[3cqh]">
        {board.claims.map((c, n) => {
          const done = solved.includes(c.id);
          return (
            <div
              key={c.id}
              className={`relative flex flex-col items-center rounded-[0.6cqw] transition-colors ${held && !done ? "cursor-copy hover:bg-white/10" : ""} ${shaking === c.id ? "shake" : ""}`}
              onClick={(e) => pinTo(c.id, byKey(e))}
            >
              {/* While a card is in hand, each statement is a place to pin it: click, Enter, or 1 to 3. */}
              <div
                {...(held && !done ? { role: "button", tabIndex: 0, "data-claim": true, "data-num": n + 1 } : {})}
                className={`lamp-focus paper relative w-full rounded-[2px] px-[1.2cqw] py-[0.9cqw] text-center shadow-[0_0.5cqw_1.2cqw_rgba(0,0,0,0.45)] ${held && !done ? "cursor-copy ring-2 ring-lamp/80" : ""}`}
              >
                <span ref={setAnchor(`claim:${c.id}`)} className="absolute bottom-[0.2cqw] left-1/2 h-[0.2cqw] w-[0.2cqw]" />
                <Tack color={done ? "#3f6b45" : "#9b2c24"} />
                <p className="font-fell mt-[0.6cqw] text-[1.55cqw] leading-tight">{c.text}</p>
                {done && (
                  <span className="stamp absolute -right-[1.4cqw] -top-[2.6cqw] flex h-[4.2cqw] w-[4.2cqw] items-center justify-center rounded-full bg-wax font-fell text-[max(1.05cqw,10.5px)] italic text-[#f3dcc8] shadow-[0_0.3cqw_0.8cqw_rgba(0,0,0,0.5)]">
                    Proven
                  </span>
                )}
              </div>

              <div className="relative mt-[4.5cqh] flex min-h-[14cqw] w-full items-start justify-center gap-[0.8cqw]">
                {pins[c.id].length === 0 && !done && (
                  <p className="mt-[2cqw] max-w-[18cqw] text-center text-[max(1.02cqw,10.5px)] italic text-[#f0dcc0]/80">
                    {held ? "Pin the card here." : "Pick a card from the bottom, then pin it here."}
                  </p>
                )}
                {pins[c.id].map((id, i) => {
                  const e = CASE.evidence[id];
                  return (
                    <button
                      key={id}
                      onClick={(ev) => {
                        // With a card in hand, the whole column is a place to pin it.
                        if (held) return;
                        ev.stopPropagation();
                        unpin(c.id, id);
                      }}
                      disabled={done}
                      title={done ? e.title : `Take “${e.title}” off`}
                      className="paper lamp-focus relative w-[10.4cqw] rounded-[2px] p-[0.45cqw] text-left shadow-[0_0.5cqw_1cqw_rgba(0,0,0,0.5)] transition-transform enabled:hover:-translate-y-[0.2cqw]"
                      style={{ transform: `rotate(${tilt(id, i)}deg)` }}
                    >
                      <span ref={setAnchor(`pin:${c.id}:${id}`)} className="absolute left-1/2 top-[0.3cqw] h-[0.2cqw] w-[0.2cqw]" />
                      <Tack small />
                      <span className="mt-[0.3cqw] block aspect-[16/10] w-full rounded-[1px]" style={cropStyle(e.art)} />
                      <span className="font-fell mt-[0.3cqw] block text-[max(1.1cqw,10.5px)] leading-tight">{e.title}</span>
                    </button>
                  );
                })}
              </div>

              {!done && (
                <span onClick={(e) => e.stopPropagation()}>
                  <Button tone="paper" className="mt-[2.4cqh] !text-[max(1.02cqw,10.5px)]" disabled={pins[c.id].length === 0} onClick={() => checkClaim(c.id)}>
                    Does this prove it?
                  </Button>
                </span>
              )}
            </div>
          );
        })}
      </section>

      {/* The tray of evidence. */}
      <footer className="relative px-[3cqw] pb-[2cqh] pt-[2cqh]">
        <div aria-hidden className="absolute inset-y-0 left-[calc(-1*var(--bx))] right-[calc(-1*var(--bx))] -z-10 bg-[linear-gradient(to_top,rgba(20,12,6,0.75),rgba(20,12,6,0))]" />
        {allSolved ? (
          <div className="flex items-center justify-center gap-[1.4cqw]">
            <Button
              autoFocus
              onClick={() => {
                sfx.page();
                solveBoard();
              }}
            >
              Take the answer to Wren
            </Button>
          </div>
        ) : (
          // With a full casebook (two acts' cards), the tray wraps into two rows of smaller cards.
          <div className={`flex items-end justify-center ${many ? "flex-wrap gap-x-[0.6cqw] gap-y-[0.8cqw]" : "gap-[0.8cqw]"}`}>
            {evidence.map((id, i) => {
              const e = CASE.evidence[id];
              const up = held === id;
              return (
                <button
                  key={id}
                  data-card={id}
                  data-first={i === 0 || undefined}
                  onClick={(ev) => {
                    sfx.select();
                    setHeld(up ? null : id);
                    if (byKey(ev) && !up) focusSoon("[data-claim]");
                  }}
                  aria-pressed={up}
                  className={`paper lamp-focus ${crowd ? "w-[8.6cqw]" : many ? "w-[9.6cqw]" : "w-[8.2cqw]"} rounded-[2px] p-[0.35cqw] text-left shadow-[0_0.4cqw_0.9cqw_rgba(0,0,0,0.5)] transition-transform duration-200 ${
                    up ? "-translate-y-[1.6cqw] rotate-[-2deg] ring-2 ring-lamp" : "hover:-translate-y-[0.5cqw]"
                  }`}
                >
                  <span className={`block w-full rounded-[1px] ${many ? "aspect-[16/6]" : "aspect-[16/10]"}`} style={cropStyle(e.art)} />
                  <span className="font-fell mt-[0.3cqw] block text-[max(0.92cqw,10.5px)] leading-tight">{e.title}</span>
                </button>
              );
            })}
          </div>
        )}
      </footer>

      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <filter id="string-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="3" stdDeviation="2" floodColor="#000" floodOpacity="0.45" />
          </filter>
        </defs>
        {strings.map((s) => (
          <path key={s.key} d={s.d} fill="none" stroke="#b3261e" strokeWidth={2.4} strokeLinecap="round" filter="url(#string-shadow)" />
        ))}
      </svg>
    </div>
  );
}

function Tack({ color = "#9b2c24", small = false }: { color?: string; small?: boolean }) {
  const s = small ? "0.9cqw" : "1.3cqw";
  return (
    <span
      className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/3 rounded-full shadow-[0_0.2cqw_0.4cqw_rgba(0,0,0,0.55)]"
      style={{ width: s, height: s, background: `radial-gradient(circle at 35% 30%, #ffffffa0, ${color} 45%, #00000060 100%)` }}
    />
  );
}
