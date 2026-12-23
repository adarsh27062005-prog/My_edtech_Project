"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { job01 } from "./jobs/job01";
import type { Job } from "./types";
import { useStoryLog } from "../components/chapter/logStore";

export const JOB: Job = job01;

/** The alarm meter: this many wrong answers in one room and the guards sweep past. */
export const ALARM_MAX = 5;

type Screen = "title" | "map" | "room" | "debrief";

interface RoomScore {
  wrong: number;
  hints: number;
  sweeps: number;
}

interface Saved {
  screen: Screen;
  room: number;
  beat: number;
  /** Which letter the player gave each named unknown, e.g. { house: "x", garden: "y" }. */
  bind: Record<string, string>;
  alarm: number;
  scores: RoomScore[];
  /** Rooms finished, so the map can show the route so far. */
  cleared: number;
  /** Notebook notes the player has already seen, so new ones can be marked. */
  notesSeen: string[];
  /** Exam tips found by looking round the rooms. */
  tips: string[];
}

interface State extends Saved {
  /** Bumps when the guards sweep, so the UI can flash. */
  sweepTick: number;
  /** The notebook is open (not saved). */
  notebook: boolean;
  setNotebook: (open: boolean) => void;
  /** "Story so far" is open (not saved). */
  log: boolean;
  setLog: (open: boolean) => void;
  begin: () => void;
  enterRoom: () => void;
  next: () => void;
  wrong: () => boolean;
  hint: () => void;
  setBind: (b: Record<string, string>) => void;
  markNotesSeen: (ids: string[]) => void;
  foundTip: (id: string) => void;
  restart: () => void;
}

const fresh = (): Saved => ({
  screen: "title",
  room: 0,
  beat: 0,
  bind: {},
  alarm: 0,
  scores: JOB.rooms.map(() => ({ wrong: 0, hints: 0, sweeps: 0 })),
  cleared: 0,
  notesSeen: [],
  tips: [],
});

const bump = (scores: RoomScore[], room: number, f: (s: RoomScore) => RoomScore) => scores.map((s, i) => (i === room ? f(s) : s));

export const useHeist = create<State>()(
  persist(
    (set, get) => ({
      ...fresh(),
      sweepTick: 0,
      notebook: false,
      setNotebook: (notebook) => set({ notebook }),
      log: false,
      setLog: (log) => set({ log }),
      begin: () => {
        const s = get();
        set({ screen: s.cleared > 0 || s.beat > 0 ? "map" : "room" });
      },
      enterRoom: () => set({ screen: "room" }),
      next: () => {
        const { room, beat } = get();
        if (beat + 1 < JOB.rooms[room].beats.length) return set({ beat: beat + 1 });
        const cleared = Math.max(get().cleared, room + 1);
        if (room + 1 >= JOB.rooms.length) return set({ cleared, screen: "debrief" });
        set({ room: room + 1, beat: 0, alarm: 0, cleared, screen: "map" });
      },
      /** A wrong answer: the alarm rises. Returns true if that set off a sweep. */
      wrong: () => {
        const { alarm, room, scores } = get();
        const sweep = alarm + 1 >= ALARM_MAX;
        set({
          alarm: sweep ? 0 : alarm + 1,
          scores: bump(scores, room, (s) => ({ ...s, wrong: s.wrong + 1, sweeps: s.sweeps + (sweep ? 1 : 0) })),
          sweepTick: sweep ? get().sweepTick + 1 : get().sweepTick,
        });
        return sweep;
      },
      hint: () => set({ scores: bump(get().scores, get().room, (s) => ({ ...s, hints: s.hints + 1 })) }),
      setBind: (bind) => set({ bind }),
      markNotesSeen: (ids) => {
        const seen = new Set(get().notesSeen);
        if (ids.every((i) => seen.has(i))) return;
        ids.forEach((i) => seen.add(i));
        set({ notesSeen: [...seen] });
      },
      foundTip: (id) => set((s) => (s.tips.includes(id) ? s : { tips: [...s.tips, id] })),
      restart: () => {
        useStoryLog.getState().clear("heist");
        set({ ...fresh(), screen: "room" });
      },
    }),
    {
      name: `curio-heist-${JOB.id}`,
      version: 2,
      // Version 2 added Nani's lessons, so a saved place in a room no longer points at the same beat.
      migrate: (old) => ({ ...(old as Saved), beat: 0, alarm: 0 }),
      // A save that points at a step which isn't there starts that room again.
      merge: (saved, now) => {
        const s = { ...now, ...(saved as Partial<Saved> | undefined) };
        const room = JOB.rooms[s.room] ? s.room : 0;
        return { ...s, room, beat: JOB.rooms[room].beats[s.beat] ? s.beat : 0 };
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s): Saved => ({
        screen: s.screen === "debrief" ? "debrief" : "title",
        room: s.room,
        beat: s.beat,
        bind: s.bind,
        alarm: s.alarm,
        scores: s.scores,
        cleared: s.cleared,
        notesSeen: s.notesSeen ?? [],
        tips: s.tips ?? [],
      }),
    },
  ),
);

/** How cleanly the job went, for the debrief. */
export function rank(scores: RoomScore[]) {
  const wrong = scores.reduce((a, s) => a + s.wrong, 0);
  const hints = scores.reduce((a, s) => a + s.hints, 0);
  const sweeps = scores.reduce((a, s) => a + s.sweeps, 0);
  const cost = wrong + hints * 0.5 + sweeps * 2;
  const title = cost <= 4 ? "Ghost" : cost <= 12 ? "Professional" : cost <= 24 ? "Lucky" : "Noisy, but home";
  const line =
    cost <= 4
      ? "Nobody in that house will ever know you were there."
      : cost <= 12
        ? "A clean job. Nani has already started telling the story."
        : cost <= 24
          ? "A few bells rang, but the deed is home."
          : "Every guard in Bombay heard you. The deed is home anyway.";
  return { wrong, hints, sweeps, title, line };
}

// Lets play-tests jump between beats from the browser console (development only).
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  (window as unknown as { __heist: typeof useHeist }).__heist = useHeist;
}
