"use client";

/**
 * Background music, composed in code and played with Web Audio: no audio files, no licences.
 *
 * Each chapter has a theme with two moods. "calm" plays while exploring; "tense" plays in
 * confrontations and when an alarm rises. The music sits under everything else, dips while
 * a character speaks, and can be switched off on its own (the sound button still mutes all).
 *
 *   footprints: a slow music-box waltz in D minor. Snow, gaslight, a mystery.
 *   heist:      a 1970s Bombay caper in A minor. Vibraphone, plucked bass, brushes, a tabla.
 *   mela:       a winter fair at night, in the Khamaj scale on D. Plucked string, reed organ, a
 *               dholak in eight beats. "calm" is thin, for thinking; "tense" here means festive.
 */

import { audioGraph } from "./sound";

export type Theme = "footprints" | "heist" | "mela";
export type Mood = "calm" | "tense";

const LEVEL = 0.38; // music bus level under the master
const TRIM: Record<Theme, number> = { footprints: 1, heist: 1, mela: 1.6 }; // the mela's strings are thinner, so lift them to match
const DUCKED = 0.42; // fraction kept while a voice plays

let on = typeof window === "undefined" || localStorage.getItem("curio-music") !== "0";
const listeners = new Set<(on: boolean) => void>();

interface Playing {
  theme: Theme;
  noise: AudioBuffer;
  bus: GainNode;
  wet: GainNode;
  timer: ReturnType<typeof setInterval>;
  bar: number;
  nextBar: number;
}

let playing: Playing | null = null;
let wanted: { theme: Theme; mood: Mood } | null = null;
let mood: Mood = "calm";
let ducked = false;

export function isMusicOn() {
  return on;
}

export function onMusicChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setMusicOn(v: boolean) {
  on = v;
  localStorage.setItem("curio-music", v ? "1" : "0");
  listeners.forEach((fn) => fn(v));
  if (!v) stop();
  else if (wanted) playMusic(wanted.theme, wanted.mood);
}

/** Start (or keep playing) a theme. Safe to call often; a new mood takes effect at the next bar. */
export function playMusic(theme: Theme, m: Mood = "calm") {
  wanted = { theme, mood: m };
  mood = m;
  if (!on) return;
  const g = audioGraph();
  if (!g) return;
  if (playing?.theme === theme) return;
  stop();
  const { ctx, master, noise } = g;
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.setTargetAtTime(LEVEL * TRIM[theme] * (ducked ? DUCKED : 1), ctx.currentTime, 1.2);
  bus.connect(master);
  const wet = ctx.createGain();
  wet.gain.value = 1;
  const reverb = makeReverb(ctx);
  wet.connect(reverb).connect(bus);
  const p: Playing = { theme, noise, bus, wet, bar: 0, nextBar: ctx.currentTime + 0.3, timer: 0 as unknown as ReturnType<typeof setInterval> };
  p.timer = setInterval(() => tick(p), 60);
  playing = p;
  tick(p);
}

export function setMood(m: Mood) {
  mood = m;
  if (wanted) wanted.mood = m;
}

/** Fade the music out (leaving a theme, or music switched off). */
export function stopMusic() {
  wanted = null;
  stop();
}

/** Lower the music while someone speaks. */
export function duck(v: boolean) {
  ducked = v;
  const g = audioGraph();
  if (!g || !playing) return;
  playing.bus.gain.setTargetAtTime(LEVEL * TRIM[playing.theme] * (v ? DUCKED : 1), g.ctx.currentTime, v ? 0.15 : 0.8);
}

function stop() {
  const g = audioGraph();
  const p = playing;
  playing = null;
  if (!p || !g) return;
  clearInterval(p.timer);
  p.bus.gain.cancelScheduledValues(g.ctx.currentTime);
  p.bus.gain.setTargetAtTime(0, g.ctx.currentTime, 0.6);
  setTimeout(() => {
    p.wet.disconnect();
    p.bus.disconnect();
  }, 5000);
}

function tick(p: Playing) {
  const g = audioGraph();
  if (!g || playing !== p) return;
  // Schedule a bar a little before it starts, so timing never depends on the timer.
  while (p.nextBar < g.ctx.currentTime + 0.35) {
    const len = BARS[p.theme](g.ctx, p, p.bar, p.nextBar);
    p.bar++;
    p.nextBar += len;
  }
}

/* ------------------------------------------------------------------ instruments */

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function env(ctx: BaseAudioContext, t: number, peak: number, attack: number, decay: number) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}

function osc(ctx: BaseAudioContext, type: OscillatorType, f: number, t: number, end: number, detune = 0) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = f;
  o.detune.value = detune;
  o.start(t);
  o.stop(end);
  return o;
}

/** Route a voice to the dry bus and the reverb. */
function send(node: AudioNode, p: Playing, wet: number) {
  node.connect(p.bus);
  if (wet > 0) {
    const w = node.context.createGain();
    w.gain.value = wet;
    node.connect(w).connect(p.wet);
  }
}

/** Soft string-like pad: detuned saws through a gentle low-pass, slow in and out. */
function pad(ctx: BaseAudioContext, p: Playing, notes: number[], t: number, dur: number, vol: number, bright = 900) {
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = bright;
  lp.Q.value = 0.4;
  const g = ctx.createGain();
  const a = Math.min(1.4, dur * 0.35);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + a);
  g.gain.setValueAtTime(vol, t + dur - 0.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.6);
  for (const n of notes) for (const d of [-7, 7]) osc(ctx, "sawtooth", hz(n), t, t + dur + 1.7, d).connect(lp);
  lp.connect(g);
  send(g, p, 0.5);
}

/** Music box / celesta: a bell with an inharmonic shimmer. */
function bell(ctx: BaseAudioContext, p: Playing, n: number, t: number, vol: number) {
  const f = hz(n);
  const g = env(ctx, t, vol, 0.004, 2.4);
  osc(ctx, "sine", f, t, t + 2.6).connect(g);
  const g2 = env(ctx, t, vol * 0.22, 0.003, 0.9);
  osc(ctx, "sine", f * 2.76, t, t + 1).connect(g2);
  const g3 = env(ctx, t, vol * 0.06, 0.002, 0.35);
  osc(ctx, "sine", f * 5.4, t, t + 0.4).connect(g3);
  g2.connect(g);
  g3.connect(g);
  send(g, p, 0.9);
}

/** Vibraphone: sine with a soft fourth partial and a motor tremolo. */
function vibes(ctx: BaseAudioContext, p: Playing, n: number, t: number, vol: number, len = 1.6) {
  const f = hz(n);
  const g = env(ctx, t, vol, 0.005, len);
  const trem = ctx.createGain();
  trem.gain.value = 0.75;
  const lfo = osc(ctx, "sine", 5.2, t, t + len + 0.1);
  const depth = ctx.createGain();
  depth.gain.value = 0.25;
  lfo.connect(depth).connect(trem.gain);
  osc(ctx, "sine", f, t, t + len + 0.1).connect(trem);
  const h = ctx.createGain();
  h.gain.value = 0.12;
  osc(ctx, "sine", f * 4, t, t + 0.5).connect(h).connect(trem);
  trem.connect(g);
  send(g, p, 0.55);
}

/** Round low bass: triangle plus a sine an octave down. */
function bass(ctx: BaseAudioContext, p: Playing, n: number, t: number, dur: number, vol: number) {
  const g = env(ctx, t, vol, 0.02, dur);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 420;
  osc(ctx, "triangle", hz(n), t, t + dur + 0.1).connect(lp);
  osc(ctx, "sine", hz(n - 12), t, t + dur + 0.1).connect(lp);
  lp.connect(g);
  send(g, p, 0.1);
}

/** Plucked upright bass: a bright attack that closes fast. */
function pluck(ctx: BaseAudioContext, p: Playing, n: number, t: number, vol: number) {
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.value = 2;
  lp.frequency.setValueAtTime(1400, t);
  lp.frequency.exponentialRampToValueAtTime(260, t + 0.25);
  const g = env(ctx, t, vol, 0.006, 0.55);
  osc(ctx, "triangle", hz(n), t, t + 0.7).connect(lp);
  osc(ctx, "sawtooth", hz(n), t, t + 0.7, 4).connect(lp);
  lp.connect(g);
  send(g, p, 0.12);
}

/** Brush or hi-hat: a short band of noise. */
function brush(ctx: BaseAudioContext, p: Playing, noise: AudioBuffer, t: number, vol: number, len = 0.09, freq = 7000) {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const bp = ctx.createBiquadFilter();
  bp.type = "highpass";
  bp.frequency.value = freq;
  const g = env(ctx, t, vol, 0.004, len);
  src.connect(bp).connect(g);
  send(g, p, 0.2);
  src.start(t, Math.random() * 1.5);
  src.stop(t + len + 0.05);
}

/** A tabla-like "tok": a quick pitch drop on a damped sine. */
function tabla(ctx: BaseAudioContext, p: Playing, t: number, vol: number, high = false) {
  const o = ctx.createOscillator();
  o.type = "sine";
  const f0 = high ? 520 : 220;
  o.frequency.setValueAtTime(f0 * 1.6, t);
  o.frequency.exponentialRampToValueAtTime(f0, t + 0.04);
  const g = env(ctx, t, vol, 0.002, high ? 0.12 : 0.28);
  o.connect(g);
  send(g, p, 0.25);
  o.start(t);
  o.stop(t + 0.4);
}

/** Ektara: one plucked string, with the buzz of a wide bridge. */
function string(ctx: BaseAudioContext, p: Playing, n: number, t: number, vol: number, len = 1.1) {
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.value = 3;
  lp.frequency.setValueAtTime(3600, t);
  lp.frequency.exponentialRampToValueAtTime(700, t + 0.4);
  const g = env(ctx, t, vol, 0.004, len);
  osc(ctx, "sawtooth", hz(n), t, t + len + 0.1).connect(lp);
  osc(ctx, "triangle", hz(n), t, t + len + 0.1, 6).connect(lp);
  lp.connect(g);
  send(g, p, 0.4);
}

/** Harmonium: two reeds a hair apart, breathing in and out. */
function reed(ctx: BaseAudioContext, p: Playing, n: number, t: number, dur: number, vol: number) {
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1700;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.07);
  g.gain.setValueAtTime(vol, t + Math.max(0.08, dur - 0.08));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
  for (const d of [-5, 5]) osc(ctx, "square", hz(n), t, t + dur + 0.2, d).connect(lp);
  osc(ctx, "sawtooth", hz(n + 12), t, t + dur + 0.2).connect(lp);
  lp.connect(g);
  send(g, p, 0.35);
}

function makeReverb(ctx: BaseAudioContext) {
  const len = Math.floor(ctx.sampleRate * 3);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  const c = ctx.createConvolver();
  c.buffer = buf;
  return c;
}

/** Small seeded random, so a bar sounds the same each time through the loop. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ footprints: music-box waltz */

// D minor, 3/4. i - i - VI - VI - iv - iv - V - V, with the raised seventh on A.
const FP = [
  { pad: [50, 57, 62, 65], root: 38, tones: [74, 77, 81], scale: [74, 76, 77, 79, 81, 82, 84, 86] },
  { pad: [50, 57, 62, 65], root: 38, tones: [74, 77, 81], scale: [74, 76, 77, 79, 81, 82, 84, 86] },
  { pad: [46, 53, 58, 62], root: 34, tones: [74, 77, 82], scale: [74, 76, 77, 79, 81, 82, 84, 86] },
  { pad: [46, 53, 58, 62], root: 34, tones: [74, 77, 82], scale: [74, 76, 77, 79, 81, 82, 84, 86] },
  { pad: [43, 50, 55, 58], root: 31, tones: [74, 79, 82], scale: [74, 76, 77, 79, 81, 82, 84, 86] },
  { pad: [43, 50, 55, 58], root: 31, tones: [74, 79, 82], scale: [74, 76, 77, 79, 81, 82, 84, 86] },
  { pad: [45, 52, 57, 61], root: 33, tones: [73, 76, 81], scale: [73, 74, 76, 77, 79, 81, 82, 85] },
  { pad: [45, 52, 57, 61], root: 33, tones: [73, 76, 79, 81], scale: [73, 74, 76, 77, 79, 81, 82, 85] },
];
// Eighth-note slots in a 3/4 bar where the music box plays.
const FP_RHYTHMS = [
  [0, 2, 4],
  [0, 3, 4, 5],
  [0, 4],
  [0, 2, 3, 4],
  [0],
];
let fpLast = 77;

function footprintsBar(ctx: BaseAudioContext, p: Playing, bar: number, t: number) {
  const tense = mood === "tense";
  const beat = tense ? 0.78 : 0.92; // seconds per beat (about 77 or 65 bpm)
  const len = beat * 3;
  const c = FP[bar % 8];
  const phrase = Math.floor(bar / 8) % 4; // A, A', B (sparser), A''
  const r = rng(bar * 7919 + 13);

  pad(ctx, p, c.pad, t, len, tense ? 0.022 : 0.028, tense ? 650 : 900);
  bass(ctx, p, c.root + 12, t, len * 0.9, 0.12);

  if (tense) {
    // A low heartbeat under the waltz.
    for (let i = 0; i < 6; i++) bass(ctx, p, c.root + 12, t + i * (beat / 2), beat * 0.35, i % 2 ? 0.05 : 0.09);
    if (bar % 2 === 1) bell(ctx, p, c.tones[0] - 12, t + beat * 2, 0.05);
    return len;
  }

  // Phrase B rests the melody and lets single bells ring.
  if (phrase === 2) {
    if (bar % 2 === 0) bell(ctx, p, c.tones[Math.floor(r() * c.tones.length)], t + beat, 0.06);
    return len;
  }
  const rhythm = FP_RHYTHMS[Math.floor(r() * FP_RHYTHMS.length)];
  for (const slot of rhythm) {
    const strong = slot === 0 || slot === 2 || slot === 4;
    // Strong slots land on chord tones, weak ones step through the scale.
    const pool = strong ? c.tones.concat(c.tones.map((x) => x + 12)) : c.scale;
    const near = pool.slice().sort((a, b) => Math.abs(a - fpLast) - Math.abs(b - fpLast));
    const pick = near[Math.min(near.length - 1, Math.floor(r() * 3))];
    fpLast = pick > 88 ? pick - 12 : pick;
    bell(ctx, p, fpLast + (phrase === 3 && strong ? 12 : 0), t + slot * (beat / 2), strong ? 0.075 : 0.05);
  }
  return len;
}

/* ------------------------------------------------------------------ heist: 1975 Bombay caper */

// A minor, 4/4, swung. Am7 - D9 - Fmaj7 - E7(#9), twice.
const HC = [
  { comp: [60, 64, 67], root: 45, walk: [45, 48, 52, 50] },
  { comp: [60, 64, 66], root: 38, walk: [38, 42, 45, 44] },
  { comp: [60, 64, 69], root: 41, walk: [41, 45, 48, 47] },
  { comp: [56, 62, 67], root: 40, walk: [40, 44, 47, 44] },
];
// The sneaky motif (vibes): [beat position in eighths, midi, length in eighths]. Bars 1-4.
const MOTIF: [number, number, number][][] = [
  [[1, 69, 1], [2, 72, 1], [3, 74, 1], [4, 75, 2], [6, 74, 1], [7, 72, 1]],
  [[0, 69, 3], [5, 66, 1], [6, 69, 2]],
  [[1, 72, 1], [2, 76, 1], [3, 77, 1], [4, 76, 2], [6, 72, 1], [7, 69, 1]],
  [[0, 71, 2], [2, 68, 2], [4, 64, 4]],
];

function heistBar(ctx: BaseAudioContext, p: Playing, bar: number, t: number) {
  const tense = mood === "tense";
  const beat = tense ? 0.52 : 0.62; // about 115 or 97 bpm
  const len = beat * 4;
  const c = HC[bar % 4];
  const phrase = Math.floor(bar / 4) % 4; // intro groove, motif, motif up, groove
  const swing = (i: number) => t + Math.floor(i / 2) * beat + (i % 2 ? beat * 0.66 : 0);
  const r = rng(bar * 104729 + 7);

  // Bass: walking quarter notes, or a pushing root ostinato when tense.
  if (tense) for (let i = 0; i < 8; i++) pluck(ctx, p, c.root + (i === 6 ? 7 : 0), t + i * (beat / 2), i % 2 ? 0.09 : 0.14);
  else c.walk.forEach((n, i) => pluck(ctx, p, n, t + i * beat, i === 0 ? 0.16 : 0.12));

  // Brushes: swung eighths, accents on 2 and 4. Straight sixteenths when tense.
  {
    if (tense) for (let i = 0; i < 16; i++) brush(ctx, p, p.noise, t + i * (beat / 4), i % 4 === 0 ? 0.05 : 0.025, 0.05);
    else for (let i = 0; i < 8; i++) brush(ctx, p, p.noise, swing(i), i === 2 || i === 6 ? 0.06 : 0.03, i % 2 ? 0.06 : 0.11, 6000);
  }

  // Tabla: a "dha" on one, a quick "na" pair late in the bar.
  tabla(ctx, p, t, 0.11);
  tabla(ctx, p, swing(5), 0.06, true);
  if (bar % 2) tabla(ctx, p, swing(7), 0.05, true);

  // Vibes comp on the offbeats.
  if (!tense && phrase !== 1 && phrase !== 2) {
    for (const i of [3, 6]) c.comp.forEach((n) => vibes(ctx, p, n, swing(i), 0.022, 0.45));
  }

  // The motif, then again an octave up; a held low pad under it when tense.
  if (!tense && (phrase === 1 || phrase === 2)) {
    for (const [pos, n, l] of MOTIF[bar % 4]) vibes(ctx, p, n + (phrase === 2 ? 12 : 0), swing(pos), 0.06, Math.max(0.4, l * beat * 0.6));
    c.comp.forEach((n) => vibes(ctx, p, n - 12, t, 0.015, 1.8));
  }
  if (tense) {
    pad(ctx, p, c.comp.map((n) => n - 12), t, len, 0.016, 500);
    if (r() < 0.5) vibes(ctx, p, c.comp[2] + 12, t + beat * 3, 0.03, 0.4);
  }
  return len;
}

/* ------------------------------------------------------------------ mela: a winter fair at night */

// D Khamaj, 4/4: the seventh is natural going up and flat coming down. I - I - IV - V, I - bVII - IV - I.
const ML = [
  { root: 38, chord: [62, 66, 69] },
  { root: 38, chord: [62, 66, 69] },
  { root: 43, chord: [62, 67, 71] },
  { root: 45, chord: [61, 64, 69] },
  { root: 38, chord: [62, 66, 69] },
  { root: 36, chord: [60, 64, 67] },
  { root: 43, chord: [62, 67, 71] },
  { root: 38, chord: [62, 66, 69] },
];
// The tune: [eighth, midi, length in eighths], one list for each bar. Our own.
const MELA_TUNE: [number, number, number][][] = [
  [[0, 69, 2], [2, 71, 1], [3, 69, 1], [4, 66, 2], [6, 64, 1], [7, 66, 1]],
  [[0, 69, 3], [3, 74, 1], [4, 73, 1], [5, 71, 1], [6, 69, 2]],
  [[0, 71, 2], [2, 74, 1], [3, 71, 1], [4, 69, 1], [5, 67, 1], [6, 71, 2]],
  [[0, 69, 1], [1, 67, 1], [2, 66, 1], [3, 64, 1], [4, 69, 4]],
  [[0, 74, 2], [2, 76, 1], [3, 74, 1], [4, 72, 1], [5, 71, 1], [6, 69, 2]],
  [[0, 72, 2], [2, 71, 1], [3, 69, 1], [4, 67, 3], [7, 69, 1]],
  [[0, 71, 1], [1, 69, 1], [2, 67, 2], [4, 66, 1], [5, 67, 1], [6, 64, 2]],
  [[0, 66, 1], [1, 64, 1], [2, 62, 6]],
];
// Keherwa, the eight-beat folk rhythm: low drum on "dha", "ge" and "dhi", high on "na" and "ti".
const KEHERWA: [number, boolean, number][] = [[0, false, 0.13], [1, false, 0.06], [2, true, 0.07], [3, true, 0.04], [4, true, 0.07], [5, true, 0.035], [6, false, 0.09], [7, true, 0.06]];

function melaBar(ctx: BaseAudioContext, p: Playing, bar: number, t: number) {
  const festive = mood === "tense";
  const beat = festive ? 0.56 : 0.72; // about 107 or 83 bpm
  const len = beat * 4;
  const at = (i: number) => t + i * (beat / 2);
  const c = ML[bar % 8];
  const phrase = Math.floor(bar / 8) % 4;
  const r = rng(bar * 7907 + 3);

  pad(ctx, p, [c.root + 12, c.root + 19, c.chord[1]], t, len, festive ? 0.011 : 0.014, 700);
  pluck(ctx, p, c.root, t, 0.1);
  pluck(ctx, p, c.root + 7, t + beat * 2, 0.07);

  if (!festive) {
    // Thin and slow: the string picks at the chord, the drum only taps.
    for (const i of [0, 3, 4, 6]) if (i === 0 || r() < 0.7) string(ctx, p, c.chord[Math.floor(r() * 3)] + (r() < 0.25 ? 12 : 0), at(i), i === 0 ? 0.03 : 0.02);
    tabla(ctx, p, t, 0.06);
    tabla(ctx, p, at(4), 0.03, true);
    if (bar % 2) tabla(ctx, p, at(6), 0.04);
    // Now and then a few notes of the tune drift over from the other side of the fair.
    if (phrase === 2) for (const [pos, n, l] of MELA_TUNE[bar % 8]) reed(ctx, p, n, at(pos), l * (beat / 2) * 0.9, 0.005);
    return len;
  }

  for (const [i, high, v] of KEHERWA) tabla(ctx, p, at(i), v, high);
  if (bar % 4 === 3) for (const i of [7, 7.5]) tabla(ctx, p, at(i), 0.07, true);
  for (let i = 0; i < 8; i += 2) brush(ctx, p, p.noise, at(i + 1), 0.022, 0.05, 8500);
  for (const [pos, n, l] of MELA_TUNE[bar % 8]) {
    if (phrase !== 3) reed(ctx, p, n, at(pos), l * (beat / 2) * 0.9, 0.012);
    if (phrase % 2 === 1) string(ctx, p, n + 12, at(pos), 0.03, 0.8);
  }
  if (phrase === 0 || phrase === 2) for (const i of [2, 3, 6]) c.chord.forEach((n) => string(ctx, p, n, at(i), 0.012, 0.5));
  return len;
}

const BARS: Record<Theme, (ctx: BaseAudioContext, p: Playing, bar: number, t: number) => number> = { footprints: footprintsBar, heist: heistBar, mela: melaBar };

/**
 * Render a theme offline, for checking levels (dev only; the page exposes it as window.__music).
 * Returns the buffer and its peak and loudness.
 */
export async function renderPreview(theme: Theme, m: Mood, seconds = 30) {
  const sr = 44100;
  const ctx = new OfflineAudioContext(2, sr * seconds, sr);
  const noise = ctx.createBuffer(1, sr * 2, sr);
  const d = noise.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02;
    d[i] = last * 3.5 + w * 0.04;
  }
  const bus = ctx.createGain();
  bus.gain.value = LEVEL * TRIM[theme] * 0.9;
  bus.connect(ctx.destination);
  const wet = ctx.createGain();
  wet.connect(makeReverb(ctx)).connect(bus);
  const p: Playing = { theme, noise, bus, wet, bar: 0, nextBar: 0, timer: 0 as unknown as ReturnType<typeof setInterval> };
  const was = mood;
  mood = m;
  fpLast = 77;
  while (p.nextBar < seconds - 3) {
    p.nextBar += BARS[theme](ctx, p, p.bar, p.nextBar);
    p.bar++;
  }
  mood = was;
  const buf = await ctx.startRendering();
  let peak = 0;
  let sum = 0;
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) {
    peak = Math.max(peak, Math.abs(ch[i]));
    sum += ch[i] * ch[i];
  }
  return { buf, peak, rms: Math.sqrt(sum / ch.length) };
}
