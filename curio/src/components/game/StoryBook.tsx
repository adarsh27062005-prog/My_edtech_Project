"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useGame } from "@/game/state/store";
import type { StoryParagraph, StoryPart } from "@/game/book/story";
import BookShell from "@/components/chapter/book/BookShell";
import { useBook, type Book } from "./useBook";

type Block = { kind: "open"; i: number; p: StoryParagraph } | { kind: "closed"; from: number; count: number; parts: StoryPart[]; page: number };

/** Footprints without Feet: the chapter's own words, open up to where the game has reached. */
export default function StoryBook() {
  const close = useGame((s) => s.closeModal);
  const markSeen = useGame((s) => s.markBookSeen);
  const act = useGame((s) => s.act);
  const book = useBook();
  const { text, state, next, fresh } = book;

  // What is new as the book opens keeps its mark for this visit; it counts as seen on closing.
  const [freshAtOpen, setFreshAtOpen] = useState<number[] | null>(null);
  if (freshAtOpen === null && state) setFreshAtOpen(fresh);
  const openNow = useRef<number[]>([]);
  useEffect(() => {
    openNow.current = state ? state.open.flatMap((o, i) => (o ? [i] : [])) : [];
  });
  useEffect(() => () => markSeen(openNow.current), [markSeen]);

  const flow = useMemo(() => <Flow book={book} act={act} fresh={freshAtOpen ?? []} />, [book, act, freshAtOpen]);
  // Open at the first new paragraph, else where the reader has got to.
  const openIdx = state ? state.open.flatMap((o, i) => (o ? [i] : [])) : [];
  const target = freshAtOpen?.[0] ?? openIdx[openIdx.length - 1];
  if (!state || !freshAtOpen) return null;

  return (
    <BookShell
      flow={flow}
      cover={<Cover title={text && text !== "missing" ? text.title : "Footprints without Feet"} />}
      openAt={target === undefined ? null : `p${target}`}
      next={next}
      heads={["Footprints without Feet", "H.G. Wells"]}
      textClass="text-[max(1.2cqw,10.5px)] leading-[1.62]"
      onClose={close}
    />
  );
}

/** The front cover: tooled leather with the title in gold. */
function Cover({ title }: { title: string }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-r-[0.9cqw] rounded-l-[0.25cqw] bg-[radial-gradient(130%_90%_at_40%_35%,#6b3f28_0%,#4a2a1b_55%,#2c180f_100%)] shadow-[inset_0.5cqw_0_0.8cqw_rgba(0,0,0,0.45),inset_0_0_0_0.15cqw_rgba(214,170,104,0.25)]">
      <div className="absolute inset-[1.6cqw] rounded-[0.3cqw] border border-[#d8a95a]/70" />
      <div className="absolute inset-[2.1cqw] rounded-[0.2cqw] border border-[#d8a95a]/35" />
      <div className="absolute inset-0 flex flex-col items-center justify-center px-[4cqw] text-center">
        <div className="font-fell text-[max(1.1cqw,10.5px)] italic text-[#e7bf73]/80">Chapter 5</div>
        <div className="mt-[1.6cqh] font-fell text-[2.8cqw] leading-[1.08] text-[#ecc77f] [text-shadow:0_0.1cqw_0_rgba(0,0,0,0.6),0_0_1cqw_rgba(231,191,115,0.25)]">{title}</div>
        <div className="my-[2.4cqh] text-[max(1cqw,10.5px)] text-[#d8a95a]">❦</div>
        <div className="font-fell text-[max(1.25cqw,10.5px)] italic text-[#e7bf73]/85">H.G. Wells</div>
      </div>
    </div>
  );
}

/** The text of the book: the opening page, then every paragraph, open or locked. */
function Flow({ book, act, fresh }: { book: Book; act: number; fresh: number[] }) {
  const { chapter, text, state } = book;
  if (text === "missing")
    return (
      <p className="pt-[10cqh] text-center font-fell text-[max(1.3cqw,10.5px)] italic text-[#2b2420]/70">
        The chapter text hasn&apos;t been added yet. Paste it into curio/private/footprints-ncert.txt and tell Claude.
      </p>
    );
  if (!text || !state) return null;

  const blocks: Block[] = [];
  text.paragraphs.forEach((p, i) => {
    if (state.open[i]) return blocks.push({ kind: "open", i, p });
    const last = blocks[blocks.length - 1];
    const part = state.partOf[i];
    if (last?.kind === "closed") {
      last.count++;
      if (part && !last.parts.includes(part)) last.parts.push(part);
    } else blocks.push({ kind: "closed", from: i, count: 1, parts: part ? [part] : [], page: p.page });
  });
  const total = text.paragraphs.length;
  const reached = state.openCount;
  const pageOf = (b: Block) => (b.kind === "open" ? b.p.page : b.page);

  return (
    <>
      {/* The opening page. */}
      <section className="flex h-[var(--th)] flex-col items-center text-center [break-after:column]">
        <div className="mt-[4cqh] pointer-coarse:mt-0 font-fell text-[max(1.15cqw,10.5px)] italic text-[#2b2420]/60">Chapter 5</div>
        <h2 className="mt-[1.4cqh] font-fell text-[3cqw] pointer-coarse:text-[2.6cqw] leading-[1.05]">{text.title}</h2>
        <div className="mt-[1.2cqh] font-fell text-[max(1.25cqw,10.5px)] italic text-[#2b2420]/75">H.G. Wells</div>
        <div className="my-[3cqh] pointer-coarse:my-[1.2cqh] flex w-[60%] items-center gap-[0.8cqw] text-[#8a6a3c]">
          <span className="h-px flex-1 bg-current opacity-50" />
          <span className="text-[max(0.9cqw,10.5px)]">❦</span>
          <span className="h-px flex-1 bg-current opacity-50" />
        </div>
        {text.blurb && <p className="px-[1cqw] font-fell text-[max(1.3cqw,10.5px)] italic leading-[1.55] pointer-coarse:leading-[1.35] text-[#2b2420]/80">{text.blurb}</p>}
        <div className="mt-auto w-full pb-[1cqh] pointer-coarse:leading-[1.3]">
          <div className="h-[0.4cqw] overflow-hidden rounded-full bg-[#2b2420]/12">
            <div className="h-full rounded-full bg-[#a8752c]" style={{ width: `${(reached / total) * 100}%` }} />
          </div>
          <div className="mt-[1cqh] text-[max(0.98cqw,10.5px)] text-[#2b2420]/65">
            {reached === total ? "You have reached the whole chapter." : `You have reached ${reached} of ${total} paragraphs.`}
          </div>
          <div className="mt-[0.4cqh] text-[max(0.9cqw,10.5px)] text-[#2b2420]/50">{text.source}</div>
        </div>
      </section>

      {blocks.map((b, n) => {
        const page = pageOf(b);
        const mark =
          n === 0 || page !== pageOf(blocks[n - 1]) ? (
            <div className="keep mb-[1.2cqh] mt-[0.4cqh] flex items-center gap-[0.7cqw] font-fell text-[max(0.92cqw,10.5px)] italic text-[#2b2420]/45 [break-after:avoid]">
              <span className="h-px flex-1 bg-[#2b2420]/15" />
              NCERT page {page}
              <span className="h-px flex-1 bg-[#2b2420]/15" />
            </div>
          ) : null;
        if (b.kind === "open") {
          const isNew = fresh.includes(b.i);
          const dropCap = b.i === 0;
          return (
            <div key={`o${b.i}`}>
              {mark}
              <p
                data-at={`p${b.i}`}
                lang="en"
                className={`book-text mb-[1.3cqh] ${dropCap ? "first-letter:float-left first-letter:mr-[0.12em] first-letter:mt-[0.06em] first-letter:font-fell first-letter:text-[3.5em] first-letter:leading-[0.82] first-letter:text-[#6b3f1d]" : "indent-[1.6em]"} ${isNew ? "book-new" : ""}`}
              >
                {b.p.text}
              </p>
            </div>
          );
        }
        const hints = [...new Set(b.parts.map((p) => (p.act > act ? chapter.later[p.act] : p.where)))].slice(0, 2);
        return (
          <div key={`c${b.from}`}>
            {mark}
            <div className="keep mb-[1.6cqh] rounded-[0.3cqw] border border-dashed border-[#2b2420]/28 px-[1.1cqw] py-[1.4cqh]">
              <div className="space-y-[0.9cqh]" aria-hidden>
                {[96, 90, 93, 58].slice(0, Math.min(4, b.count + 1)).map((w, j) => (
                  <div key={j} className="h-[0.5cqw] rounded-full bg-[#2b2420]/9" style={{ width: `${w}%` }} />
                ))}
              </div>
              <div className="mt-[1.2cqh] text-[max(0.98cqw,10.5px)] leading-snug text-[#2b2420]/70">
                <span className="font-semibold">Not reached yet</span> ({b.count} {b.count === 1 ? "paragraph" : "paragraphs"})
                {hints.map((line) => (
                  <span key={line} className="block italic">
                    {line}
                  </span>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
