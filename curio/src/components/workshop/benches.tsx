"use client";

import { useState } from "react";
import { byKey, focusSoon } from "@/components/chapter/MenuKeys";
import { sfx } from "@/game/audio/sound";
import { burn, glow, solve, type Board, type Gap, type Part } from "@/workshop/circuit";
import { burnText, findTag, judge as judgeBoard, plain, show, tick } from "@/workshop/check";
import { ohmBoard } from "@/workshop/jobs/bench01";
import { TIN, useWorkshop } from "@/workshop/store";
import type { BuildBeat, ChoiceBeat, Goal, NumberBeat, OhmBeat } from "@/workshop/types";
import BoardView, { Diagram, PartIcon } from "./BoardView";
import { Ask, Btn, Table, useSay } from "./ui";

const setKeys = (b: Board, closed: boolean): Board => Object.fromEntries(Object.entries(b).map(([g, p]) => [g, p.kind === "key" ? { ...p, closed } : p]));
const keyIsIn = (b: Board) => Object.values(b).some((p) => p.kind === "key" && p.closed);

type Call = "works" | "nothing" | "burns";
const CALLS: Record<Goal["kind"], Record<Call, string>> = {
  lit: { works: "The lamp glows", nothing: "It stays dark", burns: "Something burns" },
  amps: { works: "The lamp glows", nothing: "It stays dark", burns: "Something burns" },
  meters: { works: "Both meters read", nothing: "One or both do nothing", burns: "Something burns" },
};

type Pick = { tray: number } | { gap: Gap } | null;

/** Build or mend a circuit. Say what will happen, then the key goes in and the bench shows the truth. */
export function BuildBench({ beat, onDone }: { beat: BuildBeat; onDone: () => void }) {
  const judge = useSay();
  const [board, setBoard] = useState<Board>(beat.board);
  const [pick, setPick] = useState<Pick>(null);
  const [look, setLook] = useState<string[]>([]);
  const [burst, setBurst] = useState<{ gap: Gap; n: number } | null>(null);
  const [locked, setLocked] = useState(!!beat.first);
  const [told, setTold] = useState(false);
  const { burn: spend, call: record, burnt } = useWorkshop();

  const s = solve(board);
  const left = (i: number) => beat.tray[i].n - Object.values(board).filter((p) => p.from === i).length;
  const gap = pick && "gap" in pick ? pick.gap : null;
  const hand = pick && "tray" in pick ? pick.tray : null;
  const chosen = gap ? board[gap] : undefined;
  const keyIn = keyIsIn(board);
  const dead = Object.keys(board).find((g) => board[g].dead);

  const blow = (next: Board, at: NonNullable<ReturnType<typeof burn>>, lead = "") => {
    const text = burnText(next, solve(next), at);
    const after = setKeys(next, false);
    if (at.why !== "short") after[at.gap] = { ...after[at.gap], dead: true };
    setBoard(after);
    setBurst((b) => ({ gap: at.gap, n: (b?.n ?? 0) + 1 }));
    setPick(null);
    setLook([]);
    spend();
    sfx.slam();
    judge.tell("bad", `${lead}${text}`);
  };

  /** Any change to the board. The key comes out first, always. */
  const change = (edit: (b: Board) => Board) => {
    const next = edit(setKeys(board, false));
    setLook([]);
    const live = solve(next);
    const hot = burn(next, live);
    if (hot) return blow(next, hot);
    setBoard(next);
    const lit = Object.entries(next).some(([g, p]) => p.kind === "bulb" && glow(p, live.amps[g]) > 0);
    if (keyIn && !told) {
      setTold(true);
      judge.tell("note", "Key out before you touch. I pulled it for you this time.");
    } else if (lit) judge.tell("note", "It's lit, and the key isn't even in. The charge has found a way round the key.");
  };

  const put = (g: Gap, i: number) => {
    sfx.pin();
    change((b) => ({ ...b, [g]: { ...beat.tray[i].part, from: i } }));
    setPick(left(i) > 1 ? { tray: i } : null);
  };

  const tapGap = (g: Gap) => {
    if (judge.solved || locked) return;
    const p = board[g];
    if (p?.kind === "key") {
      if (!p.closed) return beat.predict ? judge.tell("note", "First say what you think will happen. Then the key goes in.") : call();
      sfx.dial();
      return setBoard(setKeys(board, false));
    }
    if (p?.dead) return swap(g);
    // With a part in hand, an empty gap takes it; tapping a part already there picks that one instead.
    if (hand !== null && !p) return put(g, hand);
    if (p?.fixed && p.kind !== "rheostat") return judge.tell("note", `The ${p.name} is screwed down. Work with the parts around it.`);
    sfx.select();
    setPick(gap === g ? null : { gap: g });
  };

  const tapTray = (i: number, e: React.MouseEvent) => {
    if (gap && !board[gap]) return put(gap, i);
    sfx.select();
    setPick(hand === i ? null : { tray: i });
    // Part in hand: take the highlight to the first empty gap.
    if (hand !== i && byKey(e)) focusSoon('[data-gap][aria-label$="empty"]');
  };

  const swap = (g: Gap) => {
    sfx.pin();
    setBoard({ ...board, [g]: { ...board[g], dead: false } });
    judge.tell("note", `Here’s another ${board[g].name}. Before the next try, what will you change?`);
  };

  /** Key in. `c` is the player's prediction, if this puzzle asks for one. */
  const call = (c?: Call) => {
    const next = setKeys(board, true);
    const now = solve(next);
    const hot = burn(next, now);
    const v = judgeBoard(next, now, beat.goal);
    const at = findTag(next, beat.goal.of)!;
    const truth: Call = hot ? "burns" : v.ok || (beat.goal.kind !== "meters" && glow(next[at], now.amps[at]) > 0) ? "works" : "nothing";
    const hit = !c || truth === c;
    const called = !!c && hit;
    if (c) record(hit);
    if (hot) return blow(next, hot, called ? "You called it. " : "");
    setBoard(next);
    setPick(null);
    if (v.ok) return judge.done(`${hit ? "" : "Not what you expected! "}${beat.done}`);
    sfx.wrong();
    setLook(v.look ?? []);
    judge.tell("bad", `${called && truth === "nothing" ? "You called it. " : ""}${v.say}`);
  };

  return (
    <Table prompt={beat.prompt} remember={beat.remember} judge={judge} help={beat} onDone={onDone}>
      <div className="flex h-full items-center justify-between gap-[2cqw]">
        <div className="flex h-full min-w-0 flex-1 items-center justify-center gap-[1.6cqw]">
          {beat.plan && (
            <div className="w-[12cqw] shrink-0 rounded-[0.5cqw] bg-[#f6ecd6] px-[0.6cqw] py-[0.8cqw] text-center text-[0.9em] text-[#2b2236]">
              The diagram
              <Diagram board={setKeys(beat.plan, false)} />
            </div>
          )}
          <BoardView
            size={beat.size}
            board={board}
            solved={s}
            look={look}
            burst={burst}
            selected={gap}
            placing={hand !== null}
            onGap={tapGap}
            className={beat.size.rows === 2 ? "w-[54cqw]" : "h-[31cqw]"}
          />
        </div>
        <div className="flex h-full w-[32cqw] shrink-0 flex-col justify-center gap-[1.4cqw]">
          {locked && beat.first ? (
            <Ask
              q={beat.first}
              judge={judge}
              onRight={() => {
                setLocked(false);
                judge.good("Good. Now make the bench agree with you.");
              }}
            />
          ) : (
            <>
              {beat.checks && (
                <ul className="flex flex-col gap-[0.3cqw]">
                  {beat.checks.map((c) => {
                    const yes = tick(board, findTag(board, beat.goal.of)!, c.test);
                    return (
                      <li key={c.text} className={`flex items-center gap-[0.7cqw] ${yes ? "text-[var(--leaf)]" : ""}`}>
                        <span className={`flex h-[1.5cqw] w-[1.5cqw] shrink-0 items-center justify-center rounded-[0.3cqw] border text-[0.85em] leading-none ${yes ? "border-[var(--leaf)]" : "border-[var(--cream-dim)]/60"}`}>{yes ? "✓" : ""}</span>
                        {c.text}
                      </li>
                    );
                  })}
                </ul>
              )}
              <div>
                <p className="mb-[0.5cqw] flex items-baseline justify-between text-[0.95em] text-[var(--cream-dim)]">
                  Bua&rsquo;s tin
                  <span className="text-[0.9em]">{burnt < TIN ? `${TIN - burnt} spares left` : "no spares left, only what’s in her pocket"}</span>
                </p>
                <div className="grid grid-cols-3 gap-[0.7cqw]">
                  {beat.tray.map((t, i) => (
                    <button
                      key={i}
                      type="button"
                      data-tray={i}
                      disabled={left(i) < 1 || judge.solved}
                      aria-pressed={hand === i}
                      onClick={(e) => tapTray(i, e)}
                      className={`mela-focus flex flex-col items-center rounded-[0.5cqw] border px-[0.4cqw] py-[0.5cqw] text-[0.85em] leading-tight transition disabled:opacity-35 ${hand === i ? "border-[var(--marigold)] bg-[var(--marigold)]/25" : "border-[var(--cream-dim)]/30 bg-black/20 hover:bg-white/10"}`}
                    >
                      <PartIcon p={t.part} />
                      <span>{t.part.name}</span>
                      <span className="text-[var(--cream-dim)]">{left(i)} left</span>
                    </button>
                  ))}
                </div>
              </div>

              <Hand
                picked={chosen}
                empty={!!gap && !chosen}
                holding={hand !== null ? beat.tray[hand].part : undefined}
                done={judge.solved}
                onTurn={() => {
                  sfx.dial();
                  change((b) => ({ ...b, [gap!]: { ...b[gap!], flip: !b[gap!].flip } }));
                }}
                onOff={() => {
                  sfx.select();
                  const g = gap!;
                  setPick(null);
                  change((b) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== g)));
                }}
                onSlide={(d) => {
                  sfx.dial();
                  change((b) => ({ ...b, [gap!]: { ...b[gap!], ohms: Math.max(0, Math.min(b[gap!].max!, b[gap!].ohms! + d)) } }));
                }}
              />

              {!judge.solved &&
                (dead ? (
                  <Btn primary onClick={() => swap(dead)} className="self-start">
                    Take a new {board[dead].name} from the tin
                  </Btn>
                ) : keyIn ? (
                  <Btn
                    tone="ghost"
                    className="self-start"
                    onClick={() => {
                      setBoard(setKeys(board, false));
                      setLook([]);
                    }}
                  >
                    Take the key out
                  </Btn>
                ) : !beat.predict ? (
                  <Btn primary onClick={() => call()} className="self-start">
                    Put the key in
                  </Btn>
                ) : (
                  <div>
                    <p className="mb-[0.5cqw] text-[0.95em] text-[var(--cream-dim)]">Put the key in. What will happen?</p>
                    <div className="flex flex-wrap gap-[0.6cqw]">
                      {(["works", "nothing", "burns"] as Call[]).map((c, i) => (
                        <Btn key={c} num={i + 1} onClick={() => call(c)}>
                          {CALLS[beat.goal.kind][c]}
                        </Btn>
                      ))}
                    </div>
                  </div>
                ))}
            </>
          )}
        </div>
      </div>
    </Table>
  );
}

/** What you have picked up, and what can be done with it. Always the same height, so nothing jumps. */
function Hand({ picked, empty, holding, done, onTurn, onOff, onSlide }: { picked?: Part; empty: boolean; holding?: Part; done: boolean; onTurn: () => void; onOff: () => void; onSlide: (by: number) => void }) {
  const small = "!px-[1cqw] !py-[0.45cqw] text-[0.95em]";
  return (
    <div className="flex min-h-[7.4cqw] flex-col justify-center gap-[0.6cqw] rounded-[0.5cqw] border border-dashed border-[var(--cream-dim)]/25 px-[1cqw] py-[0.6cqw] text-[0.95em]">
      {picked && !done ? (
        <>
          <p>
            {picked.name[0].toUpperCase() + picked.name.slice(1)}
            {picked.kind === "rheostat" && <span className="math ml-[0.8cqw] text-[var(--marigold)]">{picked.ohms} Ω</span>}
          </p>
          <div className="flex flex-wrap gap-[0.5cqw]">
            {picked.kind === "rheostat" &&
              [-5, -1, 1, 5].map((d) => (
                <Btn key={d} tone="ghost" className={small} onClick={() => onSlide(d)}>
                  {d > 0 ? `+${d}` : `−${-d}`}
                </Btn>
              ))}
            {picked.kind === "cell" && (
              <Btn tone="ghost" className={small} onClick={onTurn}>
                Turn it round
              </Btn>
            )}
            {/* Only parts from the tin can go back in it. */}
            {picked.from !== undefined && (
              <Btn tone="ghost" className={small} onClick={onOff}>
                Take it off
              </Btn>
            )}
          </div>
        </>
      ) : (
        <p className="leading-snug text-[var(--cream-dim)]">
          {done
            ? "It works. Leave it just like that."
            : holding
              ? `${holding.name[0].toUpperCase() + holding.name.slice(1)} in hand. Choose an empty gap on the board.`
              : empty
                ? "Empty gap. Choose a part from the tin to put there."
                : "Choose a part from the tin. Or tap a part on the board to change it."}
        </p>
      )}
    </div>
  );
}

/** Ohm's law, measured: readings go in the table and onto the graph, then predict the next one. */
export function OhmBench({ beat, onDone }: { beat: OhmBeat; onDone: () => void }) {
  const judge = useSay();
  const [cells, setCells] = useState(1);
  const [keyIn, setKeyIn] = useState(false);
  const [rows, setRows] = useState<number[]>([]);
  const [phase, setPhase] = useState<"read" | "ratio" | "predict" | "done">("read");
  const board = setKeys(ohmBoard(cells), keyIn);
  const s = solve(board);
  const V = (n: number) => n * beat.cellVolts;
  const I = (n: number) => V(n) / beat.ohms;

  const choose = (n: number) => {
    setKeyIn(false);
    setCells(n);
  };
  const read = () => {
    setKeyIn(true);
    if (rows.includes(cells)) return judge.tell("note", "You have that reading already. Try another number of cells.");
    const next = [...rows, cells].sort();
    setRows(next);
    if (next.length < beat.readings) judge.good(`${show(I(cells))} A, ${show(V(cells))} V. Written down.`);
    else {
      judge.good("Three readings. Look at the graph: do the points make any shape?");
      setPhase("ratio");
    }
  };

  return (
    <Table prompt={beat.prompt} judge={judge} help={beat} onDone={onDone}>
      <div className="flex h-full items-center justify-between gap-[1.6cqw]">
        <div className="flex w-[46cqw] shrink-0 flex-col items-center gap-[1cqw]">
          <BoardView size={{ cols: 5, rows: 3 }} board={board} solved={s} className="w-[45cqw]" />
          {phase === "read" && (
            <div className="flex items-center gap-[0.7cqw]">
              {[1, 2, 3].map((n) => (
                <Btn key={n} num={n} tone="ghost" onClick={() => choose(n)} className={cells === n ? "!border-[var(--marigold)] !bg-[var(--marigold)]/25" : ""}>
                  {n} {n === 1 ? "cell" : "cells"}
                  {rows.includes(n) ? " ✓" : ""}
                </Btn>
              ))}
              <Btn primary onClick={read} disabled={keyIn}>
                Key in, and read
              </Btn>
            </div>
          )}
        </div>
        <div className="flex h-full min-w-0 flex-1 flex-col justify-center gap-[1cqw]">
          <div className="flex items-start gap-[1.4cqw]">
            <table className="math shrink-0 text-center leading-snug">
              <thead className="text-[0.85em] text-[var(--cream-dim)]">
                <tr>
                  <th className="px-[0.7cqw] font-normal">Cells</th>
                  <th className="px-[0.7cqw] font-normal">V (V)</th>
                  <th className="px-[0.7cqw] font-normal">I (A)</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4].map((n) => (
                  <tr key={n} className="border-t border-[var(--cream-dim)]/20">
                    <td className="py-[0.35cqw]">{n}</td>
                    <td>{rows.includes(n) ? V(n).toFixed(1) : "·"}</td>
                    <td>{rows.includes(n) ? I(n).toFixed(1) : n === 4 && phase === "predict" ? "?" : "·"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Graph points={rows.map((n) => [I(n), V(n)])} line={phase !== "read"} />
          </div>
          {phase === "ratio" && (
            <Ask
              key="ratio"
              q={beat.ratio}
              judge={judge}
              onRight={() => {
                judge.good(`Always ${plain(beat.ohms)}. That number belongs to the wire: its resistance, R = ${plain(beat.ohms)} Ω. This is Ohm's law: V = I × R.`);
                setPhase("predict");
              }}
            />
          )}
          {phase === "predict" && (
            <Ask
              key="predict"
              q={beat.predict}
              judge={judge}
              onRight={() => {
                setCells(4);
                setKeyIn(true);
                setRows([1, 2, 3, 4]);
                setPhase("done");
                judge.done(beat.done);
              }}
            />
          )}
          {phase === "done" && (
            <ul className="rise border-l-[0.2cqw] border-[var(--leaf)] pl-[1cqw]">
              {beat.predict.working.map((w) => (
                <li key={w} className="math leading-relaxed">
                  {w}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Table>
  );
}

/** V against I. Current runs along the foot, as in the textbook's V–I graph. */
function Graph({ points, line }: { points: [number, number][]; line: boolean }) {
  const x = (i: number) => 40 + i * 150;
  const y = (v: number) => 190 - v * 27;
  return (
    <svg viewBox="0 0 250 222" className="math w-[19cqw] shrink-0" role="img" aria-label="Graph of voltage against current">
      {[0.3, 0.6, 0.9, 1.2].map((i) => (
        <g key={i}>
          <line x1={x(i)} y1="20" x2={x(i)} y2="190" stroke="var(--cream)" strokeOpacity="0.12" />
          <text x={x(i)} y="204" textAnchor="middle" fontSize="11" fill="var(--cream-dim)">
            {i}
          </text>
        </g>
      ))}
      {[1.5, 3, 4.5, 6].map((v) => (
        <g key={v}>
          <line x1="40" y1={y(v)} x2="240" y2={y(v)} stroke="var(--cream)" strokeOpacity="0.12" />
          <text x="34" y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--cream-dim)">
            {v}
          </text>
        </g>
      ))}
      <path d="M40 14 V190 H244" fill="none" stroke="var(--cream)" strokeWidth="1.6" />
      <text x="14" y="18" fontSize="12" fill="var(--cream)">
        V
      </text>
      <text x="236" y="217" fontSize="12" fill="var(--cream)">
        I
      </text>
      {line && <line x1={x(0)} y1={y(0)} x2={x(1.28)} y2={y(6.4)} stroke="var(--marigold)" strokeWidth="2" strokeDasharray="6 5" />}
      {points.map(([i, v]) => (
        <circle key={i} cx={x(i)} cy={y(v)} r="5.5" fill="var(--rani)" stroke="#fff" strokeWidth="1.5" className="rise" />
      ))}
    </svg>
  );
}

export function NumberBench({ beat, onDone }: { beat: NumberBeat; onDone: () => void }) {
  const judge = useSay();
  return (
    <Table prompt={beat.prompt} remember={beat.remember} judge={judge} help={beat} onDone={onDone}>
      <div className="flex h-full items-center justify-center gap-[6cqw] text-[1.15em]">
        {beat.board && beat.size && <BoardView size={beat.size} board={beat.board} solved={solve(beat.board)} className="h-[32cqw]" />}
        <Ask q={beat} judge={judge} showPrompt={false} onRight={() => judge.done("That's it.")} />
      </div>
    </Table>
  );
}

export function ChoiceBench({ beat, onDone }: { beat: ChoiceBeat; onDone: () => void }) {
  const judge = useSay();
  const [tried, setTried] = useState<number[]>([]);
  const pick = (i: number) => {
    const o = beat.options[i];
    setTried([...tried, i]);
    if (o.right) judge.done(o.reply);
    else judge.miss(o.reply);
  };
  const pictures = beat.options.some((o) => o.diagram);
  return (
    <Table prompt={beat.prompt} remember={beat.remember} judge={judge} help={beat} onDone={onDone}>
      <div className={`flex h-full justify-center gap-[1.6cqw] ${pictures ? "items-center" : "mx-auto w-[52cqw] flex-col"}`}>
        {beat.options.map((o, i) => {
          const was = tried.includes(i);
          return (
            <button
              key={i}
              type="button"
              data-num={i + 1}
              disabled={was || judge.solved}
              onClick={() => pick(i)}
              className={`mela-focus rounded-[0.6cqw] border text-left transition ${pictures ? "w-[27cqw] bg-[#f6ecd6] p-[1.2cqw] text-[#2b2236]" : "bg-black/20 px-[1.6cqw] py-[1.1cqw] text-[1.1em] hover:bg-white/10"} ${
                was ? (o.right ? "border-[var(--leaf)] shadow-[0_0_0_0.25cqw_var(--leaf)]" : "opacity-40") : "border-[var(--cream-dim)]/40"
              }`}
            >
              {o.diagram && <Diagram board={o.diagram} />}
              {o.text ?? <span className="sr-only">Diagram {i + 1}</span>}
            </button>
          );
        })}
      </div>
    </Table>
  );
}
