"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * "Story so far": every line a chapter has shown, so the player can read back what was said.
 * Each chapter keeps its own log under its own key; starting the chapter afresh clears it.
 */
export type LogEntry =
  | { kind: "line"; who: string; color?: string; text: string }
  | { kind: "place"; text: string }
  | { kind: "note"; title: string; text: string };

const MAX = 500;

interface LogState {
  logs: Record<string, LogEntry[]>;
  add: (chapter: string, e: LogEntry) => void;
  clear: (chapter: string) => void;
}

const same = (a: LogEntry | undefined, b: LogEntry) => !!a && JSON.stringify(a) === JSON.stringify(b);

export const useStoryLog = create<LogState>()(
  persist(
    (set, get) => ({
      logs: {},
      add: (chapter, e) => {
        const list = get().logs[chapter] ?? [];
        // The newest entry of the same kind: a line shown again (after closing a window over it)
        // is not said twice, and a place gets one heading until the player moves somewhere else.
        const lastOfKind = [...list].reverse().find((x) => x.kind === e.kind);
        if (same(lastOfKind, e)) return;
        set({ logs: { ...get().logs, [chapter]: [...list, e].slice(-MAX) } });
      },
      clear: (chapter) => set({ logs: { ...get().logs, [chapter]: [] } }),
    }),
    { name: "curio-story-log", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

/** Adds an entry from outside React (stores, effects). */
export const logLine = (chapter: string, e: LogEntry) => useStoryLog.getState().add(chapter, e);
