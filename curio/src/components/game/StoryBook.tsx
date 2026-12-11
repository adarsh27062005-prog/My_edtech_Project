"use client";

import { useEffect, useRef, useState } from "react";
import { useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import type { StoryParagraph, StoryPart } from "@/game/book/story";
import { Button } from "./parts";
import { useBook } from "./useBook";

type Block = { kind: "open"; i: number; p: StoryParagraph } | { kind: "closed"; from: number; count: number; parts: StoryPart[]; page: number };

/**
 * The story so far: the chapter's own words, open up to where the game has reached, the rest
 * locked with a hint, a line on what's next, and new paragraphs marked since last time.
 */
export default function StoryBook() {
  const close = useGame((s) => s.closeModal);
  const markSeen = useGame((s) => s.markBookSeen);
  const act = useGame((s) => s.act);
  const { chapter, text, state, next, fresh } = useBook();
  const firstNew = useRef<HTMLDivElement>(null);

  // What is new as the book opens keeps its "New" mark for this visit; it counts as seen on closing.
  const [freshAtOpen] = useState(fresh);
  const openNow = useRef<number[]>([]);
  useEffect(() => {
    openNow.current = state ? state.open.flatMap((o, i) => (o ? [i] : [])) : [];
  });
  useEffect(() => {
    sfx.page();
    return () => markSeen(openNow.current);
  }, [markSeen]);
  const ready = !!state;
  useEffect(() => {
    if (ready) firstNew.current?.scrollIntoView({ block: "center" });
  }, [ready]);

  const isNew = (i: number) => freshAtOpen.includes(i);

  let blocks: Block[] = [];
  if (text && text !== "missing" && state) {
    text.paragraphs.forEach((p, i) => {
      if (state.open[i]) return blocks.push({ kind: "open", i, p });
      const last = blocks[blocks.length - 1];
      const part = state.partOf[i];
      if (last?.kind === "closed") {
        last.count++;
        if (part && !last.parts.includes(part)) last.parts.push(part);
      } else blocks.push({ kind: "closed", from: i, count: 1, parts: part ? [part] : [], page: p.page });
    });
  } else blocks = [];

  const total = text && text !== "missing" ? text.paragraphs.length : 0;
  const reached = state?.openCount ?? 0;

  return (
    <div className="fade absolute inset-0 z-40 flex items-center justify-center bg-[rgba(8,7,11,0.78)]" onClick={close}>
      <div
        className="paper rise relative flex h-[88cqh] w-[72cqw] flex-col overflow-hidden rounded-[0.5cqw] shadow-[0_1.5cqw_4cqw_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="The story so far"
      >
        <header className="flex items-start justify-between gap-[2cqw] border-b border-paper-ink/15 px-[3cqw] pb-[1.2cqw] pt-[2cqw]">
          <div>
            <div className="font-fell text-[1.15cqw] italic text-paper-ink/70">The story so far</div>
            <h2 className="font-fell text-[2.6cqw] leading-none">{text && text !== "missing" ? text.title : "Footprints without Feet"}</h2>
            {text && text !== "missing" && <div className="mt-[0.4cqw] text-[0.98cqw] text-paper-ink/65">{text.source}</div>}
          </div>
          <Button tone="paper" onClick={close} autoFocus>
            Close
          </Button>
        </header>

        {text === "missing" ? (
          <div className="flex flex-1 items-center justify-center px-[6cqw] text-center text-[1.25cqw] leading-relaxed text-paper-ink/75">
            The chapter text hasn&apos;t been added yet. Paste it into curio/private/footprints-ncert.txt and tell Claude.
          </div>
        ) : !state || !text ? (
          <div className="flex-1" />
        ) : (
          <>
            <div className="flex items-center gap-[1.6cqw] px-[3cqw] pt-[1.1cqw]">
              <div className="h-[0.45cqw] flex-1 overflow-hidden rounded-full bg-paper-ink/12">
                <div className="h-full rounded-full bg-[#b07a2c] transition-[width] duration-700" style={{ width: `${(reached / total) * 100}%` }} />
              </div>
              <div className="text-[1.02cqw] tabular-nums text-paper-ink/75">
                {reached} of {total} paragraphs reached
              </div>
            </div>
            <p className="mx-[3cqw] mt-[1cqw] border-l-[0.3cqw] border-[#b07a2c] bg-[#b07a2c]/10 py-[0.6cqw] pl-[1cqw] pr-[1cqw] font-fell text-[1.3cqw] italic leading-snug">{next}</p>

            <div className="flex-1 overflow-y-auto px-[3cqw] pb-[3cqw] pt-[1.4cqw]">
              <div className="mx-auto max-w-[54cqw]">
                {text.blurb && <p className="mb-[1.6cqw] font-fell text-[1.3cqw] italic leading-relaxed text-paper-ink/75">{text.blurb}</p>}
                {blocks.map((b, k) => {
                  const prevPage = k === 0 ? null : (() => {
                    const pb = blocks[k - 1];
                    return pb.kind === "open" ? pb.p.page : pb.page;
                  })();
                  const page = b.kind === "open" ? b.p.page : b.page;
                  const pageMark =
                    page !== prevPage ? (
                      <div className="mb-[0.8cqw] mt-[1.2cqw] flex items-center gap-[0.8cqw] font-fell text-[1cqw] italic text-paper-ink/50 first:mt-0">
                        <span className="h-px flex-1 bg-paper-ink/15" />
                        Page {page}
                        <span className="h-px flex-1 bg-paper-ink/15" />
                      </div>
                    ) : null;
                  if (b.kind === "open") {
                    const n = isNew(b.i);
                    const firstFresh = n && b.i === freshAtOpen[0];
                    return (
                      <div key={`o${b.i}`} ref={firstFresh ? firstNew : undefined}>
                        {pageMark}
                        <p
                          className={`mb-[1.1cqw] text-[1.32cqw] leading-[1.75] ${n ? "-ml-[1.1cqw] border-l-[0.25cqw] border-[#b07a2c] pl-[0.85cqw]" : ""}`}
                        >
                          {n && <span className="mr-[0.5cqw] rounded-[0.2cqw] bg-[#b07a2c] px-[0.35cqw] py-[0.05cqw] align-[0.15em] text-[0.8cqw] font-semibold text-paper">New</span>}
                          {b.p.text}
                        </p>
                      </div>
                    );
                  }
                  return (
                    <div key={`c${b.from}`}>
                      {pageMark}
                      <div className="mb-[1.1cqw] rounded-[0.35cqw] border border-dashed border-paper-ink/30 px-[1.4cqw] py-[1cqw]">
                        <div className="space-y-[0.45cqw]" aria-hidden>
                          {Array.from({ length: Math.min(3, b.count + 1) }, (_, j) => (
                            <div key={j} className="h-[0.55cqw] rounded-full bg-paper-ink/10" style={{ width: `${[96, 88, 62][j]}%` }} />
                          ))}
                        </div>
                        <div className="mt-[0.8cqw] text-[1.05cqw] text-paper-ink/70">
                          <span className="font-semibold">Not reached yet</span> ({b.count} {b.count === 1 ? "paragraph" : "paragraphs"}).
                          {[...new Set(b.parts.map((p) => (p.act > act ? chapter.later[p.act] : p.where)))].slice(0, 2).map((line) => (
                            <span key={line} className="block italic">
                              {line}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
