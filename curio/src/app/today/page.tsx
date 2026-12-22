import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import { TodayMount } from "@/components/study/Mounts";

export const metadata: Metadata = { title: "Curio: today’s five" };

export default function TodayPage() {
  return (
    <PageTransition>
      <TodayMount />
    </PageTransition>
  );
}
