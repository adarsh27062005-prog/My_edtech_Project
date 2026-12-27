"use client";

import { useEffect } from "react";
import { toggleFullScreen } from "./fullscreen";

/** F turns full screen on and off anywhere in a chapter, except while typing an answer. Leaving the chapter ends it. */
export function FullScreenKey() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyF" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      e.preventDefault();
      // "Press any key" cards stay open: this key is about the screen, not the game.
      e.stopImmediatePropagation();
      void toggleFullScreen();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, []);
  return null;
}
