/**
 * The Workshop framework: a job is a row of stalls; each stall is a list of beats.
 * Circuits are judged by the physics in src/workshop/circuit.ts, never by AI, and any circuit
 * that does the job passes.
 */
import type { Board, Gap, Part, Size } from "./circuit";

export type Speaker = "bua" | "pinky" | "babu" | "narration";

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
  | { kind: "amps"; of: string; value: number };

export interface BuildBeat extends Help {
  kind: "build";
  id: string;
  prompt: string;
  size: Size;
  board: Board;
  tray: TrayItem[];
  goal: Goal;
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
  /** The circuit in question, running, shown beside it. */
  board?: Board;
  size?: Size;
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
  options: Option[];
}

export interface SayBeat {
  kind: "say";
  lines: Line[];
}

export type Beat = SayBeat | BuildBeat | OhmBeat | NumberBeat | ChoiceBeat;

export interface Stall {
  id: string;
  name: string;
  blurb: string;
  /** NCERT sections this stall teaches. */
  teaches: string;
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
  /** What the player can now do, with the NCERT section. */
  learned: { text: string; ref: string }[];
  /** Stalls on the map that can't be opened yet. */
  soon: { id: string; name: string }[];
}
