import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import RevisionSheet from "@/components/review/RevisionSheet";

export const metadata: Metadata = {
  title: "Curio: revision sheet, Footprints without Feet",
};

export default function RevisePage() {
  return (
    <PageTransition>
      <RevisionSheet chapter="footprints" />
    </PageTransition>
  );
}
