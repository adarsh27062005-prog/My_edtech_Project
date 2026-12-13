import type { R } from "./types";

/** Small helpers for questions whose numbers are new every time. */
export const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T,>(r: R, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** Keeps trying until the numbers come out well. Throws if they never do, so a check finds it. */
export function until<T>(r: R, make: () => T, good: (t: T) => boolean): T {
  for (let i = 0; i < 200000; i++) {
    const t = make();
    if (good(t)) return t;
  }
  throw new Error("No good numbers found");
}

/** A number with a proper minus sign, and Indian commas when it is long. */
export const n = (v: number) => {
  const s = Number(Math.abs(v).toFixed(4)).toLocaleString("en-IN", { maximumFractionDigits: 4 });
  return v < 0 ? `−${s}` : s;
};
/** "3/4", in lowest terms, or a whole number. */
export function frac(p: number, d: number) {
  const g = gcd(p, d) * (d < 0 ? -1 : 1);
  return d / g === 1 ? n(p / g) : `${p / g}/${d / g}`.replace("-", "−");
}
/** "2x − 3y = 5". */
export function line(a: number, b: number, c: number, x = "x", y = "y") {
  const term = (k: number, v: string, first: boolean) => {
    const mag = Math.abs(k) === 1 ? v : `${n(Math.abs(k))}${v}`;
    return first ? (k < 0 ? `−${mag}` : mag) : k < 0 ? ` − ${mag}` : ` + ${mag}`;
  };
  const left = a === 0 ? (b === 0 ? "0" : term(b, y, true)) : term(a, x, true) + (b === 0 ? "" : term(b, y, false));
  return `${left} = ${n(c)}`;
}

/** The written working for a pair of equations, removing y: what an examiner wants to see. */
export function working(e1: [number, number, number], e2: [number, number, number], x = "x", y = "y") {
  const l = Math.abs(e1[1] * e2[1]) / gcd(e1[1], e2[1]);
  const m = l / Math.abs(e1[1]);
  const k = l / Math.abs(e2[1]);
  const A = e1.map((v) => v * m) as [number, number, number];
  const B = e2.map((v) => v * k) as [number, number, number];
  const same = A[1] === B[1];
  // Subtract whichever way round leaves a positive number of x.
  const flip = same && A[0] < B[0];
  const left = same ? (flip ? B[0] - A[0] : A[0] - B[0]) : A[0] + B[0];
  const right = same ? (flip ? B[2] - A[2] : A[2] - B[2]) : A[2] + B[2];
  const name = (i: 1 | 2) => `(${(i === 1 ? m : k) === 1 ? i : i === 1 ? 3 : m === 1 ? 3 : 4})`;
  const X = right / left;
  const Y = (e1[2] - e1[0] * X) / e1[1];
  const forX = [
    ...(m === 1 ? [] : [`(1) × ${m}:  ${line(...A, x, y)}   … ${name(1)}`]),
    ...(k === 1 ? [] : [`(2) × ${k}:  ${line(...B, x, y)}   … ${name(2)}`]),
    `${same ? (flip ? `${name(2)} − ${name(1)}` : `${name(1)} − ${name(2)}`) : `${name(1)} + ${name(2)}`}:  ${line(left, 0, right, x, y)}`,
    ...(left === 1 ? [] : [`${x} = ${n(right)} ÷ ${left < 0 ? `(${n(left)})` : n(left)} = ${n(X)}`]),
  ];
  const put = e1[0] * X;
  const forY = [`Put ${x} = ${n(X)} in (1):  ${line(0, e1[1], 0, x, y).replace(" = 0", "")} = ${n(e1[2])} ${put < 0 ? "+" : "−"} ${n(Math.abs(put))} = ${n(e1[2] - put)}`, ...(e1[1] === 1 ? [] : [`${y} = ${n(Y)}`])];
  return { forX, forY, X, Y, A, B, m, k, left: [left, 0, right] as [number, number, number], same, flip };
}

/** One from each list in turn, until both are used up. */
export const takeTurns = <T>(a: T[], b: T[]): T[] => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [...a.slice(i, i + 1), ...b.slice(i, i + 1)]).flat();

/** The same seed always gives the same question, so a half-finished paper can be opened again. */
export const seeded = (seed: number): R => {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
