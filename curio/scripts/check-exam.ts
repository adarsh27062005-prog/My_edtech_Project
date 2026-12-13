/**
 * Checks the exam practice: run `npx jiti scripts/check-exam.ts` in curio/.
 * Every topic is made hundreds of times. Each question is answered the right way and with every
 * mistake it knows, its equations are solved again, and every sum on the answer sheet is redone.
 */
import { existsSync, readFileSync } from "node:fs";
import { PAPERS, TOPICS } from "../src/exam/index";
import { countWords, findPoints, markEquation, markNumber, readEquation, readNumber } from "../src/exam/mark";
import { marksOf, type CircuitDrawing, type EquationStep, type Extract, type Lesson, type NumberStep, type Question, type Topic } from "../src/exam/types";
import { formsOf, isReady, nextOf, type TopicRecord } from "../src/exam/store";
import { eqn, solvePair, type Equation } from "../src/heist/math/linear";
import { toNumber } from "../src/heist/math/rational";
import { judgeDrawing } from "../src/workshop/drawing";

let checks = 0, bad = 0, sums = 0;
const ok = (cond: unknown, what: string) => {
  checks++;
  if (!cond && bad++ < 40) console.log("✗ " + what);
};
const seeded = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Works out every "a = b" on the sheet where both sides are plain numbers. */
const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
function value(side: string): number | null {
  let s = side.replace(/(\d),(?=\d)/g, "$1").replace(/(\d)\s*(?:Ω m|Ω|units?|square units|kWh|rupees|[AVJCsh°]|m²)(?![a-zA-Z])/g, "$1").replace(/(\))\s*h(?![a-z])/g, "$1");
  s = s.replace(/[₹°]/g, "").replace(/½/g, "0.5").replace(/¼/g, "0.25").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
  s = s.replace(/[⁻⁰¹²³⁴-⁹]+/g, (m) => "**(" + [...m].map((c) => SUP[c]).join("") + ")").replace(/(\d)\(/g, "$1*(").replace(/\.$/, "").trim();
  s = s.replace(/\*\*\*\(/g, "**(");
  if (!/\d/.test(s) || !/^[\d+\-*/(). ]+$/.test(s)) return null;
  try {
    return Function(`"use strict"; return (${s})`)() as number;
  } catch {
    return null;
  }
}
function redo(lines: string[], where: string) {
  for (const l of lines)
    for (const part of l.split(/,\s(?!\d{3})|:\s|, so |\. | and | is not |;/)) {
      const sides = part.split("=").map((x) => value(x.trim()));
      for (let i = 1; i < sides.length; i++) {
        const [a, b] = [sides[i - 1], sides[i]];
        if (a === null || b === null) continue;
        sums++;
        ok(Math.abs(a - b) <= 0.006 * Math.max(1, Math.abs(b)), `${where}: "${part.trim()}" (${a} and ${b})`);
      }
    }
}
/** A bad pattern in printed text: double spaces from empty parts, "1x", "+ −3", undefined. */
const tidy = (s: string, where: string) => ok(!/undefined|NaN|Infinity|null|\b1[xy]\b|\+ −|− −|[^0-9/.]1[xyk]\b|\ba (iron|8|11)\b/.test(s.replace(/[(/]1\b/g, "")), `${where}: untidy "${s}"`);

/** The story text is only on the developer's computer, so this runs where it can. */
const book = existsSync("public/story-text/footprints.json") ? (JSON.parse(readFileSync("public/story-text/footprints.json", "utf8")).paragraphs as { page: number; text: string }[]) : null;
function passage(x: Extract, where: string) {
  if (!book) return;
  const ps = book.slice(x.from, x.to + 1);
  const flat = (t: string) => t.toLowerCase().replace(/[^a-z ]/g, "").trim();
  ok(flat(ps[0].text).startsWith(flat(x.start)), `${where}: the extract starts "${ps[0].text.slice(0, 30)}", not "${x.start}"`);
  ok(flat(ps.at(-1)!.text).endsWith(flat(x.end)), `${where}: the extract ends "${ps.at(-1)!.text.slice(-30)}", not "${x.end}"`);
  const pages = [...new Set(ps.map((p) => p.page))];
  ok(x.page === `p. ${pages.join("–")}`, `${where}: the extract is on page ${pages.join("–")}, not ${x.page}`);
}
/** Solves the printed circuit corner by corner, knowing nothing about series and parallel. */
function circuit(f: CircuitDrawing, want: { label: string; answer: number }[], where: string) {
  const root: Record<string, string> = Object.fromEntries(Object.keys(f.at).map((k) => [k, k]));
  const top = (k: string): string => (root[k] === k ? k : top(root[k]));
  for (const e of f.edges) if (e.kind === "wire") root[top(e.a)] = top(e.b);
  const battery = f.edges.find((e) => e.kind === "battery")!;
  const [lo, hi, V] = [top(battery.a), top(battery.b), parseFloat(battery.text!)];
  const rs = f.edges.filter((e) => e.kind === "resistor").map((e) => ({ a: top(e.a), b: top(e.b), R: parseFloat(e.text!) }));
  const v: Record<string, number> = { [lo]: V, [hi]: 0 };
  const free = [...new Set(rs.flatMap((x) => [x.a, x.b]))].filter((k) => k !== lo && k !== hi);
  for (const k of free) v[k] = V / 2;
  for (let i = 0; i < 4000; i++)
    for (const k of free) {
      const near = rs.filter((x) => x.a === k || x.b === k);
      v[k] = near.reduce((s, x) => s + v[x.a === k ? x.b : x.a] / x.R, 0) / near.reduce((s, x) => s + 1 / x.R, 0);
    }
  const I = rs.reduce((s, x) => s + (x.a === lo ? (V - v[x.b]) / x.R : x.b === lo ? (V - v[x.a]) / x.R : 0), 0);
  const ab = Math.abs(v[top("A")] - v[top("B")]);
  const is = (label: string, k: number, real: number) => ok(Math.abs(want.filter((w) => w.label === label)[k].answer - real) < 0.02, `${where}: ${label} is ${real} in the figure, marked as ${want.filter((w) => w.label === label)[k].answer}`);
  is("R", 0, ab / I);
  is("R", 1, V / I);
  is("I", 0, I);
  is("V", 0, ab);
}

function question(q: Question, t: Topic, where: string) {
  ok(Math.abs(marksOf(q) - t.marks) < 1e-9, `${where}: worth ${marksOf(q)}, not ${t.marks}`);
  for (const s of [q.ask, ...(q.show ?? [])]) tidy(s, where);
  if (q.extract) passage(q.extract, where);
  if (q.figure) circuit(q.figure, q.steps.flatMap((s) => (s.kind === "number" ? [{ label: s.label, answer: Number(s.answer) }] : [])), where);
  const found: Record<string, Equation[]> = {};
  for (const [i, s] of q.steps.entries()) {
    const at = `${where} step ${i + 1} (${s.kind})`;
    tidy(s.ask, at);
    s.ink.forEach((x) => tidy(x, at));
    redo(s.ink, at);
    if (s.kind === "choice" || s.kind === "pick") {
      const right = s.options.filter((o) => o.right);
      ok(s.kind === "pick" ? right.length >= 2 && right.length < s.options.length : right.length === 1, `${at}: ${right.length} right options`);
      ok(new Set(s.options.map((o) => o.text)).size === s.options.length, `${at}: two options say the same: ${s.options.map((o) => o.text).join(" | ")}`);
      ok(s.options.every((o) => o.why.trim()), `${at}: an option has no reply`);
      s.options.forEach((o) => tidy(o.text, at));
    } else if (s.kind === "number") {
      const u = s.units?.right;
      if (s.units) ok(s.units.options.includes(s.units.right), `${at}: the right unit isn't offered`);
      ok(markNumber(s, s.answer, u).ok, `${at}: its own answer ${s.answer} is refused`);
      const v = toNumber(readNumber(s.answer)!);
      ok(Math.abs(v) < 1e7 && String(Number(v.toFixed(3))).replace(/[-.]/g, "").length <= 9, `${at}: an ugly answer ${s.answer}`);
      if (s.units) ok(!markNumber(s, s.answer, s.units.options.find((x) => x !== u)).ok, `${at}: a wrong unit passes`);
      const wrong = markNumber(s, String(v + 1), u);
      ok(!wrong.ok, `${at}: ${v + 1} passes for ${v}`);
      for (const m of s.mistakes ?? []) {
        const r = markNumber(s, m.value, u);
        ok(!r.ok, `${at}: the mistake ${m.value} is the right answer (${s.answer})`);
      }
    } else if (s.kind === "equation") {
      for (const a of s.accept) ok(markEquation(s, a).ok, `${at}: its own answer is refused: ${a}`);
      for (const m of s.mistakes ?? []) {
        const r = markEquation(s, m.eq);
        ok(!r.ok && r.say, `${at}: the mistake ${m.eq} passes or says nothing (${s.accept[0]})`);
      }
      const e = readEquation(s.accept[0], s.letters);
      if ("form" in e && s.letters.length === 2 && !s.exact) (found[s.letters.join()] ??= []).push({ lhs: e.form, rhs: eqn(0, 0, 0).rhs, form: e.form });
    } else if (s.kind === "write") {
      ok(findPoints(s, s.model).every(Boolean), `${at}: the model answer misses "${s.points.filter((_, k) => !findPoints(s, s.model)[k]).map((p) => p.text).join('", "')}"`);
      const w = countWords(s.model);
      ok(w >= s.words[0] * 0.9 && w <= s.words[1] * 1.15, `${at}: the model answer has ${w} words, asked for ${s.words.join("–")}`);
      ok(findPoints(s, "I do not know the answer to this question at all.").filter(Boolean).length === 0, `${at}: nonsense earns a mark`);
      ok(Math.abs(s.points.reduce((a, p) => a + p.marks, 0) - s.marks) < 1e-9, `${at}: the points don't add up to ${s.marks}`);
    } else if (s.kind === "draw") {
      const r = judgeDrawing(s.answer, s.spec);
      ok(r.ok, `${at}: its own drawing is refused: ${r.ok ? "" : r.say}`);
      ok(Object.values(s.answer).every((p) => s.tools.includes(p.kind as never)), `${at}: the drawing needs a symbol that isn't offered`);
    } else if (s.kind === "plot") {
      const g = q.graph!, l = g.lines[s.line];
      ok(l.points.length === 3 && new Set(l.points.map((p) => p.x)).size === 3, `${at}: three different points are needed`);
      const [p, o, r] = l.points;
      ok(Math.abs((o.y - p.y) * (r.x - p.x) - (r.y - p.y) * (o.x - p.x)) < 1e-9, `${at}: the points aren't in a line`);
      for (const c of l.points) ok(c.x >= g.x[0] && c.x <= g.x[1] && c.y >= g.y[0] && c.y <= g.y[1] && Number.isInteger(c.x / (g.xStep ?? 1)) && Number.isInteger(c.y / (g.yStep ?? 1)), `${at}: (${c.x}, ${c.y}) is off the grid`);
    } else {
      ok(s.lines.length >= 4 && s.lines.slice(1).every((l) => l.early), `${at}: a line has no reply`);
    }
  }
  // The pair the student writes must give the x and y the question marks as right.
  for (const [key, eqs] of Object.entries(found)) {
    if (eqs.length < 2 || ["solve", "substitute"].includes(q.id)) continue;
    const letters = key.split(",") as [string, string];
    const ans = solvePair(eqs[0], eqs[1], letters);
    ok(ans, `${where}: its equations have no single answer`);
    for (const s of q.steps) if (ans && s.kind === "number" && letters.includes(s.label)) ok(toNumber(ans[s.label]) === toNumber(readNumber(s.answer)!), `${where}: ${s.label} should be ${toNumber(ans[s.label])}, marked as ${s.answer}`);
  }
}
function lesson(l: Lesson, t: Topic, where: string) {
  if (l.extract) passage(l.extract, `${where} lesson`);
  if (l.figure) circuit(l.figure, [{ label: "R", answer: 3 }, { label: "R", answer: 5 }, { label: "I", answer: 2 }, { label: "V", answer: 6 }], `${where} lesson`);
  const given = l.steps.reduce((s, x) => s + (x.marks ?? 0), 0);
  ok(Math.abs(given - t.marks) < 1e-9, `${where}: the worked example gives ${given} marks, not ${t.marks}`);
  for (const s of l.steps) redo(s.ink ?? [], `${where} lesson`);
  ok(l.keep.length > 30, `${where}: no rule to keep`);
}

const ids: string[] = [];
for (const [ch, topics] of Object.entries(TOPICS)) {
  for (const t of topics) {
    const where = `${ch}/${t.id}`;
    ids.push(where);
    lesson(t.lesson, t, where);
    let longest = 0, choices = 0;
    const seen = new Set<string>();
    for (let k = 0; k < (t.count ?? 600); k++) {
      const q = t.make(seeded(k * 7919 + 13), k);
      seen.add(q.ask + (q.show ?? []).join() + JSON.stringify([q.graph?.lines, q.figure, q.extract]));
      question(q, t, `${where} #${k}`);
      for (const s of q.steps)
        if (s.kind === "choice" && !s.fixed && s.options.some((o) => o.text.length > 12)) {
          choices++;
          const right = s.options.find((o) => o.right)!.text.length;
          if (s.options.every((o) => o.right || o.text.length < right)) longest++;
        }
    }
    // Every sort of question has to turn up, and nobody is "ready" before they have all come out right.
    const forms = formsOf(t);
    ok(forms >= 2 && (!t.count || forms === t.count), `${where}: ${forms} sorts of question`);
    let rec: TopicRecord = { n: 0, right: [], got: 0, of: 0 };
    const met = new Set<number>();
    for (let turn = 0; turn < forms; turn++) {
      ok(!isReady(t, rec), `${where}: ready after ${turn} of ${forms}`);
      const n = nextOf(t, rec);
      met.add(n % forms);
      rec = { ...rec, n: n + 1, right: [...rec.right, n % forms] };
    }
    ok(met.size === forms && isReady(t, rec), `${where}: met ${met.size} of ${forms} sorts`);
    ok(seen.size >= (t.count ?? 8), `${where}: only ${seen.size} different questions`);
    if (choices > 3) ok(longest / choices <= 0.6, `${where}: the right option is the longest ${Math.round((100 * longest) / choices)}% of the time`);
  }
  for (const [i, p] of PAPERS[ch as keyof typeof PAPERS].entries()) {
    const total = p.reduce((s, id) => s + topics.find((t) => t.id === id)!.marks, 0);
    ok(total === 20, `${ch} paper ${i + 1} adds up to ${total}`);
  }
}

// The reader of typed answers.
const num: NumberStep = { kind: "number", marks: 1, label: "H", ask: "", ink: [], answer: "3600000", units: { right: "J", options: ["J", "W"] } };
for (const s of ["3600000", "36,00,000", "3,600,000", "3.6 x 10^6", "3.6×10⁶", "3.6 * 10^6"]) ok(markNumber({ ...num, units: undefined }, s).ok, `"${s}" should be read as 3.6 million`);
ok(markNumber({ ...num, units: undefined, answer: "2/3" }, "0.67").ok, "0.67 should do for 2/3");
ok(!markNumber({ ...num, units: undefined, answer: "200" }, "201").ok, "201 should not do for 200");
ok(!markNumber({ kind: "number", marks: 1, label: "I", ask: "", ink: [], answer: "4", units: { right: "A", options: ["A", "V"] } }, "4").ok, "a missing unit should be asked for");
const frac: EquationStep = { kind: "equation", marks: 1, letters: ["x", "y"], ask: "", ink: [], accept: ["(x+1)/y = 1/2"] };
for (const s of ["(x + 1)/y = 1/2", "2(x+1) = y", "2x + 2 = y", "2x − y = −2", "(x+1) / y = 2/4", "1/2 = (x+1)/y"]) ok(markEquation(frac, s).ok, `"${s}" should be accepted`);
for (const s of ["x + 1/y = 1/2", "x/(y+1) = 1/2", "x+1 = 2y"]) ok(!markEquation(frac, s).ok, `"${s}" should be refused`);

const alone: EquationStep = { kind: "equation", marks: 1, letters: ["x", "y"], ask: "", ink: [], accept: ["y = 7 - 2x"], alone: "y" };
for (const s of ["y = 7 − 2x", "7 - 2x = y", "y = -2x + 7"]) ok(markEquation(alone, s).ok, `"${s}" has y by itself`);
for (const s of ["2x + y = 7", "-y = 2x - 7", "y - 7 = -2x"]) ok(!markEquation(alone, s).ok, `"${s}" doesn't have y by itself`);

console.log(bad ? `${bad} of ${checks} checks failed.` : `All ${checks} exam checks passed (${ids.length} topics, ${sums} sums read).`);
process.exit(bad ? 1 : 0);
