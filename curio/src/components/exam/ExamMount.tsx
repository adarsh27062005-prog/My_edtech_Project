"use client";

import dynamic from "next/dynamic";
import type { Chapter } from "@/review/schedule";

// Reads this browser's progress and makes random questions, so it only renders in the browser.
const Exam = dynamic(() => import("./Exam"), { ssr: false, loading: () => <main className="min-h-dvh w-full self-start bg-[#0d0c11]" /> });

export default function ExamMount({ chapter }: { chapter: Chapter }) {
  return <Exam chapter={chapter} />;
}
