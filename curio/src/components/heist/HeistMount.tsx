"use client";

import dynamic from "next/dynamic";
import Still, { Shade } from "@/components/chapter/Still";

// The heist saves progress in localStorage, so it renders in the browser only.
const Heist = dynamic(() => import("./Heist"), {
  ssr: false,
  loading: () => (
    <div className="stage heist">
      <Still of="heist" />
      <Shade />
    </div>
  ),
});

export default function HeistMount() {
  return <Heist />;
}
