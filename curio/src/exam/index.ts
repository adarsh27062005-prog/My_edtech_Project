import type { Chapter } from "../review/schedule";
import { ENGLISH } from "./english";
import { MATHS } from "./maths";
import { SCIENCE } from "./science";
import type { Topic } from "./types";

export const TOPICS: Record<Chapter, Topic[]> = { footprints: ENGLISH, heist: MATHS, mela: SCIENCE };

/** The practice papers: which topics, in order. Each one adds up to 20 marks, with one-mark questions first. */
export const PAPERS: Record<Chapter, string[][]> = {
  footprints: [
    ["one", "one", "one", "trait", "short", "short", "short", "long"],
  ],
  heist: [
    ["one", "one", "kinds", "solve", "digits", "ages", "findk", "case"],
    ["one", "one", "one", "fraction", "fixed", "graph", "substitute", "money"],
  ],
  mela: [
    ["one", "one", "define", "why", "combo", "derive", "draw", "wire", "charge"],
    ["one", "one", "one", "define", "why", "heat", "vi", "power", "case"],
  ],
};
