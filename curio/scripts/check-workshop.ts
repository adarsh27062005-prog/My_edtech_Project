/**
 * Tests the Workshop's physics on circuits with known answers, then plays every puzzle in the job:
 * the right answer, and the wrong ones a student is likely to try. Run: npx jiti scripts/check-workshop.ts
 */
import { allGaps, burn, solve, type Board, type Gap, type Part } from "../src/workshop/circuit";
import { burnText, checkField, findTag, judge, parseNumber, probeBoard, wireOhms } from "../src/workshop/check";
import { bench01, ohmBoard } from "../src/workshop/jobs/bench01";
import { drawn, judgeDrawing, SAYS, type DrawSpec } from "../src/workshop/drawing";
import { MIDNIGHT, minutesAt, MOST_LATE } from "../src/workshop/clock";
import { notes01 } from "../src/workshop/notes";
import type { BuildBeat, Question } from "../src/workshop/types";

let fails = 0;
let n = 0;
let sums = 0;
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
  for (const w of q.working) sumsIn(id, w);
  for (const f of q.fields) {
    ok(`${id} ${f.label}`, checkField(f, f.value, q.wrong).ok);
    for (const m of f.mistakes ?? []) ok(`${id} mistake ${m.value}`, checkField(f, m.value, q.wrong).say === m.say, checkField(f, m.value, q.wrong));
    ok(`${id} working shows ${f.value}`, q.working.some((w) => w.includes(String(f.value))));
    for (const m of f.mistakes ?? []) ok(`${id} ${f.label}: mistake ${m.value} isn't the answer`, m.value !== f.value);
  }
};

/** Every sum written out, "6 ÷ 5 = 1.2 A", must be right. */
function sumsIn(id: string, text: string) {
  // "12 ÷ 12 = 1 A, 12 ÷ 6 = 2 A" is two sums. "1540 W = 1.54 kW" is a change of unit, not a sum.
  const list = text.split(/,? and |, /);
  if (list.length > 1) return list.forEach((x) => sumsIn(id, x));
  if (/\d W = [\d.]+ kW$/.test(text)) return;
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const t = text
    .replace(/10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, e: string) => `10e${[...e].map((c) => (c === "⁻" ? "-" : SUP.indexOf(c))).join("")}/10`)
    .replace(/−/g, "-")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/^[^=:]*: /, "")
    .replace(/ in all| on the rheostat| rupees| metres|, which is .*$/g, "")
    .replace(/(\d)\s*(kW h|kW|Ω m|m²|V|A|C|J|s|W|Ω)(?![a-z])/g, "$1");
  const sides = t.split("=").map((x) => x.trim()).filter((x) => /^[\d.\s+\-*/()e]+$/.test(x) && /\d/.test(x));
  if (sides.length < 2) return;
  sums++;
  const vals = sides.map((x) => Number(new Function(`return ${x}`)()));
  ok(`${id}: ${text}`, vals.every((v) => Math.abs(v - vals[0]) <= 1e-6 * Math.max(Math.abs(v), Math.abs(vals[0]), 1e-9)), vals);
}

const ids = new Set<string>();
const builds: Record<string, BuildBeat> = {};
/** What the first lamp does after each step of a lesson: * lit, . dark, X something burns. */
const lessons: Record<string, string> = {};
for (const stall of bench01.stalls)
  for (const b of stall.beats) {
    if (b.kind === "say") continue;
    ok(`${b.id} is unique`, !ids.has(b.id));
    ids.add(b.id);
    if (b.kind === "lesson") {
      // Walk the lesson: every tap must make sense, and `l-*` states are compared below.
      let board: Board = { ...b.board };
      const run: string[] = [];
      for (const [i, st] of b.steps.entries()) {
        const at = `${b.id} step ${i + 1}`;
        for (const g of st.point ?? []) ok(`${at} points at a part`, !!board[g]);
        if (st.slide) board = { ...board, [st.slide.gap]: { ...board[st.slide.gap], ohms: st.slide.to } };
        if (st.tap) {
          const t = st.tap;
          const here = board[t.gap];
          ok(`${at} tap fits`, t.put ? !here : t.swap ? !!here : t.key ? here?.kind === "key" : t.turn ? here?.kind === "cell" : !!here);
          ok(`${at} label matches the key`, !t.key || /out/i.test(t.label) === !!here?.closed, t.label);
          if (!t.key) ok(`${at} key is out first`, !Object.values(board).some((p) => p.kind === "key" && p.closed));
          board = { ...board };
          if (t.put ?? t.swap) board[t.gap] = (t.put ?? t.swap)!;
          else if (t.off) delete board[t.gap];
          else board[t.gap] = t.key ? { ...here, closed: !here.closed } : { ...here, flip: !here.flip };
        }
        const s = solve(board);
        const hot = burn(board, s);
        const lamp = Object.keys(board).find((g) => board[g].kind === "bulb");
        run.push(hot ? "X" : lamp && Math.abs(s.amps[lamp]) > 1e-3 ? "*" : ".");
        if (hot && hot.why !== "short") board[hot.gap] = { ...board[hot.gap], dead: true };
        if (hot) for (const g of Object.keys(board)) if (board[g].kind === "key") board[g] = { ...board[g], closed: false };
      }
      lessons[b.id] = run.join("");
      for (const st of b.steps) if (st.write) sumsIn(b.id, st.write.replace(/^[^=]*[A-Za-zΩ₀-₉]\w* ?= ?(?=[\d(])/, "").replace(/^in \d+ s: |^\d+ C get /, ""));
      continue;
    }
    if (b.kind === "proof" || b.kind === "switch" || b.kind === "showdown") continue;
    ok(`${b.id} has help`, b.hints.length === 2 && b.show.length >= 3);
    // Sums written out in "Show me how" must be right.
    for (const line of b.show) for (const m of line.matchAll(/`([^`]*)`/g)) sumsIn(b.id, m[1]);
    if (b.kind === "number") question(b.id, b);
    if (b.kind === "wire") {
      ok(`${b.id}: the answer works`, close(wireOhms(b, b.answer), b.goal), wireOhms(b, b.answer));
      const all = b.dials.reduce<number[][]>((xs, d) => xs.flatMap((x) => d.options.map((_, i) => [...x, i])), [[]]);
      ok(`${b.id}: one way only`, all.filter((x) => close(wireOhms(b, x), b.goal)).length === 1);
      ok(`${b.id}: not already done`, !close(wireOhms(b, b.dials.map((d) => d.start)), b.goal));
      for (const r of b.replies ?? []) ok(`${b.id}: reply ${r.pick} gives its ohms`, r.say.startsWith(`${wireOhms(b, r.pick)} Ω`), wireOhms(b, r.pick));
    }
    if (b.kind === "match") {
      ok(`${b.id}: each thing has a place`, new Set(b.slots.map((s) => s.item)).size === b.items.length && b.slots.length === b.items.length && b.wrong.length === b.items.length);
    }
    if (b.kind === "probe") {
      for (let i = 0; i < b.lamps; i++) {
        const board = probeBoard(b, i, false);
        const s = solve(board);
        ok(`${b.id}: lamp ${i + 1} reads right`, Math.abs(Math.abs(s.volts[`h:${i}:0`]) - (i === b.dead ? b.volts : 0)) < 0.01, s.volts[`h:${i}:0`]);
      }
      const s = solve(probeBoard(b, null, true));
      ok(`${b.id}: mended line carries the right current`, close(s.amps["h:0:1"], b.volts / b.ohms / b.lamps), s.amps["h:0:1"]);
    }
    if (b.kind === "choice") ok(`${b.id} has one right option`, b.options.filter((o) => o.right).length === 1);
    if (b.kind === "draw") {
      const r = judgeDrawing(b.answer, b.spec);
      ok(`${b.id}: its answer passes`, r.ok, r);
      const spots = new Set(allGaps(b.size));
      ok(`${b.id}: its answer fits the paper`, Object.keys(b.answer).every((g) => spots.has(g)));
      // Leave out any one line and it must fail, with something to say.
      for (const g of Object.keys(b.answer)) {
        const less = Object.fromEntries(Object.entries(b.answer).filter(([k]) => k !== g));
        const v = judgeDrawing(less, b.spec);
        ok(`${b.id}: fails without ${g}`, !v.ok && v.say.length > 20);
      }
    }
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
      const tagged = (t: string) => !!findTag(b.board, t) || b.tray.some((x) => x.part.tag === t);
      ok(`${b.id}: goal's part exists`, tagged(b.goal.of) && (b.goal.kind !== "loads" || Object.keys(b.goal.want).every(tagged)));
      for (const [slot, item] of b.tray.entries()) ok(`${b.id}: enough ${item.part.name}`, (b.answer.place ?? []).filter(([, k]) => k === slot).length <= item.n);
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
says("torch-fix", { ...p(["h:2:0", 0], ["v:2:0", 0]), turn: ["h:1:0"] }, /Short circuit/);
// The founder's board, 12 December: both strips on and the cells still opposed. Name the shortcut too.
says("torch-fix", p(["h:2:0", 0], ["v:2:0", 0]), /shortcut.*cells/);
says("first-gap", {}, /path is broken/);
ok("lesson: circuit", lessons["l-circuit"] === "..**....." + "**", lessons["l-circuit"]);
ok("lesson: cells", lessons["l-cells"] === "*......", lessons["l-cells"]);
ok("lesson: short", lessons["l-short"] === "*..X...", lessons["l-short"]);
ok("lesson: meters", lessons["l-meters"] === ".*....***", lessons["l-meters"]);
ok("lesson: rheostat", lessons["l-rheostat"] === "*******", lessons["l-rheostat"]);
says("lantern", p(["v:1:0", 0], ["v:1:1", 0]), /path is broken/);
says("lantern", p(["v:1:0", 0], ["v:1:1", 1], ["v:2:0", 1], ["v:2:1", 1]), /only just/);
says("lantern", p(["v:1:0", 0], ["v:1:1", 1], ["v:2:0", 0], ["v:2:1", 1]), /against each other/);
says("lantern", p(["v:1:0", 1], ["v:1:1", 1], ["v:2:0", 1], ["v:2:1", 1]), /no cell/);
says("meters", p(["h:0:1", 1]), /voltmeter is standing in the main path/);
says("meters", p(["h:0:1", 0], ["h:1:0", 1], ["v:2:0", 2]), /both ends/);
says("meters", p(["h:0:1", 0]), /still on the tray/);
says("meters", p(["h:0:1", 0], ["h:1:0", 1], ["v:1:0", 2]), /both ends/);
says("meters", p(["h:0:1", 0], ["h:0:0", 1], ["v:0:0", 2], ["v:1:0", 2]), /isn't across/);
says("dimmer", p(["h:1:0", 1]), /Pop/);
says("dimmer", p(["h:1:0", 0]), /Too little/);
says("dimmer", { ...p(["h:1:0", 0]), set: ["h:1:0", 5] }, /Too much/);
says("dimmer", {}, /path is broken/);

// Stalls 3 to 8.
ok("lesson: wire", lessons["l-wire"].length === 9);
ok("lesson: series", lessons["l-series"] === ".**...****", lessons["l-series"]);
ok("lesson: probe", lessons["l-probe"] === "..........**", lessons["l-probe"]);
ok("lesson: parallel", lessons["l-parallel"] === ".***..**", lessons["l-parallel"]);
ok("lesson: fuse", lessons["l-fuse"] === ".*..X..*..**", lessons["l-fuse"]);
says("gate-line", p(["h:0:1", 0], ["h:1:1", 1], ["h:2:1", 2], ["v:0:1", 4], ["v:3:1", 4]), /no ammeter/);
says("gate-line", p(["h:0:1", 0], ["h:1:1", 1], ["v:0:1", 3]), /still something for you in the tin/);
says("gate-line", p(["h:0:1", 0], ["h:1:1", 1], ["h:2:1", 2], ["v:0:1", 3]), /path is broken/);
says("lane", p(["h:1:0", 0], ["h:2:0", 1], ["v:3:0", 2], ["h:1:1", 3], ["h:2:1", 3]), /sharing/);
says("coils", p(["h:1:0", 0], ["h:2:0", 0], ["v:3:0", 0], ["h:1:1", 1], ["h:2:1", 1]), /Too little/);
says("coils", p(["h:1:0", 1], ["h:2:0", 1], ["v:1:0", 0], ["v:2:0", 0], ["v:3:0", 0], ["h:1:1", 1], ["h:2:1", 1]), /Too much/);
const RINGS: [Gap, number][] = [["v:2:0", 0], ["v:3:0", 1], ["v:4:0", 2]];
const RAIL: [Gap, number][] = [["h:2:0", 6], ["h:3:0", 6], ["h:1:1", 6], ["h:2:1", 6], ["h:3:1", 6]];
says("wheel-panel", p(["h:0:0", 3], ["h:1:0", 4], ...RAIL, ...RINGS), /fuse melted/);
says("wheel-panel", p(["h:0:0", 3], ["h:1:0", 6], ["h:2:0", 5], ["h:3:0", 6], ["h:1:1", 6], ["h:2:1", 6], ["h:3:1", 6], ["v:1:0", 0], ["v:3:0", 1], ["v:4:0", 2]), /fuse is on a side road/);

// Circuits drawn on paper: right layouts pass whatever their shape, and each mistake gets its own reply.
{
  const base = { "h:0:3": "cell", "h:1:3": "key", "h:2:3": "wire", "v:0:2": "wire", "v:3:2": "wire" } as const;
  const pair: DrawSpec = { parts: { cell: 1, key: 1, resistor: 2, ammeter: 1 }, joined: "parallel" };
  const line: DrawSpec = { parts: { cell: 2, key: 1, resistor: 2, ammeter: 1, voltmeter: 1 }, joined: "series", volts: "all" };
  const mix: DrawSpec = { parts: { cell: 1, key: 1, resistor: 3 }, joined: "mixed" };
  const draws = (name: string, b: Parameters<typeof drawn>[0], spec: DrawSpec, want: true | string) => {
    const v = judgeDrawing(drawn(b), spec);
    ok(`drawing: ${name}`, want === true ? v.ok : !v.ok && v.say === want, v);
  };
  const rungs = { ...base, "h:0:2": "ammeter", "h:1:2": "resistor", "h:2:2": "wire", "v:1:1": "wire", "v:2:1": "wire", "h:1:1": "resistor" } as const;
  draws("parallel", rungs, pair, true);
  draws("parallel, as rungs of a ladder", { "v:0:0": "cell", "h:0:0": "key", "h:1:0": "wire", "v:1:0": "resistor", "v:2:0": "resistor", "h:0:1": "ammeter", "h:1:1": "wire" }, pair, true);
  draws("series in place of parallel", { ...base, "h:0:2": "ammeter", "h:1:2": "resistor", "h:2:2": "resistor" }, pair, SAYS.parallel);
  draws("ammeter on one branch", { ...rungs, "h:0:2": "wire", "v:1:1": "ammeter" }, pair, SAYS.ammeter);
  draws("key on one branch", { ...rungs, "h:1:3": "wire", "v:1:1": "key" }, pair, SAYS.key);
  draws("a wire past both", { ...rungs, "h:1:0": "wire", "v:1:0": "wire", "v:2:0": "wire" }, pair, SAYS.short);
  const row = { "h:0:3": "cell", "h:1:3": "cell", "h:2:3": "key", "v:0:2": "wire", "v:3:2": "ammeter", "h:0:2": "resistor", "h:1:2": "resistor", "h:2:2": "wire", "v:0:1": "wire", "h:0:1": "voltmeter", "h:1:1": "wire", "v:2:1": "wire" } as const;
  draws("series with a voltmeter over both", row, line, true);
  draws("voltmeter over one of two", { ...row, "v:1:1": "wire", ...{ "h:1:1": undefined, "v:2:1": undefined } } as never, line, SAYS.voltAll);
  draws("cells facing", { ...row, "h:1:3": "cell-flip" }, line, SAYS.cells);
  draws("voltmeter in the path", { ...base, "h:0:3": "cell", "h:1:3": "cell", "h:2:3": "key", "v:3:2": "ammeter", "h:0:2": "resistor", "h:1:2": "voltmeter", "h:2:2": "resistor" }, line, SAYS.voltIn);
  draws("two side by side, one in line", { ...base, "h:0:2": "resistor", "h:1:2": "resistor", "h:2:2": "wire", "v:1:1": "wire", "v:2:1": "wire", "h:1:1": "resistor" }, mix, true);
  draws("all three in line", { ...base, "h:0:2": "resistor", "h:1:2": "resistor", "h:2:2": "resistor" }, mix, SAYS.mixed);
  draws("a loose end", { ...rungs, "h:2:1": "wire" }, pair, SAYS.loose);
}

// The night that ties the stalls together.
{
  const kept: string[] = [];
  let was = -1;
  bench01.stalls.forEach((s, i) => {
    const at = s.beats.map((b) => b.kind);
    ok(`${s.id} has one switch, then its closing scene`, at.filter((k) => k === "switch").length === 1 && at[at.indexOf("switch") + 1] === "say", at);
    s.beats.forEach((b, j) => {
      const m = minutesAt(bench01.stalls, i, j, 0);
      ok(`clock at ${s.id} ${j}`, m >= was && m + MOST_LATE < MIDNIGHT, m);
      was = m;
      if (b.kind === "proof") kept.push(b.card);
      if (b.kind === "showdown")
        for (const r of b.rounds) ok(`showdown: ${r.answer} can be answered`, r.answer.length > 0 && r.answer.every((a) => kept.includes(a)), r.says);
    });
  });
  ok("every card is found once", kept.join() === bench01.proofs.map((p) => p.id).join(), kept);
  // The cards say what the bench really reads.
  const read = (id: string) => bench01.proofs.find((p) => p.id === id)!.reading.join(" | ");
  for (const [v, a] of [...read("ohm").matchAll(/([\d.]+) V, ([\d.]+) A/g)].map((m) => [+m[1], +m[2]])) ok(`card: ${v} V on 5 Ω`, close(v / 5, a), a);
  ok("card: branches", close(12 / 4 + 12 / 6 + 12 / 12, 6) && close(1 / (1 / 4 + 1 / 6 + 1 / 12), 2) && read("parallel").includes("= 6 A") && read("parallel").endsWith("2 Ω"));
  ok("card: bill", close(1.54 * 5, 7.7) && close(7.7 * 10, 77) && read("bill").startsWith("7.7 kW h, ₹77"));
}

// The notebook: every note hangs on a beat that exists, and its working is right.
for (const note of notes01) {
  ok(`note ${note.id} hangs on ${note.after}`, ids.has(note.after));
  for (const b of note.blocks) if (b.k === "steps") for (const l of b.lines) sumsIn(`note ${note.id}`, l.replace(/^.*[A-Za-z₀-₉]\w* = (?=[\d(])/, ""));
}
ok("one note id each", new Set(notes01.map((x) => x.id)).size === notes01.length);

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
