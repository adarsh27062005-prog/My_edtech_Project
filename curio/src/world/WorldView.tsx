"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Director } from "./director";
import type { Stick } from "./input";
import { Stage } from "./stage";
import { useHasKeyboard } from "@/components/chapter/Keycap";

/** Remembered choice of the painted view, for devices where the 3D world is too much. */
export const SIMPLE_KEY = "curio-simple-view";
export const wantsSimple = () => typeof window !== "undefined" && localStorage.getItem(SIMPLE_KEY) === "1";
export function setSimple(on: boolean) {
  localStorage.setItem(SIMPLE_KEY, on ? "1" : "0");
  window.dispatchEvent(new Event(SIMPLE_KEY));
}

let able: boolean | null = null;
/** Can this browser draw the world at all? */
export function canDraw(): boolean {
  if (able !== null) return able;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    able = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    able = false;
  }
  return able;
}

type Built = Director & { onFail: ((e: unknown) => void) | null };

/**
 * The 3D world of a chapter: makes the stage, hands it to the chapter's director, and covers what can go
 * wrong (no WebGL, a file that didn't arrive). `fallback` is the painted view that needs neither.
 * `still` shows from the first moment and melts into the world once that has come out of the dark.
 */
export function WorldView({ create, paused = false, fallback, still }: { create: (stage: Stage) => Built; paused?: boolean; fallback: React.ReactNode; still?: React.ReactNode }) {
  const [simple, setSimpleNow] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [stick, setStick] = useState<Stick>(null);
  const [walking, setWalking] = useState(false);
  const [shown, setShown] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const keyboard = useHasKeyboard();
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const make = useRef(create);

  useEffect(() => {
    const read = () => setSimpleNow(wantsSimple() || !canDraw());
    read();
    window.addEventListener(SIMPLE_KEY, read);
    return () => window.removeEventListener(SIMPLE_KEY, read);
  }, []);

  useEffect(() => {
    if (simple !== false || !host.current) return;
    const el = host.current;
    let director: Built | null = null;
    // Deferred, so React's mount-unmount-mount in development never leaves two worlds behind.
    const id = requestAnimationFrame(() => {
      try {
        const s = new Stage(el);
        stage.current = s;
        s.onReady = () => setShown(true);
        s.onWait = setWaiting;
        s.input.onStick = setStick;
        s.input.onEnabled = setWalking;
        setWalking(s.input.enabled);
        director = make.current(s);
        director.onFail = (e) => {
          console.error(e);
          setFailed(true);
        };
        if (process.env.NODE_ENV === "development") Object.assign(window, { __stage: s, __director: director });
      } catch (e) {
        console.error(e);
        setFailed(true);
      }
    });
    return () => {
      cancelAnimationFrame(id);
      director?.dispose();
      stage.current = null;
      setStick(null);
      setWalking(false);
      setShown(false);
      setWaiting(false);
    };
  }, [simple, round]);

  // A book or the story log over the world: let it rest, so the page turns get the whole machine.
  useEffect(() => {
    if (stage.current) stage.current.paused = paused;
  }, [paused, round, simple]);

  const again = useCallback(() => {
    setFailed(false);
    setRound((n) => n + 1);
  }, []);

  if (simple) return fallback;
  return (
    <>
      {simple === false && <div ref={host} className="bleed overflow-hidden bg-[#0b0d14]" key={round} />}
      {still && (
        <div aria-hidden className={`pointer-events-none absolute inset-0 transition-opacity duration-[1300ms] ${shown ? "opacity-0" : ""}`}>
          {still}
        </div>
      )}
      {waiting && !still && !failed && (
        <div role="status" className="fade pointer-events-none absolute inset-x-0 bottom-[14cqh] z-10 flex flex-col items-center gap-[2.2cqh] text-[max(1.2cqw,11.5px)] text-[#d9cfbe]/80">
          <span aria-hidden className="waiting-mark" />
          On the way…
        </div>
      )}
      {stick && (
        <div aria-hidden className="pointer-events-none absolute z-10" style={{ left: `calc(${stick.x}px - var(--bx))`, top: `calc(${stick.y}px - var(--by))` }}>
          <span className="absolute h-[21cqh] w-[21cqh] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/35 bg-white/[0.06]" />
          <span
            className="absolute h-[8.5cqh] w-[8.5cqh] rounded-full border border-white/50 bg-white/25"
            style={{ transform: `translate(calc(-50% + ${stick.dx * 8}cqh), calc(-50% + ${stick.dy * 8}cqh))` }}
          />
        </div>
      )}
      {walking && !keyboard && !paused && !failed && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            stage.current?.input.jump();
          }}
          className="absolute bottom-[calc(7cqh-var(--by))] right-[calc(3cqw-var(--bx))] z-10 flex h-[max(15cqh,52px)] w-[max(15cqh,52px)] touch-none select-none items-center justify-center rounded-full border border-white/45 bg-[rgba(12,12,20,0.42)] text-[max(1.2cqw,11.5px)] font-semibold text-white/90 active:bg-white/25"
        >
          Jump
        </button>
      )}
      {failed && (
        <div className="bleed z-50 flex items-center justify-center bg-[rgba(8,7,11,0.86)] text-center text-[#efe7da]">
          <div className="max-w-[46cqw]">
            <h2 className="font-fell text-[2.6cqw] leading-tight text-lamp-soft">This place didn&apos;t load</h2>
            <p className="mt-[1cqw] text-[max(1.25cqw,10.5px)] leading-relaxed text-[#cfc6b6]">Check your internet connection, then try again. Your progress is saved.</p>
            <div className="mt-[1.8cqw] flex justify-center gap-[1cqw]">
              <button type="button" onClick={again} data-primary className="lamp-focus rounded-[0.35cqw] bg-lamp px-[1.6cqw] py-[0.7cqw] text-[max(1.2cqw,10.5px)] font-semibold text-[#21170c] hover:bg-lamp-soft">
                Try again
              </button>
              <button type="button" onClick={() => { setFailed(false); setSimple(true); }} className="lamp-focus rounded-[0.35cqw] px-[1.6cqw] py-[0.7cqw] text-[max(1.2cqw,10.5px)] ring-1 ring-white/30 hover:ring-lamp">
                Use the simple view
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
