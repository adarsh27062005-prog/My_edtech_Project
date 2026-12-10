/** The chapters Curio can play so far. Each one is a different kind of game. */
export const CHAPTERS = [
  {
    id: "footprints" as const,
    href: "/footprints",
    art: "/game/bg/village.webp",
    subject: "English",
    book: "Supplementary reader, Chapter 5: Footprints without Feet",
    title: "The Footprints Case",
    kind: "A detective case in three acts",
    line: "Muddy footprints, an invisible man and a village that wants answers. Question witnesses, pin the evidence, break the lies.",
    play: "Question the people of Iping, follow Griffin's trail back to London, then face the voice in the bar and break his lies with your evidence.",
    pages: "NCERT pp. 26–31",
    start: "Open the case",
  },
  {
    id: "heist" as const,
    href: "/heist",
    art: "/game/bg/heist-hideout.webp",
    subject: "Mathematics",
    book: "Chapter 3: Pair of Linear Equations in Two Variables",
    title: "The Two-Line Job",
    kind: "A heist in six rooms",
    line: "Bombay, 1975. Every lock in Seth Bhandari's mansion runs on two equations. Crack them and take back a school's stolen deed.",
    play: "Write the equations each lock wants, plot the laser beams to see where they cross, and solve by substitution and elimination to reach the vault.",
    pages: "NCERT sections 3.1–3.3",
    start: "Start the job",
  },
];
