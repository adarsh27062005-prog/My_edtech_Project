"use client";

import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { sfx } from "@/game/audio/sound";
import { JOB, useHeist } from "@/heist/store";
import type { Hints, ShowMe, Speaker } from "@/heist/types";

/** Paintings that exist in /game/bg and /game/ch. Anything else falls back to the blueprint look. */
export const PAINTED_BG = new Set(["heist-hideout", "heist-gate", "heist-laser-hall", "heist-fuse-room", "heist-study", "heist-vault", "heist-getaway"]);
export const PAINTED_CH = new Set<string>(["nani", "bunty", "seth"]);

/** An equation or expression, typeset: italic letters, real minus signs. */
export function Eq({ children, className = "" }: { children: string; className?: string }) {
  const text = children.replace(/-/g, "−").replace(/\*/g, "·");
  const parts = text.split(/([a-z])/g);
  return (
    <span className={`math whitespace-nowrap ${className}`}>{parts.map((p, i) => (/^[a-z]$/.test(p) ? <i key={i}>{p}</i> : <span key={i}>{p}</span>))}</span>
  );
}

/** Prose with maths in it: only the unknowns (standing alone) are set in italic, and minus signs fixed. */
export function Rich({ text, letters = ["x", "y"] }: { text: string; letters?: string[] }) {
  const re = new RegExp(`(?<![A-Za-z'’])([${letters.join("")}])(?![A-Za-z])`, "g");
  const parts = text.replace(/(^|\d|\s)-(\s|\d|[a-z(])/g, "$1−$2").split(re);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <i key={i} className="math">
            {p}
          </i>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function Btn({
  children,
  onClick,
  tone = "brass",
  disabled,
  className = "",
  label,
  primary,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "brass" | "ghost" | "chalk";
  disabled?: boolean;
  className?: string;
  label?: string;
  /** Enter presses this one when nothing is highlighted. */
  primary?: boolean;
}) {
  const look =
    tone === "brass"
      ? "brass-btn font-semibold"
      : tone === "chalk"
        ? "bg-[var(--chalk)] text-[var(--bp-deep)] font-semibold"
        : "border border-[var(--chalk-dim)]/50 text-[var(--chalk)] hover:bg-white/10";
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      data-primary={primary || undefined}
      onClick={() => {
        sfx.select();
        onClick?.();
      }}
      className={`heist-focus rounded-[0.5cqw] px-[1.4cqw] py-[0.55cqw] transition disabled:opacity-40 ${look} ${className}`}
    >
      {children}
    </button>
  );
}

/** A character's face: their painting if we have one, else a lettered brass medallion. */
export function Face({ who, size = 6 }: { who: Speaker; size?: number }) {
  if (who === "narration") return null;
  const c = JOB.characters[who];
  const style = { width: `${size}cqw`, height: `${size}cqw`, borderColor: c.color };
  if (PAINTED_CH.has(c.art))
    return (
      <div className="shrink-0 overflow-hidden rounded-full border-[0.25cqw] bg-[var(--bp-deep)]" style={style}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/game/ch/${c.art}.webp`} alt={c.name} className="h-[300%] w-full object-cover object-top" />
      </div>
    );
  return (
    <div
      className="font-rozha flex shrink-0 items-center justify-center rounded-full border-[0.25cqw] bg-[var(--bp-deep)]"
      style={{ ...style, color: c.color, fontSize: `${size * 0.48}cqw` }}
      aria-label={c.name}
    >
      {c.name[0]}
    </div>
  );
}

/** What Nani says about the player's last try. */
export interface Say {
  /** "slip": not a maths mistake (a stray symbol, an empty box), so no alarm, but it must still be noticed. */
  tone: "good" | "bad" | "slip" | "tell";
  text: string;
  /** Counts every reply, so the same reply twice still shows up as new. */
  n: number;
}

export function Feedback({ say }: { say: Say | null }) {
  if (!say) return <div className="min-h-[3.4cqw]" />;
  const color = say.tone === "good" ? "var(--go)" : say.tone === "bad" ? "#ff8a80" : say.tone === "tell" ? "var(--chalk)" : "#f1c76a";
  return (
    <div key={say.n} role="status" aria-live="polite" className={`flex min-h-[3.4cqw] items-center gap-[1cqw] ${say.tone === "bad" || say.tone === "slip" ? "shake" : ""}`}>
      <Face who="nani" size={3.2} />
      <p className="leading-snug" style={{ color }}>
        {say.tone === "slip" && <span className="font-semibold">Check what you typed. </span>}
        {say.text}
      </p>
    </div>
  );
}

/** Maths in `backticks` is set as maths; the rest stays as words. */
function Worked({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) =>
        i % 2 ? (
          <span key={i} className="math whitespace-nowrap text-[var(--chalk)]">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * Help, a step at a time: a nudge, then the next step spelled out, then "Show me how", a worked
 * walkthrough of the method for a player who is new to it. Each step is asked for.
 */
export function HintBox({ hints, show, bind = {} }: { hints: Hints; show?: ShowMe; bind?: Record<string, string> }) {
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const hint = useHeist((s) => s.hint);
  const fill = (t: string) => t.replace(/\{(\w+)\}/g, (m, k: string) => bind[k] ?? m);
  const last = show && show.length ? 3 : 2;
  const ask = () => {
    sfx.select();
    hint();
    setShown(shown + 1);
    if (shown + 1 === 3) setOpen(true);
  };
  const link =
    "heist-focus text-[max(0.9em,10.5px)] text-[var(--brass)] underline decoration-dotted underline-offset-4 hover:text-[#f1c76a] pointer-coarse:py-[1.4cqw] pointer-coarse:text-[1.1em]";
  // Docked at the foot of the screen, below the bench, so it leaves the answer boxes clear.
  const panel = show && (
    <div
      role="region"
      data-menu-part
      aria-label="Show me how"
      className="rise absolute bottom-[2.5cqh] right-[2cqw] z-20 w-[44cqw] rounded-[0.6cqw] border border-[var(--brass)]/60 bg-[var(--bp-deep)]/97 px-[1.4cqw] pb-[1cqw] pt-[1cqw] text-left shadow-[0_1cqw_3cqw_rgba(0,0,0,0.6)]"
    >
      <div className="mb-[0.6cqw] flex items-center justify-between gap-[1cqw]">
        <div className="flex items-center gap-[0.8cqw]">
          <Face who="nani" size={2.8} />
          <p className="font-rozha text-[1.1em] text-[var(--brass)]">Show me how</p>
        </div>
        <button type="button" onClick={() => setOpen(false)} className="heist-focus text-[max(0.85em,10.5px)] text-[var(--chalk-dim)] underline decoration-dotted underline-offset-4 hover:text-[var(--chalk)]">
          Hide
        </button>
      </div>
      <ol className="flex flex-col gap-[0.45cqw]">
        {show.map((line, i) => (
          <li key={i} className="flex gap-[0.8cqw] text-[max(0.95em,10.5px)] leading-snug">
            <span className="mt-[0.05cqw] flex h-[max(1.6cqw,15px)] w-[max(1.6cqw,15px)] shrink-0 items-center justify-center rounded-full bg-[var(--brass)] text-[max(0.8em,10.5px)] font-semibold text-[var(--bp-deep)]">
              {i + 1}
            </span>
            <span>
              <Worked text={fill(line)} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
  return (
    <div className="flex flex-col items-end gap-[0.5cqw]">
      {shown < last ? (
        <button type="button" className={link} onClick={ask}>
          {shown === 0 ? "Ask Nani for a hint" : shown === 1 ? "Still stuck? One more" : "Show me how, step by step"}
        </button>
      ) : (
        !open && (
          <button type="button" className={link} onClick={() => setOpen(true)}>
            Show me how again
          </button>
        )
      )}
      {shown > 0 && shown < 3 && (
        <div className="max-w-[34cqw] rounded-[0.5cqw] border border-[var(--brass)]/40 bg-[var(--bp-deep)]/80 px-[1cqw] py-[0.6cqw] text-[max(0.92em,10.5px)] leading-snug">
          {fill(shown === 1 ? hints[0] : hints[1])}
        </div>
      )}
      {shown === 3 && open && panel && createPortal(panel, document.querySelector(".stage.heist") ?? document.body)}
    </div>
  );
}

/** The bench every puzzle sits on. */
export function Bench({
  prompt,
  children,
  say,
  hints,
  show,
  bind,
  solved,
  onDone,
  wide,
}: {
  prompt: ReactNode;
  children: ReactNode;
  say: Say | null;
  hints?: Hints;
  show?: ShowMe;
  bind?: Record<string, string>;
  solved: boolean;
  onDone: () => void;
  wide?: boolean;
}) {
  return (
    <div className="absolute inset-x-0 top-[9cqh] bottom-[2.5cqh] flex items-start justify-center">
      <section
        data-menu
        className={`blueprint relative flex max-h-full flex-col gap-[1cqw] rounded-[0.8cqw] border border-[var(--chalk-dim)]/30 px-[2.2cqw] py-[1.6cqw] shadow-[0_1.5cqw_4cqw_rgba(0,0,0,0.55)] ${wide ? "w-[92cqw]" : "w-[78cqw]"}`}
      >
        <h2 className="text-[1.15em] font-medium leading-snug">{prompt}</h2>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <div className="flex items-end justify-between gap-[2cqw] border-t border-[var(--chalk-dim)]/20 pt-[0.8cqw]">
          <Feedback say={say} />
          {solved ? (
            <Btn primary onClick={onDone} className="shrink-0">
              Continue
            </Btn>
          ) : (
            hints && <HintBox hints={hints} show={show} bind={bind} />
          )}
        </div>
      </section>
    </div>
  );
}

/** Shared puzzle state: feedback, the alarm on a miss, and the solved flag. */
export function useJudge() {
  const [say, setSayState] = useState<Say | null>(null);
  const setSay = (s: Omit<Say, "n">) => setSayState((old) => ({ ...s, n: (old?.n ?? 0) + 1 }));
  const [solved, setSolved] = useState(false);
  const wrong = useHeist((s) => s.wrong);
  /** The last mistake and when it was marked: a double-click is one mistake, not two. */
  const last = useRef({ text: "", at: 0 });
  return {
    say,
    solved,
    /** A wrong answer: explain it and raise the alarm. */
    miss(text: string) {
      const now = performance.now();
      if (text === last.current.text && now - last.current.at < 600) return;
      last.current = { text, at: now };
      setSay({ tone: "bad", text });
      if (wrong()) sfx.alarm();
      else sfx.wrong();
    },
    /** A slip that isn't a maths mistake (a typo, an empty box): flagged clearly, but no alarm. */
    note(text: string) {
      setSay({ tone: "slip", text });
      sfx.wrong();
    },
    /** A failed check: a slip gets a note, a maths mistake raises the alarm. */
    verdict(v: { say: string; slip?: boolean }) {
      if (v.slip) this.note(v.say);
      else this.miss(v.say);
    },
    /** Neither right nor wrong: something to notice. */
    tell(text: string) {
      setSay({ tone: "tell", text });
      sfx.select();
    },
    /** Forget the last reply, for example when the player turns to another door. */
    clear() {
      if (!solved) setSayState(null);
    },
    good(text: string) {
      setSay({ tone: "good", text });
      sfx.pin();
    },
    done(text: string) {
      setSay({ tone: "good", text });
      setSolved(true);
      sfx.solved();
    },
  };
}
