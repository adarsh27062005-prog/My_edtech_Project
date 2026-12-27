"use client";

import { useSyncExternalStore } from "react";

/**
 * Full screen for a chapter. The whole page goes full screen, not just the stage, so every
 * window, menu and notice still shows. iPhones don't allow it, and there the button stays away.
 */
const subscribe = (cb: () => void) => {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
};

export function useFullScreen() {
  const on = useSyncExternalStore(subscribe, () => !!document.fullscreenElement, () => false);
  const can = useSyncExternalStore(subscribe, () => document.fullscreenEnabled === true, () => false);
  return { on, can };
}

export async function toggleFullScreen() {
  try {
    if (document.fullscreenElement) return await document.exitFullscreen();
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    // The game is a wide picture: a phone held upright turns it sideways. Computers refuse, and that's fine.
    const turn = screen.orientation as ScreenOrientation & { lock?: (way: string) => Promise<void> };
    if (window.matchMedia("(pointer: coarse)").matches) await turn.lock?.("landscape");
  } catch {
    // The browser said no. The game plays on in its window.
  }
}

/** The key that closes a window. In full screen the browser keeps Esc for itself, so windows also close with their own key. */
export function useCloseKey(own: string) {
  return useFullScreen().on ? own : "Esc";
}
