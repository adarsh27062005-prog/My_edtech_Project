"use client";

import { useEffect } from "react";
import { stopMusic } from "@/game/audio/music";
import { stopAmbience } from "@/game/audio/sound";
import { stopVoice } from "@/game/audio/voice";

/** Leaving a chapter, by any link or the back button, silences all of it: voices, music and background sound. */
export function QuietOnLeave() {
  useEffect(
    () => () => {
      stopVoice();
      stopMusic();
      stopAmbience();
    },
    [],
  );
  return null;
}
