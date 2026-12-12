/**
 * Tests the Workshop's physics on circuits with known answers, then plays every puzzle in the job:
 * the right answer, and the wrong ones a student is likely to try. Run: npx jiti scripts/check-workshop.ts
 */
import { allGaps, burn, solve, type Board, type Gap, type Part } from "../src/workshop/circuit";
import { burnText, checkField, findTag, judge, parseNumber } from "../src/workshop/check";
import { bench01, ohmBoard } from "../src/workshop/jobs/bench01";
import type { BuildBeat, Question } from "../src/workshop/types";

let fails = 0;
let n = 0;
const ok = (what: string, cond: boolean, got?: unknown) => {
  n++;
  if (cond) return;
  fails++;
  console.log("FAIL", what, got ?? "");
};
const close = (a: number, b: number) => Math.abs(Math.abs(a) - b) < 1e-3;

const W: Part = { kind: "wire", name: "wire" };
const R = (ohms: number): Part => ({ kind: "resistor", name: "R", ohms });
const C = (volts: number, flip = false): Part => ({ kind: "cell", name: "cell", volts, flip });
const A: Part = { kind: "ammeter", name: "ammeter" };

// Series 2, 4, 6 ohm on 12 V: 1 A everywhere; 2, 4 and 6 V.
{
  const s = solve({ "h:0:0": R(2), "h:1:0": R(4), "h:2:0": R(6), "v:0:0": A, "v:3:0": W, "h:0:1": C(12), "h:1:1": W, "h:2:1": W });
  for (const g of ["h:0:0", "h:1:0", "h:2:0", "v:0:0", "v:3:0", "h:0:1"]) ok(`series current ${g}`, close(s.amps[g], 1), s.amps[g]);
  ok("series volts", close(s.volts["h:0:0"], 2) && close(s.volts["h:1:0"], 4) && close(s.volts["h:2:0"], 6), s.volts);
}
// Parallel 4, 6, 12 ohm on 12 V: 3 + 2 + 1 = 6 A.
{
  const s = solve({ "v:0:0": C(12), "h:0:0": A, "h:1:0": W, "h:2:0": W, "h:0:1": W, "h:1:1": W, "h:2:1": W, "v:1:0": R(4), "v:2:0": R(6), "v:3:0": R(12) });
  ok("parallel", close(s.amps["v:1:0"], 3) && close(s.amps["v:2:0"], 2) && close(s.amps["v:3:0"], 1) && close(s.amps["h:0:0"], 6), s.amps);
}
// Two 4 ohm in parallel, then one in series: 6 ohm. On 12 V that is 2 A.
{
  const s = solve({ "v:0:0": C(12), "h:0:0": R(4), "h:1:0": W, "h:0:1": W, "h:1:1": W, "v:1:0": R(4), "v:2:0": R(4) });
  ok("mixed", close(s.amps["v:0:0"], 2) && close(s.amps["v:1:0"], 1), s.amps);
}
// Opposed cells cancel; unequal ones leave the difference; a loose part carries nothing.
{
  const loop = (a: Part, b: Part): Board => ({ "h:0:0": a, "h:1:0": b, "v:2:0": W, "h:1:1": R(5), "h:0:1": W, "v:0:0": W });
  ok("opposed", close(solve(loop(C(1.5), C(1.5, true))).amps["h:1:1"], 0));
  ok("helping", close(solve(loop(C(1.5), C(1.5))).amps["h:1:1"], 0.6));
  ok("difference", close(solve(loop(C(6), C(1.5, true))).amps["h:1:1"], 0.9));
  const s = solve({ ...loop(C(3), W), "h:3:2": W, "h:4:2": R(2) });
  ok("loose part carries nothing", close(s.amps["h:3:2"], 0) && close(s.amps["h:1:1"], 0.6), s.amps);
}
// Current leaves the + end: a cell at the top with + on the right drives current left to right.
ok("direction", solve({ "h:0:0": C(3), "v:1:0": R(3), "h:0:1": W, "v:0:0": W }).amps["h:0:0"] > 0.99);
// A dead short is huge but finite; parallel wires share without breaking the sum.
{
  const b: Board = { "h:0:0": C(1.5), "v:1:0": W, "h:0:1": W, "v:0:0": W };
  const s = solve(b);
  ok("short", Math.abs(s.amps["h:0:0"]) > 1000 && burn(b, s)?.why === "short", s.amps);
  const t = solve({ "h:0:0": C(3), "v:1:0": W, "h:1:0": W, "v:2:0": W, "h:1:1": W, "h:0:1": R(3), "v:0:0": W });
  ok("wires in parallel share", close(t.amps["v:1:0"], 0.75) && close(t.amps["v:2:0"], 0.25), t.amps);
}
// 7 A melts a 5 A fuse and not a 10 A one.
for (const [amps, melts] of [
  [5, true],
  [10, false],
] as const) {
  const b: Board = { "h:0:0": C(14), "v:1:0": { kind: "fuse", name: "fuse", amps }, "h:0:1": R(2), "v:0:0": W };
  ok(`fuse ${amps}`, (burn(b, solve(b))?.why === "fuse") === melts);
}

// ---- The job ----
const keyIn = (b: Board): Board => Object.fromEntries(Object.entries(b).map(([g, p]) => [g, p.kind === "key" ? { ...p, closed: true } : p]));
const setUp = (b: BuildBeat, a: BuildBeat["answer"]): Board => {
  const board: Board = { ...b.board };
  for (const [g, slot] of a.place ?? []) {
    ok(`${b.id}: ${g} is free`, !board[g]);
    board[g] = { ...b.tray[slot].part, from: slot };
  }
  for (const g of a.turn ?? []) board[g] = { ...board[g], flip: !board[g].flip };
  if (a.set) board[a.set[0]] = { ...board[a.set[0]], ohms: a.set[1] };
  return board;
};
/** Key in: what burns, or what the judge says. */
const play = (b: BuildBeat, a: BuildBeat["answer"]) => {
  const board = keyIn(setUp(b, a));
  const s = solve(board);
  const hot = burn(board, s);
  return hot ? { ok: false, say: burnText(board, s, hot) } : judge(board, s, b.goal);
};
const question = (id: string, q: Question) => {
  for (const f of q.fields) {
    ok(`${id} ${f.label}`, checkField(f, f.value, q.wrong).ok);
    for (const m of f.mistakes ?? []) ok(`${id} mistake ${m.value}`, checkField(f, m.value, q.wrong).say === m.say, checkField(f, m.value, q.wrong));
    ok(`${id} working shows ${f.value}`, q.working.some((w) => w.includes(String(f.value))));
  }
};

const ids = new Set<string>();
const builds: Record<string, BuildBeat> = {};
let sums = 0;
for (const stall of bench01.stalls)
  for (const b of stall.beats) {
    if (b.kind === "say") continue;
    ok(`${b.id} is unique`, !ids.has(b.id));
    ids.add(b.id);
    ok(`${b.id} has help`, b.hints.length === 2 && b.show.length >= 3);
    // Sums written out in "Show me how" must be right.
    for (const line of b.show)
      for (const m of line.matchAll(/`([^`]*)`/g)) {
        const t = m[1].replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/(\d)\s*(V|A|C|J|s|Ω)(?![a-z])/g, "$1");
        const sides = t.split("=").map((x) => x.trim()).filter((x) => /^[\d.\s+\-*/]+$/.test(x));
        if (sides.length < 2) continue;
        sums++;
        const vals = sides.map((x) => Number(new Function(`return ${x}`)()));
        ok(`${b.id}: ${m[1]}`, vals.every((v) => Math.abs(v - vals[0]) < 1e-6), vals);
      }
    if (b.kind === "number") question(b.id, b);
    if (b.kind === "choice") ok(`${b.id} has one right option`, b.options.filter((o) => o.right).length === 1);
    if (b.kind === "ohm") {
      question(b.id, b.ratio);
      question(b.id, b.predict);
      for (const k of [1, 2, 3, 4]) {
        const s = solve(keyIn(ohmBoard(k)));
        ok(`ohm ${k} cells`, close(s.amps["h:1:1"], (k * b.cellVolts) / b.ohms) && close(s.volts["h:2:0"], k * b.cellVolts), [s.amps["h:1:1"], s.volts["h:2:0"]]);
      }
    }
    if (b.kind === "build") {
      builds[b.id] = b;
      const gaps = new Set(allGaps(b.size));
      for (const g of [...Object.keys(b.board), ...(b.answer.place ?? []).map(([x]) => x)]) ok(`${b.id}: ${g} is on the board`, gaps.has(g));
      ok(`${b.id}: goal's part exists`, !!findTag(b.board, b.goal.of));
      ok(`${b.id}: not already done`, !play(b, {}).ok);
      const r = play(b, b.answer);
      ok(`${b.id}: the answer works`, r.ok, r);
      if (b.first) question(b.id, b.first);
    }
  }
ok("sums were read", sums >= 12, sums);

const says = (id: string, a: BuildBeat["answer"], want: RegExp) => {
  const r = play(builds[id], a);
  ok(`${id} ${JSON.stringify(a)}`, !r.ok && want.test(r.say), r);
};
const p = (...x: [Gap, number][]) => ({ place: x });
says("torch-fix", {}, /path is broken/);
says("torch-fix", { turn: ["h:1:0"] }, /path is broken/);
says("torch-fix", p(["h:2:0", 0]), /against each other/);
says("torch-fix", { ...p(["h:2:0", 1]), turn: ["h:1:0"] }, /rubber strip/);
says("torch-fix", { ...p(["h:2:0", 0], ["v:2:0", 0]), turn: ["h:1:0"] }, /Short circuit/);
says("lantern", p(["v:1:0", 0], ["v:1:1", 0]), /path is broken/);
says("lantern", p(["v:1:0", 0], ["v:1:1", 1], ["v:2:0", 1], ["v:2:1", 1]), /only just/);
says("lantern", p(["v:1:0", 0], ["v:1:1", 1], ["v:2:0", 0], ["v:2:1", 1]), /against each other/);
says("lantern", p(["v:1:0", 1], ["v:1:1", 1], ["v:2:0", 1], ["v:2:1", 1]), /no cell/);
says("meters", p(["h:0:1", 1]), /voltmeter is standing in the main path/);
says("meters", p(["h:0:1", 2], ["h:1:0", 0], ["v:1:0", 2], ["v:2:0", 2]), /ammeter is almost a plain wire/);
says("meters", p(["h:0:1", 0]), /still on the tray/);
says("meters", p(["h:0:1", 0], ["h:1:0", 1], ["v:1:0", 2]), /both ends/);
says("meters", p(["h:0:1", 0], ["h:0:0", 1], ["v:0:0", 2], ["v:1:0", 2]), /isn't across/);
says("dimmer", p(["h:1:0", 1]), /Pop/);
says("dimmer", p(["h:1:0", 0]), /Too little/);
says("dimmer", { ...p(["h:1:0", 0]), set: ["h:1:0", 5] }, /Too much/);
says("dimmer", {}, /path is broken/);

for (const [t, v] of [
  ["1.2", 1.2],
  ["1.2 A", 1.2],
  ["6/5", 1.2],
  ["180C", 180],
  [".5", 0.5],
  ["1,200", 1200],
  ["5 Ω", 5],
  ["", null],
  ["five", null],
] as const)
  ok(`parse "${t}"`, parseNumber(t) === v, parseNumber(t));

console.log(fails ? `${fails} of ${n} checks failed` : `All ${n} checks passed (${sums} sums read)`);
process.exit(fails ? 1 : 0);
