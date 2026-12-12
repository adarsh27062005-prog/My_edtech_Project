/** Light Up the Mela. NCERT Class 10 Science, Chapter 11: Electricity. Facts: docs/bench-01-electricity.md. */
import type { Board, Part } from "../circuit";
import type { Job } from "../types";

const wire = (fixed = true): Part => ({ kind: "wire", name: fixed ? "wire" : "brass strip", fixed });
const cell = (flip = false, fixed = false): Part => ({ kind: "cell", name: "cell", volts: 1.5, flip, fixed });
const key = (): Part => ({ kind: "key", name: "key", fixed: true });
const torchLamp = (): Part => ({ kind: "bulb", name: "lamp", tag: "lamp", ohms: 10, amps: 0.3, fixed: true });
const dimmer = (): Part => ({ kind: "resistor", name: "dimmer wire", tag: "dimmer", ohms: 5, fixed: true });
const ammeter = (fixed = false): Part => ({ kind: "ammeter", name: "ammeter", fixed });
const voltmeter = (fixed = false): Part => ({ kind: "voltmeter", name: "voltmeter", fixed });
const rubber: Part = { kind: "insulator", name: "rubber strip" };

/** The torch, opened up: one cell is in backwards and a strip has snapped off. */
const torch: Board = {
  "h:0:0": cell(),
  "h:1:0": cell(true),
  "v:0:0": wire(),
  "v:3:0": wire(),
  "h:0:1": key(),
  "h:1:1": wire(),
  "h:2:1": torchLamp(),
};

const loop = (second: Part, extra: Board = {}): Board => ({ ...torch, "h:1:0": second, "h:2:0": wire(), ...extra });

/** Pinky's lantern, finished and lit. */
const lantern: Board = {
  "h:0:0": torchLamp(),
  "h:0:2": { ...key(), closed: true },
  "v:0:0": cell(),
  "v:0:1": cell(),
  "v:1:0": wire(),
  "v:1:1": wire(),
};

/** Bua's test bench: n cells along the bottom, the dimmer wire with both meters on it. */
export const ohmBoard = (cells: number): Board => ({
  ...Object.fromEntries([0, 1, 2, 3].map((c) => [`h:${c}:2`, c < cells ? cell(false, true) : wire()])),
  "v:0:1": wire(),
  "v:4:1": wire(),
  "h:0:1": key(),
  "h:1:1": ammeter(true),
  "h:2:1": dimmer(),
  "h:3:1": wire(),
  "v:2:0": wire(),
  "h:2:0": voltmeter(true),
  "v:3:0": wire(),
});

export const bench01: Job = {
  id: "bench01",
  title: "Light Up the Mela",
  tagline: "The last night of the winter mela, and every lamp has gone out. You have a tin of parts, a dead torch, and a fairground full of people waiting.",
  source: "NCERT Class 10 Science, Chapter 11",
  chapter: "Electricity",
  characters: {
    bua: { name: "Bijli Bua", color: "#f2b04a" },
    pinky: { name: "Pinky", color: "#f58bb0" },
    babu: { name: "Generator Babu", color: "#8fc7d8" },
  },
  stalls: [
    {
      id: "torch",
      name: "Bua's torch",
      blurb: "Nobody can mend a fair in the dark. Start with the torch.",
      teaches: "11.1 to 11.3",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "narration", text: "Seven o'clock. The giant wheel stops halfway round. The music dies. One after another, the stalls go dark." },
            { who: "pinky", text: "Bua! The whole mela is off! And there are people stuck on my father's wheel!" },
            { who: "bua", text: "They are sitting down, Pinky. They can wait. Where is my new apprentice? You. Come here." },
            { who: "bua", text: "I burnt this hand on a bad joint yesterday, so tonight I talk and you wire. One rule. Say it every time: key out before you touch." },
            { who: "bua", text: "First we need to see. My torch is dead. I have opened it up on the bench. Find out why." },
          ],
        },
        {
          kind: "build",
          id: "torch-fix",
          prompt: "Get the torch working. The lamp is made for 3 V, so it needs both cells.",
          size: { cols: 4, rows: 2 },
          board: torch,
          tray: [
            { part: wire(false), n: 2 },
            { part: rubber, n: 1 },
          ],
          goal: { kind: "lit", of: "lamp", switched: true },
          hints: [
            "Put your finger on the + end of the first cell and follow the path round. Where does it stop? And do both cells push the same way?",
            "Two faults. There's an empty gap in the top row with no strip in it, and the second cell faces the wrong way. Tap that cell and turn it round.",
          ],
          show: [
            "Charge needs a closed path, with no gap anywhere. Look along the top row: the gap on the right is empty.",
            "Tap the brass strip in the tin, then tap that empty gap. Rubber won't do: it doesn't let charge through.",
            "Now the cells. A cell pushes charge out of its + end. These two have their + ends facing each other, so they cancel: `1.5 V − 1.5 V = 0 V`.",
            "Tap the second cell and choose Turn it round. Now they help each other: `1.5 V + 1.5 V = 3 V`.",
            "Say what you think will happen, and the key goes in.",
          ],
          done: "There it is. A closed path, and two cells pushing the same way. Break either and you are in the dark again.",
          answer: { place: [["h:2:0", 0]], turn: ["h:1:0"] },
        },
        {
          kind: "say",
          lines: [
            { who: "pinky", text: "So the electricity comes out of the cell, goes to the lamp, and that's the end of it?" },
            { who: "bua", text: "If that was the end, why did one missing strip on the far side kill it? It has to come home again. That is why we call it a circuit." },
            { who: "bua", text: "We say current runs from the + end, all the way round, to the − end. The electrons are really going the other way. People chose the direction before anyone knew about electrons." },
            { who: "bua", text: "Now, I can't draw a picture of every torch in India. Electricians use symbols. Learn to read them and you can mend anything." },
          ],
        },
        {
          kind: "choice",
          id: "torch-diagram",
          prompt: "Which circuit diagram is the torch you just mended?",
          options: [
            {
              diagram: loop(cell(true)),
              reply: "Look at the cells. The long line is the + end, and here the two long lines face each other. That's the torch before you turned the cell round.",
            },
            {
              diagram: loop(cell()),
              right: true,
              reply: "Yes. Two cells the same way round, the key, and the lamp, all in one loop. The long line of a cell is always its + end.",
            },
            {
              diagram: loop(cell(), { "h:0:1": wire(), "v:2:0": key() }),
              reply: "Follow this one with the key in. The charge can go straight through the key and back to the cells, skipping the lamp. That's a short circuit.",
            },
          ],
          hints: [
            "In the symbol for a cell, the longer line is the + end. Are both cells the same way round?",
            "In your torch the key and the lamp are in one single loop, and both cells point the same way. Rule out the two diagrams where that isn't true.",
          ],
          show: [
            "A cell is drawn as two lines: the long one is +, the short one is −.",
            "The lamp is the circle with a loop of wire in it. The key is the small pair of brackets.",
            "Your torch has one loop: cell, cell, strip, lamp, key. Nothing branches off.",
            "One drawing has the cells facing each other. One has the key on a branch of its own. The one left is your torch.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "pinky", text: "Can I have a light too? I have to go and shout up at the people on the wheel." },
            { who: "bua", text: "Good. Apprentice, this time there is no torch to copy. A lamp, a key, two cells, and my tin. Build it from nothing." },
            { who: "bua", text: "Any shape you like. The charge does not care about pretty. It cares about a path." },
          ],
        },
        {
          kind: "build",
          id: "lantern",
          prompt: "Build Pinky a lantern. Use both cells, and let the key turn the lamp on and off.",
          size: { cols: 4, rows: 3 },
          board: { "h:1:0": torchLamp(), "h:1:2": key() },
          tray: [
            { part: cell(), n: 2 },
            { part: wire(false), n: 6 },
            { part: rubber, n: 1 },
          ],
          goal: { kind: "lit", of: "lamp", switched: true },
          hints: [
            "The lamp has two ends and so has the key. Join one end of the lamp to one end of the key, then do the same with the other ends.",
            "Put both cells one above the other on the left side, between the lamp and the key. Then two brass strips down the right side.",
          ],
          show: [
            "You need one loop: from the lamp, down to the key, and back up to the lamp.",
            "Left side: put a cell in each of the two gaps straight down from the lamp's left post. Both + ends the same way.",
            "That side now gives `1.5 V + 1.5 V = 3 V`.",
            "Right side: put a brass strip in each of the two gaps straight down from the lamp's right post.",
            "Trace it once with your finger before the key goes in. No gaps, no shortcuts.",
          ],
          done: "Your own circuit, from nothing. Look at the dots: the same current goes into the lamp and comes out of it.",
          answer: {
            place: [
              ["v:1:0", 0],
              ["v:1:1", 0],
              ["v:2:0", 1],
              ["v:2:1", 1],
            ],
          },
        },
        {
          kind: "say",
          lines: [
            { who: "pinky", text: "It works! How long will it last?" },
            { who: "bua", text: "Depends how much charge it lets through. Current is only that: how much charge passes in one second. One ampere is one coulomb every second." },
            { who: "bua", text: "Your lamp takes 0.3 A. You will be shouting for ten minutes, knowing you. Work it out, apprentice." },
          ],
        },
        {
          kind: "number",
          id: "charge",
          board: lantern,
          size: { cols: 2, rows: 3 },
          prompt: "Pinky's lamp takes 0.3 A for 10 minutes. How much charge passes through it?",
          fields: [
            {
              label: "Charge",
              value: 180,
              unit: "C",
              mistakes: [
                { value: 3, say: "That's 0.3 × 10. An ampere is one coulomb each second, so the 10 minutes must be turned into seconds first." },
                { value: 18, say: "Close, but check the time. 10 minutes is 600 seconds, and you have used 60." },
                { value: 2000, say: "You divided the time by the current. From I = Q/t, the charge is I multiplied by t." },
                { value: 0.0005, say: "You divided the current by the time. From I = Q/t, the charge is I multiplied by t." },
              ],
            },
          ],
          wrong: "Not that. Start from I = Q/t and find Q. Is your time in seconds?",
          working: ["I = Q/t, so Q = I × t", "t = 10 × 60 = 600 s", "Q = 0.3 × 600 = 180 C"],
          hints: ["Current is charge per second: I = Q/t. You know I and t. What has to happen to the minutes?", "10 minutes is 600 seconds. Then Q = I × t."],
          show: [
            "Write what you know: the current is `0.3 A` and the time is `10` minutes.",
            "An ampere is a coulomb per second, so use seconds: `10 × 60 = 600 s`.",
            "`I = Q/t` turned round is `Q = I × t`.",
            "`0.3 × 600 = 180 C`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "pinky", text: "And what pushes it round? Why doesn't it just sit in the wire?" },
            { who: "bua", text: "Water in a flat pipe sits still too. It wants a height difference. Charge wants a difference in potential, and that is what a cell makes." },
            { who: "bua", text: "We count it in volts. Three volts means every coulomb that goes round is given three joules to spend. V is W over Q." },
          ],
        },
        {
          kind: "number",
          id: "work",
          board: lantern,
          size: { cols: 2, rows: 3 },
          prompt: "The two cells give 3 V. How much energy do they give to those 180 coulombs?",
          fields: [
            {
              label: "Energy",
              value: 540,
              unit: "J",
              mistakes: [
                { value: 60, say: "You divided. Each single coulomb gets 3 joules, so more coulombs means more energy." },
                { value: 270, say: "That would be one cell of 1.5 V. Pinky's lantern has two." },
                { value: 183, say: "You added them. 3 V means 3 joules for each coulomb, so multiply." },
              ],
            },
          ],
          wrong: "Not that. 3 V means 3 joules for every coulomb, and there are 180 of them.",
          working: ["V = W/Q, so W = V × Q", "W = 3 × 180 = 540 J"],
          hints: ["3 volts means 3 joules for each coulomb.", "From V = W/Q, the energy is W = V × Q."],
          show: ["One volt is one joule given to each coulomb, so `3 V` gives each coulomb `3 J`.", "There are `180 C` going round.", "`W = V × Q`, so `3 × 180 = 540 J`."],
        },
        {
          kind: "say",
          lines: [
            { who: "narration", text: "Pinky runs off with the lantern. A minute later her voice comes from under the wheel, loud enough for three villages." },
            { who: "bua", text: "Good. Now we can see. Bring the torch, and my meters from the trunk. The puppet man is next." },
          ],
        },
      ],
    },
    {
      id: "puppets",
      name: "The puppet booth",
      blurb: "The show starts in an hour, and the puppets' lamp has a dimmer nobody understands.",
      teaches: "11.1, 11.2, 11.4",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "narration", text: "The puppet booth. Forty children sit on a sheet in the dark, quite happy. The puppets hang in a row with their faces to the wall." },
            { who: "babu", text: "Why mend? Hire my generator! Tie the lamp straight to the battery, finish the matter. Full power, full light!" },
            { who: "bua", text: "Generator Babu. He has sold more smoke than light." },
            { who: "bua", text: "This lamp is worked through a dimmer wire. Before you trust any wire, measure it. Two meters. The ammeter counts the charge going past. The voltmeter compares two points." },
            { who: "pinky", text: "So they both just go anywhere near the wire?" },
            { who: "bua", text: "Try that and I lose a meter. Think about what each one has to do." },
          ],
        },
        {
          kind: "build",
          id: "meters",
          prompt: "Connect both meters: one to read the current through the dimmer wire, one to read the voltage across it.",
          size: { cols: 4, rows: 3 },
          board: {
            "h:0:2": key(),
            "h:1:2": cell(false, true),
            "h:2:2": cell(false, true),
            "v:0:1": wire(),
            "v:3:1": wire(),
            "h:1:1": dimmer(),
            "h:2:1": wire(),
          },
          tray: [
            { part: ammeter(), n: 1 },
            { part: voltmeter(), n: 1 },
            { part: wire(false), n: 3 },
          ],
          goal: { kind: "meters", of: "dimmer" },
          hints: [
            "To count people through a gate, you stand in the gateway. To compare the two ends of a wall, you need to touch both ends.",
            "The ammeter goes in the empty gap in the loop, beside the dimmer wire. The voltmeter goes above the dimmer wire, joined to its two ends with two strips.",
          ],
          show: [
            "The ammeter counts all the charge that goes through the dimmer wire, so it has to stand in the same path: in series.",
            "Put it in the empty gap just left of the dimmer wire. That also closes the loop.",
            "The voltmeter compares the two ends of the dimmer wire, so it goes across it: in parallel.",
            "Put the voltmeter in the gap straight above the dimmer wire.",
            "Then one brass strip down each side, from the voltmeter to the two ends of the dimmer wire.",
          ],
          done: "Ammeter in the path, voltmeter across it. 0.6 A through the wire, 3 V from end to end.",
          answer: {
            place: [
              ["h:0:1", 0],
              ["h:1:0", 1],
              ["v:1:0", 2],
              ["v:2:0", 2],
            ],
          },
        },
        {
          kind: "say",
          lines: [
            { who: "pinky", text: "0.6. Is that good? Is that bad?" },
            { who: "bua", text: "One reading is only gossip. Push harder, push softer, and see how the wire answers. Then you know its character." },
          ],
        },
        {
          kind: "ohm",
          id: "ohm",
          prompt: "Test the dimmer wire with 1, 2 and 3 cells. Put the key in each time, and the reading goes in your table.",
          cellVolts: 1.5,
          ohms: 5,
          readings: 3,
          ratio: {
            prompt: "Divide the voltage by the current in each row. What do you get every time?",
            fields: [
              {
                label: "V ÷ I",
                value: 5,
                unit: "Ω",
                mistakes: [
                  { value: 0.2, say: "That's current divided by voltage. Put the volts on top." },
                  { value: 0.45, say: "You multiplied. Divide the volts by the amperes." },
                ],
              },
            ],
            wrong: "Take the first row: 1.5 volts, 0.3 amperes. How many times does 0.3 go into 1.5?",
            working: ["1.5 ÷ 0.3 = 5", "3.0 ÷ 0.6 = 5", "4.5 ÷ 0.9 = 5"],
          },
          predict: {
            prompt: "Before we try it: what will the ammeter read with 4 cells?",
            fields: [
              {
                label: "Current",
                value: 1.2,
                unit: "A",
                mistakes: [
                  { value: 30, say: "You multiplied 6 V by 5 Ω. V = I × R, so the current is the voltage divided by the resistance." },
                  { value: 0.83, say: "That's 5 ÷ 6. Put the voltage on top: I = V/R." },
                  { value: 6, say: "6 is the voltage of four cells. How much current does that push through 5 Ω?" },
                  { value: 0.8, say: "4 ÷ 5? Four cells give 4 × 1.5 = 6 V, not 4 V." },
                ],
              },
            ],
            wrong: "Four cells give 4 × 1.5 V. Divide that by the 5 Ω you just found, or carry your straight line one step further.",
            working: ["V = 4 × 1.5 = 6 V", "I = V/R = 6 ÷ 5 = 1.2 A"],
          },
          hints: [
            "Look down the table. When the voltage doubles, what does the current do?",
            "V ÷ I comes out the same each time. That number is the wire's resistance, R. Then I = V/R for any number of cells.",
          ],
          show: [
            "Take a reading with each number of cells first.",
            "Divide volts by amperes in every row: `1.5 ÷ 0.3 = 5`, `3 ÷ 0.6 = 5`, `4.5 ÷ 0.9 = 5`.",
            "It never changes. That's the wire's resistance: `R = V/I = 5 Ω`.",
            "Four cells give `4 × 1.5 = 6 V`.",
            "So the current is `I = V/R`, which is `6 ÷ 5 = 1.2 A`.",
          ],
          done: "1.2 A, as you said. A straight line through zero: double the push, double the current. That's Ohm's law, and it holds for this wire as long as its temperature stays the same.",
        },
        {
          kind: "choice",
          id: "double-r",
          prompt: "Suppose the dimmer wire had twice the resistance, 10 Ω, on the same cells. What would the current do?",
          options: [
            { text: "Become double", reply: "More resistance holds the charge back, so the current can't go up. Try it on paper: 3 V through 5 Ω is 0.6 A. Now 3 V through 10 Ω?" },
            { text: "Stay the same, since the cells are the same", reply: "The same cells give the same voltage, not the same current. 3 V through 5 Ω is 0.6 A. What is 3 V through 10 Ω?" },
            { text: "Become half", right: true, reply: "Right. Same push, twice the resistance, half the current. That's how a dimmer works: it changes the current and leaves the cells alone." },
          ],
          hints: ["Use I = V/R, with the same V and a bigger R.", "With 3 V: 3 ÷ 5 = 0.6 A. Now work out 3 ÷ 10."],
          show: ["Keep the voltage the same, say `3 V`.", "With 5 Ω: `3 ÷ 5 = 0.6 A`.", "With 10 Ω: `3 ÷ 10 = 0.3 A`.", "Twice the resistance gave half the current."],
        },
        {
          kind: "say",
          lines: [
            { who: "bua", text: "Now the puppets' lamp. It wants half an ampere. Less, and the children can't see. Much more, and pop." },
            { who: "babu", text: "Straight to the battery! Six volts, full power! I will hold the wires myself!" },
            { who: "bua", text: "You will hold your tongue. Apprentice, in the trunk there is a rheostat, a resistance you can change by sliding. Work out the setting first. I have only so many lamps." },
          ],
        },
        {
          kind: "build",
          id: "dimmer",
          prompt: "The lamp is 5 Ω and needs exactly 0.5 A. The battery is 6 V. Add the rheostat and set it.",
          size: { cols: 4, rows: 3 },
          board: {
            "h:0:2": key(),
            "h:1:2": { kind: "cell", name: "6 V battery", volts: 6, fixed: true },
            "h:2:2": wire(),
            "v:0:1": wire(),
            "v:3:1": wire(),
            "v:0:0": wire(),
            "v:3:0": wire(),
            "h:0:0": ammeter(true),
            "h:2:0": { kind: "bulb", name: "puppets' lamp", tag: "lamp", ohms: 5, amps: 0.5, fixed: true },
          },
          tray: [
            { part: { kind: "rheostat", name: "rheostat", ohms: 20, max: 20 }, n: 1 },
            { part: wire(false), n: 2 },
          ],
          goal: { kind: "amps", of: "lamp", value: 0.5 },
          first: {
            prompt: "Work it out before you touch the bench.",
            fields: [
              {
                label: "Total resistance needed",
                value: 12,
                unit: "Ω",
                mistakes: [
                  { value: 3, say: "You multiplied 6 by 0.5. From V = IR, the resistance is V divided by I." },
                  { value: 0.0833, say: "That's I divided by V. Resistance is V divided by I." },
                  { value: 7, say: "7 Ω is what the rheostat adds. The first box is for the whole path." },
                ],
              },
              {
                label: "So the rheostat adds",
                value: 7,
                unit: "Ω",
                mistakes: [
                  { value: 12, say: "12 Ω is the whole path. The lamp already brings 5 Ω of it." },
                  { value: 17, say: "You added the lamp's 5 Ω. It's already part of the 12 Ω, so take it away." },
                  { value: 5, say: "5 Ω is the lamp itself. What's left of the total for the rheostat?" },
                ],
              },
            ],
            wrong: "Use R = V/I for the whole path first. Then take away what the lamp already brings.",
            working: ["R = V/I = 6 ÷ 0.5 = 12 Ω in all", "The lamp is 5 Ω, so the rheostat adds 12 − 5 = 7 Ω"],
          },
          hints: [
            "Ohm's law works for the whole path: R = V/I. Then the lamp and the rheostat share that total.",
            "6 ÷ 0.5 is 12 Ω in all, and the lamp is 5 Ω of it. Put the rheostat in the empty gap at the top and slide it to what's left.",
          ],
          show: [
            "For the whole path, R = V/I, which is `6 ÷ 0.5 = 12 Ω`.",
            "The lamp already gives 5 Ω, so the rheostat must give `12 − 5 = 7 Ω`.",
            "Put the rheostat in the empty gap in the top row, between the ammeter and the lamp.",
            "Tap the rheostat on the board and slide it down to 7 Ω.",
            "Key in, and the ammeter should read 0.50 A.",
          ],
          done: "Half an ampere, to the hair. You worked it out on paper, and the bench agrees.",
          answer: { place: [["h:1:0", 0]], set: ["h:1:0", 7] },
        },
        {
          kind: "say",
          lines: [
            { who: "narration", text: "The lamp comes up slowly, gold on the painted curtain. The puppets turn round. Forty children forget they were ever in the dark." },
            { who: "babu", text: "Beginner's luck. Wait until you reach the fairy lights." },
            { who: "pinky", text: "Two stalls! And the rest?" },
            { who: "bua", text: "Most of them hang on one line. Find the right five faults and the others will follow. Come. What do we say first?" },
          ],
        },
      ],
    },
  ],
  learned: [
    { text: "Current flows only round a closed path. Break it anywhere and everything stops.", ref: "11.1" },
    { text: "Current is charge per second, I = Q/t. 0.3 A for 10 minutes is 180 C.", ref: "11.1" },
    { text: "A cell gives energy to each coulomb, V = W/Q. 3 V is 3 joules each.", ref: "11.2" },
    { text: "An ammeter goes in series, a voltmeter goes in parallel.", ref: "11.1, 11.2" },
    { text: "You can read a circuit diagram, and the long line of a cell is its + end.", ref: "11.3" },
    { text: "For a metallic wire at a steady temperature, V = IR, and the V–I graph is a straight line through zero.", ref: "11.4" },
    { text: "A rheostat changes the current without changing the cells.", ref: "11.4" },
  ],
  soon: [
    { id: "bangles", name: "The bangle stall" },
    { id: "gate", name: "The fairy-light gate" },
    { id: "food", name: "The food lane" },
    { id: "jalebi", name: "The jalebi stove" },
    { id: "mainbox", name: "The main box" },
  ],
};
