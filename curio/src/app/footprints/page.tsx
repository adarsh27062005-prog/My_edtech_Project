import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import GameMount from "@/components/GameMount";

export const metadata: Metadata = {
  title: "Curio: The Footprints Case",
  description: "NCERT Class 10 English, Footprints without Feet, as a detective case.",
};

export default function FootprintsPage() {
  return (
    <PageTransition>
      <main className="flex h-dvh w-full items-center justify-center bg-[#0d0c11]">
        <GameMount />
      </main>
    </PageTransition>
  );
}
