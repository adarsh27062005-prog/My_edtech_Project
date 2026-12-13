"use client";

import type { Extract } from "@/exam/types";
import { useStoryText } from "@/game/book/useStoryText";

/** The passage of an extract question. Without the story text on this computer, it says where to read it. */
export default function Passage({ extract }: { extract: Extract }) {
  const story = useStoryText(extract.file);
  if (story === null) return <p className="mt-3 min-h-24 opacity-60">Opening the book…</p>;
  if (story === "missing")
    return (
      <p className="mt-3 rounded-sm border-l-4 border-[#231d18]/30 bg-[#f3eee0] px-4 py-3 leading-relaxed">
        Open your textbook at {extract.page}. Read from “{extract.start}…” to “…{extract.end}”.
      </p>
    );
  return (
    <blockquote className="mt-3 flex flex-col gap-2 border-l-4 border-[#231d18]/30 bg-[#f3eee0] px-4 py-3 leading-relaxed">
      {story.paragraphs.slice(extract.from, extract.to + 1).map((p, i) => (
        <p key={i}>{p.text}</p>
      ))}
      <footer className="text-sm opacity-70">
        {story.title}, {extract.page}
      </footer>
    </blockquote>
  );
}
