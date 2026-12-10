"use client";

import dynamic from "next/dynamic";
import type { Chapter } from "@/review/schedule";

// The review reads this browser's schedule and picks random questions, so it only renders in the browser.
const ColdCase = dynamic(() => import("./ColdCase"), { ssr: false, loading: () => <main className="min-h-dvh w-full self-start bg-[#0d0c11]" /> });

export default function ColdCaseMount({ chapter }: { chapter: Chapter }) {
  return <ColdCase chapter={chapter} />;
}
