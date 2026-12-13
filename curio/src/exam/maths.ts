import { frac, gcd, int, line, n, pick, takeTurns, until, working } from "./make";
import { MATHS_LESSONS } from "./maths-lessons";
import type { EquationStep, GraphLine, NumberStep, Option, Question, R, Topic } from "./types";

/**
 * Exam practice for NCERT Class 10 Maths, Chapter 3 (Pair of Linear Equations in Two Variables).
 * Nearly every question is made fresh, with whole-number answers. The worked examples
 * (maths-lessons.ts) use numbers of their own, so the practice is never the example again.
 */

type E = [number, number, number];
const eqs = (e: E[], x = "x", y = "y") => e.map((v, i) => `${line(...v, x, y)}   … (${i + 1})`);

/** Solving at the end of a word problem: the working goes on the sheet with the answers. */
function solveSteps(e1: E, e2: E, marks = 0.5, after: string[] = []): NumberStep[] {
  const w = working(e1, e2);
  return [
    { kind: "number", marks, label: "x", answer: String(w.X), ask: "Now solve the pair on rough paper. What is x?", hint: `Make the y terms match, then ${w.same ? "subtract" : "add"} to remove y.`, ink: w.forX },
    { kind: "number", marks, label: "y", answer: String(w.Y), ask: "And y?", hint: `Put x = ${n(w.X)} into equation (1).`, ink: [...w.forY, ...after] },
  ];
}

const equation = (marks: number, ask: string, accept: string, ink: string[], more: Partial<EquationStep> = {}): EquationStep => ({ kind: "equation", marks, letters: ["x", "y"], ask, accept: [accept], ink, ...more });

// ---------------------------------------------------------------- solving a pair

function solvePairQ(r: R, turn: number): Question {
  const two = turn % 2 === 1;
  const v = until(
    r,
    () => ({ a1: int(r, 2, 6), b1: int(r, two ? 2 : 1, 5), a2: int(r, 2, 7), b2: pick(r, [-1, 1]) * int(r, 2, 6), x: int(r, -3, 6), y: int(r, -4, 6) }),
    (t) =>
      t.x !== 0 && t.y !== 0 && t.a1 * t.b2 !== t.a2 * t.b1 &&
      (two ? gcd(t.b1, t.b2) < Math.min(t.b1, Math.abs(t.b2)) : Math.abs(t.b2) % t.b1 === 0 && t.b1 !== Math.abs(t.b2)) &&
      gcd(t.a1, t.b1) === 1 && gcd(t.a2, t.b2) === 1 && working([t.a1, t.b1, 0], [t.a2, t.b2, 0]).left[0] > 0,
  );
  const e1: E = [v.a1, v.b1, v.a1 * v.x + v.b1 * v.y];
  const e2: E = [v.a2, v.b2, v.a2 * v.x + v.b2 * v.y];
  const w = working(e1, e2);
  const scale: EquationStep[] = [];
  if (w.m > 1)
    scale.push(equation(w.k > 1 ? 0.5 : 1, `Make the y terms match. Multiply equation (1) by ${w.m} and write what you get.`, line(...w.A), [w.forX[0]], { exact: true, hint: `Every term gets multiplied by ${w.m}, and so does the right side.`, otherwise: `Multiply each term of ${line(...e1)} by ${w.m}, the right side too.` }));
  if (w.k > 1)
    scale.push(equation(w.m > 1 ? 0.5 : 1, `${w.m > 1 ? "Now multiply" : "Make the y terms match. Multiply"} equation (2) by ${w.k} and write what you get.`, line(...w.B), [w.forX[w.m > 1 ? 1 : 0]], { exact: true, hint: `Every term gets multiplied by ${w.k}, and so does the right side.`, otherwise: `Multiply each term of ${line(...e2)} by ${w.k}, the right side too.` }));
  const rest = w.forX.slice(scale.length);
  const wrongRight = w.same ? w.A[2] + w.B[2] : w.A[2] - w.B[2];
  return {
    id: "solve",
    ask: "Solve this pair of equations by the elimination method.",
    show: eqs([e1, e2]),
    ref: "3.3.2, p. 35",
    steps: [
      ...scale,
      equation(1, "Remove y. Write the equation that is left.", line(...w.left), [rest[0]], {
        hint: w.same ? "The y terms have the same sign, so subtract one equation from the other." : "The y terms have opposite signs, so add the two equations.",
        mistakes: wrongRight === w.left[2] ? [] : [{ eq: line(w.left[0], 0, wrongRight), say: `The x side is right. Look at the right side again: ${w.same ? "subtract" : "add"} there too.` }],
        otherwise: w.same ? "Subtract the whole of one equation from the other, sign by sign." : "Add the left sides, then add the right sides.",
      }),
      { kind: "number", marks: 0.5, label: "x", answer: String(v.x), ask: "So what is x?", hint: "Divide both sides by the number in front of x.", ink: rest.length > 1 ? rest.slice(1) : [`x = ${n(v.x)}`] },
      { kind: "number", marks: 0.5, label: "y", answer: String(v.y), ask: "Put x back into equation (1). What is y?", hint: `Put x = ${n(v.x)} into ${line(...e1)}.`, ink: w.forY },
    ],
  };
}

// ---------------------------------------------------------------- solving by substitution

/** Equation (1) has a y with no number in front, plus or minus in turn, so y is the letter to get alone. */
function substituteQ(r: R, turn: number): Question {
  const s = turn % 2 ? -1 : 1;
  const v = until(
    r,
    () => ({ a: int(r, 2, 5), p: int(r, 2, 6), q: int(r, 2, 5), x: int(r, -3, 6), y: int(r, -4, 8) }),
    (t) => t.x !== 0 && t.x !== 1 && t.y !== 0 && t.a * t.x + s * t.y !== 0 && gcd(t.p, t.q) === 1 && t.p + -s * t.q * t.a !== 0 && !(t.a === 3 && t.q === 4),
  );
  // (1) ax + sy = c, so y = s(c - ax). (2) px + qy = d.
  const c = v.a * v.x + s * v.y, d = v.p * v.x + v.q * v.y;
  const free = s === 1 ? `${n(c)} − ${v.a}x` : `${v.a}x ${c > 0 ? "−" : "+"} ${Math.abs(c)}`;
  const k = v.p - s * v.q * v.a, rest = s * v.q * c;
  const opened = `${v.p}x ${rest > 0 ? "+" : "−"} ${Math.abs(rest)} ${s === 1 ? "−" : "+"} ${v.q * v.a}x = ${n(d)}`;
  const openedPlus = `${v.p}x + ${v.q * v.a}x ${rest > 0 ? "+" : "−"} ${Math.abs(rest)} = ${n(d)}`;
  const ax = v.a * v.x;
  const back = s === 1 ? `${n(c)} ${ax < 0 ? "+" : "−"} ${Math.abs(ax)}` : `${n(ax)} ${c > 0 ? "−" : "+"} ${Math.abs(c)}`;
  return {
    id: "substitute",
    ask: "Solve this pair of equations by the substitution method.",
    show: eqs([[v.a, s, c], [v.p, v.q, d]]),
    ref: "3.3.1, p. 30–31",
    steps: [
      equation(1, "Use equation (1) to get y by itself.", `y = ${free}`, [`From (1):  y = ${free}   … (3)`], {
        alone: "y",
        hint: s === 1 ? `Move ${v.a}x to the other side. Its sign changes.` : `Move ${v.a}x across first. That gives −y, so then change the sign of every term.`,
        mistakes: [
          { eq: s === 1 ? `y = ${c} + ${v.a}x` : `y = ${c} - ${v.a}x`, say: s === 1 ? `${v.a}x changes sign when it crosses over.` : "That is −y. Change the sign of every term to get y." },
          ...(s === -1 ? [{ eq: `y = ${v.a}x + ${c}`, say: `Look at ${n(c)} again. Its sign changes as well.` }] : []),
        ],
        otherwise: "Keep y on one side and take the x term across.",
      }),
      {
        ...equation(1, "Put that into equation (2). Write the equation you get, with only x in it.", `${v.p}x + ${v.q}(${free}) = ${d}`, [`Put (3) in (2):  ${v.p}x + ${v.q}(${free}) = ${n(d)}`, s === 1 ? opened : openedPlus, `${line(k, 0, d - rest)}`]),
        letters: ["x"],
        hint: `Where (2) says y, write (${free}) in a bracket.`,
        mistakes: [{ eq: `${v.p}x + ${v.q}*(${n(s * c).replace("−", "-")}) ${s === 1 ? "-" : "+"} ${v.a}x = ${d}`, say: `The ${v.q} multiplies everything in the bracket, the x term too.` }].filter((m) => v.q !== 1 && m),
        otherwise: `Start from ${v.p}x + ${v.q}(…) = ${n(d)}, and put what y equals in the bracket.`,
      },
      { kind: "number", marks: 0.5, label: "x", answer: String(v.x), ask: "So what is x?", hint: "Open the bracket, then collect the x terms on one side and the numbers on the other.", ink: k === 1 ? [] : [`x = ${n(v.x)}`] },
      { kind: "number", marks: 0.5, label: "y", answer: String(v.y), ask: "And y?", hint: `Put x = ${n(v.x)} into y = ${free}.`, ink: [`Put x = ${n(v.x)} in (3):  y = ${back} = ${n(v.y)}`] },
    ],
  };
}

// ---------------------------------------------------------------- how many solutions

const KIND = {
  one: "a₁/a₂ ≠ b₁/b₂, so the lines cross at one point. The pair is consistent, with a unique solution.",
  none: "a₁/a₂ = b₁/b₂ ≠ c₁/c₂, so the lines are parallel. The pair is inconsistent, with no solution.",
  many: "a₁/a₂ = b₁/b₂ = c₁/c₂, so the lines coincide. The pair is consistent (dependent), with infinitely many solutions.",
};
const kindOptions = (right: keyof typeof KIND): Option[] => [
  { text: "Consistent, with a unique solution", right: right === "one", why: right === "one" ? KIND.one : "For that, the first two ratios would have to be different." },
  { text: "Inconsistent, with no solution", right: right === "none", why: right === "none" ? KIND.none : right === "many" ? "All three ratios are equal here, the third one too." : "For that, the first two ratios would have to be equal." },
  { text: "Consistent, with infinitely many solutions", right: right === "many", why: right === "many" ? KIND.many : right === "none" ? "The third ratio is different, so the lines never meet." : "For that, all three ratios would have to be equal." },
];

function kindsQ(r: R, turn: number): Question {
  const right = (["one", "none", "many"] as const)[turn % 3];
  const v = until(
    r,
    () => {
      const a1 = int(r, 1, 5), b1 = pick(r, [-1, 1]) * int(r, 1, 5), c1 = int(r, 2, 11);
      const p = int(r, 1, 3), q = int(r, 2, 4);
      const a2 = (a1 * q) / p, b2 = right === "one" ? pick(r, [-1, 1]) * int(r, 1, 8) : (b1 * q) / p;
      const c2 = right === "many" ? (c1 * q) / p : int(r, 2, 20);
      return { a1, b1, c1, a2, b2, c2 };
    },
    (t) =>
      [t.a2, t.b2, t.c2].every(Number.isInteger) && gcd(t.a1, gcd(t.b1, t.c1)) === 1 &&
      (right === "one" ? t.a1 * t.b2 !== t.a2 * t.b1 : right === "none" ? t.a1 * t.c2 !== t.a2 * t.c1 : true) && t.a1 !== t.a2,
  );
  const ratio = (name: string, p: number, q: number): NumberStep => ({
    kind: "number", marks: 0.5, label: name, answer: `${p}/${q}`,
    ask: `Write ${name} in its lowest terms.`,
    hint: "The number from equation (1) goes on top, with its sign.",
    mistakes: Math.abs(p) === Math.abs(q) ? [] : [{ value: `${q}/${p}`, say: "That's upside down. Equation (1) goes on top." }],
    ink: [`${name} = ${frac(p, q)}`],
  });
  return {
    id: "kinds",
    ask: "Without solving, find out whether this pair is consistent, and how many solutions it has.",
    show: eqs([[v.a1, v.b1, v.c1], [v.a2, v.b2, v.c2]]),
    ref: "3.2, Table 3.1, p. 26",
    steps: [
      ratio("a₁/a₂", v.a1, v.a2),
      ratio("b₁/b₂", v.b1, v.b2),
      ratio("c₁/c₂", v.c1, v.c2),
      { kind: "choice", marks: 0.5, ask: "Compare the three. What does that tell you?", options: kindOptions(right), hint: "First ask: are the first two ratios equal? Then look at the third.", ink: [KIND[right]] },
    ],
  };
}

// ---------------------------------------------------------------- find k

function findKQ(r: R, turn: number): Question {
  const want = (["many", "none", "one"] as const)[turn % 3];
  const v = until(
    r,
    () => {
      const a1 = int(r, 2, 6), b1 = int(r, 2, 7), c1 = int(r, 3, 12), b2 = int(r, 2, 15);
      const k = (a1 * b2) / b1;
      return { a1, b1, c1, b2, k, c2: want === "many" ? (c1 * b2) / b1 : int(r, 3, 24) };
    },
    (t) => Number.isInteger(t.k) && Number.isInteger(t.c2) && t.b1 !== t.b2 && gcd(t.a1, gcd(t.b1, t.c1)) === 1 && (want === "many" || t.c1 * t.b2 !== t.c2 * t.b1),
  );
  const asked = { many: "infinitely many solutions", none: "no solution", one: "a unique solution" }[want];
  const cond: Option[] = [
    { text: "a₁/a₂ ≠ b₁/b₂", right: want === "one", why: "Different slopes, so the lines cross once: a unique solution." },
    { text: "a₁/a₂ = b₁/b₂ ≠ c₁/c₂", right: want === "none", why: "Parallel lines: no solution." },
    { text: "a₁/a₂ = b₁/b₂ = c₁/c₂", right: want === "many", why: "The same line twice: infinitely many solutions." },
  ];
  const third = `c₁/c₂ = ${frac(v.c1, v.c2)}`;
  const end =
    want === "one"
      ? [`k = ${n(v.k)} would make them equal`, `So k can be any number except ${n(v.k)}.`]
      : want === "none"
        ? [`k = ${n(v.k)}`, `Check: ${third}, which is not ${frac(v.b1, v.b2)}. So k = ${n(v.k)}.`]
        : [`k = ${n(v.k)}`, `Check: ${third} as well. So k = ${n(v.k)}.`];
  return {
    id: "findk",
    ask: want === "one" ? "For what values of k does this pair have a unique solution?" : `For what value of k does this pair have ${asked}?`,
    show: [`${line(v.a1, v.b1, v.c1)}   … (1)`, `kx + ${line(0, v.b2, v.c2)}   … (2)`],
    ref: "3.2, Table 3.1, p. 26",
    steps: [
      { kind: "choice", marks: 1, ask: `Start with the condition. Which one gives ${asked}?`, options: cond, fixed: true, hint: "Think of the two lines. Do they cross once, never meet, or lie on top of each other?", ink: [`For ${asked}:  ${cond.find((c) => c.right)!.text}`] },
      {
        kind: "equation", marks: 1, letters: ["k"], accept: [`${v.a1}/k = ${v.b1}/${v.b2}`],
        ask: want === "one" ? "Now find the one value that spoils it. Put the numbers into a₁/a₂ = b₁/b₂." : "Put the numbers into a₁/a₂ = b₁/b₂. Type it with a / for each fraction.",
        mistakes: [{ eq: `k/${v.a1} = ${v.b1}/${v.b2}`, say: "k is in equation (2), so it goes underneath." }],
        otherwise: "a₁ and b₁ come from equation (1) and go on top. k and the other number go underneath.",
        hint: `a₁ = ${v.a1}, a₂ = k, b₁ = ${v.b1}, b₂ = ${v.b2}.`,
        ink: [`${v.a1}/k ${want === "one" ? "≠" : "="} ${v.b1}/${v.b2}`],
      },
      { kind: "number", marks: 1, label: "k", answer: String(v.k), ask: want === "one" ? "Which value of k is not allowed?" : "What is k?", hint: `Cross-multiply: ${v.b1} × k = ${v.a1} × ${v.b2}.`, ink: [`${v.b1}k ${want === "one" ? "≠" : "="} ${v.a1 * v.b2}`, ...end] },
    ],
  };
}

// ---------------------------------------------------------------- graph and triangle

/** Pairs mx + y = s and kx − y = d whose crossing and corners all fall on whole numbers. */
const GRAPHS = (() => {
  const out: { m: number; s: number; k: number; d: number; px: number; py: number }[] = [];
  for (const m of [1, 2])
    for (const k of [1, 2, 3])
      for (let s = 4; s <= 9; s++)
        for (let d = 0; d <= 6; d++) {
          const px = (s + d) / (m + k), py = k * px - d;
          const [xa, xb] = [s / m, d / k];
          if (![px, py, xa, xb].every(Number.isInteger) || py < 2 || px < 1 || xa > 8 || (m === 1 && k === 1 && s === 7 && d === 1)) continue;
          out.push({ m, s, k, d, px, py });
        }
  return out;
})();

function graphQ(r: R): Question {
  const g = pick(r, GRAPHS);
  const [xa, xb] = [g.s / g.m, g.d / g.k];
  type P = { x: number; y: number };
  const up = (x: number): P => ({ x, y: g.k * x - g.d });
  const down = (x: number): P => ({ x, y: g.s - g.m * x });
  // Three points each: the corner on the x-axis, the crossing point and one more on the paper.
  const third = (f: (x: number) => P, used: number[]) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(f).find((p) => !used.includes(p.x) && p.y >= -2 && p.y <= 9)!;
  const order = (ps: P[]) => ps.sort((a, b) => a.x - b.x);
  const l1: GraphLine = { label: line(g.m, 1, g.s), points: order([down(xa), down(g.px), third(down, [xa, g.px])]) };
  const l2: GraphLine = { label: line(g.k, -1, g.d), points: order([up(xb), up(g.px), third(up, [xb, g.px])]) };
  const base = Math.abs(xa - xb);
  const table = (l: GraphLine) => `${l.label}:  ${l.points.map((p) => `(${n(p.x)}, ${n(p.y)})`).join(", ")}`;
  return {
    id: "graph",
    ask: "Solve this pair by drawing a graph. Then find the area of the triangle made by the two lines and the x-axis.",
    show: eqs([[g.m, 1, g.s], [g.k, -1, g.d]]),
    ref: "3.2, p. 25–27",
    graph: { x: [0, 8], y: [-2, 9], xName: "x", yName: "y", lines: [l1, l2], shade: { from: 4, points: [{ x: xa, y: 0 }, { x: xb, y: 0 }, { x: g.px, y: g.py }] } },
    steps: [
      { kind: "plot", marks: 1, line: 0, ask: `Fill in the table for ${l1.label}, then mark the three points on the graph.`, hint: "Put each x into the equation and work out y.", ink: [table(l1)] },
      { kind: "plot", marks: 1, line: 1, ask: `Now the same for ${l2.label}.`, hint: "Put each x into the equation and work out y. Watch the minus sign.", ink: [table(l2)] },
      { kind: "number", marks: 0.5, label: "x", answer: String(g.px), ask: "Read the graph where the lines cross. What is x there?", hint: "Go straight down from the crossing point to the x-axis.", ink: [] },
      { kind: "number", marks: 0.5, label: "y", answer: String(g.py), ask: "And y?", hint: "Go straight across from the crossing point to the y-axis.", ink: [`The lines cross at (${g.px}, ${g.py}). So x = ${g.px}, y = ${g.py}.`] },
      { kind: "number", marks: 1, label: "base", unit: "units", answer: String(base), ask: "The triangle's base lies on the x-axis. How long is it?", hint: "Find the two places where the lines meet the x-axis. The base is the distance between them.", ink: [`Corners: (${xb}, 0), (${xa}, 0) and (${g.px}, ${g.py})`, `Base = ${Math.max(xa, xb)} − ${Math.min(xa, xb)} = ${base} units`] },
      { kind: "number", marks: 1, label: "area", unit: "square units", answer: String((base * g.py) / 2), ask: "The height is the y of the crossing point. What is the area?", hint: "Area of a triangle = ½ × base × height.", mistakes: [{ value: String(base * g.py), say: "You left out the half. Area = ½ × base × height." }], ink: [`Height = ${g.py} units`, `Area = ½ × ${base} × ${g.py} = ${n((base * g.py) / 2)} square units`] },
    ],
  };
}

// ---------------------------------------------------------------- ages

const PEOPLE = [["Kabir", "Meera"], ["Anju", "Rohan"], ["Farhan", "Zoya"], ["Leela", "Dev"], ["Joseph", "Maria"], ["Simran", "Arjun"]] as const;
const TIMES: Record<number, string> = { 2: "twice", 3: "three times", 4: "four times", 5: "five times", 6: "six times", 7: "seven times" };

function agesQ(r: R): Question {
  const v = until(
    r,
    () => ({ p: int(r, 2, 8), f: int(r, 2, 16), u: int(r, 3, 7), w: pick(r, [2, 2, 3]), t: int(r, 2, 9) }),
    (t) => t.u > t.w && (t.u - t.w) * t.t === (t.w - 1) * (t.p + t.f) && !(t.p === 5 && t.f === 10) && t.p !== t.f && t.u * t.t + t.p < 70,
  );
  const [A, B] = pick(r, PEOPLE);
  const [x, y] = [v.u * v.t + v.p, v.t + v.p];
  const e1: E = [1, -v.u, v.p - v.u * v.p];
  const e2: E = [1, -v.w, v.w * v.f - v.f];
  return {
    id: "ages",
    ask: `${v.p} years ago, ${A} was ${TIMES[v.u]} as old as ${B}. ${v.f} years from now, ${A} will be ${TIMES[v.w]} as old as ${B}. How old are they now?`,
    show: [`Let ${A}’s age now be x years, and ${B}’s age now be y years.`],
    ref: "Exercise 3.2",
    steps: [
      equation(1, `Write the first equation, for ${v.p} years ago. Use brackets if you like.`, `x - ${v.p} = ${v.u}(y - ${v.p})`, [`${v.p} years ago:  x − ${v.p} = ${v.u}(y − ${v.p})`, `${line(...e1)}   … (1)`], {
        hint: `${v.p} years ago their ages were x − ${v.p} and y − ${v.p}. Take it off both.`,
        mistakes: [
          { eq: `x - ${v.p} = ${v.u}y`, say: `${B} was ${v.p} years younger then, too.` },
          { eq: `${v.u}(x - ${v.p}) = y - ${v.p}`, say: `That makes ${B} the older one. Read the sentence again.` },
          { eq: `x = ${v.u}y`, say: `That's about their ages now. The sentence is about ${v.p} years ago.` },
          { eq: `x - ${v.p} = ${v.u}y - ${v.p}`, say: `The ${v.u} has to multiply the whole of (y − ${v.p}), so keep the brackets.` },
        ],
        otherwise: `Write both ages ${v.p} years ago first. Then say that one is ${TIMES[v.u]} the other.`,
      }),
      equation(1, `Now the second equation, for ${v.f} years from now.`, `x + ${v.f} = ${v.w}(y + ${v.f})`, [`${v.f} years from now:  x + ${v.f} = ${v.w}(y + ${v.f})`, `${line(...e2)}   … (2)`], {
        hint: `In ${v.f} years their ages will be x + ${v.f} and y + ${v.f}.`,
        mistakes: [
          { eq: `x + ${v.f} = ${v.w}y`, say: `${B} gets ${v.f} years older as well.` },
          { eq: `${v.w}(x + ${v.f}) = y + ${v.f}`, say: `That makes ${B} the older one. Read the sentence again.` },
          { eq: `x + ${v.f} = ${v.w}y + ${v.f}`, say: `The ${v.w} has to multiply the whole of (y + ${v.f}), so keep the brackets.` },
        ],
        otherwise: `Write both ages ${v.f} years from now first. Then say that one is ${TIMES[v.w]} the other.`,
      }),
      ...solveSteps(e1, e2, 0.5, [`So ${A} is ${x} years old and ${B} is ${y} years old.`]),
    ],
  };
}

// ---------------------------------------------------------------- digits

function digitsQ(r: R, turn: number): Question {
  const v = until(r, () => ({ x: int(r, 1, 9), y: int(r, 1, 9) }), (t) => (turn % 2 ? t.x < t.y : t.x > t.y) && t.x + t.y > 4 && !(t.x === 5 && t.y === 3));
  const s = v.x + v.y;
  const d = 9 * (v.y - v.x);
  const more = d > 0;
  const D = Math.abs(d);
  const e1: E = [1, 1, s];
  const e2: E = more ? [-1, 1, D / 9] : [1, -1, D / 9];
  return {
    id: "digits",
    ask: `The sum of the digits of a two-digit number is ${s}. The number you get by reversing the digits is ${D} ${more ? "more" : "less"} than the original number. Find the number.`,
    show: ["Let the tens digit be x and the units digit be y."],
    ref: "3.3.2, p. 35–36",
    steps: [
      {
        kind: "choice", marks: 0.5, ask: "How do you write the original number?",
        hint: "Think of 47. The 4 stands for 40.",
        options: [
          { text: "xy", why: "xy means x times y. For 47 that would be 28." },
          { text: "x + y", why: "That's the sum of the digits. For 47 that would be 11." },
          { text: "10x + y", right: true, why: "The tens digit is worth ten times itself: 47 = 10 × 4 + 7." },
          { text: "10y + x", why: "That's the reversed number, with y in the tens place." },
        ],
        ink: ["Original number = 10x + y", "Reversed number = 10y + x"],
      },
      equation(0.5, "Write the equation for the sum of the digits.", `x + y = ${s}`, [`x + y = ${s}   … (1)`], { otherwise: "Add the two digits." }),
      equation(1, `Now the second equation: the reversed number is ${D} ${more ? "more" : "less"} than the original.`, `10y + x = 10x + y ${more ? "+" : "-"} ${D}`, [`10y + x = 10x + y ${more ? "+" : "−"} ${D}`, `${line(...e2)}   … (2)`], {
        hint: `reversed number = original number ${more ? "+" : "−"} the difference`,
        mistakes: [
          { eq: `10y + x = 10x + y ${more ? "-" : "+"} ${D}`, say: `That makes the reversed number ${more ? "smaller" : "bigger"}. Read again which one is ${more ? "more" : "less"}.` },
          { eq: `10y + x = ${D}`, say: `${D} is the difference between the two numbers, so both must be in the equation.` },
        ],
        otherwise: "The reversed number is 10y + x and the original is 10x + y.",
      }),
      ...solveSteps(e1, e2, 0.5, [`The number is ${v.x}${v.y}.`]),
    ],
  };
}

// ---------------------------------------------------------------- fractions

type Change = [number, number];
const sayChange = ([a, b]: Change) => {
  const word = (k: number) => (k > 0 ? `${k} is added to` : `${-k} is subtracted from`);
  return a && b ? `${word(a)} both the numerator and the denominator` : a ? `${word(a)} the numerator` : `${word(b)} the denominator`;
};
const plus = (v: string, k: number, minus = "−") => (k === 0 ? v : `${v} ${k > 0 ? "+" : minus} ${Math.abs(k)}`);
const sort = ([a, b]: Change) => (a ? 2 : 0) + (b ? 1 : 0);

function fractionQ(r: R): Question {
  const change = (): Change => {
    const k = pick(r, [1, 2, 3, 4, -1, -2, -3]);
    return pick(r, [[k, 0], [0, k], [k, k]] as Change[]);
  };
  const v = until(
    r,
    () => {
      const x = int(r, 2, 13), y = int(r, 4, 19), c = change(), d = change();
      const cut = ([a, b]: Change) => {
        const g = gcd(x + a, y + b) || 1;
        return [(x + a) / g, (y + b) / g, g];
      };
      return { x, y, c, d, r1: cut(c), r2: cut(d) };
    },
    (t) =>
      t.x < t.y && gcd(t.x, t.y) === 1 && t.x + t.c[0] > 0 && t.x + t.d[0] > 0 &&
      [t.r1, t.r2].every(([p, q, g]) => p < q && q <= 5 && g > 1) && sort(t.c) !== sort(t.d) && t.r1[0] * t.r2[1] !== t.r2[0] * t.r1[1],
  );
  // (x + a)/(y + b) = p/q  →  qx − py = pb − qa
  const std = ([a, b]: Change, [p, q]: number[]): E => [q, -p, p * b - q * a];
  const [e1, e2] = [std(v.c, v.r1), std(v.d, v.r2)];
  const step = (i: 0 | 1, c: Change, [p, q]: number[], e: E): EquationStep => {
    const both = c[0] !== 0 && c[1] !== 0;
    const top = plus("x", c[0]), bottom = plus("y", c[1]);
    const typed = `(${plus("x", c[0], "-")})/(${plus("y", c[1], "-")}) = ${p}/${q}`;
    const wrongs = both
      ? [{ eq: `(${plus("x", c[0], "-")})/y = ${p}/${q}`, say: "The sentence changes both, the top and the bottom." }, { eq: `x/(${plus("y", c[1], "-")}) = ${p}/${q}`, say: "The sentence changes both, the top and the bottom." }]
      : [{ eq: `(${plus("x", c[1], "-")})/(${plus("y", c[0], "-")}) = ${p}/${q}`, say: "You changed the wrong part. The numerator is on top and the denominator is underneath." }];
    const topInk = c[0] ? `(${top})` : "x";
    const bottomInk = c[1] ? `(${bottom})` : "y";
    return equation(
      1,
      `${i ? "Now write" : "Write"} the ${i ? "second" : "first"} equation. You can type it as fractions, like (x + 5)/y = 2/3.`,
      typed,
      [`${topInk}/${bottomInk} = ${p}/${q}`, `${q}${topInk} = ${p === 1 ? (c[1] ? bottom : "y") : `${p}${bottomInk}`}`, `${line(...e)}   … (${i + 1})`],
      { hint: `The new top is ${top} and the new bottom is ${bottom}.`, mistakes: wrongs, otherwise: `Write the new fraction, with ${top} on top and ${bottom} underneath, and make it equal to ${p}/${q}.` },
    );
  };
  return {
    id: "fraction",
    ask: `A fraction becomes ${v.r1[0]}/${v.r1[1]} when ${sayChange(v.c)}. It becomes ${v.r2[0]}/${v.r2[1]} when ${sayChange(v.d)}. Find the fraction.`,
    show: ["Let the fraction be x/y."],
    ref: "Exercise 3.3",
    steps: [step(0, v.c, v.r1, e1), step(1, v.d, v.r2, e2), ...solveSteps(e1, e2, 0.5, [`The fraction is ${v.x}/${v.y}.`])],
  };
}

// ---------------------------------------------------------------- angles

function anglesQ(r: R, turn: number): Question {
  const v = until(
    r,
    () => ({ total: turn % 2 ? 90 : 180, k: int(r, 1, 4), d: int(r, 2, 30) * 2 }),
    (t) => (t.total - t.d) % (t.k + 1) === 0 && (t.total - t.d) / (t.k + 1) > 8 && !(t.k === 1 && (t.d === 18 || t.d < 9)) && !(t.total === 90 && t.k === 3 && t.d === 6) && t.d < t.total / 2,
  );
  const small = (v.total - v.d) / (v.k + 1);
  const big = v.total - small;
  const name = v.total === 180 ? "supplementary" : "complementary";
  const e1: E = [1, 1, v.total];
  const e2: E = [1, -v.k, v.d];
  return {
    id: "angles",
    ask: v.k === 1 ? `The larger of two ${name} angles is ${v.d}° more than the smaller. Find the two angles.` : `Two angles are ${name}. The larger is ${v.d}° more than ${TIMES[v.k]} the smaller. Find them.`,
    show: ["Let the larger angle be x° and the smaller be y°."],
    ref: "Exercise 3.2",
    steps: [
      equation(1, `The angles are ${name}. Write that as an equation.`, `x + y = ${v.total}`, [`${name[0].toUpperCase()}${name.slice(1)} angles:  x + y = ${v.total}   … (1)`], {
        mistakes: [{ eq: `x + y = ${270 - v.total}`, say: "Supplementary angles add up to 180°. Complementary angles add up to 90°." }],
        hint: "Supplementary angles make a straight line. Complementary angles make a right angle.",
        otherwise: `What do two ${name} angles add up to?`,
      }),
      equation(1, "Now write the second equation, from the other clue.", `x = ${v.k}y + ${v.d}`, [`x = ${v.k === 1 ? "" : v.k}y + ${v.d}`, `${line(...e2)}   … (2)`], {
        mistakes: [
          { eq: `y = ${v.k}x + ${v.d}`, say: "That makes y the larger angle, and you called the larger one x." },
          { eq: `x + ${v.d} = ${v.k}y`, say: `That makes x ${v.d}° less. The larger angle has the extra ${v.d}°.` },
        ],
        hint: `larger = ${v.k === 1 ? "" : `${v.k} × `}smaller + ${v.d}`,
        otherwise: "Start with x =, and turn the words after “is” into maths.",
      }),
      ...solveSteps(e1, e2, 0.5, [`The angles are ${big}° and ${small}°.`]),
    ],
  };
}

// ---------------------------------------------------------------- notes and coins

const MONEY = [
  { small: 20, big: 50, thing: "notes", text: (k: number, t: string) => `A shopkeeper counts the cash box. It holds only ₹20 and ₹50 notes. There are ${k} notes, worth ₹${t} in all.` },
  { small: 5, big: 10, thing: "coins", text: (k: number, t: string) => `Reena breaks open her piggy bank. It has only ₹5 and ₹10 coins. There are ${k} coins, worth ₹${t} in all.` },
  { small: 2, big: 5, thing: "coins", text: (k: number, t: string) => `A bus conductor has a bag of ₹2 and ₹5 coins. There are ${k} coins, worth ₹${t} in all.` },
  { small: 100, big: 500, thing: "notes", text: (k: number, t: string) => `Arun takes ₹${t} from the bank, in ₹100 and ₹500 notes. He gets ${k} notes.` },
];

function moneyQ(r: R): Question {
  const m = pick(r, MONEY);
  const v = until(r, () => ({ x: int(r, 4, 24), y: int(r, 4, 20) }), (t) => t.x !== t.y);
  const [count, total] = [v.x + v.y, v.x * m.small + v.y * m.big];
  const e1: E = [1, 1, count];
  const e2: E = [m.small, m.big, total];
  return {
    id: "money",
    ask: `${m.text(count, n(total))} How many of each are there?`,
    show: [`Let there be x ${m.thing} of ₹${m.small} and y ${m.thing} of ₹${m.big}.`],
    ref: "Exercise 3.3",
    steps: [
      equation(1, `Write an equation for the number of ${m.thing}.`, `x + y = ${count}`, [`Number of ${m.thing}:  x + y = ${count}   … (1)`], { mistakes: [{ eq: `x + y = ${total}`, say: `₹${n(total)} is what they're worth. This equation counts the ${m.thing}.` }], otherwise: `x and y are numbers of ${m.thing}. Together, how many are there?` }),
      equation(1, "Write an equation for what they are worth.", `${m.small}x + ${m.big}y = ${total}`, [`Value:  ${line(...e2)}   … (2)`], {
        mistakes: [{ eq: `x + y = ${total}`, say: `x ${m.thing} of ₹${m.small} are worth ${m.small}x rupees, not x rupees.` }, { eq: `${m.big}x + ${m.small}y = ${total}`, say: `Those are swapped. x is the number of ₹${m.small} ${m.thing}.` }],
        hint: `x ${m.thing} of ₹${m.small} are worth ${m.small}x rupees.`,
        otherwise: "Multiply each number by what one is worth, then add.",
      }),
      ...solveSteps(e1, e2, 0.5, [`There are ${v.x} ${m.thing} of ₹${m.small} and ${v.y} of ₹${m.big}.`]),
    ],
  };
}

// ---------------------------------------------------------------- a fixed charge and a rate

function rentQ(r: R): Question {
  const v = until(r, () => ({ f: int(r, 2, 4), a: int(r, 5, 9), b: int(r, 6, 12), x: int(r, 4, 20), y: int(r, 2, 6) }), (t) => t.b > t.a + 1 && t.f < t.a - 1 && !(t.f === 3 && t.a === 7));
  const [p, q] = [v.a - v.f, v.b - v.f];
  const [t1, t2] = [v.x + p * v.y, v.x + q * v.y];
  const [A, B] = pick(r, PEOPLE);
  const e1: E = [1, p, t1];
  const e2: E = [1, q, t2];
  const otherwise = "fixed charge + (extra days × charge for one day) = what was paid";
  return {
    id: "fixed",
    ask: `A shop rents out comics. There is a fixed charge for the first ${v.f} days, and an extra charge for each day after that. ${A} kept a comic for ${v.a} days and paid ₹${t1}. ${B} kept one for ${v.b} days and paid ₹${t2}. Find the fixed charge and the charge for each extra day.`,
    show: ["Let the fixed charge be ₹x and the charge for each extra day be ₹y."],
    ref: "Exercise 3.3",
    steps: [
      equation(1, `Write the equation for ${A}.`, `x + ${p}y = ${t1}`, [`${A}: ${v.a} − ${v.f} = ${p} extra days`, `${line(...e1)}   … (1)`], { mistakes: [{ eq: `x + ${v.a}y = ${t1}`, say: `The first ${v.f} of those ${v.a} days are covered by the fixed charge.` }], hint: `How many of ${A}’s ${v.a} days were extra days?`, otherwise }),
      equation(1, `Now the equation for ${B}.`, `x + ${q}y = ${t2}`, [`${B}: ${v.b} − ${v.f} = ${q} extra days`, `${line(...e2)}   … (2)`], { mistakes: [{ eq: `x + ${v.b}y = ${t2}`, say: `Take off the first ${v.f} days. They're in the fixed charge.` }], hint: `How many of ${B}’s ${v.b} days were extra days?`, otherwise }),
      ...solveSteps(e1, e2, 0.5, [`The fixed charge is ₹${v.x}, and each extra day costs ₹${v.y}.`]),
    ],
  };
}

function fixedQ(r: R, turn: number): Question {
  if (turn % 2) return rentQ(r);
  const v = until(r, () => ({ a: int(r, 6, 14), b: int(r, 12, 26), x: int(r, 4, 14) * 5, y: int(r, 9, 18) }), (t) => t.b > t.a + 3 && !(t.a === 10 && t.b === 15));
  const [t1, t2] = [v.x + v.a * v.y, v.x + v.b * v.y];
  const e1: E = [1, v.a, t1];
  const e2: E = [1, v.b, t2];
  const otherwise = "fare = fixed fare + distance × charge per km";
  return {
    id: "fixed",
    ask: `An auto charges a fixed fare, plus a charge for every kilometre. A ride of ${v.a} km costs ₹${t1}. A ride of ${v.b} km costs ₹${t2}. Find the fixed fare and the charge per kilometre.`,
    show: ["Let the fixed fare be ₹x and the charge per km be ₹y."],
    ref: "Exercise 3.2",
    steps: [
      equation(1, `Write the equation for the ${v.a} km ride.`, `x + ${v.a}y = ${t1}`, [`${line(...e1)}   … (1)`], { mistakes: [{ eq: `${v.a}x + y = ${t1}`, say: "That charges the fixed fare for every kilometre. x is paid once." }, { eq: `x + y = ${t1}`, say: `The ride was ${v.a} km long, so the charge per km is paid ${v.a} times.` }], hint: otherwise, otherwise }),
      equation(1, `Now the ${v.b} km ride.`, `x + ${v.b}y = ${t2}`, [`${line(...e2)}   … (2)`], { otherwise }),
      ...solveSteps(e1, e2, 0.5, [`The fixed fare is ₹${v.x} and the charge is ₹${v.y} per km.`]),
    ],
  };
}

// ---------------------------------------------------------------- case study

/** Three parts worth 1, 1 and 2 marks. The paper prints two versions of part (iii) and you answer one, so they take turns here. */
const caseQ = (r: R, turn: number): Question => (turn % 2 ? ticketsQ(r, turn % 4 === 1) : pricesQ(r, turn % 4 === 2));

function ticketsQ(r: R, bill: boolean): Question {
  const v = until(
    r,
    () => ({ a: int(r, 2, 6), b: int(r, 2, 7), c: int(r, 2, 8), d: int(r, 2, 7), x: int(r, 3, 12) * 10, y: int(r, 1, 6) * 10 }),
    (t) => t.x > t.y && t.b !== t.d && t.a !== t.c && t.a * t.d !== t.b * t.c && working([t.a, t.b, 0], [t.c, t.d, 0]).left[0] > 0,
  );
  const e1: E = [v.a, v.b, v.a * v.x + v.b * v.y];
  const e2: E = [v.c, v.d, v.c * v.x + v.d * v.y];
  const w = working(e1, e2);
  const [p, q] = [int(r, 2, 3), int(r, 2, 5)];
  const otherwise = "number of tickets × price of one, for each kind, then add";
  return {
    id: "case",
    ask: `Case study. A school fair sells two kinds of ticket, adult and child. The Das family buys ${v.a} adult and ${v.b} child tickets for ₹${n(e1[2])}. The Khan family buys ${v.c} adult and ${v.d} child tickets for ₹${n(e2[2])}.`,
    show: ["Let an adult ticket cost ₹x and a child ticket cost ₹y."],
    ref: "3.1 to 3.3",
    steps: [
      equation(1, "(i) Form a linear equation for the Das family.", `${v.a}x + ${v.b}y = ${e1[2]}`, [`(i)  ${line(...e1)}   … (1)`], { mistakes: v.a === v.b ? [] : [{ eq: `${v.b}x + ${v.a}y = ${e1[2]}`, say: "Those are swapped. x is the adult ticket." }], otherwise }),
      equation(1, "(ii) Form a linear equation for the Khan family.", `${v.c}x + ${v.d}y = ${e2[2]}`, [`(ii)  ${line(...e2)}   … (2)`], { mistakes: v.c === v.d ? [] : [{ eq: `${v.d}x + ${v.c}y = ${e2[2]}`, say: "Those are swapped. x is the adult ticket." }], otherwise }),
      { kind: "number", marks: 1, label: "x", unit: "rupees", answer: String(v.x), ask: bill ? `(iii) How much would ${p} adult and ${q} child tickets cost? Start with the price of an adult ticket.` : "(iii) What does one ticket of each kind cost? Start with the adult ticket.", hint: `Make the y terms match, then ${w.same ? "subtract" : "add"}.`, mistakes: [{ value: String(v.y), say: "That's the child ticket. x is the adult one." }], ink: [`(iii)  ${w.forX[0]}`, ...w.forX.slice(1)] },
      bill
        ? { kind: "number", marks: 1, label: "cost", unit: "rupees", answer: String(p * v.x + q * v.y), ask: `Now the cost of ${p} adult and ${q} child tickets.`, hint: `Find y first: put x = ${v.x} into equation (1).`, ink: [w.forY.join(",  "), `Cost = ${p} × ${v.x} + ${q} × ${v.y} = ₹${n(p * v.x + q * v.y)}`] }
        : { kind: "number", marks: 1, label: "y", unit: "rupees", answer: String(v.y), ask: "And the child ticket?", hint: `Put x = ${v.x} into equation (1).`, ink: [...w.forY, `An adult ticket costs ₹${v.x} and a child ticket ₹${v.y}.`] },
    ],
  };
}

/** Two weeks at a stall: the price of both packs goes up, and only the totals are known. */
function pricesQ(r: R, second: boolean): Question {
  const v = until(
    r,
    () => ({ a: int(r, 2, 5) * 5, up: int(r, 1, 3), gap: int(r, 1, 3) * 5, x: int(r, 4, 20) * 10, y: int(r, 3, 15) * 10, p: int(r, 6, 30) * 10, q: int(r, 4, 25) * 10 }),
    (t) => t.x !== t.y && t.p !== t.q && t.p + t.q > t.x + t.y && t.x !== t.p && t.y !== t.q,
  );
  const b = v.a + v.gap;
  const [a2, b2] = [v.a + v.up, b + v.up];
  const s1 = v.a * v.x + b * v.y, s2 = a2 * v.p + b2 * v.q;
  const [X, Y] = second ? ["p", "q"] : ["x", "y"];
  const [small, large, count] = second ? [v.p, v.q, v.p + v.q] : [v.x, v.y, v.x + v.y];
  const sale: E = second ? [a2, b2, s2] : [v.a, b, s1];
  const w = working(sale, [1, 1, count], X, Y);
  const otherwise = "price × number of packs, for each size, then add. The total is the money";
  const week = second ? "second" : "first";
  return {
    id: "case",
    ask: `Case study. A juice stall sells small packs for ₹${v.a} and large packs for ₹${b}. In the first week it sold ${n(v.x + v.y)} packs for ₹${n(s1)}. Then both prices went up by ₹${v.up}. In the second week it sold ${n(v.p + v.q)} packs for ₹${n(s2)}.`,
    show: ["First week: x small packs and y large packs.", "Second week: p small packs and q large packs."],
    ref: "3.1 to 3.3",
    steps: [
      equation(1, "(i) Form a linear equation for the money of the first week.", `${v.a}x + ${b}y = ${s1}`, [`(i)  ${line(v.a, b, s1)}${second ? "" : "   … (1)"}`], { mistakes: [{ eq: `x + y = ${v.x + v.y}`, say: "That's true, but it counts the packs. The question asks about the money." }, { eq: `${b}x + ${v.a}y = ${s1}`, say: "Those are swapped. x is the small pack." }], otherwise }),
      { ...equation(1, "(ii) Form a linear equation for the money of the second week.", `${a2}p + ${b2}q = ${s2}`, [`(ii)  ${line(a2, b2, s2, "p", "q")}${second ? "   … (1)" : ""}`], { mistakes: [{ eq: `${v.a}p + ${b}q = ${s2}`, say: `Those are the old prices. Both went up by ₹${v.up}.` }, { eq: `p + q = ${v.p + v.q}`, say: "That's true, but it counts the packs. The question asks about the money." }], otherwise }), letters: ["p", "q"] },
      { ...equation(0.5, `(iii) How many packs of each size were sold in the ${week} week? First write a second equation in ${X} and ${Y}.`, `${X} + ${Y} = ${count}`, [`(iii)  ${line(1, 1, count, X, Y)}   … (2)`], { hint: `How many packs were sold in all in the ${week} week?`, otherwise: "Use the number of packs sold that week" }), letters: [X, Y] },
      { kind: "number", marks: 1, label: X, unit: "small packs", answer: String(small), ask: `So what is ${X}?`, hint: `Multiply (2) by ${sale[1]}, and subtract.`, mistakes: [{ value: String(large), say: `That's ${Y}, the number of large packs.` }], ink: w.forX },
      { kind: "number", marks: 0.5, label: Y, unit: "large packs", answer: String(large), ask: `And ${Y}?`, hint: `Use ${X} + ${Y} = ${count}.`, ink: [`Put ${X} = ${small} in (2):  ${Y} = ${count} − ${small} = ${large}`, `${small} small packs and ${large} large packs`] },
    ],
  };
}

// ---------------------------------------------------------------- one mark

/** The four standard answers to an assertion–reason question. */
export const AR: string[] = [
  "Both A and R are true, and R is the correct explanation of A.",
  "Both A and R are true, but R is not the correct explanation of A.",
  "A is true, but R is false.",
  "A is false, but R is true.",
];
export function assertion(a: string, reason: string, right: number, why: string, ref: string, id: string): Question {
  return {
    id, ref,
    ask: "Read the assertion (A) and the reason (R), then choose the right option.",
    show: [`A: ${a}`, `R: ${reason}`],
    steps: [{ kind: "choice", marks: 1, fixed: true, ask: "First decide whether each one is true. Then ask whether R explains A.", options: AR.map((text, i) => ({ text, right: i === right, why })), ink: [`(${"ABCD"[right]}) ${AR[right]}`, why] }],
  };
}

const REASONS = [
  assertion("The pair x + 2y = 5 and 2x + 4y = 9 has no solution.", "If a₁/a₂ = b₁/b₂ ≠ c₁/c₂, the two lines are parallel.", 0, "The ratios are 1/2, 1/2 and 5/9. That makes the lines parallel, and parallel lines never meet.", "3.2, Table 3.1, p. 26", "ar-parallel"),
  assertion("If the two lines coincide, the pair is consistent.", "A consistent pair always has exactly one solution.", 2, "Coinciding lines have infinitely many solutions, and that counts as consistent. So R is false: consistent means one or more.", "3.2, p. 25", "ar-dependent"),
  assertion("The lines x = 3 and y = 2 cross at (3, 2).", "Parallel lines never meet.", 1, "Both are true. But x = 3 and y = 2 aren't parallel, so R has nothing to do with A.", "3.2, p. 25", "ar-axis"),
  assertion("The pair 2x + 3y = 6 and 4x + 6y = 12 has exactly one solution.", "If a₁/a₂ = b₁/b₂ = c₁/c₂, the pair has infinitely many solutions.", 3, "All three ratios are 1/2, so there are infinitely many solutions. A is false and R is true.", "3.2, Table 3.1, p. 26", "ar-same"),
];

const fitsQ = (r: R): Question => {
  const v = until(r, () => ({ x: int(r, 1, 7), y: int(r, -5, 6), a: int(r, 2, 5), b: int(r, 2, 5) }), (t) => t.x !== t.y && t.y !== 0 && t.x !== -t.y && t.a !== t.b && t.y - t.x !== 1);
  const [c1, c2] = [v.x + v.y, v.a * v.x - v.b * v.y];
  const opt = (x: number, y: number, why: string): Option => ({ text: `x = ${n(x)}, y = ${n(y)}`, why });
  return {
    id: "mc-fits", ref: "3.3.1, p. 31", ask: "Which values solve this pair?", show: [line(1, 1, c1), line(v.a, -v.b, c2)],
    steps: [{
      kind: "choice", marks: 1, ask: "Try each one in both equations.", hint: "A pair that fits only one of the equations is not a solution.",
      options: [
        { ...opt(v.x, v.y, "It fits both equations."), right: true },
        opt(v.y, v.x, "The right numbers the wrong way round. They fit the first equation, but not the second."),
        opt(v.x + 1, v.y - 1, "It fits the first equation only. Try it in the second."),
        opt(v.x, -v.y, "Check the sign of y in the first equation."),
      ],
      ink: [`x = ${n(v.x)}, y = ${n(v.y)}`, `Check: ${n(v.x)} ${v.y < 0 ? "−" : "+"} ${n(Math.abs(v.y))} = ${n(c1)}, and ${v.a}(${n(v.x)}) − ${v.b}(${n(v.y)}) = ${n(c2)}`],
    }],
  };
};

const parallelQ = (r: R): Question => {
  const v = until(r, () => ({ a: int(r, 1, 5), b: int(r, 1, 6), c: int(r, 3, 13), k: int(r, 2, 4), e: int(r, 1, 5) }), (t) => t.a !== t.b && gcd(t.a, gcd(t.b, t.c)) === 1);
  return {
    id: "mc-parallel", ref: "3.2, Table 3.1, p. 26", ask: `Which line is parallel to ${line(v.a, v.b, v.c)}?`,
    steps: [{
      kind: "choice", marks: 1, ask: "Choose one.", hint: "You want a₁/a₂ = b₁/b₂, with a different c₁/c₂.",
      options: [
        { text: line(v.a * v.k, v.b * v.k, v.c * v.k + v.e), right: true, why: `x and y are both multiplied by ${v.k}, and the right side isn't. Parallel.` },
        { text: line(v.a * v.k, v.b * v.k, v.c * v.k), why: `Everything is multiplied by ${v.k}, so this is the same line.` },
        { text: line(v.a * v.k, -v.b * v.k, v.c + v.e), why: "The sign of y has changed, so this one crosses it." },
        { text: line(v.b * v.k, v.a * v.k, v.c * v.k + v.e), why: "The numbers of x and y are swapped, so the slope is different." },
      ],
      ink: [line(v.a * v.k, v.b * v.k, v.c * v.k + v.e), `a₁/a₂ = b₁/b₂ = 1/${v.k}, and c₁/c₂ = ${frac(v.c, v.c * v.k + v.e)}`],
    }],
  };
};

const axisQ = (r: R): Question => {
  const v = until(r, () => ({ a: int(r, 2, 7), b: int(r, 2, 7) }), (t) => t.a !== t.b);
  const c = v.a * v.b;
  return {
    id: "mc-axis", ref: "3.2, p. 26", ask: `Where does the line ${line(v.a, v.b, c)} cut the y-axis?`,
    steps: [{
      kind: "choice", marks: 1, ask: "Choose one.", hint: "Every point on the y-axis has x = 0.",
      options: [
        { text: `(0, ${v.a})`, right: true, why: `Put x = 0: ${v.b}y = ${c}, so y = ${v.a}.` },
        { text: `(${v.b}, 0)`, why: "That's where it cuts the x-axis. On the y-axis, x = 0." },
        { text: `(0, ${v.b})`, why: `Put x = 0 and y = ${v.b}: you get ${v.b * v.b}, not ${c}.` },
        { text: `(${v.a}, ${v.b})`, why: "A point on the y-axis must have x = 0." },
      ],
      ink: [`On the y-axis x = 0, so ${v.b}y = ${c} and y = ${v.a}.`, `The point is (0, ${v.a}).`],
    }],
  };
};

const sumQ = (r: R): Question => {
  const v = until(r, () => ({ s: int(r, 9, 30), d: int(r, 1, 9) }), (t) => (t.s + t.d) % 2 === 0 && t.s > t.d + 3 && (t.s + t.d) / 2 !== t.s - t.d);
  const [big, small] = [(v.s + v.d) / 2, (v.s - v.d) / 2];
  return {
    id: "mc-sum", ref: "3.3.2, p. 35", ask: `Two numbers add up to ${v.s}, and their difference is ${v.d}. What is the larger one?`,
    steps: [{
      kind: "choice", marks: 1, ask: "Choose one.", hint: `Write x + y = ${v.s} and x − y = ${v.d}, then add.`,
      options: [
        { text: String(big), right: true, why: `Add the equations: 2x = ${v.s + v.d}, so x = ${big}.` },
        { text: String(small), why: "That's the smaller one." },
        { text: String(v.s + v.d), why: "That's 2x. Divide it by 2." },
        { text: String(v.s - v.d), why: "That's 2y, twice the smaller number." },
      ],
      ink: [`x + y = ${v.s},  x − y = ${v.d}`, `Adding:  2x = ${v.s + v.d}, so x = ${big}`],
    }],
  };
};

const uniqueQ = (r: R): Question => {
  const v = until(r, () => ({ a: int(r, 2, 5), b: int(r, 2, 7), m: int(r, 2, 4), c: int(r, 1, 9), d: int(r, 2, 9) }), (t) => t.a !== t.b && t.c !== t.d);
  const bad = v.m * v.b;
  return {
    id: "mc-unique", ref: "3.2, Table 3.1, p. 26", ask: "For what value of k does this pair have a unique solution?", show: [`${v.a * v.m}x + ky + ${v.c} = 0`, `${v.a}x + ${v.b}y + ${v.d} = 0`],
    steps: [{
      kind: "choice", marks: 1, ask: "Choose one.", hint: "A unique solution needs a₁/a₂ ≠ b₁/b₂.",
      options: [
        { text: `k ≠ ${bad}`, right: true, why: `a₁/a₂ = ${v.m}, so k/${v.b} must not be ${v.m}. Every k except ${bad} will do.` },
        { text: `k = ${bad} only`, why: `With k = ${bad} the first two ratios are equal, and the lines never cross at just one point.` },
        { text: `k ≠ ${v.b}`, why: `k = ${v.b} is fine: k/${v.b} would be 1, and a₁/a₂ is ${v.m}.` },
        { text: `k = ${v.b} only`, why: `k = ${v.b} does give a unique solution, but so do many other values.` },
      ],
      ink: [`a₁/a₂ ≠ b₁/b₂,  so ${v.m} ≠ k/${v.b}`, `k ≠ ${bad}`],
    }],
  };
};

const fractionOneQ = (r: R): Question => {
  const v = until(r, () => ({ p: int(r, 3, 8), m: int(r, 2, 4) }), () => true);
  const d = v.m * v.p - 1;
  return {
    id: "mc-fraction", ref: "3.3", ask: `The numerator and denominator of a fraction add up to ${v.p + d}. If 1 is added to the denominator, the fraction becomes 1/${v.m}. What is the fraction?`,
    steps: [{
      kind: "choice", marks: 1, ask: "Choose one.", hint: "Test each option: check the sum first, then add 1 to the denominator.",
      options: [
        { text: `${v.p}/${d}`, right: true, why: `${v.p} + ${d} = ${v.p + d}, and ${v.p}/${d + 1} = 1/${v.m}. Both fit.` },
        { text: `${v.p}/${d + 1}`, why: "That's the new fraction. The question asks for the first one." },
        { text: `${v.p + 1}/${d - 1}`, why: `The sum is right, but ${v.p + 1}/${d} isn't 1/${v.m}.` },
        { text: `${v.p - 1}/${d + 1}`, why: `The sum is right, but ${v.p - 1}/${d + 2} isn't 1/${v.m}.` },
      ],
      ink: [`${v.p}/${d}`, `Check: ${v.p} + ${d} = ${v.p + d}, and ${v.p}/(${d} + 1) = 1/${v.m}`],
    }],
  };
};

const otherLineQ = (r: R): Question => {
  const v = until(
    r,
    () => ({ x: int(r, 1, 6), y: int(r, -4, 5), s: pick(r, [1, -1]), k: int(r, 2, 4), a: int(r, 2, 5), b: int(r, 2, 5), off: int(r, 2, 5), order: pick(r, [[0, 1, 2], [1, 0, 2], [2, 0, 1], [0, 2, 1], [1, 2, 0], [2, 1, 0]]) }),
    (t) => t.y !== 0 && t.a !== t.b && t.x + t.s * t.y !== 0 && t.a * t.x - t.b * t.y !== 0,
  );
  const c = v.x + v.s * v.y, d = v.a * v.x - v.b * v.y;
  const kinds = [line(v.k, v.s * v.k, v.k * c), line(v.a, -v.b, d), line(v.a, -v.b, d + v.off)];
  const roman = ["I", "II", "III"];
  // Where each of the three ended up: the same line again, one through the point, one that misses it.
  const [same, through, miss] = [0, 1, 2].map((k) => v.order.indexOf(k));
  const at = `(${n(v.x)}, ${n(v.y)})`;
  return {
    id: "mc-other", ref: "3.2, p. 25–26", ask: `Two lines cross at ${at} and nowhere else. One of them is ${line(1, v.s, c)}. Which of these could be the other one?`,
    show: v.order.map((k, i) => `${roman[i]}:  ${kinds[k]}`),
    steps: [{
      kind: "choice", marks: 1, fixed: true, ask: "Put the point into each one. Then look for a line that is the first one again.", hint: "A multiple of the first line meets it everywhere, not at one point.",
      options: [
        ...roman.map((t, i) => ({
          text: `${t} only`, right: i === through,
          why: i === through ? `${at} fits it, and it isn't a multiple of the first line.` : i === same ? `That's the first line multiplied by ${v.k}. The two would meet at every point.` : `${at} doesn't fit this one.`,
        })),
        { text: `${[same, through].sort().map((i) => roman[i]).join(" and ")}`, why: `The point fits both, but ${roman[same]} is the first line multiplied by ${v.k}, so it would meet it everywhere.` },
      ],
      ink: [`${roman[through]} only`, `${roman[same]} is the same line again, and ${at} isn't on ${roman[miss]}.`],
    }],
  };
};

const ONES = [uniqueQ, fitsQ, fractionOneQ, parallelQ, otherLineQ, axisQ, sumQ];
const MIXED = takeTurns(ONES, REASONS.map((q) => () => q));
const oneQ = (r: R, k: number) => MIXED[k % MIXED.length](r);

// ---------------------------------------------------------------- the topics

const topic = (id: keyof typeof MATHS_LESSONS, marks: number, title: string, about: string, make: Topic["make"], forms?: number): Topic => ({ id, marks, title, about, make, forms, asked: ASKED[id], lesson: MATHS_LESSONS[id] });
const ASKED: Partial<Record<keyof typeof MATHS_LESSONS, string>> = { case: "Standard, Q36", digits: "Basic, Q31", one: "Standard Q3, Basic Q3 and Q4" };

export const MATHS: Topic[] = [
  topic("solve", 3, "Solve by elimination", "Marks go to the lines of working, so a bare answer loses most of them.", solvePairQ),
  topic("substitute", 3, "Solve by substitution", "If the question names the method, the marks are for that method.", substituteQ),
  topic("kinds", 2, "How many solutions?", "Compare three ratios and name the pair, without solving it.", kindsQ, 3),
  topic("findk", 3, "Find the value of k", "The same three ratios, with a letter hidden in one of them.", findKQ, 3),
  topic("graph", 5, "Solve by graph, with a triangle", "Two tables, a graph, the crossing point and an area.", graphQ),
  topic("ages", 3, "Ages", "Two sentences about the past and the future, and one answer for now.", agesQ),
  topic("digits", 3, "Digits and the reversed number", "A two-digit number, turned round.", digitsQ),
  topic("fraction", 3, "Fractions", "Change the top or the bottom, and find the fraction you started with.", fractionQ),
  topic("angles", 3, "Pairs of angles", "Supplementary or complementary, and one clue about the two.", anglesQ),
  topic("money", 3, "Notes and coins", "One equation counts them. The other says what they are worth.", moneyQ),
  topic("fixed", 3, "A fixed charge and a rate", "Something paid once, and something paid again for every day or kilometre.", fixedQ),
  topic("case", 4, "Case study", "A short passage and three parts: 1, 1 and 2 marks.", caseQ, 4),
  topic("one", 1, "One-mark questions", "Multiple choice, and assertion and reason.", oneQ, MIXED.length),
];
