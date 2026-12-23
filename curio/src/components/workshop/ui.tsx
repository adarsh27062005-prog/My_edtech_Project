"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { focusSoon } from "@/components/chapter/MenuKeys";
import { sfx } from "@/game/audio/sound";
import { speak } from "@/game/audio/voice";
import { checkField, parseNumber } from "@/workshop/check";
import { JOB, useWorkshop } from "@/workshop/store";
import type { Help, Question, Speaker } from "@/workshop/types";

export function Btn({
  children,
  onClick,
  tone = "bright",
  disabled,
  className = "",
  primary,
  num,
  submit,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "bright" | "ghost";
  disabled?: boolean;
  className?: string;
  /** Enter presses this one when nothing is highlighted. */
  primary?: boolean;
  /** This number key presses it. */
  num?: number;
  submit?: boolean;
}) {
  return (
    <button
      type={submit ? "submit" : "button"}
      disabled={disabled}
      data-primary={primary || undefined}
      data-num={num}
      onClick={() => {
        sfx.select();
        onClick?.();
      }}
      className={`mela-focus rounded-[0.5cqw] px-[1.3cqw] py-[0.55cqw] leading-tight transition disabled:opacity-40 ${tone === "bright" ? "mela-btn font-semibold" : "border border-[var(--cream-dim)]/45 text-[var(--cream)] hover:bg-white/10"} ${className}`}
    >
      {children}
    </button>
  );
}

/** Each full-length painting: its size, and where the face is in it (as a share of each side). */
const FACES: Record<Exclude<Speaker, "narration">, { w: number; h: number; x: number; y: number }> = {
  bua: { w: 397, h: 900, x: 0.54, y: 0.085 },
  pinky: { w: 308, h: 900, x: 0.5, y: 0.095 },
  babu: { w: 356, h: 900, x: 0.5, y: 0.08 },
  chachi: { w: 499, h: 900, x: 0.52, y: 0.085 },
  halwai: { w: 517, h: 900, x: 0.48, y: 0.09 },
};

/** A round portrait, cut from the character's painting. */
export function Face({ who, size = 6 }: { who: Speaker; size?: number }) {
  if (who === "narration") return null;
  const c = JOB.characters[who];
  const f = FACES[who];
  const tall = size * 5.2;
  const wide = (tall * f.w) / f.h;
  return (
    <div
      role="img"
      aria-label={c.name}
      className="shrink-0 rounded-full border-[0.2cqw] bg-[var(--night)] bg-no-repeat"
      style={{
        width: `${size}cqw`,
        height: `${size}cqw`,
        borderColor: c.color,
        backgroundImage: `url(/game/ch/${who}.webp)`,
        backgroundSize: `${wide}cqw ${tall}cqw`,
        backgroundPosition: `${size / 2 - 0.2 - wide * f.x}cqw ${size / 2 - tall * f.y}cqw`,
      }}
    />
  );
}

export interface Say {
  tone: "good" | "bad" | "note";
  text: string;
  n: number;
}

/** Spoken for any empty box; the screen names the box. */
const EMPTY = "One box is still empty.";
const NOT_A_NUMBER = "Type just a number in that box, like 2.5.";

/** What Bua says about the last try, and whether the puzzle is done. */
export function useSay() {
  const [say, setSay] = useState<Say | null>(null);
  const [solved, setSolved] = useState(false);
  const tell = (tone: Say["tone"], text: string) => {
    setSay((old) => ({ tone, text, n: (old?.n ?? 0) + 1 }));
    // Spoken if it has been recorded; silent, and cutting off the line before it, if not.
    speak("bua", text.replace(/^(Not what you expected!|You called it\.) /, "").replace(/^The box “.*” is still empty\.$/, EMPTY));
  };
  const miss = useWorkshop((s) => s.miss);
  return {
    say,
    solved,
    tell,
    note(text: string) {
      tell("note", text);
      sfx.wrong();
    },
    /** A wrong answer to a question. (A circuit that doesn't work is only a try.) */
    miss(text: string) {
      tell("bad", text);
      miss();
      sfx.wrong();
    },
    good(text: string) {
      tell("good", text);
      sfx.pin();
    },
    done(text: string) {
      tell("good", text);
      setSolved(true);
      sfx.solved();
      // Enter now means Continue, wherever the highlight was on the board.
      focusSoon("[data-menu] [data-primary]");
    },
  };
}

export type Judge = ReturnType<typeof useSay>;

function Worked({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) =>
        i % 2 ? (
          <span key={i} className="math whitespace-nowrap text-[var(--marigold)]">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** A nudge, then the next step, then "Show me how". Each is asked for. */
function HintBox({ hints, show }: Help) {
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const hint = useWorkshop((s) => s.hint);
  const ask = () => {
    sfx.select();
    hint();
    if (hints[shown]) speak("bua", hints[shown]);
    setShown(shown + 1);
    if (shown + 1 === 3) setOpen(true);
  };
  const link = "mela-focus whitespace-nowrap text-[max(0.9em,10.5px)] text-[var(--marigold)] underline decoration-dotted underline-offset-4 hover:text-[#ffd18a] pointer-coarse:py-[1.2cqw]";
  const panel = (
    <div role="region" data-menu-part aria-label="Show me how" className="rise absolute bottom-[2.5cqh] right-[2cqw] z-20 w-[46cqw] rounded-[0.7cqw] border border-[var(--marigold)]/60 bg-[var(--night)] px-[1.4cqw] py-[1cqw] shadow-[0_1cqw_3cqw_rgba(0,0,0,0.6)]">
      <div className="mb-[0.6cqw] flex items-center justify-between">
        <p className="font-rozha text-[1.15em] text-[var(--marigold)]">Show me how</p>
        <button type="button" onClick={() => setOpen(false)} className="mela-focus text-[max(0.85em,10.5px)] text-[var(--cream-dim)] underline decoration-dotted underline-offset-4 hover:text-[var(--cream)]">
          Hide
        </button>
      </div>
      <ol className="flex flex-col gap-[0.5cqw]">
        {show.map((line, i) => (
          <li key={i} className="flex gap-[0.8cqw] text-[max(0.95em,10.5px)] leading-snug">
            <span className="flex h-[max(1.6cqw,15px)] w-[max(1.6cqw,15px)] shrink-0 items-center justify-center rounded-full bg-[var(--marigold)] text-[max(0.8em,10.5px)] font-semibold text-[var(--night)]">{i + 1}</span>
            <span>
              <Worked text={line} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
  return (
    <div className="flex shrink-0 flex-col items-end gap-[0.4cqw]">
      {(shown === 1 || shown === 2) && (
        <p className="max-w-[34cqw] rounded-[0.5cqw] border border-[var(--marigold)]/40 bg-[var(--night)]/80 px-[1cqw] py-[0.5cqw] text-[max(0.92em,10.5px)] leading-snug">{hints[shown - 1]}</p>
      )}
      {shown < 3 ? (
        <button type="button" className={link} onClick={ask}>
          {shown === 0 ? "Ask Bua for a hint" : shown === 1 ? "Still stuck? One more" : "Show me how, step by step"}
        </button>
      ) : (
        !open && (
          <button type="button" className={link} onClick={() => setOpen(true)}>
            Show me how again
          </button>
        )
      )}
      {shown === 3 && open && createPortal(panel, document.querySelector(".stage.mela") ?? document.body)}
    </div>
  );
}

/** The table every puzzle sits on: the job at the top, Bua's reply and the help at the foot. */
export function Table({ prompt, remember, children, judge, help, onDone }: { prompt: string; remember?: string; children: ReactNode; judge: Judge; help?: Help; onDone: () => void }) {
  const { say, solved } = judge;
  const color = say?.tone === "good" ? "var(--leaf)" : say?.tone === "bad" ? "#ff9d8f" : "#ffd18a";
  return (
    <div className="absolute inset-x-0 bottom-[2.5cqh] top-[10cqh] flex items-start justify-center">
      <section data-menu className="mela-panel flex h-full w-[94cqw] flex-col gap-[0.9cqw] rounded-[0.9cqw] px-[2cqw] py-[1.3cqw]">
        <div>
          <h2 className="text-[1.15em] font-medium leading-snug">{prompt}</h2>
          {remember && (
            <p className="mt-[0.2cqw] leading-snug text-[#dccdbb]">
              <span className="text-[var(--marigold)]">Remember:</span> {remember}
            </p>
          )}
        </div>
        <div className="min-h-0 flex-1">{children}</div>
        <div className="flex min-h-[4.6cqw] items-center justify-between gap-[2cqw] border-t border-[var(--cream-dim)]/20 pt-[0.7cqw]">
          <div role="status" aria-live="polite" className="min-w-0 flex-1">
            {say && (
              <div key={say.n} className={`flex items-center gap-[1cqw] ${say.tone === "good" ? "" : "shake"}`}>
                <Face who="bua" size={3.2} />
                <p className="leading-snug" style={{ color }}>
                  {say.text}
                </p>
              </div>
            )}
          </div>
          {solved ? (
            <Btn primary onClick={onDone} className="shrink-0">
              Continue
            </Btn>
          ) : help ? (
            <HintBox hints={help.hints} show={help.show} />
          ) : (
            <Btn tone="ghost" onClick={onDone} className="shrink-0">
              Back to the fair
            </Btn>
          )}
        </div>
      </section>
    </div>
  );
}

/** A question with one or two numbers to fill in. Shows the working once it's right. */
export function Ask({ q, judge, onRight, showPrompt = true }: { q: Question; judge: Judge; onRight: () => void; showPrompt?: boolean }) {
  const [values, setValues] = useState<string[]>(q.fields.map(() => ""));
  const [right, setRight] = useState(false);
  const check = () => {
    for (const [i, f] of q.fields.entries()) {
      const v = parseNumber(values[i]);
      if (v === null) return judge.note(values[i].trim() ? NOT_A_NUMBER : `The box “${f.label}” is still empty.`);
      const r = checkField(f, v, q.wrong);
      if (!r.ok) return judge.miss(r.say);
    }
    setRight(true);
    onRight();
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!right) check();
      }}
      className="flex flex-col gap-[0.9cqw]"
    >
      {showPrompt && <p className="font-medium leading-snug">{q.prompt}</p>}
      {q.fields.map((f, i) => (
        <label key={f.label} className="flex items-center gap-[0.8cqw]">
          <span className="min-w-[5cqw] text-[var(--cream-dim)]">{f.label}</span>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            data-first={i === 0 || undefined}
            readOnly={right}
            value={values[i]}
            onChange={(e) => setValues(values.map((v, k) => (k === i ? e.target.value : v)))}
            className={`math mela-focus w-[8cqw] rounded-[0.4cqw] border bg-[var(--night)] px-[0.8cqw] py-[0.35cqw] text-[1.15em] outline-none ${right ? "border-[var(--leaf)] text-[var(--leaf)]" : "border-[var(--cream-dim)]/50"}`}
          />
          <span className="math">{f.unit}</span>
        </label>
      ))}
      {right ? (
        <ul className="rise border-l-[0.2cqw] border-[var(--leaf)] pl-[1cqw]">
          {q.working.map((w) => (
            <li key={w} className="math leading-relaxed">
              {w}
            </li>
          ))}
        </ul>
      ) : (
        <Btn submit primary className="self-start">
          Check
        </Btn>
      )}
    </form>
  );
}
