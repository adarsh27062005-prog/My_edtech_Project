import type { Grade } from "./film";
import type { V3 } from "./place";
import type { Outside } from "./tiles";

// How each place is photographed: exposure, colour grade, glow, mist. Numbers are tuned by eye against the
// painted portraits, so people in the talk box and people in the world belong together.

export type Look = { grade?: Partial<Grade>; /** A second mood that a chapter can turn to (Picture.shade): what differs from the first. */ then?: Partial<Grade> & { fill?: V3 }; /** A third one for views from high above: less mist close by, deeper colours far off. */ high?: Partial<Grade> & { fill?: V3; fog?: V3 }; /** Dirt at the foot of walls. */ grime?: V3; /** Soft light from nowhere, so that no corner is pitch black. */ fill?: V3; /** Mist, where it should be other than the place's file says. */ fog?: { near?: number; far?: number; color?: V3 };
  /** So cold that breath shows. */ cold?: boolean; /** Moths round the lamps. */ moths?: boolean; /** Fireflies: how many, and the box they live in. */ flies?: { many: number; box: [V3, V3] }; /** Leaves or petals coming down: how many at a time, and two colours. */ leaves?: { many: number; tint: [V3, V3] } };

export const LOOKS: Record<string, Look> = {
  // chapter 1: Footprints without Feet. Cold blue air outside, lamplight and firelight inside, brown fog in London.
  village: { grade: { exposure: 1.1, gain: [.98, 1, 1.06], lift: [0, .004, .014], sat: 1.06, contrast: .16, bloom: .07, streak: .10, air: .6, shaft: 1.2 }, grime: [.72, .78, .9], cold: true },
  "inn-bar": { grade: { exposure: 1.05, gain: [1.03, 1, .95], contrast: .16, lift: [.002, .002, .006] }, fill: [.010, .010, .014] },
  "inn-room": { grade: { exposure: 1.15, gain: [.99, 1, 1.03], contrast: .16, lift: [.001, .003, .010] }, fill: [.010, .012, .018] },
  study: { grade: { exposure: 1.2, gain: [1, 1, 1.02], contrast: .16, lift: [.001, .002, .009] }, fill: [.010, .012, .018] },
  jaffers: { grade: { exposure: 1.05, gain: [1.02, 1, .97], contrast: .16, lift: [.002, .002, .006] }, fill: [.010, .010, .012] },
  "london-street": { grade: { exposure: 1.2, gain: [1.01, 1, .96], sat: .86, contrast: .16, lift: [.004, .004, .005], air: .9 }, fill: [.010, .010, .012], cold: true },
  "burnt-house": { grade: { exposure: 1.45, gain: [1, 1.01, .95], sat: .80, contrast: .17, lift: [.003, .003, .005], air: .85 }, fill: [.022, .021, .024], cold: true },
  "drury-lane": { grade: { exposure: 1.1, gain: [1.03, 1, .95], contrast: .16, lift: [.002, .001, .005] }, fill: [.010, .009, .010] },
  store: { grade: { exposure: 1, gain: [1, 1, 1], contrast: .14 }, fill: [.008, .009, .012] },
  // chapter 2: the heist. Rain and sodium lamps, teal shadows, brass.
  rooftop: { grade: { exposure: 1.25, gain: [1, 1, 1.04], contrast: .16, lift: [0, .003, .010], air: .9 }, fill: [.010, .013, .022] },
  gate: { grade: { exposure: 1.35, gain: [1, 1, 1.02], contrast: .16, lift: [0, .003, .009], air: .85 }, fill: [.014, .018, .028], leaves: { many: 10, tint: [[.62, .06, .22], [.10, .16, .05]] } },
  hall: { grade: { exposure: 1.05, contrast: .16, lift: [.001, .002, .007] }, fill: [.008, .009, .013] },
  fuses: { grade: { exposure: 1.8, gain: [.93, 1, 1.07], sat: .9, contrast: .18, lift: [.001, .003, .007], air: .25 }, fill: [.012, .015, .020] },
  den: { grade: { exposure: 1.5, gain: [.98, 1, 1.05], contrast: .17, lift: [.001, .003, .007], air: .25 }, fill: [.012, .014, .018] },
  vault: { grade: { exposure: 1.3, gain: [.98, 1, 1.05], contrast: .18, lift: [0, .002, .008], air: .35 }, fill: [.010, .012, .017] },
  getaway: { grade: { exposure: 1.4, gain: [1.02, 1, 1], contrast: .14, lift: [.004, .003, .008], air: .8 }, fill: [.030, .026, .034], moths: true, leaves: { many: 30, tint: [[.72, .10, .26], [.42, .24, .08]] } },
  // chapter 3: the fair. Moonlight and a few oil lamps while the power is off; bulbs in every colour when it is back.
  mela: { grade: { exposure: 1.86, gain: [.88, .97, 1.16], contrast: .19, lift: [0, .002, .010], air: .7 }, then: { exposure: .98, gain: [1, .985, 1.02], contrast: .18, lift: [.001, .002, .007], air: .6, fill: [.030, .036, .060] }, high: { exposure: 1.16, gain: [1.02, .985, 1.02], contrast: .24, bloom: .11, streak: .16, air: .16, fill: [.018, .024, .050], fog: [.013, .019, .052] }, fill: [.030, .040, .070], moths: true, flies: { many: 70, box: [[-34, .3, -36], [34, 2.6, 34]] }, leaves: { many: 12, tint: [[.30, .20, .06], [.16, .20, .06]] } },
};

/** What the rooms see through their windows (pictures taken by art-source/3d/views.py). */
const ROW: Outside = [0, "view-row", "view-row-day"], LANE: Outside = [.5, "view-lane"], FLATS: Outside = [1, "view-flats"];
export const OUTSIDE: Record<string, Outside> = { "drury-lane": [0, "view-row"], store: ROW, "inn-bar": LANE, "inn-room": LANE, study: LANE, jaffers: LANE, den: FLATS, hall: FLATS };
