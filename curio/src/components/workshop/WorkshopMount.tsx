"use client";

import dynamic from "next/dynamic";

// Progress is saved in localStorage, so the workshop renders in the browser only.
const Workshop = dynamic(() => import("./Workshop"), {
  ssr: false,
  loading: () => <div className="stage mela" />,
});

export default function WorkshopMount() {
  return <Workshop />;
}
