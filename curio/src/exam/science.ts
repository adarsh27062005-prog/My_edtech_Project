import { drawn, type DrawSpec } from "../workshop/drawing";
import { gcd, int, n, pick, until, takeTurns } from "./make";
import { figureQ } from "./circuits";
import { assertion } from "./maths";
import { SCIENCE_LESSONS } from "./science-lessons";
import type { DrawStep, NumberStep, Option, Point, Question, R, Step, Topic } from "./types";

/**
 * Exam practice for NCERT Class 10 Science, Chapter 11 (Electricity). Section numbers are from
 * docs/bench-01-electricity.md (E01 to E19). The sums use our own numbers, new every time, and
 * scripts/check-exam.ts works each one out again.
 */

const OHM = ["ohm (Ω)", "volt (V)", "ampere (A)", "watt (W)"];
const ENERGY = ["joule (J)", "watt (W)", "coulomb (C)", "kilowatt hour (kWh)"];
const yes = (text: string, why: string): Option => ({ text, right: true, why });
const no = (text: string, why: string): Option => ({ text, why });
/** "a" or "an" in front of a number: an 8 Ω, an 11 Ω, a 12 V. */
const a = (x: number) => (/^(8|11$|18$)/.test(String(x)) ? "an" : "a");
const rupees = (x: number) => (Number.isInteger(Number(x.toFixed(6))) ? n(x) : n(Math.trunc(x)) + "." + x.toFixed(2).split(".")[1]);
const num = (marks: number, label: string, answer: number | string, ask: string, ink: string[], more: Partial<NumberStep> = {}): NumberStep => ({ kind: "number", marks, label, answer: typeof answer === "number" ? String(Number(answer.toFixed(6))) : answer, ask, ink, ...more });
const unit = (right: string, options: string[]) => ({ right, options });

// ---------------------------------------------------------------- definitions

const pt = (text: string, ...find: string[]): Point => ({ text, marks: 1, find });
const written = (id: string, ref: string, ask: string, points: Point[], model: string, words: [number, number] = [20, 40]): Question => ({
  id, ref, ask, steps: [{ kind: "write", marks: points.length, words, ask: "Write your answer as you would in the exam.", points, model, ink: [] }],
});

const DEFINE: Question[] = [
  written("d-ohm-law", "11.4", "State Ohm's law.", [pt("V is directly proportional to I (or V = IR)", "propor|v ?= ?i ?r|v ?\\/ ?i", "current|\\bi\\b", "potential|voltage|\\bv\\b"), pt("The temperature stays the same", "temperature")], "The potential difference across the ends of a metallic wire in a circuit is directly proportional to the current through it, if its temperature stays the same. V ∝ I, or V = IR."),
  written("d-ohm", "11.4", "Define one ohm.", [pt("A potential difference of 1 volt between the ends of the conductor", "(1|one|a) ?(v\\b|volt)"), pt("It makes a current of 1 ampere flow", "(1|one|an?) ?(a\\b|amp)")], "If a potential difference of 1 volt between the two ends of a conductor makes a current of 1 ampere flow in it, its resistance is 1 ohm. 1 Ω = 1 V / 1 A.", [15, 35]),
  written("d-volt", "11.2", "Define one volt.", [pt("1 joule of work is done", "(1|one) ?(j\\b|joule)"), pt("in moving a charge of 1 coulomb from one point to the other", "(1|one) ?(c\\b|coulomb)")], "The potential difference between two points is 1 volt if 1 joule of work is done to move a charge of 1 coulomb from one point to the other. 1 V = 1 J / 1 C.", [15, 35]),
  written("d-ampere", "11.1", "What is electric current? Define one ampere.", [pt("Current is the rate of flow of charge (I = Q/t)", "rate|per second|i ?= ?q|charge (flowing|that flows|passing)", "charge|q"), pt("1 ampere is 1 coulomb of charge flowing in 1 second", "(1|one) ?(c\\b|coulomb)", "second|\\bs\\b")], "Electric current is the rate of flow of electric charge: I = Q/t. The current is 1 ampere when 1 coulomb of charge flows through a cross-section of the conductor in 1 second."),
  written("d-resistivity", "11.5", "What is resistivity? Write its SI unit.", [pt("The resistance of a piece 1 m long with an area of 1 m², or ρ = RA/l. It belongs to the material", "ρ ?=|rho|r ?a ?\\/ ?l|(1|one|unit) ?(m\\b|met|length)|material|substance"), pt("Its unit is the ohm metre (Ω m)", "ohm[ -]?(m\\b|met)|ω ?m|Ω ?m")], "Resistivity is the resistance of a conductor 1 metre long with a cross-section area of 1 square metre. It depends on the material, not on its length or thickness. ρ = RA/l, and its SI unit is the ohm metre (Ω m)."),
  written("d-power", "11.8", "Define electric power and one watt.", [pt("Power is the rate at which electrical energy is used (P = VI)", "rate|per second|p ?= ?v ?i|energy.*time"), pt("1 watt: 1 ampere flowing at a potential difference of 1 volt (or 1 joule in 1 second)", "(1|one) ?(a\\b|amp|j\\b|joule)", "(1|one) ?(v\\b|volt|s\\b|sec)")], "Electric power is the rate at which electrical energy is used up in a circuit: P = VI. A device has a power of 1 watt when it carries a current of 1 ampere at a potential difference of 1 volt. 1 W = 1 V × 1 A."),
  written("d-joule", "11.7", "State Joule's law of heating.", [pt("The heat is directly proportional to the square of the current", "square|i ?²|i ?\\^ ?2|i2"), pt("and to the resistance, and to the time the current flows", "resistance|\\br\\b|i ?² ?r ?t", "time|\\bt\\b|i ?² ?r ?t")], "The heat produced in a resistor is directly proportional to the square of the current for a given resistance, to the resistance for a given current, and to the time for which the current flows. H = I²Rt.", [20, 45]),
  written("d-kwh", "11.8", "What is the commercial unit of electrical energy? Express it in joules.", [pt("The kilowatt hour (kWh): the energy used by 1 kilowatt in 1 hour", "kilowatt[ -]?hour|kw ?h"), pt("1 kWh = 3.6 × 10⁶ J", "3\\.6|36,?00,?000|3,?600,?000")], "The commercial unit is the kilowatt hour (kWh), also called a unit. It is the energy used when 1 kilowatt of power is used for 1 hour. 1 kWh = 1000 W × 3600 s = 3.6 × 10⁶ J."),
];

const WHY: Question[] = [
  written("w-parallel", "11.6.2", "Why are the lamps and fans in a house connected in parallel and not in series?", [pt("If one stops or is switched off, the others still work", "other|rest|independ|separate|own switch", "work|on\\b|stop|off|fail|break|fus"), pt("Each one gets the full voltage, or the current it needs", "(same|full|whole|220|equal).*(volt|potential|v\\b)|current (it|they|that) needs?|different current")], "In parallel, every appliance has its own path, so if one is switched off or breaks down, the others go on working. Each also gets the full voltage of the supply and draws the current it needs. In series, one fault would stop them all."),
  written("w-tungsten", "11.7.1", "Why is tungsten used for the filament of an electric bulb?", [pt("It has a very high melting point (3380 °C)", "melt"), pt("So it can get hot enough to give out light without melting", "hot|glow|light|high temperature|heat")], "A filament must get very hot to give out light, and it must not melt. Tungsten has a very high melting point, 3380 °C, so it can glow white-hot and stay solid."),
  written("w-alloy", "11.5", "Why are the coils of toasters and irons made of an alloy instead of a pure metal?", [pt("An alloy has a higher resistivity, so it gives more heat", "resistivity|resistance"), pt("It doesn't burn (oxidise) easily at high temperature", "oxidi|burn")], "The resistivity of an alloy is generally higher than that of the metals in it, so the coil produces a lot of heat. An alloy also does not oxidise, or burn, easily at high temperatures, so the coil lasts."),
  written("w-cord", "11.7", "The cord of an electric heater doesn't glow, but its coil does. The same current flows in both. Why?", [pt("The heat depends on the resistance: H = I²Rt", "i ?²|i\\^2|h ?=|heat.*resistance|resistance.*heat"), pt("The coil's resistance is high and the cord's is very low", "(coil|element).*(high|more|larg|great)|(cord|copper).*(low|less|small)")], "The heat produced is H = I²Rt, and the current is the same in both. The coil has a high resistance, so it gets very hot and glows. The copper cord has a very low resistance, so it stays cool."),
  written("w-ammeter", "11.1 to 11.4", "Why is an ammeter connected in series, and a voltmeter in parallel?", [pt("All of the current must pass through the ammeter to be measured", "ammeter.*(current|through|series)", "current"), pt("The voltmeter measures the potential difference between two points, so it goes across them", "voltmeter.*(across|between|two points|potential|difference|ends|parallel)", "potential|voltage|difference")], "An ammeter measures the current, so all of the current must pass through it. That is why it stands in series. A voltmeter measures the potential difference between two points, so it is joined across those two points, in parallel."),
  written("w-fuse", "11.7.1", "How does a fuse protect an appliance?", [pt("The fuse is in series. If the current is too large, its wire gets hot and melts", "melt|blow"), pt("That breaks the circuit, so the current stops", "break|broken|open|stop|cut|disconnect")], "A fuse is a short wire joined in series with the appliance. If the current rises above the safe value, the fuse wire heats up and melts. That breaks the circuit, so the current stops before it can damage the appliance."),
  written("w-lights", "11.6.2", "One lamp in a string of series fairy lights breaks, and they all go out. Why?", [pt("In series there is only one path for the current", "one path|single path|only (one )?path|same path|series"), pt("The broken lamp opens the circuit, so no current flows in any of them", "open|break|broken|no current|stop|incomplete|not complete")], "Lamps in series are joined one after another, so there is only one path for the current. When one lamp breaks, that path is open. No current can flow anywhere in the circuit, and all of the lamps go out."),
  written("w-copper", "11.5", "Why are copper and aluminium used for transmission lines?", [pt("They have a very low resistivity (they are good conductors)", "resistivity|resistance|good conductor"), pt("So little energy is lost as heat in the wires", "heat|loss|lost|wast")], "Copper and aluminium have a very low resistivity, so even long wires made of them have a small resistance. The current then loses very little energy as heat on its way."),
];

// ---------------------------------------------------------------- derivations, with their diagrams

type Board = DrawStep["answer"];
const SERIES: Board = drawn({ "h:0:1": "resistor", "h:1:1": "resistor", "h:2:1": "resistor", "v:0:1": "wire", "v:3:1": "wire", "h:0:2": "cell", "h:1:2": "key", "h:2:2": "ammeter" });
const PARALLEL: Board = drawn({
  "h:1:0": "resistor", "h:1:1": "resistor", "h:1:2": "resistor", "v:1:0": "wire", "v:1:1": "wire", "v:2:0": "wire", "v:2:1": "wire",
  "h:0:2": "wire", "h:2:2": "wire", "v:0:2": "wire", "v:3:2": "wire", "h:0:3": "cell", "h:1:3": "key", "h:2:3": "ammeter",
});
const WIDE = { cols: 4, rows: 3 };
const TALL = { cols: 4, rows: 4 };
const TOOLS = ["wire", "cell", "key", "resistor", "ammeter"] as const;
const draw = (marks: number, ask: string, size: DrawStep["size"], tools: DrawStep["tools"], spec: DrawSpec, answer: Board, hint: string): DrawStep => ({ kind: "draw", marks, ask, size, tools, spec, answer, hint, ink: [] });

const DERIVE: Question[] = [
  {
    id: "v-series", ref: "11.6.1", ask: "Three resistors R₁, R₂ and R₃ are joined in series. Draw the circuit and derive the formula for their total resistance.",
    steps: [
      draw(1, "Draw it: three resistors in series, with a cell, a key and an ammeter.", WIDE, [...TOOLS], { parts: { cell: 1, key: 1, resistor: 3, ammeter: 1 }, joined: "series" }, SERIES, "One loop, with everything standing in it one after another."),
      {
        kind: "order", marks: 2, ask: "Now the proof. Tap the lines in the order you would write them.",
        hint: "Start with what is the same in series and what is shared. Ohm's law comes after that.",
        lines: [
          { text: "In series the same current I flows through all three, and V = V₁ + V₂ + V₃.", early: "" },
          { text: "By Ohm's law, V₁ = IR₁, V₂ = IR₂ and V₃ = IR₃.", early: "That uses V₁, V₂ and V₃. Say first how they are joined to V." },
          { text: "For the whole circuit, V = IRs.", early: "Finish the three resistors first. Then write Ohm's law for the whole." },
          { text: "So IRs = IR₁ + IR₂ + IR₃.", early: "You need all the pieces before you can put them together." },
          { text: "Dividing by I:  Rs = R₁ + R₂ + R₃.", early: "That's where you are going. How do you get there?" },
        ],
        ink: [],
      },
    ],
  },
  {
    id: "v-parallel", ref: "11.6.2", ask: "Three resistors R₁, R₂ and R₃ are joined in parallel. Draw the circuit and derive the formula for their combined resistance.",
    steps: [
      draw(1, "Draw it: three resistors in parallel, with a cell, a key and an ammeter for the whole current.", TALL, [...TOOLS], { parts: { cell: 1, key: 1, resistor: 3, ammeter: 1 }, joined: "parallel" }, PARALLEL, "Stack the three resistors one above another, and join all their left ends and all their right ends."),
      {
        kind: "order", marks: 2, ask: "Now the proof. Tap the lines in the order you would write them.",
        hint: "What is the same in parallel, and what is shared? It's the other way round from series.",
        lines: [
          { text: "In parallel the potential difference V is the same across all three, and I = I₁ + I₂ + I₃.", early: "" },
          { text: "By Ohm's law, I₁ = V/R₁, I₂ = V/R₂ and I₃ = V/R₃.", early: "That uses I₁, I₂ and I₃. Say first how they are joined to I." },
          { text: "For the whole combination, I = V/Rp.", early: "Finish the three branches first. Then write Ohm's law for the whole." },
          { text: "So V/Rp = V/R₁ + V/R₂ + V/R₃.", early: "You need all the pieces before you can put them together." },
          { text: "Dividing by V:  1/Rp = 1/R₁ + 1/R₂ + 1/R₃.", early: "That's where you are going. How do you get there?" },
        ],
        ink: [],
      },
    ],
  },
  {
    id: "v-heat", ref: "11.7", ask: "Derive the expression H = I²Rt for the heat produced in a resistor.",
    steps: [
      {
        kind: "order", marks: 3, ask: "Tap the lines in the order you would write them.",
        hint: "Begin with the work done on a charge, because that work is what turns into heat.",
        lines: [
          { text: "A current I flows through a resistor R for a time t, with a potential difference V across it.", early: "" },
          { text: "The work done in moving a charge Q through it is W = VQ.", early: "Say first what is happening, and what each letter stands for." },
          { text: "The charge that flows in time t is Q = It, so W = VIt.", early: "Q has to come from somewhere. Write the work done first." },
          { text: "All of this energy turns into heat, so H = VIt.", early: "Work out the energy first. Then say what becomes of it." },
          { text: "By Ohm's law V = IR, so H = (IR)It = I²Rt.", early: "That's the last line. First get H in terms of V, I and t." },
        ],
        ink: [],
      },
    ],
  },
];

// ---------------------------------------------------------------- sums

/** Pairs whose parallel resistance is a whole number, with the currents that split between them in whole amperes. */
const PAIRS = (() => {
  const out: { b: number; c: number; i: number }[] = [];
  for (let b = 2; b <= 20; b++)
    for (let c = b + 1; c <= 30; c++)
      for (let i = 1; i <= 5; i++) if ((b * c) % (b + c) === 0 && (i * c) % (b + c) === 0) out.push({ b, c, i });
  return out;
})();
function comboQ(r: R): Question {
  // R1 in the main path, then R2 and R3 side by side.
  const v = until(
    r,
    () => ({ a: int(r, 1, 12), ...pick(r, PAIRS) }),
    (t) => (t.a + (t.b * t.c) / (t.b + t.c)) * t.i <= 60 && t.a !== t.b && t.a !== t.c,
  );
  const p = (v.b * v.c) / (v.b + v.c);
  const R = v.a + p;
  const V = R * v.i;
  const across = v.i * p;
  return {
    id: "combo", ref: "11.6",
    ask: `${a(v.a) === "an" ? "An" : "A"} ${v.a} Ω resistor is joined in series with two resistors of ${v.b} Ω and ${v.c} Ω, which are in parallel with each other. The whole circuit is connected to ${a(V)} ${V} V battery. Find the total resistance, the current from the battery, and the current in the ${v.b} Ω resistor.`,
    steps: [
      num(0.5, "Rp", p, "Start with the pair in parallel. What is their combined resistance?", [`1/Rp = 1/${v.b} + 1/${v.c} = ${(v.b + v.c) / gcd(v.b + v.c, v.b * v.c)}/${(v.b * v.c) / gcd(v.b + v.c, v.b * v.c)}, so Rp = ${n(p)} Ω`], {
        units: unit(OHM[0], OHM), hint: `1/Rp = 1/${v.b} + 1/${v.c}. Then turn it over.`,
        mistakes: [{ value: String(v.b + v.c), say: "You added them. That's for series. In parallel it must come out smaller than the smallest." }, { value: `${v.b + v.c}/${v.b * v.c}`, say: "That's 1/Rp. Turn it over." }],
      }),
      num(1, "R", R, "Now the total resistance of the circuit.", [`R = ${v.a} + ${n(p)} = ${n(R)} Ω`], { units: unit(OHM[0], OHM), hint: `The ${v.a} Ω is in series with the pair, so add.`, mistakes: [{ value: String(v.a + v.b + v.c), say: "You added all three. Two of them are in parallel: use Rp for the pair." }] }),
      num(0.5, "I", v.i, "What current comes from the battery?", [`I = V/R = ${n(V)}/${n(R)} = ${n(v.i)} A`], { units: unit(OHM[2], OHM), hint: "I = V/R, with the total resistance." }),
      num(1, `I in the ${v.b} Ω`, (across / v.b), `How much of it goes through the ${v.b} Ω resistor?`, [`p.d. across the pair = I × Rp = ${n(v.i)} × ${n(p)} = ${n(across)} V`, `Current in ${v.b} Ω = ${n(across)}/${v.b} = ${n(across / v.b)} A`], {
        units: unit(OHM[2], OHM), hint: "First find the voltage across the pair: I × Rp. Then use I = V/R for this one resistor.",
        mistakes: [{ value: String(across / v.c), say: `That's the current in the ${v.c} Ω one.` }, { value: String(v.i / 2), say: "The current only splits in half when the two are equal. Find the voltage across the pair first." }, { value: String(V / v.b), say: `The pair doesn't get all ${n(V)} V. The ${v.a} Ω takes a share.` }],
      }),
    ],
  };
}

const DEVICES = [["heater", 1100, 2200], ["iron", 660, 1100], ["kettle", 1100, 1760], ["washing machine", 440, 880], ["television", 110, 220]] as const;
function powerQ(r: R): Question {
  const [name, lo, hi] = pick(r, DEVICES);
  const v = until(r, () => ({ p: int(r, lo / 22, hi / 22) * 22, h: int(r, 1, 6), days: pick(r, [10, 20, 25, 30]), rate: int(r, 5, 9) }), (t) => Number.isInteger((t.p / 220) * 10) && Number.isInteger((t.p * t.h * t.days) / 100));
  const I = v.p / 220;
  const kwh = (v.p * v.h * v.days) / 1000;
  return {
    id: "power", ref: "11.8",
    ask: `${/^i/.test(name) ? "An" : "A"} ${name} is marked ${n(v.p)} W, 220 V. It is used for ${v.h} ${v.h > 1 ? "hours" : "hour"} a day. Find the current it draws, the energy it uses in ${v.days} days, and the cost at ₹${v.rate} a unit.`,
    steps: [
      num(1, "I", I, "What current does it draw?", [`P = VI, so I = P/V = ${n(v.p)}/220 = ${n(I)} A`], { units: unit(OHM[2], OHM), hint: "P = VI, so I = P ÷ V.", mistakes: v.p === 220 ? [] : [{ value: `220/${v.p}`, say: "That's upside down. I = P ÷ V." }] }),
      num(1, "E", kwh, `How much energy does it use in ${v.days} days, in kWh?`, [`E = P × t = ${n(v.p / 1000)} kW × (${v.h} × ${v.days}) h = ${n(kwh)} kWh`], {
        units: unit(ENERGY[3], ENERGY), hint: "Change watts into kilowatts first. Then multiply by the total number of hours.",
        mistakes: [{ value: String(v.p * v.h * v.days), say: "That's in watt hours. Divide the watts by 1000 to get kilowatts." }, { value: String((v.p * v.h) / 1000), say: `That's for one day. It runs for ${v.days} days.` }],
      }),
      num(1, "cost", kwh * v.rate, "What does that cost, in rupees?", [`Cost = ${n(kwh)} × ${v.rate} = ₹${rupees(kwh * v.rate)}`], { unit: "rupees", hint: "One unit is 1 kWh. Multiply." }),
    ],
  };
}

function heatQ(r: R, turn: number): Question {
  const v = until(r, () => ({ R: int(r, 4, 60), i: int(r, 2, 6), t: pick(r, [10, 15, 20, 30, 40, 50]), min: turn % 2 ? pick(r, [1, 2, 3, 5]) : 0 }), (t) => t.R * t.i <= 240 && t.R * t.i >= 12);
  const secs = v.min ? v.min * 60 : v.t;
  const H = v.i * v.i * v.R * secs;
  const V = v.i * v.R;
  const when = v.min ? `${v.min} minute${v.min > 1 ? "s" : ""}` : `${v.t} seconds`;
  return {
    id: "heat", ref: "11.7",
    ask: `A heater coil of ${v.R} Ω is connected to ${a(V)} ${V} V supply. Find the current in it and the heat it produces in ${when}.`,
    steps: [
      num(1, "I", v.i, "Find the current.", [`I = V/R = ${V}/${v.R} = ${v.i} A`], { units: unit(OHM[2], OHM), hint: "Ohm's law: I = V/R.", mistakes: [{ value: `${v.R}/${V}`, say: "That's upside down. I = V ÷ R." }] }),
      num(2, "H", H, "Now the heat. Use H = I²Rt.", [...(v.min ? [`t = ${v.min} × 60 = ${secs} s`] : []), `H = I²Rt = ${v.i}² × ${v.R} × ${secs} = ${n(H)} J`], {
        units: unit(ENERGY[0], ENERGY), hint: v.min ? "The time has to be in seconds." : "Square the current first, then multiply by R and t.",
        mistakes: [
          ...(v.min ? [{ value: String(v.i * v.i * v.R * v.min), say: "The time must be in seconds. One minute is 60." }] : []),
          ...(v.i > 1 ? [{ value: String(v.i * v.R * secs), say: "The current must be squared: I × I." }] : []),
          ...(v.i > 2 ? [{ value: String(2 * v.i * v.R * secs), say: `I² means ${v.i} × ${v.i}, not 2 × ${v.i}.` }] : []),
        ],
      }),
    ],
  };
}

function wireQ(r: R, turn: number): Question {
  if (turn % 2 === 0) {
    const k = pick(r, [2, 3, 4]);
    const R0 = int(r, 2, 12);
    const times = { 2: "twice", 3: "three times", 4: "four times" }[k as 2 | 3 | 4];
    return {
      id: "wire", ref: "11.5",
      ask: `A wire of resistance ${R0} Ω is pulled out until it is ${times} as long. Its volume stays the same. What is its resistance now?`,
      steps: [
        {
          kind: "choice", marks: 1, ask: "It gets longer. What happens to its area of cross-section?", hint: "Volume = length × area, and the volume doesn't change.",
          options: [
            yes(`It becomes 1/${k} of what it was`, `Length × area stays the same, so ${times} the length means 1/${k} of the area.`),
            no("It stays the same", "Then there would be more metal than before. Pulling doesn't add any."),
            no(`It becomes ${times} as big`, "A stretched wire gets thinner."),
            no(`It becomes 1/${k * k} of what it was`, `The volume would then be smaller. Check: ${k} × 1/${k * k} isn't 1.`),
          ],
          ink: ["Volume = l × A is the same before and after.", `New length = ${k}l, so new area = A/${k}`],
        },
        num(1, "times bigger", k * k, "R = ρl/A. How many times bigger is the new resistance?", [`New R = ρ(${k}l)/(A/${k}) = ${k * k} × ρl/A`], { hint: `The length makes it ${k} times bigger. The area makes it ${k} times bigger again.`, mistakes: [{ value: String(k), say: "That counts the length only. The wire has also become thinner." }, { value: "1", say: "The two changes don't cancel. A longer wire has more resistance, and so does a thinner one." }] }),
        num(1, "new R", R0 * k * k, "So what is the new resistance?", [`New R = ${k * k} × ${R0} = ${R0 * k * k} Ω`], { units: unit(OHM[0], OHM), hint: `Multiply ${R0} Ω by ${k * k}.` }),
      ],
    };
  }
  // R = ρl/A with a thin wire: the areas are in mm², and the powers of ten have to be right.
  const METALS = [["copper", 1.62], ["silver", 1.6], ["aluminium", 2.63], ["tungsten", 5.2]] as const;
  const [metal, rho] = pick(r, METALS);
  const l = pick(r, [10, 20, 50, 100, 200]);
  const a = pick(r, [0.1, 0.2, 0.5, 1, 2]);
  const R = (rho * l) / a / 100;
  const shown = Number(R.toPrecision(6));
  return {
    id: "wire", ref: "11.5",
    ask: `Find the resistance of ${l} m of ${metal} wire with a cross-section of ${a} mm². The resistivity of ${metal} is ${rho} × 10⁻⁸ Ω m.`,
    steps: [
      {
        kind: "choice", marks: 1, ask: "The area must be in square metres. What is it?", hint: "1 mm = 10⁻³ m. Square it.",
        options: [
          yes(`${a} × 10⁻⁶ m²`, "1 mm² = 10⁻³ m × 10⁻³ m = 10⁻⁶ m²."),
          no(`${a} × 10⁻³ m²`, "10⁻³ is for a length in mm. An area needs it twice."),
          no(`${a} × 10⁻⁴ m²`, "That's the one for cm²."),
          no(`${a} × 10⁶ m²`, "That would be a million square metres. A square millimetre is tiny."),
        ],
        ink: [`A = ${a} mm² = ${a} × 10⁻⁶ m²`],
      },
      num(2, "R", shown, "Now use R = ρl/A.", [`R = ρl/A = (${rho} × 10⁻⁸ × ${l}) ÷ (${a} × 10⁻⁶)`, `R = ${n(shown)} Ω`], { units: unit(OHM[0], OHM), hint: `10⁻⁸ ÷ 10⁻⁶ = 10⁻². So work out ${rho} × ${l} ÷ ${a}, then divide by 100.`, mistakes: [{ value: String(Number(((rho * l) / a).toPrecision(6))), say: "Your numbers are right. The powers of ten leave 10⁻², so divide by 100." }] }),
    ],
  };
}

function chargeQ(r: R): Question {
  const v = until(r, () => ({ ma: int(r, 1, 20), min: int(r, 2, 12), V: pick(r, [1.5, 3, 6, 9, 12]) }), (t) => Number.isInteger((t.ma / 10) * t.min * 60));
  const I = v.ma / 10;
  const Q = I * v.min * 60;
  return {
    id: "charge", ref: "11.1 and 11.2",
    ask: `A ${v.V} V battery sends a current of ${I} A through a lamp for ${v.min} minutes. How much charge flows, and how much work does the battery do?`,
    steps: [
      num(1, "Q", Q, "How much charge flows?", [`t = ${v.min} × 60 = ${v.min * 60} s`, `Q = It = ${I} × ${v.min * 60} = ${n(Q)} C`], { units: unit(ENERGY[2], ENERGY), hint: "Q = It, with the time in seconds.", mistakes: [{ value: String(Number((I * v.min).toFixed(4))), say: "The time must be in seconds. One minute is 60." }] }),
      num(1, "W", Q * v.V, "How much work is done?", [`W = VQ = ${v.V} × ${n(Q)} = ${n(Q * v.V)} J`], { units: unit(ENERGY[0], ENERGY), hint: "V = W/Q, so W = VQ." }),
    ],
  };
}

// ---------------------------------------------------------------- drawings

const DRAW: Question[] = [
  {
    id: "c-meters", ref: "11.3 and 11.4", ask: "Draw a circuit diagram with two cells, a key, an ammeter and a resistor, and a voltmeter that measures the potential difference across the resistor.",
    steps: [
      draw(3, "Draw the loop first. The voltmeter comes last.", WIDE, ["wire", "cell", "key", "resistor", "ammeter", "voltmeter"], { parts: { cell: 2, key: 1, resistor: 1, ammeter: 1, voltmeter: 1 }, joined: "one", volts: "one" },
        drawn({ "h:0:2": "cell", "h:1:2": "cell", "h:2:2": "key", "v:0:1": "wire", "v:3:1": "wire", "h:0:1": "ammeter", "h:1:1": "resistor", "h:2:1": "wire", "v:1:0": "wire", "h:1:0": "voltmeter", "v:2:0": "wire" }),
        "Two cells, the key, the ammeter and the resistor stand in one loop. The voltmeter goes above the resistor, with a wire down to each of its ends."),
    ],
  },
  {
    id: "c-mixed", ref: "11.6", ask: "Draw a circuit diagram with a cell, a key, an ammeter for the whole current, and three resistors: one in series with a pair that is in parallel.",
    steps: [
      draw(3, "Find the main path first. Then split it once for the pair.", WIDE, [...TOOLS], { parts: { cell: 1, key: 1, resistor: 3, ammeter: 1 }, joined: "mixed" },
        drawn({ "h:0:1": "resistor", "h:1:1": "ammeter", "h:2:1": "resistor", "v:2:0": "wire", "h:2:0": "resistor", "v:3:0": "wire", "v:0:1": "wire", "v:3:1": "wire", "h:0:2": "cell", "h:1:2": "key", "h:2:2": "wire" }),
        "One resistor and the ammeter stand in the main path. The other two are joined to the same two points, one above the other."),
    ],
  },
  {
    id: "c-series", ref: "11.6.1", ask: "Draw a circuit diagram with a cell, a key, an ammeter and three resistors in series, and a voltmeter that measures the potential difference across all three.",
    steps: [
      draw(3, "One path for the current. The voltmeter reaches over all three.", WIDE, ["wire", "cell", "key", "resistor", "ammeter", "voltmeter"], { parts: { cell: 1, key: 1, resistor: 3, ammeter: 1, voltmeter: 1 }, joined: "series", volts: "all" },
        drawn({ "h:0:1": "resistor", "h:1:1": "resistor", "h:2:1": "resistor", "v:0:0": "wire", "h:0:0": "wire", "h:1:0": "voltmeter", "h:2:0": "wire", "v:3:0": "wire", "v:0:1": "wire", "v:3:1": "wire", "h:0:2": "cell", "h:1:2": "key", "h:2:2": "ammeter" }),
        "Join the voltmeter before the first resistor and after the last one."),
    ],
  },
  {
    id: "c-lamps", ref: "11.6.2", ask: "Draw a circuit diagram with a cell, a key, a fuse and three bulbs in parallel, so that each bulb would stay on if another one broke.",
    steps: [
      draw(3, "Each bulb needs a branch of its own. The fuse must carry the whole current.", TALL, ["wire", "cell", "key", "bulb", "fuse"], { parts: { cell: 1, key: 1, bulb: 3, fuse: 1 }, joined: "parallel" },
        drawn({ "h:1:0": "bulb", "h:1:1": "bulb", "h:1:2": "bulb", "v:1:0": "wire", "v:1:1": "wire", "v:2:0": "wire", "v:2:1": "wire", "h:0:2": "wire", "h:2:2": "wire", "v:0:2": "wire", "v:3:2": "wire", "h:0:3": "cell", "h:1:3": "key", "h:2:3": "fuse" }),
        "Stack the three bulbs one above another and join their ends. The cell, the key and the fuse stay in the main path."),
    ],
  },
];

// ---------------------------------------------------------------- the V–I graph

function viQ(r: R): Question {
  const v = until(r, () => ({ a: int(r, 2, 6), b: int(r, 2, 6) }), (t) => t.a !== t.b && (t.a === 4 || t.b === 4 ? Math.abs(t.a - t.b) > 1 : true));
  // Readings from 0 to 2 A. Only those that fall on a whole volt, so every point sits on the grid.
  const three = (R: number) => {
    const ps = [0.5, 1, 1.5, 2].map((x) => ({ x, y: x * R })).filter((p) => Number.isInteger(p.y));
    return [{ x: 0, y: 0 }, ps[0], ps[ps.length - 1]];
  };
  const steep = v.a > v.b ? "A" : "B";
  const at = three(v.a)[2];
  return {
    id: "vi", ref: "11.4",
    ask: "The current I through two wires, A and B, was measured at different potential differences V. Plot the V–I graphs and find out which wire has more resistance.",
    graph: { x: [0, 2], y: [0, 12], xName: "I (A)", yName: "V (V)", xStep: 0.5, yStep: 1, lines: [{ label: "A", full: true, points: three(v.a) }, { label: "B", full: true, points: three(v.b) }] },
    steps: [
      { kind: "plot", marks: 0.5, line: 0, ask: "Plot the readings for wire A.", hint: "Current goes along the bottom, and potential difference up the side.", ink: ["The graph for A is a straight line through the origin."] },
      { kind: "plot", marks: 0.5, line: 1, ask: "Now wire B, on the same axes.", hint: "Current goes along the bottom, and potential difference up the side.", ink: ["So is the graph for B. Both wires obey Ohm's law."] },
      num(1, "R of A", v.a, "Find the resistance of wire A from its graph.", [`Resistance of A = V/I = ${at.y}/${at.x} = ${v.a} Ω`], { units: unit(OHM[0], OHM), hint: "Take any point on the line and work out V ÷ I. That's the slope.", mistakes: [{ value: `1/${v.a}`, say: "That's I ÷ V. Resistance is V ÷ I." }] }),
      {
        kind: "choice", marks: 1, ask: "Which wire has more resistance, and how does the graph show it?", hint: "With V up the side, the slope of the line is V/I.",
        options: [
          yes(`${steep}, because its line is steeper`, "V is up the side and I along the bottom, so the slope is V/I, which is R."),
          no(`${steep === "A" ? "B" : "A"}, because its line is less steep`, "Here the slope is V/I. A gentle slope means a small resistance."),
          no("They are equal, because both lines pass through the origin", "That shows that both obey Ohm's law. The slopes are different."),
          no("You can't tell without knowing their lengths", "The graph gives you R = V/I for each wire, whatever its length."),
        ],
        ink: [`The slope of a V–I graph is V/I = R. ${steep} is steeper, so ${steep} has more resistance.`],
      },
    ],
  };
}

// ---------------------------------------------------------------- state it, then use it

/** A 2-mark question in two parts, like question 34 of the CBSE sample paper (2026-27). */
const apply = (id: string, ref: string, state: string, point: Point, model: string, use: Step): Question => ({
  id, ref, ask: `I. ${state}  II. ${use.ask}`,
  steps: [{ kind: "write", marks: 1, part: "I", words: [15, 40], ask: `I. ${state}`, points: [point], model, ink: [] }, { ...use, ask: `II. ${use.ask}` }],
});
const happens = (ask: string, ink: string, ...options: Option[]): Step => ({ kind: "choice", marks: 1, part: "II", ask, options, ink: [ink] });
const APPLY: Question[] = [
  apply("a-joule", "11.7", "State Joule's law of heating.", pt("The heat is proportional to the square of the current, to the resistance and to the time (H = I²Rt)", "square|i ?²|i ?\\^ ?2|i2", "resistance|\\br\\b|r ?t", "time|\\bt\\b|r ?t"),
    "The heat produced in a resistor is directly proportional to the square of the current, to the resistance, and to the time for which the current flows. H = I²Rt.",
    happens("The current in a resistor is doubled, and the resistance and the time stay the same. What happens to the heat produced?", "It becomes 4 times as much, because H is proportional to I², and 2² = 4.",
      yes("It becomes four times as much", "H = I²Rt. Doubling I makes I² four times as big."), no("It is doubled", "That would be right for the resistance or the time. The current is squared."), no("It stays the same", "More current always gives more heat in the same resistor."), no("It becomes half", "More current can't give less heat here."))),
  apply("a-resistivity", "11.5", "Define resistivity.", pt("The resistance of a conductor of unit length and unit area of cross-section, or ρ = RA/l", "ρ ?=|rho ?=|r ?a ?\\/ ?l|(1|one|unit) ?(m\\b|met|length)", "resistance|\\br\\b|r ?a"),
    "Resistivity is the resistance of a conductor that is 1 metre long and has a cross-section area of 1 square metre. ρ = RA/l.",
    { kind: "write", marks: 1, part: "II", words: [15, 40], ask: "Show with an example that resistivity belongs to the material, not to the size of the piece.", points: [pt("A longer, shorter, thicker or thinner piece has a different resistance, but the same resistivity", "length|long|short|thick|thin|cut|half|stretch|area|size", "same|not change|doesn't change|does not change|constant|unchanged")],
      model: "Cut a copper wire in half. Its resistance becomes half, but its resistivity stays the same, because it is still copper.", ink: [] }),
  apply("a-ohm", "11.4", "State Ohm's law.", pt("V is directly proportional to I, if the temperature stays the same", "propor|v ?= ?i ?r", "temperature"),
    "The potential difference across the ends of a conductor is directly proportional to the current through it, if its temperature stays the same. V = IR.",
    happens("The resistance of a component stays the same, and the potential difference across it falls to half. What happens to the current?", "It also becomes half, because I = V/R and R is constant.",
      yes("It becomes half", "I = V/R, and R hasn't changed, so I follows V."), no("It is doubled", "The current goes the same way as the voltage, not the opposite way."), no("It stays the same", "It would only stay the same if V and R did."), no("It becomes one fourth", "I depends on V, not on V². It is the power that becomes one fourth."))),
  apply("a-factors", "11.5", "Name the things that the resistance of a uniform metal wire depends on.", pt("Its length, its area of cross-section and its material", "length|long", "area|thick|cross", "material|nature|metal|resistivity|substance"),
    "The resistance of a uniform metal wire depends on its length, on its area of cross-section and on the material it is made of. R = ρl/A.",
    happens("A wire is replaced by one of the same metal and thickness, three times as long. What happens to the resistance?", "It becomes 3 times as much, because R is proportional to l.",
      yes("It becomes three times as much", "R = ρl/A. Only l has changed, and R goes up with it."), no("It becomes one third", "That would be true for three times the area."), no("It stays the same", "The resistivity stays the same. The resistance doesn't."), no("It becomes nine times as much", "That happens when a wire is stretched to three times its length, because it gets thinner as well."))),
  apply("a-unit", "11.8", "Define one kilowatt hour.", pt("The energy used by a power of 1 kilowatt in 1 hour", "(1|one) ?(kw|kilowatt)|1,?000 ?(w|watt)", "(1|one|an) ?(h\\b|hour)"),
    "One kilowatt hour is the energy used when a power of 1 kilowatt is used for 1 hour. It is equal to 3.6 × 10⁶ J.",
    num(1, "E", 2, "A 500 W pump runs for 4 hours. How many units does it use?", ["E = P × t = 0.5 kW × 4 h = 2 kWh, which is 2 units"], { part: "II", unit: "units", hint: "One unit is one kilowatt hour, so change 500 W into kilowatts first.", mistakes: [{ value: "2000", say: "That's in watt hours. Divide by 1000." }] })),
];

// ---------------------------------------------------------------- case study

const HOME = [["an iron", 880], ["a heater", 1100], ["a kettle", 1320], ["a washing machine", 660], ["a mixer", 440], ["a television", 220]] as const;
/** Parts A and B for a mark each, then C or D for two. The paper lets you choose between C and D, so they take turns here. */
function caseQ(r: R, turn: number): Question {
  const bill = turn % 3 === 1;
  // The right fuse is the 10 A one and the 5 A one by turns.
  const [over, fuse] = turn % 3 === 2 ? [3, 5] : [5, 10];
  const v = until(
    r,
    () => {
      const two = [pick(r, HOME), pick(r, HOME)] as const;
      return { two, lamps: int(r, 1, 3) * 110, h: int(r, 2, 5), rate: int(r, 5, 9) };
    },
    (t) => {
      const I = (t.two[0][1] + t.two[1][1] + t.lamps) / 220;
      return t.two[0][1] > t.two[1][1] && I < fuse && I > over && Number.isInteger(I * 10);
    },
  );
  const P = v.two[0][1] + v.two[1][1] + v.lamps;
  const I = P / 220;
  const E = (P * v.h) / 1000;
  const C: Step[] = [
    {
      kind: "choice", marks: 1, ask: "(C) Fuses come in 1 A, 2 A, 3 A, 5 A and 10 A. Which one should be used, and what will it do if a 2,200 W geyser is switched on as well? First choose the fuse.", hint: "It must let the normal current through, and melt when there is more than it should carry.",
      options: [
        yes(`${fuse} A`, `The line carries ${n(I)} A, so the fuse needs a rating just above that.`),
        no(`${over} A`, `It would melt as soon as everything was on, because the current is ${n(I)} A.`),
        fuse === 10 ? no("3 A", `It would melt at once. The current is ${n(I)} A.`) : no("10 A", `It would let 10 A through before it melted. The line needs only ${n(I)} A, so choose the rating just above that.`),
        no("No fuse, only a thick copper wire", "A thick wire never melts, so nothing would stop a dangerous current."),
      ],
      ink: [`(C)  A ${fuse} A fuse. Its rating is just above ${n(I)} A.`],
    },
    num(1, "I", I + 10, "Now the geyser is on too. What current would flow in the line?", [`With the geyser:  I = ${n(I)} + 2,200/220 = ${n(I + 10)} A`, "The fuse melts and breaks the circuit, so the wires don't overheat."], { units: unit(OHM[2], OHM), hint: "Find the geyser's own current with I = P/V, and add it.", mistakes: [{ value: "10", say: "That's the geyser alone. The other things are still on." }] }),
  ];
  const D: Step[] = [
    num(1, "E", E, `(D) Everything runs for ${v.h} hours. Find the energy used and the cost at ₹${v.rate} a unit. First the energy, in kilowatt hours.`, [`(D)  E = P × t = ${n(P / 1000)} kW × ${v.h} h = ${n(E)} kWh`], { unit: "kWh", hint: "Change the watts into kilowatts, then multiply by the hours.", mistakes: [{ value: String(P * v.h), say: "That's in watt hours. Divide by 1000." }] }),
    num(1, "cost", Number((E * v.rate).toFixed(4)), `What does it cost at ₹${v.rate} a unit?`, [`Cost = ${n(E)} × ${v.rate} = ₹${rupees(E * v.rate)}`], { unit: "rupees", hint: "One unit is one kilowatt hour." }),
  ];
  return {
    id: "case", ref: "11.6 to 11.8",
    ask: `Case study. In one room ${v.two[0][0]} of ${n(v.two[0][1])} W, ${v.two[1][0]} of ${n(v.two[1][1])} W and some lamps of ${v.lamps} W in all are joined to a 220 V line. A fuse protects the line.`,
    steps: [
      {
        kind: "choice", marks: 1, ask: "(A) How are they joined to the line, and why?", hint: "What happens to the lamps when somebody switches off the biggest appliance?",
        options: [
          yes("In parallel, so that each gets 220 V and works by itself", "Every branch gets the full voltage, and switching one off leaves the rest on."),
          no("In series, so that the same current passes through all of them", "Then they would share the 220 V, and switching one off would stop all of them."),
          no("In series, so that the fuse can protect them", "The fuse is in series with the line. The appliances are in parallel with each other."),
          no("In parallel, so that the total resistance is larger", "In parallel the total resistance gets smaller."),
        ],
        ink: ["(A)  In parallel. Each gets the full 220 V, and one can be switched off without the others."],
      },
      num(1, "I", I, "(B) Everything is on. What current flows in the line?", [`(B)  Total power = ${n(v.two[0][1])} + ${n(v.two[1][1])} + ${v.lamps} = ${n(P)} W`, `I = P/V = ${n(P)}/220 = ${n(I)} A`], { units: unit(OHM[2], OHM), hint: "Add up the powers. Then use I = P/V." }),
      ...(bill ? D : C),
    ],
  };
}

// ---------------------------------------------------------------- one mark

const REASONS: Question[] = [
  assertion("A voltmeter is connected in parallel across a resistor.", "A voltmeter measures the potential difference between two points.", 0, "It has to be joined to the two points it compares, so R explains A.", "11.2", "ar-voltmeter"),
  assertion("In a series circuit, the current is smaller after each resistor.", "In a series circuit, the potential difference is shared between the resistors.", 3, "A is false: the current is the same everywhere in a series circuit. What gets shared is the potential difference, so R is true.", "11.6.1", "ar-series"),
  assertion("Tungsten is used for the filament of a bulb.", "Copper has a low resistivity.", 1, "Both are true. But tungsten is chosen for its high melting point, and R says nothing about that.", "11.7.1", "ar-tungsten"),
  assertion("If the current in a resistor is doubled, the heat produced in the same time becomes four times as much.", "The heat produced is directly proportional to the current.", 2, "H = I²Rt, so doubling I gives four times the heat: A is true. The heat is proportional to the square of the current, so R is false.", "11.7", "ar-heat"),
  assertion("Adding one more resistor in parallel makes the total resistance smaller.", "Each new branch gives the current another path.", 0, "More paths let more current through at the same voltage. That means less resistance.", "11.6.2", "ar-branch"),
];

const choose = (id: string, ref: string, ask: string, options: Option[], ink: string[], hint?: string): Question => ({ id, ref, ask, steps: [{ kind: "choice", marks: 1, ask: "Choose one.", hint, options, ink }] });
const ONES: ((r: R) => Question)[] = [
  (r) => {
    const v = until(r, () => ({ V: pick(r, [110, 220, 250]), I: pick(r, [2, 3, 4, 5, 6, 8]) }), (t) => t.V * t.I >= 400);
    const P = v.V * v.I;
    return choose("mc-draws", "11.8", `An appliance is marked ${n(P)} W, ${v.V} V. What current does it draw?`, [
      yes(`${v.I} A`, "P = VI, so I = P/V."),
      no(`${v.I / 10} A`, "The decimal point has slipped. Multiply back: V × I must give the power."),
      no(`${v.I * 10} A`, "The decimal point has slipped. Multiply back: V × I must give the power."),
      no(`${n(Number((v.V / P).toFixed(2)))} A`, "That's V ÷ P. It is P ÷ V."),
    ], [`I = P/V = ${n(P)}/${v.V} = ${v.I} A`], "Use P = VI.");
  },
  (r) => {
    const R = until(r, () => int(r, 2, 10) * 6, () => true);
    return choose("mc-least", "11.6", `You have three resistors of ${R} Ω each. What is the smallest resistance you can make with all three?`, [
      yes(`${R / 3} Ω`, "All three in parallel: 1/R + 1/R + 1/R = 3/R, turned over."),
      no(`${R * 3} Ω`, "That's the largest: all three in series."),
      no(`${(R * 2) / 3} Ω`, "That's two in series, with the third in parallel. You can go lower."),
      no(`${(R * 3) / 2} Ω`, "That's two in parallel, with the third in series."),
    ], [`All in parallel: 1/Rp = 3/${R}, so Rp = ${R / 3} Ω`]);
  },
  () => choose("mc-unit", "11.8", "Which of these is not an expression for electric power?", [
    yes("IR²", "Check it against P = I²R. Here the wrong letter is squared."),
    no("I²R", "P = VI, and V = IR, so P = I²R. This one is right."),
    no("V²/R", "P = VI, and I = V/R, so P = V²/R. This one is right."),
    no("VI", "This is where the others come from."),
  ], ["IR² is not power. P = VI = I²R = V²/R"]),
  (r) => {
    const v = until(r, () => ({ p: pick(r, [40, 60, 100, 200, 400, 800, 1000]) }), () => true);
    return choose("mc-half", "11.8", `A lamp is marked ${v.p} W, 220 V. What power does it use on 110 V, if its resistance stays the same?`, [
      yes(`${v.p / 4} W`, "P = V²/R. Half the voltage gives a quarter of the power."),
      no(`${v.p / 2} W`, "The voltage is squared in P = V²/R, so halving it does more than halve the power."),
      no(`${v.p} W`, "That's only at 220 V."),
      no(`${v.p * 2} W`, "Less voltage can't give more power here."),
    ], [`P = V²/R, and V is halved, so P becomes ${v.p}/4 = ${v.p / 4} W`], "Use P = V²/R, because R is what stays the same.");
  },
  (r) => {
    const k = pick(r, [2, 3]);
    return choose("mc-thick", "11.5", `A copper wire is replaced by another copper wire of the same length, with ${k === 2 ? "twice" : "three times"} the diameter. What happens to the resistance?`, [
      yes(`It becomes 1/${k * k}`, `${k} times the diameter gives ${k * k} times the area, and R goes down as the area goes up.`),
      no(`It becomes 1/${k}`, "The area depends on the square of the diameter."),
      no(`It becomes ${k * k} times as big`, "A thicker wire has less resistance."),
      no("It stays the same", "The metal and the length are the same, but the thickness has changed."),
    ], [`Area becomes ${k}² = ${k * k} times, so R becomes 1/${k * k}`]);
  },
  () => choose("mc-slope", "11.4", "On a V–I graph with V up the side, what does the slope of the line tell you?", [
    yes("The resistance", "The slope is V ÷ I, and that's R."),
    no("The power", "Power is V × I, not V ÷ I."),
    no("The charge", "Charge is I × t, and there's no time on this graph."),
    no("The resistivity", "For that you would also need the length and the area."),
  ], ["Slope = V/I = R"]),
];
const MIXED = takeTurns(ONES, REASONS.map((q) => () => q));
const oneQ = (r: R, k: number) => MIXED[k % MIXED.length](r);

// ---------------------------------------------------------------- the topics

const ASKED: Partial<Record<keyof typeof SCIENCE_LESSONS, string>> = { one: "Q31", apply: "Q34", figure: "Q37" };
const topic = (id: keyof typeof SCIENCE_LESSONS, marks: number, title: string, about: string, from: Question[] | Topic["make"], forms?: number): Topic => ({
  id, marks, title, about, forms, asked: ASKED[id], lesson: SCIENCE_LESSONS[id],
  ...(Array.isArray(from) ? { make: (_r: R, k: number) => from[k % from.length], count: from.length } : { make: from }),
});

export const SCIENCE: Topic[] = [
  topic("define", 2, "Define and state", "Ohm's law, one volt, one ohm, resistivity. The marks are for exact words.", DEFINE),
  topic("apply", 2, "State it, then use it", "Two parts of one mark: a law or a definition, then what follows from it.", APPLY),
  topic("why", 2, "Give reasons", "Why parallel, why tungsten, why a fuse. One reason for each mark.", WHY),
  topic("derive", 3, "Derivations", "Series, parallel and H = I²Rt, line by line.", DERIVE),
  topic("charge", 2, "Charge and work", "Q = It and W = VQ, with the time in seconds.", chargeQ),
  topic("figure", 3, "Read a circuit from its figure", "Find what is in series and what is in parallel, then the current and a voltage.", figureQ),
  topic("combo", 3, "Resistors joined both ways", "The same kind of circuit, described in words.", comboQ),
  topic("wire", 3, "Length, thickness and material", "R = ρl/A, and what happens when a wire is stretched.", wireQ),
  topic("heat", 3, "Heat in a coil", "Ohm's law first, then H = I²Rt.", heatQ),
  topic("power", 3, "Power and the bill", "Watts, kilowatt hours and rupees.", powerQ),
  topic("draw", 3, "Circuit diagrams", "Draw the circuit in symbols, from a sentence.", DRAW),
  topic("vi", 3, "The V–I graph", "Plot the readings, then read the resistance off the line.", viQ),
  topic("case", 4, "Case study", "A room full of appliances, and three parts: 1, 1 and 2 marks.", caseQ, 3),
  topic("one", 1, "One-mark questions", "Multiple choice, and assertion and reason.", oneQ, MIXED.length),
];
