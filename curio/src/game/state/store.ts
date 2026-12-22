"use client";

import { create } from "zustand";
import { useStoryLog } from "../../components/chapter/logStore";
import { persist, createJSONStorage } from "zustand/middleware";
import { case01 } from "../case/case01";
import { case01act2 } from "../case/case01-act2";
import { case01act3 } from "../case/case01-act3";
import type { CaseFile, Cond, Effect, Line, Opening, Point, Topic } from "../case/types";
import { pickLead, sayAction } from "./lead";

type Screen = "title" | "play" | "act-done";
type Modal = null | "casebook" | "board" | "reenact" | "confront" | "match" | "trail" | "choice" | "controls" | "book" | "log";

const CONTROLS_SEEN = "curio-controls-seen";
/**
 * Set by whatever shows the place: how long the scene of the haunted room plays before Wren speaks,
 * and whether someone can be seen talking (their painted portrait is only needed when they can't).
 */
export const stagecraft: { replayMs: number; seen: (who: string) => boolean } = { replayMs: 300, seen: () => false };
/** Whether the player has seen how to play (it opens by itself once, when play first begins). */
export const controlsSeen = () => typeof window === "undefined" || localStorage.getItem(CONTROLS_SEEN) === "1";
export const markControlsSeen = () => localStorage.setItem(CONTROLS_SEEN, "1");

/** The acts of the case, in order. */
export const ACTS: Record<number, CaseFile> = { 1: case01, 2: case01act2, 3: case01act3 };

/**
 * The act being played. A live binding: modules that import CASE always see the current act.
 * Flags shared by every act's board; cleared when a new act starts.
 */
export let CASE: CaseFile = case01;

/** What Wren says when every card the board needs is in (a case can give its own lines). */
export const BOARD_READY: Line[] = [{ who: "wren", text: "That's every card we need. Let's lay them out on the deduction board and see what they prove." }];
const ACT_FLAGS = ["board-unlocked", "board-solved"];
function switchAct(n: number) {
  CASE = ACTS[n] ?? case01;
}

interface Dialogue {
  npc?: string;
  lines: Line[];
  i: number;
  /** Showing the question menu (only in conversations). */
  menu: boolean;
  effects: Effect[];
  /** What to do once the lines (and their effects) are done. */
  then?: "act-done";
}

interface Saved {
  act: number;
  location: string;
  evidence: string[];
  flags: string[];
  heard: string[];
  met: string[];
  examined: string[];
  stats: { wrong: number; hints: number };
  /** Stats when the current act began, so each act gets its own rank. */
  actStart: { wrong: number; hints: number };
  hintLevel: Record<string, number>;
  /** Story-book paragraphs the player has already seen open (to mark new ones). */
  bookSeen: number[];
  startedAt: number | null;
}

interface Live {
  screen: Screen;
  spawn: Point | null;
  dialogue: Dialogue | null;
  reveals: string[];
  modal: Modal;
  /** A puzzle waiting for the current lines and cards to close. */
  pending: Opening | null;
  /** The flashback choice on screen. */
  choice: string | null;
  hover: { label: string; kind: "look" | "talk" | "go" | "hint"; x: number; y: number } | null;
  /** The person, object or door the player is standing close to, with what pressing E does. */
  near: { label: string; kind: "look" | "talk" | "go"; x: number; y: number; use: () => void; spot?: string } | null;
  toast: { text: string; id: number } | null;
  /** Bumped to ask the scene to play the haunting replay. */
  replayTick: number;
  boardFresh: boolean;
  /** Every card the board needs is in: Wren says so and opens it, once the current lines and cards are done. */
  boardCall: boolean;
  /** Wren's last hint, so she doesn't say the same thing twice in a row. */
  lastHint: string | null;
  loadProgress: number;
  /** The detective's eye is on: the room dims and clues stand out. */
  keen: boolean;
  /** The choice just answered rightly, so the scene behind it can play on. */
  picked: string | null;
  /** On the way into a place: nobody speaks until it can be seen. */
  arriving: boolean;
}

interface Actions {
  begin: (fresh: boolean) => void;
  startAct: (n: number) => void;
  /** This act again from its beginning, keeping what earlier acts found. */
  replayAct: () => void;
  travel: (to: string, at: Point) => void;
  examine: (locationId: string, hotspotId: string) => void;
  talk: (npc: string) => void;
  ask: (topicId: string) => void;
  leaveConversation: () => void;
  advance: () => void;
  closeReveal: () => void;
  openModal: (m: Exclude<Modal, null>) => void;
  closeModal: () => void;
  wrong: () => void;
  solveReenactment: () => void;
  solveBoard: () => void;
  finishConfrontation: () => void;
  resolveChoice: () => void;
  solveMatch: () => void;
  finishTrail: () => void;
  hint: () => void;
  setHover: (h: Live["hover"]) => void;
  setNear: (n: Live["near"]) => void;
  toastMsg: (text: string) => void;
  backToTitle: () => void;
  markBookSeen: (open: number[]) => void;
}

export type GameState = Saved & Live & Actions;

const freshSave = (): Saved => ({
  act: 1,
  location: case01.start.location,
  evidence: [],
  flags: [],
  heard: [],
  met: [],
  examined: [],
  stats: { wrong: 0, hints: 0 },
  actStart: { wrong: 0, hints: 0 },
  hintLevel: {},
  bookSeen: [],
  startedAt: null,
});

export function check(c: Cond | undefined, s: Pick<Saved, "flags" | "evidence" | "heard">): boolean {
  if (!c) return true;
  if (c.flags?.some((f) => !s.flags.includes(f))) return false;
  if (c.notFlags?.some((f) => s.flags.includes(f))) return false;
  if (c.evidence?.some((e) => !s.evidence.includes(e))) return false;
  if (c.notEvidence?.some((e) => s.evidence.includes(e))) return false;
  if (c.heard?.some((h) => !s.heard.includes(h))) return false;
  return true;
}

export function currentObjective(s: Pick<Saved, "flags" | "evidence" | "heard">) {
  return currentObjectiveIn(CASE, s);
}

export function currentObjectiveIn(c: CaseFile, s: Pick<Saved, "flags" | "evidence" | "heard">) {
  return c.objectives.find((o) => check(o.when, s)) ?? null;
}

/** Topics the detective can raise with an NPC right now. */
export function topicsFor(npc: string, s: Pick<Saved, "flags" | "evidence" | "heard">): Topic[] {
  const conv = CASE.conversations[npc];
  if (!conv) return [];
  return conv.topics.filter((t) => check(t.when, s));
}

/** Whether looking at this thing now would show something new (a card, a puzzle, a step forward). */
export function spotHasNews(locationId: string, hotspotId: string, s: Pick<Saved, "flags" | "evidence" | "heard">) {
  const spot = CASE.locations[locationId]?.hotspots.find((h) => h.id === hotspotId);
  if (!spot || !check(spot.showWhen, s)) return false;
  const v = spot.variants.find((x) => check(x.when, s)) ?? spot.variants[spot.variants.length - 1];
  return !!v.effects?.length;
}

/**
 * Follow-ups open right now: questions not yet asked (text: who to ask), and things that would
 * show something new (text: where). Keyed so a newly opened one can be announced.
 */
export function openings(s: Pick<Saved, "flags" | "evidence" | "heard">): { key: string; text: string }[] {
  const out: { key: string; text: string }[] = [];
  for (const npc of Object.keys(CASE.conversations)) {
    const name = CASE.characters[npc]?.name ?? npc;
    const who = /^(The|A|An) /.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;
    for (const t of topicsFor(npc, s)) if (!s.heard.includes(`${npc}:${t.id}`)) out.push({ key: `ask:${npc}:${t.id}`, text: who });
  }
  for (const loc of Object.values(CASE.locations))
    for (const h of loc.hotspots)
      if (spotHasNews(loc.id, h.id, s)) out.push({ key: `look:${loc.id}:${h.id}`, text: loc.called ?? loc.name.toLowerCase() });
  return out;
}

export function canConfront(npc: string, s: Pick<Saved, "flags" | "evidence" | "heard">) {
  const c = CASE.confrontation;
  return c.npc === npc && s.flags.includes("board-solved") && !s.flags.includes(CASE.doneFlag) && check(c.when, s);
}

let toastId = 0;

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** Apply effects; returns evidence newly gained. */
      const apply = (effects: Effect[]) => {
        const s = get();
        const evidence = [...s.evidence];
        const flags = [...s.flags];
        const gained: string[] = [];
        let pending = s.pending;
        let travel: { to: string; at: Point } | null = null;
        let end = false;
        for (const e of effects) {
          if ("give" in e) {
            if (!evidence.includes(e.give)) {
              evidence.push(e.give);
              gained.push(e.give);
            }
          } else if ("flag" in e) {
            if (!flags.includes(e.flag)) flags.push(e.flag);
          } else if ("open" in e) {
            pending = e.open;
          } else if ("travel" in e) {
            travel = e.travel;
          } else if ("end" in e) {
            end = true;
          }
        }
        let boardFresh = s.boardFresh;
        let boardCall = s.boardCall;
        if (CASE.board && !flags.includes("board-unlocked") && CASE.boardNeeds.every((n) => evidence.includes(n.evidence))) {
          flags.push("board-unlocked");
          boardFresh = true;
          boardCall = true;
        }
        set({
          evidence,
          flags,
          reveals: [...s.reveals, ...gained],
          pending,
          boardFresh,
          boardCall,
          ...(travel ? { location: travel.to, spawn: travel.at, hover: null } : {}),
        });
        if (end) say(CASE.outro, { then: "act-done" });
      };

      const say = (lines: Line[], opts: Partial<Dialogue> = {}) => set({ dialogue: { lines, i: 0, menu: false, effects: [], ...opts } });

      const afterOverlays = () => {
        const s = get();
        if (s.reveals.length || s.dialogue) return;
        if (!s.pending) {
          // First time playing: how to play, once the opening lines are done.
          if (s.screen === "play" && !s.modal && !controlsSeen()) {
            set({ modal: "controls", hover: null });
            return;
          }
          // The last card for the board is in: a clear moment, not just a glowing button.
          if (s.boardCall && !s.modal && !s.flags.includes("board-solved")) {
            set({ boardCall: false });
            say(CASE.boardReady ?? BOARD_READY, { effects: [{ open: "board" }] });
          }
          return;
        }
        const p = s.pending;
        if (p.startsWith("choice:")) set({ pending: null, modal: "choice", choice: p.slice(7) });
        else set({ pending: null, modal: p as Modal, hover: null, ...(p === "board" ? { boardFresh: false } : {}) });
      };

      return {
        ...freshSave(),
        screen: "title",
        spawn: null,
        dialogue: null,
        reveals: [],
        modal: null,
        pending: null,
        choice: null,
        hover: null,
        near: null,
        toast: null,
        replayTick: 0,
        boardFresh: false,
        boardCall: false,
        lastHint: null,
        loadProgress: 0,
        keen: false,
        picked: null,
        arriving: false,

        begin: (fresh) => {
          if (fresh || get().startedAt === null) {
            useStoryLog.getState().clear("footprints");
            switchAct(1);
            set({ ...freshSave(), startedAt: Date.now(), spawn: CASE.start.at, screen: "play", modal: null, reveals: [], boardFresh: false, boardCall: false, lastHint: null, pending: null });
            say(CASE.intro);
          } else {
            switchAct(get().act);
            const s = get();
            const done = s.flags.includes(CASE.doneFlag);
            const resume = done ? undefined : CASE.resume?.find((r) => check(r.when, s));
            set({ screen: done ? "act-done" : "play", spawn: null, dialogue: null, modal: null, reveals: [], pending: resume?.open ?? null });
            afterOverlays();
          }
        },

        startAct: (n) => {
          switchAct(n);
          const s = get();
          set({
            act: n,
            location: CASE.start.location,
            spawn: CASE.start.at,
            flags: s.flags.filter((f) => !ACT_FLAGS.includes(f)),
            actStart: { ...s.stats },
            hintLevel: {},
            screen: "play",
            modal: null,
            reveals: [],
            pending: null,
            boardFresh: false,
            boardCall: false,
            lastHint: null,
          });
          say(CASE.intro);
        },

        replayAct: () => {
          const n = get().act;
          const before = Object.entries(ACTS).filter(([k]) => Number(k) < n).map(([, c]) => JSON.stringify(c.conversations) + JSON.stringify([c.locations, c.board, c.confrontation, c.reenactment, c.choices, c.match]));
          const known = (id: string) => before.some((t) => t.includes(`"${id}"`));
          set((s) => ({
            flags: s.flags.filter(known),
            evidence: s.evidence.filter((id) => before.some((t) => t.includes(`{"give":"${id}"}`))),
            heard: s.heard.filter((h) => !(h.split(":")[0] in CASE.conversations)),
            met: s.met.filter((m) => !(m in CASE.conversations)),
            examined: s.examined.filter((x) => !(x.split(":")[0] in CASE.locations)),
            stats: { ...s.actStart },
          }));
          get().startAct(n);
        },

        travel: (to, at) => set({ location: to, spawn: at, hover: null }),

        examine: (locationId, hotspotId) => {
          const spot = CASE.locations[locationId]?.hotspots.find((h) => h.id === hotspotId);
          if (!spot) return;
          const s = get();
          const v = spot.variants.find((x) => check(x.when, s)) ?? spot.variants[spot.variants.length - 1];
          const key = `${locationId}:${hotspotId}`;
          if (!s.examined.includes(key)) set({ examined: [...s.examined, key] });
          say(v.lines, { effects: v.effects ?? [] });
        },

        talk: (npc) => {
          const conv = CASE.conversations[npc];
          if (!conv) return;
          const s = get();
          const first = !s.met.includes(npc);
          if (first) set({ met: [...s.met, npc] });
          say(first ? conv.greeting : conv.again, { npc });
        },

        ask: (topicId) => {
          const d = get().dialogue;
          if (!d?.npc) return;
          if (topicId === "__confront") {
            set({ dialogue: null, modal: "confront" });
            return;
          }
          const topic = CASE.conversations[d.npc].topics.find((t) => t.id === topicId);
          if (!topic) return;
          const key = `${d.npc}:${topic.id}`;
          const heard = get().heard;
          if (!heard.includes(key)) set({ heard: [...heard, key] });
          say([{ who: "detective", text: topic.ask }, ...topic.lines], { npc: d.npc, effects: topic.effects ?? [] });
        },

        leaveConversation: () => {
          set({ dialogue: null });
          afterOverlays();
        },

        advance: () => {
          const d = get().dialogue;
          if (!d || d.menu) return;
          if (d.i < d.lines.length - 1) {
            set({ dialogue: { ...d, i: d.i + 1 } });
            return;
          }
          // Lines finished.
          if (d.effects.length) apply(d.effects);
          if (d.then === "act-done") {
            set({ dialogue: null, screen: "act-done" });
            return;
          }
          if (d.npc) set({ dialogue: { ...d, effects: [], menu: true } });
          else {
            set({ dialogue: null });
            afterOverlays();
          }
        },

        closeReveal: () => {
          set({ reveals: get().reveals.slice(1) });
          afterOverlays();
        },

        openModal: (m) => set({ modal: m, hover: null, ...(m === "board" ? { boardFresh: false } : {}) }),
        closeModal: () => {
          set({ modal: null });
          afterOverlays();
        },

        wrong: () => set({ stats: { ...get().stats, wrong: get().stats.wrong + 1 } }),

        solveReenactment: () => {
          const r = CASE.reenactment!;
          if (!r.replay) {
            set({ modal: null });
            say(r.solved, { effects: r.effects });
            return;
          }
          set({ modal: null, replayTick: get().replayTick + 1 });
          // Let the replay play before Wren speaks.
          setTimeout(() => say(r.solved, { effects: r.effects }), stagecraft.replayMs);
        },

        solveBoard: () => {
          set({ modal: null });
          say(CASE.board!.outro, { effects: CASE.board!.effects });
        },

        finishConfrontation: () => {
          set({ modal: null });
          // A confrontation that opens something next (the finale's last question) doesn't end the act itself.
          const c = CASE.confrontation;
          const more = c.effects.some((e) => "open" in e);
          say(c.outro, { effects: c.effects, then: more ? undefined : "act-done" });
        },

        resolveChoice: () => {
          const c = CASE.choices?.[get().choice ?? ""];
          set({ modal: null, choice: null, picked: null });
          if (c) apply(c.effects);
          afterOverlays();
        },

        solveMatch: () => {
          set({ modal: null });
          if (CASE.match) say(CASE.match.solved, { effects: CASE.match.effects });
        },

        finishTrail: () => {
          set({ modal: null });
          if (CASE.trail) say(CASE.trail.solved, { effects: CASE.trail.effects });
        },

        hint: () => {
          const s = get();
          if (s.dialogue || s.modal) return;
          const obj = currentObjective(s);
          if (!obj) return;
          const picked = pickLead(CASE, obj.when, s);
          const plain = picked ? sayAction(CASE, picked.lead.action) : null;
          // Gathering cards: hint at the card the footprints lead to; each card keeps its own count.
          const card = picked && "evidence" in picked.goal ? CASE.boardNeeds.find((n) => n.evidence === (picked.goal as { evidence: string }).evidence) : undefined;
          const key = card ? `${obj.id}:${card.evidence}` : obj.id;
          const list = [...new Set([...(card ? [card.hint] : obj.hints), plain].filter((t): t is string => !!t?.trim()))];
          if (!list.length) list.push("Open the deduction board.");
          // Gentle first, then plainer; never the same line twice in a row.
          const level = s.hintLevel[key] ?? 0;
          let i = Math.min(level, list.length - 1);
          if (list[i] === s.lastHint && list.length > 1) i = i === list.length - 1 ? i - 1 : i + 1;
          const text = list[i];
          set({
            hintLevel: { ...s.hintLevel, [key]: level + 1 },
            stats: { ...s.stats, hints: s.stats.hints + 1 },
            lastHint: text,
          });
          say([{ who: "wren", text }]);
        },

        setHover: (hover) => set({ hover }),
        setNear: (near) => set({ near }),
        toastMsg: (text) => {
          const id = ++toastId;
          set({ toast: { text, id } });
          setTimeout(() => {
            if (get().toast?.id === id) set({ toast: null });
          }, 5200);
        },
        backToTitle: () => set({ screen: "title", dialogue: null, modal: null, reveals: [], choice: null }),
        markBookSeen: (open) => set({ bookSeen: [...new Set([...(get().bookSeen ?? []), ...open])] }),
      };
    },
    {
      name: "curio-case-01",
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: (old) => ({ ...(old as Saved), act: 1, actStart: { wrong: 0, hints: 0 } }),
      onRehydrateStorage: () => (s) => {
        if (s) switchAct(s.act);
      },
      partialize: (s): Saved => ({
        act: s.act,
        location: s.location,
        evidence: s.evidence,
        flags: s.flags,
        heard: s.heard,
        met: s.met,
        examined: s.examined,
        stats: s.stats,
        actStart: s.actStart,
        hintLevel: s.hintLevel,
        bookSeen: s.bookSeen ?? [],
        startedAt: s.startedAt,
      }),
    },
  ),
);

/** True while something on screen should stop the detective from walking. */
export function isLocked(s: GameState) {
  return s.screen !== "play" || !!s.dialogue || s.reveals.length > 0 || s.modal !== null;
}

/** Rank from mistakes and hints, never from speed. */
export function rank(stats: Saved["stats"]) {
  const score = stats.wrong + stats.hints * 0.5;
  if (score <= 1) return "Chief Inspector";
  if (score <= 4) return "Inspector";
  if (score <= 8) return "Sergeant";
  return "Constable";
}

/** Mistakes and hints in the current act only. */
export function actStats(s: Pick<Saved, "stats" | "actStart">) {
  return { wrong: s.stats.wrong - s.actStart.wrong, hints: s.stats.hints - s.actStart.hints };
}

// Lets play-tests reach any act, place and overlay from the browser console (development only).
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  (window as unknown as { __game: Record<string, unknown> }).__game = {
    store: useGame,
    acts: ACTS,
    case: () => CASE,
    /** Where Wren's plainest hint and the glowing footprints point right now. */
    lead: () => {
      const s = useGame.getState();
      const o = currentObjective(s);
      return o ? pickLead(CASE, o.when, s) : null;
    },
  };
}
