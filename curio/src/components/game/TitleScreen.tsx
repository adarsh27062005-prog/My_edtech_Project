"use client";

import { CASE, useGame } from "@/game/state/store";
import { unlockAudio } from "@/game/audio/sound";
import { playMusic } from "@/game/audio/music";
import { Button } from "./parts";
import { AudioSwitches } from "./Hud";

export default function TitleScreen() {
  const begin = useGame((s) => s.begin);
  const started = useGame((s) => s.startedAt !== null);
  const progress = useGame((s) => s.loadProgress);
  const ready = progress >= 1;

  const go = (fresh: boolean) => {
    unlockAudio();
    playMusic("footprints");
    begin(fresh);
  };

  return (
    <div className="absolute inset-0 z-40 bg-[linear-gradient(90deg,rgba(10,9,14,0.92)_0%,rgba(10,9,14,0.7)_38%,rgba(10,9,14,0)_70%)]">
      <div className="absolute left-[2.6cqw] top-[2.4cqw] font-fell text-[1.5cqw] text-[#d8cfbf]">Curio</div>
      <div className="absolute left-[7cqw] top-1/2 max-w-[44cqw] -translate-y-1/2">
        <h1 className="rise font-fell text-[6.4cqw] leading-[0.95] text-[#f6eee0] [text-shadow:0_0.3cqw_2cqw_rgba(0,0,0,0.6)]">The Footprints Case</h1>
        <p className="rise mt-[1.6cqw] max-w-[34cqw] text-[1.45cqw] leading-relaxed text-[#ddd4c4]" style={{ animationDelay: "120ms" }}>
          A village in the snow. Money gone from an empty room. A man nobody can see. Find him, and find out what he is.
        </p>
        <div className="rise mt-[2.6cqw] flex items-center gap-[1cqw]" style={{ animationDelay: "240ms" }}>
          {started ? (
            <>
              <Button onClick={() => go(false)} disabled={!ready} autoFocus>
                {ready ? "Continue the case" : "Loading the village…"}
              </Button>
              <Button tone="quiet" onClick={() => go(true)} disabled={!ready}>
                Start again
              </Button>
            </>
          ) : (
            <Button onClick={() => go(true)} disabled={!ready} autoFocus>
              {ready ? "Begin the case" : `Loading the village… ${Math.round(progress * 100)}%`}
            </Button>
          )}
        </div>
        <div className="rise mt-[2cqw]" style={{ animationDelay: "300ms" }}>
          <AudioSwitches voices={false} framed />
        </div>
        <p className="rise mt-[2.6cqw] text-[1cqw] italic text-[#a99f90]" style={{ animationDelay: "360ms" }}>
          {CASE.source}. Best with sound on.
        </p>
      </div>
    </div>
  );
}
