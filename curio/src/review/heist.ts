import type { Question } from "./types";

/**
 * Cold-case questions for "The Two-Line Job" (NCERT Class 10 Maths, Ch. 3). Most are made
 * fresh each time with new numbers, so a student can't remember the answer, only the method.
 * Ids name the kind of question, which is what the review schedule tracks.
 */
const N = "Nani";

type R = () => number;
const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const nonzero = (r: R, lo: number, hi: number) => {
  let v = 0;
  while (v === 0) v = int(r, lo, hi);
  return v;
};
const pick = <T,>(r: R, xs: T[]) => xs[Math.floor(r() * xs.length)];

/** "2x − 3y = 5", with proper minus signs and no "1x". */
export function eq(a: number, b: number, c: number, x = "x", y = "y") {
  const term = (k: number, v: string, first: boolean) => {
    const mag = Math.abs(k) === 1 ? v : `${Math.abs(k)}${v}`;
    if (first) return k < 0 ? `−${mag}` : mag;
    return k < 0 ? ` − ${mag}` : ` + ${mag}`;
  };
  const left = a === 0 ? term(b, y, true) : b === 0 ? term(a, x, true) : term(a, x, true) + term(b, y, false);
  return `${left} = ${c < 0 ? `−${-c}` : c}`;
}

const frac = (p: number, q: number) => {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
  const d = g(p, q) * (q < 0 ? -1 : 1);
  const [n, m] = [p / d, q / d];
  return m === 1 ? `${n}`.replace("-", "−") : `${n}/${m}`.replace("-", "−");
};

/** Which kind of pair: cross, parallel or the same line. */
function kind(r: R): Question {
  const type = pick(r, ["cross", "parallel", "same"] as const);
  const a1 = nonzero(r, -4, 5);
  const b1 = nonzero(r, -4, 5);
  const c1 = int(r, 1, 12);
  let a2: number, b2: number, c2: number;
  if (type === "cross") {
    do {
      a2 = nonzero(r, -4, 5);
      b2 = nonzero(r, -4, 5);
    } while (a1 * b2 === a2 * b1);
    c2 = int(r, 1, 12);
  } else {
    const k = pick(r, [2, 3, -2]);
    a2 = a1 * k;
    b2 = b1 * k;
    c2 = type === "same" ? c1 * k : c1 * k + pick(r, [1, 2, -3]);
  }
  const ra = frac(a1, a2), rb = frac(b1, b2), rc = frac(c1, c2);
  const ratios = `a₁/a₂ = ${ra}, b₁/b₂ = ${rb}, c₁/c₂ = ${rc}.`;
  const verdict = {
    cross: `${ratios} a₁/a₂ ≠ b₁/b₂, so the lines cross at one point: exactly one solution.`,
    parallel: `${ratios} a₁/a₂ = b₁/b₂ but not c₁/c₂, so the lines are parallel: no solution.`,
    same: `${ratios} All three are equal, so it's the same line: infinitely many solutions.`,
  }[type];
  return {
    kind: "choice",
    id: "heist-kind",
    asker: N,
    ask: "Two laser beams. Without drawing them: will they cross, run parallel, or lie on top of each other?",
    show: [eq(a1, b1, c1), eq(a2, b2, c2)],
    options: [
      { text: "They cross at one point: exactly one solution", right: type === "cross", why: verdict },
      { text: "They're parallel: no solution", right: type === "parallel", why: verdict },
      { text: "They're the same line: infinitely many solutions", right: type === "same", why: verdict },
    ],
    ref: "3.2, Table 3.1, p. 26",
  };
}

/** Solve a pair with whole-number answers (elimination or substitution both work). */
function solve(r: R): Question {
  let a1: number, b1: number, a2: number, b2: number;
  do {
    a1 = nonzero(r, -3, 5);
    b1 = nonzero(r, -3, 5);
    a2 = nonzero(r, -3, 5);
    b2 = nonzero(r, -3, 5);
  } while (a1 * b2 - a2 * b1 === 0);
  const x = int(r, -4, 9);
  const y = int(r, -4, 9);
  const c1 = a1 * x + b1 * y;
  const c2 = a2 * x + b2 * y;
  const m = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
  const check = (a: number, b: number, c: number) => `${m(a)}(${m(x)}) ${b < 0 ? "−" : "+"} ${Math.abs(b)}(${m(y)}) = ${m(c)} ✓`;
  return {
    kind: "solve",
    id: "heist-solve",
    asker: N,
    ask: "Two dials, two equations. Find both numbers.",
    show: [eq(a1, b1, c1), eq(a2, b2, c2)],
    letters: ["x", "y"],
    answer: [x, y],
    why: `x = ${m(x)}, y = ${m(y)}. Check in both: ${check(a1, b1, c1)}, and ${check(a2, b2, c2)}`,
    ref: "3.3.1–3.3.2, pp. 31–35",
  };
}

/** Pick the pair of equations that fits a story. */
function model(r: R): Question {
  if (r() < 0.5) {
    // Tea and samosas at Nani's stall.
    // Different counts in every slot and two different bills, so no wrong option can match the right one.
    let t = 0, s = 0, p = 0, q = 0, u = 0, v = 0, A = 0, B = 0;
    while (new Set([p, q, u, v]).size < 4 || A === B) {
      [t, s] = [int(r, 6, 15), int(r, 8, 20)];
      [p, q, u, v] = [int(r, 2, 4), int(r, 1, 3), int(r, 1, 3), int(r, 2, 5)];
      [A, B] = [p * t + q * s, u * t + v * s];
    }
    const right = [eq(p, q, A), eq(u, v, B)].join("  and  ");
    return {
      kind: "choice",
      id: "heist-model",
      asker: N,
      ask: `At my stall, ${p} cups of tea and ${q} samosa${q > 1 ? "s" : ""} cost ₹${A}. ${u} cup${u > 1 ? "s" : ""} of tea and ${v} samosas cost ₹${B}. A cup of tea is ₹x and a samosa ₹y. Which pair is right?`,
      options: [
        { text: right, right: true, why: `Right. Each order is one equation: tea count × x plus samosa count × y equals the bill.` },
        { text: [eq(p, u, A), eq(q, v, B)].join("  and  "), why: "That mixes the two orders. Each equation must come from one order: its tea and its samosas." },
        { text: [eq(p, q, B), eq(u, v, A)].join("  and  "), why: "The totals are swapped. Match each bill to its own order." },
        { text: [eq(q, p, A), eq(v, u, B)].join("  and  "), why: "Tea and samosas are swapped. x is tea, so the tea count goes with x." },
      ],
      ref: "3.1 and 3.3",
    };
  }
  // Taxi fares: a fixed charge plus a charge per km.
  const fixed = int(r, 2, 6) * 5, per = int(r, 8, 15);
  const d1 = int(r, 5, 10), d2 = d1 + int(r, 3, 8);
  const f1 = fixed + per * d1, f2 = fixed + per * d2;
  return {
    kind: "choice",
    id: "heist-model",
    asker: "Bunty",
    ask: `My cousin's taxi charges a fixed amount plus a charge for each km. ${d1} km costs ₹${f1}; ${d2} km costs ₹${f2}. The fixed charge is ₹x and each km is ₹y. Which pair is right?`,
    options: [
      { text: `${eq(1, d1, f1)}  and  ${eq(1, d2, f2)}`, right: true, why: "Right. The fixed charge is paid once (x), and y is paid for every km." },
      { text: `${eq(d1, 1, f1)}  and  ${eq(d2, 1, f2)}`, why: "That multiplies the fixed charge by the distance. The fixed charge is paid once; y is per km." },
      { text: `${eq(1, 1, f1)}  and  ${eq(1, 1, f2)}`, why: "Then distance wouldn't matter. Each km adds y, so y is multiplied by the km." },
      { text: `${eq(d1, d2, f1)}  and  ${eq(d2, d1, f2)}`, why: "Each equation comes from one ride: x once, plus that ride's km times y." },
    ],
    ref: "3.1 and 3.3",
  };
}

/** Ideas that don't need numbers. */
const CONCEPTS: Question[] = [
  {
    kind: "choice", id: "heist-graph-limit", asker: N, ref: "3.3, p. 30",
    ask: "Two beams cross at (3/2, 5/3). Can you read that point exactly off a graph?",
    options: [
      { text: "No. A graph only lets you guess it", right: true, why: "Right. That's why we have substitution and elimination." },
      { text: "Yes, if you draw both lines with a sharp pencil", why: "However carefully you draw, 5/3 can only be guessed on a graph. Algebra gives it exactly." },
      { text: "Yes, if you use bigger squares and zoom in", why: "Zooming helps you guess, not know. Algebra gives the exact answer." },
    ],
  },
  {
    kind: "choice", id: "heist-false", asker: N, ref: "3.3.2, p. 35",
    ask: "You eliminate a variable and the working ends in 0 = 3. What does that tell you?",
    options: [
      { text: "No solution: the lines are parallel", right: true, why: "Right. A false statement means the equations can never both be true." },
      { text: "The answer is 3, so x = 0 and y = 3", why: "Both variables vanished and left something false. There is no solution at all." },
      { text: "Infinitely many solutions", why: "That's when it leaves a true statement, like 80 = 80. A false one means none." },
    ],
  },
  {
    kind: "choice", id: "heist-true", asker: N, ref: "3.3.1, p. 31",
    ask: "You substitute, and the working ends in 80 = 80. What does that tell you?",
    options: [
      { text: "Infinitely many solutions: it's the same line", right: true, why: "Right. A statement that's always true means every point on the line works." },
      { text: "No solution: the lines never meet each other", why: "No solution is when it leaves something false, like 0 = 3." },
      { text: "x = 80", why: "The variables vanished. A true statement left behind means infinitely many solutions." },
    ],
  },
  {
    kind: "choice", id: "heist-digits", asker: N, ref: "3.3.2, Example 10, pp. 35–36",
    ask: "A two-digit number has tens digit x and units digit y. How do you write the number?",
    options: [
      { text: "10x + y", right: true, why: "Right. The tens digit is worth ten times its face value." },
      { text: "x + y", why: "That's the sum of the digits. The number itself is 10x + y." },
      { text: "xy", why: "xy means x times y. The number is 10x + y." },
    ],
  },
  {
    kind: "choice", id: "heist-one-eq", asker: N, ref: "3.1, p. 24",
    ask: "One equation, two unknowns, like 2x + 3y = 12. How many solutions?",
    options: [
      { text: "Infinitely many: every point on its line", right: true, why: "Right. That's why a second equation is needed to pin down one answer." },
      { text: "Exactly one", why: "One equation is a whole line of answers. You need a second one to find a single point." },
      { text: "None", why: "Lots of pairs work, like (0, 4) and (6, 0). Every point on the line." },
    ],
  },
];

const MADE: Record<string, (r: R) => Question> = { "heist-kind": kind, "heist-solve": solve, "heist-model": model };
export const HEIST_IDS = [...Object.keys(MADE), ...CONCEPTS.map((q) => q.id)];
export const heistQuestion = (id: string, r: R): Question | undefined => MADE[id]?.(r) ?? CONCEPTS.find((q) => q.id === id);

/** Six questions: generated ones first, then the weakest ideas (the caller orders by box). */
export function heistQuestions(order: (ids: string[]) => string[], r: R = Math.random): Question[] {
  const ideas = order(CONCEPTS.map((q) => q.id)).slice(0, 3).map((id) => CONCEPTS.find((q) => q.id === id)!);
  const made = [kind(r), solve(r), model(r)];
  // Mix them, keeping a calculation near the start.
  return [made[0], ideas[0], made[1], ideas[1], made[2], ideas[2]];
}
