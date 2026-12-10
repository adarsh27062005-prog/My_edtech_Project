import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import ColdCaseMount from "@/components/review/ColdCaseMount";

export const metadata: Metadata = {
  title: "Curio: review, Footprints without Feet",
};

export default function ReviewPage() {
  return (
    <PageTransition>
      <ColdCaseMount chapter="footprints" />
    </PageTransition>
  );
}
