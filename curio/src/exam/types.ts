import type { Drawn, DrawSpec } from "../workshop/drawing";
import type { Board, Size } from "../workshop/circuit";

/**
 * Exam practice. A question is a list of steps, each worth its own marks, the way a marking
 * scheme splits an answer. Every finished step writes its lines on the answer sheet, so by the
 * end the student is looking at the full written answer, laid out as it should be in the exam.
 */

/** What a step leaves on the answer sheet. */
export type Ink = string;

interface StepBase {
  marks: number;
  /** What to do now. */
  ask: string;
  /** Extra lines under the instruction (an equation to work on, say). */
  given?: string[];
  /** Shown after a first miss. */
  hint?: string;
  /** Written on the sheet when the step is done. */
  ink: Ink[];
  /** The number of this part, written in front of the answer: "II". */
  part?: string;
}

export interface Option {
  text: string;
  right?: boolean;
  why: string;
}

/** Choose one. */
export interface ChoiceStep extends StepBase {
  kind: "choice";
  options: Option[];
  /** Keep the order given (assertion and reason always lists its four answers the same way). */
  fixed?: boolean;
}
/** Choose every point that answers the question, and leave the ones that don't. */
export interface PickStep extends StepBase {
  kind: "pick";
  options: Option[];
}
/** Type a number. `answer` may be a fraction, written like "3/4". */
export interface NumberStep extends StepBase {
  kind: "number";
  label: string;
  answer: string;
  /** The unit to choose, when the unit is worth remembering. */
  units?: { right: string; options: string[] };
  /** Printed after the box when there is nothing to choose. */
  unit?: string;
  mistakes?: { value: string; say: string }[];
}
/** Type an equation. Any correct form of it passes. */
export interface EquationStep extends StepBase {
  kind: "equation";
  letters: string[];
  accept: string[];
  /** Only this multiple of the equation will do. */
  exact?: boolean;
  /** This letter must stand by itself on one side: "y = 7 − 2x". */
  alone?: string;
  mistakes?: { eq: string; say: string }[];
  otherwise?: string;
}
/** Put the lines of a working or a proof in order. */
export interface OrderStep extends StepBase {
  kind: "order";
  lines: { text: string; early: string }[];
}
export interface Point {
  /** What the marker is looking for. */
  text: string;
  marks: number;
  /** Every pattern must be found (regular expressions, tested without case). */
  find: string[];
  /** The mark for writing: whole sentences, and close to the number of words asked for. */
  length?: boolean;
}
/** Write the answer in your own words, then mark it against the points. */
export interface WriteStep extends StepBase {
  kind: "write";
  words: [number, number];
  points: Point[];
  model: string;
}
/** Draw a circuit diagram. */
export interface DrawStep extends StepBase {
  kind: "draw";
  size: Size;
  tools: Drawn[];
  spec: DrawSpec;
  answer: Board;
}
/** Fill in a table of values, then mark the points on the graph paper. */
export interface PlotStep extends StepBase {
  kind: "plot";
  /** Which of the question's lines. */
  line: number;
}

export type Step = ChoiceStep | PickStep | NumberStep | EquationStep | OrderStep | WriteStep | DrawStep | PlotStep;

export interface GraphLine {
  label: string;
  points: { x: number; y: number }[];
  /** The table is printed in full, and only the plotting is left to do. */
  full?: boolean;
  /** Already drawn. */
  given?: boolean;
}
export interface Graph {
  x: [number, number];
  y: [number, number];
  xName: string;
  yName: string;
  /** How much one square is worth. */
  xStep?: number;
  yStep?: number;
  lines: GraphLine[];
  /** A triangle to shade once the step with this number is reached. */
  shade?: { from: number; points: { x: number; y: number }[] };
}

/** A passage from the textbook, shown from the private story text, or looked up in the book. */
export interface Extract {
  /** File under public/story-text/. */
  file: string;
  /** First and last paragraph, counted from 0. */
  from: number;
  to: number;
  page: string;
  /** Its first and last few words, to find it in the book. */
  start: string;
  end: string;
}

/** A circuit printed with the question. */
export interface CircuitDrawing {
  w: number;
  h: number;
  /** Where each corner is. */
  at: Record<string, [number, number]>;
  edges: { a: string; b: string; kind: "wire" | "resistor" | "battery"; text?: string; below?: boolean }[];
  /** Corners whose letter is printed, and how far from the corner. */
  names?: Record<string, [number, number]>;
  /** The circuit in words, for a screen reader. */
  alt: string;
}

export interface Question {
  id: string;
  ask: string;
  extract?: Extract;
  figure?: CircuitDrawing;
  show?: string[];
  graph?: Graph;
  steps: Step[];
  ref: string;
}

/** One line of a worked example: what goes on the paper, and why it earns its mark. */
export interface LearnStep {
  say: string;
  ink?: Ink[];
  marks?: number;
  /** A finished drawing to show at this point. */
  draw?: { size: Size; board: Board };
  graph?: Graph;
}
export interface Lesson {
  ask: string;
  extract?: Extract;
  figure?: CircuitDrawing;
  show?: string[];
  steps: LearnStep[];
  /** The rule to carry into the next question. */
  keep: string;
}

export type R = () => number;

export interface Topic {
  id: string;
  title: string;
  /** What the question looks like in a paper. */
  about: string;
  marks: number;
  lesson: Lesson;
  /** A fresh question. `n` decides which sort it is (n % forms), so the sorts take turns. */
  make: (r: R, n: number) => Question;
  /** Where CBSE's sample papers for 2026-27 ask this kind of question about the chapter. */
  asked?: string;
  /** How many different fixed questions there are. Left out when the numbers are new each time. */
  count?: number;
  /** How many sorts of question the topic has. Left out: every fixed question is one, or two fresh ones in turn. */
  forms?: number;
}

export const marksOf = (q: Question) => q.steps.reduce((s, x) => s + x.marks, 0);
