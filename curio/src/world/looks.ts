import type { Grade } from "./film";
import type { V3 } from "./place";

// How each place is photographed: exposure, colour grade, glow, mist. Numbers are tuned by eye against the
// painted portraits, so people in the talk box and people in the world belong together.

export type Look = { grade?: Partial<Grade>; /** Dirt at the foot of walls. */ grime?: V3; /** Mist, where it should be other than the place's file says. */ fog?: { near?: number; far?: number; color?: V3 } };

export const LOOKS: Record<string, Look> = {
  // chapter 1: Footprints without Feet
  village: { grade: { exposure: 1.1, gain: [.98, 1, 1.06], lift: [.0, .004, .014], sat: 1.06, contrast: .16, bloom: .07, streak: .10, air: 1.2, shaft: 1.2 }, grime: [.72, .78, .9] },
};
