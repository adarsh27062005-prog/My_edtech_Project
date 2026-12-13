/**
 * The shape of a Curio case. A case is pure data: the engine decides right and
 * wrong from it, and nothing here is generated at play time.
 *
 * Canon rule: every story fact a player can learn must point at a `FactId`
 * from the case's fact sheet, which mirrors the NCERT text (not the novel).
 */

export type FactId = `F${number}`;

/** Who is speaking a line. "narration" is the detective's own observation. */
export type SpeakerId = string | "narration";

export interface Line {
  who: SpeakerId;
  text: string;
}

/** A condition on game state. All listed parts must hold. */
export interface Cond {
  flags?: string[];
  notFlags?: string[];
  evidence?: string[];
  notEvidence?: string[];
  /** Topics already heard, as "npcId:topicId". */
  heard?: string[];
}

/** Puzzles and scenes an effect can open, once any lines and evidence cards have been shown. */
export type Opening =
  | "board"
  | "reenact"
  | "confront"
  | "match"
  | "trail"
  | `choice:${string}`;

export type Effect =
  | { give: string }
  | { flag: string }
  | { open: Opening }
  | { travel: { to: string; at: Point } }
  /** Close the act: play the outro, then the end screen. */
  | { end: true };

export interface Character {
  id: string;
  name: string;
  /** One-line description shown in the casebook. */
  role: string;
  /** Texture key; file lives at /game/ch/<art>.webp. Empty for someone who cannot be seen. */
  art: string;
  /** Which way the painted figure faces in its source art. */
  faces: "left" | "right";
  /** Accent used for the name plate. */
  tint: string;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Hotspot {
  id: string;
  label: string;
  rect: Rect;
  /** Where the detective walks to before looking. */
  stand: Point;
  /** First matching variant wins; the last one should have no condition. */
  variants: { when?: Cond; lines: Line[]; effects?: Effect[] }[];
  /** Hidden until the condition holds. */
  showWhen?: Cond;
}

export interface Exit {
  id: string;
  label: string;
  to: string;
  rect: Rect;
  stand: Point;
  /** Where the detective appears in the destination. */
  arrive: Point;
  /** Hidden until the condition holds. */
  showWhen?: Cond;
}

export interface NpcPlacement {
  id: string;
  at: Point;
  facing: "left" | "right";
  showWhen?: Cond;
}

export interface Glow {
  x: number;
  y: number;
  r: number;
  color: number;
  /** 0 = steady, 1 = firelight flicker. */
  flicker: number;
  alpha: number;
}

export interface Location {
  id: string;
  name: string;
  /** The place as Wren would say it in a sentence ("the bar at the inn"). Defaults to the name. */
  called?: string;
  bg: string;
  /** Walkable band in stage pixels (the stage is 1376 x 768). */
  walk: { x0: number; x1: number; y0: number; y1: number };
  /** Character height in pixels at the back (y0) and front (y1) of the walk band. */
  height: { back: number; front: number };
  /** Multiply tint for people, so they sit in the room's light. */
  light: number;
  hotspots: Hotspot[];
  exits: Exit[];
  npcs: NpcPlacement[];
  fx: {
    snow?: "heavy" | "window";
    glows?: Glow[];
    dust?: boolean;
    /** Leave footprints when walking (snowy ground). */
    prints?: boolean;
  };
  ambience: "wind" | "fire" | "room";
  /**
   * A reconstruction of the past: the player walks as Griffin, the picture turns sepia
   * and Wren stays behind. `clothedWhen` says when his borrowed clothes make him visible.
   */
  flashback?: { clothedWhen: Cond };
  /** Footprint trail for the "trail" puzzle, from the first print to where they fade out. */
  trail?: Point[];
}

export interface Topic {
  id: string;
  /** What the detective asks. */
  ask: string;
  lines: Line[];
  when?: Cond;
  effects?: Effect[];
}

export interface Conversation {
  npc: string;
  greeting: Line[];
  /** Greeting after the first visit. */
  again: Line[];
  topics: Topic[];
}

export interface Evidence {
  id: string;
  title: string;
  /** What the card says, in the player's notebook voice. */
  summary: string;
  facts: FactId[];
  /** NCERT page reference for teachers and revision. */
  page: string;
  /** Crop of a background painting used as the card's illustration. */
  art: { bg: string; x: number; y: number; w: number; h: number };
}

export interface Claim {
  id: string;
  text: string;
  /** Cards that support this claim. */
  valid: string[];
  /** These must be among the pinned cards. */
  required: string[];
  /** How many valid cards are needed in total. */
  min: number;
  /** Why a card does not support this claim, shown when it is pinned wrongly. */
  wrong: Record<string, string>;
  /** Shown when the claim is proven. */
  solved: string;
}

export interface Board {
  id: string;
  question: string;
  intro: Line[];
  claims: Claim[];
  /** Fallback reason when a card has no specific explanation. */
  wrongDefault: string;
  outro: Line[];
  effects: Effect[];
}

export interface Statement {
  id: string;
  says: string;
  /** Evidence that breaks the statement. */
  answer: string[];
  /** Reply when the wrong card is shown. */
  rebut: string;
  /** Reaction when the right card is shown. */
  breaks: Line[];
}

export interface Confrontation {
  id: string;
  npc: string;
  title: string;
  intro: Line[];
  statements: Statement[];
  outro: Line[];
  effects: Effect[];
  /** Extra condition before the confrontation can start (besides a solved board). */
  when?: Cond;
}

export interface Objective {
  id: string;
  text: string;
  /** Active while this holds (checked in order; the first active one is shown). */
  when: Cond;
  hints: [string, string, string];
}

/** A decision in a flashback: only the choice that fits the evidence moves the story on. */
export interface Choice {
  id: string;
  /** Who frames the question. */
  who: SpeakerId;
  prompt: string;
  options: { text: string; correct: boolean; reply: Line[] }[];
  effects: Effect[];
}

/** Pair each item with its slot (e.g. each stolen item with the part of the face it hid). */
export interface MatchPuzzle {
  prompt: string;
  items: { id: string; text: string }[];
  slots: { id: string; text: string }[];
  answer: Record<string, string>;
  wrong: string;
  solved: Line[];
  effects: Effect[];
}

export interface CaseFile {
  id: string;
  title: string;
  act: string;
  source: string;
  start: { location: string; at: Point };
  characters: Record<string, Character>;
  locations: Record<string, Location>;
  conversations: Record<string, Conversation>;
  evidence: Record<string, Evidence>;
  /** Acts without a deduction board (the finale) leave this out. */
  board?: Board;
  confrontation: Confrontation;
  reenactment?: {
    prompt: string;
    moments: { id: string; text: string }[];
    /** Correct order of moment ids. */
    order: string[];
    wrong: string;
    /** For each moment, why it comes before the next one. Shown when the two are the wrong way round. */
    clues?: Record<string, string>;
    solved: Line[];
    effects: Effect[];
    /** Wait for the scene's haunting replay before the solved lines. */
    replay?: boolean;
    title?: string;
  };
  /** Evidence the board needs before it opens, with a hint for finding each piece. */
  boardNeeds: { evidence: string; hint: string }[];
  /** What Wren says when the last of those cards is found, before the board opens. */
  boardReady?: Line[];
  choices?: Record<string, Choice>;
  match?: MatchPuzzle;
  /** Lines and effects once the footprint trail has been followed to its end. */
  trail?: { prompt: string; solved: Line[]; effects: Effect[] };
  intro: Line[];
  objectives: Objective[];
  /** Shown on the end-of-act screen: what the player now knows, with sources. */
  learned: { text: string; page: string }[];
  /** Flag that marks the act as finished. */
  doneFlag: string;
  /** Puzzles to reopen when a saved game is continued, if a reload interrupted them. */
  resume?: { when: Cond; open: Opening }[];
  /** What the end screen offers next. */
  next?: { title: string; teaser: string; act?: number };
  outro: Line[];
}
