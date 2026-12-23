"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useStoryLog } from "../components/chapter/logStore";
import { bench01 } from "./jobs/bench01";
import { taunts } from "./jobs/night";
import type { Job } from "./types";

export const JOB: Job = bench01;

/** Spare parts in Bua's tin. Burning something costs one. */
export const TIN = 10;

type Screen = "title" | "map" | "stall" | "bench" | "end";

interface Saved {
  screen: Screen;
  stall: number;
  beat: number;
  /** Stalls lit so far. */
  lit: number;
  /** Parts burnt. */
  burnt: number;
  wrong: number;
  hints: number;
  /** Predictions made before the key went in, and how many came true. */
  calls: number;
  called: number;
  /** Times Babu has come to look at his watch. */
  peeks: number;
  /** Notebook notes already looked at. */
  notesSeen: string[];
  /** Exam tips found by looking round the 3D fair. */
  tips: string[];
}

interface State extends Saved {
  /** Babu has looked in, and this is what he says (not saved). */
  taunt: number | null;
  tauntOver: () => void;
  /** The notebook is open (not saved). */
  notebook: boolean;
  setNotebook: (open: boolean) => void;
  markNotesSeen: (ids: string[]) => void;
  foundTip: (id: string) => void;
  /** Bua's own bench, for trying things out, and back to the fair. */
  tinker: (open: boolean) => void;
  /** "Story so far" is open (not saved). */
  log: boolean;
  setLog: (open: boolean) => void;
  begin: () => void;
  enter: () => void;
  next: () => void;
  burn: () => void;
  miss: () => void;
  hint: () => void;
  call: (right: boolean) => void;
  restart: () => void;
}

const fresh = (): Saved => ({ screen: "title", stall: 0, beat: 0, lit: 0, burnt: 0, wrong: 0, hints: 0, calls: 0, called: 0, peeks: 0, notesSeen: [], tips: [] });

export const useWorkshop = create<State>()(
  persist(
    (set, get) => ({
      ...fresh(),
      taunt: null,
      tauntOver: () => set({ taunt: null }),
      log: false,
      setLog: (log) => set({ log }),
      notebook: false,
      setNotebook: (notebook) => set({ notebook }),
      markNotesSeen: (ids) => {
        const seen = new Set(get().notesSeen);
        if (ids.every((id) => seen.has(id))) return;
        ids.forEach((id) => seen.add(id));
        set({ notesSeen: [...seen] });
      },
      foundTip: (id) => {
        if (!get().tips.includes(id)) set({ tips: [...get().tips, id] });
      },
      tinker: (open) => set({ screen: open ? "bench" : get().lit >= JOB.stalls.length ? "end" : "map" }),
      begin: () => {
        const s = get();
        set({ screen: s.lit >= JOB.stalls.length ? "end" : s.lit > 0 || s.beat > 0 ? "map" : "stall" });
      },
      enter: () => set({ screen: "stall" }),
      next: () => {
        const { stall, beat, wrong, burnt, peeks } = get();
        const coming = JOB.stalls[stall].beats[beat + 1];
        if (coming) {
          // After every few slips Babu looks in, between two beats, from the bet until he's met his match.
          const due = stall >= 1 && stall <= 5 && peeks < Math.min(stall, taunts.length) && wrong + burnt >= (peeks + 1) * 4;
          const free = !["say", "proof", "switch"].includes(coming.kind);
          return set({ beat: beat + 1, ...(due && free ? { taunt: peeks, peeks: peeks + 1 } : {}) });
        }
        const lit = Math.max(get().lit, stall + 1);
        if (stall + 1 >= JOB.stalls.length) return set({ lit, screen: "end" });
        set({ stall: stall + 1, beat: 0, lit, screen: "map" });
      },
      burn: () => set({ burnt: get().burnt + 1 }),
      miss: () => set({ wrong: get().wrong + 1 }),
      hint: () => set({ hints: get().hints + 1 }),
      call: (right) => set({ calls: get().calls + 1, called: get().called + (right ? 1 : 0) }),
      restart: () => {
        useStoryLog.getState().clear("mela");
        set({ ...fresh(), taunt: null, screen: "stall" });
      },
    }),
    {
      name: `curio-workshop-${JOB.id}`,
      version: 5,
      // New beats have been added inside the stalls. A finished stall stays lit; start the next one from its beginning.
      migrate: (old, from) => {
        const s = old as Partial<Saved>;
        const lit = from >= 2 ? (s.lit ?? 0) : 0;
        return (lit ? { ...fresh(), ...s, stall: Math.min(lit, JOB.stalls.length - 1), beat: 0, lit } : fresh()) as unknown as State;
      },
      // A save that points at a step which isn't there starts that stall again.
      merge: (saved, now) => {
        const s = { ...now, ...(saved as Partial<Saved> | undefined) };
        const stall = JOB.stalls[s.stall] ? s.stall : 0;
        return { ...s, stall, beat: JOB.stalls[stall].beats[s.beat] ? s.beat : 0 };
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s): Saved => ({
        screen: "title",
        stall: s.stall,
        beat: s.beat,
        lit: s.lit,
        burnt: s.burnt,
        wrong: s.wrong,
        hints: s.hints,
        calls: s.calls,
        called: s.called,
        peeks: s.peeks,
        notesSeen: s.notesSeen,
        tips: s.tips,
      }),
    },
  ),
);

// Lets play-tests jump between beats from the browser console (development only).
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  (window as unknown as { __workshop: typeof useWorkshop }).__workshop = useWorkshop;
}
