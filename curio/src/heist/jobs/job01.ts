/**
 * Job 1: The Two-Line Job. NCERT Class 10 Mathematics, Chapter 3,
 * "Pair of Linear Equations in Two Variables". Design and fact sheet: docs/job-01-pair-of-linear-equations.md.
 * The story is invented frame; every problem is our own, and every answer is checked by
 * scripts/check-heist-math.ts and scripts/check-heist-job.ts.
 */
import type { Job } from "../types";
import { agesLesson, clueLesson, digitsLesson, eliminateLesson, meetLesson, pointsLesson, ratioLesson, substituteLesson, vanishLesson } from "./lessons01";

const XY: [string, string] = ["x", "y"];

export const job01: Job = {
  id: "job01",
  title: "The Two-Line Job",
  tagline: "A stolen deed. A mansion full of locks. Every lock runs on two equations.",
  source: "NCERT Class 10 Mathematics, Chapter 3",
  chapter: "Pair of Linear Equations in Two Variables",

  characters: {
    nani: { name: "Nani", art: "nani", faces: "right", color: "#e3a048" },
    bunty: { name: "Bunty", art: "bunty", faces: "left", color: "#7fb7c9" },
    seth: { name: "Seth Bhandari", art: "seth", faces: "left", color: "#c75b4a" },
  },

  rooms: [
    // ------------------------------------------------------------------ 0
    {
      id: "hideout",
      name: "The Rooftop",
      place: "heist-hideout",
      blurb: "Nani's tea stall. The plan.",
      teaches: "3.1",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "narration", text: "Bombay, 1975. The monsoon has been falling for three days." },
            { who: "nani", text: "So you're the Brain. Sit. Drink your chai before it goes cold." },
            { who: "nani", text: "Seth Bhandari has tricked the Shanti Nagar girls' school out of the deed to its land." },
            { who: "nani", text: "At dawn he auctions that land. Tonight, we take the deed back from his vault." },
            { who: "bunty", text: "Two hundred girls study at that school, Nani. Where do they go if he sells it?" },
            { who: "nani", text: "Nowhere. That is why we go tonight, not tomorrow." },
            { who: "narration", text: "Down in the street, a black Ambassador rolls past, slowly. Seth's driver, watching the stall." },
            { who: "bunty", text: "Every lock in that house runs on maths. That's why we need you." },
            { who: "nani", text: "One rule, Brain. Two unknowns need two clues. Remember that and you'll be fine." },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ 1
    {
      id: "gate",
      name: "The Gate",
      place: "heist-gate",
      blurb: "Count the guards. Plot the beams.",
      teaches: "3.1, 3.2",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "bunty", text: "I listened outside the guard hut. Twelve guards on the night shift." },
            { who: "bunty", text: "And the garden has two more guards than the house." },
            { who: "nani", text: "The gate panel wants both numbers. First, name your unknowns." },
          ],
        },
        {
          kind: "vars",
          id: "gate-vars",
          prompt: "Two things we don't know. Give each one a letter.",
          letters: XY,
          things: { house: "guards in the house", garden: "guards in the garden" },
        },
        clueLesson,
        {
          kind: "write",
          id: "gate-total",
          clue: "“Twelve guards on the night shift.”",
          prompt: "Write this clue as an equation.",
          letters: XY,
          answers: ["{house} + {garden} = 12"],
          mistakes: [
            { eq: "{house} = 12", say: "That puts all twelve in the house. Some are in the garden too." },
            { eq: "{garden} - {house} = 12", say: "That's a difference. Twelve is the total: everyone, house and garden together." },
          ],
          otherwise: "Every guard is either in the house or in the garden. What do the two numbers add up to?",
          hints: ["Each guard is in exactly one of the two places.", "House plus garden makes twelve: {house} + {garden} = 12."],
          show: [
            "Read the clue: “Twelve guards on the night shift.” It's about all the guards together.",
            "Each guard is either in the house ({house}) or in the garden ({garden}).",
            "So house guards plus garden guards make the whole twelve.",
            "In letters: `{house} + {garden} = 12`.",
          ],
        },
        {
          kind: "write",
          id: "gate-diff",
          clue: "“The garden has two more guards than the house.”",
          prompt: "Now the second clue.",
          letters: XY,
          answers: ["{garden} = {house} + 2"],
          mistakes: [
            { eq: "{house} = {garden} + 2", say: "That says the house has two more. Bunty said the garden has more." },
            { eq: "{garden} = 2{house}", say: "That says the garden has twice as many. The clue says two more, not twice." },
            { eq: "{garden} + {house} = 2", say: "That's a total of two. The clue compares the two places." },
          ],
          otherwise: "Which place has more guards, and how many more? Write the bigger number as the smaller one plus something.",
          hints: ["Take the house number and add two. What do you get?", "The garden is the house plus two: {garden} = {house} + 2."],
          show: [
            "This clue compares the two places, and the garden has more.",
            "“Two more than the house” means: take the house number and add 2.",
            "That gives the garden number, so garden = house + 2.",
            "In letters: `{garden} = {house} + 2`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "narration", text: "A torch beam swings along the wall. The three of you press flat against the wet bricks." },
            { who: "bunty", text: "Guard with a torch. He's humming an old film song." },
            { who: "nani", text: "Let him hum. A guard who sings is not a guard who listens." },
            { who: "bunty", text: "This is the gate's camera screen. Every equation shows up as a laser beam on it." },
            { who: "nani", text: "To draw a beam you need two points that fit its equation. Find two, and the line draws itself." },
          ],
        },
        pointsLesson,
        {
          kind: "plot",
          id: "gate-plot-1",
          prompt: "Place two points that fit  {house} + {garden} = 12.",
          equation: "x + y = 12",
          letters: XY,
          grid: { x: [0, 12], y: [0, 12] },
          slot: 0,
          hints: ["Pick any number for x, then work out what y must be.", "If x = 0, then y = 12. If x = 12, then y = 0. Place (0, 12) and (12, 0)."],
          show: [
            "Choose an easy value for x. Zero is the easiest.",
            "Put x = 0 in: 0 + y = 12, so y = 12. First point: `(0, 12)`.",
            "Now try x = 12: 12 + y = 12, so y = 0. Second point: `(12, 0)`.",
            "Click those two points. The beam draws itself through them.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "bunty", text: "One and eleven. Six and six. Ten and two. Every point on that beam fits the first clue." },
            { who: "nani", text: "One clue gives you a whole line of answers. The second clue picks one of them." },
          ],
        },
        {
          kind: "plot",
          id: "gate-plot-2",
          prompt: "Now place two points for the second clue.",
          equation: "{garden} = {house} + 2",
          shown: ["x + y = 12"],
          letters: XY,
          grid: { x: [0, 12], y: [0, 12] },
          slot: 1,
          hints: ["Choose a house number, then add two for the garden.", "Try the house at 0 and 4: that gives the garden 2 and 6."],
          show: [
            "Pick a house number. Zero is easy: {house} = 0.",
            "The garden has 2 more, so {garden} = 0 + 2 = 2.",
            "Pick another: {house} = 4 gives {garden} = 6.",
            "Place both points. x is across the screen and y is up, so check which letter is which.",
          ],
        },
        {
          kind: "cross",
          id: "gate-cross",
          prompt: "Only one point is on both beams. Click where they cross.",
          equations: ["x + y = 12", "{garden} = {house} + 2"],
          letters: XY,
          grid: { x: [0, 12], y: [0, 12] },
          ask: [
            { thing: "house", label: "Guards in the house" },
            { thing: "garden", label: "Guards in the garden" },
          ],
          hints: ["Follow both beams until they meet.", "They meet where the house has 5 and the garden has 7."],
          show: [
            "Follow the red beam with your eye, then the amber one.",
            "There is exactly one spot where they touch. That point fits both clues.",
            "Click it, then read it off: across first, then up.",
            "Check it in both equations before you trust it.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Five in the house, seven in the garden. Five and seven make twelve, and seven is two more than five." },
            { who: "nani", text: "Always check the answer against both clues. A good thief checks twice." },
            { who: "bunty", text: "Gate's open. Seven in the garden, so we go over the side wall and straight inside." },
            { who: "narration", text: "Over the side wall. Bunty lands in a flowerbed, and something crunches under him." },
            { who: "bunty", text: "Seth's prize roses. Sorry, roses." },
            { who: "nani", text: "Up. And watch your feet inside. Those beams don't scratch, they ring bells." },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: "hall",
      name: "The Laser Hall",
      place: "heist-laser-hall",
      blurb: "Three doors. Two beams each.",
      teaches: "3.2",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "bunty", text: "The long gallery. Every door has two laser beams across it." },
            { who: "bunty", text: "My cutter can kill both beams at once, but only if I hit them at the same point." },
            { who: "nani", text: "So for each door, Brain: where can Bunty cut? At one point, nowhere, or anywhere along the beam?" },
          ],
        },
        meetLesson,
        {
          kind: "hall",
          id: "hall-doors",
          prompt: "Read each door's beams. Where can the cutter hit both?",
          letters: XY,
          grid: { x: [0, 8], y: [0, 8] },
          doors: [
            { id: "A", label: "Door A", equations: ["2x - y = -2", "4x - 2y = -4"] },
            { id: "B", label: "Door B", equations: ["x + y = 2", "x + y = 5"] },
            { id: "C", label: "Door C", equations: ["x + y = 5", "2x - y = 1"] },
          ],
          wrongReads: {
            unique: {
              none: "Look again. The beams do meet, at one point.",
              infinite: "They aren't on top of each other. They cross once and then go separate ways.",
            },
            none: {
              unique: "Follow them across the whole screen. They never meet: they're parallel.",
              infinite: "They're side by side, not on top of each other. Parallel beams never touch.",
            },
            infinite: {
              unique: "Look closely: the two beams lie exactly on top of each other. They touch at every point, not just one.",
              none: "They do touch. They lie on top of each other all the way along.",
            },
          },
          hints: [
            "Crossing beams meet once. Parallel beams never meet. Beams on top of each other meet everywhere.",
            "Door A: the second equation is the first one doubled. Door B: both have x + y, with different totals. Door C: they cross at (2, 3).",
          ],
          show: [
            "Take one door at a time and look at its two beams.",
            "Cross once: the cutter hits both at one point.",
            "Side by side, never touching: nowhere. One exactly on top of the other: anywhere along the beam.",
            "Door A's second equation is the first one doubled. Doubling an equation doesn't move its line.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Crossing beams: exactly one solution. Parallel beams: no solution. One beam on top of the other: infinitely many." },
            { who: "nani", text: "Mathematicians call a pair with a solution consistent. A pair with no solution is inconsistent." },
            { who: "bunty", text: "Door C. One clean cut at (2, 3), and we're through." },
            { who: "narration", text: "The cutter hisses. Both red beams flicker and die at the same moment." },
            { who: "bunty", text: "Nani, where did you learn about beams like these?" },
            { who: "nani", text: "In 1952 I opened the Governor's own cupboard. With a mirror and a hairpin." },
            { who: "nani", text: "Ask me again when you're older. Now, the fuse room." },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: "fuses",
      name: "The Fuse Room",
      place: "heist-fuse-room",
      blurb: "Kill the cameras without drawing a thing.",
      teaches: "3.2 (Table 3.1)",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "bunty", text: "Camera fuses. Four pairs. A pair is live only if its two equations have a common solution." },
            { who: "bunty", text: "The guards change shift in five minutes. No time to draw graphs." },
            { who: "nani", text: "You don't need to draw. Write each equation as ax + by + c = 0 and compare the ratios." },
            { who: "nani", text: "a₁ over a₂, b₁ over b₂, c₁ over c₂. The ratios tell you what the lines would do." },
          ],
        },
        ratioLesson,
        {
          kind: "ratio",
          id: "fuse-ratios",
          prompt: "For each pair, work out the three ratios, then say what its lines do.",
          letters: XY,
          pairs: [
            { id: "1", label: "Fuse pair 1", equations: ["4x + 3y = 7", "2x - 5y = 1"] },
            { id: "2", label: "Fuse pair 2", equations: ["3x - 6y = 9", "x - 2y = 3"] },
            { id: "3", label: "Fuse pair 3", equations: ["5x + 10y = 12", "x + 2y = 3"] },
            { id: "4", label: "Fuse pair 4", equations: ["6x + 4y = 3", "9x + 6y = 2"] },
          ],
          remember: ["a₁/a₂ ≠ b₁/b₂: they cross", "a₁/a₂ = b₁/b₂ = c₁/c₂: the same line", "a₁/a₂ = b₁/b₂ ≠ c₁/c₂: parallel"],
          pullPrompt: "Pull every live fuse: every pair with at least one common solution.",
          hints: [
            "Move everything to one side first: 4x + 3y = 7 becomes 4x + 3y − 7 = 0, so c is −7.",
            "If a₁/a₂ ≠ b₁/b₂ the lines cross. If all three ratios are equal they're the same line. If only the first two are equal, they're parallel.",
          ],
          show: [
            "Pair 1: move everything to one side: `4x + 3y - 7 = 0` and `2x - 5y - 1 = 0`.",
            "So a₁ = 4, a₂ = 2, b₁ = 3, b₂ = −5, c₁ = −7, c₂ = −1.",
            "a₁/a₂ = 4/2 = 2, but b₁/b₂ = 3/(−5). Not equal, so the lines cross: live.",
            "Do the same for pairs 2, 3 and 4. Compare a₁/a₂ and b₁/b₂ first, then c₁/c₂.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Live means consistent: one solution, or infinitely many. Pair 2 was the same line written twice, so it's live too." },
            { who: "bunty", text: "Cameras are dark. Upstairs to the study." },
            { who: "narration", text: "On the stairs, a guard passes so close that Nani's sari brushes his sleeve. He never turns round." },
            { who: "bunty", text: "How did he not see you?" },
            { who: "nani", text: "Nobody looks twice at a grandmother, beta. It's my best tool." },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: "study",
      name: "The Study",
      place: "heist-study",
      blurb: "A door no graph can open, and a safe that opens to two ages.",
      teaches: "3.3, 3.3.1",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "narration", text: "The study door. Its lock has a small green screen with two beams on it." },
            { who: "bunty", text: "It wants the point where the beams cross. Easy, after the gate." },
          ],
        },
        {
          kind: "blur",
          id: "study-door",
          prompt: "Click the point where the two beams cross.",
          equations: ["2x + 3y = 8", "4x - 3y = 1"],
          letters: XY,
          grid: { x: [0, 5], y: [0, 5] },
          ask: "No grid point is on both beams. The crossing falls between the lines. What now?",
          options: [
            { text: "Click the nearest grid point and hope", reply: "Close isn't enough for a lock. No grid point is on both beams, so any one you pick is wrong." },
            { text: "Look closer and read it off the screen", reply: "Look as hard as you like: you can't read a number like 5/3 off a graph exactly." },
            { text: "Work it out with algebra instead", correct: true, reply: "Yes. Algebra gives the exact answer: x = 3/2 and y = 5/3." },
          ],
          hints: ["Zoom in on the crossing. Is it on a grid point?", "A graph can't show an exact answer like 5/3. Which choice gives an exact answer?"],
          show: [
            "Try to read the crossing: it sits between grid lines, near x = 1.5 and y = 1.7.",
            "A lock needs the exact numbers. A graph can't show 5/3 exactly.",
            "So the way in is algebra, which gives the exact answer.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "This is why we don't solve everything with graphs. When the answer isn't a whole number, a graph can only guess." },
            { who: "nani", text: "Algebra gives it exactly. I'll do this one: x is three halves, y is five thirds. Inside, you'll learn how." },
            { who: "narration", text: "The door clicks open. Behind a painting of Seth himself: a safe with two number dials." },
            { who: "bunty", text: "There's a brass plaque on the safe door." },
          ],
        },
        {
          kind: "intel",
          title: "The plaque",
          text: "“Four years ago, I was sixteen times as old as my grandson. Four years from now, I will be six times as old as he will be.”  S.B.",
          from: "bunty",
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Old men love their ages as codes. Let s be Seth's age today, and g his grandson's." },
          ],
        },
        agesLesson,
        {
          kind: "write",
          id: "study-past",
          clue: "“Four years ago, I was sixteen times as old as my grandson.”",
          prompt: "Write the first sentence as an equation in s and g.",
          letters: ["s", "g"],
          means: { s: "Seth's age today", g: "his grandson's age today" },
          answers: ["s - 4 = 16(g - 4)"],
          mistakes: [
            { eq: "s = 16g", say: "That compares their ages today (it's the same as s = 16g). Four years ago the grandson was g − 4, and all of that is multiplied by sixteen: 16(g − 4)." },
            { eq: "s - 4 = 16g", say: "Seth is four years younger, but the grandson is too. Four years ago he was g − 4." },
            { eq: "16(s - 4) = g - 4", say: "That makes the grandson sixteen times as old as Seth. It's the other way round." },
          ],
          otherwise: "Four years ago Seth was s − 4 and his grandson was g − 4. Which one was sixteen times the other?",
          hints: ["Four years ago, Seth's age was s − 4 and the grandson's was g − 4.", "Seth's age then equals sixteen times the grandson's then: s − 4 = 16(g − 4)."],
          show: [
            "“Four years ago” means take 4 away from each age now.",
            "Seth then: s − 4. Grandson then: g − 4.",
            "“Sixteen times as old”: Seth's age then = 16 × grandson's age then.",
            "So: `s - 4 = 16(g - 4)`.",
          ],
        },
        {
          kind: "write",
          id: "study-future",
          clue: "“Four years from now, I will be six times as old as he will be.”",
          prompt: "And the second sentence.",
          letters: ["s", "g"],
          means: { s: "Seth's age today", g: "his grandson's age today" },
          answers: ["s + 4 = 6(g + 4)"],
          mistakes: [
            { eq: "s + 4 = 6g + 4", say: "In four years the grandson is g + 4, and all of that is multiplied by six: 6(g + 4)." },
            { eq: "s + 4 = 6g", say: "The grandson gets four years older too: g + 4." },
          ],
          otherwise: "In four years Seth will be s + 4 and his grandson g + 4. Which is six times the other?",
          hints: ["Four years from now: Seth is s + 4, the grandson g + 4.", "s + 4 = 6(g + 4)."],
          show: [
            "“Four years from now” means add 4 to each age now: s + 4 and g + 4.",
            "Seth then will be 6 times his grandson then.",
            "So: `s + 4 = 6(g + 4)`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Now open it the substitution way. Get one letter on its own, put it into the other equation, and you're left with one unknown." },
          ],
        },
        substituteLesson,
        {
          kind: "solve",
          id: "study-safe",
          method: "substitute",
          title: "The safe",
          equations: ["s - 4 = 16(g - 4)", "s + 4 = 6(g + 4)"],
          letters: ["s", "g"],
          meaning: { s: "Seth's age", g: "his grandson's age" },
          hints: [
            "Equation (2) gives s easily: s + 4 = 6g + 24, so s = 6g + 20.",
            "Put s = 6g + 20 into equation (1): 6g + 20 − 4 = 16g − 64. That leaves only g.",
          ],
          show: [
            "Open the brackets in (2): `s + 4 = 6g + 24`.",
            "Take 4 from both sides: `s = 6g + 20`. Type this in step 1.",
            "Put 6g + 20 in place of s in (1): `6g + 20 - 4 = 16(g - 4)`.",
            "Tidy up: `6g + 16 = 16g - 64`, so `80 = 10g` and `g = 8`.",
            "Then s = 6 × 8 + 20, so `s = 68`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Sixty-eight and eight. Check: four years ago, 64 and 4, and 64 is sixteen fours. In four years, 72 and 12, and 72 is six twelves." },
            { who: "bunty", text: "Dials set. It's open! No deed though. Just a key marked VAULT." },
            { who: "bunty", text: "And the desk drawer has its own coin lock. There's a note on it." },
          ],
        },
        {
          kind: "intel",
          title: "The drawer note",
          text: "“3 gold coins and 2 silver coins weigh 40 g. 6 gold coins and 4 silver coins weigh 80 g. Set the dials to one gold coin and one silver coin.”",
          from: "bunty",
        },
        vanishLesson,
        {
          kind: "solve",
          id: "study-drawer",
          method: "substitute",
          title: "The drawer",
          equations: ["3x + 2y = 40", "6x + 4y = 80"],
          letters: XY,
          meaning: { x: "one gold coin (g)", y: "one silver coin (g)" },
          hints: [
            "From equation (1), 2y = 40 − 3x, so y = (40 − 3x)/2. Put that into equation (2).",
            "6x + 4·(40 − 3x)/2 = 80 becomes 6x + 80 − 6x = 80, so 80 = 80. The x has vanished.",
          ],
          show: [
            "From (1): `2y = 40 - 3x`, so y = (40 − 3x)/2. Type that in step 1.",
            "Put it into (2): 6x + 4 × (40 − 3x)/2 = 80.",
            "4 halves to 2, so 6x + 80 − 6x = 80. The x cancels out.",
            "You're left with 80 = 80: true, with no letter left. Every point on the line works.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Eighty equals eighty. True, but there's no x and no y left. The second clue is just the first one doubled." },
            { who: "nani", text: "Infinitely many answers fit, so the lock can't know which one you mean. It's a decoy. Leave it." },
            { who: "narration", text: "On the desk, Seth's diary lies open at tomorrow's page." },
            { who: "bunty", text: "Listen to this. “Auction at dawn. Builder pays double. School gone by Monday.”" },
            { who: "nani", text: "Let him write. A plan for land he doesn't own is just ink." },
            { who: "bunty", text: "Basement, then. The vault." },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: "vault",
      name: "The Vault",
      place: "heist-vault",
      blurb: "Two dials, one lever. Eliminate.",
      teaches: "3.3.2",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "narration", text: "The vault door: two great steel dials and a heavy lever." },
            { who: "bunty", text: "The guard's delivery ledger is on the desk. The dials want the weight of one big crate and one small crate." },
          ],
        },
        {
          kind: "intel",
          title: "The ledger",
          text: "Monday: 3 big crates and 4 small crates, 190 kg in all.\nThursday: 5 big crates and 2 small crates, 200 kg in all.",
          from: "bunty",
        },
        {
          kind: "say",
          lines: [{ who: "nani", text: "Let x be one big crate and y one small crate, in kilograms. Write both days down." }],
        },
        {
          kind: "write",
          id: "vault-mon",
          clue: "“Monday: 3 big crates and 4 small crates, 190 kg in all.”",
          prompt: "Monday's delivery as an equation.",
          letters: XY,
          means: { x: "weight of one big crate (kg)", y: "weight of one small crate (kg)" },
          answers: ["3x + 4y = 190"],
          mistakes: [{ eq: "4x + 3y = 190", say: "That's 4 big and 3 small. Monday was 3 big and 4 small." }],
          otherwise: "Three big crates weigh 3x. Four small ones weigh 4y. Together they make 190.",
          hints: ["Three big crates weigh 3 times x.", "3x + 4y = 190."],
          show: [
            "x is one big crate, so 3 big crates weigh 3 × x = 3x.",
            "y is one small crate, so 4 small crates weigh 4y.",
            "Together they weigh 190 kg: `3x + 4y = 190`.",
          ],
        },
        {
          kind: "write",
          id: "vault-thu",
          clue: "“Thursday: 5 big crates and 2 small crates, 200 kg in all.”",
          prompt: "And Thursday's.",
          letters: XY,
          means: { x: "weight of one big crate (kg)", y: "weight of one small crate (kg)" },
          answers: ["5x + 2y = 200"],
          mistakes: [{ eq: "2x + 5y = 200", say: "That's 2 big and 5 small. Thursday was 5 big and 2 small." }],
          otherwise: "Five big crates and two small crates together weigh 200.",
          hints: ["Five big crates weigh 5x.", "5x + 2y = 200."],
          show: [
            "5 big crates weigh 5x. 2 small crates weigh 2y.",
            "Together they weigh 200 kg: `5x + 2y = 200`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "This door is built for elimination. Multiply so one letter has the same number in both, then add or subtract to knock it out." },
          ],
        },
        eliminateLesson,
        {
          kind: "solve",
          id: "vault-door",
          method: "eliminate",
          title: "The vault door",
          equations: ["3x + 4y = 190", "5x + 2y = 200"],
          letters: XY,
          meaning: { x: "one big crate (kg)", y: "one small crate (kg)" },
          hints: [
            "Double equation (2) and y has 4 in both: 10x + 4y = 400.",
            "Now subtract equation (1) from the doubled one: 7x = 210.",
          ],
          show: [
            "Look at y: it has 4 in (1) and 2 in (2).",
            "Double (2) and both have 4y: `10x + 4y = 400`. Set the dials to 1 and 2.",
            "Both have +4y, so subtract (1) from the doubled (2): `7x = 210`.",
            "So `x = 30`. Put it back in (1): `90 + 4y = 190`, so `y = 25`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "bunty", text: "Thirty and twenty-five. The door's moving!" },
            { who: "narration", text: "The great door swings open. Cold air, and the smell of old paper and camphor." },
            { who: "nani", text: "Forty years of other people's things in here. Touch nothing that isn't ours." },
            { who: "bunty", text: "Wait. There's a second lock on the inner gate, with two equations stamped on it." },
          ],
        },
        {
          kind: "solve",
          id: "vault-decoy",
          method: "eliminate",
          title: "The inner gate",
          equations: ["x + 2y = 5", "3x + 6y = 12"],
          letters: XY,
          meaning: { x: "the first dial", y: "the second dial" },
          hints: [
            "Multiply equation (1) by 3 and x has 3 in both.",
            "3x + 6y = 15 minus 3x + 6y = 12 leaves 0 = 3. What does that mean?",
          ],
          show: [
            "x has 1 in (1) and 3 in (2). Multiply (1) by 3: `3x + 6y = 15`. Set the dials to 3 and 1.",
            "Subtract (2) from that: 15 − 12 leaves 0 = 3, and both letters are gone.",
            "0 = 3 is false. No x and y can make it true, so there is no solution.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Zero equals three. That's false, and there's no letter left. No solution at all: these lines are parallel." },
            { who: "nani", text: "That lock can never open. It's a trap for people who guess. The real catch is the latch underneath." },
            { who: "bunty", text: "Got it! And there's the deed box." },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: "box",
      name: "The Deed Box",
      place: "heist-vault",
      blurb: "Two digits. Two answers. Pick the right one.",
      teaches: "3.3 (Example 10)",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "narration", text: "Inside the vault: a small steel box with a two-digit lock." },
            { who: "bunty", text: "Something's scratched on the lid." },
          ],
        },
        {
          kind: "intel",
          title: "Scratched on the lid",
          text: "“The two digits add up to 9. They differ by 3.”",
          from: "bunty",
        },
        {
          kind: "say",
          lines: [{ who: "nani", text: "Let x be the tens digit and y the units digit. Then the number itself is 10x + y." }],
        },
        digitsLesson,
        {
          kind: "write",
          id: "box-sum",
          clue: "“The two digits add up to 9.”",
          prompt: "Write the first clue.",
          letters: XY,
          means: { x: "the tens digit", y: "the units digit" },
          answers: ["x + y = 9"],
          mistakes: [{ eq: "10x + y = 9", say: "That's the whole number. The clue is about the two digits." }],
          otherwise: "The tens digit plus the units digit is nine.",
          hints: ["Add the two digits.", "x + y = 9."],
          show: [
            "x is the tens digit and y is the units digit.",
            "“The two digits add up to 9”: tens digit + units digit = 9.",
            "In letters: `x + y = 9`.",
          ],
        },
        {
          kind: "write",
          id: "box-diff",
          clue: "“They differ by 3.”",
          prompt: "Write the second clue. Careful: which digit is bigger?",
          letters: XY,
          means: { x: "the tens digit", y: "the units digit" },
          answers: ["x - y = 3", "y - x = 3"],
          needAll: true,
          more: "Right. But the clue doesn't say which digit is bigger. Write the other possibility too.",
          otherwise: "The difference between the two digits is three.",
          hints: ["The bigger digit minus the smaller is 3, but we don't know which is bigger.", "Either x − y = 3 or y − x = 3. Write both."],
          show: [
            "“They differ by 3”: the bigger digit minus the smaller one is 3.",
            "We don't know which digit is bigger, so there are two possibilities.",
            "Tens digit bigger: `x - y = 3`. Units digit bigger: `y - x = 3`.",
            "Write both, one after the other.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "Two cases. Take the first one: x + y = 9 and x − y = 3. Use whichever method you like." },
          ],
        },
        {
          kind: "solve",
          id: "box-case-1",
          method: "choose",
          title: "Case 1",
          equations: ["x + y = 9", "x - y = 3"],
          letters: XY,
          meaning: { x: "the tens digit", y: "the units digit" },
          hints: ["Adding the two equations gets rid of y.", "2x = 12, so x = 6 and y = 3."],
          show: [
            "Add the two equations: the +y and the −y cancel.",
            "(x + y) + (x − y) = 9 + 3, so `2x = 12` and `x = 6`.",
            "Put x = 6 into x + y = 9: `6 + y = 9`, so `y = 3`.",
          ],
        },
        {
          kind: "answer",
          id: "box-case-2",
          prompt: "Now the other case: x + y = 9 and y − x = 3. What are the digits?",
          fields: [
            { label: "Tens digit x", value: "3" },
            { label: "Units digit y", value: "6" },
          ],
          check: ["3 + 6 = 9 ✓", "6 − 3 = 3 ✓"],
          wrong: "Those don't fit both equations. Add them: the x cancels this time.",
          hints: ["Adding the equations: 2y = 12.", "y = 6, so x = 3."],
          show: [
            "Add the equations: this time the −x and +x cancel.",
            "That leaves `2y = 12`, so `y = 6`.",
            "Then `x + 6 = 9`, so `x = 3`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "bunty", text: "So it's 63 or 36. Wait, there's one more scratch, right at the edge." },
            { who: "nani", text: "Write it as an equation first. The number, and the same number turned round." },
          ],
        },
        {
          kind: "write",
          id: "box-reverse",
          clue: "“Reverse me and I grow by 27.”",
          prompt: "Write the last clue. Use the whole number, not just its digits.",
          letters: XY,
          means: { x: "the tens digit", y: "the units digit" },
          answers: ["10y + x = 10x + y + 27"],
          mistakes: [
            { eq: "10x + y = 10y + x + 27", say: "That says the number is 27 more than its reverse, so it would shrink. It grows when you reverse it." },
            { eq: "x + y = 27", say: "That adds the two digits. The clue compares two whole numbers: 10x + y and its reverse, 10y + x." },
            { eq: "y - x = 27", say: "That compares the digits. The clue compares whole numbers: the reversed one is 10y + x." },
          ],
          otherwise: "The number is 10x + y. Turned round it is 10y + x. Which one is 27 more than the other?",
          hints: ["Number: 10x + y. Reversed: 10y + x. The reversed one is bigger by 27.", "10y + x = 10x + y + 27."],
          show: [
            "The number is 10x + y. Swap the digits and it becomes 10y + x.",
            "“I grow by 27”: the reversed number is the old number plus 27.",
            "So: `10y + x = 10x + y + 27`.",
            "Tidied up that's 9y − 9x = 27, so `y - x = 3`: the units digit is the bigger one.",
          ],
        },
        {
          kind: "choice",
          id: "box-pick",
          prompt: "That tidies up to 9y − 9x = 27, so y − x = 3. Is the lock 63 or 36?",
          options: [
            { text: "63", reply: "In 63 the tens digit is the bigger one, so x − y = 3. Reverse it and you get 36: it shrinks." },
            { text: "36", correct: true, reply: "Reverse 36 and you get 63, and 63 − 36 = 27. It grows by 27." },
          ],
          hints: ["y − x = 3 means the units digit is bigger.", "36 reversed is 63, and 63 − 36 = 27."],
          show: [
            "“Reverse me” means swap the two digits.",
            "63 reversed is 36, which is smaller. 36 reversed is 63, which is bigger.",
            "The lock is the one that grows by 27: `63 - 36 = 27`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "bunty", text: "Three. Six. It's open! The deed!" },
            { who: "narration", text: "Upstairs, a light comes on. A door opens. Slippers on the stairs." },
            { who: "seth", text: "Who's down there? Ramu? Is that you?" },
            { who: "bunty", text: "Nani, he's awake!" },
            { who: "nani", text: "Haan, sahib. Only the cat, in the storeroom." },
            { who: "narration", text: "A long pause. A grunt. The slippers go back up, and the light goes out." },
            { who: "nani", text: "Then we leave. Quietly." },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: "getaway",
      name: "The Getaway",
      place: "heist-getaway",
      blurb: "Get the deed to the school by dawn.",
      teaches: "3.3",
      beats: [
        {
          kind: "say",
          lines: [
            { who: "narration", text: "Dawn. The rain has stopped. The deed is safe in Nani's shopping bag." },
            { who: "narration", text: "Out through the servants' gate. The street is empty, except for a milkman on his bicycle." },
            { who: "bunty", text: "We did it, Nani. We actually did it!" },
            { who: "nani", text: "Not yet. Nothing is done until the deed is on the headmistress's desk." },
            { who: "bunty", text: "My cousin's taxi. He charges a fixed amount, plus so much for every kilometre." },
            { who: "nani", text: "The fixed part is paid once. The rate is paid for every kilometre. At ₹20 fixed and ₹5 a kilometre, 3 km would cost 20 plus 15." },
          ],
        },
        {
          kind: "intel",
          title: "Bunty's cousin's fares",
          text: "Last week, 6 km cost ₹64.\nYesterday, 11 km cost ₹104.",
          from: "bunty",
        },
        {
          kind: "say",
          lines: [
            { who: "nani", text: "The school is 15 km away, and we have ₹140 between us. Let f be the fixed charge and k the charge per kilometre." },
          ],
        },
        {
          kind: "write",
          id: "taxi-1",
          clue: "“6 km cost ₹64.”",
          prompt: "Write last week's fare as an equation.",
          letters: ["f", "k"],
          means: { f: "fixed charge (₹)", k: "charge for one km (₹)" },
          answers: ["f + 6k = 64"],
          mistakes: [{ eq: "6f + k = 64", say: "The fixed charge is paid once. It's the per-kilometre charge that's paid six times." }],
          otherwise: "You pay the fixed charge once, plus the rate for each of the 6 kilometres.",
          hints: ["Fixed charge, plus 6 times the rate.", "f + 6k = 64."],
          show: [
            "f is paid once for the ride. k is paid for every kilometre.",
            "6 km costs 6 × k = 6k, on top of f.",
            "So the fare is f + 6k, and it was ₹64: `f + 6k = 64`.",
          ],
        },
        {
          kind: "write",
          id: "taxi-2",
          clue: "“11 km cost ₹104.”",
          prompt: "And yesterday's.",
          letters: ["f", "k"],
          means: { f: "fixed charge (₹)", k: "charge for one km (₹)" },
          answers: ["f + 11k = 104"],
          otherwise: "The fixed charge once, plus 11 times the rate.",
          hints: ["Fixed charge, plus 11 times the rate.", "f + 11k = 104."],
          show: [
            "11 km costs 11k, plus the fixed charge f once.",
            "So: `f + 11k = 104`.",
          ],
        },
        {
          kind: "solve",
          id: "taxi-solve",
          method: "choose",
          title: "The fare",
          equations: ["f + 6k = 64", "f + 11k = 104"],
          letters: ["f", "k"],
          meaning: { f: "the fixed charge (₹)", k: "the charge per km (₹)" },
          hints: ["Subtracting the first equation from the second removes f.", "5k = 40, so k = 8, and f = 64 − 48 = 16."],
          show: [
            "Both equations have exactly one f, so subtracting removes it.",
            "(f + 11k) − (f + 6k) = 104 − 64, so `5k = 40` and `k = 8`.",
            "Put k = 8 into f + 6k = 64: `f + 48 = 64`, so `f = 16`.",
          ],
        },
        {
          kind: "answer",
          id: "taxi-fare",
          prompt: "So what will 15 km cost?",
          fields: [{ label: "Fare for 15 km", value: "136", unit: "₹" }],
          check: ["16 + 15 × 8 = 16 + 120 = 136"],
          wrong: "Fixed charge once, plus 15 times the rate per km.",
          hints: ["f + 15k, with the f and k you just found.", "16 + 15 × 8 = 136."],
          show: [
            "The fare for any trip is the fixed charge plus km × k.",
            "For 15 km: 16 + 15 × 8.",
            "`15 × 8 = 120` and `16 + 120 = 136`.",
          ],
        },
        {
          kind: "choice",
          id: "taxi-enough",
          prompt: "We have ₹140. Is it enough to reach the school?",
          options: [
            { text: "Yes, with ₹4 to spare", correct: true, reply: "₹140 − ₹136 = ₹4. Enough for one more chai." },
            { text: "No, we're short", reply: "Compare again: the fare is ₹136 and we have ₹140." },
          ],
          hints: ["Compare the fare with ₹140.", "136 is less than 140."],
          show: [
            "Compare what we have with what the ride costs: ₹140 and ₹136.",
            "140 is more than 136, so it's enough.",
            "What's left over: `140 - 136 = 4`.",
          ],
        },
        {
          kind: "say",
          lines: [
            { who: "narration", text: "At eight o'clock, the Shanti Nagar headmistress finds the deed on her desk, with a steel tumbler of chai beside it." },
            { who: "seth", text: "Cancelled? What do you mean, the auction is cancelled?" },
            { who: "narration", text: "Across the city, the Shanti Nagar girls line up for morning prayer, on their own land." },
            { who: "nani", text: "Funny how that works. Good job, Brain. Same time next month?" },
          ],
        },
      ],
    },
  ],

  learned: [
    { text: "Two unknowns need two equations. One equation alone is a whole line of possible answers.", ref: "3.1–3.2, pp. 24–27" },
    { text: "The solution of a pair is the point where their two lines meet.", ref: "3.2, p. 25" },
    { text: "A graph can't give an exact answer when it isn't a whole number (like 5/3). Algebra can, so we use substitution or elimination.", ref: "3.3, p. 30" },
    { text: "Lines that cross: exactly one solution (consistent). Parallel: no solution (inconsistent). Coincident: infinitely many (dependent, and consistent).", ref: "3.2, p. 25" },
    { text: "a₁/a₂ ≠ b₁/b₂: the lines cross. All three ratios equal: the same line. Only a₁/a₂ = b₁/b₂: parallel.", ref: "3.2, Table 3.1, p. 26" },
    { text: "Substitution: get one variable in terms of the other, substitute into the other equation, solve, then substitute back.", ref: "3.3.1, p. 31" },
    { text: "Elimination: multiply so one variable's coefficients match, add or subtract to remove it, solve, then substitute.", ref: "3.3.2, p. 35" },
    { text: "If the variables vanish and leave a true statement (80 = 80), there are infinitely many solutions. A false one (0 = 3) means none.", ref: "3.3.1–3.3.2, pp. 31–35" },
    { text: "A two-digit number with digits x and y is 10x + y. A clue like “differ by 3” can give two cases.", ref: "3.3.2, Example 10, pp. 35–36" },
    { text: "Always check your answer against the original conditions.", ref: "Examples 3, 5, 8, 10" },
  ],
};
