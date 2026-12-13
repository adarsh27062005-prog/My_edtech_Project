/**
 * The Brain's notebook for Job 1: what a student would write down while Nani teaches.
 * Each note appears once the player has done the step it hangs on (`after`), so the notebook
 * fills up as the job goes on. Text may use {thing} placeholders, like the job itself.
 *
 * `after` is one of:
 *   "room:<id>"  on reaching that room,
 *   "<beat id>"  once that puzzle is solved,
 *   "done:<id>"  once that room is cleared.
 *
 * All the working here is checked by scripts/check-heist-job.ts (anchors, sketches) and by hand
 * against the job's own answers: s = 68, g = 8; 30 kg and 25 kg; 36; ₹136.
 */
import type { Grid } from "./types";

export type NoteBlock =
  /** A room heading, with the NCERT section in the margin. */
  | { k: "h"; text: string; ref: string }
  /** A sub-heading inside a room, e.g. "Substitution method". */
  | { k: "sub"; text: string }
  | { k: "p"; text: string }
  /** An equation, numbered on the right like in class. */
  | { k: "eq"; text: string; tag?: string }
  /** Working, one step per line. */
  | { k: "steps"; lines: string[] }
  /** Learn this: boxed in red pen. A \n starts a new line inside the box. */
  | { k: "box"; text: string }
  /** A quick pencil sketch of one or more lines, with the crossing marked if there is one. */
  | { k: "sketch"; equations: string[]; letters: [string, string]; grid: Grid; caption: string[] };

export interface Note {
  id: string;
  after: string;
  blocks: NoteBlock[];
}

const XY: [string, string] = ["x", "y"];

export const notes01: Note[] = [
  // ---------------------------------------------------------------- The Rooftop
  {
    id: "rooftop",
    after: "done:hideout",
    blocks: [
      { k: "h", text: "The Rooftop", ref: "3.1" },
      { k: "p", text: "Job: get the school's deed back from Seth Bhandari's vault before dawn." },
      { k: "box", text: "Nani's rule: two unknowns need two clues (two equations)." },
    ],
  },

  // ---------------------------------------------------------------- The Gate
  {
    id: "gate",
    after: "room:gate",
    blocks: [
      { k: "h", text: "The Gate", ref: "3.1, 3.2" },
      { k: "p", text: "Clues: 12 guards in all. The garden has 2 more than the house." },
    ],
  },
  {
    id: "gate-vars",
    after: "gate-vars",
    blocks: [{ k: "p", text: "Let {house} = guards in the house, {garden} = guards in the garden." }],
  },
  { id: "gate-total", after: "gate-total", blocks: [{ k: "eq", text: "{house} + {garden} = 12", tag: "(1)" }] },
  { id: "gate-diff", after: "gate-diff", blocks: [{ k: "eq", text: "{garden} = {house} + 2", tag: "(2)" }] },
  {
    id: "gate-plot-1",
    after: "gate-plot-1",
    blocks: [
      { k: "p", text: "To draw a line, find two points that fit it. For (1): (0, 12) and (12, 0)." },
      { k: "p", text: "One equation alone gives a whole line of answers: (1, 11), (6, 6), (10, 2) ..." },
    ],
  },
  {
    id: "gate-cross",
    after: "gate-cross",
    blocks: [
      {
        k: "sketch",
        equations: ["{house} + {garden} = 12", "{garden} = {house} + 2"],
        letters: XY,
        grid: { x: [0, 12], y: [0, 12] },
        caption: ["(1) and (2) cross", "at one point only:", "{house} = 5, {garden} = 7"],
      },
      { k: "box", text: "Solution of the pair = the point where the two lines meet." },
      { k: "steps", lines: ["Check: 5 + 7 = 12 ✓", "7 = 5 + 2 ✓   (always check both!)"] },
    ],
  },

  // ---------------------------------------------------------------- The Laser Hall
  {
    id: "hall",
    after: "room:hall",
    blocks: [
      { k: "h", text: "The Laser Hall", ref: "3.2" },
      { k: "p", text: "Each door: two beams = two lines. Where can the cutter hit both?" },
    ],
  },
  {
    id: "hall-doors",
    after: "hall-doors",
    blocks: [
      {
        k: "sketch",
        equations: ["x + y = 5", "2x - y = 1"],
        letters: XY,
        grid: { x: [0, 8], y: [0, 8] },
        caption: ["Door C: lines cross", "at (2, 3).", "One solution."],
      },
      {
        k: "sketch",
        equations: ["x + y = 2", "x + y = 5"],
        letters: XY,
        grid: { x: [0, 8], y: [0, 8] },
        caption: ["Door B: parallel.", "They never meet.", "No solution."],
      },
      {
        k: "sketch",
        equations: ["2x - y = -2", "4x - 2y = -4"],
        letters: XY,
        grid: { x: [0, 8], y: [0, 8] },
        caption: ["Door A: one line", "on top of the other.", "Infinitely many."],
      },
      { k: "box", text: "Cross: one solution. Parallel: none. Coincident: infinitely many." },
      { k: "p", text: "Has a solution (one or infinitely many) = consistent. None = inconsistent." },
    ],
  },

  // ---------------------------------------------------------------- The Fuse Room
  {
    id: "fuses",
    after: "room:fuses",
    blocks: [
      { k: "h", text: "The Fuse Room", ref: "3.2, Table 3.1" },
      { k: "p", text: "No time to draw. Write each as a₁x + b₁y + c₁ = 0 and a₂x + b₂y + c₂ = 0, then compare ratios." },
    ],
  },
  {
    id: "learn-ratios",
    after: "learn-ratios",
    blocks: [
      {
        k: "box",
        text: "a₁/a₂ ≠ b₁/b₂: lines cross, one solution.\na₁/a₂ = b₁/b₂ = c₁/c₂: same line, infinitely many.\na₁/a₂ = b₁/b₂ ≠ c₁/c₂: parallel, no solution.",
      },
      { k: "steps", lines: ["Nani's example: 2x + 3y − 7 = 0 and 4x + 6y − 20 = 0", "2/4 = 3/6 = 1/2, but (−7)/(−20) = 7/20", "∴ parallel, no solution"] },
    ],
  },
  {
    id: "fuse-ratios",
    after: "fuse-ratios",
    blocks: [
      {
        k: "steps",
        lines: [
          "Pair 1: 4/2 ≠ 3/(−5), cross. Live.",
          "Pair 2: 3/1 = (−6)/(−2) = (−9)/(−3), same line. Live.",
          "Pair 3: 5/1 = 10/2 = 5, but (−12)/(−3) = 4. Parallel. Dead.",
          "Pair 4: 6/9 = 4/6 = 2/3, but (−3)/(−2) = 3/2. Parallel. Dead.",
        ],
      },
      { k: "p", text: "Live = consistent (one answer or infinitely many)." },
    ],
  },

  // ---------------------------------------------------------------- The Study
  {
    id: "study",
    after: "room:study",
    blocks: [{ k: "h", text: "The Study", ref: "3.3, 3.3.1" }],
  },
  {
    id: "study-door",
    after: "study-door",
    blocks: [
      { k: "p", text: "Door lock: 2x + 3y = 8 and 4x − 3y = 1." },
      { k: "p", text: "They cross at x = 3/2, y = 5/3. Not on any grid point!" },
      { k: "box", text: "A graph can't give exact answers like 5/3. Algebra can." },
    ],
  },
  {
    id: "learn-ages",
    after: "learn-ages",
    blocks: [{ k: "box", text: "Years ago: subtract from both ages. Years from now: add to both.\n“n times as old”: n multiplies the whole bracket." }],
  },
  {
    id: "study-past",
    after: "study-past",
    blocks: [
      { k: "p", text: "Safe plaque. s = Seth's age now, g = grandson's age now." },
      { k: "eq", text: "s − 4 = 16(g − 4)", tag: "(1)" },
    ],
  },
  { id: "study-future", after: "study-future", blocks: [{ k: "eq", text: "s + 4 = 6(g + 4)", tag: "(2)" }] },
  {
    id: "study-safe",
    after: "study-safe",
    blocks: [
      { k: "sub", text: "Substitution method" },
      {
        k: "steps",
        lines: [
          "From (1): s = 16g − 64 + 4 = 16g − 60",
          "Put in (2): 16g − 60 + 4 = 6g + 24",
          "10g = 80  ∴ g = 8",
          "s = 16 × 8 − 60 = 68",
          "Ans. Seth is 68, grandson is 8.",
          "Check: 64 = 16 × 4 ✓   72 = 6 × 12 ✓",
        ],
      },
      { k: "box", text: "Substitution: get one letter alone, put it into the other equation, solve, then substitute back." },
    ],
  },
  {
    id: "study-drawer",
    after: "study-drawer",
    blocks: [
      { k: "p", text: "Drawer: 3x + 2y = 40 and 6x + 4y = 80." },
      { k: "steps", lines: ["From (1): y = (40 − 3x)/2", "Put in (2): 6x + 2(40 − 3x) = 80", "6x + 80 − 6x = 80  →  80 = 80"] },
      { k: "box", text: "Letters vanish, TRUE statement (80 = 80): infinitely many solutions." },
      { k: "p", text: "(2) is just (1) doubled. A decoy lock." },
    ],
  },

  // ---------------------------------------------------------------- The Vault
  {
    id: "vault",
    after: "room:vault",
    blocks: [{ k: "h", text: "The Vault", ref: "3.3.2" }],
  },
  {
    id: "vault-mon",
    after: "vault-mon",
    blocks: [
      { k: "p", text: "Ledger. x = one big crate (kg), y = one small crate (kg)." },
      { k: "eq", text: "3x + 4y = 190", tag: "(1)" },
    ],
  },
  { id: "vault-thu", after: "vault-thu", blocks: [{ k: "eq", text: "5x + 2y = 200", tag: "(2)" }] },
  {
    id: "vault-door",
    after: "vault-door",
    blocks: [
      { k: "sub", text: "Elimination method" },
      {
        k: "steps",
        lines: [
          "(2) × 2: 10x + 4y = 400",
          "Subtract (1): 7x = 210  ∴ x = 30",
          "In (1): 90 + 4y = 190  ∴ y = 25",
          "Ans. Big crate 30 kg, small crate 25 kg.",
          "Check: 150 + 50 = 200 ✓",
        ],
      },
      { k: "box", text: "Elimination: multiply so one letter has the same number in both, add or subtract to knock it out, solve, substitute back." },
    ],
  },
  {
    id: "vault-decoy",
    after: "vault-decoy",
    blocks: [
      { k: "p", text: "Inner gate: x + 2y = 5 and 3x + 6y = 12." },
      { k: "steps", lines: ["(1) × 3: 3x + 6y = 15", "Subtract (2): 0 = 3"] },
      { k: "box", text: "Letters vanish, FALSE statement (0 = 3): no solution (parallel lines)." },
    ],
  },

  // ---------------------------------------------------------------- The Deed Box
  {
    id: "box",
    after: "room:box",
    blocks: [{ k: "h", text: "The Deed Box", ref: "3.3, Example 10" }],
  },
  {
    id: "box-sum",
    after: "box-sum",
    blocks: [
      { k: "p", text: "Tens digit x, units digit y. The number is 10x + y. Turned round: 10y + x." },
      { k: "eq", text: "x + y = 9", tag: "(1)" },
    ],
  },
  {
    id: "box-diff",
    after: "box-diff",
    blocks: [
      { k: "p", text: "“Differ by 3” but we don't know which is bigger. Two cases:" },
      { k: "eq", text: "x − y = 3   or   y − x = 3" },
    ],
  },
  {
    id: "box-case-1",
    after: "box-case-1",
    blocks: [{ k: "steps", lines: ["Case 1: add (1) and x − y = 3", "2x = 12  ∴ x = 6, y = 3. Number 63."] }],
  },
  {
    id: "box-case-2",
    after: "box-case-2",
    blocks: [{ k: "steps", lines: ["Case 2: add (1) and y − x = 3", "2y = 12  ∴ y = 6, x = 3. Number 36."] }],
  },
  {
    id: "box-pick",
    after: "box-pick",
    blocks: [{ k: "steps", lines: ["“Reverse me and I grow by 27”:", "10y + x = 10x + y + 27", "9y − 9x = 27  ∴ y − x = 3", "So 36: reversed 63, and 63 − 36 = 27 ✓"] }],
  },

  // ---------------------------------------------------------------- The Getaway
  {
    id: "getaway",
    after: "room:getaway",
    blocks: [
      { k: "h", text: "The Getaway", ref: "3.3" },
      { k: "p", text: "Taxi: fixed charge f, plus k per km." },
    ],
  },
  { id: "taxi-1", after: "taxi-1", blocks: [{ k: "eq", text: "f + 6k = 64", tag: "(1)" }] },
  { id: "taxi-2", after: "taxi-2", blocks: [{ k: "eq", text: "f + 11k = 104", tag: "(2)" }] },
  {
    id: "taxi-solve",
    after: "taxi-solve",
    blocks: [{ k: "steps", lines: ["(2) − (1): 5k = 40  ∴ k = 8", "f = 64 − 6 × 8 = 16"] }],
  },
  {
    id: "taxi-fare",
    after: "taxi-fare",
    blocks: [{ k: "steps", lines: ["15 km: 16 + 15 × 8 = 16 + 120 = ₹136", "We have ₹140, so ₹4 to spare ✓"] }],
  },
  {
    id: "done",
    after: "done:getaway",
    blocks: [
      { k: "sub", text: "Revision" },
      { k: "box", text: "Always check the answer in BOTH original equations." },
    ],
  },
];

// ---------------------------------------------------------------- what's unlocked

export interface Progress {
  room: number;
  beat: number;
  /** True once the player is inside the room (not on the map before it). */
  inRoom: boolean;
  finished: boolean;
}

/** Where in the job an anchor sits: [room, beat], beat −1 meaning "on arrival", Infinity "when cleared". */
export function anchorAt(after: string, rooms: { id: string; beats: { kind: string; id?: string }[] }[]): [number, number] | null {
  const [kind, id] = after.includes(":") ? after.split(":") : ["beat", after];
  if (kind === "room" || kind === "done") {
    const r = rooms.findIndex((x) => x.id === id);
    return r < 0 ? null : [r, kind === "room" ? -1 : Infinity];
  }
  for (let r = 0; r < rooms.length; r++) {
    const b = rooms[r].beats.findIndex((x) => "id" in x && x.id === id);
    if (b >= 0) return [r, b];
  }
  return null;
}

export function noteOpen(note: Note, at: Progress, rooms: Parameters<typeof anchorAt>[1]): boolean {
  if (at.finished) return true;
  const a = anchorAt(note.after, rooms);
  if (!a) return false;
  const [r, b] = a;
  if (at.room !== r) return at.room > r;
  if (b === -1) return at.inRoom || at.beat > 0;
  return at.beat > b;
}
