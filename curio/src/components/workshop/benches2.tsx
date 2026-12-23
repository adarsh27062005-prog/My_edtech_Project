"use client";

import { useState } from "react";
import { focusSoon } from "@/components/chapter/MenuKeys";
import { sfx } from "@/game/audio/sound";
import { solve, type Board, type Gap } from "@/workshop/circuit";
import { plain, probeBoard, show, wireOhms, wireText } from "@/workshop/check";
import { useWorkshop } from "@/workshop/store";
import { judgeDrawing } from "@/workshop/drawing";
import type { DrawBeat, MatchBeat, ProbeBeat, WireBeat } from "@/workshop/types";
import CircuitPad from "@/components/exam/CircuitPad";
import BoardView from "./BoardView";
import { Btn, Table, useSay } from "./ui";

const METAL = { nichrome: "#a9b0b5", iron: "#85878f", copper: "#d0803f" };

/** Draw it on paper: symbols between dots, marked by what the drawn circuit would do. */
export function DrawBench({ beat, onDone }: { beat: DrawBeat; onDone: () => void }) {
  const judge = useSay();
  const [board, setBoard] = useState<Board>({});
  const [look, setLook] = useState<string[]>([]);
  return (
    <Table prompt={beat.prompt} remember={beat.remember} judge={judge} help={beat} onDone={onDone}>
      <div className="flex h-full items-center justify-center gap-[2.4cqw]">
        <div className="rounded-[0.6cqw] bg-[#f6ecd6] p-[1cqw]">
          <CircuitPad
            size={beat.size}
            tools={beat.tools}
            board={board}
            look={look}
            locked={judge.solved}
            onChange={(b) => {
              setBoard(b);
              setLook([]);
            }}
            side
            className="w-[54cqw]"
          />
        </div>
        <div className="flex w-[22cqw] flex-col gap-[1.2cqw]">
          <p className="leading-snug text-[var(--cream-dim)]">Choose a symbol, then a gap between two dots to draw it there. Choose a cell again to turn it round.</p>
          {!judge.solved && (
            <Btn
              primary
              className="self-start"
              disabled={Object.keys(board).length === 0}
              onClick={() => {
                const r = judgeDrawing(board, beat.spec);
                if (r.ok) return judge.done(beat.done);
                setLook(r.look ?? []);
                judge.miss(r.say);
              }}
            >
              Check my diagram
            </Btn>
          )}
        </div>
      </div>
    </Table>
  );
}

/** Choose a wire: its length, its thickness, its metal. Then see what it does. */
export function WireBench({ beat, onDone }: { beat: WireBeat; onDone: () => void }) {
  const judge = useSay();
  const [pick, setPick] = useState(beat.dials.map((d) => d.start));
  const [tested, setTested] = useState(false);
  const R = wireOhms(beat, pick);
  const opt = (id: string) => {
    const i = beat.dials.findIndex((d) => d.id === id);
    return i < 0 ? undefined : beat.dials[i].options[pick[i]];
  };
  const lampOhms = beat.lamp?.ohms ?? 0;
  const I = beat.volts / (R + lampOhms);

  const choose = (dial: number, o: number) => {
    sfx.dial();
    setTested(false);
    setPick(pick.map((p, i) => (i === dial ? o : p)));
  };
  const test = () => {
    setTested(true);
    if (Math.abs(R - beat.goal) < beat.goal * 0.005) return judge.done(beat.done);
    judge.miss(wireText(beat, pick));
  };

  // The line as a circuit: battery, key, ammeter, the long wire, and the lamp at the far end.
  const line: Board | null = beat.lamp
    ? {
        "v:0:0": { kind: "ammeter", name: "ammeter", fixed: true, max: 3 },
        "h:0:0": { kind: "resistor", name: "Chachi's line", ohms: R, fixed: true, label: tested ? `${plain(R)} Ω` : "? Ω", look: { long: (opt("long")?.times ?? 1) * 2, thick: 1 / (opt("thick")?.times ?? 1), metal: "iron" } },
        "h:1:0": { kind: "wire", name: "wire", fixed: true },
        "v:2:0": beat.lamp,
        "h:0:1": { kind: "key", name: "key", fixed: true, closed: tested },
        "h:1:1": { kind: "cell", name: `${beat.volts} V battery`, volts: beat.volts, fixed: true },
      }
    : null;

  return (
    <Table prompt={beat.prompt} remember={beat.remember} judge={judge} help={beat} onDone={onDone}>
      <div className="flex h-full items-center justify-between gap-[3cqw]">
        <div className="flex flex-1 items-center justify-center">
          {line ? (
            <BoardView size={{ cols: 3, rows: 2 }} board={line} solved={solve(line)} className="w-[46cqw]" />
          ) : (
            <CoilPlan metal={opt("metal")?.metal ?? "nichrome"} turns={4 + Math.round((opt("long")?.times ?? 11) / 1.6)} rows={tested ? [["Resistance", `${plain(R)} Ω`], ["Current", `${plain(I)} A`], ["Power", `${plain(beat.volts * I)} W`]] : [["Resistance", "?"], ["Current", "?"], ["Power", "?"]]} volts={beat.volts} />
          )}
        </div>
        <div className="flex w-[33cqw] shrink-0 flex-col gap-[1.5cqw]">
          {beat.dials.map((d, di) => (
            <fieldset key={d.id} disabled={judge.solved}>
              <legend className="mb-[0.5cqw] text-[var(--cream-dim)]">{d.label}</legend>
              <div className="flex flex-col gap-[0.5cqw]">
                {d.options.map((o, oi) => {
                  const on = pick[di] === oi;
                  return (
                    <button
                      key={o.text}
                      type="button"
                      aria-pressed={on}
                      onClick={() => choose(di, oi)}
                      className={`mela-focus flex items-center gap-[0.9cqw] rounded-[0.5cqw] border px-[1cqw] py-[0.55cqw] text-left transition ${on ? "border-[var(--marigold)] bg-[var(--marigold)]/25" : "border-[var(--cream-dim)]/30 bg-black/20 hover:bg-white/10"}`}
                    >
                      <span aria-hidden className={`h-[1cqw] w-[1cqw] shrink-0 rounded-full border ${on ? "border-[var(--marigold)] bg-[var(--marigold)]" : "border-[var(--cream-dim)]"}`} />
                      {o.text}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {!judge.solved && (
            <Btn primary disabled={tested} onClick={test} className="self-start">
              {beat.lamp ? "Put the key in" : "Work out this coil"}
            </Btn>
          )}
        </div>
      </div>
    </Table>
  );
}

/** Bua's plan for the stove, on squared paper. Nothing here is live. */
function CoilPlan({ metal, turns, rows, volts }: { metal: keyof typeof METAL; turns: number; rows: string[][]; volts: number }) {
  const w = 300 / turns;
  const d = `M30 150 h20 ${Array.from({ length: turns }, () => `c${-w * 0.3} -86 ${w * 1.5} -86 ${w * 1.25} 0 c${-w * 0.1} 34 ${-w * 0.45} 34 ${-w * 0.25} 0`).join(" ")} h20`;
  return (
    <div className="w-[42cqw] rounded-[0.5cqw] bg-[#f6ecd6] px-[1.6cqw] py-[1.2cqw] text-[#2b2236] shadow-[0_0.8cqw_2cqw_rgba(0,0,0,0.4)]">
      <p className="flex justify-between text-[max(0.95em,10.5px)]">
        <span className="font-medium">Plan: stove coil</span>
        <span>{volts} V, main switch off</span>
      </p>
      <svg viewBox="0 0 400 220" className="my-[0.6cqw] w-full" role="img" aria-label={`A coil of ${metal} wire`}>
        <defs>
          <pattern id="squares" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0 H0 V20" fill="none" stroke="#2b2236" strokeOpacity="0.12" />
          </pattern>
        </defs>
        <rect width="400" height="220" fill="url(#squares)" />
        <path d={d} fill="none" stroke="#2b2236" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} fill="none" stroke={METAL[metal]} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <dl className="grid grid-cols-3 gap-[1cqw] text-center">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[max(0.9em,10.5px)] text-[#6b5a50]">{k}</dt>
            <dd className="math text-[1.4em] font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Pick a thing, then the place it belongs. */
export function MatchBench({ beat, onDone }: { beat: MatchBeat; onDone: () => void }) {
  const judge = useSay();
  const [hand, setHand] = useState<number | null>(null);
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const used = Object.values(placed);

  const put = (slot: number) => {
    if (hand === null) return judge.tell("note", "First choose a material on the left.");
    if (beat.slots[slot].item !== hand) return judge.miss(beat.wrong[hand]);
    const next = { ...placed, [slot]: hand };
    setPlaced(next);
    setHand(null);
    if (Object.keys(next).length === beat.slots.length) judge.done(beat.done);
    else judge.good(beat.slots[slot].why);
  };

  return (
    <Table prompt={beat.prompt} judge={judge} help={beat} onDone={onDone}>
      <div className="flex h-full items-center justify-center gap-[4cqw] text-[1.1em]">
        <div className="flex w-[22cqw] flex-col gap-[1cqw]">
          {beat.items.map((t, i) => (
            <button
              key={t}
              type="button"
              data-num={i + 1}
              disabled={used.includes(i) || judge.solved}
              aria-pressed={hand === i}
              onClick={() => {
                sfx.select();
                setHand(i);
                focusSoon("[data-slot]:not(:disabled)");
              }}
              className={`mela-focus rounded-[0.6cqw] border px-[1.4cqw] py-[1cqw] text-left font-medium transition disabled:opacity-30 ${hand === i ? "border-[var(--marigold)] bg-[var(--marigold)]/25" : "border-[var(--cream-dim)]/40 bg-black/20 hover:bg-white/10"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex w-[46cqw] flex-col gap-[1cqw]">
          {beat.slots.map((s, i) => {
            const on = i in placed;
            return (
              <button
                key={s.text}
                type="button"
                data-slot={i}
                disabled={on || judge.solved}
                onClick={() => put(i)}
                className={`mela-focus flex min-h-[6.2cqw] items-center justify-between gap-[1.4cqw] rounded-[0.6cqw] border px-[1.4cqw] py-[0.8cqw] text-left transition ${
                  on ? "border-[var(--leaf)]/70 bg-[var(--leaf)]/10" : hand !== null ? "border-dashed border-[var(--marigold)] hover:bg-[var(--marigold)]/15" : "border-dashed border-[var(--cream-dim)]/40"
                }`}
              >
                <span>
                  {s.text}
                  {on && <span className="block text-[max(0.85em,10.5px)] text-[#dccdbb]">{s.why}</span>}
                </span>
                <span className="shrink-0 font-semibold text-[var(--leaf)]">{on ? beat.items[placed[i]].split(",")[0] : ""}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Table>
  );
}

/** A dead line of lamps. The voltmeter goes across one lamp at a time until it finds the break. */
export function ProbeBench({ beat, onDone }: { beat: ProbeBeat; onDone: () => void }) {
  const judge = useSay();
  const spend = useWorkshop((s) => s.burn);
  const [at, setAt] = useState<number | null>(null);
  const [read, setRead] = useState<number[]>([]);
  const board = probeBoard(beat, judge.solved ? null : at, judge.solved);
  const s = solve(board);

  const test = (i: number) => {
    if (judge.solved) return;
    sfx.pin();
    setAt(i);
    if (!read.includes(i)) setRead([...read, i]);
    judge.tell("note", i === beat.dead ? `Lamp ${i + 1}: ${beat.volts} V!` : `Lamp ${i + 1}: 0 V.`);
  };
  const change = () => {
    if (at === null) return judge.tell("note", "Put the voltmeter across a lamp first.");
    if (at === beat.dead) {
      sfx.lever();
      return judge.done(beat.done);
    }
    spend();
    judge.miss(`You changed lamp ${at + 1}, and nothing happened. It read 0 V, so it was a good one all along. That's a spare wasted.`);
  };
  const tap = (g: Gap) => {
    const [d, c, r] = g.split(":");
    if (d === "h" && r !== "2") test(Number(c));
  };

  return (
    <Table prompt={beat.prompt} remember={beat.remember} judge={judge} help={beat} onDone={onDone}>
      <div className="flex h-full flex-col items-center justify-center gap-[1.2cqw]">
        <BoardView size={{ cols: beat.lamps + 1, rows: 3 }} board={board} solved={s} onGap={judge.solved ? undefined : tap} className="h-[26cqw]" />
        {!judge.solved && (
          <div className="flex items-center gap-[0.7cqw]">
            <span className="mr-[0.4cqw] text-[var(--cream-dim)]">Voltmeter across lamp</span>
            {Array.from({ length: beat.lamps }, (_, i) => (
              <Btn key={i} num={i + 1} tone="ghost" onClick={() => test(i)} className={`min-w-[5cqw] ${at === i ? "!border-[var(--marigold)] !bg-[var(--marigold)]/25" : ""}`}>
                {i + 1}
                {read.includes(i) && <span className="math ml-[0.5cqw] text-[max(0.85em,10.5px)] text-[var(--marigold)]">{show(i === beat.dead ? beat.volts : 0).replace(/\.?0+$/, "") || "0"} V</span>}
              </Btn>
            ))}
            <Btn primary disabled={at === null} onClick={change} className="ml-[1cqw]">
              Change this lamp
            </Btn>
          </div>
        )}
      </div>
    </Table>
  );
}
