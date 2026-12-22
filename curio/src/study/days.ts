/**
 * Which days this student answered questions on. Kept in this browser (localStorage), like the rest of their progress.
 * Every review, daily five and exam question counts.
 */
const KEY = "curio-days";
interface Day {
  /** Questions answered. */
  q: number;
  /** Today's five was finished. */
  five?: boolean;
}

/** The student's own calendar day, as 2026-12-23. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The day `n` days before. Noon, so a clock change can't skip one. */
export const daysBefore = (n: number, from = new Date()) => new Date(from.getFullYear(), from.getMonth(), from.getDate() - n, 12);

export function days(): Record<string, Day> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}
function change(f: (d: Day) => void) {
  try {
    const all = days();
    f((all[dayKey()] ??= { q: 0 }));
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // A full or blocked store only means the day isn't remembered.
  }
}
export const countAnswers = (n: number) => change((d) => void (d.q += n));
export const countFive = () => change((d) => void (d.five = true));

/** Days in a row with at least one question answered. Today only adds to it: until midnight, yesterday's run still stands. */
export function streak(all: Record<string, Day>, now = new Date()): { now: number; best: number } {
  const on = (n: number) => (all[dayKey(daysBefore(n, now))]?.q ?? 0) > 0;
  let run = 0;
  for (let n = on(0) ? 0 : 1; on(n); n++) run++;
  let best = 0, r = 0;
  let last: number | null = null;
  for (const k of Object.keys(all).filter((d) => all[d].q > 0).sort()) {
    const [y, m, d] = k.split("-").map(Number), t = Math.round(Date.UTC(y, m - 1, d) / 864e5);
    r = last !== null && t - last === 1 ? r + 1 : 1;
    last = t;
    best = Math.max(best, r);
  }
  return { now: run, best: Math.max(best, run) };
}
