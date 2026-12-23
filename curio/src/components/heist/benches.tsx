"use client";

import { useMemo, useRef, useState } from "react";
import { sfx } from "@/game/audio/sound";
import { checkPoint, checkRatio, checkWrite, fill, kindOf, own, type Point } from "@/heist/check";
import { ratios, showEq, showQ, solvePair, type Kind } from "@/heist/math/linear";
import { eq as qEq, parseQ, type Q } from "@/heist/math/rational";
import { useHeist } from "@/heist/store";
import type { AnswerBeat, BlurBeat, ChoiceBeat, CrossBeat, HallBeat, PlotBeat, RatioBeat, VarsBeat, WriteBeat } from "@/heist/types";
import { EquationInput } from "./EquationInput";
import { Graph, type Mark } from "./Graph";
import { Bench, Btn, Eq, Rich, useJudge } from "./ui";

type Props<B> = { beat: B; onDone: () => void };

const useBind = () => useHeist((s) => s.bind);
const short = (n: number) => String(Math.round(n * 100) / 100).replace("-", "−");
const pt = (p: Point) => `(${short(p.x)}, ${short(p.y)})`;

/** Axis captions from the player's own choice of letters. */
function axisNames(bind: Record<string, string>, letters: [string, string], things?: Record<string, string>) {
  if (!things) return undefined;
  const name = (l: string) => {
    const k = Object.keys(bind).find((key) => bind[key] === l);
    return k ? things[k] : "";
  };
  return [name(letters[0]), name(letters[1])] as [string, string];
}

/** The gate's two unknowns, kept here so the camera screens can label their axes. */
const GATE_THINGS: Record<string, string> = { house: "in the house", garden: "in the garden" };

// ------------------------------------------------------------------ naming the unknowns

export function VarsBench({ beat, onDone }: Props<VarsBeat>) {
  const setBind = useHeist((s) => s.setBind);
  const keys = Object.keys(beat.things);
  const [first, setFirst] = useState<string | null>(null);
  const j = useJudge();
  const bind = first ? { [keys[0]]: first, [keys[1]]: beat.letters.find((l) => l !== first)! } : null;

  return (
    <Bench prompt={beat.prompt} say={j.say} solved={j.solved} onDone={onDone}>
      <div className="flex flex-1 flex-col justify-center gap-[1.6cqw] py-[1.5cqw]">
        {keys.map((k, i) => (
          <div key={k} className="flex items-center gap-[1.4cqw] text-[1.2em]">
            <span className="w-[32cqw]">The number of {beat.things[k]}</span>
            <span className="text-[var(--chalk-dim)]">is</span>
            {beat.letters.map((l) => {
              const chosen = bind?.[k] === l;
              return (
                <button
                  key={l}
                  type="button"
                  disabled={j.solved}
                  onClick={() => {
                    sfx.dial();
                    setFirst(i === 0 ? l : beat.letters.find((m) => m !== l)!);
                  }}
                  className={`heist-focus math h-[4cqw] w-[4cqw] rounded-full border-[0.2cqw] text-[1.4em] transition ${chosen ? "border-[var(--brass)] bg-[var(--brass)] text-[var(--bp-deep)]" : "border-[var(--chalk-dim)]/50 hover:bg-white/10"}`}
                >
                  <i>{l}</i>
                </button>
              );
            })}
          </div>
        ))}
        <div>
          <Btn
            disabled={!bind || j.solved}
            onClick={() => {
              if (!bind) return;
              setBind(bind);
              j.done(
                `Let ${bind[keys[0]]} be the number of ${beat.things[keys[0]]}, and ${bind[keys[1]]} the number of ${beat.things[keys[1]]}. Either way round works, as long as you stick to it.`,
              );
            }}
          >
            Lock in
          </Btn>
        </div>
      </div>
    </Bench>
  );
}

// ------------------------------------------------------------------ writing an equation

export function WriteBench({ beat, onDone }: Props<WriteBeat>) {
  const bind = useBind();
  const j = useJudge();
  const [found, setFound] = useState<number[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  const meaning = (l: string) => beat.means?.[l] ?? `guards ${axisNames(bind, beat.letters, GATE_THINGS)![beat.letters.indexOf(l)]}`;

  return (
    <Bench prompt={<Rich text={fill(beat.prompt, bind)} letters={beat.letters} />} say={j.say} hints={beat.hints} show={beat.show} bind={bind} solved={j.solved} onDone={onDone}>
      <blockquote className="note mb-[1.2cqw] -rotate-[0.6deg] self-start rounded-[0.3cqw] px-[1.6cqw] py-[0.9cqw] text-[1.2em] shadow-lg">
        {fill(beat.clue, bind)}
      </blockquote>
      <p className="mb-[1cqw] text-[var(--chalk-dim)]">
        {beat.letters.map((l, i) => (
          <span key={l}>
            {i > 0 && ", "}
            <i className="math text-[1.1em] text-[var(--brass)]">{l}</i> = {meaning(l)}
          </span>
        ))}
      </p>
      {shown.length > 0 && (
        <div className="mb-[1cqw] flex flex-wrap gap-[1.2cqw]">
          {shown.map((s) => (
            <span key={s} className="rounded-[0.4cqw] border border-[var(--go)]/50 px-[0.9cqw] py-[0.2cqw] text-[1.25em] text-[var(--go)]">
              <Eq>{s}</Eq>
            </span>
          ))}
        </div>
      )}
      {!j.solved && (
        <EquationInput
          key={found.length}
          letters={beat.letters}
          placeholder={`e.g. 2${beat.letters[0]} + ${beat.letters[1]} = 7`}
          onSubmit={(text) => {
            const r = checkWrite(text, beat.answers, beat.mistakes, beat.otherwise, beat.letters, bind, found);
            if (!r.ok) return j.verdict(r);
            const now = [...found, r.value];
            // Keep the player's own wording: it is their equation.
            const eqText = text.trim().replace(/\s+/g, " ");
            setFound(now);
            setShown([...shown, eqText]);
            if (beat.needAll && now.length < beat.answers.length) j.good(beat.more ?? "Yes. And the other one?");
            else j.done(beat.needAll ? "Both possibilities are written down. We'll try each one." : `${eqText}. That's the clue, in maths.`);
          }}
        />
      )}
    </Bench>
  );
}

// ------------------------------------------------------------------ plotting a beam

export function PlotBench({ beat, onDone }: Props<PlotBeat>) {
  const bind = useBind();
  const j = useJudge();
  const e = useMemo(() => own(beat.equation, beat.letters, bind), [beat, bind]);
  const shown = useMemo(() => (beat.shown ?? []).map((s) => own(s, beat.letters, bind)), [beat, bind]);
  const [pts, setPts] = useState<Point[]>([]);
  const [bad, setBad] = useState<Point | null>(null);
  const done = pts.length >= 2;
  const eqText = showEq(e, beat.letters);
  const marks: Mark[] = [
    ...pts.map((p) => ({ p, kind: beat.slot === 0 ? ("a" as const) : ("b" as const) })),
    ...(bad ? [{ p: bad, kind: "bad" as const }] : []),
  ];

  return (
    <Bench
      prompt={<Rich text={fill(beat.prompt, bind)} letters={beat.letters} />}
      say={j.say}
      hints={beat.hints} show={beat.show}
      bind={bind}
      solved={j.solved}
      onDone={onDone}
      wide
    >
      <div className="flex flex-1 items-center gap-[3cqw]">
        <Graph
          grid={beat.grid}
          letters={beat.letters}
          axisNames={axisNames(bind, beat.letters, GATE_THINGS)}
          beams={[...shown.map((s) => ({ eq: s, slot: 0 as const })), ...(done ? [{ eq: e, slot: beat.slot }] : [])]}
          marks={marks}
          size={40}
          onPick={
            done
              ? undefined
              : (p) => {
                  if (pts.some((q) => q.x === p.x && q.y === p.y)) return j.note("You've placed that one. Pick a different point.");
                  const r = checkPoint(e, p, beat.letters);
                  if (!r.ok) {
                    setBad(p);
                    return j.miss(`${r.say} That point isn't on this beam.`);
                  }
                  setBad(null);
                  const now = [...pts, p];
                  setPts(now);
                  if (now.length < 2) j.good(`${pt(p)} fits. One more point.`);
                  else {
                    sfx.laser();
                    j.done(`Two points fix the beam. Every point on it fits ${eqText}.`);
                  }
                }
          }
        />
        <div className="flex flex-col gap-[1.2cqw]">
          <p className="text-[1.3em]">
            <span style={{ color: beat.slot === 0 ? "var(--beam-a)" : "var(--beam-b)" }}>●</span> <Eq>{eqText}</Eq>
          </p>
          <table className="math border-collapse text-[1.2em]">
            <tbody>
              {beat.letters.map((l, r) => (
                <tr key={l}>
                  <th className="border border-[var(--chalk-dim)]/40 px-[1cqw] py-[0.3cqw] font-normal">
                    <i>{l}</i>
                  </th>
                  {[0, 1].map((i) => (
                    <td key={i} className="w-[5cqw] border border-[var(--chalk-dim)]/40 px-[1cqw] py-[0.3cqw] text-center">
                      {pts[i] ? (r === 0 ? pts[i].x : pts[i].y) : ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="max-w-[30cqw] text-[max(0.95em,10.5px)] text-[var(--chalk-dim)]">
            Choose a point on the screen where the equation is true. Pick a value for one letter and work out the other.
          </p>
        </div>
      </div>
    </Bench>
  );
}

// ------------------------------------------------------------------ finding the crossing

export function CrossBench({ beat, onDone }: Props<CrossBeat>) {
  const bind = useBind();
  const j = useJudge();
  const eqs = useMemo(() => beat.equations.map((s) => own(s, beat.letters, bind)), [beat, bind]);
  const [cut, setCut] = useState<Point | null>(null);
  const [bad, setBad] = useState<Point | null>(null);
  const val = (thing: string) => (cut ? (bind[thing] === beat.letters[0] ? cut.x : cut.y) : 0);

  return (
    <Bench prompt={beat.prompt} say={j.say} hints={beat.hints} show={beat.show} bind={bind} solved={j.solved} onDone={onDone} wide>
      <div className="flex flex-1 items-center gap-[3cqw]">
        <Graph
          grid={beat.grid}
          letters={beat.letters}
          axisNames={axisNames(bind, beat.letters, GATE_THINGS)}
          beams={[
            { eq: eqs[0], slot: 0 },
            { eq: eqs[1], slot: 1 },
          ]}
          marks={cut ? [{ p: cut, kind: "cut" }] : bad ? [{ p: bad, kind: "bad" }] : []}
          size={40}
          onPick={
            cut
              ? undefined
              : (p) => {
                  const on = eqs.map((e) => checkPoint(e, p, beat.letters).ok);
                  if (on[0] && on[1]) {
                    setCut(p);
                    sfx.laser();
                    return j.done(`${pt(p)} is on both beams, so it fits both clues at once.`);
                  }
                  setBad(p);
                  if (on[0] || on[1])
                    j.miss(`${pt(p)} is on the ${on[0] ? "red" : "amber"} beam, but not the ${on[0] ? "amber" : "red"} one. It fits only one clue.`);
                  else j.miss(`${pt(p)} isn't on either beam.`);
                }
          }
        />
        <div className="flex flex-col gap-[1cqw] text-[1.25em]">
          <p>
            <span className="text-[var(--beam-a)]">●</span> <Eq>{showEq(eqs[0], beat.letters)}</Eq>
          </p>
          <p>
            <span className="text-[var(--beam-b)]">●</span> <Eq>{showEq(eqs[1], beat.letters)}</Eq>
          </p>
          {cut && (
            <dl className="mt-[1cqw] grid grid-cols-[auto_auto] gap-x-[1.5cqw] gap-y-[0.4cqw] rounded-[0.5cqw] border border-[var(--go)]/40 px-[1.2cqw] py-[0.8cqw]">
              {beat.ask.map((a) => (
                <div key={a.thing} className="contents">
                  <dt>{a.label}</dt>
                  <dd className="math text-[var(--go)]">
                    <i>{bind[a.thing]}</i> = {val(a.thing)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </Bench>
  );
}

// ------------------------------------------------------------------ a crossing no graph can read

const num = (q: Q) => q.n / q.d;

export function BlurBench({ beat, onDone }: Props<BlurBeat>) {
  const j = useJudge();
  const eqs = useMemo(() => beat.equations.map((s) => own(s, beat.letters)), [beat]);
  const cross = useMemo(() => {
    const s = solvePair(eqs[0], eqs[1], beat.letters);
    return s ? { x: num(s[beat.letters[0]]), y: num(s[beat.letters[1]]) } : null;
  }, [eqs, beat.letters]);
  const [tried, setTried] = useState<Point | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const marks: Mark[] = tried ? [{ p: tried, kind: "bad" }, ...(cross ? [{ p: cross, kind: "blur" as const }] : [])] : [];

  return (
    <Bench prompt={tried ? beat.ask : beat.prompt} say={j.say} hints={beat.hints} show={beat.show} solved={j.solved} onDone={onDone} wide>
      <div className="flex flex-1 items-center gap-[3cqw]">
        <Graph
          grid={beat.grid}
          letters={beat.letters}
          beams={[
            { eq: eqs[0], slot: 0 },
            { eq: eqs[1], slot: 1 },
          ]}
          marks={marks}
          size={36}
          decimals
          onPick={
            tried
              ? undefined
              : (p) => {
                  // A first try here is the lesson, not a mistake: no alarm.
                  setTried(p);
                  const off = cross ? Math.hypot(p.x - cross.x, p.y - cross.y) : 9;
                  if (off < 1e-9) return j.tell(`${pt(p)} is exact. You can't have read that off the screen, so you worked it out. Good.`);
                  if (off < 0.25) return j.tell(`${pt(p)} is a good guess, and a guess is all the screen can give. The lock wants the exact numbers.`);
                  if (!Number.isInteger(p.x) || !Number.isInteger(p.y)) return j.tell(`${pt(p)} isn't where they cross. And look: the crossing isn't on a grid point at all.`);
                  const on = eqs.map((e) => checkPoint(e, p, beat.letters).ok);
                  j.tell(
                    on[0] || on[1]
                      ? `${pt(p)} is on the ${on[0] ? "red" : "amber"} beam only. Look at the crossing: it isn't on a grid point at all.`
                      : `${pt(p)} isn't on either beam. Look at the crossing: it isn't on a grid point at all.`,
                  );
                }
          }
        />
        <div className="flex flex-col gap-[1cqw] text-[1.2em]">
          <p>
            <span className="text-[var(--beam-a)]">●</span> <Eq>{showEq(eqs[0], beat.letters)}</Eq>
          </p>
          <p>
            <span className="text-[var(--beam-b)]">●</span> <Eq>{showEq(eqs[1], beat.letters)}</Eq>
          </p>
          {tried && (
            <div className="mt-[0.6cqw] flex flex-col gap-[0.7cqw]">
              {beat.options.map((o, i) => (
                <button
                  key={o.text}
                  type="button"
                  disabled={j.solved}
                  onClick={() => {
                    setPicked(i);
                    if (o.correct) j.done(o.reply);
                    else j.miss(o.reply);
                  }}
                  className={`heist-focus max-w-[30cqw] rounded-[0.5cqw] border-[0.12cqw] px-[1.2cqw] py-[0.6cqw] text-left text-[max(0.85em,10.5px)] transition ${picked === i && o.correct ? "border-[var(--go)] text-[var(--go)]" : picked === i ? "border-[#ff8a80]/70" : "border-[var(--chalk-dim)]/40 hover:bg-white/10"}`}
                >
                  {o.text}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Bench>
  );
}

// ------------------------------------------------------------------ the laser hall

const READS: { kind: Kind; text: string }[] = [
  { kind: "unique", text: "At exactly one point" },
  { kind: "none", text: "Nowhere: they never meet" },
  { kind: "infinite", text: "Anywhere along the beam" },
];

export function HallBench({ beat, onDone }: Props<HallBeat>) {
  const j = useJudge();
  const doors = useMemo(
    () =>
      beat.doors.map((d) => {
        const eqs = [own(d.equations[0], beat.letters), own(d.equations[1], beat.letters)] as [ReturnType<typeof own>, ReturnType<typeof own>];
        return { ...d, eqs, kind: kindOf(eqs, beat.letters), sol: solvePair(eqs[0], eqs[1], beat.letters) };
      }),
    [beat],
  );
  const [at, setAt] = useState(0);
  const [read, setRead] = useState<(Kind | null)[]>(doors.map(() => null));
  const [cut, setCut] = useState<Point | null>(null);
  const [bad, setBad] = useState<Point | null>(null);
  const door = doors[at];
  const needsCut = read[at] === "unique" && !cut;

  /** Another door, another question: what Nani said about the last one goes. */
  const turnTo = (i: number) => {
    setAt(i);
    setBad(null);
    j.clear();
  };

  const finish = (r: (Kind | null)[], c: Point | null) => {
    if (r.every(Boolean) && c) j.done("All three doors read. Door C is the way through: Bunty cuts at (2, 3).");
  };

  return (
    <Bench prompt={beat.prompt} say={j.say} hints={beat.hints} show={beat.show} solved={j.solved} onDone={onDone} wide>
      <div className="flex flex-1 items-center gap-[3cqw]">
        <Graph
          key={door.id}
          grid={beat.grid}
          letters={beat.letters}
          beams={[
            { eq: door.eqs[0], slot: 0 },
            { eq: door.eqs[1], slot: 1, ghost: door.kind === "infinite" },
          ]}
          marks={door.kind === "unique" && cut ? [{ p: cut, kind: "cut" }] : bad && needsCut ? [{ p: bad, kind: "bad" }] : []}
          size={36}
          onPick={
            needsCut
              ? (p) => {
                  const on = door.eqs.map((e) => checkPoint(e, p, beat.letters).ok);
                  if (on[0] && on[1]) {
                    setCut(p);
                    sfx.laser();
                    j.good(`Cut at ${pt(p)}. Both beams die.`);
                    finish(read, p);
                    return;
                  }
                  setBad(p);
                  j.miss(on[0] || on[1] ? `${pt(p)} is on only one beam. The cutter would trip the other.` : `${pt(p)} isn't on either beam.`);
                }
              : undefined
          }
        />
        <div className="flex flex-1 flex-col gap-[1.2cqw]">
          <div className="flex gap-[0.6cqw]" role="tablist">
            {doors.map((d, i) => (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={i === at}
                onClick={() => {
                  sfx.select();
                  turnTo(i);
                }}
                className={`heist-focus font-rozha rounded-t-[0.5cqw] border-b-[0.25cqw] px-[1.4cqw] py-[0.4cqw] text-[1.2em] ${i === at ? "border-[var(--brass)] bg-white/10" : "border-transparent text-[var(--chalk-dim)] hover:bg-white/5"}`}
              >
                {d.label} {read[i] ? "✓" : ""}
              </button>
            ))}
          </div>
          <div className="text-[1.25em]">
            <p>
              <span className="text-[var(--beam-a)]">●</span> <Eq>{door.equations[0]}</Eq>
            </p>
            <p>
              <span className="text-[var(--beam-b)]">●</span> <Eq>{door.equations[1]}</Eq>
            </p>
          </div>
          <p className="text-[var(--chalk-dim)]">Where can the cutter hit both beams?</p>
          <div className="flex flex-col items-start gap-[0.6cqw]">
            {READS.map((r) => {
              const mine = read[at] === r.kind;
              return (
                <button
                  key={r.kind}
                  type="button"
                  disabled={!!read[at]}
                  onClick={() => {
                    if (r.kind !== door.kind) return j.miss(beat.wrongReads[door.kind][r.kind] ?? "Look again.");
                    const now = read.map((k, i) => (i === at ? r.kind : k));
                    setRead(now);
                    const say =
                      r.kind === "unique"
                        ? "Yes: they cross once. Now choose the crossing point for Bunty."
                        : r.kind === "none"
                          ? "Yes: parallel beams. No point fits both, so this door can't be cut."
                          : "Yes: one beam lies right on top of the other. Every point on it fits both.";
                    j.good(say);
                    finish(now, cut);
                  }}
                  className={`heist-focus rounded-[0.5cqw] border px-[1.2cqw] py-[0.45cqw] text-left transition disabled:cursor-default ${mine ? "border-[var(--go)] bg-[var(--go)]/15 text-[var(--go)]" : "border-[var(--chalk-dim)]/40 hover:bg-white/10 disabled:opacity-40"}`}
                >
                  {r.text}
                </button>
              );
            })}
          </div>
          {read[at] && at < doors.length - 1 && !needsCut && (
            <Btn tone="ghost" className="self-start" onClick={() => turnTo(at + 1)}>
              Next door
            </Btn>
          )}
          {read[at] && at === doors.length - 1 && read.some((r) => !r) && (
            <Btn tone="ghost" className="self-start" onClick={() => turnTo(read.findIndex((r) => !r))}>
              Back to the door you skipped
            </Btn>
          )}
        </div>
      </div>
    </Bench>
  );
}

// ------------------------------------------------------------------ the fuse room

type Verdict = "cross" | "parallel" | "same";
const VERDICT_OF: Record<Kind, Verdict> = { unique: "cross", none: "parallel", infinite: "same" };

function RatioCell({
  real,
  onRight,
  onWrong,
  onNote,
  label,
}: {
  real: Q | null;
  onRight: () => void;
  onWrong: (s: string) => void;
  onNote: (s: string) => void;
  label: string;
}) {
  const [text, setText] = useState("");
  const [ok, setOk] = useState(false);
  /** The answer last marked, so pressing Enter and then leaving the box judges it once, not twice. */
  const judged = useRef("");
  const check = () => {
    if (ok || !text.trim() || text.trim() === judged.current) return;
    judged.current = text.trim();
    const r = checkRatio(text, real);
    if (r.ok) {
      setOk(true);
      setText(showQ(r.value));
      sfx.dial();
      onRight();
    } else if (r.slip) onNote(r.say);
    else onWrong(r.say);
  };
  return (
    <input
      value={text}
      aria-label={label}
      readOnly={ok}
      onChange={(e) => setText(e.target.value)}
      onBlur={check}
      onKeyDown={(e) => e.key === "Enter" && !e.repeat && check()}
      placeholder="?"
      className={`math heist-focus w-[6.5cqw] rounded-[0.4cqw] border bg-[var(--bp-deep)]/80 px-[0.6cqw] py-[0.25cqw] text-center text-[1.1em] pointer-coarse:py-[1cqw] ${ok ? "border-[var(--go)] text-[var(--go)]" : "border-[var(--chalk-dim)]/40"}`}
    />
  );
}

export function RatioBench({ beat, onDone }: Props<RatioBeat>) {
  const j = useJudge();
  const rows = useMemo(
    () =>
      beat.pairs.map((p) => {
        const e = [own(p.equations[0], beat.letters), own(p.equations[1], beat.letters)] as [ReturnType<typeof own>, ReturnType<typeof own>];
        return { ...p, r: ratios(e[0], e[1], beat.letters), kind: kindOf(e, beat.letters) };
      }),
    [beat],
  );
  const [right, setRight] = useState<number[]>(rows.map(() => 0));
  const [verdict, setVerdict] = useState<(Verdict | null)[]>(rows.map(() => null));
  const [pull, setPull] = useState<boolean[]>(rows.map(() => false));
  const allRead = verdict.every(Boolean);

  const explain = (i: number) => {
    const { r } = rows[i];
    const a = r.a ? showQ(r.a) : "—",
      b = r.b ? showQ(r.b) : "—",
      c = r.c ? showQ(r.c) : "—";
    if (rows[i].kind === "unique") return `a₁/a₂ = ${a} but b₁/b₂ = ${b}. The first two ratios differ, so the lines cross.`;
    if (rows[i].kind === "infinite") return `All three ratios are ${a}. Every number is in proportion: it's the same line, written twice.`;
    return `a₁/a₂ = b₁/b₂ = ${a}, but c₁/c₂ = ${c}. Same slope, different line: parallel.`;
  };

  return (
    <Bench prompt={allRead ? beat.pullPrompt : beat.prompt} say={j.say} hints={beat.hints} show={beat.show} solved={j.solved} onDone={onDone} wide>
      <table className="w-full border-collapse text-[1.02em]">
        <thead>
          <tr className="text-left text-[var(--chalk-dim)]">
            <th className="py-[0.3cqw] font-normal">Pair</th>
            <th className="font-normal">
              <Eq>a₁/a₂</Eq>
            </th>
            <th className="font-normal">
              <Eq>b₁/b₂</Eq>
            </th>
            <th className="font-normal">
              <Eq>c₁/c₂</Eq>
            </th>
            <th className="font-normal">The lines…</th>
            {allRead && <th className="font-normal">Pull?</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id} className="border-t border-[var(--chalk-dim)]/20">
              <td className="py-[0.7cqw] pr-[1.2cqw]">
                <div className="font-rozha text-[max(0.9em,10.5px)] text-[var(--brass)]">{row.label}</div>
                <div className="text-[1.08em] leading-tight">
                  <Eq>{row.equations[0]}</Eq>
                  <span className="sr-only"> and </span>
                  <br />
                  <Eq>{row.equations[1]}</Eq>
                </div>
              </td>
              {(["a", "b", "c"] as const).map((k) => (
                <td key={k} className="pr-[0.8cqw]">
                  <RatioCell
                    label={`${row.label}, ${k}1 over ${k}2`}
                    real={row.r[k]}
                    onRight={() => {
                      setRight((rt) => rt.map((n, m) => (m === i ? n + 1 : n)));
                      j.good(right[i] === 2 ? "Right. All three are in: so what do its lines do?" : "Right.");
                    }}
                    onWrong={j.miss}
                    onNote={j.note}
                  />
                </td>
              ))}
              <td>
                <div className="flex gap-[0.4cqw]">
                  {(["cross", "parallel", "same"] as Verdict[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      disabled={right[i] < 3 || !!verdict[i]}
                      onClick={() => {
                        if (v !== VERDICT_OF[row.kind]) return j.miss(`Not ${v === "same" ? "the same line" : v}. ${explain(i)}`);
                        setVerdict(verdict.map((x, m) => (m === i ? v : x)));
                        j.good(explain(i));
                      }}
                      className={`heist-focus rounded-[0.4cqw] border px-[0.7cqw] py-[0.2cqw] text-[max(0.92em,10.5px)] disabled:cursor-default pointer-coarse:min-h-[5.4cqw] pointer-coarse:px-[1cqw] ${verdict[i] === v ? "border-[var(--go)] bg-[var(--go)]/15 text-[var(--go)]" : "border-[var(--chalk-dim)]/40 hover:bg-white/10 disabled:opacity-35"}`}
                    >
                      {v === "cross" ? "cross" : v === "parallel" ? "are parallel" : "are the same"}
                    </button>
                  ))}
                </div>
              </td>
              {allRead && (
                <td className="text-center">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={pull[i]}
                    aria-label={`Pull ${row.label}`}
                    disabled={j.solved}
                    onClick={() => {
                      sfx.dial();
                      setPull(pull.map((p, m) => (m === i ? !p : p)));
                    }}
                    className={`heist-focus relative h-[3.4cqw] w-[2.2cqw] rounded-[0.4cqw] border bg-[#2b2f33] ${pull[i] ? "border-[var(--go)] shadow-[0_0_0.8cqw_var(--go)]" : "border-[var(--chalk-dim)]/50"}`}
                  >
                    <span
                      className={`absolute left-[0.25cqw] right-[0.25cqw] h-[1.3cqw] rounded-[0.25cqw] bg-[var(--brass)] transition-all ${pull[i] ? "bottom-[0.25cqw]" : "top-[0.25cqw]"}`}
                    />
                  </button>
                  <div aria-hidden className={`mt-[0.2cqw] text-[max(0.85em,10.5px)] font-semibold ${pull[i] ? "text-[var(--go)]" : "text-[var(--chalk-dim)]"}`}>
                    {pull[i] ? "Yes" : "No"}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!allRead && (
        <p className="mt-[0.9cqw] flex flex-wrap gap-x-[2cqw] text-[max(0.95em,10.5px)] text-[var(--chalk-dim)]">
          <span className="text-[var(--brass)]">Remember</span>
          {beat.remember.map((r) => (
            <span key={r}>
              <Eq>{r.split(": ")[0]}</Eq>: {r.split(": ")[1]}
            </span>
          ))}
        </p>
      )}
      {allRead && !j.solved && (
        <div className="mt-[1cqw]">
          <Btn
            onClick={() => {
              const live = rows.map((r) => r.kind !== "none");
              const wrongOn = rows.filter((_, i) => pull[i] && !live[i]);
              const missed = rows.filter((_, i) => !pull[i] && live[i]);
              if (wrongOn.length) return j.miss(`${wrongOn[0].label} has no common solution: its lines are parallel. Pulling a dead fuse trips the alarm.`);
              if (missed.length)
                return j.miss(
                  missed[0].kind === "infinite"
                    ? `${missed[0].label} is live too. Same line means infinitely many solutions, and that counts as consistent.`
                    : `${missed[0].label} is live: its lines cross, so it has a solution.`,
                );
              sfx.lever();
              j.done("Click. The cameras go dark. Pairs 1 and 2 were consistent; 3 and 4 were not.");
            }}
          >
            Pull the fuses
          </Btn>
        </div>
      )}
    </Bench>
  );
}

// ------------------------------------------------------------------ typed answers and choices

export function AnswerBench({ beat, onDone }: Props<AnswerBeat>) {
  const j = useJudge();
  const [vals, setVals] = useState<string[]>(beat.fields.map(() => ""));
  const [checked, setChecked] = useState(false);
  const ready = !j.solved && vals.every((v) => v.trim());
  const check = () => {
    const parsed = vals.map(parseQ);
    if (parsed.some((p) => !p)) return j.note("Type numbers only, like 36 or 12.");
    const right = beat.fields.every((f, i) => qEq(parsed[i]!, parseQ(f.value)!));
    if (!right) return j.miss(beat.wrong);
    setChecked(true);
    j.done("Checked against both equations.");
  };
  return (
    <Bench prompt={<Rich text={beat.prompt} />} say={j.say} hints={beat.hints} show={beat.show} solved={j.solved} onDone={onDone}>
      <div className="flex flex-1 flex-col justify-center gap-[1.2cqw]">
        {beat.fields.map((f, i) => (
          <label key={f.label} className="flex items-center gap-[1.2cqw] text-[1.2em]">
            <span className="w-[20cqw]">
              <Rich text={f.label} />
            </span>
            {f.unit && <span className="text-[var(--chalk-dim)]">{f.unit}</span>}
            <input
              value={vals[i]}
              readOnly={j.solved}
              onKeyDown={(e) => e.key === "Enter" && !e.repeat && ready && check()}
              onChange={(e) => setVals(vals.map((v, m) => (m === i ? e.target.value : v)))}
              inputMode="decimal"
              className="math heist-focus w-[10cqw] rounded-[0.4cqw] border border-[var(--chalk-dim)]/40 bg-[var(--bp-deep)]/80 px-[0.8cqw] py-[0.3cqw] text-[1.15em]"
            />
          </label>
        ))}
        {!j.solved && (
          <div>
            <Btn
              disabled={!ready}
              onClick={check}
            >
              Check
            </Btn>
          </div>
        )}
        {checked && (
          <ul className="math text-[1.15em] text-[var(--go)]">
            {beat.check.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </div>
    </Bench>
  );
}

export function ChoiceBench({ beat, onDone }: Props<ChoiceBeat>) {
  const j = useJudge();
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <Bench prompt={beat.prompt} say={j.say} hints={beat.hints} show={beat.show} solved={j.solved} onDone={onDone}>
      <div className="flex flex-1 items-center gap-[1.6cqw]">
        {beat.options.map((o, i) => (
          <button
            key={o.text}
            type="button"
            disabled={j.solved}
            onClick={() => {
              setPicked(i);
              if (o.correct) j.done(o.reply);
              else j.miss(o.reply);
            }}
            className={`heist-focus math min-w-[12cqw] rounded-[0.6cqw] border-[0.15cqw] px-[2cqw] py-[1.2cqw] text-[1.5em] transition ${picked === i && o.correct ? "border-[var(--go)] text-[var(--go)]" : picked === i ? "border-[#ff8a80]/70" : "border-[var(--chalk-dim)]/40 hover:bg-white/10"}`}
          >
            {o.text}
          </button>
        ))}
      </div>
    </Bench>
  );
}
