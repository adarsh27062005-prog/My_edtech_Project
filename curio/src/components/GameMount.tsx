"use client";

import dynamic from "next/dynamic";
import Still, { Shade } from "@/components/chapter/Still";

// three.js touches `window` when imported, so the whole game only loads in the browser.
const Game = dynamic(() => import("./game/Game"), {
  ssr: false,
  loading: () => (
    <div className="stage bg-[#0d0c11]">
      <Still of="footprints" />
      <Shade />
    </div>
  ),
});

export default function GameMount() {
  return <Game />;
}
