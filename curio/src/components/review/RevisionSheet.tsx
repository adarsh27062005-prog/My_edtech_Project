import Link from "next/link";
import { case01 } from "@/game/case/case01";
import { case01act2 } from "@/game/case/case01-act2";
import { case01act3 } from "@/game/case/case01-act3";
import { job01 } from "@/heist/jobs/job01";
import { bench01 } from "@/workshop/jobs/bench01";
import CoverSheet from "./CoverSheet";

/**
 * One printable page per chapter: what the game taught, in exam shape, with NCERT references.
 * Plain paper colours so it prints cleanly (Ctrl+P or the button saves it as a PDF).
 */
export default function RevisionSheet({ chapter }: { chapter: "footprints" | "heist" | "mela" }) {
  return (
    <main className="min-h-dvh w-full self-start bg-[#f4efe6] px-5 py-10 text-[#231d18] print:bg-white print:p-0">
      <article className="mx-auto max-w-3xl">
        <CoverSheet
          nav={
            <nav className="contents">
              <Link href="/chapters" transitionTypes={["step-out"]} className="py-2 underline decoration-dotted underline-offset-4">
                All chapters
              </Link>
              <Link href={`/${chapter}/review`} className="py-2 underline decoration-dotted underline-offset-4">
                Test yourself
              </Link>
              <Link href={`/${chapter}/exam`} className="py-2 underline decoration-dotted underline-offset-4">
                Exam practice
              </Link>
            </nav>
          }
        >
          {chapter === "footprints" ? <Footprints /> : chapter === "heist" ? <Heist /> : <Mela />}
        </CoverSheet>
        <p className="mt-10 border-t border-[#231d18]/15 pt-3 text-xs text-[#231d18]/60">Made with Curio. Every fact here is from your NCERT textbook; {chapter === "mela" ? "section" : "page"} numbers are given so you can check.</p>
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

/** Something to say from memory before looking: it can be covered. */
function Say({ children }: { children: React.ReactNode }) {
  return <span data-say="">{children}</span>;
}
/** A fact with its ending covered. "Label: the rest" keeps the label in view; a plain sentence keeps its first words as a clue. */
function Fact({ text }: { text: string }) {
  const at = text.search(/[:.=] /), cut = at >= 4 && at <= text.length - 8 ? at + 1 : text.split(" ").slice(0, 4).join(" ").length;
  return (
    <>
      {text.slice(0, cut)} <Say>{text.slice(cut + 1)}</Say>
    </>
  );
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
          <li key={id}>
            <Say>{r.moments.find((m) => m.id === id)!.text}.</Say>
          </li>
        ))}
      </ol>

      <H2>What kind of man is Griffin? (with proof)</H2>
      <ul className="mt-3 space-y-2">
        {board.claims.map((c) => (
          <li key={c.id} className="break-inside-avoid">
            <b>{c.text}</b> <Say>{c.solved}</Say>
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
                <Fact text={l.text} />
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
            <td className="py-1.5 pr-3">
              <Say>Cross at one point</Say>
            </td>
            <td className="py-1.5">
              <Say>Exactly one (consistent)</Say>
            </td>
          </tr>
          <tr className="border-b border-[#231d18]/10">
            <td className="py-1.5 pr-3">a₁/a₂ = b₁/b₂ = c₁/c₂</td>
            <td className="py-1.5 pr-3">
              <Say>The same line</Say>
            </td>
            <td className="py-1.5">
              <Say>Infinitely many (dependent, consistent)</Say>
            </td>
          </tr>
          <tr>
            <td className="py-1.5 pr-3">a₁/a₂ = b₁/b₂ ≠ c₁/c₂</td>
            <td className="py-1.5 pr-3">
              <Say>Parallel</Say>
            </td>
            <td className="py-1.5">
              <Say>None (inconsistent)</Say>
            </td>
          </tr>
        </tbody>
      </table>

      <H2>A worked example: the vault door</H2>
      <p className="mt-1 text-sm text-[#231d18]/70">3 big crates and 4 small weigh 190 kg; 5 big and 2 small weigh 200 kg. Big = x kg, small = y kg.</p>
      <div className="math mt-3 space-y-1 text-lg">
        <p>3x + 4y = 190 &nbsp;&nbsp;(1)</p>
        <p>5x + 2y = 200 &nbsp;&nbsp;(2)</p>
        <p>
          (2) × 2: <Say>10x + 4y = 400 &nbsp;&nbsp;(3)</Say>
        </p>
        <p>
          (3) − (1): <Say>7x = 210, so x = 30</Say>
        </p>
        <p>
          In (1): <Say>90 + 4y = 190, so y = 25</Say>
        </p>
        <p>
          Check in (2): <Say>5(30) + 2(25) = 150 + 50 = 200 ✓</Say>
        </p>
      </div>

      <H2>Everything the job taught</H2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {job01.learned.map((l) => (
          <li key={l.text}>
            <Fact text={l.text} />
            <Ref>NCERT {l.ref}</Ref>
          </li>
        ))}
      </ul>
    </>
  );
}

const FORMULAS: [string, string, string][] = [
  ["I = Q/t", "Current: charge passing each second (A = C/s)", "11.1"],
  ["V = W/Q", "Potential difference: work for each coulomb (V = J/C)", "11.2"],
  ["V = IR", "Ohm's law, at a steady temperature (Ω = V/A)", "11.4"],
  ["R = ρl/A", "Resistance of a wire. ρ is the resistivity, in Ω m", "11.5"],
  ["Rs = R₁ + R₂ + R₃", "Series", "11.6.1"],
  ["1/Rp = 1/R₁ + 1/R₂ + 1/R₃", "Parallel. Turn it over at the end", "11.6.2"],
  ["H = VIt = I²Rt", "Joule's law of heating (J)", "11.7"],
  ["P = VI = I²R = V²/R", "Power (W = V A)", "11.8"],
  ["1 kW h = 3.6 × 10⁶ J", "Energy on the electricity bill: kilowatts × hours", "11.8"],
];

/** The shapes NCERT's own exercises take, with our numbers. */
const EXAM_SUMS = [
  ["A 12 Ω wire is cut into 2 equal pieces, joined in parallel.", "One piece: 12 ÷ 2 = 6 Ω. Together: 6 ÷ 2 = 3 Ω", "11.6.2"],
  ["A 220 V, 40 W bulb runs on 110 V. R stays the same.", "P = V²/R. Half of V gives a quarter of P: 40 ÷ 4 = 10 W", "11.8"],
  ["How many 44 W lamps can a 220 V line carry, if its limit is 5 A?", "One lamp: 44 ÷ 220 = 0.2 A. Lamps: 5 ÷ 0.2 = 25", "11.8"],
  ["Two equal coils on one battery: series, then parallel.", "2R against R/2. P = V²/R, so parallel gives 4 times the heat", "11.8"],
] as const;

function Mela() {
  return (
    <>
      <p className="text-sm text-[#231d18]/65">NCERT Class 10 Science, Chapter 11.</p>
      <h1 className="mt-1 font-fell text-4xl">Revision sheet: Electricity</h1>

      <H2>Every formula in the chapter</H2>
      <table className="mt-3 w-full border-collapse text-left">
        <tbody>
          {FORMULAS.map(([f, what, ref]) => (
            <tr key={f} className="break-inside-avoid border-b border-[#231d18]/10 align-baseline">
              <td className="math py-1.5 pr-3 font-semibold sm:whitespace-nowrap sm:pr-5 sm:text-lg">
                <Say>{f}</Say>
              </td>
              <td className="py-1.5 pr-3">{what}</td>
              <td className="whitespace-nowrap py-1.5 text-right">
                <Ref>{ref}</Ref>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <H2>Series or parallel?</H2>
      <table className="mt-3 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[#231d18]/30">
            <th className="py-1.5 pr-3 font-semibold" />
            <th className="py-1.5 pr-3 font-semibold">Series (one path)</th>
            <th className="py-1.5 font-semibold">Parallel (a branch each)</th>
          </tr>
        </thead>
        <tbody>
          {[
            ["Current", "The same everywhere", "Splits; the branches add up"],
            ["Voltage", "Shared; the shares add up", "Full voltage on every branch"],
            ["Total resistance", "More than the largest", "Less than the smallest"],
            ["One part breaks", "Everything stops", "The others carry on"],
            ["Where", "A fuse; an ammeter", "Lamps and fans at home; a voltmeter"],
          ].map((row) => (
            <tr key={row[0]} className="border-b border-[#231d18]/10">
              <td className="py-1.5 pr-3 font-semibold">{row[0]}</td>
              <td className="py-1.5 pr-3">
                <Say>{row[1]}</Say>
              </td>
              <td className="py-1.5">
                <Say>{row[2]}</Say>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <H2>Worked example: three lamps on 12 V</H2>
      <p className="mt-1 text-sm text-[#231d18]/70">4 Ω, 6 Ω and 12 Ω, in parallel.</p>
      <div className="math mt-3 space-y-1 text-lg">
        <p>
          Currents: <Say>12 ÷ 4 = 3 A, 12 ÷ 6 = 2 A, 12 ÷ 12 = 1 A</Say>
        </p>
        <p>
          Total: <Say>I = 3 + 2 + 1 = 6 A</Say>
        </p>
        <p>
          1/Rp = <Say>1/4 + 1/6 + 1/12 = 6/12, so Rp = 2 Ω</Say>
        </p>
        <p>
          Check: <Say>V/I = 12 ÷ 6 = 2 Ω ✓</Say>
        </p>
      </div>

      <H2>Four sums the exercises like</H2>
      <dl className="mt-3 space-y-3">
        {EXAM_SUMS.map(([ask, line, ref]) => (
          <div key={ask} className="break-inside-avoid">
            <dt className="font-semibold">
              {ask}
              <Ref>{ref}</Ref>
            </dt>
            <dd className="math mt-0.5 text-lg">
              <Say>{line}</Say>
            </dd>
          </div>
        ))}
      </dl>

      <H2>The right material for the job</H2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>
          Supply lines: <Say>copper or aluminium, because their resistivity is low.</Say>
          <Ref>11.5</Ref>
        </li>
        <li>
          Heaters, irons, toasters: <Say>an alloy. Higher resistivity, and it doesn&rsquo;t oxidise (burn) easily when hot.</Say>
          <Ref>11.5</Ref>
        </li>
        <li>
          Lamp filaments: <Say>tungsten, which melts at 3380 °C. The bulb holds nitrogen and argon, so the filament lasts.</Say>
          <Ref>11.7.1</Ref>
        </li>
        <li>
          Fuses: <Say>a wire of aluminium, copper, iron or lead that melts when the current passes its rating: 1, 2, 3, 5 or 10 A.</Say>
          <Ref>11.7.1</Ref>
        </li>
      </ul>

      <H2>Mistakes that lose marks</H2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>Forgetting to change minutes into seconds, or mm² into m² (1 mm² = 10⁻⁶ m²).</li>
        <li>Stopping at 1/Rp. Turn it over.</li>
        <li>Doubling the diameter makes the area 4 times as big, not twice.</li>
        <li>In H = I²Rt, only the current is squared.</li>
        <li>Saying a lamp &ldquo;uses up&rdquo; current. It uses energy. The current is the same before and after it.</li>
      </ul>

      <H2>Everything the mela taught</H2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {bench01.learned.map((l) => (
          <li key={l.text}>
            <Fact text={l.text} />
            <Ref>NCERT {l.ref}</Ref>
          </li>
        ))}
      </ul>
    </>
  );
}
