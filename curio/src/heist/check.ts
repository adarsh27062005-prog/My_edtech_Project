/**
 * Step-by-step judges for the Heist machines. Pure functions: easy to test, no React.
 * Every "no" explains what the player's answer actually says, so a wrong answer still teaches.
 */
import {
  classify,
  coefOf,
  combine,
  equivalent,
  evalLin,
  isolatedVar,
  parseEquation,
  scaleEquation,
  showEq,
  showLin,
  showQ,
  solveOne,
  solvePair,
  varsIn,
  type Equation,
  type Kind,
  type Lin,
} from "./math/linear";
import { abs, add, eq, isZero, mul, neg, parseQ, q, type Q } from "./math/rational";

/** `slip` marks a typing problem (not a maths mistake), which shouldn't raise the alarm. */
export type Verdict<T = undefined> = { ok: true; value: T } | { ok: false; say: string; slip?: boolean };
const yes = <T,>(value: T): Verdict<T> => ({ ok: true, value });
const no = (say: string): Verdict<never> => ({ ok: false, say });
const slip = (say: string): Verdict<never> => ({ ok: false, say, slip: true });

/** Replaces {thing} with the letter the player chose for it. */
export function fill(text: string, bind: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => bind[k] ?? m);
}

/** Parses an equation that comes from our own data; throws loudly if we wrote it wrong. */
export function own(text: string, letters: string[], bind: Record<string, string> = {}): Equation {
  const r = parseEquation(fill(text, bind), letters);
  if (!r.ok) throw new Error(`Bad equation in job data: "${text}" (${r.error})`);
  return r.value;
}

// ---------------------------------------------------------------- writing equations

export function checkWrite(
  input: string,
  answers: string[],
  mistakes: { eq: string; say: string }[] = [],
  otherwise: string,
  letters: [string, string],
  bind: Record<string, string>,
  found: number[] = [],
): Verdict<number> {
  const r = parseEquation(input, letters);
  if (!r.ok) return slip(r.error);
  const e = r.value;
  if (varsIn(e.form).length === 0) return no("There's no letter left in that. The clue is about the unknowns.");
  const hit = answers.findIndex((a) => equivalent(own(a, letters, bind).form, e.form));
  if (hit >= 0) {
    if (found.includes(hit)) return slip("You've already written that one.");
    return yes(hit);
  }
  for (const m of mistakes) if (equivalent(own(m.eq, letters, bind).form, e.form)) return no(m.say);
  return no(otherwise);
}

// ---------------------------------------------------------------- points and beams

export type Point = { x: number; y: number };
const at = (p: Point, letters: [string, string]) => ({ [letters[0]]: q(p.x), [letters[1]]: q(p.y) });

/** Does the point lie on the beam? If not, say what the equation gives there. */
export function checkPoint(e: Equation, p: Point, letters: [string, string]): Verdict {
  const vals = at(p, letters);
  const l = evalLin(e.lhs, vals);
  const r = evalLin(e.rhs, vals);
  if (eq(l, r)) return yes(undefined);
  const where = `At (${p.x}, ${p.y})`;
  const rConst = varsIn(e.rhs).length === 0;
  const lConst = varsIn(e.lhs).length === 0;
  if (rConst) return no(`${where}: ${showLin(e.lhs, letters)} = ${showQ(l)}, not ${showQ(r)}.`);
  if (lConst) return no(`${where}: ${showLin(e.rhs, letters)} = ${showQ(r)}, not ${showQ(l)}.`);
  return no(`${where}: ${showLin(e.lhs, letters)} is ${showQ(l)}, but ${showLin(e.rhs, letters)} is ${showQ(r)}.`);
}

/** The ends of a line clipped to the grid, for drawing a beam. */
export function beamEnds(e: Equation, letters: [string, string], g: { x: [number, number]; y: [number, number] }): [Point, Point] | null {
  const a = coefOf(e.form, letters[0]);
  const b = coefOf(e.form, letters[1]);
  const c = e.form.c;
  const A = a.n / a.d, B = b.n / b.d, C = c.n / c.d;
  const pts: Point[] = [];
  const push = (x: number, y: number) => {
    const eps = 1e-9;
    if (x < g.x[0] - eps || x > g.x[1] + eps || y < g.y[0] - eps || y > g.y[1] + eps) return;
    if (!pts.some((p) => Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 1e-6)) pts.push({ x, y });
  };
  if (B !== 0) {
    push(g.x[0], -(A * g.x[0] + C) / B);
    push(g.x[1], -(A * g.x[1] + C) / B);
  }
  if (A !== 0) {
    push(-(B * g.y[0] + C) / A, g.y[0]);
    push(-(B * g.y[1] + C) / A, g.y[1]);
  }
  return pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null;
}

// ---------------------------------------------------------------- substitution

export interface SubStep1 {
  /** The letter made the subject, e.g. "s". */
  v: string;
  /** The other letter. */
  w: string;
  /** What v equals, as an expression in w. */
  expr: Lin;
  /** 0 or 1: which original equation it came from. */
  from: 0 | 1;
  eq: Equation;
}

export function subStep1(input: string, eqs: [Equation, Equation], letters: [string, string]): Verdict<SubStep1> {
  const r = parseEquation(input, letters);
  if (!r.ok) return slip(r.error);
  const e = r.value;
  const v = isolatedVar(e);
  if (!v) return no(`Get one letter on its own on one side, like ${letters[0]} = … or ${letters[1]} = …`);
  const w = letters[0] === v ? letters[1] : letters[0];
  const from = equivalent(e.form, eqs[0].form) ? 0 : equivalent(e.form, eqs[1].form) ? 1 : -1;
  if (from < 0) {
    // Show the difference concretely: try w = 0 in theirs and in both originals.
    const theirs = solveOne(substituteValue(e.form, w, q(0)));
    const say = [0, 1]
      .map((i) => {
        const s = solveOne(substituteValue(eqs[i].form, w, q(0)));
        return s ? `equation (${i + 1}) gives ${v} = ${showQ(s.value)}` : null;
      })
      .filter(Boolean)
      .join(", and ");
    return no(
      theirs
        ? `That doesn't match either equation. Try ${w} = 0: yours gives ${v} = ${showQ(theirs.value)}, but ${say}. Check your signs and division.`
        : "That doesn't match either equation. Check your signs and division.",
    );
  }
  const exprSide = varsIn(e.lhs).length === 1 && varsIn(e.lhs)[0] === v && isZero(e.lhs.c) ? e.rhs : e.lhs;
  return yes({ v, w, expr: exprSide, from: from as 0 | 1, eq: e });
}

/** Replaces a letter with an expression inside a linear form. */
export function substituteExpr(form: Lin, v: string, expr: Lin): Lin {
  const k = coefOf(form, v);
  const coef: Record<string, Q> = { ...form.coef };
  delete coef[v];
  let c = form.c;
  for (const [u, a] of Object.entries(expr.coef)) coef[u] = add(coef[u] ?? q(0), mul(k, a));
  c = add(c, mul(k, expr.c));
  return { coef: Object.fromEntries(Object.entries(coef).filter(([, x]) => !isZero(x))), c };
}
function substituteValue(form: Lin, v: string, val: Q): Lin {
  return substituteExpr(form, v, { coef: {}, c: val });
}

/** A statement with no letters in it: is it true? */
const truth = (l: Lin) => isZero(l.c);

export interface Reduced {
  /** The one-letter equation (or letter-free statement) the player reached. */
  eq: Equation;
  /** True when every letter vanished. */
  vanished: boolean;
  /** For a letter-free statement: is it true? */
  isTrue: boolean;
}

/**
 * Checks "the equation you get after substituting / eliminating".
 * `expected` is what correct work gives; `same` is what you get if you substitute back into the
 * equation you started from (always a true statement).
 */
function checkReduced(input: string, expected: Lin, letters: [string, string], banned: string, banHint: string, sameEq: boolean): Verdict<Reduced> {
  const r = parseEquation(input, letters);
  if (!r.ok) return slip(r.error);
  const e = r.value;
  const vs = varsIn(e.form);
  if (vs.includes(banned)) return no(banHint);
  const expVars = varsIn(expected);
  if (expVars.length === 0) {
    if (vs.length > 0 || varsIn(e.lhs).length + varsIn(e.rhs).length > 0) return no("Simplify it fully. When you do, the letters cancel out.");
    if (truth(e.form) !== truth(expected)) {
      return no(truth(expected) ? "Check your arithmetic: both sides should come out the same." : "Check your arithmetic: the two sides shouldn't match here.");
    }
    return yes({ eq: e, vanished: true, isTrue: truth(e.form) });
  }
  if (vs.length === 0) {
    if (sameEq && truth(e.form)) return no("True, but you put it back into the same equation it came from. Use the other equation.");
    return no("Every letter vanished, but they shouldn't here. Check your working.");
  }
  if (equivalent(e.form, expected)) return yes({ eq: e, vanished: false, isTrue: true });
  const mine = solveOne(e.form);
  const right = solveOne(expected);
  if (mine && right && mine.v === right.v && eq(mine.value, right.value)) return yes({ eq: e, vanished: false, isTrue: true });
  return no("That isn't what you get. Go term by term, and watch the minus signs.");
}

export function subStep2(input: string, s1: SubStep1, eqs: [Equation, Equation], letters: [string, string]): Verdict<Reduced> {
  const target = eqs[1 - s1.from];
  const expected = substituteExpr(target.form, s1.v, s1.expr);
  return checkReduced(
    input,
    expected,
    letters,
    s1.v,
    `There's still a ${s1.v} in it. Replace every ${s1.v} in equation (${2 - s1.from}) with (${showLin(s1.expr, letters)}).`,
    true,
  );
}

/** Checks a typed value for one letter against the true solution. */
export function checkValue(input: string, letter: string, eqs: [Equation, Equation], letters: [string, string]): Verdict<Q> {
  const v = parseQ(input);
  if (!v) return slip("Type a number, like 8, −3 or 19/29.");
  const s = solvePair(eqs[0], eqs[1], letters);
  if (!s) return no("This pair has no single answer.");
  if (eq(v, s[letter])) return yes(v);
  return no(`${letter} = ${showQ(v)} doesn't fit. Check the last step again.`);
}

// ---------------------------------------------------------------- elimination

export interface ElimStep1 {
  k: [Q, Q];
  scaled: [Equation, Equation];
  /** The letters whose numbers now match (in size). */
  matched: string[];
}

export function elimStep1(k1: number, k2: number, eqs: [Equation, Equation], letters: [string, string]): Verdict<ElimStep1> {
  if (!k1 || !k2) return no("Multiplying by zero wipes out the whole equation. Pick numbers that aren't zero.");
  const K: [Q, Q] = [q(k1), q(k2)];
  const scaled: [Equation, Equation] = [scaleEquation(eqs[0], K[0]), scaleEquation(eqs[1], K[1])];
  const matched = letters.filter((v) => {
    const a = coefOf(scaled[0].form, v), b = coefOf(scaled[1].form, v);
    return !isZero(a) && eq(abs(a), abs(b));
  });
  if (matched.length) return yes({ k: K, scaled, matched });
  const [x, y] = letters;
  const c = (i: 0 | 1, v: string) => showQ(coefOf(scaled[i].form, v));
  return no(`Now ${x} has ${c(0, x)} and ${c(1, x)}, and ${y} has ${c(0, y)} and ${c(1, y)}. Neither pair matches yet.`);
}

/** Pulling the lever: does adding or subtracting make the matched letter vanish? */
export function elimLever(op: "add" | "sub", s1: ElimStep1, letters: [string, string]): Verdict<{ eq: Equation; gone: string }> {
  const result = combine(s1.scaled[0], s1.scaled[1], op, letters);
  const gone = s1.matched.find((v) => isZero(coefOf(result.form, v)));
  if (gone) return yes({ eq: result, gone });
  const word = op === "add" ? "Adding" : "Subtracting";
  const v = s1.matched[0];
  const same = eq(coefOf(s1.scaled[0].form, v), coefOf(s1.scaled[1].form, v));
  return no(
    `${word} gives ${showEq(result, letters)}. The ${v} didn't vanish: its numbers have ${same ? "the same sign, so subtract" : "opposite signs, so add"}.`,
  );
}

export function elimStep2(input: string, gone: string, result: Equation, letters: [string, string]): Verdict<Reduced> {
  return checkReduced(input, result.form, letters, gone, `There's still a ${gone} in it, but it should have cancelled out.`, false);
}

// ---------------------------------------------------------------- reading a pair

export function kindOf(eqs: [Equation, Equation], letters: [string, string]): Kind {
  return classify(eqs[0], eqs[1], letters);
}

/** Checks a typed ratio against the real one (null = the denominator is 0). */
export function checkRatio(input: string, real: Q | null): Verdict<Q> {
  const v = parseQ(input);
  if (!v) return slip("Type a fraction, like 2, −3/5 or 1/2.");
  if (real === null) return no("That denominator is 0, so this ratio doesn't exist.");
  if (eq(v, real)) return yes(v);
  if (eq(v, neg(real))) return no("Right size, wrong sign. Remember c is on the left: ax + by + c = 0.");
  if (!isZero(v) && eq(mul(v, real), q(1))) return no("That's upside down. It's the first equation's number over the second's.");
  return no("Not quite. Put both equations in the form ax + by + c = 0, then divide the first equation's number by the second's.");
}
