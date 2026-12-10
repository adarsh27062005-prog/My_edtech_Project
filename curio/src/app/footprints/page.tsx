import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import ChapterFrame from "@/components/chapter/ChapterFrame";
import GameMount from "@/components/GameMount";

export const metadata: Metadata = {
  title: "Curio: The Footprints Case",
  description: "NCERT Class 10 English, Footprints without Feet, as a detective case.",
};

export default function FootprintsPage() {
  return (
    <PageTransition>
      <ChapterFrame>
        <GameMount />
      </ChapterFrame>
    </PageTransition>
  );
}
