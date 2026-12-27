"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { sfx } from "@/game/audio/sound";
import { useCloseKey } from "../fullscreen";

/**
 * The book every chapter shares: an open book whose pages turn. Chapters give it the text
 * (`flow`), a front cover, and a paper style; the shell does the rest.
 *
 * The text flows through a hidden strip of page-sized columns; each page on screen is a window
 * onto one column, so text breaks across pages the way a printed book does. It opens by flying
 * out of the chapter's book icon (`[data-book-icon]`) and swinging its cover open; it closes by
 * shrinking back into the icon. Pages turn with the arrow keys, A/D, clicks or the buttons.
 */
export interface BookShellProps {
  /** The text, in reading order. Page 0 is the opening page (end it with [break-after:column]). */
  flow: React.ReactNode;
  /** The front cover, shown until it swings open. */
  cover: React.ReactNode;
  /** Open at the page holding the element with this data-at value (else page 0). */
  openAt: string | null;
  /** One line under the book: what comes next. */
  next: React.ReactNode;
  /** Running heads for the left and right pages. */
  heads: [string, string];
  /** Extra class on the book root: sets the paper, binding and text box (see globals.css). */
  look?: string;
  /** Classes for the text itself (font, size, line height). */
  textClass: string;
  onClose: () => void;
}

type Turn = { dir: 1 | -1 } | null;
type Phase = "fly" | "opening" | "ready" | "closing";

export default function BookShell({ flow, cover, openAt, next, heads, look = "", textClass, onClose }: BookShellProps) {
  // Measure: how many pages the text fills, and which page each anchor starts on.
  const measure = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ pages: number; pageOf: Record<string, number> } | null>(null);
  useLayoutEffect(() => {
    const el = measure.current;
    if (!el) return;
    const run = () => {
      const tw = el.clientWidth;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const step = tw + gap;
      const left = el.getBoundingClientRect().left;
      const pageOf: Record<string, number> = {};
      el.querySelectorAll<HTMLElement>("[data-at]").forEach((p) => {
        pageOf[p.dataset.at!] = Math.floor((p.getBoundingClientRect().left - left + 2) / step);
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
  if (spread === null && layout) setSpread(Math.floor((openAt ? (layout.pageOf[openAt] ?? 0) : 0) / 2));
  const s = Math.min(spread ?? 0, spreads - 1);

  const [turn, setTurn] = useState<Turn>(null);
  // Focus the book itself, so a stray Enter or Space presses nothing behind it (or the Close button).
  const dialog = useRef<HTMLDivElement>(null);
  const closeKey = useCloseKey("J");
  useEffect(() => dialog.current?.focus({ preventScroll: true }), []);
  const reduced = useRef(prefersReducedMotion());

  // Opening: the closed book flies out of the icon, then its cover swings open. Closing: back in.
  const [phase, setPhase] = useState<Phase>(() => (prefersReducedMotion() ? "ready" : "fly"));
  const bookEl = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (phase !== "fly") return;
    const el = bookEl.current!;
    const m = toIcon(el);
    if (!m) {
      // No icon to fly from: just fade the closed book in.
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
    const el = bookEl.current;
    const m = reduced.current || !el ? null : toIcon(el);
    if (!m || !el) return onClose();
    setPhase("closing");
    const { b, i } = m;
    const dx = i.left + i.width / 2 - (b.left + b.width / 2);
    const dy = i.top + i.height / 2 - (b.top + b.height / 2);
    const sc = Math.max(0.03, (i.width * 0.7) / b.width);
    el.getAnimations().forEach((x) => x.cancel());
    el.style.transformOrigin = "50% 50%";
    el.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${sc}) rotate(-6deg)`, opacity: 0.2 }], {
      duration: 380,
      easing: "cubic-bezier(0.5, 0, 0.75, 0.4)",
      fill: "forwards",
    }).onfinish = () => onClose();
    overlay.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: "forwards" });
  }, [phase, onClose]);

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
      if (!fwd && !back) {
        // The book is modal: keys must not reach the game or the dialogue behind it.
        // Tab still moves focus, and Enter or Space still press the focused button.
        if (k !== "Tab") e.stopImmediatePropagation();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      go(fwd ? 1 : -1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [go, shut]);

  const pages = layout?.pages ?? 1;
  const page = (k: number, side: "left" | "right") => <Page k={k} side={side} pages={pages} flow={flow} heads={heads} textClass={textClass} />;
  const L = 2 * s;
  const R = 2 * s + 1;
  // While a leaf turns, the pages under it already show where it is going.
  const baseLeft = turn?.dir === -1 ? L - 2 : L;
  const baseRight = turn?.dir === 1 ? R + 2 : R;
  const lastNumbered = pages - 1;
  const shown = [L, R].filter((k) => k > 0 && k <= lastNumbered);

  return (
    <div className="absolute inset-0 z-40" onClick={shut}>
      <div ref={overlay} className="fade absolute inset-0 backdrop-blur-[3px] bg-[radial-gradient(ellipse_at_50%_45%,rgba(20,14,10,0.72),rgba(6,5,8,0.92))]" />
      <div
        ref={dialog}
        tabIndex={-1}
        className="absolute inset-0 flex flex-col items-center justify-center outline-none"
        role="dialog"
        aria-modal="true"
        aria-label="Book"
      >
        <div ref={bookEl} className={`book relative ${look}`} onClick={(e) => e.stopPropagation()}>
          {/* Hidden copy of the text, used only to measure pages. */}
          <div aria-hidden className="pointer-events-none invisible absolute left-0 top-0">
            <div ref={measure} className={`book-strip ${textClass}`}>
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
              <div className="book-spine pointer-events-none absolute inset-y-0 left-1/2 w-[2.4cqw] -translate-x-1/2" />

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
            {/* A ribbon marks the place. */}
            <div className="book-ribbon pointer-events-none absolute -top-[3.4cqh] left-[56%] h-[6cqh] w-[1.2cqw] shadow-[0_0.3cqw_0.6cqw_rgba(0,0,0,0.4)] [clip-path:polygon(0_0,50%_16%,100%_0,100%_100%,0_100%)]" />
          </div>

          {/* The front cover, until it has swung open. Its inside is the left half of the open book. */}
          {(phase === "fly" || phase === "opening") && (
            <div
              className={`book-leaf absolute inset-y-0 left-1/2 w-1/2 ${phase === "opening" ? "turn-cover" : ""}`}
              onAnimationEnd={(e) => e.target === e.currentTarget && setPhase("ready")}
            >
              <div className="book-face book-face-front absolute inset-0">
                {cover}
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
          <p aria-live="polite" className="min-w-0 flex-1 font-fell text-[max(1.3cqw,10.5px)] italic leading-snug text-lamp-soft">
            {next}
          </p>
          <div className="flex items-center gap-[0.8cqw]">
            <NavButton label="Previous pages" onClick={() => go(-1)} disabled={s === 0 || !!turn}>
              ‹
            </NavButton>
            <span className="min-w-[9cqw] text-center text-[max(1.02cqw,10.5px)] tabular-nums text-[#ece4d6]/75">
              {!layout ? "" : shown.length === 0 ? "Opening page" : `Page ${shown.join("–")} of ${lastNumbered}`}
            </span>
            <NavButton label="Next pages" onClick={() => go(1)} disabled={s >= spreads - 1 || !!turn}>
              ›
            </NavButton>
          </div>
          <div className="flex flex-1 justify-end">
            <button
              onClick={shut}
              className="rounded-[0.4cqw] bg-white/8 px-[1.2cqw] py-[0.5cqw] text-[max(1.05cqw,10.5px)] text-[#ece4d6] ring-1 ring-white/15 transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-lamp"
            >
              Close <span className="ml-[0.4cqw] text-[#ece4d6]/50 pointer-coarse:hidden">{closeKey}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function toIcon(el: HTMLElement) {
  const icon = document.querySelector<HTMLElement>("[data-book-icon]");
  if (!icon) return null;
  const i = icon.getBoundingClientRect();
  if (!i.width) return null;
  return { b: el.getBoundingClientRect(), i };
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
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
function Page({ k, side, pages, flow, heads, textClass }: { k: number; side: "left" | "right"; pages: number; flow: React.ReactNode; heads: [string, string]; textClass: string }) {
  const has = k >= 0 && k < pages;
  return (
    <div data-page={has ? k : undefined} className={`book-paper ${side === "left" ? "book-left" : "book-right"} relative h-[var(--ph)] w-[var(--pw)] overflow-hidden`}>
      {has && k > 0 && (
        <div className={`book-head book-head-top absolute top-[3.2cqh] font-fell text-[max(0.95cqw,10.5px)] italic ${side === "left" ? "left-[3.3cqw]" : "right-[3.3cqw]"}`}>
          {side === "left" ? heads[0] : heads[1]}
        </div>
      )}
      {has && (
        <div className="absolute left-[var(--tx)] top-[var(--ty)] h-[var(--th)] w-[var(--tw)] overflow-hidden">
          <div className={`book-strip ${textClass}`} style={{ transform: `translateX(calc(${-k} * (var(--tw) + var(--gap))))` }}>
            {flow}
          </div>
        </div>
      )}
      {has && k > 0 && (
        <div className={`book-head book-folio absolute bottom-[3.2cqh] font-fell text-[max(1.05cqw,10.5px)] ${side === "left" ? "left-[3.3cqw]" : "right-[3.3cqw]"}`}>{k}</div>
      )}
    </div>
  );
}
