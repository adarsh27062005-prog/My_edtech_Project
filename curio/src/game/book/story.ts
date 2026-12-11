/**
 * "The story so far": the chapter's own text, opened paragraph by paragraph as the game covers it.
 *
 * Each paragraph carries the fact IDs it tells (F01, F02... from the case's fact sheet). Clue
 * cards carry fact IDs too, so a paragraph opens once the player holds the cards for every fact
 * in it, and the rest of an act's story opens when that act is finished. Paragraphs that tell
 * no carded fact (a linking sentence) open with the paragraph before them.
 *
 * The text itself is not in the repository: it loads from public/story-text/<chapter>.json,
 * which stays on the developer's computer until NCERT permission is sorted (see .gitignore).
 */
import type { CaseFile } from "../case/types";

export interface StoryParagraph {
  /** Page in the NCERT book. */
  page: number;
  facts: string[];
  text: string;
}

export interface StoryText {
  title: string;
  /** Where the text comes from, as printed under the title. */
  source: string;
  /** The chapter's opening lines (shown in italics before the story). */
  blurb?: string;
  paragraphs: StoryParagraph[];
}

/** A stretch of the story, for "what's next" and for hints on locked paragraphs. Our words, not NCERT's. */
export interface StoryPart {
  id: string;
  facts: string[];
  /** Shown when this is the next part the game is heading to. */
  next: string;
  /** Shown on its locked paragraphs: where in the game it is found. */
  where: string;
  /** The act that tells it. */
  act: number;
}

export interface BookChapter {
  /** File name under public/story-text/. */
  file: string;
  parts: StoryPart[];
  /** "What's next" once every paragraph is open. */
  finished: string;
  /** On locked paragraphs from an act not reached yet, instead of the "where" hint. */
  later: Record<number, string>;
}

export interface BookProgress {
  evidence: string[];
  flags: string[];
}

/** Every card an act can give, by walking its data for { give } effects. */
function cardsGiven(c: CaseFile): Set<string> {
  const out = new Set<string>();
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== "object") return;
    const o = v as Record<string, unknown>;
    if (typeof o.give === "string") out.add(o.give);
    Object.values(o).forEach(walk);
  };
  walk(c);
  return out;
}

export interface BookState {
  open: boolean[];
  /** For each locked paragraph: the part it belongs to (for its hint). */
  partOf: (StoryPart | undefined)[];
  openCount: number;
}

export function bookState(text: StoryText, chapter: BookChapter, acts: Record<number, CaseFile>, s: BookProgress): BookState {
  const all = Object.values(acts);
  const factsOfCard = (id: string) => all.find((c) => c.evidence[id])?.evidence[id]?.facts ?? [];

  // Facts that some card tells: only those gate a paragraph.
  const carded = new Set<string>();
  for (const c of all) for (const e of Object.values(c.evidence)) e.facts.forEach((f) => carded.add(f));

  // Covered: held cards, plus everything a finished act tells.
  const covered = new Set<string>(s.evidence.flatMap(factsOfCard));
  for (const c of all) if (s.flags.includes(c.doneFlag)) for (const id of cardsGiven(c)) factsOfCard(id).forEach((f) => covered.add(f));

  const open: boolean[] = [];
  text.paragraphs.forEach((p, i) => {
    const gate = p.facts.filter((f) => carded.has(f));
    open.push(gate.length ? gate.every((f) => covered.has(f)) : i > 0 && open[i - 1]);
  });
  // A locked paragraph's part is the one holding the first fact still missing, so its hint points there.
  const partOf = text.paragraphs.map((p, i) => {
    const missing = open[i] ? [] : p.facts.filter((f) => carded.has(f) && !covered.has(f));
    const facts = missing.length ? missing : p.facts;
    return chapter.parts.find((part) => facts.some((f) => part.facts.includes(f)));
  });
  return { open, partOf, openCount: open.filter(Boolean).length };
}

/**
 * One line on where the story goes next: the part holding the card the game is leading to,
 * else the first part (in the order the game reaches them) that still has a closed paragraph.
 */
export function whatsNext(chapter: BookChapter, state: BookState, leadCardFacts: string[] | null): string {
  const closed = (part: StoryPart) => state.open.some((o, i) => !o && state.partOf[i] === part);
  if (leadCardFacts?.length) {
    const part = chapter.parts.find((p) => leadCardFacts.some((f) => p.facts.includes(f)));
    if (part && closed(part)) return part.next;
  }
  return chapter.parts.find(closed)?.next ?? chapter.finished;
}
