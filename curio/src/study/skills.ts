import { FOOTPRINTS_QUESTIONS } from "../review/footprints";
import { HEIST_IDS, heistQuestion } from "../review/heist";
import { MELA_IDS, melaQuestion } from "../review/mela";
import type { Chapter } from "../review/schedule";
import type { Question } from "../review/types";

/** What each review question is about, in a few words, for lists of what is firm and what is shaky. */
export const SKILLS: Record<Chapter, Record<string, string>> = {
  footprints: {
    "fp-drugs": "How Griffin became invisible",
    "fp-glass": "Transparent, but solid",
    "fp-fire": "Why he burned the house",
    "fp-strip": "How he got away unseen",
    "fp-store": "Why he went into the store",
    "fp-store-night": "His night in the store",
    "fp-chased": "The morning he overslept",
    "fp-drury": "What he wanted in Drury Lane",
    "fp-shopkeeper": "What he did to the shopkeeper",
    "fp-iping": "Why Mrs Hall put up with him",
    "fp-cheque": "When the money ran out",
    "fp-study": "The empty study",
    "fp-haunted": "The chair, the hat and the spirits",
    "fp-cash": "Why the village suspected him",
    "fp-headless": "The headless man in the bar",
    "fp-warrant": "Mr Jaffers does his duty",
    "fp-escape": "How the struggle ended",
    "fp-order": "The order of events",
    "fp-lawless": "“Rather a lawless person”",
    "fp-theme": "What the story shows",
  },
  heist: {
    "heist-kind": "One solution, none, or many",
    "heist-solve": "Solving a pair of equations",
    "heist-model": "Turning words into equations",
    "heist-graph-limit": "Where a graph falls short",
    "heist-false": "When everything cancels to something false",
    "heist-true": "When everything cancels to something true",
    "heist-digits": "Two-digit number problems",
    "heist-one-eq": "One equation, many answers",
  },
  mela: {
    "mela-ohm": "Ohm's law sums",
    "mela-pair": "Two resistors together",
    "mela-wire": "Resistance of a wire",
    "mela-fuse": "Choosing a fuse",
    "mela-bill": "The electricity bill",
    "mela-heat": "Heat from a coil",
    "mela-cut": "A wire cut and joined in parallel",
    "mela-most": "How many lamps a line can carry",
    "mela-eaten": "Current isn't used up",
    "mela-meters": "Where the meters go",
    "mela-ohm-law": "What Ohm's law says",
    "mela-rho": "What resistivity depends on",
    "mela-alloy": "Why heaters use alloys",
    "mela-home": "Why homes are wired in parallel",
    "mela-square": "Heat and the square of the current",
    "mela-break": "Finding the broken lamp",
    "mela-direction": "Which way current goes",
    "mela-plate": "Watts and resistance",
    "mela-half-volts": "A bulb on half the voltage",
    "mela-two-coils": "Two coils, series against parallel",
  },
};

export const IDS: Record<Chapter, string[]> = { footprints: FOOTPRINTS_QUESTIONS.map((q) => q.id), heist: HEIST_IDS, mela: MELA_IDS };

/** One question of this kind, with fresh numbers where it has numbers. */
export function questionFor(ch: Chapter, id: string, r: () => number): Question | undefined {
  return ch === "footprints" ? FOOTPRINTS_QUESTIONS.find((q) => q.id === id) : ch === "heist" ? heistQuestion(id, r) : melaQuestion(id, r);
}
