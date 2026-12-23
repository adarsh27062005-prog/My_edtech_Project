"use client";

import { useSyncExternalStore } from "react";

/** A key drawn as a small raised cap, the way games show which key to press. */
export function Keycap({ children, wide = false, className = "" }: { children: React.ReactNode; wide?: boolean; className?: string }) {
  return (
    <kbd
      className={`inline-flex h-[1.9cqw] items-center justify-center rounded-[0.3cqw] border border-[#d8cdb6]/70 bg-[#efe7da] px-[0.45cqw] font-sans text-[max(0.95cqw,10.5px)] font-semibold leading-none text-[#21170c] shadow-[0_0.18cqw_0_#8a7c63] ${wide ? "min-w-[4.2cqw]" : "min-w-[1.9cqw]"} ${className}`}
    >
      {children}
    </kbd>
  );
}

const fine = "(hover: hover) and (pointer: fine)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(fine);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** True on a computer with a mouse (show keys), false on a phone or tablet (show taps). */
export function useHasKeyboard() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(fine).matches,
    () => true,
  );
}
