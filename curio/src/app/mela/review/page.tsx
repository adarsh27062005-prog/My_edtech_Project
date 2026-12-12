import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import ColdCaseMount from "@/components/review/ColdCaseMount";

export const metadata: Metadata = {
  title: "Curio: review, Electricity",
};

export default function ReviewPage() {
  return (
    <PageTransition>
      <ColdCaseMount chapter="mela" />
    </PageTransition>
  );
}
