/**
 * The Heist framework: a job is a building of rooms; each room is a list of beats.
 * Puzzles are judged by the exact maths engine in src/heist/math, never by AI.
 *
 * Text may use {thing} placeholders (e.g. {house}); they are replaced by the letter the
 * player chose for that unknown in a `vars` beat, so either choice of x and y works.
 */

export type Speaker = "nani" | "bunty" | "seth" | "narration";

export interface Line {
  who: Speaker;
  text: string;
}

export interface Character {
  name: string;
  /** Painting in /game/ch/<art>.webp; a lettered medallion is shown until it exists. */
  art: string;
  faces: "left" | "right";
  color: string;
}

/** Two hints: a nudge, then the next step spelled out. */
export type Hints = [string, string];

/**
 * "Show me how": the third step, after both hints. A short worked walkthrough of the method,
 * one line per step, for a player who is new to it. Maths inside `backticks` is checked by
 * scripts/check-heist-job.ts against the puzzle's own answer.
 */
export type ShowMe = string[];

export interface VarsBeat {
  kind: "vars";
  id: string;
  prompt: string;
  /** Letters on offer, e.g. ["x", "y"]. */
  letters: [string, string];
  /** What each unknown is, by key: { house: "guards in the house", ... }. Two entries. */
  things: Record<string, string>;
}

export interface WriteBeat {
  kind: "write";
  id: string;
  /** The intel being turned into maths, shown above the bench. */
  clue: string;
  prompt: string;
  letters: [string, string];
  /** Accepted answers (any equivalent form). With `needAll`, each must be written once. */
  answers: string[];
  needAll?: boolean;
  /** After the first of several answers is found: a nudge toward the next one. */
  more?: string;
  mistakes?: { eq: string; say: string }[];
  /** Said when the equation is wrong and matches no listed mistake. */
  otherwise: string;
  hints: Hints;
  show: ShowMe;
}

export interface Grid {
  x: [number, number];
  y: [number, number];
}

export interface PlotBeat {
  kind: "plot";
  id: string;
  prompt: string;
  /** Equation to draw from two points the player places. */
  equation: string;
  /** Beams already on the board (drawn in earlier beats). */
  shown?: string[];
  letters: [string, string];
  grid: Grid;
  /** Colour slot: 0 = first equation (red), 1 = second (amber). */
  slot: 0 | 1;
  hints: Hints;
  show: ShowMe;
}

export interface CrossBeat {
  kind: "cross";
  id: string;
  prompt: string;
  equations: [string, string];
  letters: [string, string];
  grid: Grid;
  /** After the crossing is found, the player reads off what it means. */
  ask: { thing: string; label: string }[];
  hints: Hints;
  show: ShowMe;
}

export type Kind = "unique" | "none" | "infinite";

export interface HallBeat {
  kind: "hall";
  id: string;
  prompt: string;
  letters: [string, string];
  grid: Grid;
  doors: { id: string; label: string; equations: [string, string] }[];
  /** What Wren-style feedback says for each wrong reading, keyed by the true kind then the chosen one. */
  wrongReads: Record<Kind, Partial<Record<Kind, string>>>;
  hints: Hints;
  show: ShowMe;
}

export interface RatioBeat {
  kind: "ratio";
  id: string;
  prompt: string;
  letters: [string, string];
  pairs: { id: string; label: string; equations: [string, string] }[];
  /** The last question: which pairs are live (consistent)? */
  pullPrompt: string;
  hints: Hints;
  show: ShowMe;
}

export interface SolveBeat {
  kind: "solve";
  id: string;
  method: "substitute" | "eliminate" | "choose";
  title: string;
  equations: [string, string];
  letters: [string, string];
  /** What each letter stands for, for the final readout. */
  meaning: Record<string, string>;
  hints: Hints;
  show: ShowMe;
}

export interface AnswerBeat {
  kind: "answer";
  id: string;
  prompt: string;
  fields: { label: string; value: string; unit?: string }[];
  /** Shown after a correct answer: the check, line by line. */
  check: string[];
  wrong: string;
  hints: Hints;
  show: ShowMe;
}

export interface ChoiceBeat {
  kind: "choice";
  id: string;
  prompt: string;
  options: { text: string; correct?: boolean; reply: string }[];
  hints: Hints;
  show: ShowMe;
}

/**
 * Two beams that cross between grid points: the player tries to read the crossing off the
 * graph, finds they can't, and says what to do instead (NCERT 3.3: why algebra is needed).
 */
export interface BlurBeat {
  kind: "blur";
  id: string;
  prompt: string;
  equations: [string, string];
  letters: [string, string];
  grid: Grid;
  /** Asked once the player has tried a point. */
  ask: string;
  options: { text: string; correct?: boolean; reply: string }[];
  hints: Hints;
  show: ShowMe;
}

export interface SayBeat {
  kind: "say";
  lines: Line[];
}

export interface IntelBeat {
  kind: "intel";
  title: string;
  text: string;
  /** Who finds it. */
  from: Speaker;
}

export type Beat = SayBeat | IntelBeat | VarsBeat | WriteBeat | PlotBeat | CrossBeat | HallBeat | RatioBeat | SolveBeat | AnswerBeat | ChoiceBeat | BlurBeat;
export type PuzzleBeat = Exclude<Beat, SayBeat | IntelBeat>;

export interface Room {
  id: string;
  name: string;
  /** Background painting in /game/bg/<place>.webp. */
  place: string;
  /** One line on the blueprint map. */
  blurb: string;
  /** NCERT section(s) this room teaches. */
  teaches: string;
  beats: Beat[];
}

export interface Job {
  id: string;
  title: string;
  tagline: string;
  /** e.g. "NCERT Class 10 Mathematics, Chapter 3". */
  source: string;
  chapter: string;
  characters: Record<Exclude<Speaker, "narration">, Character>;
  rooms: Room[];
  /** End screen: what the player now knows, with NCERT references. */
  learned: { text: string; ref: string }[];
}
