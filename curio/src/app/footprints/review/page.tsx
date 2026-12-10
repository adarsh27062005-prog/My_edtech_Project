import type { Metadata } from "next";
import ColdCaseMount from "@/components/review/ColdCaseMount";

export const metadata: Metadata = { title: "Curio: review, Footprints without Feet" };

export default function ReviewPage() {
  return <ColdCaseMount chapter="footprints" />;
}
