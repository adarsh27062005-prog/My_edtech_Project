"use client";

import { useEffect, useState } from "react";
import Still from "@/components/chapter/Still";
import { setAmbience, sfx } from "@/game/audio/sound";
import { CASE, check, isLocked, useGame } from "@/game/state/store";
import { goLabel, isSpecial, lookLabel } from "@/game/world/labels";

const W = 1376;
const H = 768;
const at = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

/** The case as flat paintings to click on, for a browser or phone that can't draw the 3D world. */
export default function SimpleView() {
  const screen = useGame((s) => s.screen);
  const location = useGame((s) => s.location);
  const state = useGame();
  const locked = isLocked(state);
  const loc = screen === "play" ? CASE.locations[location] : null;
  const [step, setStep] = useState(0);
  const trail = state.modal === "trail" ? loc?.trail : null;

  useEffect(() => {
    useGame.setState({ loadProgress: 1, arriving: false });
  }, []);
  useEffect(() => {
    if (loc) setAmbience(loc.ambience);
  }, [loc]);

  const spot = "lamp-focus group absolute rounded-[0.4cqw]";
  const tag = "pointer-events-none absolute whitespace-nowrap rounded-[0.3cqw] bg-[rgba(14,12,18,0.86)] px-[0.7cqw] py-[0.3cqw] text-[max(1cqw,10.5px)] text-[#f1ebdf] ring-1 ring-white/15 group-hover:ring-lamp group-focus-visible:ring-lamp";
  // A name near the edge of the picture lines up with the edge, so none of it is cut off.
  const side = (x: number) => (x < W * 0.14 ? "left-[0.6cqw]" : x > W * 0.86 ? "right-[0.6cqw]" : "left-1/2 -translate-x-1/2");

  // The opening screen: the same picture as in the 3D world, out to the edges of the window.
  if (!loc) return <div data-painted className="contents"><Still of="footprints" /></div>;
  const bg = `/game/bg/${loc.bg}.webp`;
  return (
    <div data-painted className="absolute inset-0 overflow-hidden bg-[#0d0c11]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={bg} src={bg} alt="" className={`fade absolute inset-0 h-full w-full object-cover ${loc.flashback ? "sepia" : ""}`} />
      {!locked && (
        <>
          {loc.hotspots
            .filter((h) => check(h.showWhen, state))
            .map((h) => (
              <button key={h.id} type="button" className={spot} style={{ ...at(h.rect.x, h.rect.y), width: `${(h.rect.w / W) * 100}%`, height: `${(h.rect.h / H) * 100}%` }} onClick={() => { sfx.select(); state.examine(location, h.id); }}>
                <span className={`${tag} ${side(h.rect.x + h.rect.w / 2)} top-1/2 -translate-y-1/2 ${isSpecial(h) ? "text-lamp-soft" : ""}`}>{lookLabel(h)}</span>
              </button>
            ))}
          {loc.exits
            .filter((x) => check(x.showWhen, state))
            .map((x) => (
              <button key={x.id} type="button" className={spot} style={{ ...at(x.rect.x, x.rect.y), width: `${(x.rect.w / W) * 100}%`, height: `${(x.rect.h / H) * 100}%` }} onClick={() => { sfx.door(); state.travel(x.to, x.arrive); }}>
                <span className={`${tag} ${side(x.rect.x + x.rect.w / 2)} bottom-[1cqw] text-lamp`}>{goLabel(x.label)}</span>
              </button>
            ))}
        </>
      )}
      {loc.npcs
        .filter((n) => check(n.showWhen, state))
        .map((n) => {
          const c = CASE.characters[n.id];
          return (
            <button key={n.id} type="button" disabled={locked} className={`${spot} h-[52%]`} style={{ ...at(n.at.x, n.at.y), transform: "translate(-50%, -96%)" }} onClick={() => { sfx.select(); state.talk(n.id); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.art && <img src={`/game/ch/${c.art}.webp`} alt="" className={`h-full w-auto ${c.faces !== n.facing ? "-scale-x-100" : ""}`} />}
              {!locked && <span className={`${tag} ${side(n.at.x)} -top-[1.6cqw]`}>Talk to {c.name.replace(/^The /, "the ")}</span>}
            </button>
          );
        })}
      {trail?.slice(0, step + 1).map((p, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Footprint ${i + 1}`}
          disabled={i !== step}
          className={`lamp-focus absolute h-[4cqw] w-[4cqw] -translate-x-1/2 -translate-y-1/2 rounded-full ${i === step ? "animate-pulse bg-lamp/40 ring-2 ring-lamp" : "bg-[#2b1c10]/70"}`}
          style={at(p.x, p.y)}
          onClick={() => {
            sfx.pin();
            if (step + 1 < trail.length) return setStep(step + 1);
            setStep(0);
            state.finishTrail();
          }}
        />
      ))}
    </div>
  );
}
