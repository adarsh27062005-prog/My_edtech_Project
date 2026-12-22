import { PAPERS, TOPICS } from "../exam";
import { isReady, record, type PaperScore } from "../exam/store";
import { boxes, isFinished, reviewsDone, status, type Chapter, type Status } from "../review/schedule";
import { ALL, shaky, today, chosen } from "./daily";
import { dayKey } from "./days";
import { IDS } from "./skills";

/** Everything this browser knows about the student's learning, read once for the progress page. */

export interface ChapterProgress {
  ch: Chapter;
  /** Parts of the game finished: acts, rooms or stalls. */
  played: number;
  parts: number;
  part: string;
  finished: boolean;
  /** Kinds of review question by how they stand: right twice or more running, right once, missed last time, never asked. */
  firm: number;
  once: number;
  missed: number;
  unseen: number;
  reviews: number;
  status: Status;
  ready: number;
  topics: number;
  /** The first exam topic that isn't ready. */
  next?: string;
  best?: PaperScore;
  papers: number;
}

const saved = (key: string): Record<string, unknown> => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "{}").state ?? {};
  } catch {
    return {};
  }
};
/** Where each game keeps its place. */
const GAME: Record<Chapter, { parts: number; part: string; done: () => number }> = {
  footprints: { parts: 3, part: "act", done: () => Math.max(0, Number(saved("curio-case-01").act ?? 1) - 1) },
  heist: { parts: 8, part: "stage", done: () => Number(saved("curio-heist-job01").cleared ?? 0) },
  mela: { parts: 8, part: "stall", done: () => Number(saved("curio-workshop-bench01").lit ?? 0) },
};

export function progress(ch: Chapter): ChapterProgress {
  const g = GAME[ch], b = boxes(ch), finished = isFinished(ch), ex = record(ch), topics = TOPICS[ch];
  const at = IDS[ch].map((id) => b[id]);
  return {
    ch, parts: g.parts, part: g.part, finished,
    played: finished ? g.parts : Math.min(g.parts, g.done() || 0),
    firm: at.filter((x) => x >= 2).length,
    once: at.filter((x) => x === 1).length,
    missed: at.filter((x) => x === 0).length,
    unseen: at.filter((x) => x === undefined).length,
    reviews: reviewsDone(ch),
    status: status(ch),
    ready: topics.filter((t) => isReady(t, ex.topics[t.id])).length,
    topics: topics.length,
    next: topics.find((t) => !isReady(t, ex.topics[t.id]))?.title,
    best: ex.scores.slice().sort((x, y) => y.got / y.of - x.got / x.of)[0],
    papers: ex.scores.length,
  };
}

export interface Next {
  text: string;
  why: string;
  href: string;
}
/** The one thing most worth doing now. */
export function whatNext(all = ALL.map(progress)): Next {
  const due = all.find((p) => p.status.kind === "due");
  if (due) return { text: `Take your ${NAMES[due.ch]} review`, why: "It’s due today. Six questions, about three minutes, before the chapter starts to fade.", href: `/${due.ch}/review` };
  const f = today();
  if (chosen().length && (!f || f.results.length < f.picks.length)) return { text: f?.results.length ? "Finish today’s five" : "Do today’s five", why: "Five quick questions from the chapters you know, the shaky ones first.", href: "/today" };
  const open = all.find((p) => p.played > 0 && !p.finished) ?? all.find((p) => !p.finished && p.ready === 0);
  if (open) return { text: open.played ? `Carry on with ${NAMES[open.ch]}` : `Play the ${NAMES[open.ch]} chapter`, why: open.played ? `You’ve finished ${open.played} of ${open.parts} ${open.part}s. Your place is saved.` : "The game teaches the chapter from the beginning.", href: `/${open.ch}` };
  const exam = all.filter((p) => p.ready < p.topics).sort((x, y) => x.ready / x.topics - y.ready / y.topics)[0];
  if (exam) return { text: `Practise “${exam.next}”`, why: `${exam.ready} of ${exam.topics} kinds of ${NAMES[exam.ch]} exam question are ready.`, href: `/${exam.ch}/exam` };
  const paper = all.slice().sort((x, y) => x.papers - y.papers)[0];
  return { text: `Take a ${NAMES[paper.ch]} practice paper`, why: "Every kind of question is ready. Now do them against the clock.", href: `/${paper.ch}/exam` };
}

export const NAMES: Record<Chapter, string> = { footprints: "English", heist: "Maths", mela: "Science" };

// ---------------------------------------------------------------- the exam date

const EXAM = "curio-exam-date";
export const examDate = () => localStorage.getItem(EXAM) ?? "";
export const setExamDate = (d: string) => (d ? localStorage.setItem(EXAM, d) : localStorage.removeItem(EXAM));
/** Days from today to a date written 2027-02-17. */
export function daysTo(date: string, now = new Date()): number {
  const utc = (k: string) => {
    const [y, m, d] = k.split("-").map(Number);
    return Date.UTC(y, m - 1, d) / 864e5;
  };
  return Math.round(utc(date) - utc(dayKey(now)));
}
/** What it takes to have every kind of exam question ready in time, leaving the last three days for papers. */
export function plan(left: number, days: number): string {
  if (days < 0) return "That day has passed. Set a new one when you know it.";
  if (days === 0) return "It’s today. Read the revision sheet once, then put it away. Good luck.";
  if (!left) return "Every kind of question is ready. Take a practice paper every few days, and keep up the daily five.";
  if (days <= 3) return `${left} kinds of question aren’t ready yet. Read their worked examples, then take one practice paper.`;
  const room = days - 3, each = left / room;
  return each > 1 ? `${left} kinds of question to get ready. That’s about ${Math.ceil(each)} a day, with the last 3 days for practice papers.` : `${left} kinds of question to get ready. One ${Math.floor(room / left) === 1 ? "a day" : `every ${Math.floor(room / left)} days`} is enough, with the last 3 days for practice papers.`;
}

// ---------------------------------------------------------------- moving progress to another device

/** Things about this device, not about the student. */
const STAY = ["curio-muted", "curio-music", "curio-simple-view"];
export function pack(now = new Date()): string {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith("curio-") && !STAY.includes(k)) data[k] = localStorage.getItem(k)!;
  }
  return JSON.stringify({ app: "curio", version: 1, saved: now.toISOString(), data });
}
/** Reads a progress file. Returns what is in it, or null if it isn't one. */
export function unpack(text: string): { saved: string; data: Record<string, string> } | null {
  try {
    const f = JSON.parse(text);
    if (f?.app !== "curio" || typeof f.data !== "object" || !f.data) return null;
    const data: Record<string, string> = {};
    for (const [k, v] of Object.entries(f.data)) {
      if (!k.startsWith("curio-") || STAY.includes(k) || typeof v !== "string") continue;
      if (v.startsWith("{") || v.startsWith("[")) JSON.parse(v);
      data[k] = v;
    }
    return Object.keys(data).length ? { saved: String(f.saved ?? ""), data } : null;
  } catch {
    return null;
  }
}
export function restore(data: Record<string, string>) {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i)!;
    if (k.startsWith("curio-") && !STAY.includes(k)) localStorage.removeItem(k);
  }
  for (const k in data) localStorage.setItem(k, data[k]);
}

export { shaky, PAPERS };
