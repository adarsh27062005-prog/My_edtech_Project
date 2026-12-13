import { drawn } from "../workshop/drawing";
import { FIGURE_LESSON } from "./circuits";
import type { Lesson } from "./types";

/** The worked example taught before each kind of question. Its numbers never come up in practice. */
const lessons = {
  define: {
    ask: "Define potential difference between two points. (2 marks)",
    steps: [
      { say: "A definition has no spare words. Say what it is first. Here it is an amount of work, so start with the work.", ink: ["The potential difference between two points is the work done"], marks: 1 },
      { say: "Now the condition. A marker looks for this half, and many students leave it out. The work is for one unit of charge.", ink: ["to move a unit charge from one point to the other."], marks: 1 },
      { say: "Add the formula and say what its letters mean. It takes a second, and it can save a mark if your words went wrong.", ink: ["V = W/Q, where W is the work done and Q is the charge."] },
    ],
    keep: "Every definition here has two halves. One volt: one joule, and one coulomb. One ohm: one volt, and one ampere. Ohm's law: V is proportional to I, and the temperature stays the same.",
  },
  apply: {
    ask: "I. Define electric current.  II. The same charge now passes in half the time. What happens to the current?",
    steps: [
      { say: "Each part has one mark. Part I is a definition, so one exact sentence and the formula are enough.", ink: ["I.  Electric current is the rate of flow of electric charge. I = Q/t."], marks: 1 },
      { say: "Part II is there to see if you understand what you wrote. Look at your own formula: Q stays the same and t becomes half. Say what happens, then “because”.", ink: ["II.  The current is doubled, because I = Q/t and the time is half."], marks: 1 },
    ],
    keep: "Part II always comes out of part I. Look at the formula, find what changes, and find what stays the same.",
  },
  why: {
    ask: "Why are bulbs filled with nitrogen and argon? (2 marks)",
    steps: [
      { say: "Two marks, so the marker wants two things: the property, and what it does. First the property.", ink: ["Nitrogen and argon are gases that do not react easily."], marks: 1 },
      { say: "Then finish the thought with “so”. What does this property do for the bulb?", ink: ["So the hot filament does not burn away, and it lasts longer."], marks: 1 },
    ],
    keep: "Property, then “so”. If an answer has no “so” or “because” in it, it usually gets one mark out of two.",
  },
  derive: {
    ask: "Show that P = I²R and P = V²/R. (3 marks)",
    steps: [
      { say: "Every proof in this chapter goes the same way: say what you know, use Ohm's law, put one into the other. Begin with the definition, and say what the letters mean.", ink: ["Power is P = VI, where V is the potential difference and I is the current."], marks: 1 },
      { say: "You want V to disappear. Ohm's law gives you V in terms of I and R, so name the law and put it in.", ink: ["By Ohm's law V = IR, so P = (IR)I = I²R."], marks: 1 },
      { say: "Now make I disappear, in the same way.", ink: ["Also I = V/R, so P = V(V/R) = V²/R."], marks: 1 },
    ],
    keep: "Start from a definition. Write “by Ohm's law” where you use it. End on the formula the question asked for.",
  },
  charge: {
    ask: "A current of 0.4 A flows for 3 minutes from a 2 V cell. Find the charge and the work done.",
    steps: [
      { say: "The formulas want seconds. Change the minutes on a line of its own, so the marker can see it.", ink: ["t = 3 × 60 = 180 s"] },
      { say: "Formula, numbers, answer, unit. Write all four.", ink: ["Q = It = 0.4 × 180 = 72 C"], marks: 1 },
      { say: "One volt is one joule for each coulomb. So 2 volts is 2 joules for each of the 72 coulombs.", ink: ["W = VQ = 2 × 72 = 144 J"], marks: 1 },
    ],
    keep: "Seconds, always. Charge is in coulombs (C), and work is in joules (J).",
  },
  figure: FIGURE_LESSON,
  combo: {
    ask: "A 2 Ω resistor is in series with a 3 Ω and a 6 Ω resistor, which are in parallel with each other. The battery gives 8 V. Find the total resistance, the current from the battery, and the current in the 3 Ω resistor.",
    steps: [
      { say: "Find the part that is simplest: the pair. Work from the inside out.", ink: ["1/Rp = 1/3 + 1/6 = 3/6, so Rp = 2 Ω"], marks: 0.5 },
      { say: "The pair is now one resistor of 2 Ω. It stands in series with the other, so add.", ink: ["R = 2 + 2 = 4 Ω"], marks: 1 },
      { say: "Ohm's law for the whole circuit uses the whole voltage and the whole resistance.", ink: ["I = V/R = 8/4 = 2 A"], marks: 0.5 },
      { say: "For the current in one branch, you need the voltage across that branch. It isn't 8 V, because the first resistor takes a share.", ink: ["p.d. across the pair = 2 × 2 = 4 V", "Current in 3 Ω = 4/3 = 1.33 A"], marks: 1 },
    ],
    keep: "Inside out for the resistance, then back in for the currents. Both branches of a pair have the same voltage.",
  },
  wire: {
    ask: "A wire of 3 Ω is folded in half, so its length is half and its area is double. What is its resistance now?",
    steps: [
      { say: "Write the formula before anything else. It tells you what matters: length on top, area underneath.", ink: ["R = ρl/A"] },
      { say: "It's the same metal, so ρ stays as it is. See what happened to l and to A.", ink: ["New length = l/2,  new area = 2A"], marks: 1 },
      { say: "Put both changes into the formula. Half of the length halves R, and double the area halves it again.", ink: ["New R = ρ(l/2)/(2A) = ¼ × ρl/A"], marks: 1 },
      { say: "Now use the number you were given.", ink: ["New R = ¼ × 3 = 0.75 Ω"], marks: 1 },
    ],
    keep: "If a wire is stretched, its volume stays the same. So twice as long also means half as thick, and the resistance becomes four times as much. For areas, 1 mm² = 10⁻⁶ m².",
  },
  heat: {
    ask: "A 25 Ω coil is connected to 100 V. Find the current, and the heat produced in 1 minute 10 seconds.",
    steps: [
      { say: "You have V and R, and the heat formula needs I. So Ohm's law comes first.", ink: ["I = V/R = 100/25 = 4 A"], marks: 1 },
      { say: "Time in seconds, on a line of its own.", ink: ["t = 60 + 10 = 70 s"] },
      { say: "Square only the current: 4 × 4 = 16.", ink: ["H = I²Rt = 4² × 25 × 70", "H = 16 × 25 × 70 = 28,000 J"], marks: 2 },
    ],
    keep: "H = I²Rt. Only I is squared, t is in seconds, and the answer is in joules.",
  },
  power: {
    ask: "A 550 W pump runs on 220 V for 4 hours a day. Find the current, the energy used in 5 days, and the cost at ₹6 a unit.",
    steps: [
      { say: "Power and voltage give you the current.", ink: ["P = VI, so I = P/V = 550/220 = 2.5 A"], marks: 1 },
      { say: "Electricity bills count kilowatt hours. Change watts to kilowatts, count all the hours, and multiply.", ink: ["P = 550 W = 0.55 kW", "E = 0.55 × (4 × 5) = 11 kWh"], marks: 1 },
      { say: "One unit is one kilowatt hour.", ink: ["Cost = 11 × 6 = ₹66"], marks: 1 },
    ],
    keep: "Kilowatts × hours = units. If you need joules instead, 1 kWh = 3.6 × 10⁶ J.",
  },
  draw: {
    ask: "Draw a circuit with a cell, a key, an ammeter and two bulbs in series. (3 marks)",
    steps: [
      { say: "Read the sentence and list what it asks for: one cell, one key, one ammeter, two bulbs. Count them again when you have finished.", ink: ["1 cell, 1 key, 1 ammeter, 2 bulbs"] },
      { say: "Draw one loop with a ruler and place the symbols along it. The bulbs are in series, so they stand one after another on the same path.", draw: { size: { cols: 4, rows: 2 }, board: drawn({ "h:0:0": "bulb", "h:1:0": "bulb", "h:2:0": "wire", "v:0:0": "wire", "v:3:0": "wire", "h:0:1": "cell", "h:1:1": "key", "h:2:1": "ammeter" }) }, marks: 3 },
      { say: "Trace it with your finger from one side of the cell back to the other. No gaps, and the ammeter in the main path." },
    ],
    keep: "Loop first. Branches next. A voltmeter always goes on last, across the thing it measures.",
  },
  vi: {
    ask: "A wire gives these readings: 0.5 A at 2 V, and 1.5 A at 6 V. Plot V against I, and find the resistance.",
    steps: [
      { say: "Current goes along the bottom, and potential difference up the side. Write the name and the unit on both axes.", ink: ["x-axis: I in ampere.  y-axis: V in volt."], marks: 1 },
      {
        say: "Mark the points and draw one straight line through them. With no voltage there is no current, so the line goes through the origin.",
        marks: 1,
        graph: { x: [0, 2], y: [0, 8], xName: "I (A)", yName: "V (V)", xStep: 0.5, yStep: 1, lines: [{ label: "wire", given: true, points: [{ x: 0, y: 0 }, { x: 0.5, y: 2 }, { x: 1.5, y: 6 }] }] },
      },
      { say: "V is proportional to I, so the wire obeys Ohm's law. The slope of the line is V ÷ I, and that's the resistance. Any point on the line gives the same answer.", ink: ["R = V/I = 6/1.5 = 4 Ω"], marks: 1 },
    ],
    keep: "With V up the side, a steeper line means more resistance. Look at the axes first: some papers turn them round, and then a steeper line means less.",
  },
  case: {
    ask: "Case study. A 1,100 W heater and a 110 W fan are joined to a 220 V line with a fuse.",
    show: ["(A) How are they joined, and why? (1)", "(B) What is the total current? (1)", "(C) Which fuse, 5 A or 10 A? Give the reason. (2)", "OR (D) What do 2 hours cost at ₹5 a unit? (2)"],
    steps: [
      { say: "Answer A and B, and then C or D. Never both: the second one earns nothing. At home everything is in parallel, and the reason matters as much as the word.", ink: ["(A)  In parallel, so that each gets 220 V and can be switched off by itself."], marks: 1 },
      { say: "The powers add up. Then I = P/V gives the whole current in one step.", ink: ["(B)  P = 1100 + 110 = 1210 W", "I = P/V = 1210/220 = 5.5 A"], marks: 1 },
      { say: "Say you choose C. Two marks need two points, so name the fuse and then give the reason with a number in it.", ink: ["(C)  The 10 A fuse.", "The normal current is 5.5 A. A 5 A fuse would melt every time, and a 10 A fuse melts only when something is wrong."], marks: 2 },
      { say: "If you choose D instead, it is kilowatts times hours, then the price. Here it is, so that you have seen both: E = 1.21 × 2 = 2.42 kWh, and 2.42 × 5 = ₹12.10." },
    ],
    keep: "The parts use each other: the current from (B) chooses the fuse in (C). So check (B) twice, and read both choices before you pick one.",
  },
  one: {
    ask: "Assertion and reason. Which option is right?",
    show: ["A: A fuse is connected in series with the line.", "R: The fuse must carry the whole current, so that it melts when the current is too large."],
    steps: [
      { say: "Cover R and judge A by itself. A fuse does stand in series.", ink: ["A is true."] },
      { say: "Now cover A and judge R. It carries the whole current and melts if that gets too large.", ink: ["R is true."] },
      { say: "Put “because” between them: it is in series because it must carry the whole current. That makes sense, so R explains A.", ink: ["(A) Both A and R are true, and R is the correct explanation of A."], marks: 1 },
    ],
    keep: "Judge A, judge R, then try “because”. In this chapter, most false statements mix up current with potential difference.",
  },
} satisfies Record<string, Lesson>;

export const SCIENCE_LESSONS: Record<keyof typeof lessons, Lesson> = lessons;
