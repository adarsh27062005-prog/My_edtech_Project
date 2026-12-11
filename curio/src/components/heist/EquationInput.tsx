"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { sfx } from "@/game/audio/sound";
import { Eq } from "./ui";

/**
 * Where the player writes maths: a text box (type on the keyboard) plus an on-screen keypad
 * for phones and for anyone unsure how to type a minus or a fraction.
 */
export function EquationInput({
  letters,
  onSubmit,
  placeholder,
  numberOnly,
  disabled,
  submitLabel = "Check",
  small,
}: {
  letters: string[];
  onSubmit: (text: string) => void;
  placeholder?: string;
  numberOnly?: boolean;
  disabled?: boolean;
  submitLabel?: string;
  small?: boolean;
}) {
  const [text, setText] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const touch = useTouchScreen();

  const insert = (s: string) => {
    sfx.dial();
    const el = box.current;
    if (!el) return setText(text + s);
    const a = el.selectionStart ?? text.length;
    const b = el.selectionEnd ?? text.length;
    const next = text.slice(0, a) + s + text.slice(b);
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + s.length, a + s.length);
    });
  };
  const back = () => {
    sfx.dial();
    const el = box.current;
    const a = el?.selectionStart ?? text.length;
    const b = el?.selectionEnd ?? text.length;
    if (a !== b) setText(text.slice(0, a) + text.slice(b));
    else if (a > 0) setText(text.slice(0, a - 1) + text.slice(a));
    requestAnimationFrame(() => {
      el?.focus();
      const p = a !== b ? a : Math.max(0, a - 1);
      el?.setSelectionRange(p, p);
    });
  };
  const submit = () => {
    if (!text.trim() || disabled) return;
    onSubmit(text);
  };

  const keys = numberOnly
    ? ["7", "8", "9", "4", "5", "6", "1", "2", "3", "−", "0", "/"]
    : ["7", "8", "9", ...letters, "4", "5", "6", "+", "−", "1", "2", "3", "(", ")", "0", "/", "="];

  return (
    <div className={`flex ${small ? "items-center gap-[1cqw]" : "flex-col gap-[0.8cqw]"}`}>
      <div className="flex items-center gap-[0.8cqw]">
        <input
          ref={box}
          autoFocus
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.repeat && submit()}
          placeholder={placeholder}
          spellCheck={false}
          autoComplete="off"
          // On a touch screen the keypad below does the typing; the phone's own keyboard would
          // cover half the game every time the box takes focus.
          inputMode={touch && !small ? "none" : numberOnly ? "decimal" : "text"}
          aria-label={placeholder ?? "Your answer"}
          className={`math heist-focus rounded-[0.5cqw] border border-[var(--chalk-dim)]/40 bg-[var(--bp-deep)]/85 px-[1cqw] py-[0.5cqw] text-[1.35em] tracking-wide text-[var(--chalk)] placeholder:text-[var(--chalk-dim)]/45 ${small ? "w-[14cqw]" : "w-[40cqw]"}`}
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !text.trim()}
          className="brass-btn heist-focus rounded-[0.5cqw] px-[1.4cqw] py-[0.65cqw] font-semibold disabled:opacity-40"
        >
          {submitLabel}
        </button>
      </div>
      {!small && (
        <div className="flex flex-wrap gap-[0.4cqw] pointer-coarse:gap-[0.7cqw]" aria-label="Keypad">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              disabled={disabled}
              onClick={() => insert(k === "−" ? "-" : k)}
              className="math heist-focus h-[2.9cqw] min-w-[2.9cqw] rounded-[0.4cqw] border border-[var(--chalk-dim)]/30 bg-white/5 px-[0.5cqw] text-[1.1em] hover:bg-white/15 pointer-coarse:h-[6cqw] pointer-coarse:min-w-[6cqw] pointer-coarse:text-[1.5em]"
            >
              {/^[a-z]$/.test(k) ? <Eq>{k}</Eq> : k}
            </button>
          ))}
          <button
            type="button"
            disabled={disabled}
            onClick={back}
            aria-label="Delete"
            className="heist-focus h-[2.9cqw] rounded-[0.4cqw] border border-[var(--chalk-dim)]/30 bg-white/5 px-[0.9cqw] hover:bg-white/15 pointer-coarse:h-[6cqw] pointer-coarse:px-[1.8cqw] pointer-coarse:text-[1.5em]"
          >
            ⌫
          </button>
        </div>
      )}
    </div>
  );
}

const COARSE = "(pointer: coarse)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(COARSE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
/** True when the main pointer is a finger. */
function useTouchScreen() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(COARSE).matches,
    () => false,
  );
}
