"use client";

import { CASE, useGame } from "@/game/state/store";
import { unlockAudio } from "@/game/audio/sound";
import { playMusic } from "@/game/audio/music";
import ChapterTitle from "@/components/chapter/ChapterTitle";

/** Opening screen of a detective case, over the first place's painting (drawn by the game behind it). */
export default function TitleScreen() {
  const begin = useGame((s) => s.begin);
  const started = useGame((s) => s.startedAt !== null);
  const progress = useGame((s) => s.loadProgress);
  const ready = progress >= 1;

  return (
    <ChapterTitle
      title="The Footprints Case"
      titleClassName="font-fell"
      blurb="A village in the snow. Money gone from an empty room. A man nobody can see. Find him, and find out what he is."
      source={CASE.source}
      noun="case"
      started={started}
      ready={ready}
      loading={started ? "Loading the village…" : `Loading the village… ${Math.round(progress * 100)}%`}
      onBegin={(fresh) => {
        unlockAudio();
        playMusic("footprints");
        begin(fresh);
      }}
    />
  );
}
