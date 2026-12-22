import type { Chapter } from "../review/schedule";
import { countAnswers } from "../study/days";
import { PAPERS, TOPICS } from "./index";
import { seeded } from "./make";
import type { Question, Topic } from "./types";

/** Exam practice so far, kept in this browser (localStorage). No account needed. */

const KEY = "curio-exam";

export interface TopicRecord {
  /** The worked example has been read. */
  learnt?: boolean;
  /** Where the next question is taken from. */
  n: number;
  /** The sorts of question that got full marks the last time they came up. */
  right: number[];
  got: number;
  of: number;
}
export interface OpenPaper {
  paper: number;
  seed: number;
  got: number[];
  secs: number;
}
export interface PaperScore {
  paper: number;
  got: number;
  of: number;
  secs: number;
  at: number;
}
interface ChapterRecord {
  topics: Record<string, TopicRecord>;
  scores: PaperScore[];
  open?: OpenPaper;
}

function load(): Partial<Record<Chapter, ChapterRecord>> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}
export const record = (ch: Chapter): ChapterRecord => ({ topics: {}, scores: [], ...load()[ch] });

/** How many sorts of question must come out right before a topic counts as ready. */
export const formsOf = (t: Topic) => t.forms ?? t.count ?? 2;
/** How many of them are right so far. */
export const rightIn = (t: Topic, r?: TopicRecord) => (r?.right ?? []).length;
export const isReady = (t: Topic, r?: TopicRecord) => rightIn(t, r) >= formsOf(t);
/** The next question to give: the next sort that isn't right yet, so nobody is "ready" without meeting them all. */
export function nextOf(t: Topic, r?: TopicRecord): number {
  const from = r?.n ?? 0, forms = formsOf(t);
  if (isReady(t, r)) return from;
  let n = from;
  while (r?.right?.includes(n % forms)) n++;
  return n;
}
function change(ch: Chapter, f: (r: ChapterRecord) => void) {
  const r = record(ch);
  f(r);
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...load(), [ch]: r }));
  } catch {
    // A full or blocked store only means the progress isn't remembered.
  }
}
const topicIn = (r: ChapterRecord, id: string) => (r.topics[id] ??= { n: 0, right: [], got: 0, of: 0 });

export const markLearnt = (ch: Chapter, id: string) => change(ch, (r) => void (topicIn(r, id).learnt = true));
/** `n` is the number the question was made with. */
export const saveAnswer = (ch: Chapter, topic: Topic, n: number, got: number) => {
  countAnswers(1);
  change(ch, (r) => {
    const t = topicIn(r, topic.id);
    const form = n % formsOf(topic);
    t.n = n + 1;
    t.got += got;
    t.of += topic.marks;
    t.right = (t.right ?? []).filter((x) => x !== form);
    if (got >= topic.marks) t.right.push(form);
  });
};
export const saveOpen = (ch: Chapter, open: OpenPaper) => change(ch, (r) => void (r.open = open));
export const savePaper = (ch: Chapter, score: PaperScore) =>
  change(ch, (r) => {
    r.scores.push(score);
    delete r.open;
  });

/** The questions of a paper. The seed decides everything, so the same paper can be built again. */
export function buildPaper(ch: Chapter, paper: number, seed: number): { topic: Topic; q: Question; n: number }[] {
  const seen: Record<string, number> = {};
  return PAPERS[ch][paper].map((id, i) => {
    const topic = TOPICS[ch].find((t) => t.id === id)!;
    const n = (seed % 97) + (seen[id] = (seen[id] ?? -1) + 1);
    return { topic, n, q: topic.make(seeded(seed + i * 101), n) };
  });
}
/** 80 marks in three hours is nine minutes for every four marks. */
export const minutesFor = (marks: number) => Math.round((marks * 180) / 80 / 5) * 5;
