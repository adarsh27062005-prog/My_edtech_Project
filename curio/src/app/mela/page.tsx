import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import ChapterFrame from "@/components/chapter/ChapterFrame";
import WorkshopMount from "@/components/workshop/WorkshopMount";

export const metadata: Metadata = {
  title: "Curio: Light Up the Mela",
  description: "NCERT Class 10 Science, Chapter 11: Electricity, as a workshop where you build every circuit.",
};

export default function MelaPage() {
  return (
    <PageTransition>
      <ChapterFrame>
        <WorkshopMount />
      </ChapterFrame>
    </PageTransition>
  );
}
