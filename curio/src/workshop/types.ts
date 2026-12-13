/**
 * The Workshop framework: a job is a row of stalls; each stall is a list of beats.
 * Circuits are judged by the physics in src/workshop/circuit.ts, never by AI, and any circuit
 * that does the job passes.
 */
import type { Board, Gap, Part, Size } from "./circuit";
import type { DrawSpec, Drawn } from "./drawing";

export type Speaker = "bua" | "pinky" | "babu" | "chachi" | "halwai" | "narration";

export interface Line {
  who: Speaker;
  text: string;
}

export interface Character {
  name: string;
  color: string;
}

/** Two hints (a nudge, then the next step spelled out), then "Show me how", one line per step. */
export interface Help {
  hints: [string, string];
  show: string[];
}

export interface Field {
  label: string;
  value: number;
  unit: string;
  /** Wrong answers worth explaining: what that number would mean. */
  mistakes?: { value: number; say: string }[];
}

export interface Question {
  prompt: string;
  fields: Field[];
  /** Said when a wrong answer matches no listed mistake. */
  wrong: string;
  /** Shown after a right answer: the working, line by line. */
  working: string[];
}

export interface TrayItem {
  part: Part;
  n: number;
}

/** What the finished circuit must do once the key is in. */
export type Goal =
  /** The tagged lamp glows as it should. `switched`: and the key turns it off. */
  | { kind: "lit"; of: string; switched?: boolean }
  /** An ammeter reads the current through the tagged part, and a voltmeter the voltage across it. */
  | { kind: "meters"; of: string }
  /** The tagged part carries this current. */
  | { kind: "amps"; of: string; value: number }
  /** Each tagged part carries its own current, and the parts in `main` carry all of it. */
  | { kind: "loads"; of: string; series?: boolean; want: Record<string, number>; main?: ("fuse" | "ammeter")[] }
  /** No goal: Bua's own bench, to try anything on. */
  | { kind: "free"; of: string };

/**
 * One step of a lesson. Bua says one thing and, if there is something to do, the one place to tap
 * glows. Tapping it makes the change, and the next step says what the player has just seen.
 */
export interface LessonStep {
  say: string;
  /** Parts to point at. */
  point?: Gap[];
  /** "Put the key in." The one thing to do, and what it does to the board. */
  tap?: { gap: Gap; label: string; key?: boolean; put?: Part; swap?: Part; off?: boolean; turn?: boolean };
  /** Slide a rheostat down to this setting. */
  slide?: { gap: Gap; by: number; to: number; label: string };
  /** A line of working, added to the slate. */
  write?: string;
  /** A part to show beside its circuit symbol. */
  symbol?: Part | "joint" | "cross";
}

export interface LessonBeat {
  kind: "lesson";
  id: string;
  title: string;
  size?: Size;
  board?: Board;
  steps: LessonStep[];
  /** What to keep from this lesson, in one or two lines. */
  rule: string;
}

export interface BuildBeat extends Help {
  kind: "build";
  id: string;
  prompt: string;
  size: Size;
  board: Board;
  tray: TrayItem[];
  goal: Goal;
  /** The rule from the lesson this puzzle uses. */
  remember?: string;
  /** Things to get right, ticked off as they come true. */
  checks?: { text: string; test: "path" | "cells" | "lit" }[];
  /** The circuit diagram to build from. */
  plan?: Board;
  /** Ask for a prediction before the key goes in. */
  predict?: boolean;
  /** Asked first: the bench stays locked until the player has worked it out. */
  first?: Question;
  /** Said when it works. */
  done: string;
  /** One way to do it: parts to place [gap, tray slot], cells to turn, rheostat to set. Used by the checker. */
  answer: { place?: [Gap, number][]; turn?: Gap[]; set?: [Gap, number] };
}

/** Ohm's law, measured: add cells one at a time, write the readings down, see the graph. */
export interface OhmBeat extends Help {
  kind: "ohm";
  id: string;
  prompt: string;
  cellVolts: number;
  ohms: number;
  /** Readings to take before predicting the next one. */
  readings: number;
  ratio: Question;
  predict: Question;
  done: string;
}

export interface NumberBeat extends Help, Question {
  kind: "number";
  id: string;
  /** The circuit in question, shown beside it. If its key is out, the key goes in once the answer is right. */
  board?: Board;
  size?: Size;
  remember?: string;
  /** Said when the answer is right: what the number means. */
  done: string;
}

export interface Option {
  text?: string;
  /** Drawn as a circuit diagram. */
  diagram?: Board;
  right?: boolean;
  reply: string;
}

export interface ChoiceBeat extends Help {
  kind: "choice";
  id: string;
  prompt: string;
  remember?: string;
  options: Option[];
}

/** Draw the circuit diagram on paper, in symbols. Any correct layout passes. */
export interface DrawBeat extends Help {
  kind: "draw";
  id: string;
  prompt: string;
  remember?: string;
  size: Size;
  tools: Drawn[];
  spec: DrawSpec;
  done: string;
  /** One right drawing, for the checker. */
  answer: Board;
}

/** Choose a wire: each dial multiplies its resistance. The bench shows what it does. */
export interface WireBeat extends Help {
  kind: "wire";
  id: string;
  prompt: string;
  remember?: string;
  volts: number;
  /** A lamp at the end of the line. Without one this is a plan on paper for a 220 V coil. */
  lamp?: Part;
  base: number;
  dials: { id: "long" | "thick" | "metal"; label: string; start: number; options: { text: string; times: number; metal?: "nichrome" | "iron" | "copper" }[] }[];
  goal: number;
  /** Said for a setting that deserves more than "too much" or "too little". */
  replies?: { pick: number[]; say: string }[];
  done: string;
  answer: number[];
}

/** Put each thing where it belongs. */
export interface MatchBeat extends Help {
  kind: "match";
  id: string;
  prompt: string;
  items: string[];
  slots: { text: string; item: number; why: string }[];
  /** Said when the item at this index goes in a wrong place. */
  wrong: string[];
  done: string;
}

/** A dead line of lamps: find the broken one with the voltmeter. */
export interface ProbeBeat extends Help {
  kind: "probe";
  id: string;
  prompt: string;
  remember?: string;
  lamps: number;
  volts: number;
  ohms: number;
  /** Which lamp is broken, counting from 0. */
  dead: number;
  done: string;
}

export interface SayBeat {
  kind: "say";
  lines: Line[];
  /** Somewhere other than the stall: up on the giant wheel. */
  place?: "ride";
}

/** Something the player measured tonight, kept to settle an argument later. */
export interface Proof {
  id: string;
  title: string;
  reading: string[];
}

/** A reading goes into the player's pocket. */
export interface ProofBeat {
  kind: "proof";
  id: string;
  card: string;
  say: string;
}

/** The stall is mended, and the player pulls the switch that lights it. */
export interface SwitchBeat {
  kind: "switch";
  id: string;
  prompt: string;
  sound: "lamp" | "stage" | "glass" | "crowd" | "sizzle" | "wheel";
}

/** The rival says something wrong; the player shows the reading that proves it. */
export interface ShowdownBeat {
  kind: "showdown";
  id: string;
  title: string;
  rounds: {
    says: string;
    /** Cards that settle it. */
    answer: string[];
    /** What he says to any other card. */
    rebut: string;
    hint: string;
    /** Said when the right card is shown, by somebody who saw it happen. */
    breaks: Line;
  }[];
}

export type Beat = SayBeat | ProofBeat | SwitchBeat | ShowdownBeat | LessonBeat | BuildBeat | OhmBeat | NumberBeat | ChoiceBeat | DrawBeat | WireBeat | MatchBeat | ProbeBeat;

export interface Stall {
  id: string;
  name: string;
  blurb: string;
  /** NCERT sections this stall teaches. */
  teaches: string;
  /** Story time when it begins and ends, in minutes after seven o'clock. */
  time?: [number, number];
  beats: Beat[];
}

export interface Job {
  id: string;
  title: string;
  tagline: string;
  source: string;
  chapter: string;
  characters: Record<Exclude<Speaker, "narration">, Character>;
  stalls: Stall[];
  /** The readings kept through the night, in order. */
  proofs: Proof[];
  /** What the player can now do, with the NCERT section. */
  learned: { text: string; ref: string }[];
}
