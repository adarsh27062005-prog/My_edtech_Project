"use client";

import type { CSSProperties } from "react";
import { CASE } from "@/game/state/store";
import type { Evidence } from "@/game/case/types";

const STAGE_W = 1376;
const STAGE_H = 768;

/** Background-painting crop used as an evidence illustration. */
export function cropStyle(art: Evidence["art"]): CSSProperties {
  const px = STAGE_W === art.w ? 0 : (art.x / (STAGE_W - art.w)) * 100;
  const py = STAGE_H === art.h ? 0 : (art.y / (STAGE_H - art.h)) * 100;
  return {
    backgroundImage: `url(/game/bg/${art.bg}.webp)`,
    backgroundSize: `${(STAGE_W / art.w) * 100}% ${(STAGE_H / art.h) * 100}%`,
    backgroundPosition: `${px}% ${py}%`,
  };
}

/**
 * Head-and-shoulders crop of a character's full-length painting.
 * `toward` is the side the speaker should face.
 */
export function Portrait({
  who,
  toward = "right",
  className = "",
  zoom = 2.6,
}: {
  who: string;
  toward?: "left" | "right";
  className?: string;
  /** How much taller than the box the full figure is drawn; 1 shows the whole person. */
  zoom?: number;
}) {
  const c = CASE.characters[who];
  if (!c) return null;
  // Someone who can't be seen: only a faint ripple in the air where he stands.
  if (!c.art)
    return (
      <div className={`${/\babsolute\b/.test(className) ? "" : "relative"} ${className}`} aria-hidden>
        <div className="unseen absolute inset-x-[18%] top-[8%] bottom-0 rounded-[50%_50%_12%_12%/30%_30%_8%_8%]" />
      </div>
    );
  const flip = c.faces !== toward;
  return (
    // Callers may position it absolutely; only default to `relative` when they don't.
    <div className={`overflow-hidden ${/\babsolute\b/.test(className) ? "" : "relative"} ${className}`} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/game/ch/${c.art}.webp`}
        alt=""
        draggable={false}
        className="absolute left-1/2 top-0 max-w-none"
        style={{ height: `${zoom * 100}%`, transform: `translateX(-50%) scaleX(${flip ? -1 : 1})` }}
      />
    </div>
  );
}

export function EvidenceCard({
  id,
  size = "md",
  showSummary = true,
  className = "",
}: {
  id: string;
  size?: "sm" | "md" | "lg";
  showSummary?: boolean;
  className?: string;
}) {
  const e = CASE.evidence[id];
  if (!e) return null;
  const pad = size === "lg" ? "p-[1.4cqw]" : size === "md" ? "p-[0.9cqw]" : "p-[0.55cqw]";
  return (
    <div className={`paper relative flex flex-col rounded-[3px] shadow-[0_0.6cqw_1.6cqw_rgba(0,0,0,0.45)] ${pad} ${className}`}>
      <div className={`rounded-[2px] bg-ink/40 shadow-[inset_0_0_0_1px_rgba(43,36,32,0.35)] ${size === "lg" ? "aspect-[16/10] w-full pointer-coarse:w-[82%]" : "aspect-[16/10] w-full"}`} style={cropStyle(e.art)} />
      <div
        className={`font-fell mt-[0.6cqw] leading-tight ${size === "lg" ? "text-[2.3cqw]" : size === "md" ? "text-[max(1.45cqw,11px)]" : "text-[max(1.05cqw,10.5px)]"}`}
      >
        {e.title}
      </div>
      {showSummary && (
        <p className={`mt-[0.4cqw] text-paper-ink/85 ${size === "lg" ? "text-[max(1.3cqw,10.5px)] leading-relaxed" : "text-[max(0.98cqw,10.5px)] leading-snug"}`}>
          {e.summary}
        </p>
      )}
      {size !== "sm" && (
        <div className="mt-auto pt-[0.6cqw] text-[max(0.8cqw,10.5px)] italic text-paper-ink/60">Footprints without Feet, {e.page}</div>
      )}
    </div>
  );
}

export function speakerName(who: string) {
  if (who === "narration") return null;
  return CASE.characters[who]?.name ?? who;
}

export function Button({
  children,
  onClick,
  tone = "lamp",
  disabled,
  className = "",
  autoFocus,
  finish,
  first,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  tone?: "lamp" | "quiet" | "paper";
  disabled?: boolean;
  className?: string;
  autoFocus?: boolean;
  /** Marks the button that ends a puzzle, so the keyboard highlight can jump to it. */
  finish?: boolean;
  /** Where the first arrow press lands. */
  first?: boolean;
}) {
  const tones = {
    lamp: "bg-lamp text-[#21170c] hover:bg-lamp-soft",
    quiet: "bg-white/8 text-[#ece4d6] hover:bg-white/15 ring-1 ring-white/15",
    paper: "bg-paper-ink text-paper hover:bg-[#45392f]",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      data-finish={finish || undefined}
      data-first={first || undefined}
      className={`lamp-focus rounded-[0.35cqw] px-[1.5cqw] py-[0.6cqw] text-[max(1.15cqw,10.5px)] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${className}`}
    >
      {children}
    </button>
  );
}
