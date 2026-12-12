/** Judges for the Workshop: does the circuit do its job, and if not, what is wrong with it? */
import { burn, ends, glow, looseEnds, solve, type Board, type Burn, type Gap, type Part, type Solved } from "./circuit";
import type { Field, Goal } from "./types";

export interface Verdict {
  ok: boolean;
  say: string;
  /** Posts to ring on the board. */
  look?: string[];
}

const near = (a: number, b: number, tol = 0.005) => Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * tol);

/** "0.60": two decimals, the way the meters show it. */
export const show = (n: number) => Math.abs(n).toFixed(2);
/** "0.6": no padding, for sentences. */
export const plain = (n: number) => String(Number(Math.abs(n).toFixed(2)));

export const findTag = (b: Board, tag: string): Gap | undefined => Object.keys(b).find((g) => b[g].tag === tag);

const edit = (b: Board, f: (p: Part, g: Gap) => Part): Board => Object.fromEntries(Object.entries(b).map(([g, p]) => [g, f(p, g)]));
const meters = (b: Board, kind: "ammeter" | "voltmeter") => Object.keys(b).filter((g) => b[g].kind === kind);

/** The loose strip that lets charge skip this part, if taking it off would cure a short circuit. */
export function shortcut(b: Board, at: Gap): Gap | undefined {
  return Object.keys(b).find((g) => {
    if (b[g].kind !== "wire" || b[g].fixed) return false;
    const without = edit(b, (p, k) => (k === g ? { ...p, dead: true } : p));
    const s = solve(without);
    return !burn(without, s) && Math.abs(s.amps[at] ?? 0) > 1e-3;
  });
}

/** For the tick list: is each thing right yet, whatever the key is doing? */
export function tick(b: Board, at: Gap, test: "path" | "cells" | "lit"): boolean {
  if (test === "cells") return new Set(Object.values(b).filter((p) => p.kind === "cell").map((p) => !!p.flip)).size === 1;
  if (test === "lit") return glow(b[at], solve(b).amps[at] ?? 0) >= 0.75;
  // One cell alone pushes charge through the lamp: the path is whole.
  let first = true;
  const one = edit(b, (p) => {
    if (p.kind === "key") return { ...p, closed: true };
    if (p.kind !== "cell") return p;
    if (!first) return { ...p, kind: "wire" };
    first = false;
    return p;
  });
  return Math.abs(solve(one).amps[at] ?? 0) > 1e-3 && !burn(one, solve(one));
}

/** Why does nothing (or not enough) flow through this part? Tries one repair at a time and sees which one helps. */
export function whyDark(b: Board, at: Gap): Verdict {
  const no = (say: string, look?: string[]): Verdict => ({ ok: false, say, look });
  const flows = (v: Board) => Math.abs(solve(v).amps[at] ?? 0) > 1e-3;
  const dead = Object.keys(b).find((g) => b[g].dead);
  if (dead && flows(edit(b, (p) => ({ ...p, dead: false })))) return no(`The ${b[dead].name} has burnt out, so the path is broken there. Swap it for a new one.`, ends(dead));
  if (!Object.values(b).some((p) => p.kind === "cell")) return no("There's no cell on the board, so nothing is pushing the charge along.");
  if (flows(edit(b, (p) => (p.kind === "key" ? { ...p, closed: true } : p)))) return no("The key is out, and that breaks the path. Put it in.");
  const strip = Object.keys(b).find((g) => b[g].kind === "insulator");
  if (strip && flows(edit(b, (p) => (p.kind === "insulator" ? { ...p, kind: "wire" } : p))))
    return no(`The path goes through the ${b[strip].name}, and charge can't get through that. It's an insulator.`, ends(strip));
  const cells = Object.keys(b).filter((g) => b[g].kind === "cell");
  for (const c of cells) {
    const turned = edit(b, (p, g) => (g === c ? { ...p, flip: !p.flip } : p));
    if (!flows(turned)) continue;
    // Turning the cell would only uncover a short circuit: deal with the shortcut first.
    const cut = burn(turned, solve(turned)) && shortcut(turned, at);
    if (cut) return no(`Two things to mend. This ${b[cut].name} is a shortcut: charge would slip through it and miss the lamp, so take it off. Then look at the cells. Their + ends face each other.`, ends(cut));
    return no("The path is whole, but the cells are pushing against each other. Their + ends face each other, so nothing moves. Tap one cell and turn it round.");
  }
  const volt = meters(b, "voltmeter").find((v) => flows(edit(b, (p, g) => (g === v ? { ...p, kind: "wire" } : p))));
  if (volt) return no("The voltmeter is standing in the main path. It lets almost no charge through, so everything stops. A voltmeter goes across a part, not in line with it.", ends(volt));
  const [x, y] = ends(at);
  const bypass = Object.keys(b).some((g) => g !== at && Math.abs(solve(b).amps[g] ?? 0) > 1e-3 && [x, y].some((p) => ends(g).includes(p)));
  if (bypass) return no("Charge is flowing, but it takes an easier road round this part and skips it.", [x, y]);
  return no("The path is broken somewhere, so no charge flows at all. Trace it with your finger from the + end, all the way round to the −.", looseEnds(b));
}

export function judge(b: Board, s: Solved, goal: Goal): Verdict {
  const no = (say: string, look?: string[]): Verdict => ({ ok: false, say, look });
  const at = findTag(b, goal.of);
  if (!at) return no("The lamp isn't on the board yet.");
  const I = Math.abs(s.amps[at]);
  const part = b[at];

  if (goal.kind === "lit") {
    const g = glow(part, I);
    if (I < 1e-3) return whyDark(b, at);
    if (g < 0.75) return no(`It glows, but only just: ${plain(I)} A, and this lamp is made for ${part.amps} A. It needs a bigger push.`);
    if (goal.switched) {
      if (!Object.values(b).some((p) => p.kind === "key")) return no("It's lit, but there's no key. How will they switch it off?");
      const off = solve(edit(b, (p) => (p.kind === "key" ? { ...p, closed: false } : p)));
      if (Math.abs(off.amps[at]) > 1e-3) return no("It's lit, but it stays lit with the key out. The key has to be in the same path as the lamp.");
    }
    return { ok: true, say: "" };
  }

  if (goal.kind === "amps") {
    if (I < 1e-3) return whyDark(b, at);
    if (near(I, goal.value)) return { ok: true, say: "" };
    return no(
      I < goal.value
        ? `${plain(I)} A. Too little. There's more resistance in the path than you need.`
        : `${plain(I)} A. Too much. The path needs more resistance to hold the current back.`,
    );
  }

  const [am, vm] = [meters(b, "ammeter"), meters(b, "voltmeter")];
  if (!am.length && !vm.length) return no("Neither meter is on the board yet.");
  if (I < 1e-3) return whyDark(b, at);
  if (!am.length) return no("Only the voltmeter is in. The ammeter is still on the tray.");
  if (!vm.length) return no("Only the ammeter is in. The voltmeter is still on the tray.");
  if (!am.some((g) => near(Math.abs(s.amps[g]), I))) return no(`The ammeter isn't in the same path as the ${part.name}, so it can't count the charge going through it.`, ends(am[0]));
  const V = Math.abs(s.volts[at]);
  if (!vm.some((g) => near(Math.abs(s.volts[g]), V))) {
    const loose = looseEnds(b).filter((p) => ends(vm[0]).includes(p));
    return loose.length
      ? no("The voltmeter isn't joined on at both ends. It compares two points, so it needs a wire to each.", loose)
      : no(`The voltmeter reads ${show(s.volts[vm[0]])} V, because it isn't across the ${part.name}. Join it to both ends of the wire.`, ends(vm[0]));
  }
  return { ok: true, say: "" };
}

export function burnText(b: Board, s: Solved, at: Burn): string {
  const p = b[at.gap];
  const I = Math.abs(s.amps[at.gap]);
  if (at.why === "bulb") return `Pop! ${plain(I)} A went through a lamp made for ${p.amps} A. Too much current, and the filament melts.`;
  if (at.why === "fuse") return `The fuse melted: ${plain(I)} A through a ${p.amps} A fuse. That's its job. It broke the path before anything else burnt.`;
  const hot = Object.keys(b).filter((g) => Math.abs(s.amps[g]) > 15);
  return hot.some((g) => b[g].kind === "ammeter")
    ? "Short circuit! An ammeter is almost a plain wire, so the charge rushed through it with nothing to hold it back. An ammeter goes in line, never across."
    : "Short circuit! The charge found a way round with almost no resistance, so the current shot up. Give it something to push through.";
}

/** "1.2", "1,200", "3/5", "1.2 A": whatever a student is likely to type. Null if it isn't a number. */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(/,/g, "").replace(/[−–]/g, "-").replace(/\s*[A-Za-zΩ₹°]+\s*$/, "");
  const f = t.match(/^(-?\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/);
  if (f) return Number(f[2]) ? Number(f[1]) / Number(f[2]) : null;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}

export function checkField(f: Field, n: number, wrong: string): Verdict {
  if (near(n, f.value)) return { ok: true, say: "" };
  return { ok: false, say: f.mistakes?.find((m) => near(n, m.value))?.say ?? wrong };
}
