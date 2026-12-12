/** Stall 6. NCERT 11.7, 11.7.1, 11.8: heat and power. Facts E15, E16, E18, E11. 220 V is only ever planned, never wired. */
import type { Board } from "../circuit";
import type { Stall } from "../types";
import { ammeter, battery, coil, key, wire } from "./parts";

/** A coil and its cord in one path: the same 2 A through both. */
const heater: Board = {
  "v:0:0": wire(),
  "h:0:0": { kind: "resistor", name: "cord", ohms: 1, fixed: true, label: "cord, 1 Ω", look: { long: 1, thick: 2, metal: "copper" } },
  "h:1:0": { ...coil(5, "heater coil"), label: "coil, 5 Ω" },
  "h:2:0": wire(),
  "v:3:0": wire(),
  "h:0:1": key(),
  "h:1:1": battery(12),
  "h:2:1": ammeter(true, 3),
};

export const jalebi: Stall = {
  id: "jalebi",
  name: "The jalebi stove",
  blurb: "The batter is ready, the oil is cold, and the coil of the stove has snapped in two.",
  teaches: "11.7, 11.8",
  beats: [
    {
      kind: "say",
      lines: [
        { who: "halwai", text: "Look at this oil. Not one bubble. Cold as a river! Eleven o'clock is jalebi time. People walk here from the next town!" },
        { who: "bua", text: "The coil has snapped. We'll make him a new one. But it has to be the right coil. Too weak, and he serves warm dough." },
        { who: "pinky", text: "Bua, I always wondered. The stove's coil goes red hot. But the same electricity comes down its cord, and the cord stays cool. How does the cord get away with it?" },
        { who: "bua", text: "That question is worth more than Babu's whole van. Sit, both of you. This one we try on 12 volts." },
      ],
    },
    {
      kind: "lesson",
      id: "l-heat",
      title: "Lesson: where the heat comes from",
      size: { cols: 4, rows: 2 },
      board: heater,
      steps: [
        { say: "A coil and its cord, in one single path. Watch their colours.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
        { say: "2 amperes go through both. It's one path, so it has to be the same. But only the coil glows.", point: ["h:1:0"] },
        { say: "Pushing charge through a resistance costs energy, and all of it turns into heat. You know the energy already: volts times charge. And charge is current times time.", write: "H = V × I × t" },
        { say: "V is I times R. Put that in, and you get the rule named after Mr Joule.", write: "H = I × I × R × t = I²Rt" },
        { say: "So for the coil: 2 amperes, 5 ohms, 10 seconds.", write: "coil: 2 × 2 × 5 × 10 = 200 J" },
        { say: "And the cord: the same 2 amperes, but only 1 ohm. A real cord has far less than that.", write: "cord: 2 × 2 × 1 × 10 = 40 J" },
        { say: "Look at the rule once more. The current is in there twice. Double the current, and you get four times the heat." },
      ],
      rule: "H = I²Rt. Same current, bigger resistance: more heat. Double the current: four times the heat.",
    },
    {
      kind: "choice",
      id: "cord",
      prompt: "So answer Pinky. Why does the coil glow, while the cord stays cool?",
      remember: "H = I²Rt. Coil and cord are in one path.",
      options: [
        { text: "More current flows in the coil than in the cord", reply: "They're in series, one path. The ammeter said 2 A for both. So what else in I²Rt can be different?" },
        { text: "The coil has a much bigger resistance, so the same current makes much more heat in it", right: true, reply: "That's it. Same I, same t, very different R. The cord is copper, with almost no resistance, so almost no heat." },
        { text: "The cord is covered, so you can't see it glowing", reply: "The cover is there to keep the charge in. It isn't hiding a glow: the cord really does stay cool. So what is different about the coil?" },
      ],
      hints: ["H = I²Rt. Which of I, R and t are the same for both?", "The current is the same, and so is the time. Only R is left, and the coil has far more of it."],
      show: ["Coil and cord are in series, so the same current goes through both.", "They're on for the same time.", "So the heat depends only on R. The coil's R is large and the cord's is tiny."],
    },
    {
      kind: "choice",
      id: "double-current",
      prompt: "Halwai asks: “What if I push twice the current through the same coil?” How much heat would it make each second?",
      remember: "H = I²Rt. The current counts twice.",
      options: [
        { text: "Twice as much", reply: "It would, if I were in the rule only once. But it's I × I. Double both of them." },
        { text: "Four times as much", right: true, reply: "Yes. 2 × 2 is 4. That's why too much current is so dangerous: the heat runs away faster than the current does." },
        { text: "The same, because it's the same coil", reply: "The coil hasn't changed, but the current has. And H = I²Rt has the current in it twice." },
      ],
      hints: ["Try it with small numbers: 1 A and then 2 A, through 1 Ω.", "1 × 1 is 1. 2 × 2 is 4."],
      show: ["Keep R and t the same.", "With `1 A`: I × I is `1 × 1 = 1`.", "With `2 A`: I × I is `2 × 2 = 4`.", "Twice the current made four times the heat."],
    },
    {
      kind: "say",
      lines: [
        { who: "halwai", text: "Wait, I have the old plate from the stove. It says 220 volts, 880 W. What is W? Weight?" },
        { who: "bua", text: "Watts, Motilal. It's how fast your stove turns electricity into heat." },
      ],
    },
    {
      kind: "lesson",
      id: "l-power",
      title: "Lesson: power",
      steps: [
        { say: "Power means energy each second. One joule every second is one watt. Take H = VIt, and look at just one second.", write: "P = V × I" },
        { say: "A lamp on 12 volts that takes 2 amperes uses 24 watts.", write: "P = 12 × 2 = 24 W" },
        { say: "Use Ohm's law and you can write the same thing in two more ways. If you know the current and the resistance:", write: "P = I²R" },
        { say: "And if you know the volts and the resistance:", write: "P = V²/R" },
        { say: "Check them. That lamp is 12 divided by 2, so 6 ohms. Both ways give 24 again.", write: "2 × 2 × 6 = 12 × 12 ÷ 6 = 24 W" },
        { say: "You can go backwards too. If a plate tells you the watts and the volts, divide, and you have the current.", write: "I = P ÷ V = 24 ÷ 12 = 2 A" },
        { say: "Big things are counted in kilowatts. One kilowatt is a thousand watts.", write: "1 kW = 1000 W" },
      ],
      rule: "Power is energy each second: P = V × I. Also P = I²R, and P = V²/R.",
    },
    {
      kind: "number",
      id: "plate",
      done: "4 amperes, and a coil of 55 ohms. The plate told you everything. You only had to know how to ask it.",
      prompt: "The stove's plate says 220 V, 880 W. What current does it take, and what must its coil's resistance be?",
      remember: "I = P ÷ V. Then R = V ÷ I.",
      fields: [
        {
          label: "Current",
          value: 4,
          unit: "A",
          mistakes: [
            { value: 0.25, say: "That's 220 ÷ 880. Put the power on top: I = P/V." },
            { value: 193600, say: "You multiplied. P = V × I, so to get I you divide." },
          ],
        },
        {
          label: "Resistance",
          value: 55,
          unit: "Ω",
          mistakes: [
            { value: 880, say: "That's the power, 220 × 4. Resistance is volts divided by amperes." },
            { value: 220, say: "220 is the volts. Divide them by the current." },
            { value: 0.01818, say: "That's current over volts. Put the volts on top." },
          ],
        },
      ],
      wrong: "First the current: 880 watts divided by 220 volts. Then Ohm's law: volts divided by that current.",
      working: ["I = P/V = 880 ÷ 220 = 4 A", "R = V/I = 220 ÷ 4 = 55 Ω"],
      hints: ["P = V × I. You know P and V, so divide to get I.", "880 ÷ 220 gives the current. Then R = 220 ÷ that current."],
      show: ["P = V × I, so the current is P ÷ V: `880 ÷ 220 = 4 A`.", "Ohm's law: R is V ÷ I: `220 ÷ 4 = 55 Ω`.", "Check with V²/R: `220 × 220 ÷ 55 = 880 W`."],
    },
    {
      kind: "wire",
      id: "stove-coil",
      prompt: "Plan the new coil on paper. The stove runs on 220 V and needs 55 Ω. Choose the metal and the length.",
      remember: "R goes up with the length, and it depends on the metal. A heater wants an alloy.",
      volts: 220,
      base: 1,
      goal: 55,
      dials: [
        {
          id: "metal",
          label: "Metal, all equally thin",
          start: 0,
          options: [
            { text: "Copper: 0.08 Ω for each metre", times: 0.08, metal: "copper" },
            { text: "Iron: 0.5 Ω for each metre", times: 0.5, metal: "iron" },
            { text: "Nichrome: 5 Ω for each metre", times: 5, metal: "nichrome" },
          ],
        },
        {
          id: "long",
          label: "Length of wire in the coil",
          start: 0,
          options: [
            { text: "5 m", times: 5 },
            { text: "11 m", times: 11 },
            { text: "22 m", times: 22 },
          ],
        },
      ],
      replies: [
        { pick: [2, 0], say: "25 Ω. On 220 V that's 8.8 A and almost 2000 W. It would burn the jalebis, and maybe the tent. Make the coil longer." },
        { pick: [2, 2], say: "110 Ω. Twice what you need, so half the current and half the power. Warm dough. Make it shorter." },
        { pick: [1, 2], say: "11 Ω. Still far too little, and red-hot iron burns away in air. A heater wants an alloy." },
      ],
      hints: ["You need 55 Ω in a coil that fits inside a stove. Which metal gives many ohms in a short wire?", "Nichrome gives 5 Ω for each metre. How many metres make 55?"],
      show: ["Copper would need hundreds of metres, and iron burns away when it's red hot.", "Nichrome is an alloy: high resistivity, and it doesn't burn easily.", "It gives 5 Ω for each metre, so you need `55 ÷ 5 = 11` metres."],
      done: "11 metres of nichrome: 55 ohms, 4 amperes, 880 watts. I'll wind it myself, with my good hand.",
      answer: [2, 1],
    },
    {
      kind: "number",
      id: "heat",
      done: "26400 joules in half a minute. That's what makes the oil sing.",
      prompt: "With 4 A through the 55 Ω coil, how much heat does the stove make in 30 seconds?",
      remember: "H = I²Rt. Or power × time.",
      fields: [
        {
          label: "Heat",
          value: 26400,
          unit: "J",
          mistakes: [
            { value: 6600, say: "You used the current only once. It's I²: 4 × 4." },
            { value: 880, say: "That's the heat in one second. He wants 30 of them." },
            { value: 13200, say: "That's 4 × 2 × 55 × 30. I² means 4 × 4, and not 4 × 2." },
            { value: 440, say: "That looks like one second and half the power. Use I²Rt with I = 4." },
          ],
        },
      ],
      wrong: "Use H = I²Rt: 4 × 4, times 55, times 30.",
      working: ["H = I²Rt = 4 × 4 × 55 × 30 = 26400 J", "Or power × time: 880 × 30 = 26400 J"],
      hints: ["H = I²Rt. What is 4 × 4?", "16 × 55 is 880 joules each second. Now take 30 seconds."],
      show: ["I² is `4 × 4 = 16`.", "Times the resistance: `16 × 55 = 880`. That's the heat each second, 880 W.", "Times 30 seconds: `880 × 30 = 26400 J`."],
    },
    {
      kind: "lesson",
      id: "l-filament",
      title: "Lesson: heat that turns into light",
      steps: [
        { say: "A lamp is a heater too. Its thread, the filament, gets so hot that it shines. So it must hold on to its heat, and it must not melt." },
        { say: "That's why it's tungsten. Tungsten melts only at 3380 degrees.", write: "tungsten melts at 3380 °C" },
        { say: "But anything that hot would burn away in air. So the air is taken out, and the bulb is filled with lazy gases that don't react: nitrogen and argon.", write: "inside the bulb: nitrogen, argon" },
        { say: "And even so, most of the energy a filament lamp uses comes out as heat. Only a small part is light. Never touch one that's been on." },
      ],
      rule: "Filament: tungsten, so it won't melt. Nitrogen and argon inside, so it won't burn. Most of its energy still becomes heat.",
    },
    {
      kind: "choice",
      id: "gas",
      prompt: "Why are bulbs filled with nitrogen and argon, and not with ordinary air?",
      remember: "a white-hot filament would burn away in air.",
      options: [
        { text: "They don't react with the hot filament, so it lasts longer", right: true, reply: "Right. They're inactive gases. The filament can be white hot for months and not burn away." },
        { text: "They glow when current passes, and that makes the light", reply: "In a filament lamp the light comes from the hot tungsten thread. The gas is only there to protect it." },
        { text: "They carry the current across the bulb", reply: "The current goes through the filament itself. What would ordinary air do to something that hot?" },
      ],
      hints: ["What happens to very hot metal in air?", "It burns. Nitrogen and argon are inactive: they leave the metal alone."],
      show: ["The filament is far hotter than a fire.", "In air it would burn away in a moment.", "Nitrogen and argon don't react with it, so it lasts."],
    },
    {
      kind: "say",
      lines: [
        { who: "narration", text: "Bua signs the plan, checks the new coil twice, and nods at the main switch. For a few seconds nothing happens. Then the coil turns from grey to cherry red, and the oil begins to whisper." },
        { who: "halwai", text: "Listen to that! That's the best song at this mela! First plate for the apprentice!" },
        { who: "pinky", text: "It's after ten, and everything's working! The gate, the food, the puppets, the..." },
        { who: "narration", text: "Somewhere behind the tents, there is a small sharp snap. And every light in the mela goes out." },
        { who: "bua", text: "Ah. I was waiting for that. The main box." },
      ],
    },
  ],
};
