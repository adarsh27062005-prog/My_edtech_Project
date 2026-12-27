"use client";

import { useEffect, useLayoutEffect } from "react";
import { TurnSideways } from "@/components/TurnSideways";
import { useGame } from "@/game/state/store";
import { renderPreview, setMood } from "@/game/audio/music";
import World from "./World";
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

  useEffect(() => {
    if (process.env.NODE_ENV === "development") Object.assign(window, { __curio: { store: useGame }, __music: { renderPreview } });
  }, []);

  // Music: tense while catching a liar, calm otherwise. ChapterFrame stops it when you leave.
  useEffect(() => setMood(modal === "confront" ? "tense" : "calm"), [modal]);

  // Keyboard shortcuts for the overlays.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState();
      if (s.screen !== "play" || e.repeat) return;
      if (e.key === "Escape" && (s.modal === "casebook" || s.modal === "board" || s.modal === "match" || s.modal === "book")) s.closeModal();
      // Their own keys close them too: in full screen, Esc belongs to the browser.
      if ((s.modal === "casebook" && e.code === "KeyC") || (s.modal === "board" && e.code === "KeyB")) return s.closeModal();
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
        <World />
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
