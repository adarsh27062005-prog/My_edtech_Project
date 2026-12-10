"use client";

import dynamic from "next/dynamic";

// The heist saves progress in localStorage, so it renders in the browser only.
const Heist = dynamic(() => import("./Heist"), {
  ssr: false,
  loading: () => <div className="stage heist" />,
});

export default function HeistMount() {
  return <Heist />;
}
