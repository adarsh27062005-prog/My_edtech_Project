/**
 * Checks every act's data for broken references: evidence, characters, locations, choices.
 * Run: npx jiti scripts/check-case.ts
 */
import { case01 } from "../src/game/case/case01";
import { case01act2 } from "../src/game/case/case01-act2";
import { case01act3 } from "../src/game/case/case01-act3";
import type { CaseFile } from "../src/game/case/types";

let problems = 0;
const bad = (act: string, msg: string) => {
  problems++;
  console.log(`  ${act}: ${msg}`);
};

for (const c of [case01, case01act2, case01act3] as CaseFile[]) {
  const ev = (id: string, where: string) => c.evidence[id] || bad(c.act, `unknown card "${id}" in ${where}`);
  const ch = (id: string, where: string) => id === "narration" || c.characters[id] || bad(c.act, `unknown speaker "${id}" in ${where}`);
  const seen = new WeakSet<object>();
  const walk = (v: unknown, where: string) => {
    if (Array.isArray(v)) return v.forEach((x) => walk(x, where));
    if (!v || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    const o = v as Record<string, unknown>;
    if (typeof o.give === "string") ev(o.give, where);
    if (typeof o.who === "string") ch(o.who, where);
    if (typeof o.open === "string" && o.open.startsWith("choice:") && !c.choices?.[o.open.slice(7)]) bad(c.act, `unknown choice ${o.open} in ${where}`);
    if (o.travel && !c.locations[(o.travel as { to: string }).to]) bad(c.act, `travel to unknown place in ${where}`);
    for (const k of ["evidence", "notEvidence"]) if (Array.isArray(o[k]) && where !== "evidence") (o[k] as string[]).forEach((e) => ev(e, where));
    for (const k of Object.keys(o)) walk(o[k], where);
  };
  for (const key of ["locations", "conversations", "board", "confrontation", "reenactment", "choices", "match", "trail", "intro", "objectives"] as const) walk(c[key], key);
  for (const cl of c.board?.claims ?? []) {
    [...cl.valid, ...cl.required, ...Object.keys(cl.wrong)].forEach((e) => ev(e, `board claim ${cl.id}`));
    if (cl.valid.length < cl.min) bad(c.act, `claim ${cl.id} needs ${cl.min} but has ${cl.valid.length} valid cards`);
  }
  c.confrontation.statements.forEach((s) => s.answer.forEach((e) => ev(e, `statement ${s.id}`)));
  c.boardNeeds.forEach((n) => ev(n.evidence, "boardNeeds"));
  ch(c.confrontation.npc, "confrontation");
  for (const l of Object.values(c.locations)) {
    l.npcs.forEach((n) => ch(n.id, l.id));
    l.exits.forEach((x) => c.locations[x.to] || bad(c.act, `exit ${l.id}/${x.id} goes nowhere`));
    const inBand = (p: { x: number; y: number }) => p.y >= l.walk.y0 && p.y <= l.walk.y1 && p.x >= l.walk.x0 && p.x <= l.walk.x1;
    [...l.hotspots, ...l.exits].forEach((h) => inBand(h.stand) || bad(c.act, `${l.id}/${h.id} stand point is outside the walk band`));
  }
  if (!c.locations[c.start.location]) bad(c.act, "start location missing");
  // Each statement must be breakable with a card the player is sure to hold by now.
  const sure = new Set([...case01.boardNeeds, ...case01act2.boardNeeds].map((n) => n.evidence));
  if (c === case01act3) c.confrontation.statements.forEach((s) => s.answer.some((e) => sure.has(e)) || bad(c.act, `statement ${s.id} has no answer the player is sure to hold`));
  for (const [id, ch] of Object.entries(c.choices ?? {})) if (ch.options.filter((o) => o.correct).length !== 1) bad(c.act, `choice ${id} needs exactly one right answer`);
  if (c.reenactment && new Set(c.reenactment.order).size !== c.reenactment.moments.length) bad(c.act, "reenactment order and moments differ");
}
console.log(problems ? `${problems} problem(s)` : "No problems found.");
process.exitCode = problems ? 1 : 0;
