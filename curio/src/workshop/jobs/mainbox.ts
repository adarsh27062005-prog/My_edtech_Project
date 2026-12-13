/** Stall 7 and the giant wheel. NCERT 11.7.1 (fuses), 11.8 (energy and its price). Facts E17 to E19, then everything. */
import type { Board } from "../circuit";
import type { Stall } from "../types";
import { showdown } from "./night";
import { ammeter, battery, fuse, key, lamp, strip, wire } from "./parts";

/** Two lamps on, room for a third, and a thin fuse in the main path. */
const guarded: Board = {
  "v:0:0": battery(12),
  "h:0:0": fuse(2, true),
  "h:1:0": wire(),
  "h:2:0": wire(),
  "h:0:1": key(),
  "h:1:1": wire(),
  "h:2:1": wire(),
  "v:1:0": lamp(12, 1, "first lamp"),
  "v:2:0": lamp(12, 1, "second lamp"),
};

export const mainbox: Stall = {
  id: "mainbox",
  name: "The main box",
  blurb: "One small wire has melted, and it has taken the whole mela with it. Babu has a very bad idea.",
  teaches: "11.7.1, 11.8",
  beats: [
    {
      kind: "say",
      lines: [
        { who: "narration", text: "Behind the tents stands an iron box with a rusty door. Inside, in a little porcelain holder, a thread of wire has melted clean through." },
        { who: "babu", text: "Fuse gone again! Such a weak thing. I'll put a good thick copper wire in its place. Finished! It will never melt again!" },
        { who: "bua", text: "Babu. Take your hand away from that box." },
        { who: "pinky", text: "But Bua, he's right, isn't he? A thick wire won't melt." },
        { who: "bua", text: "No, it won't. Everything else will. Come to the board. 12 volts, where it's safe to be wrong." },
      ],
    },
    {
      kind: "lesson",
      id: "l-fuse",
      title: "Lesson: the wire that's meant to melt",
      size: { cols: 4, rows: 2 },
      board: guarded,
      steps: [
        { say: "This glass tube holds a thin wire: a fuse. It stands in the main path, in series, so all the current has to pass through it. Its number says 2 A.", point: ["h:0:0"] },
        { say: "Two lamps, side by side. Each one takes 1 ampere.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
        { say: "2 amperes in the main path. The fuse is warm, but content. Now somebody plugs in one thing more.", tap: { gap: "h:0:1", label: "Tap the key to take it out.", key: true } },
        { say: "A third lamp, on its own branch.", tap: { gap: "v:3:0", label: "Tap the gap to add a third lamp.", put: lamp(12, 1, "third lamp") } },
        { say: "1 and 1 and 1. What will that thin wire say to 3 amperes?", tap: { gap: "h:0:1", label: "Tap the key, and watch the fuse.", key: true } },
        { say: "Snap! Too much current, so too much heat, and the thin wire melted. The path is broken and everything is off. Nothing else was hurt. The fuse did its job.", point: ["h:0:0"], write: "H = I²Rt: more I, more heat" },
        { say: "Now Babu's way. A thick copper wire where the fuse was.", tap: { gap: "h:0:0", label: "Tap the melted fuse to swap in copper.", swap: { kind: "wire", name: "thick copper wire", look: { metal: "copper" } } } },
        { say: "Let him have his moment.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
        { say: "Everything works. So what's wrong? Nobody is on guard. If something fails and the current climbs to 20 amperes, this wire won't stop it. The wires in the tent walls will heat up instead. That is how a mela burns down.", tap: { gap: "h:0:1", label: "Tap the key to take it out.", key: true } },
        { say: "The right way is a fuse that fits. We need 3 amperes, so take one that can carry a little more than 3, and not a lot more.", tap: { gap: "h:0:0", label: "Tap the copper wire to fit a 5 A fuse.", swap: fuse(5, true) } },
        { say: "3 amperes is fine for it. 6 would not be.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
        { say: "All lit, and somebody on guard. House fuses come in fixed sizes: 1, 2, 3, 5 and 10 amperes.", write: "ratings: 1, 2, 3, 5, 10 A" },
      ],
      rule: "A fuse sits in series and melts if the current passes its rating. Choose the next rating above the current you really need.",
    },
    {
      kind: "number",
      id: "total",
      done: "7 amperes for the whole mela. Now we can choose a fuse.",
      prompt: "Tonight's load on the 220 V line: the stove 880 W, the lamps 440 W, the loudspeakers 220 W, all in parallel. How much current is that?",
      remember: "add up the power. Then I = P ÷ V.",
      fields: [
        {
          label: "Total power",
          value: 1540,
          unit: "W",
          mistakes: [
            { value: 880, say: "That's only the stove. Add the lamps and the loudspeakers." },
            { value: 1320, say: "You've left out the loudspeakers." },
          ],
        },
        {
          label: "Total current",
          value: 7,
          unit: "A",
          mistakes: [
            { value: 4, say: "That's only the stove. Use the total power." },
            { value: 0.1429, say: "Turn it over: power on top, volts below." },
            { value: 338800, say: "You multiplied. P = V × I, so divide the power by the volts." },
          ],
        },
      ],
      wrong: "Add the three powers first. Then divide by 220 volts.",
      working: ["P = 880 + 440 + 220 = 1540 W", "I = P/V = 1540 ÷ 220 = 7 A"],
      hints: ["Each stall uses its own power, so the powers simply add up.", "880 + 440 + 220, then divide by 220."],
      show: ["Add the powers: `880 + 440 + 220 = 1540 W`.", "P = V × I, so I is P ÷ V: `1540 ÷ 220 = 7 A`.", "Check it branch by branch: `4 + 2 + 1 = 7 A`."],
    },
    {
      kind: "choice",
      id: "which-fuse",
      prompt: "7 A flows through the main box. What goes in the holder?",
      remember: "the next rating above the current you really need.",
      options: [
        { text: "A 5 A fuse", reply: "That's what was in there, and that's why it melted: 7 is more than 5. It was doing its job. But tonight we really need 7." },
        { text: "A 10 A fuse", right: true, reply: "Yes. It carries 7 A all night, and it still melts if something goes wrong and the current passes 10." },
        { text: "A 3 A fuse, to be extra safe", reply: "It would melt the moment you closed the switch. A fuse has to carry the normal current. 7 is more than 3." },
        { text: "Babu's thick copper wire", reply: "It will never melt, and that's exactly the trouble. Then the wires in the tents become the fuse." },
      ],
      hints: ["The fuse has to carry 7 A without melting. Which ones can?", "Ratings are 1, 2, 3, 5 and 10 A. Choose the first one above 7."],
      show: ["The normal current is 7 A, so a 3 A or 5 A fuse melts at once.", "A thick copper wire never melts, so it protects nothing.", "The next rating above 7 A is 10 A."],
    },
    {
      kind: "say",
      lines: [
        { who: "babu", text: "Hm. And if a child had pulled a cable, with my copper wire in the box?" },
        { who: "bua", text: "Then you would have learnt this from the fire brigade." },
        { who: "babu", text: "I think I'll go and look at the fuse on my generator." },
        { who: "pinky", text: "Bua, the mela committee wants to know what tonight costs. Do they count the electrons?" },
        { who: "bua", text: "Nobody buys electrons. They go round and come back, every one. We pay for the energy that pushes them." },
      ],
    },
    {
      kind: "lesson",
      id: "l-unit",
      title: "Lesson: what you pay for",
      steps: [
        { say: "Energy is power times time. A joule is tiny, so the electricity company counts in something bigger: a kilowatt used for a whole hour. One kilowatt hour. People just call it a unit.", write: "1 unit = 1 kW h" },
        { say: "How many joules is that? 1000 joules each second, for 3600 seconds.", write: "1000 × 3600 = 3600000 J" },
        { say: "You'll see that written with a power of ten.", write: "1 kW h = 3.6 × 10⁶ J" },
        { say: "Now a string of lamps: 500 watts for 4 hours. First turn watts into kilowatts.", write: "500 ÷ 1000 = 0.5 kW" },
        { say: "Kilowatts times hours gives units.", write: "0.5 × 4 = 2 kW h" },
        { say: "And if each unit costs 8 rupees, the bill is 16.", write: "2 × 8 = 16 rupees" },
      ],
      rule: "Units (kW h) = kilowatts × hours. 1 kW h = 3.6 × 10⁶ J. Bill = units × price.",
    },
    {
      kind: "number",
      id: "bill",
      done: "7.7 units, 77 rupees. Not bad, for a whole night of light.",
      prompt: "The whole mela, 1540 W, runs for 5 hours. One unit costs ₹10. How many units is that, and what is the bill?",
      remember: "units = kilowatts × hours. Bill = units × price.",
      fields: [
        {
          label: "Energy",
          value: 7.7,
          unit: "kW h",
          mistakes: [
            { value: 7700, say: "That's in watt hours. Turn 1540 W into kilowatts first: divide by 1000." },
            { value: 308, say: "You divided by the hours. The longer it runs, the more it uses, so multiply." },
            { value: 0.308, say: "You divided by the hours. The longer it runs, the more it uses, so multiply." },
          ],
        },
        {
          label: "Bill",
          value: 77,
          unit: "₹",
          mistakes: [
            { value: 0.77, say: "You divided by the price. Each unit costs 10 rupees, so multiply." },
            { value: 77000, say: "That would be for 7700 units. Use kilowatt hours." },
          ],
        },
      ],
      wrong: "1540 W is 1.54 kW. Multiply by 5 hours for the units, then by ₹10.",
      working: ["1540 W = 1.54 kW", "Energy = 1.54 × 5 = 7.7 kW h", "Bill = 7.7 × 10 = 77 rupees"],
      hints: ["Change 1540 watts into kilowatts first.", "1.54 kW for 5 hours. Then 10 rupees for each unit."],
      show: ["Into kilowatts: `1540 ÷ 1000 = 1.54 kW`.", "Times the hours: `1.54 × 5 = 7.7 kW h`.", "Times the price: `7.7 × 10 = 77` rupees."],
    },
    {
      kind: "choice",
      id: "electrons",
      prompt: "The man from the committee asks: “So for ₹77 we have used up all those electrons?” What do you tell him?",
      remember: "current is the same all the way round. Nothing is eaten.",
      options: [
        { text: "Yes, that's why the company has to send new ones", reply: "Think of the ammeters at the gate: the same current went in and came out. No electron was used up." },
        { text: "No. The electrons go round and round. You pay for the energy that moves them", right: true, reply: "Exactly. The same electrons are still in the wires. The energy became light, sound and hot jalebi." },
        { text: "Only half of them, because some come back", reply: "All of them come back. A circuit is a closed path. What did the electrons carry round, and leave behind?" },
      ],
      hints: ["At the gate, did the ammeter after the lamps read less than the one before?", "The current was the same, so no charge was lost. What did the lamps take, then?"],
      show: ["The ammeters read the same before and after the lamps, so no electrons are used up.", "What the lamps take from them is energy.", "So the bill is for energy, in kilowatt hours."],
    },
    {
      kind: "say",
      lines: [
        { who: "narration", text: "The big switch drops home with a clunk. One after another, the lights of the mela run back along the lanes." },
        { who: "pinky", text: "Gate! Puppets! Bangles! Food! Bua, everything's back!" },
        { who: "bua", text: "Not everything. Look up." },
        { who: "narration", text: "High over the tents, black against the stars, the giant wheel has not moved. Faint and cheerful, somebody up there is singing." },
      ],
    },
  ],
};

export const wheel: Stall = {
  id: "wheel",
  name: "The giant wheel",
  blurb: "The last switch of the night. Nobody is going to help you with this one, and you don't need help.",
  teaches: "all of Chapter 11",
  beats: [
    {
      kind: "say",
      lines: [
        { who: "narration", text: "The whole mela is standing under the giant wheel, looking up. Only one man is looking at his watch." },
        { who: "babu", text: "My fuse I will mend, Bijli, you were right. But a bet is a bet! Nearly midnight, and that wheel isn't moving. I have brought the committee, so that they can hear a real expert." },
        { who: "bua", text: "Let them hear. Apprentice, he's going to say five wrong things, one after another. You don't need to shout. Show them what you measured." },
      ],
    },
    showdown,
    {
      kind: "say",
      lines: [
        { who: "narration", text: "Nobody on the committee is looking at Babu any more. They are all looking at the cards in your hand." },
        { who: "babu", text: "Hm. Good cards. Very good cards. But the wheel is still dead, and I can still read a clock." },
        { who: "pinky", text: "Papa says the motor is fine. It's the safety panel. If the lamps on the wheel are dead, the motor won't start. And the panel is empty!" },
        { who: "bua", text: "Three rings of lamps, a fuse and an ammeter, on a 12 volt battery. You've done every piece of it tonight." },
        { who: "bua", text: "So I'm going to sit on this box and eat a jalebi. Key out before you touch, apprentice. The rest is yours." },
      ],
    },
    {
      kind: "build",
      id: "wheel-panel",
      predict: true,
      prompt: "The wheel's panel: the three rings in parallel on 12 V, and the fuse and the ammeter in the main path.",
      remember: "rings side by side, so each gets 12 V. Everything that must guard or count stands in the main path.",
      size: { cols: 5, rows: 2 },
      board: { "v:0:0": battery(12), "h:0:1": key() },
      tray: [
        { part: lamp(12, 1, "inner ring", "inner", false), n: 1 },
        { part: lamp(12, 1, "middle ring", "middle", false), n: 1 },
        { part: lamp(6, 2, "outer ring", "outer", false), n: 1 },
        { part: ammeter(false, 5), n: 1 },
        { part: fuse(2), n: 1 },
        { part: fuse(5), n: 1 },
        { part: strip(), n: 5 },
      ],
      goal: { kind: "loads", of: "outer", want: { inner: 1, middle: 1, outer: 2 }, main: ["fuse", "ammeter"] },
      first: {
        prompt: "The rings are 12 Ω, 12 Ω and 6 Ω, in parallel on 12 V.",
        fields: [
          {
            label: "Current in the main path",
            value: 4,
            unit: "A",
            mistakes: [
              { value: 0.4, say: "That's 12 ÷ 30, as if they stood in one line. In parallel each ring gets the full 12 V. Find each current and add." },
              { value: 3, say: "One ring is different. The 6 Ω ring takes 2 A, not 1." },
              { value: 2, say: "That's only the 6 Ω ring. The other two come down the main path as well." },
            ],
          },
          {
            label: "So the fuse is",
            value: 5,
            unit: "A",
            mistakes: [
              { value: 2, say: "4 amperes would melt it at once." },
              { value: 4, say: "Fuses come in 1, 2, 3, 5 and 10. Take the next one above 4." },
              { value: 3, say: "4 amperes would melt it at once." },
              { value: 10, say: "That lets the current climb to 10 before anything happens. There's a closer one above 4." },
            ],
          },
        ],
        wrong: "Each ring gets 12 V. Divide by its ohms, add the three currents, then take the next fuse rating above that.",
        working: ["12 ÷ 12 = 1 A, 12 ÷ 12 = 1 A, 12 ÷ 6 = 2 A", "Main path: 1 + 1 + 2 = 4 A", "The next rating above 4 A is the 5 A fuse"],
      },
      hints: [
        "It's the food lane again: a ladder with three rungs. Only now the top rail begins with two things in line.",
        "Top row, from the battery: ammeter, 5 A fuse, strip, strip. Bottom row, after the key: three strips. The rings hang in the last three gaps going down.",
      ],
      show: [
        "Work out the currents: `12 ÷ 12 = 1 A` for two of the rings, and `12 ÷ 6 = 2 A` for the third. Together `1 + 1 + 2 = 4 A`.",
        "All 4 A go through the main path, so the fuse there must be 5 A.",
        "Top row, starting at the battery: the ammeter, then the 5 A fuse, then two strips.",
        "Bottom row, after the key: three strips.",
        "Hang the three rings in the last three gaps going down.",
      ],
      done: "4 amperes, a 5 ampere fuse, and three rings that don't need one another. I couldn't have done it better with two good hands.",
      answer: {
        place: [
          ["h:0:0", 3],
          ["h:1:0", 5],
          ["h:2:0", 6],
          ["h:3:0", 6],
          ["h:1:1", 6],
          ["h:2:1", 6],
          ["h:3:1", 6],
          ["v:2:0", 0],
          ["v:3:0", 1],
          ["v:4:0", 2],
        ],
      },
    },
    {
      kind: "say",
      lines: [
        { who: "narration", text: "Three rings of light climb into the sky, one inside the other. Then a groan, a shiver, and the giant wheel of the winter mela begins to turn." },
        { who: "pinky", text: "It's moving! Papa! It's moving! They're coming down, and they're still singing!" },
        { who: "chachi", text: "Bangles! Every colour, and you can see every one!" },
        { who: "halwai", text: "Hot jalebi! Hot! Apprentices eat free!" },
        { who: "babu", text: "I came to say something. I've put a proper fuse on my generator. 5 amperes. I worked it out myself." },
        { who: "bua", text: "Did you divide the watts by the volts?" },
        { who: "babu", text: "The first time, no." },
        { who: "bua", text: "An honest man, at last. My toolbox is by the main box, Babu. Mind your back." },
        { who: "babu", text: "I know. I have been looking at it for an hour." },
        { who: "bua", text: "My hand will be well in a week. But I don't think I'll be needing it so much. Here. These are my second-best pliers. Rubber grips. You know why." },
        { who: "pinky", text: "What about me?" },
        { who: "bua", text: "You will ask the questions. That's the harder job. Now both of you, up on that wheel, before the lights go off again." },
      ],
    },
    {
      kind: "say",
      place: "ride",
      lines: [
        { who: "narration", text: "From the top you can see all of it. The gate, the food lane, the puppets taking their bow, and one pan of jalebis, glowing like a small orange moon." },
        { who: "pinky", text: "Look! All the lights join up. The whole mela is one big circuit!" },
        { who: "pinky", text: "It goes out, and it comes home again. Just like Bua said." },
        { who: "narration", text: "Midnight. Far below, Generator Babu is carrying a very heavy toolbox across the fair, and everybody has come out to watch." },
        { who: "pinky", text: "Bua! Make him go round twice!" },
      ],
    },
  ],
};
