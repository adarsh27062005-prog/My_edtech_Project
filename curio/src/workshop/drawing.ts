/**
 * Marks a circuit diagram the student has drawn. Nothing is compared with a picture: the drawing
 * is solved like any other circuit, with every resistor and bulb at the same value, so any
 * correct layout passes and a wrong one is told what its own circuit would do.
 */
import { burn, ends, looseEnds, solve, type Board, type Gap, type Part, type PartKind } from "./circuit";

export type Drawn = "wire" | "cell" | "key" | "resistor" | "bulb" | "ammeter" | "voltmeter" | "fuse";

export interface DrawSpec {
  /** How many of each symbol. Wires are free. */
  parts: Partial<Record<Exclude<Drawn, "wire">, number>>;
  /** How the resistors (or bulbs) are joined. "mixed": two side by side, in line with a third. */
  joined: "one" | "series" | "parallel" | "mixed";
  /** What the voltmeter is across: one resistor or bulb, or all of them. */
  volts?: "one" | "all";
}

export const NAMES: Record<Drawn, string> = { wire: "wire", cell: "cell", key: "key", resistor: "resistor", bulb: "bulb", ammeter: "ammeter", voltmeter: "voltmeter", fuse: "fuse" };

const OHMS = 10;
export function drawnPart(kind: Drawn): Part {
  switch (kind) {
    case "cell":
      return { kind, name: "cell", volts: 1.5 };
    case "key":
      return { kind, name: "key", closed: true };
    case "resistor":
    case "bulb":
      return { kind, name: kind, ohms: OHMS };
    case "fuse":
      return { kind, name: "fuse", amps: 99 };
    default:
      return { kind, name: kind };
  }
}

/** Everything the marker can say about a drawing that isn't right yet. */
export const SAYS = {
  short: "The current has an empty wire to run round: a short circuit. Every way from one end of the cells to the other must pass through a resistor or a bulb.",
  dead: "Nothing would flow in this one. Start at a cell and follow the line with your finger: it must come back to the cell with no gaps.",
  cells: "Your cells are facing each other. Draw them the same way round: the long line of one next to the short line of the next.",
  key: "Take the key out and the current still flows. The key must stand in the one path that all the current uses.",
  loose: "A line stops in the middle of nowhere. Join it up, or rub it out.",
  ammeter: "The ammeter isn't in the main path. All the current has to go through it, so put it in series, next to the cells.",
  voltIn: "The voltmeter is standing in the path, and it lets almost nothing through. It goes across: a side road joined to the two ends.",
  voltOne: "The voltmeter isn't across the right thing. Its two wires should meet the circuit at the two ends of one resistor or bulb.",
  voltAll: "The voltmeter should be across all of them together: one wire before the first, the other after the last.",
  series: "These aren't in series yet. In series there is only one path, and it goes through them one after another.",
  parallel: "These aren't in parallel yet. Each one should have its own branch, joined to the same two points.",
  mixed: "Two of them should be side by side, joined to the same two points. The third stands in the main path, so all the current goes through it.",
} as const;
export const countSay = (kind: Drawn, want: number, have: number) =>
  have < want
    ? `You need ${want} ${NAMES[kind]}${want > 1 ? "s" : ""}. There ${have === 1 ? "is" : "are"} ${have === 0 ? "none" : have} so far.`
    : `There ${have === 1 ? "is" : "are"} ${have} ${NAMES[kind]}${have > 1 ? "s" : ""} here, and the question asks for ${want === 0 ? "none" : want}.`;

export type DrawVerdict = { ok: true } | { ok: false; say: string; look?: string[] };

const near = (a: number, b: number) => Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b));

export function judgeDrawing(board: Board, spec: DrawSpec): DrawVerdict {
  const at = (k: PartKind) => Object.keys(board).filter((g) => board[g].kind === k) as Gap[];
  const no = (say: string, look?: string[]): DrawVerdict => ({ ok: false, say, look });
  for (const k of ["cell", "key", "resistor", "bulb", "ammeter", "voltmeter", "fuse"] as const) {
    const want = spec.parts[k] ?? 0;
    const have = at(k).length;
    if (have !== want) return no(countSay(k, want, have));
  }
  const loose = looseEnds(board);
  if (loose.length) return no(SAYS.loose, loose);

  const s = solve(board);
  const I = (g: Gap) => Math.abs(s.amps[g] ?? 0);
  const V = (g: Gap) => Math.abs(s.volts[g] ?? 0);
  if (burn(board, s)?.why === "short") return no(SAYS.short);
  const loads = [...at("resistor"), ...at("bulb")];
  const volt = at("voltmeter")[0];
  // A voltmeter left in the main path drinks all the voltage and passes next to nothing.
  if (loads.every((g) => I(g) < 1e-4)) {
    if (volt) {
      const without = { ...board, [volt]: drawnPart("wire") };
      if (loads.some((g) => Math.abs(solve(without).amps[g] ?? 0) > 1e-4)) return no(SAYS.voltIn);
    }
    // Cells facing each other cancel out: turn one round, and does it come alive?
    for (const c of at("cell")) {
      const turned = solve({ ...board, [c]: { ...board[c], flip: !board[c].flip } });
      if (loads.some((g) => Math.abs(turned.amps[g] ?? 0) > 1e-4)) return no(SAYS.cells);
    }
    return no(SAYS.dead);
  }
  const E = 1.5 * (spec.parts.cell ?? 1);
  // Cells side by side or facing each other give less than their volts added up.
  const push = Math.max(...cellRun(board, s.volts));
  if (!near(push, E)) return no(SAYS.cells);
  const total = { one: E / OHMS, series: E / (OHMS * loads.length), parallel: (E / OHMS) * loads.length, mixed: E / (1.5 * OHMS) }[spec.joined];
  const joinedOk =
    spec.joined === "mixed"
      ? loads.map(I).sort((a, b) => a - b).every((i, k) => near(i, k < 2 ? total / 2 : total))
      : loads.every((g) => near(I(g), spec.joined === "parallel" ? E / OHMS : total));
  if (!joinedOk) return no(spec.joined === "parallel" ? SAYS.parallel : spec.joined === "mixed" ? SAYS.mixed : spec.joined === "series" ? SAYS.series : SAYS.dead);
  for (const g of at("ammeter")) if (!near(I(g), total)) return no(SAYS.ammeter);
  for (const k of at("key")) {
    const open = { ...board, [k]: { ...board[k], closed: false } };
    const after = solve(open);
    if (loads.some((g) => Math.abs(after.amps[g] ?? 0) > 1e-4)) return no(SAYS.key);
  }
  if (volt && spec.volts === "all" && !near(V(volt), E)) return no(SAYS.voltAll);
  if (volt && spec.volts === "one" && !loads.some((g) => sameEnds(board, g, volt))) return no(SAYS.voltOne);
  return { ok: true };
}

/** The voltage between every pair of posts the cells touch: the largest is the battery's. */
function cellRun(board: Board, volts: Record<Gap, number>): number[] {
  const cells = Object.keys(board).filter((g) => board[g].kind === "cell");
  // Posts joined by anything with no resistance but a cell are one point.
  const root = new Map<string, string>();
  const find = (p: string): string => (root.get(p) === p || !root.has(p) ? p : find(root.get(p)!));
  const point = (p: string) => {
    if (!root.has(p)) root.set(p, p);
    return find(p);
  };
  for (const [g, p] of Object.entries(board))
    if (p.kind === "wire" || p.kind === "ammeter" || p.kind === "key" || p.kind === "fuse") {
      const [a, b] = ends(g).map(point);
      root.set(a, b);
    }
  const level = new Map<string, number>();
  const start = point(ends(cells[0])[0]);
  level.set(start, 0);
  for (let n = 0; n <= cells.length; n++)
    for (const g of cells) {
      const [a, b] = ends(g).map(point);
      if (level.has(a) && !level.has(b)) level.set(b, level.get(a)! - volts[g]);
      else if (level.has(b) && !level.has(a)) level.set(a, level.get(b)! + volts[g]);
    }
  const v = [...level.values()];
  return [Math.max(...v) - Math.min(...v)];
}

/** Do two parts join the same two points, whatever the wires between look like? */
function sameEnds(board: Board, a: Gap, b: Gap): boolean {
  const root = new Map<string, string>();
  const find = (p: string): string => {
    if (!root.has(p)) root.set(p, p);
    return root.get(p) === p ? p : find(root.get(p)!);
  };
  for (const [g, p] of Object.entries(board)) if (p.kind === "wire") root.set(find(ends(g)[0]), find(ends(g)[1]));
  const key = (g: Gap) => ends(g).map(find).sort().join("|");
  return key(a) === key(b);
}

/** Builds a board from a short list, e.g. d({ "h:0:0": "cell" }). */
export const drawn = (parts: Record<Gap, Drawn | "cell-flip">): Board =>
  Object.fromEntries(Object.entries(parts).filter(([, k]) => k).map(([g, k]) => [g, k === "cell-flip" ? { ...drawnPart("cell"), flip: true } : drawnPart(k)]));
