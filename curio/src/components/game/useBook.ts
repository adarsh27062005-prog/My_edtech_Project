"use client";

import { useMemo } from "react";
import { ACTS, CASE, currentObjective, useGame } from "@/game/state/store";
import { pickLead } from "@/game/state/lead";
import { bookState, whatsNext, type BookState, type StoryText } from "@/game/book/story";
import { footprintsBook } from "@/game/book/footprints";
import { useStoryText } from "@/game/book/useStoryText";

export interface Book {
  chapter: typeof footprintsBook;
  /** null while loading, "missing" if the chapter text hasn't been added. */
  text: StoryText | null | "missing";
  state: BookState | null;
  next: string;
  /** Paragraphs open now that the player hasn't seen yet. */
  fresh: number[];
}

/** The story book for this chapter: which paragraphs are open, which are new, and what's next. */
export function useBook(): Book {
  const chapter = footprintsBook;
  const text = useStoryText(chapter.file);
  const evidence = useGame((s) => s.evidence);
  const flags = useGame((s) => s.flags);
  const heard = useGame((s) => s.heard);
  const location = useGame((s) => s.location);
  const seen = useGame((s) => s.bookSeen);

  return useMemo(() => {
    if (!text || text === "missing") return { chapter, text, state: null, next: "", fresh: [] };
    const state = bookState(text, chapter, ACTS, { evidence, flags });
    // The card the game is leading to right now, so "what's next" matches the lead.
    const s = { evidence, flags, heard, location };
    const obj = currentObjective(s);
    const picked = obj ? pickLead(CASE, obj.when, s) : null;
    const card = picked && "evidence" in picked.goal ? CASE.evidence[(picked.goal as { evidence: string }).evidence] : undefined;
    const next = whatsNext(chapter, state, card?.facts ?? null);
    const fresh = state.open.flatMap((o, i) => (o && !(seen ?? []).includes(i) ? [i] : []));
    return { chapter, text, state, next, fresh };
  }, [chapter, text, evidence, flags, heard, location, seen]);
}
