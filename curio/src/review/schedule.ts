import { countAnswers } from "../study/days";

/**
 * Cold cases: short reviews that come back 1, 3 and 7 days after a chapter is finished,
 * then every two weeks. Everything lives in this browser (localStorage); no account needed.
 *
 * Each question (or, for generated maths questions, each kind of question) sits in a
 * Leitner box: a right answer moves it up a box, a wrong one sends it back to box 0,
 * and the lowest boxes are asked first next time.
 */

export type Chapter = "footprints" | "heist" | "mela";

interface Record_ {
  /** When the chapter was finished. Missing while its questions have only been practised. */
  finished?: number;
  sessions: number[];
  boxes: Record<string, number>;
}

const KEY = "curio-review";
const DAY = 24 * 60 * 60 * 1000;
/** Days to wait after finishing, then after each review. Adds up to 1, 3, 7, then fortnightly. */
const GAPS = [1, 2, 4, 14];
/** A review is ready a few hours early, so "tomorrow" means tomorrow, not 24 hours exactly. */
const EARLY = 4 * 60 * 60 * 1000;

function load(): Partial<Record<Chapter, Record_>> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

function save(all: Partial<Record<Chapter, Record_>>) {
  localStorage.setItem(KEY, JSON.stringify(all));
}

/** Call when the chapter's end screen opens. Only the first finish starts the clock. */
export function markFinished(ch: Chapter) {
  const all = load();
  if (all[ch]?.finished) return;
  all[ch] = { sessions: [], boxes: {}, ...all[ch], finished: Date.now() };
  save(all);
}

export type Status =
  | { kind: "not-finished" }
  | { kind: "due"; round: number }
  | { kind: "waiting"; round: number; days: number };

export function status(ch: Chapter, now = Date.now()): Status {
  const r = load()[ch];
  if (!r?.finished) return { kind: "not-finished" };
  const n = r.sessions.length;
  const last = n ? r.sessions[n - 1] : r.finished;
  const due = last + GAPS[Math.min(n, GAPS.length - 1)] * DAY - EARLY;
  if (now >= due) return { kind: "due", round: n + 1 };
  return { kind: "waiting", round: n + 1, days: Math.max(1, Math.ceil((due - now) / DAY)) };
}

export const isFinished = (ch: Chapter) => !!load()[ch]?.finished;
/** How many reviews have been taken when they were due. */
export const reviewsDone = (ch: Chapter) => load()[ch]?.sessions.length ?? 0;

export function boxes(ch: Chapter): Record<string, number> {
  return load()[ch]?.boxes ?? {};
}

/**
 * Save a finished review. A practice round (taken before the review was due) still trains
 * the boxes but doesn't move the schedule on, so spacing stays honest.
 */
export function recordReview(ch: Chapter, results: { id: string; right: boolean }[]) {
  const all = load();
  const r = all[ch] ?? { sessions: [], boxes: {} };
  for (const { id, right } of results) move(r, id, right);
  countAnswers(results.length);
  const wasDue = status(ch).kind === "due";
  if (wasDue) r.sessions.push(Date.now());
  all[ch] = r;
  save(all);
  return wasDue;
}

const move = (r: Record_, id: string, right: boolean) => void (r.boxes[id] = right ? Math.min(5, (r.boxes[id] ?? 0) + 1) : 0);

/** One answer given outside a review (the daily five). It trains the memory and leaves the review dates alone. */
export function train(ch: Chapter, id: string, right: boolean) {
  const all = load();
  const r = (all[ch] ??= { sessions: [], boxes: {} });
  move(r, id, right);
  save(all);
  countAnswers(1);
}

/** Order ids for asking: weakest box first, never-asked next, ties shuffled. */
export function prioritise(ids: string[], b: Record<string, number>, rnd = Math.random) {
  return ids
    .map((id) => ({ id, w: (id in b ? b[id] : 0.5) + rnd() * 0.9 }))
    .sort((x, y) => x.w - y.w)
    .map((x) => x.id);
}
