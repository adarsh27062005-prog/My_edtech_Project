import Link from "next/link";
import { case01 } from "@/game/case/case01";
import { case01act2 } from "@/game/case/case01-act2";
import { case01act3 } from "@/game/case/case01-act3";
import { job01 } from "@/heist/jobs/job01";
import PrintButton from "./PrintButton";

/**
 * One printable page per chapter: what the game taught, in exam shape, with NCERT references.
 * Plain paper colours so it prints cleanly (Ctrl+P or the button saves it as a PDF).
 */
export default function RevisionSheet({ chapter }: { chapter: "footprints" | "heist" }) {
  return (
    <main className="min-h-dvh w-full self-start bg-[#f4efe6] px-5 py-10 text-[#231d18] print:bg-white print:p-0">
      <article className="mx-auto max-w-3xl">
        <nav className="mb-8 flex flex-wrap items-center gap-5 text-sm print:hidden">
          <Link href="/chapters" transitionTypes={["step-out"]} className="underline decoration-dotted underline-offset-4">
            All chapters
          </Link>
          <Link href={`/${chapter}/review`} className="underline decoration-dotted underline-offset-4">
            Test yourself
          </Link>
          <PrintButton />
        </nav>
        {chapter === "footprints" ? <Footprints /> : <Heist />}
        <p className="mt-10 border-t border-[#231d18]/15 pt-3 text-xs text-[#231d18]/60">Made with Curio. Every fact here is from your NCERT textbook; page numbers are given so you can check.</p>
      </article>
    </main>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-8 break-after-avoid font-fell text-2xl">{children}</h2>;
}

function Ref({ children }: { children: React.ReactNode }) {
  return <span className="whitespace-nowrap text-sm italic text-[#231d18]/55"> {children}</span>;
}

function Footprints() {
  const r = case01act2.reenactment!;
  const board = case01act2.board!;
  return (
    <>
      <p className="text-sm text-[#231d18]/65">NCERT Class 10 English, Footprints without Feet (supplementary reader), Chapter 5. H.G. Wells.</p>
      <h1 className="mt-1 font-fell text-4xl">Revision sheet: Footprints without Feet</h1>

      <H2>His story, in the order it happened</H2>
      <p className="mt-1 text-sm text-[#231d18]/70">The chapter starts with the footprints, which are fifth in his story.</p>
      <ol className="mt-3 list-decimal space-y-1 pl-6">
        {r.order.map((id) => (
          <li key={id}>{r.moments.find((m) => m.id === id)!.text}.</li>
        ))}
      </ol>

      <H2>What kind of man is Griffin? (with proof)</H2>
      <ul className="mt-3 space-y-2">
        {board.claims.map((c) => (
          <li key={c.id} className="break-inside-avoid">
            <b>{c.text}</b> {c.solved}
          </li>
        ))}
      </ul>

      <H2>What the story shows</H2>
      <p className="mt-2">
        Griffin was a brilliant scientist, but rather a lawless person <Ref>p. 26</Ref>. He used his discovery only for himself: fire in revenge, theft, robbery and
        violence were all his own choices. Brilliance without a sense of right and wrong.
      </p>

      {[case01, case01act2, case01act3].map((a) => (
        <section key={a.id} className="break-inside-avoid-page">
          <H2>{a.act.replace(/^Act \d: /, "")}</H2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            {a.learned.map((l) => (
              <li key={l.text}>
                {l.text}
                <Ref>{l.page}</Ref>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function Heist() {
  return (
    <>
      <p className="text-sm text-[#231d18]/65">NCERT Class 10 Mathematics, Chapter 3.</p>
      <h1 className="mt-1 font-fell text-4xl">Revision sheet: Pair of Linear Equations in Two Variables</h1>

      <H2>Cross, parallel or the same line?</H2>
      <p className="mt-1 text-sm text-[#231d18]/70">
        For a₁x + b₁y = c₁ and a₂x + b₂y = c₂ <Ref>3.2, Table 3.1, p. 26</Ref>
      </p>
      <table className="math mt-3 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[#231d18]/30">
            <th className="py-1.5 pr-3 font-semibold">Ratios</th>
            <th className="py-1.5 pr-3 font-semibold">Lines</th>
            <th className="py-1.5 font-semibold">Solutions</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-[#231d18]/10">
            <td className="py-1.5 pr-3">a₁/a₂ ≠ b₁/b₂</td>
            <td className="py-1.5 pr-3">Cross at one point</td>
            <td className="py-1.5">Exactly one (consistent)</td>
          </tr>
          <tr className="border-b border-[#231d18]/10">
            <td className="py-1.5 pr-3">a₁/a₂ = b₁/b₂ = c₁/c₂</td>
            <td className="py-1.5 pr-3">The same line</td>
            <td className="py-1.5">Infinitely many (dependent, consistent)</td>
          </tr>
          <tr>
            <td className="py-1.5 pr-3">a₁/a₂ = b₁/b₂ ≠ c₁/c₂</td>
            <td className="py-1.5 pr-3">Parallel</td>
            <td className="py-1.5">None (inconsistent)</td>
          </tr>
        </tbody>
      </table>

      <H2>A worked example: the vault door</H2>
      <p className="mt-1 text-sm text-[#231d18]/70">3 big crates and 4 small weigh 190 kg; 5 big and 2 small weigh 200 kg. Big = x kg, small = y kg.</p>
      <div className="math mt-3 space-y-1 text-lg">
        <p>3x + 4y = 190 &nbsp;&nbsp;(1)</p>
        <p>5x + 2y = 200 &nbsp;&nbsp;(2)</p>
        <p>(2) × 2: 10x + 4y = 400 &nbsp;&nbsp;(3)</p>
        <p>(3) − (1): 7x = 210, so x = 30</p>
        <p>In (1): 90 + 4y = 190, so y = 25</p>
        <p>Check in (2): 5(30) + 2(25) = 150 + 50 = 200 ✓</p>
      </div>

      <H2>Everything the job taught</H2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {job01.learned.map((l) => (
          <li key={l.text}>
            {l.text}
            <Ref>NCERT {l.ref}</Ref>
          </li>
        ))}
      </ul>
    </>
  );
}
