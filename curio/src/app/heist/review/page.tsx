import type { Metadata } from "next";
import ColdCaseMount from "@/components/review/ColdCaseMount";

export const metadata: Metadata = { title: "Curio: review, Pair of Linear Equations" };

export default function ReviewPage() {
  return <ColdCaseMount chapter="heist" />;
}
