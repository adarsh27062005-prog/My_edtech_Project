/**
 * The physics under the Workshop: solves whatever circuit is on the board, right or wrong.
 * Posts sit on a grid and one part fits in the gap between two neighbouring posts.
 *
 * Nodal analysis: every post is a voltage; parts with next to no resistance (wires, ammeters,
 * closed keys, cells, fuses) also carry their own unknown current, so short circuits stay solvable.
 */

export type PartKind = "cell" | "wire" | "bulb" | "resistor" | "rheostat" | "key" | "ammeter" | "voltmeter" | "fuse" | "insulator";

export interface Part {
  kind: PartKind;
  /** What the player calls it: "torch lamp", "nichrome wire". */
  name: string;
  /** Names a part for goals to point at. */
  tag?: string;
  /** Bulb, resistor, rheostat (its present setting). */
  ohms?: number;
  /** Cell. */
  volts?: number;
  /** Bulb: the current it is made for. Fuse: its rating. */
  amps?: number;
  /** Rheostat: largest setting. Meter: the reading at the end of its scale. */
  max?: number;
  /** Written beside the part instead of its ohms: "2 m, thin". */
  label?: string;
  /** Resistor: drawn as a bare wire of this length and thickness, or as a coil that glows when hot. */
  look?: { long?: number; thick?: number; metal?: "nichrome" | "iron" | "copper"; coil?: boolean };
  /** Burnt out, but you can't see it from outside. */
  secret?: boolean;
  /** Cell: turned round. Otherwise its + end is on the right (or at the bottom). */
  flip?: boolean;
  /** Key: plug is in. */
  closed?: boolean;
  /** Bulb: write its resistance beside it. */
  showOhms?: boolean;
  /** Burnt out: no longer conducts. */
  dead?: boolean;
  /** Can't be taken off the board. */
  fixed?: boolean;
  /** Which tray slot it came from. */
  from?: number;
}

/** "h:c:r" joins post (c, r) to (c + 1, r); "v:c:r" joins it to (c, r + 1). */
export type Gap = string;
export type Board = Record<Gap, Part>;

export interface Size {
  cols: number;
  rows: number;
}

export function ends(gap: Gap): [string, string] {
  const [d, c, r] = gap.split(":");
  const [x, y] = [Number(c), Number(r)];
  return [`${x},${y}`, d === "h" ? `${x + 1},${y}` : `${x},${y + 1}`];
}

export function allGaps({ cols, rows }: Size): Gap[] {
  const out: Gap[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c + 1 < cols; c++) out.push(`h:${c}:${r}`);
    if (r + 1 < rows) for (let c = 0; c < cols; c++) out.push(`v:${c}:${r}`);
  }
  return out;
}

/** Near-zero resistance, so that a short circuit gives a huge current instead of a broken sum. */
const TINY = 1e-6;
/** A voltmeter lets almost nothing through. */
const VOLTMETER = 1e7;
/** More than this through a cell is a short circuit. */
export const SHORT_AMPS = 15;

export interface Solved {
  /** Current through each part, from its first post (left or top) to its second. */
  amps: Record<Gap, number>;
  /** Voltage of the first post above the second. */
  volts: Record<Gap, number>;
}

/** Null for a part that carries nothing: an open key, a burnt-out lamp, a strip of rubber. */
function model(p: Part): { ohms: number; emf: number } | null {
  if (p.dead) return null;
  switch (p.kind) {
    case "insulator":
      return null;
    case "key":
      return p.closed ? { ohms: TINY, emf: 0 } : null;
    case "cell":
      return { ohms: TINY, emf: (p.flip ? -1 : 1) * (p.volts ?? 1.5) };
    case "voltmeter":
      return { ohms: VOLTMETER, emf: 0 };
    case "bulb":
    case "resistor":
    case "rheostat":
      return { ohms: Math.max(p.ohms ?? 0, TINY), emf: 0 };
    default:
      return { ohms: TINY, emf: 0 };
  }
}

export function solve(board: Board): Solved {
  const amps: Record<Gap, number> = {};
  const volts: Record<Gap, number> = {};
  const live: { gap: Gap; a: string; b: string; ohms: number; emf: number }[] = [];
  for (const [gap, part] of Object.entries(board)) {
    amps[gap] = 0;
    volts[gap] = 0;
    const m = model(part);
    const [a, b] = ends(gap);
    if (m) live.push({ gap, a, b, ...m });
  }

  // Each separate island of parts gets one post fixed at 0 V.
  const root = new Map<string, string>();
  const find = (p: string): string => (root.get(p) === p ? p : find(root.get(p)!));
  for (const e of live) for (const p of [e.a, e.b]) if (!root.has(p)) root.set(p, p);
  for (const e of live) root.set(find(e.a), find(e.b));
  const col = new Map<string, number>();
  for (const p of root.keys()) if (find(p) !== p) col.set(p, col.size);

  const branches = live.filter((e) => e.ohms < 1e-3);
  const n = col.size + branches.length;
  const m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  const add = (r: number | undefined, c: number | undefined, v: number) => {
    if (r !== undefined && c !== undefined) m[r][c] += v;
  };
  for (const e of live) {
    const [ia, ib] = [col.get(e.a), col.get(e.b)];
    if (e.ohms < 1e-3) continue;
    add(ia, ia, 1 / e.ohms);
    add(ib, ib, 1 / e.ohms);
    add(ia, ib, -1 / e.ohms);
    add(ib, ia, -1 / e.ohms);
  }
  branches.forEach((e, i) => {
    const k = col.size + i;
    const [ia, ib] = [col.get(e.a), col.get(e.b)];
    add(ia, k, 1);
    add(ib, k, -1);
    // Va - Vb = R i - emf: a cell lifts the voltage from its first post to its second.
    add(k, ia, 1);
    add(k, ib, -1);
    m[k][k] = -e.ohms;
    m[k][n] = -e.emf;
  });

  // Gaussian elimination, largest pivot first.
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    if (Math.abs(m[p][i]) < 1e-12) continue;
    [m[i], m[p]] = [m[p], m[i]];
    for (let r = 0; r < n; r++) {
      if (r === i || m[r][i] === 0) continue;
      const f = m[r][i] / m[i][i];
      for (let c = i; c <= n; c++) m[r][c] -= f * m[i][c];
    }
  }
  const x = m.map((row, i) => (Math.abs(row[i]) < 1e-12 ? 0 : row[n] / row[i]));
  const v = (p: string) => (col.has(p) ? x[col.get(p)!] : 0);
  const tidy = (q: number) => (Math.abs(q) < 1e-9 ? 0 : q);
  for (const e of live) {
    volts[e.gap] = tidy(v(e.a) - v(e.b));
    const k = branches.indexOf(e);
    amps[e.gap] = tidy(k >= 0 ? x[col.size + k] : (v(e.a) - v(e.b)) / e.ohms);
  }
  return { amps, volts };
}

/** How brightly a lamp glows: 0 is dark, 1 is what it was made for. */
export function glow(p: Part, amps: number) {
  if (p.dead || !p.amps) return 0;
  const power = (amps / p.amps) ** 2;
  return power < 0.01 ? 0 : Math.min(1.25, power ** 0.6);
}

export type Burn = { gap: Gap; why: "bulb" | "fuse" | "short" };

/** The first thing to give way, if the current is too much for something on the board. */
export function burn(board: Board, s: Solved): Burn | null {
  const at = Object.entries(board);
  const I = (g: Gap) => Math.abs(s.amps[g] ?? 0);
  const fuse = at.find(([g, p]) => p.kind === "fuse" && !p.dead && I(g) > (p.amps ?? 5) * 1.001);
  if (fuse) return { gap: fuse[0], why: "fuse" };
  if (at.some(([g, p]) => p.kind === "cell" && I(g) > SHORT_AMPS)) {
    const hot = at.filter(([g]) => I(g) > SHORT_AMPS);
    const pick = hot.find(([, p]) => p.kind === "key") ?? hot.find(([, p]) => p.kind === "wire" && !p.fixed) ?? hot.find(([, p]) => p.kind === "cell")!;
    return { gap: pick[0], why: "short" };
  }
  const bulb = at.filter(([g, p]) => p.kind === "bulb" && !p.dead && p.amps && I(g) > p.amps * 1.5).sort((a, b) => I(b[0]) - I(a[0]))[0];
  return bulb ? { gap: bulb[0], why: "bulb" } : null;
}

/** Posts touched by only one part: where a path stops dead. */
export function looseEnds(board: Board): string[] {
  const n = new Map<string, number>();
  for (const g of Object.keys(board)) for (const p of ends(g)) n.set(p, (n.get(p) ?? 0) + 1);
  return [...n].filter(([, k]) => k === 1).map(([p]) => p);
}
