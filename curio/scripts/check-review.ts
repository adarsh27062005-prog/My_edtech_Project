/**
 * Checks the cold-case question banks: every choice question has exactly one right answer and no
 * duplicate options, and thousands of generated maths questions are actually correct.
 * Run: npx jiti scripts/check-review.ts
 */
import { FOOTPRINTS_QUESTIONS } from "../src/review/footprints";
import { heistQuestions } from "../src/review/heist";
import { MELA_IDS, melaQuestions } from "../src/review/mela";
import type { Question } from "../src/review/types";

const problems: string[] = [];
const fail = (m: string) => problems.push(m);

function checkShape(q: Question, where: string) {
  if (q.kind === "choice") {
    if (q.options.filter((o) => o.right).length !== 1) fail(`${where} ${q.id}: needs exactly one right option`);
    if (new Set(q.options.map((o) => o.text)).size !== q.options.length) fail(`${where} ${q.id}: duplicate options: ${q.options.map((o) => o.text).join(" | ")}`);
    if (q.options.some((o) => !o.why)) fail(`${where} ${q.id}: an option has no explanation`);
  }
  if (!q.ref) fail(`${where} ${q.id}: no NCERT reference`);
}

const ids = new Set<string>();
for (const q of FOOTPRINTS_QUESTIONS) {
  if (ids.has(q.id)) fail(`footprints: duplicate id ${q.id}`);
  ids.add(q.id);
  checkShape(q, "footprints");
}

// Parse "−2x + 5y = 9" back into numbers, to check generated answers independently.
function parse(s: string): [number, number, number] {
  const t = s.replace(/−/g, "-").replace(/\s+/g, "");
  const [l, r] = t.split("=");
  const coef = (v: string) => {
    const m = l.match(new RegExp(`([+-]?\\d*)${v}`));
    if (!m) return 0;
    return m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : Number(m[1]);
  };
  return [coef("x"), coef("y"), Number(r)];
}

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const counts: Record<string, number> = {};
for (let n = 0; n < 2000; n++) {
  for (const q of heistQuestions((xs) => [...xs.slice(n % xs.length), ...xs.slice(0, n % xs.length)], rnd)) {
    counts[q.id] = (counts[q.id] ?? 0) + 1;
    checkShape(q, `heist #${n}`);
    if (q.kind === "solve") {
      const [x, y] = q.answer;
      for (const s of q.show) {
        const [a, b, c] = parse(s);
        if (a * x + b * y !== c) fail(`heist #${n} solve: (${x}, ${y}) doesn't satisfy ${s}`);
      }
      if (!Number.isInteger(x) || !Number.isInteger(y)) fail(`heist #${n} solve: non-whole answer`);
    }
    if (q.id === "heist-kind" && q.kind === "choice" && q.show) {
      const [[a1, b1, c1], [a2, b2, c2]] = q.show.map(parse);
      const truth = a1 * b2 !== a2 * b1 ? 0 : a1 * c2 === a2 * c1 && b1 * c2 === b2 * c1 ? 2 : 1;
      const said = q.options.findIndex((o) => o.right);
      if (said !== truth) fail(`heist #${n} kind: ${q.show.join(", ")} marked option ${said}, truth ${truth}`);
    }
    if (q.id === "heist-model" && q.kind === "choice") {
      const nums = [...q.ask.matchAll(/₹(\d+)/g)].map((m) => Number(m[1]));
      const right = q.options.find((o) => o.right)!.text.split("  and  ").map(parse);
      if (right[0][2] !== nums[0] || right[1][2] !== nums[1]) fail(`heist #${n} model: totals don't match the story`);
    }
  }
}

// Science: redo each sum from the numbers in the question.
if (new Set(MELA_IDS).size !== MELA_IDS.length) fail("mela: duplicate ids");
const melaCounts: Record<string, number> = {};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
for (let n = 0; n < 2000; n++) {
  const qs = melaQuestions((xs) => [...xs.slice(n % xs.length), ...xs.slice(0, n % xs.length)], rnd);
  if (qs.length !== 6) fail(`mela #${n}: ${qs.length} questions`);
  for (const q of qs) {
    melaCounts[q.id] = (melaCounts[q.id] ?? 0) + 1;
    checkShape(q, `mela #${n}`);
    const num = [...q.ask.replace(/,(?=\d{3})/g, "").matchAll(/\d+(\.\d+)?/g)].map((m) => Number(m[0]));
    if (q.kind === "solve") {
      const [a, b] = q.answer;
      const right = {
        "mela-ohm": () => near(a, num[1] / num[0]) && near(b, num[2] / num[0]),
        "mela-pair": () => near(a, num[0] + num[1]) && near(1 / b, 1 / num[0] + 1 / num[1]),
        "mela-bill": () => near(a, (num[0] * num[1]) / 1000) && near(b, a * num[2]),
        "mela-cut": () => near(a, num[0] / num[1]) && near(b, num[0] / num[1] ** 2),
        "mela-most": () => near(a, num[0] / num[1]) && near(b, (num[2] * num[1]) / num[0]) && Math.abs(b - Math.round(b)) < 1e-6,
        "mela-heat": () => near(a, num[0] ** 2 * num[1]) && near(b, a * num[2]),
      }[q.id];
      if (!right?.()) fail(`mela #${n} ${q.id}: ${q.ask} -> ${q.answer}`);
    } else if (q.id === "mela-wire") {
      if (!near(parseFloat(q.options.find((o) => o.right)!.text), (num[0] * num[1]) / num[2])) fail(`mela #${n} wire: ${q.ask}`);
    } else if (q.id === "mela-fuse") {
      const amps = [...q.ask.matchAll(/\((\d+) W\)/g)].reduce((s, m) => s + Number(m[1]), 0) / 220;
      const want = [2, 3, 5, 10].find((x) => x > amps);
      if (parseInt(q.options.find((o) => o.right)!.text) !== want) fail(`mela #${n} fuse: ${q.ask} needs ${want}`);
    }
  }
}
for (const id of MELA_IDS) if (!melaCounts[id]) fail(`mela: ${id} never asked`);

if (problems.length) {
  console.log(problems.slice(0, 30).join("\n"));
  console.log(`\n${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`Question banks OK: ${FOOTPRINTS_QUESTIONS.length} English questions; generated maths:`, counts, "science:", melaCounts);
