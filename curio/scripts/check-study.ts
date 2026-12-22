/**
 * Checks the study features: today's five, the day count, the exam plan, and the progress file.
 * Run: npx jiti scripts/check-study.ts
 */
const mem = new Map<string, string>();
const store = {
  get length() { return mem.size; },
  key: (i: number) => [...mem.keys()][i] ?? null,
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
};
(globalThis as Record<string, unknown>).localStorage = store;
(globalThis as Record<string, unknown>).window = globalThis;

async function main() {
  const daily = await import("../src/study/daily");
  const { boxes, isFinished, markFinished, status, train } = await import("../src/review/schedule");
  const { days, dayKey, daysBefore, streak } = await import("../src/study/days");
  const { IDS, SKILLS, questionFor } = await import("../src/study/skills");
  const pr = await import("../src/study/progress");
  let n = 0;
  const wrong: string[] = [];
  const ok = (v: boolean, what: string) => { n++; if (!v && wrong.length < 30) wrong.push(what); };

  for (const ch of daily.ALL) {
    ok(new Set(IDS[ch]).size === IDS[ch].length, `${ch}: duplicate ids`);
    for (const id of IDS[ch]) { ok(!!SKILLS[ch][id], `${id} has no plain name`); ok(!!questionFor(ch, id, Math.random), `${id} has no question`); }
    for (const id of Object.keys(SKILLS[ch])) ok(IDS[ch].includes(id), `${id} is named but does not exist`);
  }

  // Two years of days, for every mix of chapters.
  const mixes = [["footprints"], ["heist"], ["mela"], ["footprints", "heist"], ["heist", "mela"], ["footprints", "heist", "mela"]] as (typeof daily.ALL)[];
  let exams = 0, all = 0;
  for (const chs of mixes)
    for (let d = 0; d < 730; d++) {
      const day = dayKey(daysBefore(-d)), picks = daily.pickFive(chs, day), at = `${chs.join("+")} ${day}`;
      ok(picks.length === 5, `${at}: ${picks.length} questions`);
      ok(new Set(picks.map((p) => p.ch + p.id)).size === 5, `${at}: a question twice`);
      ok(picks.every((p) => chs.includes(p.ch)), `${at}: a chapter that wasn't chosen`);
      ok(chs.every((c) => picks.some((p) => p.ch === c)), `${at}: a chosen chapter is missing`);
      const a = daily.build(picks, day);
      ok(JSON.stringify(a) === JSON.stringify(daily.build(picks, day)), `${at}: not the same twice`);
      all++;
      if (a[4].exam) exams++;
      for (const q of a) {
        if (q.kind === "choice") {
          ok(q.options.filter((o) => o.right).length === 1, `${at} ${q.id}: not one right answer`);
          ok(q.options.every((o) => !!o.why), `${at} ${q.id}: an option without a reason`);
        } else ok(q.answer.length === q.letters.length && q.answer.every(Number.isFinite), `${at} ${q.id}: bad answer`);
        ok(!!q.ask && !!q.ref, `${at} ${q.id}: no question or reference`);
      }
    }
  ok(exams === all, `only ${exams} of ${all} fives ended with an exam question`);

  // A missed question comes back first, and answering doesn't move the review dates or mark a chapter finished.
  mem.clear();
  train("heist", "heist-digits", false);
  ok(!isFinished("heist") && status("heist").kind === "not-finished", "practice marked a chapter finished");
  ok(daily.pickFive(["heist"], "2027-01-05").some((p) => p.id === "heist-digits"), "the missed question didn't come back");
  ok(daily.shaky().length === 1, "the missed question isn't on the shaky list");
  markFinished("heist");
  const before = JSON.stringify(status("heist"));
  ok(isFinished("heist") && boxes("heist")["heist-digits"] === 0, "finishing lost what was practised");
  train("heist", "heist-digits", true);
  ok(JSON.stringify(status("heist")) === before, "practice moved the review date");
  ok(!daily.shaky().length, "still shaky after a right answer");

  // A whole day, answered.
  mem.clear();
  markFinished("mela");
  ok(daily.chosen().join() === "mela", "a finished chapter isn't chosen");
  let f = daily.start(daily.chosen());
  for (const r of [true, false, true, true, true]) f = daily.answer(f, r);
  ok(daily.today()?.results.length === 5, "the day wasn't kept");
  ok(days()[dayKey()]?.q === 5 && days()[dayKey()]?.five === true, `the day counted ${JSON.stringify(days())}`);

  // Days in a row.
  const on = (...back: number[]) => Object.fromEntries(back.map((b) => [dayKey(daysBefore(b)), { q: 1 }]));
  const run = (s: Record<string, { q: number }>) => Object.values(streak(s)).join();
  ok(run({}) === "0,0", "empty streak");
  ok(run(on(0)) === "1,1", "today only");
  ok(run(on(1, 2, 3)) === "3,3", "yesterday's run still stands");
  ok(run(on(0, 1, 5, 6, 7)) === "2,3", `best run ${run(on(0, 1, 5, 6, 7))}`);
  ok(run(on(2, 3)) === "0,2", "a missed day ends it");
  ok(run(Object.fromEntries(Array.from({ length: 400 }, (_, b) => [dayKey(daysBefore(b)), { q: 1 }]))) === "400,400", "400 days across year ends");

  // The exam plan always leaves enough days.
  for (let left = 1; left <= 40; left++)
    for (let d = 4; d <= 200; d++) {
      const t = pr.plan(left, d), a = t.match(/about (\d+) a day/), e = t.match(/One every (\d+) days/), room = d - 3;
      ok(a ? Number(a[1]) * room >= left : e ? left * Number(e[1]) <= room : t.includes("One a day") && left <= room, `plan ${left} in ${d}: ${t}`);
    }
  ok(pr.daysTo("2027-02-17", new Date(2026, 11, 23, 23, 50)) === 56, "days to the exam");

  // Moving progress to another device.
  const snap = JSON.stringify([...mem].sort());
  mem.set("curio-muted", "1");
  mem.set("someone-else", "x");
  const file = pr.pack(), got = pr.unpack(file);
  ok(!!got && !("curio-muted" in got.data) && !("someone-else" in got.data), "the file holds things it shouldn't");
  mem.clear();
  mem.set("curio-exam", "{}");
  if (got) pr.restore(got.data);
  ok(JSON.stringify([...mem].sort()) === snap, "progress changed on the way");
  for (const bad of ["", "hello", "{}", "null", "[]", '{"app":"curio"}', '{"app":"curio","data":{}}', '{"app":"curio","data":{"x":"1"}}', '{"app":"curio","data":{"curio-exam":"{broken"}}', '{"app":"curio","data":{"curio-exam":5}}']) ok(pr.unpack(bad) === null, `accepted a bad file: ${bad}`);
  for (const ch of daily.ALL) { const p = pr.progress(ch); ok(p.firm + p.once + p.missed + p.unseen === IDS[ch].length && p.played <= p.parts, `${ch}: progress doesn't add up`); }
  mem.clear();
  ok(pr.whatNext().href.startsWith("/"), "nothing suggested to a new student");

  console.log(`${n.toLocaleString("en-IN")} checks, ${wrong.length} wrong`);
  wrong.forEach((w) => console.log(" ", w));
  process.exit(wrong.length ? 1 : 0);
}
main();
