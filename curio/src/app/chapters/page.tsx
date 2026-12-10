import Link from "next/link";
import type { Metadata } from "next";
import ChapterExtras from "@/components/review/ChapterExtras";
import { CHAPTERS } from "@/lib/chapters";

export const metadata: Metadata = { title: "Curio: chapters" };


export default function Library() {
  return (
    <main className="min-h-dvh w-full bg-[#0d0c11] px-6 py-12 text-[#ece4d6] sm:px-12">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm text-[#b9b0a2] underline decoration-dotted underline-offset-4 hover:text-[#ece4d6]">
          About Curio
        </Link>
        <h1 className="mt-4 font-fell text-5xl sm:text-6xl">Chapters</h1>
        <p className="mt-3 max-w-xl text-lg text-[#b9b0a2]">Class 10 chapters you can play. Pick one. Everything in it follows the NCERT book.</p>
        <ul className="mt-10 grid gap-8 md:grid-cols-2">
          {CHAPTERS.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="group block overflow-hidden rounded-lg bg-[#1a1820] outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#e3a048]">
                <div className="aspect-[16/9] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.art} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                </div>
                <div className="p-6">
                  <p className="text-sm text-[#b9b0a2]">
                    {c.subject}, {c.book}
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold">{c.title}</h2>
                  <p className="mt-1 text-[#e3a048]">{c.kind}</p>
                  <p className="mt-3 leading-relaxed text-[#cfc6b8]">{c.line}</p>
                </div>
              </Link>
              <ChapterExtras chapter={c.id} />
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
