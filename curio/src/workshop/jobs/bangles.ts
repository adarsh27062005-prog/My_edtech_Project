/** Stall 3. NCERT 11.5: what the resistance of a wire depends on. Facts E10, E11. */
import type { Board, Part } from "../circuit";
import type { Stall } from "../types";
import { ammeter, battery, key, wire } from "./parts";

/** Bua's test wire: 1 m of thin nichrome is 6 Ω. */
const test = (long: number, thick: number): Part => ({
  kind: "resistor",
  name: "test wire",
  ohms: (6 * long) / thick,
  fixed: true,
  label: `${long} m, ${thick === 1 ? "thin" : "twice the area"}`,
  look: { long, thick, metal: "nichrome" },
});
const bench: Board = {
  "h:0:0": ammeter(true, 3),
  "h:1:0": test(1, 1),
  "h:2:0": wire(),
  "v:0:0": wire(),
  "v:3:0": wire(),
  "h:0:1": key(),
  "h:1:1": battery(6),
  "h:2:1": wire(),
};

export const bangles: Stall = {
  id: "bangles",
  name: "The bangle stall",
  blurb: "Her lamp is lit, but so dim that she can't tell red bangles from green. The lamp is fine. So what is wrong?",
  teaches: "11.5",
  beats: [
    {
      kind: "say",
      lines: [
        { who: "narration", text: "Ten thousand glass bangles, and one tired lamp. It glows like the end of a matchstick." },
        { who: "chachi", text: "Look at this, Bijli! A bride came, and I sold her brown bangles as red! Her mother is still shouting!" },
        { who: "babu", text: "Old lamp. Buy a new one from me, Chachi. Special price, only tonight." },
        { who: "bua", text: "I tested the lamp. There's nothing wrong with it. So the trouble is on the way here. Pinky, where does her wire come from?" },
        { who: "pinky", text: "From the pole, round behind all three tents, and back. It's a very thin wire. Chachi's nephew put it up." },
        { who: "chachi", text: "He saved me forty rupees on that wire!" },
        { who: "bua", text: "And he gave you a resistance as long as a train. Apprentice, sit. Let me show you what a wire does." },
      ],
    },
    {
      kind: "lesson",
      id: "l-wire",
      title: "Lesson: long wires and thick wires",
      size: { cols: 4, rows: 2 },
      board: bench,
      steps: [
        { say: "This is my test wire: one metre long, and thin. 6 volts will push on it. Let's see how much gets through.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
        { say: "1 ampere. You know how to find its resistance now: volts divided by amperes.", write: "1 m, thin: 6 ÷ 1 = 6 Ω", tap: { gap: "h:0:1", label: "Tap the key to take it out.", key: true } },
        { say: "Now the same metal, just as thin, but twice as long.", tap: { gap: "h:1:0", label: "Tap the test wire to fit the 2 m one.", swap: test(2, 1) } },
        { say: "Charge has twice as far to push through. What do you expect?", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
        { say: "Half an ampere. The current is half, so the resistance is double. Twice as long, twice the resistance.", write: "2 m, thin: 6 ÷ 0.5 = 12 Ω", tap: { gap: "h:0:1", label: "Tap the key to take it out.", key: true } },
        { say: "Back to one metre. But this one is thicker: cut it across, and the cut end has twice the area.", tap: { gap: "h:1:0", label: "Tap the test wire to fit the thicker one.", swap: test(1, 2) } },
        { say: "Same metal, same length, only wider.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
        { say: "2 amperes! A wide road lets more through. Twice the area, half the resistance.", write: "1 m, twice the area: 6 ÷ 2 = 3 Ω" },
        { say: "One trap. I said twice the area, not twice the diameter. If you double the diameter, the area becomes four times as big.", write: "diameter × 2 means area × 4" },
      ],
      rule: "Twice as long: twice the resistance. Twice the area: half the resistance.",
    },
    {
      kind: "number",
      id: "half-double",
      done: "5 ohms. Half the length halved it, and twice the area halved it again.",
      prompt: "One of Bua's wires is 20 Ω. A second wire is the same metal, but half as long and with twice the area. What is its resistance?",
      remember: "twice as long, twice the resistance. Twice the area, half the resistance.",
      fields: [
        {
          label: "Resistance",
          value: 5,
          unit: "Ω",
          mistakes: [
            { value: 10, say: "That's one change. There are two: it's shorter, and it's thicker. Each one halves the resistance." },
            { value: 20, say: "They don't cancel out. Shorter makes the resistance smaller, and so does thicker." },
            { value: 80, say: "You went up both times. A shorter wire holds charge back less, and so does a thicker one." },
            { value: 40, say: "That's double. Which of these two changes could make the resistance bigger?" },
          ],
        },
      ],
      wrong: "Take one change at a time. First make it half as long. Then give it twice the area.",
      working: ["Half the length: 20 ÷ 2 = 10 Ω", "Twice the area: 10 ÷ 2 = 5 Ω"],
      hints: ["Do it in two steps. What does half the length do to 20 Ω?", "Half the length gives 10 Ω. Twice the area halves it once more."],
      show: ["Half as long means half the resistance: `20 ÷ 2 = 10 Ω`.", "Twice the area halves it again: `10 ÷ 2 = 5 Ω`.", "So this wire is a quarter of the first one: `20 ÷ 4 = 5 Ω`."],
    },
    {
      kind: "choice",
      id: "diameter",
      prompt: "Same metal, same length, but this time the diameter is doubled. What happens to the resistance?",
      remember: "resistance goes down as the area goes up. Double the diameter, and the area is 4 times as big.",
      options: [
        { text: "It becomes half", reply: "That would be twice the area. Twice the diameter makes a circle twice as wide and twice as tall. How many times the area is that?" },
        { text: "It becomes four times as much", reply: "Four is the right number, but the wrong way. A thicker wire is a wider road. Does that hold charge back more, or less?" },
        { text: "It becomes one quarter", right: true, reply: "Yes. Twice the diameter is four times the area, so a quarter of the resistance. That one catches a lot of people." },
      ],
      hints: ["Think of the round cut end of the wire. Double its width. How much bigger is the circle?", "The area is 4 times as big. And more area means less resistance."],
      show: ["The area of a circle goes with the diameter times itself.", "Double the diameter, and the area becomes `2 × 2 = 4` times as big.", "Four times the area means the resistance is divided by 4."],
    },
    {
      kind: "say",
      lines: [
        { who: "bua", text: "Now Chachi's line. Eighty metres of thin iron wire, and it is 8 ohms. The lamp is only 4. So most of the push is spent on the road, before it ever reaches her." },
        { who: "pinky", text: "We could come straight across, between the tents. That's only half as far!" },
        { who: "bua", text: "Now you are thinking. And I have more than one drum of wire." },
      ],
    },
    {
      kind: "wire",
      id: "line",
      prompt: "Chachi's lamp needs 2 A. For that, her iron line must come down from 8 Ω to 2 Ω. Choose the wire, then put the key in.",
      remember: "half the length halves the resistance. Twice the area halves it too.",
      volts: 12,
      lamp: { kind: "bulb", name: "Chachi's lamp", tag: "lamp", ohms: 4, amps: 2, fixed: true, showOhms: true },
      base: 8,
      goal: 2,
      dials: [
        {
          id: "long",
          label: "Length",
          start: 1,
          options: [
            { text: "40 m, straight across", times: 0.5 },
            { text: "80 m, round the tents", times: 1 },
          ],
        },
        {
          id: "thick",
          label: "Area of the cut end",
          start: 1,
          options: [
            { text: "0.5 mm²", times: 2 },
            { text: "1 mm²", times: 1 },
            { text: "2 mm²", times: 0.5 },
          ],
        },
      ],
      hints: ["8 Ω has to become 2 Ω. That means halving it twice. What halves a wire's resistance?", "Halve the length once, and double the area once. Both together make it a quarter."],
      show: ["The line is 8 Ω and must be 2 Ω: that is `8 ÷ 4 = 2`, a quarter.", "Go straight across: half the length, so `8 ÷ 2 = 4 Ω`.", "Use the 2 mm² wire: twice the area, so `4 ÷ 2 = 2 Ω`.", "Now the whole path is `2 + 4 = 6 Ω`, and `12 ÷ 6 = 2 A`."],
      done: "There! Half the length, twice the area, a quarter of the resistance. Same lamp, same battery. It was only the road.",
      answer: [0, 2],
    },
    {
      kind: "say",
      lines: [
        { who: "chachi", text: "Red! Green! I can see them! And this one was blue all along?" },
        { who: "pinky", text: "Bua, the lines on the big poles aren't iron. Why not?" },
        { who: "bua", text: "Because length and thickness are only two parts of the story. The third part is what the wire is made of." },
      ],
    },
    {
      kind: "lesson",
      id: "l-metal",
      title: "Lesson: what the wire is made of",
      steps: [
        { say: "Take two wires of the same length and the same thickness, one copper, one iron. The iron one holds charge back six times as much. It's in the metal itself." },
        { say: "That is called resistivity. Its letter is a Greek one: ρ. We say it like row. Now all three parts go into one line.", write: "R = ρ × l ÷ A" },
        { say: "Here l is the length and A is the area. Your book prints a table of ρ for different materials. You don't have to learn it by heart.", write: "copper: ρ = 1.62 × 10⁻⁸ Ω m" },
        { say: "Iron is higher. Its unit is the ohm metre, so work in metres, and in square metres.", write: "iron: ρ = 10 × 10⁻⁸ Ω m" },
        { say: "Let's check Chachi's new line. 40 metres long. The area is 2 square millimetres, and one of those is a millionth of a square metre.", write: "2 mm² = 2 × 10⁻⁶ m²" },
        { say: "Put it all in. 2 ohms, as the bench told us.", write: "R = 10 × 10⁻⁸ × 40 ÷ (2 × 10⁻⁶) = 2 Ω" },
        { say: "Cutting a wire changes its resistance. It never changes ρ, because the metal is still the same metal. Only heat can change that: both go up or down with temperature." },
      ],
      rule: "R = ρl/A. Resistivity, ρ, belongs to the material. Length and area belong to the wire.",
    },
    {
      kind: "number",
      id: "copper-line",
      done: "0.81 ohms for 100 metres. Chachi's iron wire was 2 ohms for only 40. That's why the big lines are copper.",
      prompt: "The big line to the mela is copper: 100 m long, 2 mm² in area, ρ = 1.62 × 10⁻⁸ Ω m. What is its resistance?",
      remember: "R = ρl/A. 2 mm² is 2 × 10⁻⁶ m².",
      fields: [
        {
          label: "Resistance",
          value: 0.81,
          unit: "Ω",
          mistakes: [
            { value: 1.62, say: "Nearly. You have ρ × l, but you still have to divide by the area, and that is 2, not 1." },
            { value: 3.24, say: "You multiplied by 2. The area goes underneath: more area, less resistance." },
            { value: 0.0081, say: "Check the length. It's 100 metres, and that one looks like 1." },
            { value: 0.00000081, say: "You left the area in mm². Turn it into square metres: 2 × 10⁻⁶." },
            { value: 8.1, say: "The digits are right. Count the powers of ten again: 10⁻⁸ × 100 is 10⁻⁶." },
          ],
        },
      ],
      wrong: "Use R = ρl/A. On top: 1.62 × 10⁻⁸ × 100. Underneath: 2 × 10⁻⁶.",
      working: ["ρ × l = 1.62 × 10⁻⁸ × 100 = 1.62 × 10⁻⁶", "R = 1.62 × 10⁻⁶ ÷ (2 × 10⁻⁶) = 0.81 Ω"],
      hints: ["First do the top: 1.62 × 10⁻⁸ times 100 metres.", "The top is 1.62 × 10⁻⁶ and the bottom is 2 × 10⁻⁶. The powers of ten cancel."],
      show: ["Multiply ρ by the length: `1.62 × 10⁻⁸ × 100 = 1.62 × 10⁻⁶`.", "The area in square metres is 2 × 10⁻⁶.", "Divide. The powers of ten are the same, so they cancel: `1.62 ÷ 2 = 0.81 Ω`."],
    },
    {
      kind: "lesson",
      id: "l-jobs",
      title: "Lesson: a metal for every job",
      steps: [
        { say: "So an electrician picks the material for the job. A supply line should waste as little as possible, so it wants a very low ρ.", write: "supply lines: copper, aluminium" },
        { say: "A heater is the opposite. It wants plenty of resistance. Melt metals together and you get an alloy, and an alloy's ρ is usually higher than that of the metals in it.", write: "heater coils: an alloy, like nichrome" },
        { say: "There's a second reason for alloys. A pure metal burns away when it's red hot in air. An alloy doesn't burn so easily. That's why irons and toasters use them." },
        { say: "The thread inside a lamp has to glow white hot and still not melt. Only one metal does that job almost everywhere.", write: "lamp filaments: tungsten" },
        { say: "And some things should carry nothing at all. Rubber and glass have a ρ so enormous that we call them insulators.", write: "handles: rubber, an insulator" },
      ],
      rule: "Low ρ for lines: copper, aluminium. High ρ that won't burn for heaters: alloys. Tungsten for filaments. Rubber to keep charge out.",
    },
    {
      kind: "match",
      id: "metals",
      prompt: "Pack the trunk. Give each job its material.",
      items: ["Tungsten", "Nichrome, an alloy", "Aluminium", "Rubber"],
      slots: [
        { text: "The line along the tall poles", item: 2, why: "Low resistivity, so little is wasted on the way." },
        { text: "The coil of a toaster", item: 1, why: "High resistivity, and it doesn't burn easily when red hot." },
        { text: "The filament of a lamp", item: 0, why: "It glows white hot without melting." },
        { text: "The grip on Bua's pliers", item: 3, why: "An insulator. Charge can't get through to her hand." },
      ],
      wrong: [
        "Tungsten is special because it doesn't melt, even white hot. Which job needs that?",
        "An alloy has a high resistivity, so it gets hot, and it doesn't burn away. Where do you want heat?",
        "Aluminium has a low resistivity. It carries charge easily. Where do you want that?",
        "Rubber is an insulator. It lets almost nothing through. Where do you want that?",
      ],
      hints: ["Ask of each job: should it carry easily, get hot, glow white, or carry nothing?", "Supply lines need a low resistivity. A toaster needs an alloy. A filament must not melt. A grip must not conduct."],
      show: ["The pole line must waste very little, so a metal with a low ρ: aluminium.", "The toaster must get hot and not burn away: an alloy, nichrome.", "The filament must glow white hot and not melt: tungsten.", "The grip must keep charge away from the hand: rubber."],
      done: "Every one in its place. Now you can read a wire before you touch it.",
    },
    {
      kind: "say",
      lines: [
        { who: "narration", text: "Under the bright lamp, ten thousand bangles wake up at once. Chachi holds one green circle to the light and laughs out loud." },
        { who: "chachi", text: "Here, Pinky, a red one for you. And I will have a word with that nephew." },
        { who: "babu", text: "One bulb. Very good. Very sweet. You have seen the big gate, yes? Three hundred lamps, and not one working!" },
        { who: "bua", text: "He's only annoying because he's right. Come. The fairy lights." },
      ],
    },
  ],
};
