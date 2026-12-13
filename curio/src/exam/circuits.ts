import { int, n, until } from "./make";
import type { CircuitDrawing, Lesson, NumberStep, Question, R } from "./types";

/**
 * "The figure shows a circuit": resistors drawn on slanting wires, as in the CBSE sample paper.
 * The skill is seeing which ones are in series and which are in parallel, so each shape is drawn
 * so that a pair in parallel doesn't look like one at first.
 */

const ohms = (v: number) => `${n(v)} Ω`;
const side = (a: number, b: number) => (a * b) / (a + b);
const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
const fr = (a: number, b: number) => `${a / g(a, b)}/${b / g(a, b)}`;
/** "1/R = 1/3 + 1/6 = 1/2, so R = 2 Ω" */
const inParallel = (name: string, a: number, b: number) => `1/${name} = 1/${a} + 1/${b} = ${fr(a + b, a * b)}, so ${name} = ${ohms(side(a, b))}`;
const add = (...xs: number[]) => `${xs.map(n).join(" + ")} = ${ohms(xs.reduce((s, x) => s + x, 0))}`;

const NAMES = { A: [-12, -8], B: [12, -8] } as Record<string, [number, number]>;

/** A triangle standing on A and B, and a wedge hanging to the right of B. */
const triangle = (p1: number, p2: number, q: number, t: number, u: number, s: number, V: number): CircuitDrawing => ({
  w: 450, h: 250,
  at: { A: [70, 125], T: [145, 25], B: [220, 125], C: [270, 125], D: [395, 125], E: [325, 195], K: [436, 125], G: [436, 232], H: [70, 232] },
  edges: [
    { a: "A", b: "T", kind: "resistor", text: ohms(p1) }, { a: "T", b: "B", kind: "resistor", text: ohms(p2) }, { a: "A", b: "B", kind: "resistor", text: ohms(q) },
    { a: "B", b: "C", kind: "wire" }, { a: "C", b: "D", kind: "resistor", text: ohms(t) }, { a: "C", b: "E", kind: "wire" }, { a: "E", b: "D", kind: "resistor", text: ohms(u), below: true },
    { a: "D", b: "K", kind: "wire" }, { a: "K", b: "G", kind: "wire" }, { a: "H", b: "A", kind: "resistor", text: ohms(s) }, { a: "H", b: "G", kind: "battery", text: `${V} V` },
  ],
  names: NAMES,
  alt: `A ${V} V battery in series with ${ohms(s)}. Between A and B, ${ohms(p1)} and ${ohms(p2)} in series are in parallel with ${ohms(q)}. After B, ${ohms(t)} is in parallel with ${ohms(u)}.`,
});
/** A square on its corner, then a box with a wire through the middle. */
const diamond = (a: number, b: number, c: number, d: number, V: number): CircuitDrawing => ({
  w: 450, h: 260,
  at: { P: [45, 115], U: [120, 35], L: [120, 195], A: [195, 115], C: [195, 45], D: [395, 45], B: [395, 115], G: [395, 242], H: [45, 242] },
  edges: [
    { a: "P", b: "U", kind: "resistor", text: ohms(a) }, { a: "U", b: "A", kind: "wire" }, { a: "P", b: "L", kind: "wire" }, { a: "L", b: "A", kind: "resistor", text: ohms(b), below: true },
    { a: "A", b: "C", kind: "wire" }, { a: "C", b: "D", kind: "resistor", text: ohms(c) }, { a: "D", b: "B", kind: "wire" }, { a: "A", b: "B", kind: "resistor", text: ohms(d) },
    { a: "B", b: "G", kind: "wire" }, { a: "H", b: "P", kind: "wire" }, { a: "H", b: "G", kind: "battery", text: `${V} V` },
  ],
  names: { A: [18, 20], B: [16, 5] },
  alt: `A ${V} V battery. First ${ohms(a)} in parallel with ${ohms(b)}, then, between A and B, ${ohms(c)} in parallel with ${ohms(d)}.`,
});
/** Two resistors on one branch of a triangle, and one resistor on the way back. */
const tent = (p: number, q: number, s: number, V: number): CircuitDrawing => ({
  w: 400, h: 240,
  at: { A: [70, 120], T: [195, 25], B: [320, 120], G: [320, 222], H: [70, 222] },
  edges: [
    { a: "A", b: "T", kind: "wire" }, { a: "T", b: "B", kind: "resistor", text: ohms(p) }, { a: "A", b: "B", kind: "resistor", text: ohms(q) },
    { a: "B", b: "G", kind: "resistor", text: ohms(s) }, { a: "H", b: "A", kind: "wire" }, { a: "H", b: "G", kind: "battery", text: `${V} V` },
  ],
  names: NAMES,
  alt: `A ${V} V battery in series with ${ohms(s)}. Between A and B, ${ohms(p)} is in parallel with ${ohms(q)}.`,
});

const OHM = ["ohm (Ω)", "volt (V)", "ampere (A)", "watt (W)"];
const num = (marks: number, label: string, answer: number, unit: number, ask: string, hint: string, ink: string[], mistakes: NumberStep["mistakes"] = []): NumberStep => ({
  kind: "number", marks, label, answer: String(Number(answer.toFixed(6))), units: { right: OHM[unit], options: OHM }, ask, hint, ink,
  mistakes: mistakes.filter((m) => Math.abs(Number(m.value) - answer) > 0.06),
});
const ASK = "The figure shows a battery joined to several resistors. (A) Find the total current supplied by the battery. (B) Find the potential difference between A and B.";
const last = (I: number, rab: number, V: number): NumberStep =>
  num(1, "V", I * rab, 1, "(B) What is the potential difference between A and B?", "V = IR, with the current you found and only the resistance between A and B.", [`(B)  V = IR = ${n(I)} × ${n(rab)} = ${n(I * rab)} V`], [{ value: String(V), say: `${V} V is the whole battery. The rest of the circuit takes a share of it.` }]);

export function figureQ(r: R, turn: number): Question {
  if (turn % 2 === 0) {
    const v = until(
      r,
      () => ({ p1: int(r, 1, 8), p2: int(r, 1, 8), q: int(r, 2, 15), t: int(r, 2, 12), u: int(r, 2, 12), s: int(r, 1, 9), I: int(r, 1, 6) / 2 }),
      (x) => whole(side(x.p1 + x.p2, x.q)) && whole(side(x.t, x.u)) && x.p1 + x.p2 !== x.q && whole(x.I * (x.s + side(x.p1 + x.p2, x.q) + side(x.t, x.u))) && x.I * (x.s + side(x.p1 + x.p2, x.q) + side(x.t, x.u)) <= 30 && x.I * (x.s + side(x.p1 + x.p2, x.q) + side(x.t, x.u)) >= 6,
    );
    const rab = side(v.p1 + v.p2, v.q), rcd = side(v.t, v.u), R = v.s + rab + rcd, V = R * v.I;
    return {
      id: "figure", ref: "11.6", ask: ASK, figure: triangle(v.p1, v.p2, v.q, v.t, v.u, v.s, V),
      steps: [
        num(1, "R", rab, 0, "Start with the triangle. What is the resistance between A and B?", `Follow the top path from A to B: you pass ${ohms(v.p1)}, then ${ohms(v.p2)}. So those two are in series, and that path is in parallel with ${ohms(v.q)}.`, [`Top path from A to B:  ${add(v.p1, v.p2)}`, inParallel("R₁", v.p1 + v.p2, v.q)], [{ value: String(v.p1 + v.p2 + v.q), say: "You added all three. The current splits at A, so the two paths are in parallel." }, { value: String(v.p1 + v.p2), say: `That's the top path alone. The ${ohms(v.q)} joins the same two points.` }]),
        num(0.5, "R", R, 0, "Now the total resistance of the circuit.", `${ohms(v.t)} and ${ohms(v.u)} start at one point and end at one point, so they are in parallel. Then add the three parts that are in series.`, [inParallel("R₂", v.t, v.u), `R = ${add(v.s, rab, rcd)}`], [{ value: String(v.s + rab + v.t + v.u), say: `${ohms(v.t)} and ${ohms(v.u)} join the same two points. They are in parallel, not in series.` }, { value: String(rab + rcd), say: `Don't forget the ${ohms(v.s)} on the left.` }]),
        num(0.5, "I", v.I, 2, "(A) What current does the battery supply?", "I = V/R, with the whole voltage and the whole resistance.", [`(A)  I = V/R = ${n(V)}/${n(R)} = ${n(v.I)} A`]),
        last(v.I, rab, V),
      ],
    };
  }
  const v = until(
    r,
    () => ({ a: int(r, 2, 15), b: int(r, 2, 15), c: int(r, 2, 20), d: int(r, 2, 20), I: int(r, 1, 6) / 2 }),
    (x) => whole(side(x.a, x.b)) && whole(side(x.c, x.d)) && x.a !== x.c && side(x.a, x.b) !== side(x.c, x.d) && whole(x.I * (side(x.a, x.b) + side(x.c, x.d))) && x.I * (side(x.a, x.b) + side(x.c, x.d)) <= 30 && x.I * (side(x.a, x.b) + side(x.c, x.d)) >= 4,
  );
  const r1 = side(v.a, v.b), rab = side(v.c, v.d), R = r1 + rab, V = R * v.I;
  return {
    id: "figure", ref: "11.6", ask: ASK, figure: diamond(v.a, v.b, v.c, v.d, V),
    steps: [
      num(1, "R", rab, 0, "Start with the box. What is the resistance between A and B?", `Go from A to B. You can pass through ${ohms(v.c)} or through ${ohms(v.d)}, but never through both. That means parallel.`, [inParallel("R₂", v.c, v.d)], [{ value: String(v.c + v.d), say: "You added them. The current splits at A and meets again at B, so they are in parallel." }]),
      num(0.5, "R", R, 0, "Now the total resistance of the circuit.", `In the slanting square the current splits too: ${ohms(v.a)} and ${ohms(v.b)} are in parallel. The square and the box are in series.`, [inParallel("R₁", v.a, v.b), `R = ${add(r1, rab)}`], [{ value: String(v.a + v.b + rab), say: `${ohms(v.a)} and ${ohms(v.b)} are on different paths, so they are in parallel.` }]),
      num(0.5, "I", v.I, 2, "(A) What current does the battery supply?", "I = V/R, with the whole voltage and the whole resistance.", [`(A)  I = V/R = ${n(V)}/${n(R)} = ${n(v.I)} A`]),
      last(v.I, rab, V),
    ],
  };
}

export const FIGURE_LESSON: Lesson = {
  ask: ASK,
  figure: tent(12, 4, 2, 10),
  steps: [
    { say: "Don't let the slanting wire worry you. A straight wire has no resistance, so its shape doesn't matter. Put a finger on A and go to B. There are two ways, one through 12 Ω and one through 4 Ω. Two ways between the same two points means parallel.", ink: ["1/R₁ = 1/12 + 1/4 = 4/12, so R₁ = 3 Ω"], marks: 1 },
    { say: "Now think of A to B as one resistor of 3 Ω. All the current goes through it and then through the 2 Ω. One path only means series, so add.", ink: ["R = 3 + 2 = 5 Ω"], marks: 0.5 },
    { say: "Ohm's law for the whole circuit answers part (A).", ink: ["(A)  I = V/R = 10/5 = 2 A"], marks: 0.5 },
    { say: "Part (B) asks about one piece of the circuit, so use the resistance of that piece. The answer must be less than 10 V, because the 2 Ω takes the rest.", ink: ["(B)  V = IR = 2 × 3 = 6 V"], marks: 1 },
  ],
  keep: "Trace it with a finger. If you can choose your way, it's parallel. If there's only one way, it's series.",
};
