"use client";

import { Children, useEffect, useState } from "react";

/** A dark dot with a soft edge, 12 pixels wide, and a dark square kept the way photographs are, which browsers paint differently. */
const DOT = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAwAAAAMCAYAAABWdVznAAAAzUlEQVR42o3RsWrDQBAE0JeTisguBEoCMSgQu0ny//8TBWIwtrHgCkdtmj04XPngit2d2ZuZe3geXjWU2zcMDV3US8PckAumlZSzxRtesI7eFWf8YlIRtvjADhv0Qcg4YBX11Er62LzDJ97xFIBLRf7D3EqGkLEJ8BfGAO2rl44YWkkXmvvYPOIxgCNOMVujq03fdVrJEmnk0Ly/kXSJ2RVLK5kjukNl8FSZ/onZuZjOkfOqMngb63dgcvEwVdEd7/m4QpoxoIveEr1cQP/NyzfGEx14kAAAAABJRU5ErkJggg==";
const PHOTO = "data:image/webp;base64,UklGRiwAAABXRUJQVlA4ICAAAABwAQCdASoQABAAA4BaJYwC7AFAAAD+8MsU63CsdYqAAA==";
const flat = { width: 34, height: 22, flex: "none" } as const;
const round = { ...flat, borderRadius: 5 } as const;
const clip = { ...round, overflow: "hidden" } as const;
const layer = { willChange: "transform, opacity, filter" } as const;
const words = { borderRadius: 5, flex: "none", padding: "2px 5px", fontSize: 10, color: "rgba(30,26,22,.95)" } as const;
const three = "brightness(.44) saturate(.5) hue-rotate(14deg)";

// eslint-disable-next-line @next/next/no-img-element -- a dot that lives in the page itself, nothing to load
const Dot = ({ src = DOT, style }: { src?: string; style?: React.CSSProperties }) => <img src={src} alt="" style={{ ...flat, maxWidth: "none", ...style }} />;

/** The samples. Their colours don't matter, the way they are painted does: each one needs a drawing program that none before it has. */
const samples = (
  <>
    {/* a sign over a thing: a ringed box with a soft shadow, a key cap with a hard one */}
    <div style={{ ...words, background: "rgba(14,12,18,.88)", boxShadow: "0 0 0 1px rgba(60,50,30,.5), 0 4px 18px rgba(0,0,0,.55)" }}>
      <kbd style={{ ...words, border: "1px solid rgba(40,36,30,.7)", background: "#1a1714", boxShadow: "0 3px 0 #0c0a08" }}>E</kbd>
    </div>
    <div style={{ ...round, background: "#14121a", boxShadow: "0 0 0 3px #1a1a1a, 0 0 18px 4px rgba(20,20,20,.5), inset 0 0 0 1px #222" }} />
    {/* a page of a book: corners that differ, a shadow outside and one inside */}
    <div style={{ ...flat, borderRadius: "3px 10px 10px 3px", background: "#14121a", boxShadow: "0 6px 16px rgba(0,0,0,.6)" }} />
    <div style={{ ...flat, borderRadius: "3px 10px 10px 3px", background: "#14121a", boxShadow: "inset 8px 0 14px rgba(0,0,0,.6)" }} />
    <div style={{ ...flat, width: 22, borderRadius: 99, background: "#14121a", boxShadow: "inset 0 0 12px rgba(0,0,0,.6)" }} />
    <div style={{ ...round, border: "2px dashed #1a1a1a" }} />
    {/* gradients, in square and in round boxes */}
    <div style={{ ...flat, background: "linear-gradient(90deg, rgba(20,13,32,.8), transparent)" }} />
    <div style={{ ...flat, background: "radial-gradient(rgba(20,16,24,.55), rgba(10,8,14,.88) 60%, transparent)" }} />
    <div style={{ ...round, background: "linear-gradient(180deg, #1c1630, #120d20)" }} />
    <div style={{ ...round, background: "linear-gradient(90deg, #111, #222, #111, #222, #111, #222)" }} />
    <div style={{ ...round, background: "radial-gradient(#1a1520, #0a080e)", mixBlendMode: "screen" }} />
    <div style={{ ...round, background: "linear-gradient(180deg, #1a1a1a, #111)", filter: "brightness(1.07)" }} />
    {/* panels on a layer of their own: coming up while they fade in, and one that brightens */}
    <div style={{ ...clip, ...layer, opacity: 0.6 }}>
      <div style={{ ...flat, ...layer, background: "linear-gradient(#1a1520, #14121a)" }} />
    </div>
    <div style={{ ...clip, ...layer, opacity: 0.6, transform: "translateY(3.4px)" }}>
      <div style={{ ...flat, ...layer, background: "linear-gradient(#1a1520, #14121a)" }} />
    </div>
    <div style={clip}>
      <div style={{ ...flat, ...layer, background: "#14121a", filter: "brightness(1.2)" }} />
    </div>
    {/* faces and pictures in their frames: whole, faded, tilted, toned, with a shadow of their own */}
    <div style={{ ...clip, width: 22, borderRadius: 99, border: "2px solid #1a1a1a" }}>
      <Dot style={{ width: "100%", height: "300%", objectFit: "cover" }} />
    </div>
    <div style={{ transform: "scale(1.07)" }}>
      <div style={{ ...flat, width: 22, borderRadius: 99, border: "2px solid #1a1a1a", background: `#111 url(${DOT}) 0 0 / 34px 50px no-repeat` }} />
    </div>
    <Dot style={{ borderRadius: 5 }} />
    <Dot style={{ borderRadius: 5, opacity: 0.6 }} />
    <div style={clip}>
      <Dot style={{ transform: "rotate(4deg)" }} />
    </div>
    <div style={clip}>
      <Dot style={{ borderRadius: 5, opacity: 0.6 }} />
    </div>
    <div style={clip}>
      <div style={{ ...clip, margin: "-3px 0 0 -3px" }}>
        <Dot style={{ opacity: 0.6 }} />
      </div>
    </div>
    <div style={clip}>
      <Dot style={{ filter: "brightness(.5) saturate(.8)" }} />
    </div>
    <div style={clip}>
      <Dot style={{ filter: three }} />
    </div>
    <Dot style={{ borderRadius: 5, filter: three }} />
    <div style={clip}>
      <Dot style={{ filter: "drop-shadow(0 3px 5px #000)" }} />
    </div>
    <Dot style={{ filter: "drop-shadow(0 8px 14px rgba(0,0,0,.7))" }} />
    <Dot src={PHOTO} />
    <Dot src={PHOTO} style={{ filter: "brightness(.7)" }} />
    <div style={clip}>
      <Dot src={PHOTO} />
    </div>
    <div style={clip}>
      <Dot src={PHOTO} style={{ opacity: 0.6 }} />
    </div>
    <div style={clip}>
      <Dot src={PHOTO} style={{ filter: three }} />
    </div>
    {/* drawings: lines, dashes, curves, areas, a glowing beam, a string and its shadow, a trembling hand; paper; letters with a shadow */}
    <svg viewBox="0 0 60 30" width={60} height={30} style={{ flex: "none", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.5))" }}>
      <defs>
        <linearGradient id="first-line">
          <stop stopColor="#1a1a1a" />
          <stop offset="1" stopColor="#0c0c0c" />
        </linearGradient>
        <radialGradient id="first-screen" cx="50%" cy="45%" r="75%">
          <stop stopColor="#1a1a1a" />
          <stop offset="1" stopColor="#0c0c0c" />
        </radialGradient>
        <filter id="first-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
        <filter id="first-string">
          <feDropShadow dx="0" dy="2" stdDeviation="1.5" floodOpacity="0.5" />
        </filter>
        <filter id="first-hand">
          <feTurbulence baseFrequency="0.03" numOctaves="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3" />
        </filter>
      </defs>
      <rect width="60" height="30" rx="4" fill="url(#first-screen)" />
      <line x1="4" y1="24" x2="50" y2="8" stroke="#1c1c1c" strokeWidth="6" opacity="0.5" filter="url(#first-glow)" />
      <path d="M4 4Q30 30 56 6" fill="none" stroke="#1c1c1c" strokeWidth="2" filter="url(#first-string)" />
      <path d="M4 28L56 22" fill="none" stroke="#1c1c1c" strokeWidth="2" filter="url(#first-hand)" />
      <path d="M3 24C12 2 22 28 34 8" fill="none" stroke="#1c1c1c" strokeWidth="3" strokeLinecap="round" />
      <path d="M3 27L20 20L40 27" fill="none" stroke="rgba(28,28,28,.6)" strokeWidth="1.5" strokeDasharray="4 3" />
      <path d="M40 4L56 6L50 16L58 24L42 26Z" fill="url(#first-line)" stroke="url(#first-line)" />
      <path d="M30 5L38 9L32 14Z" fill="#1c1c1c" />
      <circle cx="24" cy="12" r="5" fill="none" stroke="#1c1c1c" strokeWidth="2" />
      <circle cx="48" cy="14" r="6" fill="#1c1c1c" filter="url(#first-glow)" />
      <text x="6" y="12" fontSize="8" fill="#1c1c1c">
        6 V
      </text>
    </svg>
    <svg viewBox="0 0 300 30" width={300} height={30} style={{ flex: "none" }}>
      <line x1="4" y1="26" x2="294" y2="6" stroke="#1c1c1c" strokeWidth="6" opacity="0.5" filter="url(#first-glow)" />
    </svg>
    <b style={{ ...words, textShadow: "0 0 8px #1a1a1a", filter: "drop-shadow(0 3px 6px #000)", background: "#111" }}>Aa</b>
    <div className="paper" style={flat} />
    <div style={{ ...flat, background: "radial-gradient(#1a1520, #0a080e)" }} />
    <div style={{ ...flat, background: "#14121a", maskImage: "radial-gradient(#000, transparent)" }} />
    <div style={{ ...flat, background: "rgba(20,20,20,.5)", backdropFilter: "blur(3px)" }} />
  </>
);
const SAMPLES = Children.toArray(samples.props.children);

/** The browser that has painted them all once. It keeps the programs on disk until its next update, and then its name changes. */
const DONE = "curio-painted";
const known = () => {
  try {
    return localStorage.getItem(DONE) === navigator.userAgent;
  } catch {
    return false; // private window
  }
};
const note = () => {
  try {
    localStorage.setItem(DONE, navigator.userAgent);
  } catch {
    /* private window */
  }
};

/**
 * One of each kind of thing the chapters paint over the world, too faint to see. The first time a browser paints a new kind of thing
 * (a ringed box, a gradient in a round frame, a toned picture) it stops to build a small drawing program for it, and the world
 * stands still with it: half a second for the first lesson panel in a new Chrome. Here that happens on the chapters page, while the
 * player is choosing, a small `bite` at a time. A chapter opened straight away does it behind its still picture, which takes a second,
 * once.
 */
export default function FirstPaint({ delay = 200, bite = 14, rest = 240 }: { delay?: number; bite?: number; rest?: number }) {
  const [shown, setShown] = useState(0);
  const all = shown >= SAMPLES.length, over = shown > SAMPLES.length;
  useEffect(() => {
    if (over) return note();
    if (!shown && known()) return;
    let t = 0, r = 0;
    const next = () => setShown(all ? SAMPLES.length + 1 : Math.min(shown + bite, SAMPLES.length));
    // Two pictures on, the last bite is on the screen. A clock alone would pile them up, and the page would stop for all of them at once.
    if (!shown) t = window.setTimeout(next, delay);
    else r = requestAnimationFrame(() => (r = requestAnimationFrame(() => (t = window.setTimeout(next, all ? 1200 : rest)))));
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(r);
    };
  }, [shown, all, over, delay, bite, rest]);
  if (!shown || over) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed bottom-0 left-0 z-50 flex w-[30rem] max-w-full flex-wrap items-center gap-2 p-4" style={{ opacity: 0.013, willChange: "transform" }}>
      {SAMPLES.slice(0, shown)}
    </div>
  );
}
