import { TOPICS } from "../exam";
import { seeded } from "../exam/make";
import { nextOf, record, saveAnswer } from "../exam/store";
import { boxes, isFinished, prioritise, train, type Chapter } from "../review/schedule";
import type { Question } from "../review/types";
import { countFive, dayKey } from "./days";
import { IDS, questionFor } from "./skills";

/**
 * Today's five: five questions a day, mixed from the chapters the student knows, shakiest first.
 * Four come from the review banks. The fifth is a one-mark question as the exam prints it.
 * The day decides the numbers, so closing the page and coming back finds the same five.
 */

export const ALL: Chapter[] = ["footprints", "heist", "mela"];
/** `id` is a kind of review question, or "one": an exam one-marker, made with number `n`. */
export interface Pick {
  ch: Chapter;
  id: string;
  n?: number;
}
export interface Five {
  day: string;
  picks: Pick[];
  results: boolean[];
}
export type Asked = Question & { ch: Chapter; fixed?: boolean; exam?: boolean };

const FIVE = "curio-five", CHOSEN = "curio-five-chapters";
const read = <T,>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};
const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Not remembered, but still playable.
  }
};

/** Chapters the five are drawn from: finished ones, and any the student has ticked because they know them from school. */
export function chosen(): Chapter[] {
  const own = read<Partial<Record<Chapter, boolean>>>(CHOSEN) ?? {};
  return ALL.filter((c) => own[c] ?? isFinished(c));
}
export function choose(ch: Chapter, on: boolean) {
  write(CHOSEN, { ...(read<object>(CHOSEN) ?? {}), [ch]: on });
}

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

/** An exam one-marker that can be shown as a plain question, starting from number `from`. */
function oneMarker(ch: Chapter, from: number, seed: number): { q: Asked; n: number } | null {
  const t = TOPICS[ch].find((x) => x.id === "one");
  if (!t) return null;
  for (let n = from; n < from + 20; n++) {
    const q = t.make(seeded(seed), n), s = q.steps[0];
    if (q.steps.length !== 1 || s.kind !== "choice" || q.extract || q.figure || q.graph) continue;
    return { n, q: { kind: "choice", id: "one", ch, exam: true, fixed: s.fixed, asker: "", ask: q.ask, show: [...(q.show ?? []), ...(s.given ?? [])], options: s.options, ref: q.ref } };
  }
  return null;
}

export function pickFive(chs: Chapter[], day: string): Pick[] {
  if (!chs.length) return [];
  const seed = hash(day), r = seeded(seed), first = Math.abs(seed) % chs.length;
  const lines = chs.map((ch) => prioritise(IDS[ch], boxes(ch), r));
  const picks: Pick[] = [];
  for (let k = 0; picks.length < 4; k++) {
    const c = (first + k) % chs.length, id = lines[c].shift();
    if (id) picks.push({ ch: chs[c], id });
  }
  const last = chs[(first + 4) % chs.length], t = TOPICS[last].find((x) => x.id === "one"), one = t && oneMarker(last, nextOf(t, record(last).topics.one), seed + 4);
  picks.push(one ? { ch: last, id: "one", n: one.n } : { ch: last, id: lines[chs.indexOf(last)].shift()! });
  return picks;
}

/** The questions for these picks. The same day and place always give the same numbers and the same order of answers. */
export function build(picks: Pick[], day: string): Asked[] {
  return picks.map((p, i) => {
    const seed = hash(day) + i, r = seeded(seed), q: Asked = p.id === "one" ? oneMarker(p.ch, p.n ?? 0, seed)!.q : { ...questionFor(p.ch, p.id, r)!, ch: p.ch };
    if (q.kind !== "choice" || q.fixed) return q;
    const options = q.options.slice(), s = seeded(seed + 977);
    for (let k = options.length - 1; k > 0; k--) {
      const j = Math.floor(s() * (k + 1));
      [options[k], options[j]] = [options[j], options[k]];
    }
    return { ...q, options };
  });
}

/** Today's five as far as it has gone, or null if it hasn't been started. */
export function today(): Five | null {
  const f = read<Five>(FIVE);
  return f && f.day === dayKey() && Array.isArray(f.picks) && Array.isArray(f.results) ? f : null;
}
export function start(chs: Chapter[]): Five {
  const day = dayKey(), f = { day, picks: pickFive(chs, day), results: [] };
  write(FIVE, f);
  return f;
}
/** Every answer trains the same memory the reviews use. */
export function keep(p: Pick, right: boolean) {
  const t = p.id === "one" && TOPICS[p.ch].find((x) => x.id === "one");
  if (t) saveAnswer(p.ch, t, p.n ?? 0, right ? t.marks : 0);
  else train(p.ch, p.id, right);
}
export function answer(f: Five, right: boolean): Five {
  keep(f.picks[f.results.length], right);
  const next = { ...f, results: [...f.results, right] };
  write(FIVE, next);
  if (next.results.length === next.picks.length) countFive();
  return next;
}

/** Kinds of question missed the last time they came up. */
export function shaky(): Pick[] {
  return ALL.flatMap((ch) => Object.entries(boxes(ch)).filter(([id, b]) => b === 0 && IDS[ch].includes(id)).map(([id]) => ({ ch, id })));
}
