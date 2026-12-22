import manifest from "./vo-natural-manifest.json";
import { isMuted, onMuteChange } from "./sound";
import { duck } from "./music";

/**
 * Spoken lines, in the acted voices recorded with Chatterbox. Every recorded line lives at
 * /game/vo-natural/<key>.mp3, where the key is a hash of who says it and the exact words, so
 * editing a line simply makes it silent until it is recorded again (see voice-source/README.md).
 */

const recorded = new Set<string>(manifest as string[]);
let current: HTMLAudioElement | null = null;

// An old choice between two voice sets; there is only one set now.
if (typeof window !== "undefined") localStorage.removeItem("curio-voice");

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
let speaker: string | null = null;

/** Who can be heard right now, so the person on the stage moves their lips. */
export const speakingNow = () => (current && !current.paused ? speaker : null);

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
  if (!recorded.has(key)) {
    if (process.env.NODE_ENV === "development") console.warn(`No recording: ${next.who}|${next.text}`);
    return playNext();
  }
  const a = new Audio(`/game/vo-natural/${key}.mp3`);
  a.volume = 0.95;
  current = a;
  speaker = next.who;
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
