/**
 * Lists every spoken line (the detective case, every act, the heist jobs and the workshop) for the voice generator.
 * Run: npx jiti scripts/vo-lines.ts  ->  voice-source/lines.json
 */
import { writeFileSync } from "node:fs";
import { case01 } from "../src/game/case/case01";
import { case01act2 } from "../src/game/case/case01-act2";
import { case01act3 } from "../src/game/case/case01-act3";
import type { CaseFile } from "../src/game/case/types";
import { job01 } from "../src/heist/jobs/job01";
import { TIPS } from "../src/heist/world/staging";
import { TIPS as MELA_TIPS } from "../src/workshop/world/staging";
import { bench01 } from "../src/workshop/jobs/bench01";
import { taunts } from "../src/workshop/jobs/night";
import { corrections } from "./mela-says";
import { allPlainHints } from "../src/game/state/lead";
import { BOARD_READY } from "../src/game/state/store";

/** Same hash as src/game/audio/voice.ts. */
function voiceKey(who: string, text: string) {
  let h = 0x811c9dc5;
  const s = `${who}|${text}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Which chapter a line belongs to, so a voice can be tried on one chapter at a time. */
let chapter = "footprints";
const out = new Map<string, { key: string; who: string; text: string; chapter: string }>();
const add = (who: string, text: string) => {
  if (!text?.trim()) return;
  const key = voiceKey(who, text);
  if (!out.has(key)) out.set(key, { key, who, text, chapter });
};

function walk(v: unknown) {
  if (Array.isArray(v)) return v.forEach(walk);
  if (!v || typeof v !== "object") return;
  const o = v as Record<string, unknown>;
  if (typeof o.who === "string" && typeof o.text === "string") add(o.who, o.text);
  for (const k of Object.keys(o)) walk(o[k]);
}

for (const act of [case01, case01act2, case01act3] as CaseFile[]) {
  walk(act.conversations);
  walk(act.locations);
  walk(act.board);
  walk(act.reenactment);
  walk(act.intro);
  walk(act.outro);
  walk(act.match);
  walk(act.trail);
  const c = act.confrontation;
  walk(c.intro);
  walk(c.outro);
  for (const s of c.statements) {
    add(c.npc, s.says);
    add(c.npc, s.rebut);
    walk(s.breaks);
  }
  // Wren's hints.
  act.objectives.forEach((o) => o.hints.forEach((h) => add("wren", h)));
  act.boardNeeds.forEach((n) => add("wren", n.hint));
  add("wren", "Open the deduction board.");
  // Wren's plainest hints (what to do, and where), and her call when the board is ready.
  allPlainHints(act).forEach((h) => add("wren", h));
  walk(act.boardReady ?? (act.board ? BOARD_READY : []));
  for (const ch of Object.values(act.choices ?? {})) {
    add(ch.who, ch.prompt);
    ch.options.forEach((o) => walk(o.reply));
  }
}

// The heist: every dialogue line in every room.
chapter = "heist";
for (const job of [job01]) {
  walk(job.rooms);
  // Nani's lessons: what she says at each step, and the rule at the end.
  for (const room of job.rooms)
    for (const b of room.beats) {
      if (b.kind !== "lesson") continue;
      b.steps.forEach((s) => add("nani", s.say));
      add("nani", b.rule);
    }
}

walk(TIPS);

// The workshop: the scenes, every lesson, and what Bua says about each answer.
chapter = "mela";
for (const stall of bench01.stalls) {
  for (const b of stall.beats) {
    if (b.kind === "say") {
      walk(b.lines);
      continue;
    }
    if (b.kind === "lesson") {
      b.steps.forEach((s) => add("bua", s.say));
      add("bua", b.rule);
      continue;
    }
    if (b.kind === "switch") continue;
    if (b.kind === "proof") {
      add("bua", b.say);
      continue;
    }
    if (b.kind === "showdown") {
      for (const r of b.rounds) {
        add("babu", r.says);
        add("babu", r.rebut);
        add("bua", r.hint);
        walk([r.breaks]);
      }
      continue;
    }
    b.hints.forEach((h) => add("bua", h));
    if ("done" in b) add("bua", b.done);
    if (b.kind === "choice") b.options.forEach((o) => add("bua", o.reply));
  }
}
walk(MELA_TIPS);
// What she says about wrong answers comes last: if recording is cut short, the story is done first.
taunts.forEach((t) => walk(t.lines));
// What she says when a box is empty or holds something that isn't a number (see workshop/ui.tsx).
["One box is still empty.", "Type just a number in that box, like 2.5."].forEach((t) => add("bua", t));
corrections(bench01).forEach((text) => add("bua", text));

const lines = [...out.values()];
writeFileSync("voice-source/lines.json", JSON.stringify(lines, null, 1));
const chars = lines.reduce((n, l) => n + l.text.length, 0);
console.log(`${lines.length} lines, ${chars} characters`);
