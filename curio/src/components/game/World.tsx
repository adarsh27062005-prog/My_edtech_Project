"use client";

import { useGame } from "@/game/state/store";
import { Footprints, inWorld } from "@/game/world/footprints";
import type { Stage } from "@/world/stage";
import { WorldView } from "@/world/WorldView";
import SimpleView from "./SimpleView";

const create = (stage: Stage) => new Footprints(stage);

/** Iping and London, to walk about in. */
export default function World() {
  const resting = useGame((s) => s.modal === "book" || s.modal === "log");
  const painted = useGame((s) => s.screen === "play" && !inWorld(s.location));
  if (painted) return <SimpleView />;
  return <WorldView create={create} paused={resting} fallback={<SimpleView />} />;
}
