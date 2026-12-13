/** The clock on the mela gate. Story time: it moves with the story, and each slip adds a minute. */
import type { Stall } from "./types";

/** However many slips, the wheel can still turn before midnight. */
export const MOST_LATE = 12;
export const MIDNIGHT = 300;

/** Minutes after seven o'clock. */
export function minutesAt(stalls: Stall[], stall: number, beat: number, slips: number) {
  const { time, beats } = stalls[stall];
  const [from, to] = time ?? [0, 0];
  const part = Math.min(1, beat / Math.max(1, beats.length - 1));
  return Math.round(from + (to - from) * part) + Math.min(MOST_LATE, slips);
}

export const clockText = (m: number) => `${7 + Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
