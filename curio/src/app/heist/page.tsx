import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import ChapterFrame from "@/components/chapter/ChapterFrame";
import HeistMount from "@/components/heist/HeistMount";

export const metadata: Metadata = {
  title: "Curio: The Two-Line Job",
  description: "NCERT Class 10 Maths, Chapter 3: Pair of Linear Equations in Two Variables, as a heist.",
};

export default function HeistPage() {
  return (
    <PageTransition>
      <ChapterFrame>
        <HeistMount />
      </ChapterFrame>
    </PageTransition>
  );
}
