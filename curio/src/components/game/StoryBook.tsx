"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import type { StoryParagraph, StoryPart } from "@/game/book/story";
import { useBook, type Book } from "./useBook";

type Block = { kind: "open"; i: number; p: StoryParagraph } | { kind: "closed"; from: number; count: number; parts: StoryPart[]; page: number };
type Turn = { dir: 1 | -1 } | null;

/**
 * The chapter as an open book. The text flows through a hidden strip of page-sized columns;
 * each page on screen is a window onto one column, so paragraphs break across pages the way a
 * printed book does. Pages turn with the arrow keys, by clicking a page, or with the buttons.
 */
export default function StoryBook() {
  const close = useGame((s) => s.closeModal);
  const markSeen = useGame((s) => s.markBookSeen);
  const act = useGame((s) => s.act);
  const book = useBook();
  const { state, next, fresh } = book;

  // What is new as the book opens keeps its mark for this visit; it counts as seen on closing.
  const [freshAtOpen, setFreshAtOpen] = useState<number[] | null>(null);
  if (freshAtOpen === null && state) setFreshAtOpen(fresh);
  const openNow = useRef<number[]>([]);
  useEffect(() => {
    openNow.current = state ? state.open.flatMap((o, i) => (o ? [i] : [])) : [];
  });
  useEffect(() => {
    sfx.page();
    return () => markSeen(openNow.current);
  }, [markSeen]);

  const flow = useMemo(() => <Flow book={book} act={act} fresh={freshAtOpen ?? []} />, [book, act, freshAtOpen]);

  // Measure: how many pages the text fills, and which page each paragraph starts on.
  const measure = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ pages: number; pageOf: Record<number, number> } | null>(null);
  useLayoutEffect(() => {
    const el = measure.current;
    if (!el) return;
    const run = () => {
      const tw = el.clientWidth;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const step = tw + gap;
      const left = el.getBoundingClientRect().left;
      const pageOf: Record<number, number> = {};
      el.querySelectorAll<HTMLElement>("[data-i]").forEach((p) => {
        pageOf[Number(p.dataset.i)] = Math.floor((p.getBoundingClientRect().left - left + 2) / step);
      });
      setLayout({ pages: Math.max(1, Math.round((el.scrollWidth + gap) / step)), pageOf });
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(el);
    document.fonts?.ready.then(run);
    return () => ro.disconnect();
  }, [flow]);

  const spreads = layout ? Math.ceil(layout.pages / 2) : 1;
  const [spread, setSpread] = useState<number | null>(null);
  // Open at the first new paragraph, else where the reader has got to.
  if (spread === null && layout && state && freshAtOpen) {
    const openIdx = state.open.flatMap((o, i) => (o ? [i] : []));
    const target = freshAtOpen[0] ?? openIdx[openIdx.length - 1];
    setSpread(target === undefined ? 0 : Math.floor((layout.pageOf[target] ?? 0) / 2));
  }
  const s = Math.min(spread ?? 0, spreads - 1);

  const [turn, setTurn] = useState<Turn>(null);
  const reduced = useRef(prefersReducedMotion());

  // Opening: the closed book flies out of the icon, then its cover swings open. Closing: back in.
  const [phase, setPhase] = useState<"fly" | "opening" | "ready" | "closing">(() => (prefersReducedMotion() ? "ready" : "fly"));
  const bookEl = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const toIcon = () => {
    const el = bookEl.current;
    const icon = document.querySelector<HTMLElement>("[data-book-icon]");
    if (!el || !icon) return null;
    const b = el.getBoundingClientRect();
    const i = icon.getBoundingClientRect();
    return { b, i };
  };
  useLayoutEffect(() => {
    if (phase !== "fly") return;
    const m = toIcon();
    const el = bookEl.current!;
    if (!m) {
      // No icon to fly from (it is hidden mid-dialogue): just fade the closed book in.
      const f = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      f.onfinish = () => setPhase("opening");
      return () => f.cancel();
    }
    const { b, i } = m;
    const half = b.width / 2;
    // The closed book is the right half; it lands centred, a quarter-width left of where it opens.
    const dx = i.left + i.width / 2 - (b.left + b.width * 0.75);
    const dy = i.top + i.height / 2 - (b.top + b.height / 2);
    const sc = Math.max(0.04, (i.width * 0.7) / half);
    el.style.transformOrigin = "75% 50%";
    const a = el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${sc}) rotate(-6deg)`, opacity: 0.6 },
        { transform: `translate(${-half / 2}px, 0) scale(1) rotate(0deg)`, opacity: 1 },
      ],
      { duration: 560, easing: "cubic-bezier(0.2, 0.75, 0.25, 1)", fill: "forwards" },
    );
    a.onfinish = () => setPhase("opening");
    return () => a.cancel();
  }, [phase]);
  useLayoutEffect(() => {
    if (phase !== "opening") return;
    const el = bookEl.current!;
    const half = el.getBoundingClientRect().width / 2;
    sfx.page();
    const a = el.animate([{ transform: `translate(${-half / 2}px, 0)` }, { transform: "translate(0, 0)" }], {
      duration: 820,
      easing: "cubic-bezier(0.45, 0.05, 0.3, 1)",
      fill: "forwards",
    });
    return () => a.cancel();
  }, [phase]);
  const shut = useCallback(() => {
    if (phase === "closing") return;
    const m = reduced.current ? null : toIcon();
    if (!m) return close();
    setPhase("closing");
    const { b, i } = m;
    const dx = i.left + i.width / 2 - (b.left + b.width / 2);
    const dy = i.top + i.height / 2 - (b.top + b.height / 2);
    const sc = Math.max(0.03, (i.width * 0.7) / b.width);
    const el = bookEl.current!;
    el.getAnimations().forEach((x) => x.cancel());
    el.style.transformOrigin = "50% 50%";
    el.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${sc}) rotate(-6deg)`, opacity: 0.2 }], {
      duration: 380,
      easing: "cubic-bezier(0.5, 0, 0.75, 0.4)",
      fill: "forwards",
    }).onfinish = () => close();
    overlay.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: "forwards" });
  }, [phase, close]);
  const go = useCallback(
    (dir: 1 | -1) => {
      if (turn || !layout || phase !== "ready") return;
      if (s + dir < 0 || s + dir >= spreads) return;
      sfx.page();
      if (reduced.current) setSpread(s + dir);
      else setTurn({ dir });
    },
    [turn, layout, s, spreads, phase],
  );
  const endTurn = () => {
    if (!turn) return;
    setSpread(s + turn.dir);
    setTurn(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === "Escape" || k === "j" || k === "J") {
        e.preventDefault();
        e.stopImmediatePropagation();
        shut();
        return;
      }
      const fwd = k === "ArrowRight" || k === "PageDown" || k === "d" || k === "D";
      const back = k === "ArrowLeft" || k === "PageUp" || k === "a" || k === "A";
      if (!fwd && !back) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      go(fwd ? 1 : -1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [go, shut]);

  const pages = layout?.pages ?? 1;
  const page = (k: number, side: "left" | "right") => <Page k={k} side={side} pages={pages} flow={flow} />;
  const L = 2 * s;
  const R = 2 * s + 1;
  // While a leaf turns, the pages under it already show where it is going.
  const baseLeft = turn?.dir === -1 ? L - 2 : L;
  const baseRight = turn?.dir === 1 ? R + 2 : R;
  const lastNumbered = pages - 1;
  const shown = [L, R].filter((k) => k > 0 && k <= lastNumbered);

  return (
    <div className="absolute inset-0 z-40" onClick={shut}>
      <div ref={overlay} className="fade absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(20,14,10,0.72),rgba(6,5,8,0.92))]" />
      <div className="absolute inset-0 flex flex-col items-center justify-center" role="dialog" aria-label="Book">
        <div ref={bookEl} className="book relative" onClick={(e) => e.stopPropagation()}>
          {/* Hidden copy of the text, used only to measure pages. */}
          <div aria-hidden className="pointer-events-none invisible absolute left-0 top-0">
            <div ref={measure} className="book-strip text-[1.2cqw] leading-[1.62]">
              {flow}
            </div>
          </div>

          <div
            className="book-cover relative flex rounded-[0.9cqw] p-[0.9cqw]"
            style={phase === "ready" || phase === "closing" ? undefined : { clipPath: "inset(-20% -10% -10% 50%)" }}
          >
            <div className="book-edge-left my-[0.5cqh] w-[0.45cqw] rounded-l-[0.3cqw]" />
            <div className="relative flex">
              <div className={s > 0 ? "cursor-pointer" : ""} onClick={() => go(-1)}>
                {page(baseLeft, "left")}
              </div>
              <div className={`book-turnable relative ${s < spreads - 1 ? "cursor-pointer" : ""}`} onClick={() => go(1)}>
                {page(baseRight, "right")}
                {s < spreads - 1 && !turn && <div className="book-corner pointer-events-none absolute bottom-0 right-0 h-[2.2cqw] w-[2.2cqw]" />}
              </div>
              {/* The spine. */}
              <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[2.4cqw] -translate-x-1/2 bg-[linear-gradient(to_right,transparent,rgba(40,24,10,0.28)_45%,rgba(30,18,8,0.4)_50%,rgba(40,24,10,0.28)_55%,transparent)]" />

              {turn && (
                <>
                  {/* Shadow the turning leaf casts on the page it uncovers. */}
                  <div
                    className={`book-cast pointer-events-none absolute inset-y-0 w-1/2 ${turn.dir === 1 ? "right-0 bg-[linear-gradient(to_left,transparent,rgba(30,18,8,0.28))]" : "left-0 bg-[linear-gradient(to_right,transparent,rgba(30,18,8,0.28))]"}`}
                  />
                  <div
                    className={`book-leaf absolute inset-y-0 w-1/2 ${turn.dir === 1 ? "turn-next left-1/2" : "turn-prev left-0"}`}
                    onAnimationEnd={(e) => e.target === e.currentTarget && endTurn()}
                  >
                    <div className="book-face book-face-front absolute inset-0">
                      {turn.dir === 1 ? page(R, "right") : page(L, "left")}
                      <div className={`book-shade absolute inset-0 ${turn.dir === 1 ? "bg-[linear-gradient(to_right,rgba(30,18,8,0.5),rgba(30,18,8,0.1))]" : "bg-[linear-gradient(to_left,rgba(30,18,8,0.5),rgba(30,18,8,0.1))]"}`} />
                    </div>
                    <div className="book-face book-face-back absolute inset-0">
                      {turn.dir === 1 ? page(R + 1, "left") : page(L - 1, "right")}
                      <div className={`book-shade absolute inset-0 ${turn.dir === 1 ? "bg-[linear-gradient(to_left,rgba(30,18,8,0.5),rgba(30,18,8,0.1))]" : "bg-[linear-gradient(to_right,rgba(30,18,8,0.5),rgba(30,18,8,0.1))]"}`} />
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="book-edge-right my-[0.5cqh] w-[0.45cqw] rounded-r-[0.3cqw]" />
            {/* A ribbon marks the book. */}
            <div className="pointer-events-none absolute -top-[3.4cqh] left-[56%] h-[6cqh] w-[1.2cqw] bg-[linear-gradient(to_right,#7c1f1a,#a3322a_50%,#7c1f1a)] shadow-[0_0.3cqw_0.6cqw_rgba(0,0,0,0.4)] [clip-path:polygon(0_0,50%_16%,100%_0,100%_100%,0_100%)]" />
          </div>

          {/* The front cover, until it has swung open. Its inside is the left half of the open book. */}
          {(phase === "fly" || phase === "opening") && (
            <div
              className={`book-leaf absolute inset-y-0 left-1/2 w-1/2 ${phase === "opening" ? "turn-cover" : ""}`}
              onAnimationEnd={(e) => e.target === e.currentTarget && setPhase("ready")}
            >
              <div className="book-face book-face-front absolute inset-0">
                <Cover title={book.text && book.text !== "missing" ? book.text.title : "Footprints without Feet"} />
                <div className="book-shade absolute inset-0 rounded-r-[0.9cqw] bg-[linear-gradient(to_right,rgba(10,5,2,0.6),rgba(10,5,2,0.2))]" />
              </div>
              <div className="book-face book-face-back absolute inset-0">
                <div className="book-cover flex h-full rounded-l-[0.9cqw] py-[0.9cqw] pl-[0.9cqw] [box-shadow:none]">
                  <div className="book-edge-left my-[0.5cqh] w-[0.45cqw] rounded-l-[0.3cqw]" />
                  {page(L, "left")}
                </div>
                <div className="book-shade absolute inset-0 rounded-l-[0.9cqw] bg-[linear-gradient(to_left,rgba(30,18,8,0.5),rgba(30,18,8,0.1))]" />
              </div>
            </div>
          )}
        </div>

        <div
          className={`mt-[3.4cqh] flex w-[70cqw] items-center gap-[2cqw] text-[#ece4d6] transition-opacity duration-300 ${phase === "ready" ? "opacity-100" : "opacity-0"}`}
          onClick={(e) => e.stopPropagation()}
        >
          <p aria-live="polite" className="min-w-0 flex-1 font-fell text-[1.3cqw] italic leading-snug text-lamp-soft">{next}</p>
          <div className="flex items-center gap-[0.8cqw]">
            <NavButton label="Previous pages" onClick={() => go(-1)} disabled={s === 0 || !!turn}>
              ‹
            </NavButton>
            <span className="min-w-[9cqw] text-center text-[1.02cqw] tabular-nums text-[#ece4d6]/75">
              {!layout ? "" : shown.length === 0 ? "Opening page" : `Page ${shown.join("–")} of ${lastNumbered}`}
            </span>
            <NavButton label="Next pages" onClick={() => go(1)} disabled={s >= spreads - 1 || !!turn}>
              ›
            </NavButton>
          </div>
          <div className="flex flex-1 justify-end">
            <button
              onClick={shut}
              autoFocus
              className="rounded-[0.4cqw] bg-white/8 px-[1.2cqw] py-[0.5cqw] text-[1.05cqw] text-[#ece4d6] ring-1 ring-white/15 transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-lamp"
            >
              Close <span className="ml-[0.4cqw] text-[#ece4d6]/50">Esc</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The front cover: tooled leather with the title in gold. */
function Cover({ title }: { title: string }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-r-[0.9cqw] rounded-l-[0.25cqw] bg-[radial-gradient(130%_90%_at_40%_35%,#6b3f28_0%,#4a2a1b_55%,#2c180f_100%)] shadow-[inset_0.5cqw_0_0.8cqw_rgba(0,0,0,0.45),inset_0_0_0_0.15cqw_rgba(214,170,104,0.25)]">
      <div className="absolute inset-[1.6cqw] rounded-[0.3cqw] border border-[#d8a95a]/70" />
      <div className="absolute inset-[2.1cqw] rounded-[0.2cqw] border border-[#d8a95a]/35" />
      <div className="absolute inset-0 flex flex-col items-center justify-center px-[4cqw] text-center">
        <div className="font-fell text-[1.1cqw] italic text-[#e7bf73]/80">Chapter 5</div>
        <div className="mt-[1.6cqh] font-fell text-[2.8cqw] leading-[1.08] text-[#ecc77f] [text-shadow:0_0.1cqw_0_rgba(0,0,0,0.6),0_0_1cqw_rgba(231,191,115,0.25)]">{title}</div>
        <div className="my-[2.4cqh] text-[1cqw] text-[#d8a95a]">❦</div>
        <div className="font-fell text-[1.25cqw] italic text-[#e7bf73]/85">H.G. Wells</div>
      </div>
    </div>
  );
}

function NavButton({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled: boolean; label: string }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-[2.6cqw] w-[2.6cqw] items-center justify-center rounded-full bg-white/8 pb-[0.2cqw] text-[1.8cqw] leading-none text-[#ece4d6] ring-1 ring-white/15 transition hover:bg-white/18 focus-visible:outline-2 focus-visible:outline-lamp disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/** One page: a window onto column k of the text strip, with its running head and number. */
function Page({ k, side, pages, flow }: { k: number; side: "left" | "right"; pages: number; flow: React.ReactNode }) {
  const has = k >= 0 && k < pages;
  return (
    <div data-page={has ? k : undefined} className={`book-paper ${side === "left" ? "book-left" : "book-right"} relative h-[var(--ph)] w-[var(--pw)] overflow-hidden`}>
      {has && k > 0 && (
        <div className={`absolute top-[3.2cqh] font-fell text-[0.95cqw] italic text-[#2b2420]/55 ${side === "left" ? "left-[3.3cqw]" : "right-[3.3cqw]"}`}>
          {side === "left" ? "Footprints without Feet" : "H.G. Wells"}
        </div>
      )}
      {has && (
        <div className="absolute left-[3.3cqw] top-[8.5cqh] h-[var(--th)] w-[var(--tw)] overflow-hidden">
          <div className="book-strip text-[1.2cqw] leading-[1.62]" style={{ transform: `translateX(calc(${-k} * (var(--tw) + var(--gap))))` }}>
            {flow}
          </div>
        </div>
      )}
      {has && k > 0 && (
        <div className={`absolute bottom-[3.2cqh] font-fell text-[1.05cqw] text-[#2b2420]/60 ${side === "left" ? "left-[3.3cqw]" : "right-[3.3cqw]"}`}>{k}</div>
      )}
    </div>
  );
}

/** The text of the book: the opening page, then every paragraph, open or locked. */
function Flow({ book, act, fresh }: { book: Book; act: number; fresh: number[] }) {
  const { chapter, text, state } = book;
  if (text === "missing")
    return (
      <p className="pt-[10cqh] text-center font-fell text-[1.3cqw] italic text-[#2b2420]/70">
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
        <div className="mt-[4cqh] font-fell text-[1.15cqw] italic text-[#2b2420]/60">Chapter 5</div>
        <h2 className="mt-[1.4cqh] font-fell text-[3cqw] leading-[1.05]">{text.title}</h2>
        <div className="mt-[1.2cqh] font-fell text-[1.25cqw] italic text-[#2b2420]/75">H.G. Wells</div>
        <div className="my-[3cqh] flex w-[60%] items-center gap-[0.8cqw] text-[#8a6a3c]">
          <span className="h-px flex-1 bg-current opacity-50" />
          <span className="text-[0.9cqw]">❦</span>
          <span className="h-px flex-1 bg-current opacity-50" />
        </div>
        {text.blurb && <p className="px-[1cqw] font-fell text-[1.3cqw] italic leading-[1.55] text-[#2b2420]/80">{text.blurb}</p>}
        <div className="mt-auto w-full pb-[1cqh]">
          <div className="h-[0.4cqw] overflow-hidden rounded-full bg-[#2b2420]/12">
            <div className="h-full rounded-full bg-[#a8752c]" style={{ width: `${(reached / total) * 100}%` }} />
          </div>
          <div className="mt-[1cqh] text-[0.98cqw] text-[#2b2420]/65">
            {reached === total ? "You have reached the whole chapter." : `You have reached ${reached} of ${total} paragraphs.`}
          </div>
          <div className="mt-[0.4cqh] text-[0.9cqw] text-[#2b2420]/50">{text.source}</div>
        </div>
      </section>

      {blocks.map((b, n) => {
        const page = pageOf(b);
        const mark =
          n === 0 || page !== pageOf(blocks[n - 1]) ? (
            <div className="keep mb-[1.2cqh] mt-[0.4cqh] flex items-center gap-[0.7cqw] font-fell text-[0.92cqw] italic text-[#2b2420]/45 [break-after:avoid]">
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
                data-i={b.i}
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
              <div className="mt-[1.2cqh] text-[0.98cqw] leading-snug text-[#2b2420]/70">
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
