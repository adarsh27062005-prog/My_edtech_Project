"use client";

import dynamic from "next/dynamic";

// Both pages are made from what this browser remembers, so they only render in the browser.
const Blank = () => <main className="landing min-h-dvh w-full self-start" />;
export const TodayMount = dynamic(() => import("./Today"), { ssr: false, loading: Blank });
export const ProgressMount = dynamic(() => import("./Progress"), { ssr: false, loading: Blank });
