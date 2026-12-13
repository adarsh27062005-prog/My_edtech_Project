/** Marks typed answers. Pure functions, checked by scripts/check-exam.ts. */
import { eq, mul, neg, parseQ, q, sub, toNumber, type Q } from "../heist/math/rational";
import { equivalent, parseEquation, parseExpr, varsIn, type Lin } from "../heist/math/linear";
import type { EquationStep, NumberStep, WriteStep } from "./types";

/** `slip`: a typing problem, which never costs a mark. */
export type Mark = { ok: true } | { ok: false; say?: string; slip?: boolean };

const tidy = (s: string) => s.trim().replace(/[−–]/g, "-").replace(/(\d)(?:,(?=\d{2,3}(?!\d))| (?=\d{3}(?!\d)))/g, "$1").replace(/^₹\s*/, "");

/** "2.5 x 10^6", "2.5×10⁶" and "2500000" are the same number. */
export function readNumber(text: string): Q | null {
  const s = tidy(text);
  const sci = /^([+-]?\d+(?:\.\d+)?)\s*(?:x|×|\*)\s*10\s*\^?\s*([+-]?\d+|[⁺⁻]?[⁰¹²³⁴-⁹]+)$/i.exec(s);
  if (sci) {
    const sup = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    const e = Number(sci[2].replace(/⁻/g, "-").replace(/⁺/g, "").replace(/[⁰¹²³⁴-⁹]/g, (c) => String(sup.indexOf(c))));
    const base = parseQ(sci[1]);
    if (!base || Math.abs(e) > 12) return null;
    return e >= 0 ? mul(base, q(10 ** e)) : mul(base, q(1, 10 ** -e));
  }
  return parseQ(s);
}

/** A whole-number answer must be exact. Any other may be rounded, the way 2/3 is written 0.67. */
const close = (a: Q, b: Q) => eq(a, b) || (b.d !== 1 && Math.abs(toNumber(a) - toNumber(b)) <= Math.min(0.0051 * Math.abs(toNumber(b)), 0.051));

export function markNumber(step: NumberStep, text: string, unit?: string): Mark {
  const v = readNumber(text);
  if (!v) return { ok: false, slip: true, say: "Type a number, like 8, −3, 2.5 or 3/4." };
  if (step.units && !unit) return { ok: false, slip: true, say: "Choose the unit too. An answer without its unit loses marks." };
  const want = readNumber(step.answer)!;
  if (!close(v, want)) {
    const m = step.mistakes?.find((x) => close(v, readNumber(x.value)!));
    if (m) return { ok: false, say: m.say };
    if (toNumber(want) !== 0 && close(v, neg(want))) return { ok: false, say: "The size is right and the sign is wrong." };
    return { ok: false };
  }
  if (step.units && unit !== step.units.right) return { ok: false, say: `The number is right, but ${step.label} isn't measured in ${unit}.` };
  return { ok: true };
}

/** Splits "(x + 1)/y" into top and bottom. One without a fraction bar has 1 underneath. */
function split(side: string, letters: string[]): { top: Lin; bottom: Lin } | null {
  let depth = 0;
  let bar = -1;
  for (let i = 0; i < side.length; i++) {
    if (side[i] === "(") depth++;
    else if (side[i] === ")") depth--;
    else if (side[i] === "/" && depth === 0) {
      if (bar >= 0) return null;
      bar = i;
    } else if ((side[i] === "+" || side[i] === "-") && depth === 0 && i > 0 && bar !== i - 1) return null;
  }
  if (bar < 0) return null;
  const a = parseExpr(side.slice(0, bar), letters);
  const b = parseExpr(side.slice(bar + 1), letters);
  return a.ok && b.ok ? { top: a.value, bottom: b.value } : null;
}
const times = (a: Lin, b: Lin): Lin | null => {
  const [k, l] = varsIn(a).length === 0 ? [a.c, b] : varsIn(b).length === 0 ? [b.c, a] : [null, null];
  if (!k || !l) return null;
  return { coef: Object.fromEntries(Object.entries(l.coef).map(([v, c]) => [v, mul(c, k)])), c: mul(l.c, k) };
};
const minus = (a: Lin, b: Lin): Lin => {
  const coef: Record<string, Q> = {};
  for (const v of new Set([...Object.keys(a.coef), ...Object.keys(b.coef)])) {
    const c = sub(a.coef[v] ?? q(0), b.coef[v] ?? q(0));
    if (!eq(c, q(0))) coef[v] = c;
  }
  return { coef, c: sub(a.c, b.c) };
};

/** An equation with everything on one side. Fractions with letters underneath are allowed: (x+1)/y = 1/2. */
export function readEquation(text: string, letters: string[]): { form: Lin } | { error: string } {
  const plain = parseEquation(text, letters);
  if (plain.ok) return { form: plain.value.form };
  const sides = tidy(text).replace(/\s+/g, "").toLowerCase().split("=");
  if (sides.length === 2 && text.includes("/")) {
    const whole = (s: string) => {
      const e = parseExpr(s, letters);
      return e.ok ? { top: e.value, bottom: { coef: {}, c: q(1) } as Lin } : null;
    };
    const l = split(sides[0], letters) ?? whole(sides[0]);
    const r = split(sides[1], letters) ?? whole(sides[1]);
    if (l && r) {
      const a = times(l.top, r.bottom);
      const b = times(r.top, l.bottom);
      if (a && b) return { form: minus(a, b) };
    }
  }
  return { error: plain.error };
}

/** Adds up the sizes of all the numbers: two multiples of one equation differ in it. */
function size(text: string, letters: string[]) {
  const e = readEquation(text, letters);
  if ("error" in e) return NaN;
  return [...Object.values(e.form.coef), e.form.c].reduce((s, v) => s + Math.abs(toNumber(v)), 0);
}

export function markEquation(step: EquationStep, text: string): Mark {
  const e = readEquation(text, step.letters);
  if ("error" in e) return { ok: false, slip: true, say: e.error };
  if (varsIn(e.form).length === 0) return { ok: false, say: "There's no letter left in that one." };
  const same = (t: string) => {
    const x = readEquation(t, step.letters);
    if ("error" in x) throw new Error(`Bad equation in exam data: ${t}`);
    return equivalent(x.form, e.form);
  };
  if (step.accept.some(same)) {
    // "Multiply it by 3" means the multiplied equation, not the one you started from.
    if (step.exact && !step.accept.some((t) => size(t, step.letters) === size(text, step.letters))) return { ok: false, say: "That's the equation you started with, or a different multiple of it. Multiply every term, on both sides." };
    if (step.alone && !text.split("=").some((side, i, both) => side.trim() === step.alone && !both[1 - i].includes(step.alone!))) return { ok: false, say: `True, but ${step.alone} isn't by itself yet. Move everything else to the other side.` };
    return { ok: true };
  }
  return { ok: false, say: step.mistakes?.find((m) => same(m.eq))?.say ?? step.otherwise };
}

export const countWords = (text: string) => (text.trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu) ?? []).length;

/**
 * Which marking points an answer seems to make. It looks for words, so it can miss a point made
 * another way: the student sees every point and can tick or untick it.
 */
export function findPoints(step: WriteStep, text: string): boolean[] {
  const t = ` ${text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ")} `;
  const words = countWords(text);
  const [lo, hi] = step.words;
  return step.points.map((p) => (p.length ? words >= lo * 0.8 && words <= hi * 1.3 && /[.!?]/.test(t) : words > 0 && p.find.every((f) => new RegExp(f, "i").test(t))));
}
