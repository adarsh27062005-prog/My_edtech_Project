"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { case01 as CASE, boardNeeds } from "../case/case01";
import type { Cond, Effect, Line, Point, Topic } from "../case/types";

type Screen = "title" | "play" | "act-done";
type Modal = null | "casebook" | "board" | "reenact" | "confront";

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
  location: string;
  evidence: string[];
  flags: string[];
  heard: string[];
  met: string[];
  examined: string[];
  stats: { wrong: number; hints: number };
  hintLevel: Record<string, number>;
  startedAt: number | null;
}

interface Live {
  screen: Screen;
  spawn: Point | null;
  dialogue: Dialogue | null;
  reveals: string[];
  modal: Modal;
  pendingPuzzle: boolean;
  hover: { label: string; kind: "look" | "talk" | "go" | "hint"; x: number; y: number } | null;
  toast: { text: string; id: number } | null;
  /** Bumped to ask the scene to play the haunting replay. */
  replayTick: number;
  boardFresh: boolean;
  loadProgress: number;
}

interface Actions {
  begin: (fresh: boolean) => void;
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
  hint: () => void;
  setHover: (h: Live["hover"]) => void;
  toastMsg: (text: string) => void;
  backToTitle: () => void;
}

export type GameState = Saved & Live & Actions;

const freshSave = (): Saved => ({
  location: CASE.start.location,
  evidence: [],
  flags: [],
  heard: [],
  met: [],
  examined: [],
  stats: { wrong: 0, hints: 0 },
  hintLevel: {},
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
  return CASE.objectives.find((o) => check(o.when, s)) ?? null;
}

/** Topics the detective can raise with an NPC right now. */
export function topicsFor(npc: string, s: Pick<Saved, "flags" | "evidence" | "heard">): Topic[] {
  const conv = CASE.conversations[npc];
  if (!conv) return [];
  return conv.topics.filter((t) => check(t.when, s));
}

export function canConfront(npc: string, s: Pick<Saved, "flags">) {
  return (
    CASE.confrontation.npc === npc &&
    s.flags.includes("board-solved") &&
    !s.flags.includes("mrs-hall-convinced")
  );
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
        let puzzle = false;
        for (const e of effects) {
          if ("give" in e && !evidence.includes(e.give)) {
            evidence.push(e.give);
            gained.push(e.give);
          } else if ("flag" in e && !flags.includes(e.flag)) {
            flags.push(e.flag);
          } else if ("puzzle" in e) {
            puzzle = true;
          }
        }
        let boardFresh = s.boardFresh;
        if (!flags.includes("board-unlocked") && boardNeeds.every((n) => evidence.includes(n.evidence))) {
          flags.push("board-unlocked");
          boardFresh = true;
        }
        set({
          evidence,
          flags,
          reveals: [...s.reveals, ...gained],
          pendingPuzzle: s.pendingPuzzle || puzzle,
          boardFresh,
        });
        if (boardFresh && !s.boardFresh) get().toastMsg("Your deduction board is ready. Open it from the top of the screen.");
      };

      const say = (lines: Line[], opts: Partial<Dialogue> = {}) =>
        set({ dialogue: { lines, i: 0, menu: false, effects: [], ...opts } });

      const afterOverlays = () => {
        const s = get();
        if (s.reveals.length || s.dialogue) return;
        if (s.pendingPuzzle) set({ pendingPuzzle: false, modal: "reenact" });
      };

      return {
        ...freshSave(),
        screen: "title",
        spawn: null,
        dialogue: null,
        reveals: [],
        modal: null,
        pendingPuzzle: false,
        hover: null,
        toast: null,
        replayTick: 0,
        boardFresh: false,
        loadProgress: 0,

        begin: (fresh) => {
          if (fresh || get().startedAt === null) {
            set({ ...freshSave(), startedAt: Date.now(), spawn: CASE.start.at, screen: "play", modal: null, reveals: [], boardFresh: false });
            say(CASE.intro);
          } else {
            const done = get().flags.includes(CASE.doneFlag);
            set({ screen: done ? "act-done" : "play", spawn: null, dialogue: null, modal: null, reveals: [] });
          }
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
        closeModal: () => set({ modal: null }),

        wrong: () => set({ stats: { ...get().stats, wrong: get().stats.wrong + 1 } }),

        solveReenactment: () => {
          set({ modal: null, replayTick: get().replayTick + 1 });
          // Let the replay play before Wren speaks.
          setTimeout(() => say(CASE.reenactment.solved, { effects: CASE.reenactment.effects }), 2600);
        },

        solveBoard: () => {
          set({ modal: null });
          say(CASE.board.outro, { effects: CASE.board.effects });
        },

        finishConfrontation: () => {
          set({ modal: null });
          say(CASE.confrontation.outro, { effects: CASE.confrontation.effects, then: "act-done" });
        },

        hint: () => {
          const s = get();
          if (s.dialogue || s.modal) return;
          const obj = currentObjective(s);
          if (!obj) return;
          const level = s.hintLevel[obj.id] ?? 0;
          let text: string;
          if (obj.id === "gather") {
            const missing = boardNeeds.find((n) => !s.evidence.includes(n.evidence));
            text = missing?.hint ?? "Open the deduction board.";
          } else {
            text = obj.hints[Math.min(level, 2)];
          }
          set({
            hintLevel: { ...s.hintLevel, [obj.id]: level + 1 },
            stats: { ...s.stats, hints: s.stats.hints + 1 },
          });
          say([{ who: "wren", text }]);
        },

        setHover: (hover) => set({ hover }),
        toastMsg: (text) => {
          const id = ++toastId;
          set({ toast: { text, id } });
          setTimeout(() => {
            if (get().toast?.id === id) set({ toast: null });
          }, 5200);
        },
        backToTitle: () => set({ screen: "title", dialogue: null, modal: null, reveals: [] }),
      };
    },
    {
      name: "curio-case-01",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (s): Saved => ({
        location: s.location,
        evidence: s.evidence,
        flags: s.flags,
        heard: s.heard,
        met: s.met,
        examined: s.examined,
        stats: s.stats,
        hintLevel: s.hintLevel,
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

export { CASE };
