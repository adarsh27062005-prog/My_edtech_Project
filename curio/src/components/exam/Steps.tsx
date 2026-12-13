"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { countWords, findPoints, markEquation, markNumber, readNumber } from "@/exam/mark";
import type { ChoiceStep, DrawStep, EquationStep, NumberStep, OrderStep, PickStep, PlotStep, Question, Step, WriteStep } from "@/exam/types";
import { judgeDrawing } from "@/workshop/drawing";
import type { Board } from "@/workshop/circuit";
import { toNumber } from "@/heist/math/rational";
import CircuitPad from "./CircuitPad";
import GraphPad from "./GraphPad";

/** What a finished step leaves behind. */
export interface Outcome {
  got: number;
  /** How it was reached: first time, after a miss, or shown by the marker. */
  how: "right" | "late" | "shown";
  note?: string;
  /** The student's own words, for a written answer. */
  text?: string;
  board?: Board;
}
interface Props<S extends Step> {
  step: S;
  /** In a paper there is one go at each step, as in the exam. */
  once: boolean;
  btn: string;
  done: (o: Outcome) => void;
}

const OPTION = "w-full rounded-md bg-white px-4 py-2.5 text-left leading-snug ring-1 ring-[#2b2420]/20 transition-colors enabled:hover:bg-[#eef3f9] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2d5f9a] disabled:opacity-45";
export const BTN = "rounded-md px-5 py-2.5 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2d5f9a] disabled:opacity-40";
const QUIET = "rounded px-2 py-2 text-[0.95rem] underline decoration-dotted underline-offset-4 focus-visible:outline-3 focus-visible:outline-[#2d5f9a]";

/** Counts misses. First miss: what went wrong. Second: the hint as well. Third: the right line. */
function useTries(step: Step, once: boolean, done: (o: Outcome) => void) {
  const [miss, setMiss] = useState(0);
  const [say, setSay] = useState<string[]>([]);
  return {
    miss,
    say,
    clear: () => setSay([]),
    /** Doesn't cost anything: a typing problem. */
    slip: (text: string) => setSay([text]),
    right: (note?: string, extra?: Partial<Outcome>) => done({ got: miss ? 0 : step.marks, how: miss ? "late" : "right", note, ...extra }),
    wrong: (why?: string, extra?: Partial<Outcome>) => {
      if (once || miss >= 2) return done({ got: 0, how: "shown", note: why, ...extra });
      setMiss(miss + 1);
      const lines = [...new Set([why, (!why || miss > 0) && step.hint])].filter((x): x is string => !!x);
      setSay(lines.length ? lines : ["That isn't it. Read the step again and try once more."]);
    },
    show: (extra?: Partial<Outcome>) => done({ got: 0, how: "shown", ...extra }),
  };
}

function Reply({ say, miss, onShow }: { say: string[]; miss: number; onShow: () => void }) {
  if (!say.length) return null;
  return (
    <div role="status" className="mt-4 rounded-md border-l-4 border-[#b8432f] bg-[#fbeae4] px-4 py-3 leading-relaxed">
      {say.map((s) => (
        <p key={s}>{s}</p>
      ))}
      {miss > 0 && (
        <button type="button" onClick={onShow} className={`${QUIET} -ml-2`}>
          Show me this step
        </button>
      )}
    </div>
  );
}

/** Same order every time this step is drawn, and a new one for the next question. */
function useShuffled<T>(xs: T[], keep = false) {
  const [order] = useState(() => {
    const a = xs.map((_, i) => i);
    if (!keep) for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  });
  return order.map((i) => xs[i]);
}

function Choice({ step, once, done }: Props<ChoiceStep>) {
  const t = useTries(step, once, done);
  const [out, setOut] = useState<string[]>([]);
  const options = useShuffled(step.options, step.fixed);
  return (
    <>
      <ol className="flex flex-col gap-2">
        {options.map((o, k) => (
          <li key={o.text}>
            <button
              type="button"
              data-num={k + 1}
              disabled={out.includes(o.text)}
              onClick={() => {
                if (o.right) return t.right(o.why);
                setOut([...out, o.text]);
                t.wrong(o.why);
              }}
              data-letter={`${"ABCDEF"[k]}.`}
              className={`${OPTION} flex gap-2 before:font-semibold before:content-[attr(data-letter)]`}
            >
              <span>{o.text}</span>
            </button>
          </li>
        ))}
      </ol>
      <Reply say={t.say} miss={t.miss} onShow={() => t.show({ note: step.options.find((o) => o.right)!.why })} />
    </>
  );
}

function Pick({ step, once, btn, done }: Props<PickStep>) {
  const t = useTries(step, once, done);
  const [on, setOn] = useState<string[]>([]);
  const options = useShuffled(step.options);
  const want = step.options.filter((o) => o.right);
  const all = `Use these: ${want.map((o) => o.text.replace(/\.$/, "")).join("; ")}.`;
  const check = () => {
    const bad = step.options.find((o) => on.includes(o.text) && !o.right);
    const missed = want.filter((o) => !on.includes(o.text));
    if (!bad && !missed.length) return t.right("Good plan. Now turn it into sentences.");
    t.wrong(bad ? `“${bad.text}” ${bad.why}` : missed.length === 1 ? "Right so far. One more is missing." : `Right so far. ${missed.length} more are missing.`, once || t.miss >= 2 ? { note: `${bad ? `“${bad.text}” ${bad.why} ` : ""}${all}` } : undefined);
  };
  return (
    <>
      <ol className="flex flex-col gap-2">
        {options.map((o, k) => (
          <li key={o.text}>
            <button
              type="button"
              role="checkbox"
              aria-checked={on.includes(o.text)}
              data-num={k + 1}
              onClick={() => {
                t.clear();
                setOn(on.includes(o.text) ? on.filter((x) => x !== o.text) : [...on, o.text]);
              }}
              className={`${OPTION} flex gap-3 ${on.includes(o.text) ? "bg-[#dbe7f5]! ring-2 ring-[#2d5f9a]!" : ""}`}
            >
              <span aria-hidden className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm border-2 text-sm leading-none ${on.includes(o.text) ? "border-[#2d5f9a] bg-[#2d5f9a] text-white" : "border-[#2b2420]/40"}`}>
                {on.includes(o.text) && "✓"}
              </span>
              {o.text}
            </button>
          </li>
        ))}
      </ol>
      <Reply say={t.say} miss={t.miss} onShow={() => t.show({ note: all })} />
      <button type="button" disabled={!on.length} onClick={check} className={`mt-4 ${BTN} ${btn}`}>
        Check my plan
      </button>
    </>
  );
}

const coarse = (f: () => void) => {
  const m = matchMedia("(pointer: coarse)");
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
/** A phone's own keyboard hides half the page and buries = and /. So on touch we bring our own keys. */
const useTouch = () => useSyncExternalStore(coarse, () => matchMedia("(pointer: coarse)").matches, () => false);

function MathInput({ value, onChange, label, keys, wide, auto = true }: { value: string; onChange: (v: string) => void; label: string; keys: string[]; wide?: boolean; auto?: boolean }) {
  const touch = useTouch();
  const box = useRef<HTMLInputElement>(null);
  const put = (k: string) => {
    const el = box.current;
    const [a, b] = [el?.selectionStart ?? value.length, el?.selectionEnd ?? value.length];
    const next = k === "⌫" ? value.slice(0, a === b ? Math.max(0, a - 1) : a) + value.slice(b) : value.slice(0, a) + k + value.slice(b);
    const caret = k === "⌫" ? (a === b ? Math.max(0, a - 1) : a) : a + k.length;
    onChange(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  };
  return (
    <>
      <input
        ref={box}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        autoFocus={auto && !touch}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        inputMode={touch ? "none" : undefined}
        className={`math min-w-0 rounded-md bg-white px-3 py-2 text-xl ring-1 ring-[#2b2420]/35 focus:outline-3 focus:outline-[#2d5f9a] ${wide ? "w-full" : "w-32"}`}
      />
      {touch && (
        <div className="grid basis-full grid-cols-6 gap-1.5 pt-1" role="group" aria-label="Keys">
          {[...keys, "⌫"].map((k) => (
            <button key={k} type="button" aria-label={k === "⌫" ? "Delete" : k} onPointerDown={(e) => e.preventDefault()} onClick={() => put(k)} className="math min-h-11 rounded-md bg-white text-xl ring-1 ring-[#2b2420]/25 active:bg-[#dbe7f5]">
              {k}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

function Numbers({ step, once, btn, done }: Props<NumberStep>) {
  const t = useTries(step, once, done);
  const [text, setText] = useState("");
  const [unit, setUnit] = useState<string>();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return t.slip("Type your answer first.");
        const m = markNumber(step, text, unit);
        if (m.ok) t.right();
        else if (m.slip) t.slip(m.say!);
        else t.wrong(m.say);
      }}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xl">
        <span className="math">{step.label} =</span>
        <MathInput value={text} onChange={setText} label={`${step.label} equals`} keys={[...DIGITS, ".", "/", "−"]} />
        {step.unit && <span>{step.unit}</span>}
      </div>
      {step.units && (
        <div role="radiogroup" aria-label="Unit" className="mt-3 flex flex-wrap gap-2">
          {step.units.options.map((u) => (
            <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => setUnit(u)} className={`rounded-md px-3 py-2 ring-1 focus-visible:outline-3 focus-visible:outline-[#2d5f9a] ${unit === u ? "bg-[#dbe7f5] ring-2 ring-[#2d5f9a]" : "bg-white ring-[#2b2420]/20 hover:bg-[#eef3f9]"}`}>
              {u}
            </button>
          ))}
        </div>
      )}
      <Reply say={t.say} miss={t.miss} onShow={() => t.show()} />
      <button type="submit" className={`mt-4 ${BTN} ${btn}`}>
        Check
      </button>
    </form>
  );
}

function Equation({ step, once, btn, done }: Props<EquationStep>) {
  const t = useTries(step, once, done);
  const [text, setText] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return t.slip("Type the equation first.");
        const m = markEquation(step, text);
        if (m.ok) t.right();
        else if (m.slip) t.slip(m.say!);
        else t.wrong(m.say);
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <MathInput wide value={text} onChange={setText} label="Your equation" keys={[...step.letters, "=", "+", "−", "(", ")", "/", ...DIGITS]} />
      </div>
      <Reply say={t.say} miss={t.miss} onShow={() => t.show()} />
      <button type="submit" className={`mt-4 ${BTN} ${btn}`}>
        Check
      </button>
    </form>
  );
}

function Order({ step, once, done }: Props<OrderStep>) {
  const [lost, setLost] = useState(0);
  const [say, setSay] = useState("");
  const [at, setAt] = useState(0);
  const lines = useShuffled(step.lines);
  return (
    <>
      {at > 0 && (
        <ol className="nb-ink mb-3 flex flex-col gap-1 text-lg text-[#1d3f8f]!">
          {step.lines.slice(0, at).map((l) => (
            <li key={l.text}>{l.text}</li>
          ))}
        </ol>
      )}
      <ol className="flex flex-col gap-2">
        {lines
          .filter((l) => step.lines.indexOf(l) >= at)
          .map((l, k) => (
            <li key={l.text}>
              <button
                type="button"
                data-num={k + 1}
                onClick={() => {
                  if (step.lines.indexOf(l) !== at) {
                    setLost(lost + 1);
                    return setSay(`${l.early}${lost ? ` ${step.hint ?? ""}` : ""}`);
                  }
                  setSay("");
                  if (at + 1 === step.lines.length) return done({ got: Math.max(0, step.marks - lost), how: lost ? "late" : "right", note: lost ? `Each line out of order cost a mark${once ? "" : ". Try this proof again tomorrow"}.` : "Every line in its place." });
                  setAt(at + 1);
                }}
                className={OPTION}
              >
                {l.text}
              </button>
            </li>
          ))}
      </ol>
      <Reply say={say ? [say] : []} miss={lost} onShow={() => done({ got: 0, how: "shown" })} />
    </>
  );
}

function Write({ step, btn, done }: Props<WriteStep>) {
  const [text, setText] = useState("");
  const [first, setFirst] = useState<number | null>(null);
  const [ticks, setTicks] = useState<boolean[] | null>(null);
  const [say, setSay] = useState("");
  const words = countWords(text);
  const [lo, hi] = step.words;
  const got = ticks ? step.points.reduce((s, p, i) => s + (ticks[i] ? p.marks : 0), 0) : 0;
  if (!ticks)
    return (
      <div data-own-keys>
        <textarea
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Your answer"
          rows={hi > 60 ? 10 : hi > 14 ? 6 : 2}
          className="nb-ink w-full resize-y rounded-md bg-white px-4 py-3 text-lg leading-8 text-[#1d3f8f]! ring-1 ring-[#2b2420]/30 focus:outline-3 focus:outline-[#2d5f9a]"
        />
        <p className={`text-sm ${words > hi * 1.3 ? "text-[#a33521]" : "opacity-75"}`} aria-live="off">
          {words} {words === 1 ? "word" : "words"}. {lo === 1 ? "One word is enough." : `Aim for ${lo} to ${hi}.`}
        </p>
        {first !== null && (
          <ul className="mt-2 list-disc pl-5 text-[0.95rem] leading-relaxed opacity-85">
            {step.points.map((p) => (
              <li key={p.text}>{p.text}</li>
            ))}
          </ul>
        )}
        {say && (
          <p role="status" className="mt-3 rounded-md border-l-4 border-[#b8432f] bg-[#fbeae4] px-4 py-3">
            {say}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (words < Math.min(4, lo)) return setSay("Write what you can first, even if it isn't perfect. Half an answer still earns marks.");
              setSay("");
              setTicks(findPoints(step, text));
            }}
            className={`${BTN} ${btn}`}
          >
            Mark my answer
          </button>
          <button type="button" onClick={() => done({ got: first ?? 0, how: "shown" })} className={QUIET}>
            I don&apos;t know. Show me a good answer
          </button>
        </div>
      </div>
    );
  return (
    <div>
      <p className="leading-relaxed">
        The marker wants these points. I ticked the ones I could find in your answer, but I only look for words. Read your answer again and correct my ticks. Be strict with yourself.
      </p>
      <p className="nb-ink mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md bg-white px-4 py-2 text-lg leading-7 text-[#1d3f8f]! ring-1 ring-[#2b2420]/15">{text}</p>
      <ul className="mt-3 flex flex-col gap-2">
        {step.points.map((p, i) => (
          <li key={p.text}>
            <button
              type="button"
              role="checkbox"
              aria-checked={ticks[i]}
              onClick={() => setTicks(ticks.map((x, k) => (k === i ? !x : x)))}
              className={`${OPTION} flex gap-3 ${ticks[i] ? "bg-[#e6f2e6]! ring-[#3f8a52]!" : ""}`}
            >
              <span aria-hidden className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm border-2 text-sm leading-none ${ticks[i] ? "border-[#3f8a52] bg-[#3f8a52] text-white" : "border-[#2b2420]/40"}`}>
                {ticks[i] && "✓"}
              </span>
              <span className="flex-1">{p.text}</span>
              <span className="text-[#a33521]">{p.marks}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" data-primary onClick={() => done({ got: first ?? got, how: (first ?? got) >= step.marks ? "right" : "late", text })} className={`${BTN} ${btn}`}>
          {first === null ? `Give me ${got} out of ${step.marks}` : "Done"}
        </button>
        {(got < step.marks || first !== null) && (
          <button
            type="button"
            onClick={() => {
              setFirst(first ?? got);
              setTicks(null);
            }}
            className={QUIET}
          >
            Improve my answer first
          </button>
        )}
      </div>
      {first !== null && <p className="mt-2 text-sm opacity-75">Your mark stays at {first}, from your first try. The better answer goes on your sheet.</p>}
    </div>
  );
}

function Draw({ step, once, btn, done }: Props<DrawStep>) {
  const t = useTries(step, once, done);
  const [board, setBoard] = useState<Board>({});
  const [look, setLook] = useState<string[]>([]);
  return (
    <>
      <CircuitPad
        size={step.size}
        tools={step.tools}
        board={board}
        look={look}
        onChange={(b) => {
          setBoard(b);
          setLook([]);
          t.clear();
        }}
      />
      <p className="mt-2 text-sm opacity-75">Choose a symbol, then tap a space between two dots. Tap a cell again to turn it round.</p>
      <Reply say={t.say} miss={t.miss} onShow={() => t.show({ board: step.answer })} />
      <button
        type="button"
        onClick={() => {
          if (!Object.keys(board).length) return t.slip("The paper is still empty. Draw the circuit first.");
          const j = judgeDrawing(board, step.spec);
          if (j.ok) return t.right("A marker would be happy with that diagram.", { board });
          setLook(j.look ?? []);
          t.wrong(j.say, { board: step.answer });
        }}
        className={`mt-4 ${BTN} ${btn}`}
      >
        Check my diagram
      </button>
    </>
  );
}

function Plot({ step, once, btn, done, q, drawn }: Props<PlotStep> & { q: Question; drawn: number[] }) {
  const t = useTries(step, once, done);
  const g = q.graph!;
  const line = g.lines[step.line];
  const [ys, setYs] = useState(line.points.map(() => ""));
  const [tabled, setTabled] = useState(!!line.full);
  const [dots, setDots] = useState<{ x: number; y: number }[]>([]);
  const val = (v: number) => String(v).replace("-", "−");
  const same = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
  const mark = (p: { x: number; y: number }) => {
    if (dots.some((d) => same(d, p))) return;
    const hit = line.points.find((x) => same(x, p));
    if (hit) {
      t.clear();
      const next = [...dots, p];
      if (next.length === line.points.length) return t.right("All the points are in one straight line. That's how you know your table is right.");
      return setDots(next);
    }
    const turned = line.points.find((x) => x.x !== x.y && Math.abs(x.x - p.y) < 1e-6 && Math.abs(x.y - p.x) < 1e-6);
    t.wrong(`You marked (${val(p.x)}, ${val(p.y)}), and that isn't in the table. ${turned ? `For (${val(turned.x)}, ${val(turned.y)}), go along first and then up or down.` : "Go along to the first number, then up or down to the second."}`);
  };
  return (
    <>
      <table className="math mb-3 border-collapse bg-white text-lg">
        <tbody>
          {(["x", "y"] as const).map((k) => (
            <tr key={k}>
              <th scope="row" className="border border-[#2b2420]/40 px-3 py-1 font-normal italic">{k === "x" ? g.xName : g.yName}</th>
              {line.points.map((p, i) => (
                <td key={i} className="border border-[#2b2420]/40 px-3 py-1 text-center">
                  {k === "x" || tabled ? (
                    val(p[k])
                  ) : (
                    <input
                      value={ys[i]}
                      autoFocus={i === 0}
                      onChange={(e) => setYs(ys.map((v, j) => (j === i ? e.target.value : v)))}
                      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.form ?? document.getElementById("table-check"))?.click()}
                      aria-label={`y when x is ${p.x}`}
                      inputMode="text"
                      autoComplete="off"
                      className="w-14 rounded bg-[#eef3f9] px-1 py-1 text-center focus:outline-3 focus:outline-[#2d5f9a]"
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {tabled ? (
        <div data-own-keys>
          <GraphPad graph={g} done={drawn} dots={dots} onMark={mark} />
          <p className="mt-1 text-sm opacity-75">
            {dots.length} of {line.points.length} points marked. The line draws itself after the last one.
          </p>
        </div>
      ) : null}
      <Reply say={t.say} miss={t.miss} onShow={() => t.show()} />
      {!tabled && (
        <button
          id="table-check"
          type="button"
          onClick={() => {
            if (ys.some((y) => !y.trim())) return t.slip("Fill in every y first.");
            const read = ys.map(readNumber);
            if (read.some((y) => !y)) return t.slip("Type a number in each box, like 4 or −2.");
            const bad = line.points.findIndex((p, i) => Math.abs(toNumber(read[i]!) - p.y) > 1e-9);
            if (bad < 0) {
              t.clear();
              return setTabled(true);
            }
            t.wrong(`When x = ${val(line.points[bad].x)}, y isn't ${ys[bad].trim().replace("-", "−")}. Put x = ${val(line.points[bad].x)} into ${line.label} and work out y.`);
          }}
          className={`mt-2 ${BTN} ${btn}`}
        >
          Check my table
        </button>
      )}
    </>
  );
}

/** One step of a question. Give it a new `key` for each step, so it starts clean. */
export default function StepView(p: { step: Step; q: Question; drawn: number[]; once: boolean; btn: string; done: (o: Outcome) => void }) {
  const { step, once, btn, done } = p;
  // For the browser tests, which answer from here. Never in a released build.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as { __exam: unknown }).__exam = { step, q: p.q };
  }, [step, p.q]);
  switch (step.kind) {
    case "choice":
      return <Choice {...{ step, once, btn, done }} />;
    case "pick":
      return <Pick {...{ step, once, btn, done }} />;
    case "number":
      return <Numbers {...{ step, once, btn, done }} />;
    case "equation":
      return <Equation {...{ step, once, btn, done }} />;
    case "order":
      return <Order {...{ step, once, btn, done }} />;
    case "write":
      return <Write {...{ step, once, btn, done }} />;
    case "draw":
      return <Draw {...{ step, once, btn, done }} />;
    case "plot":
      return <Plot {...{ step, once, btn, done }} q={p.q} drawn={p.drawn} />;
  }
}
