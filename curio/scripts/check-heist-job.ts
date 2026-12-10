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
import { ratios, solvePair, showQ } from "../src/heist/math/linear";
import type { Beat, Job } from "../src/heist/types";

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

checkJob(job01, { house: "x", garden: "y" });
checkJob(job01, { house: "y", garden: "x" });

console.log(fails ? `${fails} of ${passes + fails} checks FAILED` : `All ${passes} job checks passed.`);
if (fails) process.exit(1);
