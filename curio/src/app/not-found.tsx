import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Curio: page not found" };

export default function NotFound() {
  return (
    <main className="landing flex min-h-dvh w-full flex-col self-start px-5 py-4 sm:px-10 sm:py-6">
      <Link href="/" className="font-fell self-start text-3xl text-[#f2ead9]">
        Curio
      </Link>
      <div className="my-auto max-w-xl py-16">
        <h1 className="font-fell text-[clamp(2.6rem,6vw,4.4rem)] leading-[1.02] text-[#f6efe1]">This page was torn out</h1>
        <p className="mt-5 text-[1.08rem] leading-relaxed text-[#b9b2a6]">There&rsquo;s nothing at this address. Check the link, or go back to the chapters.</p>
        <p className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link
            href="/chapters"
            className="rounded bg-[#e3a048] px-6 py-3 font-semibold text-[#1c1408] transition-colors hover:bg-[#f3c98a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f3c98a]"
          >
            See the chapters
          </Link>
          <Link href="/" className="py-2 underline decoration-[#e3a048]/60 underline-offset-[6px] hover:decoration-[#e3a048]">
            Go to the start
          </Link>
        </p>
      </div>
    </main>
  );
}
