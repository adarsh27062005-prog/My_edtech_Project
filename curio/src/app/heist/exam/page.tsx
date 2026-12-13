import type { Metadata } from "next";
import ExamMount from "@/components/exam/ExamMount";
import PageTransition from "@/components/PageTransition";

export const metadata: Metadata = {
  title: "Curio: exam practice, Pair of Linear Equations",
};

export default function HeistExamPage() {
  return (
    <PageTransition>
      <ExamMount chapter="heist" />
    </PageTransition>
  );
}
