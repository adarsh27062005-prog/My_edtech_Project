/**
 * Plays every act by following only the lead planner (Wren's plainest hint and the glowing
 * footprints), from a fresh start to the end of the act. Fails if the leads ever go quiet or
 * go round in circles before the act is done.
 * Run: npx jiti scripts/check-leads.ts
 */
import { ACTS, check, currentObjectiveIn } from "../src/game/state/store";
import { leadFor, sayAction, type LeadState } from "../src/game/state/lead";
import type { CaseFile, Effect } from "../src/game/case/types";

let failed = false;

for (const [n, c] of Object.entries(ACTS) as [string, CaseFile][]) {
  const s: LeadState = { flags: [], evidence: [], heard: [], location: c.start.location };
  const steps: string[] = [];
  const apply = (effects: Effect[] | undefined) => {
    for (const e of effects ?? []) {
      if ("give" in e && !s.evidence.includes(e.give)) s.evidence.push(e.give);
      if ("flag" in e && !s.flags.includes(e.flag)) s.flags.push(e.flag);
      if ("travel" in e) s.location = e.travel.to;
      if ("open" in e) open(e.open);
    }
    if (c.board && !s.flags.includes("board-unlocked") && c.boardNeeds.every((b) => s.evidence.includes(b.evidence))) s.flags.push("board-unlocked");
  };
  // A puzzle that opens is solved straight away here: this checks the route, not the puzzles.
  const open = (what: string) => {
    if (what === "reenact") apply(c.reenactment?.effects);
    else if (what === "match") apply(c.match?.effects);
    else if (what === "trail") apply(c.trail?.effects);
    else if (what === "confront") apply(c.confrontation.effects);
    else if (what.startsWith("choice:")) apply(c.choices?.[what.slice(7)]?.effects);
  };

  let ok = true;
  const seen = new Map<string, number>();
  for (let i = 0; i < 200; i++) {
    const obj = currentObjectiveIn(c, s);
    if (!obj || s.flags.includes(c.doneFlag)) break;
    const lead = leadFor(c, obj.when, s);
    if (!lead) {
      console.log(`  act ${n}: no lead for "${obj.text}" (at ${s.location}; flags ${s.flags.join(",")}; cards ${s.evidence.join(",")})`);
      ok = false;
      break;
    }
    const k = `${lead.key}|${s.flags.length}|${s.evidence.length}|${s.heard.length}`;
    if ((seen.get(k) ?? 0) > 0) {
      console.log(`  act ${n}: the lead goes round in circles at "${sayAction(c, lead.action)}"`);
      ok = false;
      break;
    }
    seen.set(k, 1);
    if (lead.location && lead.location !== s.location) {
      s.location = lead.exit!.to; // walk one door at a time, as the footprints do
      continue;
    }
    steps.push(sayAction(c, lead.action));
    const a = lead.action;
    if (a.do === "talk") {
      const t = c.conversations[a.npc].topics.find((x) => x.id === a.topic)!;
      if (!check(t.when, s)) {
        console.log(`  act ${n}: led to a topic that isn't open yet: ${a.npc}:${a.topic}`);
        ok = false;
      }
      if (!s.heard.includes(`${a.npc}:${a.topic}`)) s.heard.push(`${a.npc}:${a.topic}`);
      apply(t.effects);
    } else if (a.do === "look") {
      const h = c.locations[a.location].hotspots.find((x) => x.id === a.hotspot)!;
      const v = h.variants.find((x) => check(x.when, s)) ?? h.variants[h.variants.length - 1];
      apply(v.effects);
    } else if (a.do === "board") apply(c.board?.effects);
    else if (a.do === "confront") apply(c.confrontation.effects);
  }
  const done = s.flags.includes(c.doneFlag) || !currentObjectiveIn(c, s);
  if (!done) ok = false;
  console.log(`Act ${n}: ${ok ? `the leads reach the end in ${steps.length} steps` : "FAILED"}`);
  if (!ok || process.argv.includes("--steps")) steps.forEach((t, i) => console.log(`   ${i + 1}. ${t}`));
  if (!ok) failed = true;
}

if (failed) process.exit(1);
