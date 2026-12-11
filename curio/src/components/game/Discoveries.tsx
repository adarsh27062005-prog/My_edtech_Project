"use client";

import { useEffect } from "react";
import { isLocked, openings, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";

const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * When a conversation or a clue opens something up elsewhere (a new question for someone, a new
 * thing to try somewhere), a short note says so once the talking is over, with a soft chime.
 * Every step then shows it led somewhere, even when it gave no card.
 */
export default function Discoveries() {
  useEffect(() => {
    const keys = () => new Set(openings(useGame.getState()).map((o) => o.key));
    let before = keys();
    let queue: { key: string; text: string; ask: boolean }[] = [];

    const flush = () => {
      const s = useGame.getState();
      if (!queue.length || isLocked(s)) return;
      // Only what is still open: a question already asked in the meantime needs no note.
      const open = new Set(openings(s).map((o) => o.key));
      const fresh = queue.filter((q) => open.has(q.key));
      queue = [];
      if (!fresh.length) return;
      const people = [...new Set(fresh.filter((f) => f.ask).map((f) => f.text))];
      const places = [...new Set(fresh.filter((f) => !f.ask).map((f) => f.text))];
      const parts = [];
      if (people.length) parts.push(`New ${people.length > 1 ? "questions" : "question"} for ${and(people)}.`);
      if (places.length) parts.push(`Something new to try in ${and(places)}.`);
      s.toastMsg(parts.join(" "));
      sfx.lead();
    };

    return useGame.subscribe((s, prev) => {
      // A new act, or a fresh start: what is open now is the starting point, not news.
      if (s.act !== prev.act || s.screen !== prev.screen || s.heard.length < prev.heard.length || s.evidence.length < prev.evidence.length) {
        before = keys();
        queue = [];
        return;
      }
      if (s.flags !== prev.flags || s.evidence !== prev.evidence || s.heard !== prev.heard) {
        const now = openings(s);
        for (const o of now) if (!before.has(o.key)) queue.push({ ...o, ask: o.key.startsWith("ask:") });
        before = new Set(now.map((o) => o.key));
      }
      if (!isLocked(s) && isLocked(prev)) setTimeout(flush, 350);
    });
  }, []);
  return null;
}
