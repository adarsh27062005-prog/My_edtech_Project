"use client";

import { useEffect, useRef, useState } from "react";

/** A small leather-bound book: the chapter's book, drawn so it stays sharp at any size. */
export function BookGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={className} aria-hidden>
      <defs>
        <linearGradient id="bk-leather" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6e4129" />
          <stop offset="0.55" stopColor="#4a2a1b" />
          <stop offset="1" stopColor="#2f1a11" />
        </linearGradient>
        <linearGradient id="bk-spine" x1="0" x2="1">
          <stop offset="0" stopColor="#2a160d" />
          <stop offset="1" stopColor="#4a2a1b" />
        </linearGradient>
      </defs>
      {/* Page block, seen at the fore-edge and the foot. */}
      <path d="M8 4.5h28.5a1.5 1.5 0 0 1 1.5 1.5v37a1.5 1.5 0 0 1-1.5 1.5H8z" fill="#efe3c6" />
      <path d="M35.6 6.5v36M36.8 6.5v36" stroke="#c9b48c" strokeWidth="0.5" />
      {/* Cover and spine. */}
      <rect x="3" y="2" width="31.5" height="42" rx="2" fill="url(#bk-leather)" />
      <rect x="3" y="2" width="5.5" height="42" rx="2" fill="url(#bk-spine)" />
      <path d="M8.5 2v42" stroke="#1f100a" strokeWidth="0.6" opacity="0.6" />
      {/* Gold tooling. */}
      <rect x="11" y="5.5" width="20.5" height="35" rx="1" fill="none" stroke="#d8a95a" strokeWidth="0.8" opacity="0.85" />
      <rect x="12.6" y="7.1" width="17.3" height="31.8" rx="0.6" fill="none" stroke="#d8a95a" strokeWidth="0.4" opacity="0.6" />
      <path d="M15.5 17.5h11.5M17 20.5h8.5" stroke="#e7bf73" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M21.25 26.5l2 2.2-2 2.2-2-2.2z" fill="#e7bf73" />
      <path d="M4.5 10h2.5M4.5 36h2.5" stroke="#d8a95a" strokeWidth="0.7" opacity="0.8" />
    </svg>
  );
}

/**
 * The book button under the sound switches. It carries a badge while there are pages the
 * player hasn't read, and bobs once when new ones arrive.
 */
export function BookButton({ fresh, onOpen, disabled }: { fresh: number; onOpen: () => void; disabled: boolean }) {
  const last = useRef(fresh);
  const [bob, setBob] = useState(0);
  useEffect(() => {
    if (fresh > last.current) setBob((b) => b + 1);
    last.current = fresh;
  }, [fresh]);

  return (
    <button
      type="button"
      data-book-icon
      onClick={onOpen}
      disabled={disabled}
      aria-label={fresh ? `Book: ${fresh} new ${fresh === 1 ? "paragraph" : "paragraphs"} (J)` : "Book (J)"}
      className="lamp-focus group relative flex items-center gap-[0.6cqw] rounded-[0.4cqw] bg-[rgba(14,12,18,0.72)] py-[0.45cqw] pl-[0.55cqw] pr-[0.55cqw] shadow-[0_0.4cqw_1.4cqw_rgba(0,0,0,0.4)] backdrop-blur-[2px] transition-colors hover:bg-[rgba(40,34,44,0.9)]"
    >
      <span className="pointer-events-none absolute right-full top-1/2 mr-[0.6cqw] -translate-y-1/2 whitespace-nowrap rounded-[0.3cqw] bg-[rgba(14,12,18,0.85)] px-[0.7cqw] py-[0.35cqw] text-[0.95cqw] text-[#efe7da] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
        Book <span className="ml-[0.3cqw] text-[#efe7da]/55">J</span>
      </span>
      <span key={bob} className={`block ${bob ? "book-bob" : ""}`}>
        <BookGlyph className="h-[3.3cqw] w-auto drop-shadow-[0_0.2cqw_0.3cqw_rgba(0,0,0,0.5)] transition-transform duration-200 group-hover:-translate-y-[0.15cqw] group-hover:-rotate-3" />
      </span>
      {fresh > 0 && (
        <span className="pulse-lamp absolute -right-[0.55cqw] -top-[0.55cqw] flex h-[1.5cqw] min-w-[1.5cqw] items-center justify-center rounded-full bg-lamp px-[0.35cqw] text-[0.85cqw] font-semibold tabular-nums text-[#21170c] shadow-[0_0_0.6cqw_rgba(241,184,90,0.7)]">
          {fresh}
        </span>
      )}
    </button>
  );
}
