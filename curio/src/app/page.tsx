import type { Metadata } from "next";
import Link from "next/link";
import PageTransition from "@/components/PageTransition";
import HeroArt from "@/components/landing/HeroArt";

export const metadata: Metadata = {
  title: "Curio: step inside the lesson",
  description:
    "Curio turns school chapters into games. A story becomes a mystery to solve, a maths chapter a heist to plan, and short reviews bring it back before you forget.",
};

/** The front page: what Curio is, how a chapter plays, and why it can be trusted. Chapters themselves live on /chapters. */
export default function Landing() {
  return (
    <PageTransition>
      <div className="landing min-h-dvh w-full self-start">
        <Hero />
        <HowItWorks />
        <FromTheBook />
        <StartPlaying />
        <Footer />
      </div>
    </PageTransition>
  );
}

function Hero() {
  return (
    <header className="relative isolate overflow-hidden bg-[#0c1526] md:min-h-[min(100dvh,56vw)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] aspect-[5/4] bg-[linear-gradient(0deg,#0c1526_0%,transparent_22%)] sm:aspect-[16/9] md:hidden"
      />
      <HeroArt alt="An open textbook on a study desk at night. From its left page rises a snowy English village with bare footprints in the snow; from its right page, a rainy Bombay rooftop with a chai stall and two red laser beams over a mansion." />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-[5] hidden bg-[linear-gradient(90deg,#0c1526_18%,rgba(12,21,38,0.92)_30%,rgba(12,21,38,0.45)_44%,transparent_58%)] md:block lg:bg-[linear-gradient(90deg,#0c1526_26%,rgba(12,21,38,0.85)_34%,rgba(12,21,38,0.3)_46%,transparent_56%)]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] hidden h-24 bg-[linear-gradient(0deg,#0c1526,transparent)] md:block" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-28 bg-[linear-gradient(180deg,rgba(12,21,38,0.75),transparent)]" />
      <nav className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-4 sm:px-10 sm:py-6">
        <Link href="/" className="font-fell text-3xl text-[#f2ead9]" style={{ viewTransitionName: "curio-mark" }}>
          Curio
        </Link>
        <div className="flex gap-5 text-[0.95rem] text-[#d8cfbf] sm:gap-8">
          <a href="#how" className="hover:text-white">
            How it works
          </a>
          <Link href="/chapters" transitionTypes={["nav-forward"]} className="hover:text-white">
            Chapters
          </Link>
        </div>
      </nav>
      <div className="hero-copy relative z-10 px-5 pb-14 pt-8 sm:px-10 md:absolute md:inset-y-0 md:left-0 md:flex md:w-[44%] md:max-w-[38rem] lg:w-[42%] md:flex-col md:justify-center md:pb-0 md:pt-24">
        <h1 className="font-fell text-[clamp(2.8rem,5.6vw,5.2rem)] leading-[1] text-[#f6efe1]">Step inside the lesson</h1>
        <p className="mt-6 max-w-[33rem] text-[1.15rem] leading-[1.7] text-[#d8d0c2]">
          Curio turns school chapters into games. A story becomes a mystery to solve, a maths chapter a heist to plan. You learn the chapter by playing it, and
          short reviews bring it back before you forget.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link
            href="/chapters"
            transitionTypes={["nav-forward"]}
            className="rounded bg-[#e3a048] px-6 py-3 font-semibold text-[#1c1408] transition-colors hover:bg-[#f3c98a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f3c98a]"
          >
            Start playing
          </Link>
          <a href="#how" className="text-[#e8dfcf] underline decoration-[#e3a048]/60 decoration-1 underline-offset-[6px] hover:decoration-[#e3a048]">
            See how it works
          </a>
        </div>
        <p className="mt-6 text-sm text-[#a99f90]">
          Plays in your browser, on a phone or a laptop. <span className="whitespace-nowrap">No sign-up.</span>
        </p>
      </div>
    </header>
  );
}

/** Three real steps, each shown with real content from the games. */
function HowItWorks() {
  return (
    <section id="how" className="notebook paper scroll-mt-4 py-20 md:py-28">
      <div className="mx-auto max-w-6xl pl-[4.5rem] pr-5 sm:pl-28 sm:pr-10">
        <h2 className="font-fell text-[clamp(2rem,3.4vw,2.9rem)] leading-tight">How a chapter works</h2>
        <ol className="mt-12 space-y-16 md:space-y-20">
          <Step
            n={1}
            title="You play the story"
            body="Every chapter becomes a place with people in it. They talk to you out loud, and the problem they need solved is the one the chapter teaches."
          >
            <div className="space-y-3">
              <Say who="The boys" tint="#f3c98a">
                “Footprints! Fresh muddy ones, bare feet, coming down those steps.”
              </Say>
              <Say who="Nani" tint="#9fd0c4">
                “One rule, Brain. Two unknowns need two clues. Remember that and you’ll be fine.”
              </Say>
            </div>
          </Step>
          <Step
            n={2}
            title="You prove what you know"
            body="Nothing opens on a lucky guess. You pin the evidence that proves a claim, or work out the numbers that open a lock. A wrong answer tells you why it is wrong, then lets you try again."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <figure className="rotate-[-1.2deg] rounded-sm bg-[#fbf6ea] p-4 shadow-[0_0.5rem_1.2rem_rgba(60,40,20,0.18)] ring-1 ring-[#2b2420]/10">
                <figcaption className="font-fell text-xl">Sudden Cash</figcaption>
                <p className="mt-2 text-[0.92rem] leading-relaxed">
                  He had admitted he had no money. Yet soon after the clergyman was robbed, he suddenly had ready cash.
                </p>
                <p className="mt-2 font-fell italic text-[#b3261e]">p. 29</p>
              </figure>
              <figure className="rounded-sm bg-[#12304f] p-4 text-[#e8eef3] shadow-[0_0.5rem_1.2rem_rgba(10,20,40,0.3)]">
                <figcaption className="font-rozha text-lg text-[#d3a446]">The vault door</figcaption>
                <div className="math mt-2 text-lg leading-snug">
                  <p>3x + 4y = 190</p>
                  <p>5x + 2y = 200</p>
                </div>
                <p className="math mt-3 border-t border-white/15 pt-2 text-[#7fd19a]">x = 30, y = 25. Open.</p>
              </figure>
            </div>
          </Step>
          <Step
            n={3}
            title="It comes back before you forget"
            body="When you finish, Curio books three short reviews: the next day, day 3 and day 7. Questions you missed come first, and a printable revision sheet lists what you learned with the page it comes from."
          >
            <figure className="rounded-sm bg-[#fbf6ea] p-5 shadow-[0_0.5rem_1.2rem_rgba(60,40,20,0.15)] ring-1 ring-[#2b2420]/10">
              <div className="flex gap-2 text-sm">
                {["Day 1", "Day 3", "Day 7"].map((d, k) => (
                  <span key={d} className={`rounded-full px-3 py-1 ${k === 0 ? "bg-[#2b2420] text-[#f4efe6]" : "ring-1 ring-[#2b2420]/25"}`}>
                    {d}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-sm text-[#2b2420]/65">Wren asks</p>
              <p className="mt-1 font-fell text-[1.35rem] leading-snug">Why did the village suspect the stranger of the burglary?</p>
              <p className="mt-3 rounded bg-white/60 px-3 py-2 text-[0.95rem] ring-2 ring-[#4f9a62]">
                He suddenly had ready cash, though he’d just admitted he had none
              </p>
            </figure>
          </Step>
        </ol>
      </div>
    </section>
  );
}

function Step({ n, title, body, children }: { n: number; title: string; body: string; children: React.ReactNode }) {
  return (
    <li className="relative grid items-start gap-8 md:grid-cols-[1fr_1.05fr] md:gap-14">
      <span
        aria-hidden
        className="absolute -left-[3.6rem] top-[-0.35rem] font-fell text-[2.6rem] italic leading-none text-[#b3261e] sm:-left-[5.2rem] sm:text-[3.2rem]"
      >
        {n}
      </span>
      <div>
        <h3 className="font-fell text-[1.75rem] leading-tight">{title}</h3>
        <p className="mt-3 max-w-[34rem] text-[1.08rem] leading-[1.75]">{body}</p>
      </div>
      <div>{children}</div>
    </li>
  );
}

function Say({ who, tint, children }: { who: string; tint: string; children: React.ReactNode }) {
  return (
    <div className="rounded-sm bg-[#1a1820]/95 px-4 py-3 text-[#ece4d6] shadow-[0_0.5rem_1.2rem_rgba(20,15,10,0.25)]">
      <p className="text-sm font-semibold" style={{ color: tint }}>
        {who}
      </p>
      <p className="mt-1 leading-relaxed">{children}</p>
    </div>
  );
}

function FromTheBook() {
  return (
    <section className="px-5 py-20 sm:px-10 md:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1fr_1.1fr] md:gap-16">
        <div>
          <h2 className="font-fell text-[clamp(2rem,3.4vw,2.9rem)] leading-tight text-[#f2ead9]">True to the book you study</h2>
          <p className="mt-5 max-w-[34rem] text-[1.08rem] leading-[1.75] text-[#cfc7b9]">
            Exams test what your textbook says, so Curio keeps to it. Before a chapter goes in, every clue, line and question is checked against the book. If
            the book doesn’t say it, the game doesn’t either.
          </p>
        </div>
        <dl className="space-y-5 self-center">
          <div className="paper rounded-sm p-5 shadow-[0_0.6rem_1.6rem_rgba(0,0,0,0.35)]">
            <dt className="text-sm text-[#2b2420]/65">In your book</dt>
            <dd className="mt-1 font-fell text-[1.3rem] leading-snug">
              Griffin was brilliant, but “rather a lawless person”. <span className="italic text-[#b3261e]">p. 26</span>
            </dd>
          </div>
          <div className="rounded-sm bg-[#1a1820] p-5 text-[#ece4d6] shadow-[0_0.6rem_1.6rem_rgba(0,0,0,0.35)] ring-1 ring-white/5">
            <dt className="text-sm font-semibold text-[#f3c98a]">In the game, Wren says</dt>
            <dd className="mt-1 text-[1.1rem] leading-relaxed">“A brilliant scientist, and rather a lawless person. Now let’s go back to Iping.”</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function StartPlaying() {
  return (
    <section className="relative isolate overflow-hidden px-5 py-24 text-center sm:px-10 md:py-32">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/landing/hero-960.webp"
        alt=""
        loading="lazy"
        className="absolute inset-0 -z-10 h-full w-full object-cover object-[55%_45%] opacity-30 blur-[2px]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_50%_50%,rgba(12,21,38,0.55),#0c1526)]" />
      <h2 className="mx-auto max-w-3xl font-fell text-[clamp(2.2rem,4.2vw,3.6rem)] leading-tight text-[#f6efe1]">Pick a chapter and start playing</h2>
      <p className="mx-auto mt-4 max-w-xl text-[1.08rem] leading-relaxed text-[#cfc7b9]">
        New chapters are added one at a time, each checked against its book.
      </p>
      <Link
        href="/chapters"
        transitionTypes={["nav-forward"]}
        className="mt-9 inline-block rounded bg-[#e3a048] px-7 py-3.5 font-semibold text-[#1c1408] transition-colors hover:bg-[#f3c98a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f3c98a]"
      >
        See the chapters
      </Link>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/[0.07] px-5 py-10 text-sm text-[#9d9486] sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <p>
          <span className="font-fell text-lg text-[#d8cfbf]">Curio</span>. School chapters you can play. Your progress stays in this browser.
        </p>
        <Link href="/chapters" transitionTypes={["nav-forward"]} className="underline decoration-dotted underline-offset-4 hover:text-[#ece4d6]">
          Chapters
        </Link>
      </div>
    </footer>
  );
}
