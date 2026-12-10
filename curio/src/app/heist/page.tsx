import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import HeistMount from "@/components/heist/HeistMount";

export const metadata: Metadata = {
  title: "Curio: The Two-Line Job",
  description: "NCERT Class 10 Maths, Chapter 3: Pair of Linear Equations in Two Variables, as a heist.",
};

export default function HeistPage() {
  return (
    <PageTransition>
      <main className="flex h-dvh w-full items-center justify-center bg-[#0a1b2e]">
        <HeistMount />
      </main>
    </PageTransition>
  );
}
