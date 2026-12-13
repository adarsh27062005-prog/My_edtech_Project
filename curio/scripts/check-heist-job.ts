/**
 * Plays every puzzle in a heist job with the right answers (and some wrong ones), using the
 * same judges the game uses. Run: npx jiti scripts/check-heist-job.ts
 */
import { job01 } from "../src/heist/jobs/job01";
import {
  beamEnds,
  checkPoint,
  checkRatio,
  checkValue,
  checkWrite,
  elimLever,
  elimStep1,
  fill,
  kindOf,
  own,
  subStep1,
  subStep2,
} from "../src/heist/check";
import { equivalent, evalLin, parseEquation, ratios, solvePair, showQ } from "../src/heist/math/linear";
import { decimalQ, isZero, q, type Q } from "../src/heist/math/rational";
import { anchorAt, notes01 } from "../src/heist/notes";
import type { Beat, Job, PuzzleBeat } from "../src/heist/types";

let fails = 0;
let passes = 0;
function ok(cond: boolean, what: string) {
  if (cond) passes++;
  else {
    fails++;
    console.log("FAIL:", what);
  }
}

function checkJob(job: Job, bind: Record<string, string>) {
  const tag = JSON.stringify(bind);
  for (const room of job.rooms) {
    for (const beat of room.beats as Beat[]) {
      const where = `${room.id}/${"id" in beat ? beat.id : beat.kind} ${tag}`;
      switch (beat.kind) {
        case "say":
          for (const l of beat.lines) ok(l.who === "narration" || l.who in job.characters, `${where}: speaker ${l.who}`);
          break;
        case "lesson": {
          for (const s of beat.steps) {
            if (s.ask) ok(s.ask.options.filter((o) => o.right).length === 1, `${where}: one right option for "${s.ask.q}"`);
            for (const e of s.graph?.equations ?? []) {
              const line = own(e, beat.letters ?? ["x", "y"]);
              ok(!!beamEnds(line, beat.letters ?? ["x", "y"], s.graph!.grid), `${where}: ${e} on the grid`);
              for (const [x, y] of s.graph!.points ?? []) ok(checkPoint(line, { x, y }, beat.letters ?? ["x", "y"]).ok, `${where}: (${x}, ${y}) on ${e}`);
            }
          }
          const worked: Record<string, { eqs: string[]; at?: [number, number]; kind?: string }> = {
            "learn-substitute": { eqs: ["2x + y = 11", "3x + 4y = 24", "y = 11 - 2x", "-5x = -20"], at: [4, 3] },
            "learn-eliminate": { eqs: ["4x + 3y = 18", "2x - y = 4", "4x - 2y = 8", "5y = 10"], at: [3, 2] },
            "learn-ages": { eqs: ["m - 3 = 6(k - 3)", "m + 3 = 4(k + 3)"], at: [57, 12] },
            "learn-meet": { eqs: ["x + y = 6", "x - y = 2"], at: [4, 2] },
            "learn-ratios": { eqs: ["2x + 3y = 7", "4x + 6y = 20"], kind: "none" },
          };
          const w = worked[beat.id];
          if (w) {
            const L = beat.letters ?? (["x", "y"] as [string, string]);
            const es = w.eqs.map((e) => own(e, L));
            const at = w.at;
            if (at) for (const e of es) ok(isZero(evalLin(e.form, { [L[0]]: q(at[0]), [L[1]]: q(at[1]) })), `${where}: worked example holds at ${at}`);
            if (w.kind) ok(kindOf([es[0], es[1]], L) === w.kind, `${where}: worked pair is ${w.kind}`);
          }
          // A lesson never gives away the numbers of a puzzle in its own room.
          const text = JSON.stringify(beat);
          for (const b of room.beats) if (b.kind === "solve") for (const e of b.equations) ok(!text.includes(e), `${where}: doesn't reuse ${e}`);
          break;
        }
        case "vars":
          ok(Object.keys(beat.things).length === 2, `${where}: two things`);
          break;
        case "write": {
          const found: number[] = [];
          for (const a of beat.answers) {
            const r = checkWrite(fill(a, bind), beat.answers, beat.mistakes, beat.otherwise, beat.letters, bind, found);
            ok(r.ok, `${where}: answer "${fill(a, bind)}" accepted`);
            if (r.ok) found.push(r.value);
            const again = checkWrite(fill(a, bind), beat.answers, beat.mistakes, beat.otherwise, beat.letters, bind, found);
            ok(!again.ok, `${where}: repeat of "${a}" refused`);
          }
          for (const m of beat.mistakes ?? []) {
            const r = checkWrite(fill(m.eq, bind), beat.answers, beat.mistakes, beat.otherwise, beat.letters, bind);
            ok(!r.ok && r.say === m.say, `${where}: mistake "${m.eq}" explained`);
          }
          const junk = checkWrite("x + y + 1000 = 3", beat.answers, beat.mistakes, beat.otherwise, beat.letters, bind);
          ok(!junk.ok, `${where}: junk refused`);
          break;
        }
        case "plot": {
          const e = own(beat.equation, beat.letters, bind);
          const ends = beamEnds(e, beat.letters, beat.grid);
          ok(!!ends, `${where}: beam visible on grid`);
          let lattice = 0;
          for (let x = beat.grid.x[0]; x <= beat.grid.x[1]; x++)
            for (let y = beat.grid.y[0]; y <= beat.grid.y[1]; y++) if (checkPoint(e, { x, y }, beat.letters).ok) lattice++;
          ok(lattice >= 2, `${where}: at least two whole-number points (${lattice})`);
          ok(!checkPoint(e, { x: 0, y: 0 }, beat.letters).ok || lattice > 0, `${where}: point check works`);
          for (const s of beat.shown ?? []) ok(!!beamEnds(own(s, beat.letters, bind), beat.letters, beat.grid), `${where}: shown beam ${s}`);
          break;
        }
        case "cross": {
          const [a, b] = beat.equations.map((s) => own(s, beat.letters, bind));
          const s = solvePair(a, b, beat.letters);
          ok(!!s, `${where}: lines cross`);
          if (s) {
            const p = { x: s[beat.letters[0]].n / s[beat.letters[0]].d, y: s[beat.letters[1]].n / s[beat.letters[1]].d };
            ok(Number.isInteger(p.x) && Number.isInteger(p.y), `${where}: crossing on a grid point`);
            ok(p.x >= beat.grid.x[0] && p.x <= beat.grid.x[1] && p.y >= beat.grid.y[0] && p.y <= beat.grid.y[1], `${where}: crossing on screen`);
            const house = s[bind.house ?? "x"];
            const garden = s[bind.garden ?? "y"];
            if (room.id === "gate") ok(showQ(house) === "5" && showQ(garden) === "7", `${where}: 5 in house, 7 in garden`);
          }
          break;
        }
        case "hall": {
          const kinds = beat.doors.map((d) => kindOf([own(d.equations[0], beat.letters), own(d.equations[1], beat.letters)], beat.letters));
          ok(JSON.stringify(kinds) === JSON.stringify(["infinite", "none", "unique"]), `${where}: doors read ${kinds}`);
          for (const d of beat.doors)
            for (const eq of d.equations) ok(!!beamEnds(own(eq, beat.letters), beat.letters, beat.grid), `${where}: ${d.id} beam ${eq} on screen`);
          const c = beat.doors[2];
          const s = solvePair(own(c.equations[0], beat.letters), own(c.equations[1], beat.letters), beat.letters);
          ok(!!s && showQ(s.x) === "2" && showQ(s.y) === "3", `${where}: door C at (2, 3)`);
          break;
        }
        case "ratio": {
          const kinds = beat.pairs.map((p) => {
            const e = [own(p.equations[0], beat.letters), own(p.equations[1], beat.letters)] as const;
            const r = ratios(e[0], e[1], beat.letters);
            for (const k of ["a", "b", "c"] as const) {
              const real = r[k];
              if (real) {
                ok(checkRatio(showQ(real), real).ok, `${where}: pair ${p.id} ratio ${k} accepted`);
                ok(!checkRatio(showQ({ n: -real.n, d: real.d }), real).ok || real.n === 0, `${where}: pair ${p.id} wrong sign refused`);
              }
            }
            return kindOf([e[0], e[1]], beat.letters);
          });
          ok(JSON.stringify(kinds) === JSON.stringify(["unique", "infinite", "none", "none"]), `${where}: fuse kinds ${kinds}`);
          break;
        }
        case "solve": {
          const eqs = [own(beat.equations[0], beat.letters), own(beat.equations[1], beat.letters)] as [ReturnType<typeof own>, ReturnType<typeof own>];
          const kind = kindOf(eqs, beat.letters);
          const sol = solvePair(eqs[0], eqs[1], beat.letters);
          if (beat.method !== "eliminate") {
            // Substitution: try making each letter the subject of each equation.
            const [x, y] = beat.letters;
            const scripted: Record<string, [string, string]> = {
              "study-safe": ["s = 6g + 20", "6g + 20 - 4 = 16(g - 4)"],
              "study-drawer": ["y = (40 - 3x)/2", "80 = 80"],
              "box-case-1": ["x = 9 - y", "9 - y - y = 3"],
              "taxi-solve": ["f = 64 - 6k", "64 - 6k + 11k = 104"],
            };
            const sc = scripted[beat.id];
            ok(!!sc, `${where}: scripted substitution exists`);
            if (sc) {
              const s1 = subStep1(sc[0], eqs, beat.letters);
              ok(s1.ok, `${where}: step 1 "${sc[0]}" ${s1.ok ? "" : s1.say}`);
              if (s1.ok) {
                const s2 = subStep2(sc[1], s1.value, eqs, beat.letters);
                ok(s2.ok, `${where}: step 2 "${sc[1]}" ${s2.ok ? "" : s2.say}`);
                if (s2.ok) ok(s2.value.vanished === (kind !== "unique"), `${where}: vanishing matches kind ${kind}`);
                const back = subStep2(`${s1.value.v} = ${s1.value.v}`, s1.value, eqs, beat.letters);
                ok(!back.ok, `${where}: leaving the subject letter in is refused`);
              }
              ok(!subStep1(`${x} + ${y} = 1000`, eqs, beat.letters).ok, `${where}: wrong rearrangement refused`);
            }
          }
          if (beat.method !== "substitute") {
            const scripted: Record<string, [number, number, "add" | "sub"]> = {
              "vault-door": [1, 2, "sub"],
              "vault-decoy": [3, 1, "sub"],
              "box-case-1": [1, 1, "add"],
              "taxi-solve": [1, 1, "sub"],
            };
            const sc = scripted[beat.id];
            ok(!!sc, `${where}: scripted elimination exists`);
            if (sc) {
              const s1 = elimStep1(sc[0], sc[1], eqs, beat.letters);
              ok(s1.ok, `${where}: multipliers ${sc[0]}, ${sc[1]}`);
              if (s1.ok) {
                const lever = elimLever(sc[2], s1.value, beat.letters);
                ok(lever.ok, `${where}: lever ${sc[2]}`);
                const wrongLever = elimLever(sc[2] === "add" ? "sub" : "add", s1.value, beat.letters);
                ok(!wrongLever.ok || s1.value.matched.length > 1, `${where}: other lever refused`);
              }
              ok(!elimStep1(1, 1, eqs, beat.letters).ok || beat.id === "box-case-1" || beat.id === "taxi-solve", `${where}: 1,1 doesn't match`);
            }
          }
          if (sol) {
            for (const v of beat.letters) ok(checkValue(showQ(sol[v]), v, eqs, beat.letters).ok, `${where}: ${v} = ${showQ(sol[v])}`);
            ok(!checkValue("999", beat.letters[0], eqs, beat.letters).ok, `${where}: wrong value refused`);
          }
          const expect: Record<string, string> = {
            "study-safe": "s=68,g=8",
            "study-drawer": "infinite",
            "vault-door": "x=30,y=25",
            "vault-decoy": "none",
            "box-case-1": "x=6,y=3",
            "taxi-solve": "f=16,k=8",
          };
          const got = sol ? beat.letters.map((v) => `${v}=${showQ(sol[v])}`).join(",") : kind;
          ok(got === expect[beat.id], `${where}: result ${got}, expected ${expect[beat.id]}`);
          break;
        }
        case "blur": {
          // The whole point: the crossing must NOT be on a grid point, but must be on screen.
          const [a, b] = beat.equations.map((s) => own(s, beat.letters, bind));
          const s = solvePair(a, b, beat.letters);
          ok(!!s, `${where}: lines cross`);
          if (s) {
            const p = { x: s[beat.letters[0]].n / s[beat.letters[0]].d, y: s[beat.letters[1]].n / s[beat.letters[1]].d };
            ok(!Number.isInteger(p.x) || !Number.isInteger(p.y), `${where}: crossing is between grid points`);
            ok(p.x > beat.grid.x[0] && p.x < beat.grid.x[1] && p.y > beat.grid.y[0] && p.y < beat.grid.y[1], `${where}: crossing on screen`);
            ok(showQ(s.x) === "3/2" && showQ(s.y) === "5/3", `${where}: crossing at (3/2, 5/3), got (${showQ(s.x)}, ${showQ(s.y)})`);
            let both = 0;
            for (let x = beat.grid.x[0]; x <= beat.grid.x[1]; x++)
              for (let y = beat.grid.y[0]; y <= beat.grid.y[1]; y++)
                if (checkPoint(a, { x, y }, beat.letters).ok && checkPoint(b, { x, y }, beat.letters).ok) both++;
            ok(both === 0, `${where}: no grid point on both beams`);
          }
          for (const e of [a, b]) ok(!!beamEnds(e, beat.letters, beat.grid), `${where}: beam on screen`);
          ok(beat.options.filter((o) => o.correct).length === 1, `${where}: exactly one right option`);
          break;
        }
        case "answer":
          ok(beat.fields.length > 0, `${where}: fields`);
          break;
        case "choice":
          ok(beat.options.filter((o) => o.correct).length === 1, `${where}: exactly one right option`);
          break;
        case "intel":
          break;
      }
    }
  }
}

// ---------------------------------------------------------------- "Show me how" walkthroughs

/** The answer each puzzle leads to, by the thing it stands for ({house} etc. are bound below). */
const ANSWERS: Record<string, Record<string, number>> = {
  gate: { house: 5, garden: 7 },
  study: { s: 68, g: 8 },
  vault: { x: 30, y: 25 },
  "box-case-1": { x: 6, y: 3 },
  "box-case-2": { x: 3, y: 6 },
  getaway: { f: 16, k: 8 },
};
/** Puzzles with no single answer (or none at all): their maths must restate one of their own equations. */
const NO_SINGLE = new Set(["study-drawer", "vault-decoy", "box-sum", "box-diff", "box-reverse", "hall-doors", "fuse-ratios", "study-door", "gate-plot-1", "gate-plot-2"]);

function ownEquations(beat: PuzzleBeat): string[] {
  switch (beat.kind) {
    case "write":
      return beat.answers;
    case "plot":
      return [beat.equation];
    case "cross":
    case "blur":
    case "solve":
      return [...beat.equations];
    case "hall":
      return beat.doors.flatMap((d) => d.equations);
    case "ratio":
      return beat.pairs.flatMap((p) => p.equations);
    default:
      return [];
  }
}

function checkShow(job: Job, bind: Record<string, string>) {
  const tag = JSON.stringify(bind);
  let n = 0;
  for (const room of job.rooms)
    for (const beat of room.beats as Beat[]) {
      if (beat.kind === "say" || beat.kind === "intel" || beat.kind === "vars" || beat.kind === "lesson") continue;
      const where = `${room.id}/${beat.id} show ${tag}`;
      ok(beat.show.length >= 2 && beat.show.length <= 6, `${where}: 2 to 6 steps`);
      for (const line of beat.show) ok(line.split(" ").length <= 26, `${where}: short step "${line.slice(0, 40)}..."`);
      const raw = ANSWERS[beat.id] ?? (NO_SINGLE.has(beat.id) ? null : ANSWERS[room.id]);
      const at: Record<string, Q> | null = raw ? Object.fromEntries(Object.entries(raw).map(([k, v]) => [bind[k] ?? k, q(v)])) : null;
      // Answer and choice puzzles carry no letters of their own: use the ones their answer is in.
      const letters: [string, string] = "letters" in beat ? beat.letters : raw ? (Object.keys(raw).map((k) => bind[k] ?? k) as [string, string]) : ["x", "y"];
      const mine = ownEquations(beat).map((e) => own(e, letters, bind));
      for (const line of beat.show) {
        const maths = fill(line, bind).split("`").filter((_, i) => i % 2);
        for (const m of maths) {
          n++;
          const pt = m.match(/^\((-?[\d.]+), (-?[\d.]+)\)$/);
          if (pt) {
            const p = { [letters[0]]: decimalQ(pt[1]), [letters[1]]: decimalQ(pt[2]) };
            ok(mine.some((e) => isZero(evalLin(e.form, p))), `${where}: point ${m} is on the line`);
            continue;
          }
          const r = parseEquation(m, letters);
          if (!r.ok) {
            ok(false, `${where}: can't read \`${m}\` (${r.error})`);
            continue;
          }
          const form = r.value.form;
          if (Object.keys(form.coef).every((k) => isZero(form.coef[k]))) ok(isZero(form.c), `${where}: \`${m}\` is true`);
          else if (at) ok(isZero(evalLin(form, at)), `${where}: \`${m}\` fits the answer ${JSON.stringify(raw)}`);
          else ok(mine.some((e) => equivalent(e.form, form)), `${where}: \`${m}\` restates one of the puzzle's equations`);
        }
      }
    }
  return n;
}

// ---------------------------------------------------------------- the notebook

function checkNotes(job: Job, bind: Record<string, string>) {
  const ids = new Set<string>();
  for (const n of notes01) {
    ok(!ids.has(n.id), `note ${n.id}: unique id`);
    ids.add(n.id);
    ok(!!anchorAt(n.after, job.rooms), `note ${n.id}: anchor "${n.after}" exists`);
    for (const b of n.blocks)
      if (b.k === "sketch") for (const e of b.equations) ok(!!beamEnds(own(e, b.letters, bind), b.letters, b.grid), `note ${n.id}: sketch ${e} on the grid`);
  }
}

checkJob(job01, { house: "x", garden: "y" });
checkJob(job01, { house: "y", garden: "x" });
const shown = checkShow(job01, { house: "x", garden: "y" }) + checkShow(job01, { house: "y", garden: "x" });
console.log(`Checked ${shown / 2} pieces of maths in the "Show me how" walkthroughs.`);
checkNotes(job01, { house: "x", garden: "y" });
checkNotes(job01, { house: "y", garden: "x" });

console.log(fails ? `${fails} of ${passes + fails} checks FAILED` : `All ${passes} job checks passed.`);
if (fails) process.exit(1);
