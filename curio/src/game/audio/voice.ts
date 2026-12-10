import manifest from "./vo-manifest.json";
import naturalManifest from "./vo-natural-manifest.json";
import { isMuted, onMuteChange } from "./sound";
import { duck } from "./music";

/**
 * Spoken lines. Every recorded line lives at /game/vo/<key>.mp3, where the key is a hash
 * of who says it and the exact words, so editing a line simply makes it silent until it
 * is recorded again (see voice-source/README.md).
 */

const recorded = new Set<string>(manifest as string[]);
/** Lines re-recorded with the more natural, acted voices (Chatterbox) in /game/vo-natural/. */
const natural = new Set<string>(naturalManifest as string[]);
let current: HTMLAudioElement | null = null;

/** "natural": the acted recordings where a line has one. "classic": the first, flatter set. */
export type VoiceStyle = "natural" | "classic";
let style: VoiceStyle = typeof window !== "undefined" && localStorage.getItem("curio-voice") === "classic" ? "classic" : "natural";
const styleListeners = new Set<(s: VoiceStyle) => void>();
export const getVoiceStyle = () => style;
export function setVoiceStyle(s: VoiceStyle) {
  style = s;
  localStorage.setItem("curio-voice", s);
  styleListeners.forEach((fn) => fn(s));
}
export function onVoiceStyleChange(fn: (s: VoiceStyle) => void) {
  styleListeners.add(fn);
  return () => styleListeners.delete(fn);
}
/** True when there's a natural recording to switch to (so the switch only shows where it matters). */
export const hasNaturalVoices = natural.size > 0;

/** FNV-1a, 32-bit, as 8 hex digits. Mirrored in scripts/vo-lines.ts. */
export function voiceKey(who: string, text: string) {
  let h = 0x811c9dc5;
  const s = `${who}|${text}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

let queue: { who: string; text: string }[] = [];

export function stopVoice() {
  queue = [];
  duck(false);
  if (!current) return;
  current.pause();
  current = null;
}

function playNext() {
  const next = queue.shift();
  if (!next) return;
  const key = voiceKey(next.who, next.text);
  const acted = style === "natural" && natural.has(key);
  if (!acted && !recorded.has(key)) return playNext();
  const a = new Audio(`/game/${acted ? "vo-natural" : "vo"}/${key}.mp3`);
  a.volume = 0.95;
  current = a;
  duck(true);
  a.onended = () => {
    if (current !== a) return;
    current = null;
    if (!queue.length) duck(false);
    // A short breath between speakers.
    setTimeout(() => current === null && playNext(), 250);
  };
  a.play().catch(() => {
    if (current === a) current = null;
  });
}

/** Speak lines one after another, if recorded. Stops whatever was being said. */
export function speakAll(lines: { who: string; text: string }[]) {
  stopVoice();
  if (typeof window === "undefined" || isMuted()) return;
  queue = lines.filter((l) => l.text);
  playNext();
}

/** Speak a line if it has been recorded. Stops whatever was being said. */
export function speak(who: string, text: string) {
  speakAll([{ who, text }]);
}

if (typeof window !== "undefined") onMuteChange((m) => m && stopVoice());
