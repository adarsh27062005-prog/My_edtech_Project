/**
 * Where the story goes next. Works the next useful step out of the case data alone, so it
 * fits every case without extra writing: what the current objective still needs, which
 * conversation, object or puzzle gives it, what that in turn is waiting for, and where in
 * the world it happens. Wren's last hint and the glowing footprints both come from here,
 * so they always point the same way.
 */
import type { CaseFile, Cond, Effect, Exit, Point } from "../case/types";

/** The parts of a save the planner reads. */
export interface LeadState {
  flags: string[];
  evidence: string[];
  heard: string[];
  location: string;
}

export type Action =
  | { do: "talk"; npc: string; topic: string }
  | { do: "confront"; npc: string }
  | { do: "look"; location: string; hotspot: string }
  | { do: "board" };

export interface Lead {
  action: Action;
  /** Where it happens (none for the deduction board, which opens from the top bar). */
  location?: string;
  /** The spot in that place to walk to. */
  point?: Point;
  /** From where the player stands: the next door to take, if it happens somewhere else. */
  exit?: Exit;
  /** Key that changes whenever the lead changes (to re-draw only when needed). */
  key: string;
}

type Goal = { evidence: string } | { flag: string } | { heard: string } | { open: string } | { at: string };

interface Source {
  action: Action;
  cond: Cond;
  /** Needs these too, besides cond (e.g. a puzzle that some other step opens). */
  then?: Goal;
}

const holds = (c: Cond | undefined, s: LeadState) =>
  !c ||
  ((c.flags ?? []).every((f) => s.flags.includes(f)) &&
    (c.notFlags ?? []).every((f) => !s.flags.includes(f)) &&
    (c.evidence ?? []).every((e) => s.evidence.includes(e)) &&
    (c.notEvidence ?? []).every((e) => !s.evidence.includes(e)) &&
    (c.heard ?? []).every((h) => s.heard.includes(h)));

/** Conditions the player can't undo: if one of these fails, the source is closed for good. */
const blocked = (c: Cond, s: LeadState) => (c.notFlags ?? []).some((f) => s.flags.includes(f)) || (c.notEvidence ?? []).some((e) => s.evidence.includes(e));

/** What a condition still waits for, in the order it lists them. */
const missing = (c: Cond, s: LeadState): Goal[] => [
  ...(c.heard ?? []).filter((h) => !s.heard.includes(h)).map((heard) => ({ heard })),
  ...(c.evidence ?? []).filter((e) => !s.evidence.includes(e)).map((evidence) => ({ evidence })),
  ...(c.flags ?? []).filter((f) => !s.flags.includes(f)).map((flag) => ({ flag })),
];

const and = (...cs: (Cond | undefined)[]): Cond => {
  const out: Cond = {};
  for (const c of cs) {
    if (!c) continue;
    for (const k of ["flags", "notFlags", "evidence", "notEvidence", "heard"] as const) if (c[k]) out[k] = [...(out[k] ?? []), ...c[k]!];
  }
  return out;
};

/** Does this list of effects achieve the goal? */
function gives(effects: Effect[] | undefined, g: Goal) {
  return (effects ?? []).some(
    (e) =>
      ("evidence" in g && "give" in e && e.give === g.evidence) ||
      ("flag" in g && "flag" in e && e.flag === g.flag) ||
      ("open" in g && "open" in e && e.open === g.open) ||
      ("at" in g && "travel" in e && e.travel.to === g.at),
  );
}

function sources(c: CaseFile, g: Goal): Source[] {
  const out: Source[] = [];
  if ("heard" in g) {
    const [npc, topic] = g.heard.split(":");
    const t = c.conversations[npc]?.topics.find((x) => x.id === topic);
    if (t) out.push({ action: { do: "talk", npc, topic }, cond: t.when ?? {} });
    return out;
  }
  for (const [npc, conv] of Object.entries(c.conversations))
    for (const t of conv.topics) if (gives(t.effects, g)) out.push({ action: { do: "talk", npc, topic: t.id }, cond: t.when ?? {} });
  for (const loc of Object.values(c.locations))
    for (const h of loc.hotspots)
      for (const v of h.variants) if (gives(v.effects, g)) out.push({ action: { do: "look", location: loc.id, hotspot: h.id }, cond: and(h.showWhen, v.when) });
  // Puzzles and scenes: reached by whatever opens them.
  const opened = (what: string, effects: Effect[] | undefined) => {
    if (gives(effects, g)) out.push(...sources(c, { open: what }).map((s) => ({ ...s })));
  };
  if (c.board && gives(c.board.effects, g)) out.push({ action: { do: "board" }, cond: { flags: ["board-unlocked"] } });
  if (gives(c.confrontation.effects, g)) {
    // A case with a board opens the confrontation from the suspect's conversation once the board is solved.
    if (c.board) out.push({ action: { do: "confront", npc: c.confrontation.npc }, cond: and({ flags: ["board-solved"] }, c.confrontation.when) });
    out.push(...sources(c, { open: "confront" }));
  }
  if (c.reenactment) opened("reenact", c.reenactment.effects);
  if (c.match) opened("match", c.match.effects);
  if (c.trail) opened("trail", c.trail.effects);
  for (const [id, ch] of Object.entries(c.choices ?? {})) opened(`choice:${id}`, ch.effects);
  return out;
}

/** Where an NPC can be found right now. */
function whereIs(c: CaseFile, npc: string, s: LeadState) {
  for (const loc of Object.values(c.locations)) {
    const n = loc.npcs.find((x) => x.id === npc && holds(x.showWhen, s));
    if (n) return { location: loc.id, point: n.at, cond: undefined as Cond | undefined };
  }
  for (const loc of Object.values(c.locations)) {
    const n = loc.npcs.find((x) => x.id === npc);
    if (n) return { location: loc.id, point: n.at, cond: n.showWhen };
  }
  return null;
}

function place(c: CaseFile, a: Action, s: LeadState): { location?: string; point?: Point; cond?: Cond } | null {
  if (a.do === "board") return {};
  if (a.do === "look") {
    const h = c.locations[a.location]?.hotspots.find((x) => x.id === a.hotspot);
    return h ? { location: a.location, point: h.stand } : null;
  }
  return whereIs(c, a.npc, s);
}

/** The shortest walk through doors from one place to another: the first door to take. */
function firstExit(c: CaseFile, from: string, to: string, s: LeadState): Exit | null {
  const prev = new Map<string, { loc: string; exit: Exit }>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const here = queue.shift()!;
    for (const ex of c.locations[here]?.exits ?? []) {
      if (!holds(ex.showWhen, s) || seen.has(ex.to)) continue;
      seen.add(ex.to);
      prev.set(ex.to, { loc: here, exit: ex });
      if (ex.to === to) {
        let step = prev.get(to)!;
        while (step.loc !== from) step = prev.get(step.loc)!;
        return step.exit;
      }
      queue.push(ex.to);
    }
  }
  return null;
}

const goalKey = (g: Goal) => JSON.stringify(g);

/** The first thing the player can actually do now that leads towards the goal. */
function resolve(c: CaseFile, g: Goal, s: LeadState, depth: number, seen: Set<string>): Lead | null {
  if (depth > 8 || seen.has(goalKey(g))) return null;
  seen.add(goalKey(g));
  for (const src of sources(c, g)) {
    const where = place(c, src.action, s);
    if (!where) continue;
    const cond = and(src.cond, where.cond);
    if (blocked(cond, s)) continue;
    const need = missing(cond, s);
    if (need.length) {
      for (const n of need) {
        const r = resolve(c, n, s, depth + 1, seen);
        if (r) return r;
      }
      continue;
    }
    // Ready to do. Can the player get there?
    if (where.location && where.location !== s.location && !firstExit(c, s.location, where.location, s)) {
      const r = resolve(c, { at: where.location }, s, depth + 1, seen);
      if (r) return r;
      continue;
    }
    const exit = where.location && where.location !== s.location ? (firstExit(c, s.location, where.location, s) ?? undefined) : undefined;
    return { action: src.action, location: where.location, point: where.point, exit, key: `${JSON.stringify(src.action)}@${s.location}` };
  }
  return null;
}

/** What the current objective still needs, as goals, in order. */
function objectiveGoals(c: CaseFile, when: Cond, s: LeadState): Goal[] {
  const goals: Goal[] = [];
  for (const e of when.notEvidence ?? []) if (!s.evidence.includes(e)) goals.push({ evidence: e });
  for (const f of when.notFlags ?? []) {
    if (s.flags.includes(f)) continue;
    // The board unlocks itself once every card it needs is held.
    if (f === "board-unlocked") goals.push(...c.boardNeeds.filter((n) => !s.evidence.includes(n.evidence)).map((n) => ({ evidence: n.evidence })));
    else goals.push({ flag: f });
  }
  return goals;
}

/**
 * The next step for the objective, and which of its goals it serves. When several things are
 * still needed (cards for the board), one that can be done right here comes first.
 */
export function pickLead(c: CaseFile, objectiveWhen: Cond, s: LeadState): { lead: Lead; goal: Goal } | null {
  let first: { lead: Lead; goal: Goal } | null = null;
  for (const goal of objectiveGoals(c, objectiveWhen, s)) {
    const lead = resolve(c, goal, s, 0, new Set());
    if (!lead) continue;
    if (!lead.location || lead.location === s.location) return { lead, goal };
    first ??= { lead, goal };
  }
  return first;
}

export function leadFor(c: CaseFile, objectiveWhen: Cond, s: LeadState): Lead | null {
  return pickLead(c, objectiveWhen, s)?.lead ?? null;
}

// ---------------------------------------------------------------- Wren saying it plainly

/** A short name for a place, for use in a sentence ("the bar at the inn"). */
export const placeName = (c: CaseFile, id: string) => {
  const l = c.locations[id];
  return l?.called ?? l?.name.toLowerCase() ?? id;
};

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** A name inside a sentence: "The landlord" becomes "the landlord"; "Mrs Hall" stays. */
const inSentence = (name: string) => (/^(The|A|An) /.test(name) ? lower(name) : name);

/** Wren's plainest hint for an action: exactly what to do and where. */
export function sayAction(c: CaseFile, a: Action): string {
  if (a.do === "board") return "Open the deduction board from the top of the screen, and pin the cards that prove each statement.";
  if (a.do === "look") {
    const h = c.locations[a.location]?.hotspots.find((x) => x.id === a.hotspot);
    const label = h?.label ?? "it";
    // The glowing spots that replay the past are named for what you do there.
    const what = /^(Where|When) /.test(label) ? `stand in the glow ${lower(label)}` : /^[A-Z][a-z]+ (out|how|what|why|the|a) /.test(label) && !/^(The|A|An) /.test(label) ? lower(label) : `look at ${lower(label)}`;
    const where = placeName(c, a.location);
    return `In ${where}, ${what}.`;
  }
  const name = inSentence(c.characters[a.npc]?.name ?? a.npc);
  const at = whereIs(c, a.npc, { flags: [], evidence: [], heard: [], location: "" });
  const there = at ? ` in ${placeName(c, at.location)}` : "";
  if (a.do === "confront") return `Talk to ${name}${there}, and choose “I know what really happened.”`;
  const ask = c.conversations[a.npc]?.topics.find((t) => t.id === a.topic)?.ask ?? "";
  return `Talk to ${name}${there}, and ask: “${ask}”`;
}

/** Every plain hint Wren could give in a case (each step the planner can point at), so each can be recorded. */
export function allPlainHints(c: CaseFile): string[] {
  const out = new Set<string>();
  if (c.board) out.add(sayAction(c, { do: "board" }));
  // Topics that give something, or that something else waits for.
  const waitedFor = new Set<string>();
  const scan = (v: unknown): void => {
    if (Array.isArray(v)) return v.forEach(scan);
    if (!v || typeof v !== "object") return;
    const o = v as Record<string, unknown>;
    if (Array.isArray(o.heard)) o.heard.forEach((h) => typeof h === "string" && waitedFor.add(h));
    Object.values(o).forEach(scan);
  };
  scan(c);
  for (const [npc, conv] of Object.entries(c.conversations))
    for (const t of conv.topics) if (t.effects?.length || waitedFor.has(`${npc}:${t.id}`)) out.add(sayAction(c, { do: "talk", npc, topic: t.id }));
  if (c.board) out.add(sayAction(c, { do: "confront", npc: c.confrontation.npc }));
  for (const loc of Object.values(c.locations))
    for (const h of loc.hotspots) if (h.variants.some((v) => v.effects?.length)) out.add(sayAction(c, { do: "look", location: loc.id, hotspot: h.id }));
  return [...out];
}
