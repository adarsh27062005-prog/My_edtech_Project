/**
 * Exact fractions. Every check in the Heist engine uses these, so 49/29 never becomes 1.6896…
 * Numerators and denominators stay small in our puzzles; plain numbers are safe well past 10^12.
 */
export interface Q {
  readonly n: number;
  readonly d: number;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function q(n: number, d = 1): Q {
  if (d === 0) throw new Error("Division by zero");
  if (!Number.isInteger(n) || !Number.isInteger(d)) return fromDecimal(n / d);
  const s = d < 0 ? -1 : 1;
  const g = gcd(n, d);
  return { n: (s * n) / g + 0, d: (s * d) / g };
}

/** Turns a finite decimal like 0.25 into 1/4 exactly. */
export function fromDecimal(x: number): Q {
  if (Number.isInteger(x)) return { n: x, d: 1 };
  const s = String(x);
  const [, frac = ""] = s.split(".");
  const d = 10 ** Math.min(frac.length, 9);
  return q(Math.round(x * d), d);
}

/** Parses "12", "-3", "0.4" or "7/3". */
export function parseQ(text: string): Q | null {
  const t = text.trim().replace(/−/g, "-");
  // A number may start with its point (".5"), but a lone "." or a trailing one ("5.") is not a number.
  const m = t.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:\s*\/\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+)))?$/);
  if (!m) return null;
  const a = decimalQ(m[1]);
  if (!m[2]) return a;
  const b = decimalQ(m[2]);
  return isZero(b) ? null : div(a, b);
}

/** Exact parse of a decimal string ("1.3" → 13/10), avoiding float error. */
export function decimalQ(s: string): Q {
  const neg = s.startsWith("-");
  const body = s.replace(/^[+-]/, "");
  const [whole, frac = ""] = body.split(".");
  const d = 10 ** frac.length;
  const n = Number(whole + frac);
  return q(neg ? -n : n, d);
}

export const ZERO = q(0);
export const ONE = q(1);

export const add = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d);
export const div = (a: Q, b: Q) => q(a.n * b.d, a.d * b.n);
export const neg = (a: Q) => q(-a.n, a.d);
export const eq = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
export const isZero = (a: Q) => a.n === 0;
export const abs = (a: Q) => q(Math.abs(a.n), a.d);
export const toNumber = (a: Q) => a.n / a.d;
export const isInt = (a: Q) => a.d === 1;

/** "7", "-3", "49/29". */
export function fmt(a: Q): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}
