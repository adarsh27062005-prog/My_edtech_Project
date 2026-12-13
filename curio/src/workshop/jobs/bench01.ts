/** Light Up the Mela. NCERT Class 10 Science, Chapter 11: Electricity. Facts: docs/bench-01-electricity.md. */
import type { Board, Part } from "../circuit";
import { drawn } from "../drawing";
import type { Job, Stall } from "../types";
import { bangles } from "./bangles";
import { food } from "./food";
import { gate } from "./gate";
import { jalebi } from "./jalebi";
import { mainbox, wheel } from "./mainbox";
import { bet, proofsOf, withNight } from "./night";
import { ammeter, battery, cell, key, smallLamp, strip, voltmeter, wire } from "./parts";

const torchLamp = (): Part => ({ kind: "bulb", name: "lamp", tag: "lamp", ohms: 10, amps: 0.3, fixed: true });
/** Its resistance stays "? Ω" on the bench until the player has worked it out. */
const dimmer = (known = false): Part => ({ kind: "resistor", name: "dimmer wire", tag: "dimmer", ohms: 5, fixed: true, label: known ? undefined : "? Ω" });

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

/** A resistor with one meter in its path and one across it, right or wrong. */
const meterDiagram = (inPath: "ammeter" | "voltmeter", across: "ammeter" | "voltmeter"): Board => ({
  "h:1:0": { kind: across, name: across },
  "v:1:0": wire(),
  "v:2:0": wire(),
  "h:0:1": { kind: inPath, name: inPath },
  "h:1:1": dimmer(),
  "v:0:1": wire(),
  "v:2:1": wire(),
  "h:0:2": key(true),
  "h:1:2": battery(6),
});

/** Bua's test bench: n cells along the bottom, the dimmer wire with both meters on it. */
export const ohmBoard = (cells: number, known = false): Board => ({
  ...Object.fromEntries([0, 1, 2, 3].map((c) => [`h:${c}:2`, c < cells ? cell(false, true) : wire()])),
  "v:0:1": wire(),
  "v:4:1": wire(),
  "h:0:1": key(),
  "h:1:1": ammeter(true),
  "h:2:1": dimmer(known),
  "h:3:1": wire(),
  "v:2:0": wire(),
  "h:2:0": voltmeter(true),
  "v:3:0": wire(),
});

const taught: Stall[] = [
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
          { who: "bua", text: "First we need light, and my torch is dead. But I don't let anyone mend what they don't understand. Sit. Five minutes on the practice board, then the torch is yours." },
        ],
      },
      {
        kind: "lesson",
        id: "l-circuit",
        title: "Lesson: what a circuit is",
        size: { cols: 3, rows: 2 },
        board: { "h:0:0": cell(false, true), "h:1:0": strip(), "v:0:0": wire(), "v:2:0": wire(), "h:0:1": key(), "h:1:1": smallLamp() },
        steps: [
          { say: "This is a cell. It pushes charge out of its + end, the red one.", point: ["h:0:0"] },
          { say: "This is a lamp. It glows when charge moves through it.", point: ["h:1:1"] },
          { say: "And this is a key. It's a switch: in is on, out is off.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
          { say: "It glows! See the moving dots? That's the charge. It leaves the + end, goes through the lamp, and comes back to the − end." },
          { say: "Charge on the move is called electric current. Now watch what one gap does to it.", tap: { gap: "h:0:1", label: "Tap the key to take it out.", key: true } },
          { say: "Dark. The dots stopped everywhere, not only at the key. Now the key is out, so it's safe to touch things.", tap: { gap: "h:1:0", label: "Tap this strip to take it off.", off: true } },
          { say: "The strip is gone. Let's see if the lamp minds.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
          { say: "Nothing. The key is in, but there's still a gap at the top. Charge can't jump over a gap.", tap: { gap: "h:0:1", label: "Key out before you touch. Tap it.", key: true } },
          { say: "Now close the gap.", tap: { gap: "h:1:0", label: "Tap the gap to put the strip back.", put: strip() } },
          { say: "No gaps left except the key.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
          { say: "And it's back. A path with no gaps, from the + end all the way round to the − end, is called a circuit." },
        ],
        rule: "Charge flows only round a closed path. One gap anywhere, and it stops everywhere.",
      },
      {
        kind: "build",
        id: "first-gap",
        prompt: "Your turn. This lamp won't light because one strip is missing. Put it back, then put the key in.",
        remember: "charge flows only round a closed path, with no gaps.",
        size: { cols: 4, rows: 2 },
        board: {
          "h:0:0": cell(false, true),
          "h:1:0": wire(),
          "h:2:0": wire(),
          "v:0:0": wire(),
          "v:3:0": wire(),
          "h:0:1": key(),
          "h:2:1": smallLamp(),
        },
        tray: [{ part: strip(), n: 1 }],
        goal: { kind: "lit", of: "lamp", switched: true },
        checks: [
          { text: "No gaps in the path", test: "path" },
          { text: "The lamp glows", test: "lit" },
        ],
        hints: [
          "Start at the + end of the cell and follow the copper round with your finger. Where does it stop?",
          "The gap is in the bottom row, between the key and the lamp. Tap the brass strip in the tin, then tap that gap.",
        ],
        show: ["Follow the path from the cell: across the top, down the right side, through the lamp. Then it stops.", "Tap the brass strip in Bua's tin. Now it's in your hand.", "Tap the gap between the lamp and the key.", "Press Put the key in."],
        done: "First one mended. You found the gap and you closed it. That is half of my job.",
        answer: { place: [["h:1:1", 0]] },
      },
      {
        kind: "lesson",
        id: "l-cells",
        title: "Lesson: which way round a cell goes",
        size: { cols: 4, rows: 2 },
        board: loop(cell(), { "h:0:0": cell(false, true) }),
        steps: [
          { say: "My torch uses two cells. Volts tell you how hard a cell pushes. Two cells in a row push together: 1.5 and 1.5 make 3 volts.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
          { say: "Bright. Both + ends point the same way, so both cells push the charge the same way round.", tap: { gap: "h:0:1", label: "Tap the key to take it out.", key: true } },
          { say: "Now let's do it wrong on purpose.", tap: { gap: "h:1:0", label: "Tap the second cell to turn it round.", turn: true } },
          { say: "Look. The two red + ends face each other.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
          { say: "Dark, and there isn't a single gap! One cell pushes one way, the other pushes back just as hard. Nobody wins, so nothing moves.", tap: { gap: "h:0:1", label: "Tap the key to take it out.", key: true } },
          { say: "So we turn it back.", tap: { gap: "h:1:0", label: "Tap the second cell to turn it round.", turn: true } },
          { say: "That's right again: the + of one cell meets the − of the next." },
        ],
        rule: "Cells in a row must all face the same way: + of one to − of the next. Then their volts add up.",
      },
      {
        kind: "build",
        id: "torch-fix",
        prompt: "Now my torch. It has both troubles: a gap in the path, and a cell the wrong way round. Find them.",
        remember: "tap a strip and then a gap to place it. Tap a cell to turn it round.",
        checks: [
          { text: "No gaps in the path", test: "path" },
          { text: "Both cells face the same way", test: "cells" },
          { text: "The lamp glows", test: "lit" },
        ],
        size: { cols: 4, rows: 2 },
        board: torch,
        tray: [{ part: strip(), n: 1 }],
        goal: { kind: "lit", of: "lamp", switched: true },
        hints: [
          "Follow the path round with your finger, as you did before. Where does it stop? Then look at the two red + ends.",
          "Two faults. There's an empty gap in the top row with no strip in it, and the second cell faces the wrong way. Tap that cell and turn it round.",
        ],
        show: [
          "Charge needs a closed path, with no gap anywhere. Look along the top row: the gap on the right is empty.",
          "Tap the brass strip in the tin, then tap that empty gap.",
          "Now the cells. A cell pushes charge out of its + end. These two have their + ends facing each other, so they cancel: `1.5 V − 1.5 V = 0 V`.",
          "Tap the second cell and choose Turn it round. Now they help each other: `1.5 V + 1.5 V = 3 V`.",
          "Press Put the key in.",
        ],
        done: "There it is! A closed path, and two cells pushing the same way. My old torch, back from the dead.",
        answer: { place: [["h:2:0", 0]], turn: ["h:1:0"] },
      },
      {
        kind: "say",
        lines: [
          { who: "pinky", text: "So the electricity comes out of the cell, goes to the lamp, and that's the end of it?" },
          { who: "bua", text: "If that was the end, why did one missing strip on the far side kill it? It has to come home again." },
          { who: "bua", text: "One thing to know. We say current runs from + round to −. The electrons inside are really going the other way. People chose the direction before anyone knew about electrons." },
          { who: "bua", text: "Now, I can't draw a picture of every torch in India. So electricians draw symbols. There are only a few. Let me show you." },
        ],
      },
      {
        kind: "lesson",
        id: "l-symbols",
        title: "Lesson: drawing a circuit",
        steps: [
          { say: "A wire or a strip is just a line. Easy.", symbol: strip() },
          { say: "A cell is two lines. The long thin one is the + end. The short thick one is the − end.", symbol: cell() },
          { say: "A key is a small pair of brackets. A dot between them means the plug is in.", symbol: key() },
          { say: "And a lamp is a circle with its wire curled inside.", symbol: { ...torchLamp() } },
        ],
        rule: "Line: wire. Two lines: cell, and the long one is +. Brackets: key. Circle: lamp.",
      },
      {
        kind: "choice",
        id: "torch-diagram",
        prompt: "Which circuit diagram is the torch you just mended?",
        remember: "the long line of a cell is its + end. The brackets are the key, the circle is the lamp.",
        options: [
          {
            diagram: loop(cell()),
            right: true,
            reply: "Yes. Two cells the same way round, the key, and the lamp, all in one loop. The long line of a cell is always its + end.",
          },
          {
            diagram: loop(cell(true)),
            reply: "Look at the cells. The long line is the + end, and here the two long lines face each other. That's the torch before you turned the cell round.",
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
          { who: "bua", text: "You can. Our apprentice will build you a lantern, from an empty board." },
          { who: "bua", text: "But first, the one mistake I never want to see. Watch this. We will do it once, on purpose, with small cells." },
        ],
      },
      {
        kind: "lesson",
        id: "l-short",
        title: "Lesson: the short circuit",
        size: { cols: 4, rows: 2 },
        board: loop(cell(false, true), { "h:0:0": cell(false, true) }),
        steps: [
          { say: "Here is the torch circuit, all correct.", tap: { gap: "h:0:1", label: "Tap the key to put it in.", key: true } },
          { say: "All the charge has to go through the lamp, and the lamp holds it back a little. That holding back is called resistance.", tap: { gap: "h:0:1", label: "Tap the key to take it out.", key: true } },
          { say: "Now I give the charge a second road, one that skips the lamp.", tap: { gap: "v:2:0", label: "Tap the gap to put a strip there.", put: strip() } },
          { say: "Which road would you take? The one with the lamp, or the empty one?", tap: { gap: "h:0:1", label: "Tap the key, and stand back.", key: true } },
          { say: "Bang! The charge took the empty road. With nothing to hold it back, far too much rushed round at once. The key jumped out. That is a short circuit.", point: ["v:2:0"] },
          { say: "So we never leave a shortcut on the board.", tap: { gap: "v:2:0", label: "Tap the strip to take it off.", off: true } },
          { say: "Good. One more thing. From now on, before the key goes in, tell me what will happen. If you're wrong, no shame. That's how you learn the board." },
        ],
        rule: "Charge must go through the lamp. An empty road from + straight back to − is a short circuit.",
      },
      {
        kind: "build",
        id: "lantern",
        predict: true,
        prompt: "Build Pinky a lantern from this diagram. Start with the cells, then close the path with strips.",
        remember: "no gaps, no shortcuts, and both cells facing the same way.",
        plan: lantern,
        size: { cols: 4, rows: 3 },
        board: { "h:1:0": torchLamp(), "h:1:2": key() },
        tray: [
          { part: cell(), n: 2 },
          { part: strip(), n: 4 },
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
          { who: "pinky", text: "It works! How much electricity does it use?" },
          { who: "bua", text: "Good question, wrong words. Ask how much charge goes through it. That, we can count." },
        ],
      },
      {
        kind: "lesson",
        id: "l-charge",
        title: "Lesson: counting charge",
        steps: [
          { say: "We count charge in coulombs, C. Current says how many coulombs go past each second. It's measured in amperes, A.", write: "1 A means 1 C every second" },
          { say: "How much is a coulomb? One electron carries almost nothing: 1.6 × 10⁻¹⁹ C. It takes about six million million million of them to make one coulomb.", write: "1 C is about 6 × 10¹⁸ electrons" },
          { say: "Say a big lamp takes 2 A. In one second, 2 coulombs go through it.", write: "in 1 s: 2 C" },
          { say: "In 3 seconds, three times as many.", write: "in 3 s: 2 × 3 = 6 C" },
          { say: "So you multiply the current by the time. We write Q for charge, I for current, t for time.", write: "Q = I × t" },
          { say: "One trap. An ampere counts each second, so minutes must become seconds first.", write: "2 minutes = 2 × 60 = 120 s" },
          { say: "And small currents have small names. A thousandth of an ampere is a milliampere. A millionth is a microampere.", write: "1 mA = 10⁻³ A, and 1 µA = 10⁻⁶ A" },
        ],
        rule: "Charge = current × time. Q = I × t, with the time in seconds. (Your textbook writes it I = Q/t.)",
      },
      {
        kind: "number",
        id: "charge",
        done: "180 coulombs. That's about a thousand million million million electrons, for one small lamp.",
        remember: "Q = I × t, with the time in seconds.",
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
          { who: "bua", text: "Water in a flat pipe sits still too. It wants a height difference. Charge wants a difference in potential, and that is what a cell makes. We measure it in volts." },
        ],
      },
      {
        kind: "lesson",
        id: "l-volts",
        title: "Lesson: what a volt means",
        steps: [
          { say: "A cell gives energy to the charge it pushes. Energy is counted in joules, J. Volts tell you how many joules each coulomb gets.", write: "1 V means 1 J for each coulomb" },
          { say: "Take a 2 V battery. Every coulomb that goes round gets 2 joules.", write: "1 C gets 2 J" },
          { say: "Send 10 coulombs, and the battery gives ten times that.", write: "10 C get 2 × 10 = 20 J" },
          { say: "So you multiply the volts by the charge. We write W for the energy, because the cell does work.", write: "W = V × Q" },
        ],
        rule: "Volts are joules for each coulomb. W = V × Q. (Your textbook writes it V = W/Q.)",
      },
      {
        kind: "number",
        id: "work",
        done: "540 joules. That's what two small cells give up, so that Pinky can see for ten minutes.",
        remember: "W = V × Q. 3 V means 3 joules for each coulomb.",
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
          ...bet,
          { who: "bua", text: "This lamp is worked through a dimmer wire. Before you trust any wire, measure it. For that you need two meters, and each one has its own place." },
          { who: "pinky", text: "Can't they just go anywhere near the wire?" },
          { who: "bua", text: "That is how I lost my last ammeter. Practice board first." },
        ],
      },
      {
        kind: "lesson",
        id: "l-meters",
        title: "Lesson: two meters",
        size: { cols: 3, rows: 3 },
        board: { "h:0:2": key(), "h:1:2": cell(false, true), "v:0:1": wire(), "v:2:1": wire(), "h:1:1": smallLamp() },
        steps: [
          { say: "An ammeter measures current: how much charge goes past each second. To count people through a gate, you stand in the gateway. So the ammeter stands in the path itself.", tap: { gap: "h:0:1", label: "Tap the gap to put the ammeter in it.", put: ammeter(true) } },
          { say: "Now the charge can't get round without passing through the ammeter. We say it is in series with the lamp.", tap: { gap: "h:0:2", label: "Tap the key to put it in.", key: true } },
          { say: "0.30 A. They share one path, so that is the lamp's current too.", tap: { gap: "h:0:2", label: "Tap the key to take it out.", key: true } },
          { say: "A voltmeter is different. It compares two points. So it must touch both ends of the lamp. One end first.", tap: { gap: "v:1:0", label: "Tap the gap to put a strip there.", put: wire() } },
          { say: "Then the other end.", tap: { gap: "v:2:0", label: "Tap the gap to put a strip there.", put: wire() } },
          { say: "And the voltmeter goes between them.", tap: { gap: "h:1:0", label: "Tap the gap to put the voltmeter there.", put: voltmeter(true) } },
          { say: "See the shape? The voltmeter sits across the lamp, on a side road of its own. We say it is in parallel.", tap: { gap: "h:0:2", label: "Tap the key to put it in.", key: true } },
          { say: "1.50 V across the lamp. That is the full push of one cell." },
          { say: "Never swap them. An ammeter is almost a plain wire. Put it across the lamp and you have made a shortcut. You know what happens then." },
        ],
        rule: "Ammeter: in the path, in series. Voltmeter: across the two ends, in parallel.",
      },
      {
        kind: "build",
        id: "meters",
        predict: true,
        prompt: "Your turn, with the dimmer wire. Put the ammeter in its path and the voltmeter across it.",
        remember: "ammeter in the path, in series. Voltmeter across the two ends, in parallel.",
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
          { part: wire(false), n: 2 },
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
          { who: "bua", text: "One reading is only gossip. Push harder with more cells, push softer with fewer, and see how the wire answers. Look for the pattern." },
        ],
      },
      {
        kind: "lesson",
        id: "l-resistance",
        title: "Lesson: measuring resistance",
        steps: [
          { say: "Every wire holds charge back a little. That's its resistance, R. We count it in ohms, and the sign for ohms is Ω." },
          { say: "Why does it hold back? The electrons have to squeeze past the atoms of the metal, and the atoms pull at them. Copper lets them by easily: a good conductor. Rubber hardly lets any through: an insulator. A part made to have some resistance is called a resistor." },
          { say: "To find it, push with some volts, see how many amperes get through, and divide. Volts on top.", write: "R = V ÷ I" },
          { say: "Take some other wire. 2 volts push 0.5 ampere through it. How many halves are there in 2? Four. So it's a 4 ohm wire.", write: "R = 2 ÷ 0.5 = 4 Ω" },
          { say: "Turn the same rule round and it tells you the current.", write: "I = V ÷ R" },
          { say: "Put 8 volts on that 4 ohm wire, and 2 amperes should flow.", write: "I = 8 ÷ 4 = 2 A" },
          { say: "But that only works if R stays the same when you push harder. Does it? Don't believe me. Test it." },
        ],
        rule: "R = V ÷ I, in ohms (Ω). Turned round: I = V ÷ R.",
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
          prompt: "So I = V ÷ R, and R is 5 Ω. What will the ammeter read with 4 cells?",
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
        remember: "I = V ÷ R.",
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
          { who: "bua", text: "You will hold your tongue. Apprentice, there is a better way. In my trunk is a rheostat." },
        ],
      },
      {
        kind: "lesson",
        id: "l-rheostat",
        title: "Lesson: the rheostat",
        size: { cols: 3, rows: 2 },
        board: {
          "h:0:0": { kind: "rheostat", name: "rheostat", ohms: 20, max: 20, fixed: true },
          "h:1:0": { ...smallLamp(), showOhms: true },
          "v:0:0": ammeter(true),
          "v:2:0": wire(),
          "h:0:1": { ...key(), closed: true },
          "h:1:1": battery(3),
        },
        steps: [
          { say: "This is a rheostat: a resistance you can change. It's at 20 Ω now, and the lamp is very dim.", point: ["h:0:0"] },
          { say: "Slide it down and watch the lamp and the ammeter.", slide: { gap: "h:0:0", by: 5, to: 5, label: "Slide down by 5 Ω" } },
          { say: "Less resistance, more current, brighter lamp. And the battery never changed.", write: "battery: 3 V" },
          { say: "The lamp and the rheostat share one path, so the charge must get through both. Their resistances add up.", write: "5 + 5 = 10 Ω in all" },
          { say: "Then Ohm's law works for the whole path. Check the ammeter: it agrees.", write: "I = V ÷ R = 3 ÷ 10 = 0.3 A" },
          { say: "Now backwards. Suppose I want only 0.2 A. How much resistance do I need in all?", write: "R = V ÷ I = 3 ÷ 0.2 = 15 Ω in all" },
          { say: "The lamp already brings 5 of it. The rheostat must bring the rest.", write: "15 − 5 = 10 Ω on the rheostat" },
        ],
        rule: "First find the total: R = V ÷ I. Then take away the lamp's resistance. What's left is for the rheostat.",
      },
      {
        kind: "build",
        id: "dimmer",
        predict: true,
        remember: "total R = V ÷ I. Then take away the lamp's resistance.",
        prompt: "The lamp is 5 Ω and needs exactly 0.5 A. The battery is 6 V. Add the rheostat and set it.",
        size: { cols: 4, rows: 3 },
        board: {
          "h:0:2": key(),
          "h:1:2": battery(6),
          "h:2:2": wire(),
          "v:0:1": wire(),
          "v:3:1": wire(),
          "v:0:0": wire(),
          "v:3:0": wire(),
          "h:0:0": ammeter(true),
          "h:2:0": { kind: "bulb", name: "puppets' lamp", tag: "lamp", ohms: 5, amps: 0.5, fixed: true, showOhms: true },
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
          { who: "pinky", text: "Ammeter, voltmeter, rheostat... how do you draw all those? You only showed us four symbols." },
          { who: "bua", text: "Sharp girl. Here are the rest. After this, you can read any circuit in your book." },
        ],
      },
      {
        kind: "lesson",
        id: "l-symbols-2",
        title: "Lesson: the rest of the symbols",
        steps: [
          { say: "Several cells in a row make a battery. So you draw the cell's two lines again and again.", symbol: battery(6) },
          { say: "A resistor is a zigzag. It looks like hard work, and it is.", symbol: dimmer() },
          { say: "A rheostat is the same zigzag with an arrow across it. The arrow means you can change it.", symbol: { kind: "rheostat", name: "rheostat", ohms: 8, max: 20 } },
          { say: "An ammeter is a circle with an A in it.", symbol: ammeter() },
          { say: "And a voltmeter is a circle with a V.", symbol: voltmeter() },
          { say: "Where wires are joined together, put a dot.", symbol: "joint" },
          { say: "Where one wire only passes over another, and they don't touch, draw a little bridge.", symbol: "cross" },
        ],
        rule: "Zigzag: resistor. Zigzag and arrow: rheostat. A in a circle: ammeter. V in a circle: voltmeter. Dot: joined. Bridge: not joined.",
      },
      {
        kind: "choice",
        id: "meter-diagram",
        prompt: "Which diagram would measure the resistor correctly: its current, and the voltage across it?",
        remember: "ammeter in the path, in series. Voltmeter across the two ends, in parallel.",
        options: [
          {
            diagram: meterDiagram("voltmeter", "ammeter"),
            reply: "Here they've changed places. The voltmeter stands in the path and lets almost nothing through, and the ammeter lies across the resistor like a plain wire.",
          },
          {
            diagram: meterDiagram("ammeter", "voltmeter"),
            right: true,
            reply: "Yes. The A stands in the one path that goes through the resistor. The V sits on a side road, joined to its two ends.",
          },
          {
            diagram: meterDiagram("ammeter", "ammeter"),
            reply: "Both circles say A. The one lying across the resistor is almost a plain wire, so it makes a shortcut. Something else belongs there.",
          },
        ],
        hints: ["Find the zigzag. Which circle is in the same line, and which is across it?", "The A must be in line with the zigzag. The V must be on the branch above it."],
        show: ["The zigzag is the resistor.", "The ammeter counts its current, so the A has to stand in the same path.", "The voltmeter compares its two ends, so the V has to be on a branch across it.", "Only one diagram has both."],
      },
      {
        kind: "draw",
        id: "draw-meter",
        prompt: "Now draw it yourself: a cell, a key, an ammeter and a resistor in one loop, and a voltmeter across the resistor.",
        remember: "the ammeter stands in the path, and the voltmeter goes across.",
        size: { cols: 4, rows: 3 },
        tools: ["wire", "cell", "key", "resistor", "ammeter", "voltmeter"],
        spec: { parts: { cell: 1, key: 1, resistor: 1, ammeter: 1, voltmeter: 1 }, joined: "one", volts: "one" },
        hints: [
          "Draw the loop first. The cell, the key, the ammeter and the resistor, one after another, until you are back at the cell.",
          "The voltmeter comes last. Put it above the resistor, then a wire down each side, to the resistor's two ends.",
        ],
        show: [
          "Use the middle row and the bottom row for the loop. Put the cell in the bottom row.",
          "Put the resistor in the middle row, with the ammeter beside it. Fill the rest of the loop with the key and wires.",
          "Now the voltmeter: the top row, straight above the resistor.",
          "Join it with one wire down on each side, to the two ends of the resistor.",
        ],
        done: "Anyone who knows the symbols can build from that. The loop first, the voltmeter last.",
        answer: drawn({ "h:0:2": "wire", "h:1:2": "cell", "h:2:2": "key", "v:0:1": "wire", "v:3:1": "wire", "h:0:1": "ammeter", "h:1:1": "resistor", "h:2:1": "wire", "v:1:0": "wire", "h:1:0": "voltmeter", "v:2:0": "wire" }),
      },
      {
        kind: "say",
        lines: [
          { who: "narration", text: "The lamp comes up slowly, gold on the painted curtain. The puppets turn round. Forty children forget they were ever in the dark." },
          { who: "babu", text: "Beginner's luck. Wait until you reach the fairy lights." },
          { who: "pinky", text: "Two stalls! And the rest?" },
          { who: "bua", text: "Most of the others hang on five bad faults. Mend those five, and the rest will follow. Come. What do we say first?" },
        ],
      },
    ],
  },
  bangles,
  gate,
  food,
  jalebi,
  mainbox,
  wheel,
];
const stalls = taught.map(withNight);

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
    chachi: { name: "Bangle Chachi", color: "#b9d68c" },
    halwai: { name: "Halwai Motilal", color: "#f0a27c" },
  },
  stalls,
  proofs: proofsOf(stalls),
  learned: [
    { text: "Current flows only round a closed path. Break it anywhere and everything stops.", ref: "11.1" },
    { text: "Current is charge per second: I = Q/t. 0.3 A for 10 minutes is 180 C.", ref: "11.1" },
    { text: "A cell gives energy to each coulomb: V = W/Q. 3 V is 3 joules each.", ref: "11.2" },
    { text: "An ammeter goes in series, a voltmeter goes in parallel, and you can read both in a circuit diagram.", ref: "11.1 to 11.3" },
    { text: "Ohm's law: for a metallic wire at a steady temperature, V = IR. The V–I graph is a straight line through zero.", ref: "11.4" },
    { text: "A longer wire has more resistance and a thicker one has less: R = ρl/A. ρ depends on the material.", ref: "11.5" },
    { text: "Copper and aluminium for lines, alloys for heaters, tungsten for filaments.", ref: "11.5" },
    { text: "Series: the same current everywhere, the volts are shared, Rs = R₁ + R₂ + R₃. One break stops everything.", ref: "11.6.1" },
    { text: "Parallel: full volts on every branch, the currents add up, 1/Rp = 1/R₁ + 1/R₂ + 1/R₃.", ref: "11.6.2" },
    { text: "Joule's law: H = I²Rt. Double the current makes four times the heat.", ref: "11.7" },
    { text: "A fuse stands in series and melts when the current passes its rating. 7 A needs a 10 A fuse.", ref: "11.7.1" },
    { text: "Power: P = VI = I²R = V²/R. Units are kilowatts × hours, and 1 kW h = 3.6 × 10⁶ J.", ref: "11.8" },
  ],
};
