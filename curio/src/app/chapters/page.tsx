import type { Metadata } from "next";
import Link from "next/link";
import PageTransition from "@/components/PageTransition";
import ChapterExtras from "@/components/review/ChapterExtras";
import { CHAPTERS } from "@/lib/chapters";

export const metadata: Metadata = { title: "Curio: chapters" };

/** Every chapter Curio can play, with what you do in it and the book pages it covers. */
export default function ChaptersPage() {
  return (
    <PageTransition>
      <div className="landing min-h-dvh w-full self-start">
        <nav className="flex items-center justify-between px-5 py-4 sm:px-10 sm:py-6">
          <Link href="/" transitionTypes={["nav-back"]} className="font-fell text-3xl text-[#f2ead9]" style={{ viewTransitionName: "curio-mark" }}>
            Curio
          </Link>
          <Link href="/#how" transitionTypes={["nav-back"]} className="text-[0.95rem] text-[#d8cfbf] hover:text-white">
            How it works
          </Link>
        </nav>
        <main className="px-5 pb-24 pt-8 sm:px-10 md:pt-14">
          <div className="mx-auto max-w-6xl">
            <h1 className="font-fell text-[clamp(2.6rem,4.6vw,4rem)] leading-tight text-[#f6efe1]">Chapters</h1>
            <p className="mt-3 max-w-2xl text-[1.08rem] leading-relaxed text-[#b9b2a6]">
              Pick one and play. Each follows its textbook page by page, and the page numbers are there so you can check.
            </p>
            <ul className="mt-12 grid gap-10 md:grid-cols-2 md:gap-8">
              {CHAPTERS.map((c) => (
                <li key={c.id} className="flex flex-col">
                  <article className="flex flex-1 flex-col overflow-hidden rounded-md bg-[#16223a] ring-1 ring-white/[0.06]">
                    <Link href={c.href} transitionTypes={["step-in"]} tabIndex={-1} aria-hidden className="block aspect-[16/9] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.art} alt="" className="h-full w-full object-cover transition duration-700 hover:scale-[1.03]" />
                    </Link>
                    <div className="flex flex-1 flex-col p-6 sm:p-8">
                      <p className="text-sm text-[#a99f90]">
                        {c.subject}, {c.book}
                      </p>
                      <h2 className={`mt-2 text-[2rem] leading-tight text-[#f6efe1] ${c.id === "heist" ? "font-rozha" : "font-fell"}`}>{c.title}</h2>
                      <p className="mt-1 text-[#e3a048]">{c.kind}</p>
                      <p className="mt-4 leading-[1.7] text-[#d3cbbd]">{c.play}</p>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-7">
                        <Link
                          href={c.href}
                          transitionTypes={["step-in"]}
                          className="rounded bg-[#e3a048] px-5 py-2.5 font-semibold text-[#1c1408] transition-colors hover:bg-[#f3c98a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f3c98a]"
                        >
                          {c.start}
                        </Link>
                        <span className="font-fell text-[1.05rem] italic text-[#e9a49a]">{c.pages}</span>
                      </div>
                    </div>
                  </article>
                  <ChapterExtras chapter={c.id} />
                </li>
              ))}
            </ul>
            {/* The third chapter, while it's being built. It gets a card of its own when it is finished. */}
            <p className="mt-12 text-[#b9b2a6]">
              In the workshop: <span className="text-[#f6efe1]">Light Up the Mela</span>, Science, Chapter 11: Electricity. Two stalls are ready.{" "}
              <Link href="/mela" transitionTypes={["step-in"]} className="text-[#e3a048] underline decoration-dotted underline-offset-4 hover:text-[#f3c98a]">
                Try them
              </Link>
            </p>
          </div>
        </main>
      </div>
    </PageTransition>
  );
}
