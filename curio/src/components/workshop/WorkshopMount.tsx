"use client";

import dynamic from "next/dynamic";
import Still, { Shade } from "@/components/chapter/Still";

// Progress is saved in localStorage, so the workshop renders in the browser only.
const Workshop = dynamic(() => import("./Workshop"), {
  ssr: false,
  loading: () => (
    <div className="stage mela">
      <Still of="mela" />
      <Shade />
    </div>
  ),
});

export default function WorkshopMount() {
  return <Workshop />;
}
