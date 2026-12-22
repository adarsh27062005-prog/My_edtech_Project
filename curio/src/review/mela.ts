import type { Question } from "./types";

/**
 * Review questions for "Light Up the Mela" (NCERT Class 10 Science, Ch. 11: Electricity). Half are
 * made fresh each time with new numbers; the rest are ideas worth being asked twice.
 */
const B = "Bijli Bua";

type R = () => number;
const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T,>(r: R, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
const tidy = (n: number) => String(Number(n.toFixed(4)));

/** One current and one voltage, from Ohm's law. */
function ohm(r: R): Question {
  const i = int(r, 1, 6) / 2;
  const ohms = pick(r, [2, 4, 6, 8, 10, 12, 20]);
  const v = i * ohms;
  const twice = v * 2;
  return {
    kind: "solve",
    id: "mela-ohm",
    asker: B,
    ask: `A ${ohms} Ω coil is joined to ${tidy(v)} V. What current flows? And if the voltage goes up to ${tidy(twice)} V?`,
    show: ["V = IR"],
    letters: ["I", "I₂"],
    units: ["A", "A"],
    answer: [i, i * 2],
    why: `I = V/R = ${tidy(v)} ÷ ${ohms} = ${tidy(i)} A. Twice the voltage on the same coil gives twice the current: ${tidy(i * 2)} A.`,
    ref: "11.4",
  };
}

const PAIRS = [
  [3, 6, 2],
  [4, 12, 3],
  [6, 12, 4],
  [10, 15, 6],
  [5, 20, 4],
  [20, 30, 12],
  [12, 24, 8],
  [8, 24, 6],
] as const;

/** The same two lamps, in series and in parallel. */
function pair(r: R): Question {
  const [a, b, p] = pick(r, PAIRS);
  return {
    kind: "solve",
    id: "mela-pair",
    asker: B,
    ask: `Two lamps: ${a} Ω and ${b} Ω. What is their total resistance in series, and in parallel?`,
    show: [],
    letters: ["Rs", "Rp"],
    units: ["Ω", "Ω"],
    answer: [a + b, p],
    why: `Series: ${a} + ${b} = ${a + b} Ω. Parallel: 1/Rp = 1/${a} + 1/${b} = 1/${p}, so Rp = ${p} Ω. It's less than ${a}, the smaller one.`,
    ref: "11.6",
  };
}

/** A wire made longer and thicker. */
function wire(r: R): Question {
  const l = pick(r, [2, 3, 4]);
  const a = pick(r, [2, 3, 4].filter((x) => x !== l));
  const was = l === 3 || a === 3 ? 12 : 8;
  const now = (was * l) / a;
  const opts = [
    { n: now, right: true, why: `${l} times the length: ${was} × ${l} = ${was * l} Ω. ${a} times the area: ${was * l} ÷ ${a} = ${tidy(now)} Ω.` },
    { n: was * l * a, why: "Thicker means less resistance, so divide by the area. Don't multiply." },
    { n: (was * a) / l, why: "That's the wrong way round. Longer makes R bigger, and thicker makes it smaller." },
    { n: was, why: "It would stay the same only if the length and the area changed by the same amount." },
    { n: was * l, why: "You've counted the length, but not the area. A thicker wire resists less." },
  ].filter((o, i, all) => all.findIndex((x) => tidy(x.n) === tidy(o.n)) === i);
  return {
    kind: "choice",
    id: "mela-wire",
    asker: B,
    ask: `A wire is ${was} Ω. Another wire of the same metal is ${l} times as long and has ${a} times the area. What is its resistance?`,
    options: opts.slice(0, 4).map((o) => ({ text: `${tidy(o.n)} Ω`, right: o.right, why: o.why })),
    ref: "11.5",
  };
}

const RATINGS = [2, 3, 5, 10];

/** Add up the load, then pick the fuse. */
function fuse(r: R): Question {
  let amps: number;
  let parts: [string, number][];
  do {
    parts = [
      ["a heater", int(r, 1, 4)],
      ["lamps", int(r, 1, 2)],
      ["a fan", 1],
    ];
    amps = parts.reduce((s, [, n]) => s + n, 0);
  } while (RATINGS.includes(amps) || amps > 9);
  const watts = amps * 220;
  const right = RATINGS.find((x) => x > amps)!;
  return {
    kind: "choice",
    id: "mela-fuse",
    asker: B,
    ask: `On one 220 V line: ${parts.map(([n, a]) => `${n} (${a * 220} W)`).join(", ")}. Which fuse does it need?`,
    options: RATINGS.map((x) => ({
      text: `${x} A`,
      right: x === right,
      why:
        x === right
          ? `The total is ${watts} W, and ${watts} ÷ 220 = ${amps} A. The next rating above ${amps} A is ${x} A.`
          : x < amps
            ? `All together they take ${watts} ÷ 220 = ${amps} A, so a ${x} A fuse melts at once.`
            : `It would work, but ${amps} A needs only a ${right} A fuse. Take the next rating above the real current.`,
    })),
    ref: "11.7.1, 11.8",
  };
}

/** Units on the meter, and the bill. */
function bill(r: R): Question {
  const watts = pick(r, [100, 200, 250, 400, 500, 750, 1000, 1500, 2000]);
  const hours = int(r, 2, 10);
  const price = int(r, 5, 9);
  const units = (watts / 1000) * hours;
  return {
    kind: "solve",
    id: "mela-bill",
    asker: "Generator Babu",
    ask: `My ${watts} W motor ran for ${hours} hours, and one unit costs ₹${price}. How many units is that, and how many rupees?`,
    show: [],
    letters: ["E", "Cost"],
    units: ["kW h", "₹"],
    answer: [units, units * price],
    why: `${watts} W = ${tidy(watts / 1000)} kW. Units = ${tidy(watts / 1000)} × ${hours} = ${tidy(units)} kW h. Bill = ${tidy(units)} × ${price} = ₹${tidy(units * price)}.`,
    ref: "11.8",
  };
}

/** Joule's law. */
function heat(r: R): Question {
  const i = int(r, 2, 5);
  const ohms = pick(r, [5, 10, 20, 50]);
  const t = pick(r, [10, 20, 60]);
  return {
    kind: "solve",
    id: "mela-heat",
    asker: "Halwai Motilal",
    ask: `${i} A flows through my ${ohms} Ω coil. What is its power, and how much heat does it give in ${t} seconds?`,
    show: ["P = I²R", "H = I²Rt"],
    letters: ["P", "H"],
    units: ["W", "J"],
    answer: [i * i * ohms, i * i * ohms * t],
    why: `P = ${i} × ${i} × ${ohms} = ${i * i * ohms} W. That's the heat each second, so H = ${i * i * ohms} × ${t} = ${i * i * ohms * t} J.`,
    ref: "11.7, 11.8",
  };
}

/** A wire cut into equal pieces, and the pieces joined side by side. */
function cut(r: R): Question {
  const n = int(r, 2, 4);
  const each = n * int(r, 1, 3);
  const was = each * n;
  return {
    kind: "solve",
    id: "mela-cut",
    asker: B,
    ask: `A ${was} Ω wire is cut into ${n} equal pieces, and the pieces are joined in parallel. What is one piece, and what is the total?`,
    show: [],
    letters: ["R", "Rp"],
    units: ["Ω", "Ω"],
    answer: [each, each / n],
    why: `One piece is 1/${n} of the length: ${was} ÷ ${n} = ${each} Ω. Now ${n} equal pieces side by side: 1/Rp = ${n}/${each}, so Rp = ${each} ÷ ${n} = ${tidy(each / n)} Ω. Cut, then join in parallel: you divide by ${n} twice.`,
    ref: "11.5, 11.6.2",
  };
}

/** How many lamps can one line carry? */
function most(r: R): Question {
  const watts = pick(r, [22, 44, 55, 110]);
  const limit = pick(r, [2, 3, 5]);
  const i = watts / 220;
  return {
    kind: "solve",
    id: "mela-most",
    asker: "Generator Babu",
    ask: `Lamps of ${watts} W are joined in parallel on a 220 V line. The line can carry ${limit} A at most. What current does one lamp take, and how many lamps can I join?`,
    show: ["P = VI"],
    letters: ["I", "Lamps"],
    units: ["A", ""],
    answer: [i, limit / i],
    why: `One lamp: I = P/V = ${watts} ÷ 220 = ${tidy(i)} A. In parallel the currents add up, so ${limit} ÷ ${tidy(i)} = ${tidy(limit / i)} lamps.`,
    ref: "11.6.2, 11.8",
  };
}

const MADE: Record<string, (r: R) => Question> = { "mela-cut": cut, "mela-most": most, "mela-ohm": ohm, "mela-pair": pair, "mela-wire": wire, "mela-fuse": fuse, "mela-bill": bill, "mela-heat": heat };

const CONCEPTS: Question[] = [
  {
    kind: "choice", id: "mela-eaten", asker: "Pinky", ref: "11.6.1",
    ask: "Three lamps in series. Doesn't the first lamp use up some of the current, so the last one gets less?",
    options: [
      { text: "No. The current is the same all the way round", right: true, why: "Right. In one single path, what goes into a lamp comes out of it. Only energy is given up, not charge." },
      { text: "Yes, so the last lamp in the row is the dimmest", why: "Put an ammeter before and after: it reads the same. Charge isn't used up." },
      { text: "No. The last lamp gets the most", why: "Every part of a series path carries exactly the same current." },
    ],
  },
  {
    kind: "choice", id: "mela-meters", asker: B, ref: "11.2, 11.3",
    ask: "How do you connect an ammeter and a voltmeter to measure one resistor?",
    options: [
      { text: "Ammeter in series with it, voltmeter in parallel across it", right: true, why: "Right. The ammeter counts the charge on the path. The voltmeter compares the two ends." },
      { text: "Both in series with it, one on each side", why: "A voltmeter lets almost nothing through. In series it would stop the current." },
      { text: "Ammeter in parallel across it, voltmeter in series with it", why: "Exactly the wrong way round. An ammeter across a part makes a shortcut." },
    ],
  },
  {
    kind: "choice", id: "mela-ohm-law", asker: B, ref: "11.4",
    ask: "Ohm's law says V is proportional to I for a metal wire. What must stay the same?",
    options: [
      { text: "The temperature of the wire", right: true, why: "Right. Heat the wire and its resistance changes, so the straight line bends." },
      { text: "The current", why: "The current changes with the voltage. That's the whole law." },
      { text: "The length of time the key is in", why: "Time doesn't come into V = IR. A hot wire, though, has a different resistance." },
    ],
  },
  {
    kind: "choice", id: "mela-rho", asker: B, ref: "11.5",
    ask: "You cut a copper wire in half. What happens to its resistance, and to its resistivity?",
    options: [
      { text: "Resistance halves, resistivity stays the same", right: true, why: "Right. R depends on length. ρ belongs to copper, whatever its shape." },
      { text: "They both become half of what they were", why: "ρ belongs to the material. It's still copper, so ρ hasn't changed." },
      { text: "Resistance stays the same, resistivity halves", why: "Other way round. Half the length is half the resistance, and the material is the same." },
    ],
  },
  {
    kind: "choice", id: "mela-alloy", asker: "Halwai Motilal", ref: "11.5",
    ask: "Why is the coil in my stove made of an alloy and not of pure copper?",
    options: [
      { text: "It has a higher resistivity, and doesn't burn easily", right: true, why: "Right. More resistance in a short wire means more heat, and it lasts." },
      { text: "An alloy has a lower resistivity, so more current flows", why: "Alloys usually have a higher resistivity than their metals. That's what makes the heat." },
      { text: "Copper doesn't conduct electricity well enough to get hot", why: "Copper conducts very well. Too well for a heater: hardly any resistance." },
    ],
  },
  {
    kind: "choice", id: "mela-home", asker: "Pinky", ref: "11.6.2",
    ask: "Why are the lamps and fans in a house joined in parallel?",
    options: [
      { text: "Each gets the full voltage and can be switched off alone", right: true, why: "Right. In series they'd share the voltage, and switching one off would stop them all." },
      { text: "It uses less wire", why: "Parallel needs more wire, not less. It's worth it, because each gets the full voltage." },
      { text: "It makes the total current smaller, so the wires stay cool and safe", why: "Branch currents add up, so the total is larger. Think about what each lamp gets." },
    ],
  },
  {
    kind: "choice", id: "mela-square", asker: B, ref: "11.7",
    ask: "The current through a coil becomes 3 times as big. The heat it makes each second becomes…",
    options: [
      { text: "9 times as much", right: true, why: "Right. H = I²Rt, and 3 × 3 = 9." },
      { text: "3 times as much, like the current", why: "The current is squared in H = I²Rt. So 3 × 3." },
      { text: "6 times as much", why: "Squared means 3 × 3, and not 3 × 2." },
    ],
  },
  {
    kind: "choice", id: "mela-break", asker: B, ref: "11.6.1",
    ask: "A string of lamps in series has gone dark. You put a voltmeter across one lamp, and it reads the full voltage of the battery. What does that tell you?",
    options: [
      { text: "That lamp is the broken one", right: true, why: "Right. The whole push of the battery stands across the break." },
      { text: "That lamp is fine, and another one in the string is broken", why: "Across a good lamp in a dead line you'd read 0 V, because no current flows through it." },
      { text: "The battery is dead", why: "The battery can't be dead: you've just read its full voltage." },
    ],
  },
  {
    kind: "choice", id: "mela-direction", asker: B, ref: "11.1",
    ask: "Which way do electrons move in a wire, and which way do we draw the current?",
    options: [
      { text: "Electrons go from − to +, and current is drawn from + to −", right: true, why: "Right. The rule was made before electrons were known, as the way positive charge would go." },
      { text: "Both go from + to −, because the current is the electrons moving", why: "Electrons are negative, so they go the opposite way to the arrow." },
      { text: "Both go from − to +, because electrons carry the current", why: "Electrons do. But the current arrow is drawn the other way, from + to −." },
    ],
  },
  {
    kind: "choice", id: "mela-plate", asker: "Halwai Motilal", ref: "11.8",
    ask: "Two bulbs for 220 V: one says 100 W, the other 25 W. Which one has the bigger resistance?",
    options: [
      { text: "The 25 W bulb", right: true, why: "Right. P = V²/R. On the same voltage, less power means more resistance." },
      { text: "The 100 W bulb, because it's brighter", why: "P = V²/R: V is the same for both, so the bigger power has the smaller resistance." },
      { text: "They have the same resistance", why: "Then on 220 V they would use the same power. P = V²/R." },
    ],
  },
  {
    kind: "choice", id: "mela-half-volts", asker: "Pinky", ref: "11.8",
    ask: "A bulb says 220 V, 40 W. The supply drops to 110 V. If its resistance stays the same, what power does it take now?",
    options: [
      { text: "10 W", right: true, why: "Right. P = V²/R, and R is the same. Half the voltage, squared, is a quarter of the power: 40 ÷ 4 = 10 W." },
      { text: "20 W", why: "Half the voltage also makes half the current. Both go down, so P = V²/R falls to a quarter, not a half." },
      { text: "40 W", why: "40 W is only its power on 220 V. On a lower voltage it takes less current, and it glows dimly." },
      { text: "80 W", why: "Less voltage can't give more power. P = V²/R, with the same R." },
    ],
  },
  {
    kind: "choice", id: "mela-two-coils", asker: "Halwai Motilal", ref: "11.6, 11.8",
    ask: "I have two equal coils and one battery. First I join them in series, then in parallel. How does the heat each second compare?",
    options: [
      { text: "Parallel gives 4 times as much", right: true, why: "Right. Two coils R: series is 2R, parallel is R/2. That's 4 times less resistance, and P = V²/R, so 4 times the heat." },
      { text: "Parallel gives twice as much", why: "Work out both totals: 2R in series and R/2 in parallel. 2R is 4 times R/2." },
      { text: "Series gives 4 times as much, because R is larger", why: "The voltage is the same both times, so use P = V²/R. The bigger resistance, series, gives less heat." },
      { text: "They give the same heat", why: "The coils are the same, but the total resistance isn't. Series is 2R, and parallel is R/2." },
    ],
  },
];

export const MELA_IDS = [...Object.keys(MADE), ...CONCEPTS.map((q) => q.id)];

export const melaQuestion = (id: string, r: R): Question | undefined => MADE[id]?.(r) ?? CONCEPTS.find((q) => q.id === id);

/** Six questions: three with fresh numbers and three ideas, weakest first (the caller orders by box). */
export function melaQuestions(order: (ids: string[]) => string[], r: R = Math.random): Question[] {
  const made = order(Object.keys(MADE)).slice(0, 3).map((id) => MADE[id](r));
  const ideas = order(CONCEPTS.map((q) => q.id)).slice(0, 3).map((id) => CONCEPTS.find((q) => q.id === id)!);
  return made.flatMap((q, i) => [q, ideas[i]]);
}
