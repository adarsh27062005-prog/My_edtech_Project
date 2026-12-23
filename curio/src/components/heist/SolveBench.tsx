"use client";

import { useMemo, useState } from "react";
import { sfx } from "@/game/audio/sound";
import { checkValue, elimLever, elimStep1, kindOf, own, subStep1, subStep2, type ElimStep1, type SubStep1 } from "@/heist/check";
import { scaleEquation, showEq, showLin, showQ, type Equation, type Kind } from "@/heist/math/linear";
import { q, type Q } from "@/heist/math/rational";
import type { SolveBeat } from "@/heist/types";
import { EquationInput } from "./EquationInput";
import { Bench, Btn, Eq, useJudge } from "./ui";

type Judge = ReturnType<typeof useJudge>;
type Pair = [Equation, Equation];

/** A finished step, kept on screen as working: the way it would look in a notebook. */
function Done({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-baseline gap-[1cqw]">
      <span className="font-rozha w-[1.6cqw] text-[var(--brass)]">{n}</span>
      <span className="text-[1.12em]">{children}</span>
    </li>
  );
}

function Step({ n, title, children }: { n: number; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[0.7cqw] rounded-[0.6cqw] border border-[var(--brass)]/40 bg-[var(--bp-deep)]/55 px-[1.2cqw] py-[0.9cqw]">
      <p className="flex items-baseline gap-[1cqw]">
        <span className="font-rozha w-[1.6cqw] text-[var(--brass)]">{n}</span>
        <span>{title}</span>
      </p>
      <div className="pl-[2.6cqw]">{children}</div>
    </div>
  );
}

const KIND_CHOICES: { kind: Kind; text: string }[] = [
  { kind: "unique", text: "Exactly one solution" },
  { kind: "none", text: "No solution at all" },
  { kind: "infinite", text: "Infinitely many solutions" },
];

/** When every letter cancels: is that statement true or false, and what does it mean? */
function Vanished({ n, statement, kind, j, onRight }: { n: number; statement: string; kind: Kind; j: Judge; onRight: () => void }) {
  return (
    <Step
      n={n}
      title={
        <>
          Every letter cancelled out, leaving <Eq>{statement}</Eq>. What does that tell you about this pair?
        </>
      }
    >
      <div className="flex flex-wrap gap-[0.6cqw]">
        {KIND_CHOICES.map((c) => (
          <button
            key={c.kind}
            type="button"
            onClick={() => {
              if (c.kind === kind) return onRight();
              if (kind === "infinite")
                j.miss(
                  c.kind === "none"
                    ? `${statement} is true, not false. A true statement with no letters left means every pair of values fits.`
                    : "If there were one answer, a letter would be left to find. Here none is left, and the statement is true.",
                );
              else
                j.miss(
                  c.kind === "infinite"
                    ? `${statement} is false. No values of the letters can ever make it true.`
                    : "If there were one answer, a letter would be left to find. Here none is left, and the statement is false.",
                );
            }}
            className="heist-focus rounded-[0.5cqw] border border-[var(--chalk-dim)]/40 px-[1.1cqw] py-[0.4cqw] hover:bg-white/10"
          >
            {c.text}
          </button>
        ))}
      </div>
    </Step>
  );
}

function Readout({ beat, sol }: { beat: SolveBeat; sol: Record<string, Q> }) {
  return (
    <dl className="grid grid-cols-[auto_auto] gap-x-[1.6cqw] gap-y-[0.3cqw] self-start rounded-[0.5cqw] border border-[var(--go)]/45 px-[1.4cqw] py-[0.8cqw] text-[1.15em]">
      {beat.letters.map((l) => (
        <div key={l} className="contents">
          <dt className="first-letter:uppercase">{beat.meaning[l]}</dt>
          <dd className="math text-[var(--go)]">
            <i>{l}</i> = {showQ(sol[l])}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Solving for the two letters once the pair is down to one letter (shared by both machines). */
function FinishSolve({
  n,
  first,
  firstFrom,
  second,
  secondFrom,
  eqs,
  beat,
  j,
  onSolved,
}: {
  n: number;
  first: string;
  firstFrom: string;
  second: string;
  secondFrom: (v: Q) => React.ReactNode;
  eqs: Pair;
  beat: SolveBeat;
  j: Judge;
  onSolved: (sol: Record<string, Q>) => void;
}) {
  const [a, setA] = useState<Q | null>(null);
  const [b, setB] = useState<Q | null>(null);
  return (
    <>
      {a === null ? (
        <Step
          n={n}
          title={
            <>
              Solve <Eq>{firstFrom}</Eq>. What is <Eq>{first}</Eq>?
            </>
          }
        >
          <EquationInput
            small
            numberOnly
            letters={[]}
            placeholder={`${first} =`}
            onSubmit={(t) => {
              const r = checkValue(t, first, eqs, beat.letters);
              if (!r.ok) return j.verdict(r);
              setA(r.value);
              j.good(`${first} = ${showQ(r.value)}. Now the other letter.`);
            }}
          />
        </Step>
      ) : (
        <Done n={n}>
          <Eq>{`${first} = ${showQ(a)}`}</Eq>
        </Done>
      )}
      {b !== null && (
        <Done n={n + 1}>
          <Eq>{`${second} = ${showQ(b)}`}</Eq>
        </Done>
      )}
      {a !== null && b === null && (
        <Step
          n={n + 1}
          title={
            <>
              Put <Eq>{`${first} = ${showQ(a)}`}</Eq> back in: {secondFrom(a)}. What is <Eq>{second}</Eq>?
            </>
          }
        >
          <EquationInput
            small
            numberOnly
            letters={[]}
            placeholder={`${second} =`}
            onSubmit={(t) => {
              const r = checkValue(t, second, eqs, beat.letters);
              if (!r.ok) return j.verdict(r);
              setB(r.value);
              onSolved({ [first]: a, [second]: r.value });
            }}
          />
        </Step>
      )}
    </>
  );
}

// ------------------------------------------------------------------ substitution

function Substitution({ beat, eqs, kind, j }: { beat: SolveBeat; eqs: Pair; kind: Kind; j: Judge }) {
  const [s1, setS1] = useState<SubStep1 | null>(null);
  const [s2, setS2] = useState<{ text: string; vanished: boolean } | null>(null);
  const [sol, setSol] = useState<Record<string, Q> | null>(null);
  const [read, setRead] = useState(false);

  return (
    <ol className="flex flex-col gap-[0.8cqw]">
      {!s1 ? (
        <Step n={1} title="Pick either equation and get one letter on its own.">
          <EquationInput
            letters={beat.letters}
            placeholder={`${beat.letters[1]} = …`}
            onSubmit={(t) => {
              const r = subStep1(t, eqs, beat.letters);
              if (!r.ok) return j.verdict(r);
              setS1(r.value);
              j.good(`From equation (${r.value.from + 1}): ${r.value.v} = ${showLin(r.value.expr, beat.letters)}.`);
            }}
          />
        </Step>
      ) : (
        <Done n={1}>
          From (<Eq>{`${s1.from + 1}`}</Eq>): <Eq>{`${s1.v} = ${showLin(s1.expr, beat.letters)}`}</Eq>
        </Done>
      )}

      {s1 && !s2 && (
        <Step
          n={2}
          title={
            <>
              Replace <Eq>{s1.v}</Eq> in equation ({2 - s1.from}), <Eq>{beat.equations[1 - s1.from]}</Eq>, with{" "}
              <Eq>{`(${showLin(s1.expr, beat.letters)})`}</Eq>. Write the equation you get.
            </>
          }
        >
          <EquationInput
            letters={beat.letters}
            placeholder={`only ${s1.w} left`}
            onSubmit={(t) => {
              const r = subStep2(t, s1, eqs, beat.letters);
              if (!r.ok) return j.verdict(r);
              const simplified = showEq(r.value.eq, beat.letters);
              setS2({ text: simplified, vanished: r.value.vanished });
              if (r.value.vanished) j.good("Look at what's left.");
              else j.good(`Good: only ${s1.w} is left. One letter, one equation.`);
            }}
          />
        </Step>
      )}
      {s1 && s2 && (
        <Done n={2}>
          <Eq>{s2.text}</Eq>
        </Done>
      )}

      {s1 && s2?.vanished && !read && (
        <Vanished
          n={3}
          statement={s2.text}
          kind={kind}
          j={j}
          onRight={() => {
            setRead(true);
            j.done(
              kind === "infinite"
                ? "Infinitely many solutions: the two equations are the same line. This lock can't tell which answer you mean."
                : "No solution: the lines are parallel. Nothing can open this lock.",
            );
          }}
        />
      )}
      {read && (
        <Done n={3}>{kind === "infinite" ? "A true statement: infinitely many solutions (dependent pair)." : "A false statement: no solution (inconsistent pair)."}</Done>
      )}

      {s1 && s2 && !s2.vanished && (
        <FinishSolve
          n={3}
          first={s1.w}
          firstFrom={s2.text}
          second={s1.v}
          secondFrom={() => <Eq>{`${s1.v} = ${showLin(s1.expr, beat.letters)}`}</Eq>}
          eqs={eqs}
          beat={beat}
          j={j}
          onSolved={(s) => {
            setSol(s);
            sfx.lever();
            j.done(`Check: both equations hold for ${beat.letters.map((l) => `${l} = ${showQ(s[l])}`).join(" and ")}.`);
          }}
        />
      )}
      {sol && <Readout beat={beat} sol={sol} />}
    </ol>
  );
}

// ------------------------------------------------------------------ elimination

function Dial({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const step = (d: number) => {
    sfx.dial();
    let v = value + d;
    if (v === 0) v += d;
    onChange(Math.max(-12, Math.min(12, v)));
  };
  return (
    <div className="flex items-center gap-[0.5cqw]" aria-label={label}>
      <button type="button" onClick={() => step(-1)} aria-label={`${label}: down`} className="heist-focus h-[2.6cqw] w-[2.6cqw] rounded-full border border-[var(--chalk-dim)]/40 hover:bg-white/10">
        −
      </button>
      <div className="math flex h-[4cqw] w-[4cqw] items-center justify-center rounded-full border-[0.3cqw] border-[var(--brass)] bg-[#1b1d20] text-[1.5em] shadow-[inset_0_0.3cqw_0.8cqw_rgba(0,0,0,0.6)]" aria-live="polite">
        ×{value < 0 ? `−${-value}` : value}
      </div>
      <button type="button" onClick={() => step(1)} aria-label={`${label}: up`} className="heist-focus h-[2.6cqw] w-[2.6cqw] rounded-full border border-[var(--chalk-dim)]/40 hover:bg-white/10">
        +
      </button>
    </div>
  );
}

function Elimination({ beat, eqs, kind, j }: { beat: SolveBeat; eqs: Pair; kind: Kind; j: Judge }) {
  const [k, setK] = useState<[number, number]>([1, 1]);
  const [s1, setS1] = useState<ElimStep1 | null>(null);
  const [res, setRes] = useState<{ eq: Equation; gone: string; op: "add" | "sub" } | null>(null);
  const [sol, setSol] = useState<Record<string, Q> | null>(null);
  const [read, setRead] = useState(false);
  const preview = [scaleEquation(eqs[0], q(k[0])), scaleEquation(eqs[1], q(k[1]))];
  const vanished = res && Object.keys(res.eq.form.coef).length === 0;
  const left = res ? beat.letters.find((l) => l !== res.gone)! : "";

  return (
    <ol className="flex flex-col gap-[0.8cqw]">
      {!s1 ? (
        <Step n={1} title="Turn the dials so one letter has the same number in both equations (ignore the sign).">
          <div className="flex flex-col gap-[0.6cqw]">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-[1.4cqw]">
                <Dial value={k[i]} label={`Multiplier for equation ${i + 1}`} onChange={(v) => setK(i === 0 ? [v, k[1]] : [k[0], v])} />
                <span className="text-[var(--chalk-dim)]">({i + 1})</span>
                <Eq className="text-[1.2em]">{showEq(preview[i], beat.letters)}</Eq>
              </div>
            ))}
            <div>
              <Btn
                onClick={() => {
                  const r = elimStep1(k[0], k[1], eqs, beat.letters);
                  if (!r.ok) return j.verdict(r);
                  setS1(r.value);
                  sfx.lever();
                  j.good(`${r.value.matched.join(" and ")} now ${r.value.matched.length > 1 ? "match" : "matches"}. Time for the lever.`);
                }}
              >
                Lock the dials
              </Btn>
            </div>
          </div>
        </Step>
      ) : (
        <Done n={1}>
          <Eq>{showEq(s1.scaled[0], beat.letters)}</Eq>
          <span className="px-[1cqw] text-[var(--chalk-dim)]">and</span>
          <Eq>{showEq(s1.scaled[1], beat.letters)}</Eq>
        </Done>
      )}

      {s1 && !res && (
        <Step n={2} title="Add the equations or subtract them, to knock out the matching letter.">
          <div className="flex gap-[1cqw]">
            {(["add", "sub"] as const).map((op) => (
              <Btn
                key={op}
                tone="chalk"
                onClick={() => {
                  const r = elimLever(op, s1, beat.letters);
                  if (!r.ok) return j.verdict(r);
                  sfx.lever();
                  setRes({ ...r.value, op });
                  const v = Object.keys(r.value.eq.form.coef).length === 0;
                  j.good(v ? "Look at what's left." : `The ${r.value.gone} is gone.`);
                }}
              >
                {op === "add" ? "Add: (1) + (2)" : "Subtract: (1) − (2)"}
              </Btn>
            ))}
          </div>
        </Step>
      )}
      {res && (
        <Done n={2}>
          {res.op === "add" ? "(1) + (2): " : "(1) − (2): "}
          <Eq>{showEq(res.eq, beat.letters)}</Eq>
        </Done>
      )}

      {res && vanished && !read && (
        <Vanished
          n={3}
          statement={showEq(res.eq, beat.letters)}
          kind={kind}
          j={j}
          onRight={() => {
            setRead(true);
            j.done(
              kind === "none"
                ? "No solution. The lines are parallel, so this lock can never open. It's a trap for guessers."
                : "Infinitely many solutions: both equations are the same line.",
            );
          }}
        />
      )}
      {read && <Done n={3}>{kind === "none" ? "A false statement: no solution (inconsistent pair)." : "A true statement: infinitely many solutions."}</Done>}

      {res && !vanished && (
        <FinishSolve
          n={3}
          first={left}
          firstFrom={showEq(res.eq, beat.letters)}
          second={res.gone}
          secondFrom={(v) => (
            <>
              equation (1) becomes <Eq>{beat.equations[0].replace(new RegExp(left, "g"), `(${showQ(v)})`)}</Eq>
            </>
          )}
          eqs={eqs}
          beat={beat}
          j={j}
          onSolved={(s) => {
            setSol(s);
            j.done(`Check: both equations hold for ${beat.letters.map((l) => `${l} = ${showQ(s[l])}`).join(" and ")}.`);
          }}
        />
      )}
      {sol && <Readout beat={beat} sol={sol} />}
    </ol>
  );
}

// ------------------------------------------------------------------ the bench

export function SolveBench({ beat, onDone }: { beat: SolveBeat; onDone: () => void }) {
  const j = useJudge();
  const eqs = useMemo(() => [own(beat.equations[0], beat.letters), own(beat.equations[1], beat.letters)] as Pair, [beat]);
  const kind = useMemo(() => kindOf(eqs, beat.letters), [eqs, beat.letters]);
  const [method, setMethod] = useState<"substitute" | "eliminate" | null>(beat.method === "choose" ? null : beat.method);

  return (
    <Bench
      prompt={
        <span className="flex items-baseline gap-[1.4cqw]">
          <span className="font-rozha text-[1.3em] text-[var(--brass)]">{beat.title}</span>
          <span className="text-[var(--chalk-dim)]">
            {method === "substitute" ? "Substitution" : method === "eliminate" ? "Elimination" : "Choose your method"}
          </span>
        </span>
      }
      say={j.say}
      hints={beat.hints} show={beat.show}
      solved={j.solved}
      onDone={onDone}
      wide
    >
      <div className="flex flex-1 gap-[2.4cqw]">
        <div className="flex w-[22cqw] shrink-0 flex-col gap-[0.6cqw] border-r border-[var(--chalk-dim)]/20 pr-[1.6cqw] text-[1.25em]">
          {eqs.map((e, i) => (
            <p key={i} className="flex items-baseline gap-[0.8cqw]">
              <Eq>{beat.equations[i]}</Eq>
              <span className="text-[max(0.8em,10.5px)] text-[var(--chalk-dim)]">({i + 1})</span>
            </p>
          ))}
          <p className="mt-[0.6cqw] text-[max(0.72em,10.5px)] leading-snug text-[var(--chalk-dim)]">
            {beat.letters.map((l) => `${l}: ${beat.meaning[l]}`).join(". ")}.
          </p>
        </div>
        <div className="flex-1">
          {method === null ? (
            <div className="flex h-full flex-col justify-center gap-[1.2cqw]">
              <p>Both methods open every lock. Which do you want?</p>
              <div className="flex gap-[1cqw]">
                <Btn onClick={() => setMethod("substitute")}>Substitution</Btn>
                <Btn onClick={() => setMethod("eliminate")}>Elimination</Btn>
              </div>
            </div>
          ) : method === "substitute" ? (
            <Substitution beat={beat} eqs={eqs} kind={kind} j={j} />
          ) : (
            <Elimination beat={beat} eqs={eqs} kind={kind} j={j} />
          )}
        </div>
      </div>
    </Bench>
  );
}
