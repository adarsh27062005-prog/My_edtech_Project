/**
 * Linear equations in up to two variables, parsed from what a student types.
 * An equation is kept as  Σ coef[v]·v + c = 0  with exact fractions.
 */
import { add, decimalQ, div, eq, fmt, isZero, mul, neg, ONE, q, sub, ZERO, type Q } from "./rational";

/** A linear expression: Σ coef[v]·v + c. */
export interface Lin {
  coef: Record<string, Q>;
  c: Q;
}

/** The equation  lhs = rhs, stored as lhs − rhs = 0, plus both sides for step checks. */
export interface Equation {
  form: Lin;
  lhs: Lin;
  rhs: Lin;
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const lin = (coef: Record<string, Q> = {}, c: Q = ZERO): Lin => ({ coef: clean(coef), c });

function clean(coef: Record<string, Q>): Record<string, Q> {
  const out: Record<string, Q> = {};
  for (const [k, v] of Object.entries(coef)) if (!isZero(v)) out[k] = v;
  return out;
}

const linAdd = (a: Lin, b: Lin): Lin => {
  const coef = { ...a.coef };
  for (const [k, v] of Object.entries(b.coef)) coef[k] = add(coef[k] ?? ZERO, v);
  return lin(coef, add(a.c, b.c));
};
const linScale = (a: Lin, k: Q): Lin => lin(Object.fromEntries(Object.entries(a.coef).map(([v, x]) => [v, mul(x, k)])), mul(a.c, k));
const linNeg = (a: Lin) => linScale(a, q(-1));
const isConst = (a: Lin) => Object.keys(a.coef).length === 0;

// ---------- Tokeniser and parser ----------

type Tok = { t: "num"; v: Q } | { t: "var"; v: string } | { t: "op"; v: string };

/** Puts typed maths into a plain form: unicode minus, ×, ÷, spaces. */
export function normalise(text: string): string {
  return text
    .replace(/[−–—]/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function tokenise(src: string, vars: string[]): Parsed<Tok[]> {
  const toks: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      const s = src.slice(i, j);
      if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return { ok: false, error: `"${s}" isn't a number.` };
      toks.push({ t: "num", v: decimalQ(s.startsWith(".") ? "0" + s : s) });
      i = j;
    } else if (/[a-z]/.test(ch)) {
      if (!vars.includes(ch)) return { ok: false, error: `This lock only knows ${vars.join(" and ")}. What is "${ch}"?` };
      toks.push({ t: "var", v: ch });
      i++;
    } else if ("+-*/()=".includes(ch)) {
      toks.push({ t: "op", v: ch });
      i++;
    } else {
      return { ok: false, error: `I can't read "${ch}".` };
    }
  }
  return { ok: true, value: toks };
}

class Parser {
  i = 0;
  constructor(private toks: Tok[]) {}
  peek() {
    return this.toks[this.i];
  }
  done() {
    return this.i >= this.toks.length;
  }
  isOp(v: string) {
    const t = this.peek();
    return t?.t === "op" && t.v === v;
  }

  // expr := term (('+'|'-') term)*
  expr(): Lin {
    let left = this.term();
    while (this.isOp("+") || this.isOp("-")) {
      const op = (this.toks[this.i++] as { v: string }).v;
      const right = this.term();
      left = op === "+" ? linAdd(left, right) : linAdd(left, linNeg(right));
    }
    return left;
  }

  // term := unary (('*'|'/'|implicit) unary)*
  term(): Lin {
    let left = this.unary();
    for (;;) {
      const t = this.peek();
      if (!t) break;
      if (t.t === "op" && (t.v === "*" || t.v === "/")) {
        this.i++;
        const right = this.unary();
        left = t.v === "*" ? times(left, right) : over(left, right);
      } else if (t.t === "num" || t.t === "var" || (t.t === "op" && t.v === "(")) {
        left = times(left, this.unary()); // 2x, 3(x+1), x(2)
      } else break;
    }
    return left;
  }

  unary(): Lin {
    if (this.isOp("-")) {
      this.i++;
      return linNeg(this.unary());
    }
    if (this.isOp("+")) {
      this.i++;
      return this.unary();
    }
    return this.atom();
  }

  atom(): Lin {
    const t = this.toks[this.i++];
    if (!t) throw new Error("Something is missing at the end.");
    if (t.t === "num") return lin({}, t.v);
    if (t.t === "var") return lin({ [t.v]: ONE });
    if (t.v === "(") {
      const inner = this.expr();
      if (!this.isOp(")")) throw new Error("A bracket is never closed.");
      this.i++;
      return inner;
    }
    throw new Error(t.v === ")" ? "There's a closing bracket with no opening one." : `"${t.v}" is in an odd place.`);
  }
}

function times(a: Lin, b: Lin): Lin {
  if (isConst(a)) return linScale(b, a.c);
  if (isConst(b)) return linScale(a, b.c);
  throw new Error("Two variables are multiplied together. In this chapter every equation is linear.");
}
function over(a: Lin, b: Lin): Lin {
  if (!isConst(b)) throw new Error("You can only divide by a number, not by a variable.");
  if (isZero(b.c)) throw new Error("That divides by zero.");
  return linScale(a, div(ONE, b.c));
}

function parseSide(toks: Tok[]): Lin {
  if (toks.length === 0) throw new Error("One side of the = is empty.");
  const p = new Parser(toks);
  const e = p.expr();
  if (!p.done()) throw new Error(`"${(p.peek() as { v: unknown }).v}" is in an odd place.`);
  return e;
}

/** Parses an expression such as "3 - 2y". */
export function parseExpr(text: string, vars: string[]): Parsed<Lin> {
  const src = normalise(text);
  if (!src) return { ok: false, error: "Type something first." };
  const tk = tokenise(src, vars);
  if (!tk.ok) return tk;
  if (tk.value.some((t) => t.t === "op" && t.v === "=")) return { ok: false, error: "This needs an expression, without an = sign." };
  try {
    return { ok: true, value: parseSide(tk.value) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** Parses an equation such as "2x + 3y = 9" or "y = x + 2". */
export function parseEquation(text: string, vars: string[]): Parsed<Equation> {
  const src = normalise(text);
  if (!src) return { ok: false, error: "Type an equation first." };
  const tk = tokenise(src, vars);
  if (!tk.ok) return tk;
  const eqAt = tk.value.flatMap((t, i) => (t.t === "op" && t.v === "=" ? [i] : []));
  if (eqAt.length === 0) return { ok: false, error: "An equation needs an = sign." };
  if (eqAt.length > 1) return { ok: false, error: "Use only one = sign." };
  try {
    const lhs = parseSide(tk.value.slice(0, eqAt[0]));
    const rhs = parseSide(tk.value.slice(eqAt[0] + 1));
    return { ok: true, value: { lhs, rhs, form: linAdd(lhs, linNeg(rhs)) } };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

// ---------- Building and reading equations ----------

/** a·x + b·y = k, written the way people write it. */
export function eqn(a: number | Q, b: number | Q, k: number | Q, vars: [string, string] = ["x", "y"]): Equation {
  const A = typeof a === "number" ? q(a) : a;
  const B = typeof b === "number" ? q(b) : b;
  const K = typeof k === "number" ? q(k) : k;
  const lhs = lin({ [vars[0]]: A, [vars[1]]: B });
  const rhs = lin({}, K);
  return { lhs, rhs, form: linAdd(lhs, linNeg(rhs)) };
}

export const coefOf = (l: Lin, v: string) => l.coef[v] ?? ZERO;
export const varsIn = (l: Lin) => Object.keys(l.coef).sort();

/** Value of the expression at a point. */
export function evalLin(l: Lin, at: Record<string, Q>): Q {
  let s = l.c;
  for (const [v, k] of Object.entries(l.coef)) s = add(s, mul(k, at[v] ?? ZERO));
  return s;
}

export const satisfies = (e: Equation, at: Record<string, Q>) => isZero(evalLin(e.form, at));

/** True when two equations describe the same line (one is a non-zero multiple of the other). */
export function equivalent(a: Lin, b: Lin): boolean {
  const keys = [...new Set([...Object.keys(a.coef), ...Object.keys(b.coef)])];
  const va = [...keys.map((k) => coefOf(a, k)), a.c];
  const vb = [...keys.map((k) => coefOf(b, k)), b.c];
  const pivot = va.findIndex((x) => !isZero(x));
  if (pivot < 0) return vb.every(isZero);
  if (isZero(vb[pivot])) return false;
  const k = div(vb[pivot], va[pivot]);
  return va.every((x, i) => eq(mul(x, k), vb[i]));
}

/** The three ratios a₁/a₂, b₁/b₂, c₁/c₂ in the NCERT form a x + b y + c = 0. Null where the denominator is 0. */
export function ratios(e1: Equation, e2: Equation, vars: [string, string]) {
  const r = (n: Q, d: Q) => (isZero(d) ? null : div(n, d));
  const [x, y] = vars;
  return {
    a: r(coefOf(e1.form, x), coefOf(e2.form, x)),
    b: r(coefOf(e1.form, y), coefOf(e2.form, y)),
    c: r(e1.form.c, e2.form.c),
  };
}

export type Kind = "unique" | "none" | "infinite";

/** Classifies a pair exactly (works even when a coefficient is 0). */
export function classify(e1: Equation, e2: Equation, vars: [string, string]): Kind {
  const [x, y] = vars;
  const a1 = coefOf(e1.form, x), b1 = coefOf(e1.form, y);
  const a2 = coefOf(e2.form, x), b2 = coefOf(e2.form, y);
  const det = sub(mul(a1, b2), mul(a2, b1));
  if (!isZero(det)) return "unique";
  return equivalent(e1.form, e2.form) ? "infinite" : "none";
}

/** The single common solution, or null. */
export function solvePair(e1: Equation, e2: Equation, vars: [string, string]): Record<string, Q> | null {
  const [x, y] = vars;
  const a1 = coefOf(e1.form, x), b1 = coefOf(e1.form, y), c1 = neg(e1.form.c);
  const a2 = coefOf(e2.form, x), b2 = coefOf(e2.form, y), c2 = neg(e2.form.c);
  const det = sub(mul(a1, b2), mul(a2, b1));
  if (isZero(det)) return null;
  return {
    [x]: div(sub(mul(c1, b2), mul(c2, b1)), det),
    [y]: div(sub(mul(a1, c2), mul(a2, c1)), det),
  };
}

/** For a one-variable equation k·v + c = 0, returns v; null when the variable vanished or there are two. */
export function solveOne(l: Lin): { v: string; value: Q } | null {
  const vs = varsIn(l);
  if (vs.length !== 1) return null;
  return { v: vs[0], value: div(neg(l.c), l.coef[vs[0]]) };
}

/** Is this equation written as "v = (something without v)"? Returns v. */
export function isolatedVar(e: Equation): string | null {
  const lone = (s: Lin) => {
    const vs = varsIn(s);
    return vs.length === 1 && eq(s.coef[vs[0]], ONE) && isZero(s.c) ? vs[0] : null;
  };
  const l = lone(e.lhs);
  if (l && isZero(coefOf(e.rhs, l))) return l;
  const r = lone(e.rhs);
  if (r && isZero(coefOf(e.lhs, r))) return r;
  return null;
}

/** k·e, side by side (used by the elimination machine). */
export function scaleEquation(e: Equation, k: Q): Equation {
  return { lhs: linScale(e.lhs, k), rhs: linScale(e.rhs, k), form: linScale(e.form, k) };
}

/** e1 + e2 or e1 − e2, in the standard "ax + by = k" shape. */
export function combine(e1: Equation, e2: Equation, op: "add" | "sub", vars: [string, string]): Equation {
  const s = op === "add" ? ONE : q(-1);
  const form = linAdd(e1.form, linScale(e2.form, s));
  return standard(form, vars);
}

/** Puts a form back as "ax + by = k". */
export function standard(form: Lin, vars: [string, string]): Equation {
  const lhs = lin({ [vars[0]]: coefOf(form, vars[0]), [vars[1]]: coefOf(form, vars[1]) });
  const rhs = lin({}, neg(form.c));
  return { lhs, rhs, form };
}

// ---------- Display ----------

/** "3x − 2y + 4", with proper minus signs and fractions shown as a/b. */
export function showLin(l: Lin, order: string[] = []): string {
  const keys = [...order.filter((v) => l.coef[v]), ...varsIn(l).filter((v) => !order.includes(v))];
  const parts: string[] = [];
  for (const v of keys) {
    const k = l.coef[v];
    const negK = k.n < 0;
    const mag = q(Math.abs(k.n), k.d);
    const body = eq(mag, ONE) ? v : mag.d === 1 ? `${mag.n}${v}` : `(${fmt(mag)})${v}`;
    parts.push(parts.length === 0 ? (negK ? `−${body}` : body) : negK ? ` − ${body}` : ` + ${body}`);
  }
  if (!isZero(l.c) || parts.length === 0) {
    const negC = l.c.n < 0;
    const mag = fmt(q(Math.abs(l.c.n), l.c.d));
    parts.push(parts.length === 0 ? (negC ? `−${mag}` : mag) : negC ? ` − ${mag}` : ` + ${mag}`);
  }
  return parts.join("");
}

export function showEq(e: Equation, order: string[] = []): string {
  return `${showLin(e.lhs, order)} = ${showLin(e.rhs, order)}`;
}

/** A value for display: whole numbers plain, fractions as a/b, negatives with a real minus. */
export function showQ(v: Q): string {
  return fmt(v).replace(/^-/, "−");
}
