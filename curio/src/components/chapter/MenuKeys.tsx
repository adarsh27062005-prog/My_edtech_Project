"use client";

import { useEffect } from "react";
import { Keycap, useHasKeyboard } from "./Keycap";

/**
 * Plays every menu and puzzle from the keyboard, in every chapter. Render <MenuKeys /> once per
 * chapter; a screen joins in by marking its root:
 *
 *   data-menu           arrows (or WASD) move between its controls, Enter/Space uses one
 *   data-menu="list"    the same, and the ends of the list wrap round
 *   data-own-keys       this screen handles its own keys: leave it alone
 *
 * and, inside a data-menu:
 *   data-first          where the first arrow press lands (else the primary, else the first control)
 *   data-primary        what Enter does when nothing is highlighted ("Continue", "Got it")
 *   data-num="2"        the 2 key uses this one
 *
 * A panel drawn outside the screen it belongs to (a portal) joins it with data-menu-part.
 *
 * The newest marked screen in the page is the one in charge.
 */
export function MenuKeys() {
  useEffect(() => {
    /** Where the highlight last was, so moving carries on from there if that control has gone. */
    let last: { scope: Element; rect: DOMRect } | null = null;

    const onFocus = (e: FocusEvent) => {
      const scope = currentScope();
      const el = e.target as Element | null;
      if (scope && el && owns(scope, el)) last = { scope, rect: el.getBoundingClientRect() };
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const scope = currentScope();
      if (!scope) return;
      const active = document.activeElement as HTMLElement | null;
      const typing = isTextBox(active) ? active : null;
      const handled = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };

      if (e.key === "Enter" || e.key === " ") {
        if (typing && !typing.readOnly) return;
        // One press, one choice: a key held down from the last line must not pick an answer.
        if (e.repeat) return handled();
        // On a control already: the browser presses it (a role="button" needs the help).
        if (active && owns(scope, active) && active.matches(CONTROLS) && !typing) {
          if (active.getAttribute("role") === "button" && active.tagName !== "BUTTON") {
            handled();
            active.click();
          }
          return;
        }
        if (active && active !== document.body && !owns(scope, active) && active.matches(":focus-visible")) return;
        handled();
        const primary = scope.querySelector<HTMLElement>("[data-primary]:not(:disabled)");
        if (primary) primary.click();
        else focusFirst(scope);
        return;
      }

      if (!typing && /^[1-9]$/.test(e.key)) {
        const hit = scope.querySelector<HTMLElement>(`[data-num="${e.key}"]:not(:disabled)`);
        if (!hit) return;
        handled();
        if (!e.repeat) hit.click();
        return;
      }

      const dir = ARROWS[e.key] ?? (typing ? undefined : WASD[e.key.toLowerCase()]);
      if (!dir) return;
      // In a text box, left and right move the caret until it reaches the end of the text.
      if (typing && (dir === "left" || dir === "right")) {
        const a = typing.selectionStart ?? 0;
        const b = typing.selectionEnd ?? 0;
        if (a !== b || (dir === "left" ? a > 0 : b < typing.value.length)) return;
      }
      const inside = active && owns(scope, active) && active !== scope;
      const from = inside ? active.getBoundingClientRect() : last?.scope === scope ? last.rect : null;
      const next = from && nearest(scope, from, dir, inside ? active : null);
      // Nothing highlighted, and nothing that way from where the highlight was: start afresh.
      if (!next && !inside) {
        if (focusFirst(scope)) handled();
        return;
      }
      // Nothing that way: leave the key alone, so a long page can still scroll.
      if (!next) return;
      handled();
      next.focus();
    };

    window.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);
  return null;
}

type Dir = "up" | "down" | "left" | "right";
const ARROWS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
const WASD: Record<string, Dir> = { w: "up", s: "down", a: "left", d: "right" };
const CONTROLS = 'button:not(:disabled), a[href], input:not(:disabled):not([readonly]), [role="button"][tabindex="0"]';

function isTextBox(el: Element | null): el is HTMLInputElement {
  return el instanceof HTMLInputElement;
}

/** The screen in charge: the last one marked in the page, unless it looks after its own keys. */
function currentScope(): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>("[data-menu], [data-own-keys], [aria-modal='true']");
  const top = all[all.length - 1];
  return top?.hasAttribute("data-menu") ? top : null;
}

function controls(scope: HTMLElement) {
  return [scope, ...document.querySelectorAll<HTMLElement>("[data-menu-part]")]
    .flatMap((part) => [...part.querySelectorAll<HTMLElement>(CONTROLS)])
    .filter((el) => el.getClientRects().length > 0);
}

const owns = (scope: Element, el: Element) => scope.contains(el) || !!el.closest("[data-menu-part]");

function focusFirst(scope: HTMLElement) {
  const usable = controls(scope);
  const el = usable.find((c) => c.hasAttribute("data-first")) ?? usable.find((c) => c.hasAttribute("data-primary")) ?? usable[0];
  el?.focus();
  return !!el;
}

/** The closest control in a direction: straight ahead first, then whatever is least out of line. */
function nearest(scope: HTMLElement, from: DOMRect, dir: Dir, self: Element | null) {
  const vertical = dir === "up" || dir === "down";
  const sign = dir === "down" || dir === "right" ? 1 : -1;
  const span = (r: DOMRect, along: boolean) => (along === vertical ? [r.top, r.bottom] : [r.left, r.right]);
  const mid = ([a, b]: number[]) => (a + b) / 2;
  const [f0, f1] = span(from, true);
  const [s0, s1] = span(from, false);

  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  let wrap: HTMLElement | null = null;
  let wrapAt = Infinity;
  for (const el of controls(scope)) {
    if (el === self) continue;
    const r = el.getBoundingClientRect();
    const [a0, a1] = span(r, true);
    const [c0, c1] = span(r, false);
    const aside = Math.max(0, c0 - s1, s0 - c1);
    const gap = sign > 0 ? a0 - f1 : f0 - a1;
    if (gap > -0.5 * Math.min(a1 - a0, f1 - f0)) {
      const score = Math.max(0, gap) + 1.5 * aside + 0.1 * Math.abs(mid([c0, c1]) - mid([s0, s1]));
      if (score < bestScore) [best, bestScore] = [el, score];
    } else if (aside === 0 && sign * mid([a0, a1]) < wrapAt) [wrap, wrapAt] = [el, sign * mid([a0, a1])];
  }
  return best ?? (scope.dataset.menu === "list" ? wrap : null);
}

/** True when a click came from a key press, not a mouse or finger. */
export const byKey = (e: React.MouseEvent) => e.detail === 0;

/** Highlight a control once the screen has redrawn. */
export function focusSoon(selector: string) {
  requestAnimationFrame(() => document.querySelector<HTMLElement>(selector)?.focus());
}

/** The keys a menu answers to, shown small beside it. Hidden on phones. */
export function MenuHint({ select = "Choose", back, backKey = "Esc", className = "" }: { select?: string; back?: string; backKey?: string; className?: string }) {
  if (!useHasKeyboard()) return null;
  return (
    <p className={`flex items-center gap-[0.5cqw] text-[max(0.95cqw,10.5px)] text-[#b5ab9c] ${className}`} aria-hidden>
      <Keycap>↑</Keycap>
      <Keycap>↓</Keycap>
      <span className="mr-[0.8cqw]">Move</span>
      <Keycap wide>Enter</Keycap>
      <span>{select}</span>
      {back && (
        <>
          <Keycap className="ml-[0.8cqw]">{backKey}</Keycap>
          <span>{back}</span>
        </>
      )}
    </p>
  );
}
