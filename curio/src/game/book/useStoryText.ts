"use client";

import { useEffect, useState } from "react";
import type { StoryText } from "./story";

const cache = new Map<string, Promise<StoryText | null>>();
const loaded = new Map<string, StoryText | "missing">();

/** Loads a chapter's text from public/story-text/. null while loading; "missing" if the file isn't there. */
export function useStoryText(file: string): StoryText | null | "missing" {
  const [text, setText] = useState<StoryText | null | "missing">(() => loaded.get(file) ?? null);
  useEffect(() => {
    let live = true;
    if (!cache.has(file))
      cache.set(
        file,
        fetch(`/story-text/${file}`)
          .then((r) => (r.ok ? (r.json() as Promise<StoryText>) : null))
          .catch(() => null)
          .then((t) => {
            loaded.set(file, t ?? "missing");
            return t;
          }),
      );
    cache.get(file)!.then((t) => live && setText(t ?? "missing"));
    return () => {
      live = false;
    };
  }, [file]);
  return text;
}
