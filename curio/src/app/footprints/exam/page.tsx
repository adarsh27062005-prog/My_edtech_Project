import type { Metadata } from "next";
import ExamMount from "@/components/exam/ExamMount";
import PageTransition from "@/components/PageTransition";

export const metadata: Metadata = {
  title: "Curio: exam practice, Footprints without Feet",
};

export default function FootprintsExamPage() {
  return (
    <PageTransition>
      <ExamMount chapter="footprints" />
    </PageTransition>
  );
}
