import type { Metadata } from "next";
import ExamMount from "@/components/exam/ExamMount";
import PageTransition from "@/components/PageTransition";

export const metadata: Metadata = {
  title: "Curio: exam practice, Electricity",
};

export default function MelaExamPage() {
  return (
    <PageTransition>
      <ExamMount chapter="mela" />
    </PageTransition>
  );
}
