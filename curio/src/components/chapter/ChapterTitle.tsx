"use client";

import Link from "next/link";
import { AudioSwitches, TitleButton } from "./controls";

/**
 * The opening screen every chapter uses, whatever its framework, so they all read the same:
 * Curio and a way back to the chapters at the top left; then, down the left, the chapter's
 * title, one short blurb, Begin (or Continue and Start again), the music and sound switches,
 * and the book it follows. Only the background and the title's typeface belong to the chapter.
 *
 * Sits inside the chapter's `.stage`, above whatever the chapter paints behind it.
 */
export default function ChapterTitle({
  title,
  titleClassName,
  blurb,
  source,
  noun,
  started,
  onBegin,
  ready = true,
  loading,
  background,
}: {
  title: string;
  /** The chapter's display typeface, e.g. "font-fell" or "font-rozha". */
  titleClassName: string;
  blurb: string;
  /** "Based on …", without a closing full stop. */
  source: string;
  /** What the player starts: "case", "job", … ("Begin the case", "Continue the case"). */
  noun: string;
  started: boolean;
  /** fresh = start from the beginning. */
  onBegin: (fresh: boolean) => void;
  ready?: boolean;
  /** Shown on the main button while the chapter is still loading. */
  loading?: string;
  background?: React.ReactNode;
}) {
  return (
    <div data-menu className="absolute inset-0 z-40 [font-family:var(--font-literata),Georgia,serif]">
      {background}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,9,14,0.92)_0%,rgba(10,9,14,0.7)_38%,rgba(10,9,14,0)_70%)]" />
      <div className="absolute left-[2.6cqw] top-[2.4cqw] flex items-baseline gap-[1.6cqw]">
        <span className="font-fell text-[max(1.5cqw,11px)] text-[#d8cfbf]">Curio</span>
        <Link
          href="/chapters"
          transitionTypes={["step-out"]}
          className="lamp-focus relative text-[max(1cqw,10.5px)] text-[#a99f90] before:absolute before:-inset-x-[1cqw] before:-inset-y-[1.6cqw] pointer-coarse:text-[max(1.5cqw,11px)] underline decoration-dotted underline-offset-4 hover:text-[#ece4d6]"
        >
          All chapters
        </Link>
      </div>
      <div className="absolute left-[7cqw] top-1/2 max-w-[44cqw] -translate-y-1/2">
        <h1 className={`rise text-[6.4cqw] leading-[0.95] text-[#f6eee0] [text-shadow:0_0.3cqw_2cqw_rgba(0,0,0,0.6)] ${titleClassName}`}>{title}</h1>
        <p className="rise mt-[1.6cqw] max-w-[34cqw] text-[max(1.45cqw,11px)] leading-relaxed text-[#ddd4c4]" style={{ animationDelay: "120ms" }}>
          {blurb}
        </p>
        <div className="rise mt-[2.6cqw] flex items-center gap-[1cqw]" style={{ animationDelay: "240ms" }}>
          {started ? (
            <>
              <TitleButton primary onClick={() => onBegin(false)} disabled={!ready}>
                {ready ? `Continue the ${noun}` : (loading ?? "Loading…")}
              </TitleButton>
              <TitleButton tone="quiet" onClick={() => onBegin(true)} disabled={!ready}>
                Start again
              </TitleButton>
            </>
          ) : (
            <TitleButton primary onClick={() => onBegin(true)} disabled={!ready}>
              {ready ? `Begin the ${noun}` : (loading ?? "Loading…")}
            </TitleButton>
          )}
        </div>
        <div className="rise mt-[2cqw]" style={{ animationDelay: "300ms" }}>
          <AudioSwitches framed />
        </div>
        <p className="rise mt-[2.6cqw] text-[max(1cqw,10.5px)] italic pointer-coarse:text-[max(1.4cqw,11px)] text-[#a99f90]" style={{ animationDelay: "360ms" }}>
          {source}. Best with sound on.
        </p>
      </div>
    </div>
  );
}
