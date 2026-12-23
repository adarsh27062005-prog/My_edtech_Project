"use client";

/**
 * Procedural sound: every ambience and effect is synthesised with Web Audio,
 * so the game needs no audio files and costs nothing to run.
 * The context starts on the first user gesture (the title-screen button).
 */

type Ambience = "wind" | "fire" | "room" | "rain" | "hum" | "fair" | "sizzle";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let current: { kind: Ambience; stop: () => void } | null = null;
let crackleTimer: ReturnType<typeof setTimeout> | null = null;
let muted = typeof window !== "undefined" && localStorage.getItem("curio-muted") === "1";
const listeners = new Set<(m: boolean) => void>();

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return;
  }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  // Two seconds of brown-ish noise, reused by everything.
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    d[i] = last * 3.5 + white * 0.04;
  }
}

/** The shared audio graph, for the music engine. Null until the first click unlocks audio. */
export function audioGraph() {
  return ctx && master && noiseBuf ? { ctx, master, noise: noiseBuf } : null;
}

export function isMuted() {
  return muted;
}

export function onMuteChange(fn: (m: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setMuted(m: boolean) {
  muted = m;
  localStorage.setItem("curio-muted", m ? "1" : "0");
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.1);
  listeners.forEach((fn) => fn(m));
}

function noiseSource(loop = true) {
  const src = ctx!.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = loop;
  return src;
}

export function setAmbience(kind: Ambience) {
  if (!ctx || !master) return;
  if (current?.kind === kind) return;
  current?.stop();
  if (crackleTimer) clearTimeout(crackleTimer);

  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(master);
  const t = ctx.currentTime;
  const nodes: AudioScheduledSourceNode[] = [];

  const src = noiseSource();
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  src.connect(lp).connect(out);
  nodes.push(src);

  if (kind === "wind") {
    lp.frequency.value = 520;
    lp.Q.value = 0.8;
    // Slow gusts.
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain).connect(lp.frequency);
    lfo.start();
    nodes.push(lfo);
    out.gain.setTargetAtTime(0.32, t, 1.2);
  } else if (kind === "fire") {
    lp.frequency.value = 320;
    out.gain.setTargetAtTime(0.22, t, 1);
    const crackle = () => {
      if (!ctx || current?.kind !== "fire") return;
      const n = noiseSource(false);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1800 + Math.random() * 2500;
      const g = ctx.createGain();
      const now = ctx.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.05 + Math.random() * 0.08, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03 + Math.random() * 0.05);
      n.connect(hp).connect(g).connect(out);
      n.start(now, Math.random());
      n.stop(now + 0.1);
      crackleTimer = setTimeout(crackle, 60 + Math.random() * (Math.random() < 0.2 ? 900 : 260));
    };
    crackle();
  } else if (kind === "fair" || kind === "sizzle") {
    // A crowd, some way off: two bands of voices that swell and thin out on their own slow beats.
    lp.frequency.value = 1500;
    lp.disconnect();
    for (const [freq, q, vol, rates] of [
      [330, 1.1, 0.8, [0.23, 1.9, 3.1]],
      [760, 1.6, 0.5, [0.31, 2.6, 4.3]],
    ] as [number, number, number, number[]][]) {
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = freq;
      band.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = vol;
      for (const r of rates) {
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = r * (0.9 + Math.random() * 0.2);
        depth.gain.value = vol * 0.22;
        lfo.connect(depth).connect(g.gain);
        lfo.start();
        nodes.push(lfo);
      }
      lp.connect(band).connect(g).connect(out);
    }
    out.gain.setTargetAtTime(0.34, t, 1.4);
    // Now and then: a toy whistle or a bell at some stall. At the stove, hot oil instead.
    const now = () => {
      if (!ctx || current?.kind !== kind) return;
      if (kind === "sizzle") {
        const n = noiseSource(false);
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 3500 + Math.random() * 3000;
        const g = ctx.createGain();
        const at = ctx.currentTime;
        const d = 0.05 + Math.random() * 0.16;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.1 + Math.random() * 0.16, at + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, at + d);
        n.connect(hp).connect(g).connect(out);
        n.start(at, Math.random());
        n.stop(at + d + 0.05);
        crackleTimer = setTimeout(now, 35 + Math.random() * 90);
        return;
      }
      const f = [1174, 1318, 1568][Math.floor(Math.random() * 3)];
      if (Math.random() < 0.5) [0, 0.16].forEach((w) => blip(f, 0.5, "sine", 0.008, w));
      else blip(f * 0.75, 0.28, "triangle", 0.007, 0, f);
      crackleTimer = setTimeout(now, 3500 + Math.random() * 7000);
    };
    crackleTimer = setTimeout(now, kind === "sizzle" ? 200 : 2500);
  } else if (kind === "rain") {
    // Monsoon: a wide hiss with a low roof-drum under it.
    lp.frequency.value = 5200;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 700;
    lp.disconnect();
    lp.connect(hp).connect(out);
    const drum = noiseSource();
    const dl = ctx.createBiquadFilter();
    dl.type = "lowpass";
    dl.frequency.value = 160;
    const dg = ctx.createGain();
    dg.gain.value = 0.9;
    drum.connect(dl).connect(dg).connect(out);
    drum.start(0, Math.random() * 2);
    nodes.push(drum);
    out.gain.setTargetAtTime(0.2, t, 1.5);
  } else if (kind === "hum") {
    // Wiring and a fluorescent buzz behind the walls.
    lp.frequency.value = 200;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = 50;
    const of = ctx.createBiquadFilter();
    of.type = "lowpass";
    of.frequency.value = 240;
    const og = ctx.createGain();
    og.gain.value = 0.05;
    o.connect(of).connect(og).connect(out);
    o.start();
    nodes.push(o);
    out.gain.setTargetAtTime(0.16, t, 1);
  } else {
    lp.frequency.value = 180;
    out.gain.setTargetAtTime(0.16, t, 1);
  }

  src.start(0, Math.random() * 2);
  current = {
    kind,
    stop: () => {
      const now = ctx!.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setTargetAtTime(0, now, 0.4);
      setTimeout(() => nodes.forEach((n) => n.stop()), 2000);
    },
  };
}

/** Fade the background sound out (leaving a chapter). */
export function stopAmbience() {
  current?.stop();
  current = null;
  if (crackleTimer) clearTimeout(crackleTimer);
}

function blip(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, glideTo?: number) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function burst(filter: BiquadFilterType, freq: number, dur: number, vol: number, when = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const n = noiseSource(false);
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(master);
  n.start(t, Math.random());
  n.stop(t + dur + 0.05);
}

export const sfx = {
  /** A footstep. force: 0.6 for a stroll, 1 for a run, more for a landing. */
  step(surface: "snow" | "wood" | "stone" | "wet", force = 0.6) {
    const k = force / 0.6;
    if (surface === "snow") {
      burst("bandpass", 900 + Math.random() * 500, 0.09 + 0.02 * k, Math.min(0.2, 0.08 * k));
      if (force > 0.8) burst("lowpass", 380, 0.07, 0.05 * k);
    } else if (surface === "wood") {
      blip(95 + Math.random() * 20, 0.07, "sine", Math.min(0.14, 0.05 * k));
      burst("lowpass", 600, 0.05, 0.03 * k);
    } else {
      burst("bandpass", 1500 + Math.random() * 500, 0.035, 0.05 * k);
      blip(120 + Math.random() * 25, 0.045, "sine", 0.03 * k, 0, 80);
      if (surface === "wet") burst("highpass", 2600, 0.12, 0.022 * k, 0.015);
    }
  },
  /** Cloth and breath as somebody jumps, and the ground when they land. */
  hop() {
    burst("bandpass", 700, 0.16, 0.05);
  },
  land(surface: "snow" | "wood" | "stone" | "wet", hard = 1) {
    sfx.step(surface, 1.1 * hard);
    setTimeout(() => sfx.step(surface, 0.8 * hard), 28);
    blip(74, 0.16, "sine", 0.13 * hard, 0, 44);
  },
  select() {
    blip(660, 0.08, "triangle", 0.035);
  },
  reveal() {
    burst("highpass", 3000, 0.25, 0.05);
    blip(523, 0.9, "sine", 0.06, 0.05);
    blip(784, 1.1, "sine", 0.05, 0.16);
    blip(1046, 1.3, "sine", 0.03, 0.28);
  },
  pin() {
    blip(140, 0.12, "sine", 0.12, 0, 70);
    burst("lowpass", 1200, 0.05, 0.06);
  },
  wrong() {
    blip(180, 0.35, "triangle", 0.07, 0, 120);
  },
  solved() {
    [392, 494, 587, 784].forEach((f, i) => blip(f, 1.4, "sine", 0.05, i * 0.11));
  },
  door() {
    burst("lowpass", 500, 0.35, 0.12);
    blip(70, 0.3, "sine", 0.1, 0.02, 45);
  },
  slam() {
    burst("lowpass", 900, 0.5, 0.35);
    blip(55, 0.5, "sine", 0.25, 0, 35);
  },
  /** A short two-tone siren: the alarm rising. */
  alarm() {
    [0, 0.22].forEach((w) => blip(880, 0.2, "square", 0.03, w, 660));
  },
  laser() {
    blip(1800, 0.25, "sawtooth", 0.025, 0, 300);
  },
  dial() {
    burst("highpass", 4000, 0.03, 0.05);
    blip(1200, 0.03, "square", 0.015);
  },
  lever() {
    burst("lowpass", 700, 0.3, 0.2);
    blip(90, 0.4, "sine", 0.18, 0.05, 50);
  },
  sniff() {
    burst("bandpass", 2400, 0.18, 0.05);
    burst("bandpass", 2600, 0.22, 0.06, 0.22);
  },
  whoosh() {
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    const n = noiseSource(false);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 1.5;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(2200, t + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    n.connect(f).connect(g).connect(master);
    n.start(t, Math.random());
    n.stop(t + 0.5);
  },
  /** Lamps catching: the hum, the flicker, then a warm chord. Timed to the fair's light-up. */
  lights() {
    [0.5, 0.78, 1.02].forEach((w) => {
      burst("bandpass", 2600, 0.05, 0.05, w);
      blip(100, 0.12, "sawtooth", 0.018, w);
    });
    [294, 370, 440, 587].forEach((f, i) => blip(f, 2, "sine", 0.04, 1.35 + i * 0.09));
  },
  /** Clapping and a cheer. `size` 1 is a handful of people, 3 is the whole mela. */
  cheer(size = 1, when = 1.7) {
    for (let i = 0; i < 16 * size; i++) burst("bandpass", 1100 + Math.random() * 1300, 0.04, 0.02 + Math.random() * 0.035, when + Math.random() ** 1.4 * (1.2 + size * 0.7));
    for (let i = 0; i < size * 3; i++) {
      const f = 330 + Math.random() * 260;
      blip(f, 0.5 + Math.random() * 0.4, "triangle", 0.007, when + Math.random() * 0.5, f * 1.35);
    }
  },
  /** Ten thousand glass bangles, stirring. */
  glass() {
    for (let i = 0; i < 16; i++) blip(2300 + Math.random() * 2600, 0.35, "sine", 0.009, 1.5 + Math.random() * 1.5);
  },
  /** A dholak roll: the puppets take the stage. */
  drum() {
    [0, 0.22, 0.44, 0.55, 0.66, 0.88].forEach((w, i) => {
      blip(i % 2 ? 190 : 96, 0.16, "sine", 0.12, 1.6 + w, i % 2 ? 150 : 62);
      burst("lowpass", 900, 0.04, 0.05, 1.6 + w);
    });
  },
  /** Oil meeting batter. */
  sizzle() {
    burst("highpass", 3800, 1.6, 0.07, 1.6);
  },
  /** The giant wheel: a groan, then the motor picks up. */
  motor() {
    blip(46, 2.2, "sawtooth", 0.07, 1.2, 92);
    blip(140, 1.1, "triangle", 0.03, 1.4, 88);
    burst("lowpass", 260, 1.8, 0.16, 1.3);
  },
  /** A clock's tick: that cost a minute. */
  tick() {
    [0.35, 0.6].forEach((w) => blip(1500, 0.03, "square", 0.02, w));
  },
  page() {
    burst("highpass", 2500, 0.18, 0.04);
  },
  /** A soft two-note chime: something new to follow up. */
  lead() {
    blip(587, 0.6, "sine", 0.035);
    blip(880, 0.8, "sine", 0.03, 0.13);
  },
  type() {
    burst("bandpass", 3200 + Math.random() * 600, 0.018, 0.012);
  },
};
