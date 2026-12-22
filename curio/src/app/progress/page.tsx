import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import { ProgressMount } from "@/components/study/Mounts";

export const metadata: Metadata = { title: "Curio: my progress" };

export default function ProgressPage() {
  return (
    <PageTransition>
      <ProgressMount />
    </PageTransition>
  );
}
