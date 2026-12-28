import { create } from "zustand";
import type { Tip } from "./staging";

// What the 3D rooms of the heist tell the screen on top of them. Nothing here is saved.

export type Prompt = { label: string; kind: "look" | "talk" | "go" | "use"; x: number; y: number; use: () => void; done?: boolean };

interface Walk {
  /** How much of the opening screen's world has arrived, 0 to 1. */
  loaded: number;
  /** The puzzle or the talk of this beat may show. False while the player still has to walk to it. */
  open: boolean;
  /** No 3D here: the paintings show, and every beat opens at once. */
  simple: boolean;
  /** What to do next, in a few words. */
  task: string | null;
  near: Prompt | null;
  hover: Prompt | null;
  /** The line being spoken, for the camera. */
  line: { who: string; i: number; of: number } | null;
  /** One of Nani's tips, found in a corner of the room. */
  tip: Tip | null;
  /** How much of the player the guard has seen, 0 to 1; null when nobody is looking. */
  seen: number | null;
  toast: string | null;
  /** The How to play card. */
  controls: boolean;
}

export const useWalk = create<Walk>()(() => ({ loaded: 0, open: false, simple: false, task: null, near: null, hover: null, line: null, tip: null, seen: null, toast: null, controls: false }));
