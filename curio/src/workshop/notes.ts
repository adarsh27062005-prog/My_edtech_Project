/**
 * The apprentice's notebook: what a student would write down while Bua teaches. Each note appears
 * once the lesson or puzzle it hangs on (`after`, a beat id) is finished.
 * Working is checked by scripts/check-workshop.ts.
 */
import type { Board } from "./circuit";
import { battery, coil, fuse, key, lamp, voltmeter, ammeter, wire } from "./jobs/parts";
import type { Stall } from "./types";

export type NoteBlock =
  | { k: "h"; text: string; ref: string }
  | { k: "sub"; text: string }
  | { k: "p"; text: string }
  | { k: "eq"; text: string; tag?: string }
  | { k: "steps"; lines: string[] }
  | { k: "box"; text: string }
  | { k: "circuit"; board: Board; caption: string[] }
  | { k: "graph"; caption: string[] }
  | { k: "table"; rows: [string, string][] }
  | { k: "symbols" };

export interface Note {
  id: string;
  after: string;
  blocks: NoteBlock[];
}

const R = (name: string): Board[string] => ({ ...coil(1, name), look: undefined });

export const notes01: Note[] = [
  // ---------------------------------------------------------------- Stall 1
  {
    id: "circuit",
    after: "l-circuit",
    blocks: [
      { k: "h", text: "Bua's torch", ref: "11.1" },
      { k: "box", text: "Electric circuit = a closed, unbroken path.\nBreak it anywhere and the current stops everywhere." },
      { k: "p", text: "Conductors (metals) let charge pass. Insulators (rubber, plastic, dry wood) don't." },
    ],
  },
  {
    id: "charge",
    after: "l-charge",
    blocks: [
      { k: "sub", text: "Current = charge per second" },
      { k: "eq", text: "I = Q/t", tag: "Q in C, t in s" },
      { k: "p", text: "1 ampere = 1 coulomb each second. Small ones: 1 mA = 10⁻³ A, 1 µA = 10⁻⁶ A." },
      { k: "p", text: "1 C is the charge of about 6 × 10¹⁸ electrons. One electron: 1.6 × 10⁻¹⁹ C." },
      { k: "steps", lines: ["0.3 A for 10 minutes. Time first: 10 × 60 = 600 s", "Q = I × t = 0.3 × 600 = 180 C"] },
      { k: "box", text: "Direction of current: from + to −, round the outside.\nElectrons really go the other way, − to +." },
      { k: "p", text: "Always change minutes to seconds before you multiply!" },
    ],
  },
  // ---------------------------------------------------------------- Stall 2
  {
    id: "volts",
    after: "l-volts",
    blocks: [
      { k: "h", text: "The puppet stage", ref: "11.2" },
      { k: "sub", text: "Potential difference" },
      { k: "p", text: "Charge only flows if one end of the path is at a higher potential, like water needs a slope. The cell's chemicals make that difference." },
      { k: "eq", text: "V = W/Q", tag: "W in J, Q in C" },
      { k: "box", text: "1 volt = 1 joule of work to move 1 coulomb." },
      { k: "steps", lines: ["2 C through 12 V: W = V × Q = 12 × 2 = 24 J"] },
    ],
  },
  {
    id: "meters",
    after: "l-meters",
    blocks: [
      { k: "sub", text: "Where the meters go" },
      {
        k: "circuit",
        board: { "h:1:0": voltmeter(), "v:1:0": wire(), "v:2:0": wire(), "h:0:1": ammeter(), "h:1:1": R("R"), "v:0:1": wire(), "v:2:1": wire(), "h:0:2": key(true), "h:1:2": battery(6) },
        caption: ["A: in the path (series).", "V: across the part (parallel)."],
      },
      { k: "box", text: "Ammeter in series. Voltmeter in parallel.\nNever put an ammeter across a battery: short circuit!" },
    ],
  },
  {
    id: "ohm",
    after: "l-resistance",
    blocks: [
      { k: "sub", text: "Resistance" },
      { k: "p", text: "Electrons push past the atoms of the wire, and the atoms pull at them. That's resistance, in ohms (Ω)." },
      { k: "eq", text: "R = V/I", tag: "1 Ω = 1 V per 1 A" },
    ],
  },
  {
    id: "ohm-law",
    after: "ohm",
    blocks: [
      { k: "sub", text: "Ohm's law" },
      { k: "graph", caption: ["Nichrome wire:", "a straight line from 0.", "V/I stays the same."] },
      { k: "box", text: "Ohm's law: V = IR, if the temperature stays the same.\nSame V, double R: half the current." },
    ],
  },
  {
    id: "symbols",
    after: "l-symbols-2",
    blocks: [
      { k: "sub", text: "Symbols (learn to draw them)" },
      { k: "symbols" },
    ],
  },
  // ---------------------------------------------------------------- Stall 3
  {
    id: "wire",
    after: "l-wire",
    blocks: [
      { k: "h", text: "The bangle stall", ref: "11.5" },
      { k: "sub", text: "What makes a wire resist?" },
      { k: "p", text: "Longer wire: more resistance (R goes with l). Thicker wire: less (R goes with 1/A). And it depends on the material, and the temperature." },
      { k: "box", text: "Twice the length: 2 × R.   Twice the area: R/2.\nTwice the diameter is 4 × the area: R/4!" },
    ],
  },
  {
    id: "rho",
    after: "l-metal",
    blocks: [
      { k: "eq", text: "R = ρl/A", tag: "ρ in Ω m" },
      { k: "p", text: "ρ (say “row”) is resistivity. It belongs to the material, not to the wire. Cutting a wire changes R, never ρ." },
      { k: "steps", lines: ["Iron, 40 m, 2 mm²: R = 10 × 10⁻⁸ × 40 ÷ (2 × 10⁻⁶) = 2 Ω"] },
      { k: "p", text: "Area must be in m²: 1 mm² = 10⁻⁶ m²." },
    ],
  },
  {
    id: "jobs",
    after: "l-jobs",
    blocks: [
      {
        k: "table",
        rows: [
          ["Copper, aluminium", "low ρ: supply lines"],
          ["Alloys (nichrome)", "high ρ, don't burn easily: heaters"],
          ["Tungsten", "very high melting point: filaments"],
          ["Rubber, glass", "insulators"],
        ],
      },
      { k: "p", text: "An alloy's ρ is usually higher than that of its metals." },
    ],
  },
  // ---------------------------------------------------------------- Stall 4
  {
    id: "series",
    after: "l-series",
    blocks: [
      { k: "h", text: "The gate: series", ref: "11.6.1" },
      {
        k: "circuit",
        board: { "v:0:0": wire(), "h:0:0": R("R₁"), "h:1:0": R("R₂"), "v:2:0": wire(), "h:0:1": key(true), "h:1:1": battery(6) },
        caption: ["One path, so one current.", "Nothing is used up on the way!"],
      },
      { k: "steps", lines: ["V = V₁ + V₂ + V₃", "IR = IR₁ + IR₂ + IR₃   (same I)", "so Rs = R₁ + R₂ + R₃"] },
      { k: "box", text: "Series: same I, V is shared, R adds up.\nThe bigger resistance gets the bigger share of V." },
    ],
  },
  {
    id: "break",
    after: "l-probe",
    blocks: [
      { k: "p", text: "One break and everything goes off. To find it: 0 V across a good lamp, all the volts across the broken one." },
    ],
  },
  // ---------------------------------------------------------------- Stall 5
  {
    id: "parallel",
    after: "l-parallel",
    blocks: [
      { k: "h", text: "The food lane: parallel", ref: "11.6.2" },
      {
        k: "circuit",
        board: { "h:0:0": R("R₁"), "v:0:0": wire(), "v:1:0": wire(), "h:0:1": R("R₂"), "v:0:1": wire(), "v:1:1": wire(), "h:0:2": R("R₃"), "v:0:2": wire(), "v:1:2": wire(), "h:0:3": battery(6) },
        caption: ["Same V on every branch.", "Currents add: I = I₁ + I₂ + I₃"],
      },
    ],
  },
  {
    id: "rp",
    after: "l-rp",
    blocks: [
      { k: "steps", lines: ["I = I₁ + I₂ + I₃", "V/Rp = V/R₁ + V/R₂ + V/R₃   (same V)", "so 1/Rp = 1/R₁ + 1/R₂ + 1/R₃"] },
      { k: "steps", lines: ["4, 6 and 12 Ω: 1/Rp = 3/12 + 2/12 + 1/12 = 6/12", "turn it over: Rp = 2 Ω"] },
      { k: "box", text: "Parallel: less than the smallest one.\nDon't forget to turn 1/Rp over at the end!" },
    ],
  },
  {
    id: "mixed",
    after: "l-mixed",
    blocks: [
      { k: "p", text: "Mixed circuit: turn each parallel group into one resistance, then add what's in series." },
      { k: "p", text: "Homes are wired in parallel: each thing gets full voltage, takes the current it needs, and has its own switch." },
    ],
  },
  // ---------------------------------------------------------------- Stall 6
  {
    id: "heat",
    after: "l-heat",
    blocks: [
      { k: "h", text: "The jalebi stove", ref: "11.7" },
      { k: "sub", text: "Joule's law of heating" },
      { k: "steps", lines: ["H = VIt, and V = IR", "so H = I²Rt   (in joules)"] },
      { k: "box", text: "Heat goes with I², with R, and with t.\nDouble the current: 4 times the heat." },
      { k: "steps", lines: ["2 A, 5 Ω, 10 s: H = 2 × 2 × 5 × 10 = 200 J"] },
    ],
  },
  {
    id: "power",
    after: "l-power",
    blocks: [
      { k: "sub", text: "Power (NCERT 11.8)" },
      { k: "eq", text: "P = VI = I²R = V²/R", tag: "1 W = 1 V × 1 A" },
      { k: "steps", lines: ["Plate says 220 V, 880 W:", "I = P/V = 880 ÷ 220 = 4 A", "R = V/I = 220 ÷ 4 = 55 Ω"] },
    ],
  },
  {
    id: "filament",
    after: "l-filament",
    blocks: [{ k: "p", text: "Filament: tungsten, melts at 3380 °C. Bulb filled with nitrogen and argon so it doesn't burn. Most of the energy is still heat." }],
  },
  // ---------------------------------------------------------------- Stall 7
  {
    id: "fuse",
    after: "l-fuse",
    blocks: [
      { k: "h", text: "The main box", ref: "11.7.1, 11.8" },
      {
        k: "circuit",
        board: { "h:0:0": fuse(5), "h:1:0": lamp(12, 1), "v:0:0": wire(), "v:2:0": wire(), "h:0:1": key(true), "h:1:1": battery(12) },
        caption: ["Fuse: in series, melts first.", "Ratings: 1, 2, 3, 5, 10 A"],
      },
      { k: "box", text: "Choose the next rating above the normal current.\nNever put thick wire in place of a fuse." },
    ],
  },
  {
    id: "unit",
    after: "l-unit",
    blocks: [
      { k: "sub", text: "Paying for energy" },
      { k: "eq", text: "1 kW h = 3.6 × 10⁶ J", tag: "1 “unit”" },
      { k: "steps", lines: ["1540 W for 5 h: 1.54 × 5 = 7.7 kW h", "at ₹10 a unit: 7.7 × 10 = 77 rupees"] },
      { k: "p", text: "We pay for energy, not for electrons. The electrons all come back." },
    ],
  },
  {
    id: "safety",
    after: "which-fuse",
    blocks: [{ k: "box", text: "Cells and small batteries: safe to learn with.\nWires in the wall: 220 V. Only a trained electrician." }],
  },
];

/** Has the player finished the beat this note hangs on? */
export function noteOpen(n: Note, stalls: Stall[], at: { stall: number; beat: number; finished: boolean }) {
  if (at.finished) return true;
  for (let s = 0; s <= at.stall; s++) {
    const b = stalls[s].beats.findIndex((x) => "id" in x && x.id === n.after);
    if (b >= 0) return s < at.stall || b < at.beat;
  }
  return false;
}
