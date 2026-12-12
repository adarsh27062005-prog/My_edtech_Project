"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { TurnSideways } from "@/components/TurnSideways";
import * as Phaser from "phaser";
import { BootScene } from "@/game/scenes/BootScene";
import { LocationScene, STAGE_H, STAGE_W } from "@/game/scenes/LocationScene";
import { useGame } from "@/game/state/store";
import { renderPreview, setMood, stopMusic } from "@/game/audio/music";
import TitleScreen from "./TitleScreen";
import Hud from "./Hud";
import HoverTag from "./HoverTag";
import NearPrompt from "./NearPrompt";
import Discoveries from "./Discoveries";
import DialoguePanel from "./DialoguePanel";
import EvidenceReveal from "./EvidenceReveal";
import Casebook from "./Casebook";
import DeductionBoard from "./DeductionBoard";
import Reenactment from "./Reenactment";
import Confrontation from "./Confrontation";
import ActDone from "./ActDone";
import Toast from "./Toast";
import PlaceCard from "./PlaceCard";
import ChoicePanel from "./ChoicePanel";
import MatchPuzzle from "./MatchPuzzle";
import TrailPrompt from "./TrailPrompt";
import ControlsCard from "./ControlsCard";
import StoryBook from "./StoryBook";
import StoryLog from "@/components/chapter/StoryLog";
import { MenuKeys } from "@/components/chapter/MenuKeys";
import { logLine } from "@/components/chapter/logStore";
import { CASE } from "@/game/state/store";

export default function Game() {
  const hostRef = useRef<HTMLDivElement>(null);
  const screen = useGame((s) => s.screen);
  const modal = useGame((s) => s.modal);
  const closeModal = useGame((s) => s.closeModal);
  // Each new place gets a heading in the "Story so far" log.
  const location = useGame((s) => s.location);
  // A layout effect, so the heading lands in the log before the first line said there.
  useLayoutEffect(() => {
    if (screen === "play") logLine("footprints", { kind: "place", text: CASE.locations[location]?.name ?? location });
  }, [screen, location]);
  const reveal = useGame((s) => s.reveals[0]);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let game: Phaser.Game | null = null;
    // Deferred so React StrictMode's mount/unmount/mount never leaves two games behind.
    const frame = requestAnimationFrame(() => {
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host,
        width: STAGE_W,
        height: STAGE_H,
        backgroundColor: "#0d0c11",
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        audio: { noAudio: true },
        render: { antialias: true, roundPixels: false },
        scene: [BootScene, LocationScene],
      });
      gameRef.current = game;
      if (process.env.NODE_ENV === "development") Object.assign(window, { __curio: { game, store: useGame }, __music: { renderPreview } });
    });
    return () => {
      cancelAnimationFrame(frame);
      game?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  // While the book is open the scene behind it stands still, so the page turns get the whole machine.
  useEffect(() => {
    const loop = gameRef.current?.loop;
    if (!loop || (modal !== "book" && modal !== "log")) return;
    loop.sleep();
    return () => loop.wake();
  }, [modal]);

  // Music: tense while catching a liar, calm otherwise. Stops when leaving the chapter.
  useEffect(() => setMood(modal === "confront" ? "tense" : "calm"), [modal]);
  useEffect(() => stopMusic, []);

  // Keyboard shortcuts for the overlays.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState();
      if (s.screen !== "play" || e.repeat) return;
      if (e.key === "Escape" && (s.modal === "casebook" || s.modal === "board" || s.modal === "match" || s.modal === "book")) s.closeModal();
      // L reads back the story, even in the middle of a conversation.
      if ((e.key === "l" || e.key === "L") && !s.modal && !s.reveals.length) return s.openModal("log");
      if (s.dialogue || s.reveals.length || s.modal) return;
      if (e.key === "c" || e.key === "C") s.openModal("casebook");
      if ((e.key === "b" || e.key === "B") && s.flags.includes("board-unlocked") && !s.flags.includes("board-solved")) s.openModal("board");
      if (e.key === "h" || e.key === "H") s.hint();
      if (e.key === "?") s.openModal("controls");
      if (e.key === "j" || e.key === "J") s.openModal("book");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div className="stage">
        <div ref={hostRef} className="absolute inset-0" />
        {screen === "title" && <TitleScreen />}
        {screen === "play" && (
          <>
            <PlaceCard />
            <Hud />
            <HoverTag />
            <NearPrompt />
            <Discoveries />
            <DialoguePanel />
            <Toast />
            {modal === "casebook" && <Casebook />}
            {modal === "board" && <DeductionBoard />}
            {modal === "reenact" && <Reenactment />}
            {modal === "confront" && <Confrontation />}
            {modal === "choice" && <ChoicePanel />}
            {modal === "match" && <MatchPuzzle />}
            {modal === "trail" && <TrailPrompt />}
            {modal === "controls" && <ControlsCard />}
            {modal === "book" && <StoryBook />}
            {modal === "log" && <StoryLog chapter="footprints" onClose={closeModal} />}
            {reveal && <EvidenceReveal key={reveal} id={reveal} />}
          </>
        )}
        {screen === "act-done" && <ActDone />}
      </div>
      <MenuKeys />
      <TurnSideways />
    </>
  );
}
