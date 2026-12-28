"use client";

import { useEffect, useState } from "react";
import { CASE, useGame } from "@/game/state/store";

/** The place name fades in at the bottom-left each time the detective arrives somewhere. */
export default function PlaceCard() {
  const location = useGame((s) => s.location);
  const arriving = useGame((s) => s.arriving);
  if (arriving) return null;
  // A fresh card (and timer) for every new place.
  return <Card key={location} location={location} />;
}

function Card({ location }: { location: string }) {
  const busy = useGame((s) => !!s.dialogue || s.modal !== null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 3200);
    return () => clearTimeout(t);
  }, []);

  if (!visible || busy) return null;
  return (
    <div className="rise pointer-events-none absolute bottom-[calc(5cqh-var(--by))] left-[calc(3cqw-var(--bx))] z-10">
      <div className="font-fell text-[2.6cqw] leading-none text-[#f4ecdd] [text-shadow:0_0.2cqw_1.2cqw_rgba(0,0,0,0.8)]">
        {CASE.locations[location]?.name}
      </div>
    </div>
  );
}
