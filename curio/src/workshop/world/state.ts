import { create } from "zustand";
import type { Tip } from "./staging";

// What the 3D fair tells the screen on top of it. Nothing here is saved.

export type Prompt = { label: string; kind: "look" | "talk" | "go" | "use"; x: number; y: number; use: () => void; done?: boolean };

interface Walk {
  /** How much of the opening screen's world has arrived, 0 to 1. */
  loaded: number;
  /** The lesson, bench or talk of this beat may show. False while the player still has to walk to it. */
  open: boolean;
  /** No 3D here: the painted fair shows, and every beat opens at once. */
  simple: boolean;
  /** What to do next, in a few words. */
  task: string | null;
  near: Prompt | null;
  hover: Prompt | null;
  /** The line being spoken, for the camera. */
  line: { who: string; i: number; of: number } | null;
  /** Good advice for the exam, found somewhere in the fair. */
  tip: Tip | null;
  /** The switch that has just been pulled, as "stall-beat". */
  pulled: string;
  /** The How to play card. */
  controls: boolean;
}

export const useWalk = create<Walk>()(() => ({ loaded: 0, open: false, simple: false, task: null, near: null, hover: null, line: null, tip: null, pulled: "", controls: false }));
