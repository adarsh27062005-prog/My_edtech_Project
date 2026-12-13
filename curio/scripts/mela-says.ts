/**
 * Everything Bua says about a try, for the voice generator: the written replies to wrong answers,
 * and what the bench itself says after each one-step mistake on each circuit (a part left out,
 * turned round or put in a neighbouring gap). Rarer mistakes are still explained on screen.
 */
import { burn, solve, type Board, type Gap } from "../src/workshop/circuit";
import { burnText, judge, plain, show, wireOhms, wireText } from "../src/workshop/check";
import { countSay, SAYS, type Drawn } from "../src/workshop/drawing";
import type { Beat, BuildBeat, Job, Question } from "../src/workshop/types";

const asked = (q: Question) => [q.wrong, ...q.fields.flatMap((f) => (f.mistakes ?? []).map((m) => m.say))];

const gapsOf = (cols: number, rows: number): Gap[] => {
  const out: string[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c < cols - 1) out.push(`h:${c}:${r}`);
    if (r < rows - 1) out.push(`v:${c}:${r}`);
  }
  return out as Gap[];
};

/** What the bench says when the key goes in on each near miss. */
function tries(b: BuildBeat): string[] {
  const says = new Set<string>();
  const run = (board: Board) => {
    const on = Object.fromEntries(Object.entries(board).map(([g, p]) => [g, p.kind === "key" ? { ...p, closed: true } : p]));
    const s = solve(on);
    const hot = burn(on, s);
    if (hot) says.add(burnText(on, s, hot));
    else {
      const v = judge(on, s, b.goal);
      if (!v.ok && v.say) says.add(v.say);
    }
  };
  const right: Board = { ...b.board };
  for (const [g, i] of b.answer.place ?? []) right[g] = { ...b.tray[i].part, from: i };
  for (const g of b.answer.turn ?? []) right[g] = { ...right[g], flip: !right[g].flip };
  run(b.board);
  if (b.answer.set) run(right); // the rheostat as it comes out of the tin
  if (b.answer.set) right[b.answer.set[0]] = { ...right[b.answer.set[0]], ohms: b.answer.set[1] };
  const loose = Object.keys(right).filter((g) => !right[g].fixed) as Gap[];
  const free = gapsOf(b.size.cols, b.size.rows).filter((g) => !right[g]);
  for (const g of loose) {
    const rest: Board = Object.fromEntries(Object.entries(right).filter(([k]) => k !== g));
    run(rest);
    if (right[g].kind === "cell") run({ ...right, [g]: { ...right[g], flip: !right[g].flip } });
    for (const to of free) run({ ...rest, [to]: right[g] });
  }
  // One strip too many is the usual way to make a short circuit.
  const strip = b.tray.findIndex((t) => t.part.kind === "wire");
  if (strip >= 0) for (const g of free) run({ ...right, [g]: { ...b.tray[strip].part, from: strip } });
  return [...says];
}

function beatSays(b: Beat): string[] {
  switch (b.kind) {
    case "number":
      return asked(b);
    case "ohm": {
      const R = plain(b.ohms);
      return [
        ...asked(b.ratio),
        ...asked(b.predict),
        ...[1, 2, 3].map((n) => `${show((n * b.cellVolts) / b.ohms)} A, ${show(n * b.cellVolts)} V. Written down.`),
        "Three readings. Look at the graph: do the points make any shape?",
        "You have that reading already. Try another number of cells.",
        `Always ${R}. That number belongs to the wire: its resistance, R = ${R} Ω. This is Ohm's law: V = I × R.`,
      ];
    }
    case "build":
      return [...(b.first ? [...asked(b.first), "Good. Now make the bench agree with you."] : []), ...tries(b)];
    case "wire":
      return b.dials
        .reduce<number[][]>((all, d) => all.flatMap((p) => d.options.map((_, i) => [...p, i])), [[]])
        .filter((p) => Math.abs(wireOhms(b, p) - b.goal) >= b.goal * 0.005)
        .map((p) => wireText(b, p));
    case "match":
      return [...b.wrong, ...b.slots.map((s) => s.why), "First choose a material on the left."];
    case "probe":
      return [
        "Put the voltmeter across a lamp first.",
        ...Array.from({ length: b.lamps }, (_, i) => i).flatMap((i) =>
          i === b.dead
            ? [`Lamp ${i + 1}: ${b.volts} V!`]
            : [`Lamp ${i + 1}: 0 V.`, `You changed lamp ${i + 1}, and nothing happened. It read 0 V, so it was a good one all along. That's a spare wasted.`],
        ),
      ];
    case "draw":
      return [
        ...Object.values(SAYS),
        ...(Object.entries(b.spec.parts) as [Drawn, number][]).flatMap(([k, n]) => Array.from({ length: n + 2 }, (_, have) => have).filter((have) => have !== n).map((have) => countSay(k, n, have))),
        ...b.tools.filter((t) => t !== "wire" && !b.spec.parts[t]).map((t) => countSay(t, 0, 1)),
      ];
    default:
      return [];
  }
}

export function corrections(job: Job): string[] {
  const all = job.stalls.flatMap((s) => s.beats.flatMap(beatSays));
  all.push(
    "Key out before you touch. I pulled it for you this time.",
    "First say what you think will happen. Then the key goes in.",
    "It's lit, and the key isn't even in. The charge has found a way round the key.",
    "Here’s another lamp. Before the next try, what will you change?",
  );
  return [...new Set(all.filter(Boolean))];
}
