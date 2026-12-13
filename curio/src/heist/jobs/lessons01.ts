/**
 * Nani's lessons for Job 1: one worked example before each kind of lock, never with that lock's
 * own numbers. Every equation and answer here is checked by scripts/check-heist-job.ts.
 */
import type { LessonBeat } from "../types";

const XY: [string, string] = ["x", "y"];

export const clueLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-clue",
  title: "Turning words into an equation",
  letters: ["m", "g"],
  steps: [
    { say: "A basket has m mangoes and g guavas. Watch how I write down what I'm told.", write: ["m = mangoes, g = guavas"] },
    { say: "Nine fruits altogether. Altogether means add, so mangoes plus guavas make nine.", write: ["“9 fruits altogether”", "m + g = 9"] },
    { say: "Three more guavas than mangoes. Take the mangoes, add three, and you have the guavas.", write: ["“3 more guavas than mangoes”", "g = m + 3"] },
    {
      say: "Now you. The basket has twice as many guavas as mangoes.",
      ask: {
        q: "Which equation says that?",
        options: [
          { text: "g = m + 2", reply: "That's two more guavas, not twice as many." },
          { text: "m = 2g", reply: "That makes the mangoes the bigger number. Try it: 3 guavas would mean 6 mangoes." },
          { text: "g = 2m", right: true, reply: "Yes. 3 mangoes would mean 6 guavas." },
        ],
      },
    },
  ],
  rule: "Altogether means add. Three more than means plus three. Twice as many means times two. Test it with a small number.",
};

export const pointsLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-points",
  title: "Finding points on a line",
  letters: XY,
  steps: [
    { say: "Take x + y = 6. You choose x, and the equation tells you y. I'll start with x = 0, because zero is easy.", write: ["x + y = 6", "x = 0:  0 + y = 6,  so y = 6"] },
    {
      say: "Choose another value. Say x = 4.",
      after: true,
      write: ["x = 4:  4 + y = 6,  so y = 2"],
      ask: {
        q: "If x = 4, what must y be?",
        options: [
          { text: "10", reply: "4 + 10 is 14. The two must add up to 6." },
          { text: "2", right: true, reply: "Yes: 4 + 2 = 6." },
          { text: "4", reply: "4 + 4 is 8. The two must add up to 6." },
        ],
      },
    },
    { say: "Two points: (0, 6) and (4, 2). Go across for x, then up for y. Join them, and that's the line.", graph: { equations: ["x + y = 6"], points: [[0, 6], [4, 2]], grid: { x: [0, 8], y: [0, 8] } } },
  ],
  rule: "Choose x, work out y. Two points fix a line. Across for x first, then up for y.",
};

export const meetLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-meet",
  title: "How two lines can meet",
  letters: XY,
  steps: [
    { say: "Two beams can do three things. Here they cross, and they cross only once, at (4, 2).", write: ["x + y = 6", "x - y = 2"], graph: { equations: ["x + y = 6", "x - y = 2"], points: [[4, 2]], grid: { x: [0, 8], y: [0, 8] } } },
    { say: "These two lean the same way, side by side. However far they go, they never meet.", wipe: true, write: ["x + y = 3", "x + y = 7"], graph: { equations: ["x + y = 3", "x + y = 7"], grid: { x: [0, 8], y: [0, 8] } } },
    { say: "And here I doubled the first equation to get the second. It's the same line drawn twice, so they meet at every point.", wipe: true, write: ["x + y = 4", "2x + 2y = 8"], graph: { equations: ["x + y = 4", "2x + 2y = 8"], grid: { x: [0, 8], y: [0, 8] } } },
  ],
  rule: "Cross: they meet once. Side by side: they never meet. One on top of the other: they meet everywhere.",
};

export const ratioLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-ratios",
  title: "Reading two lines from their numbers",
  letters: XY,
  steps: [
    { say: "First, bring everything to one side. 2x + 3y = 7 becomes 2x + 3y − 7 = 0. The 7 crosses over and turns negative.", write: ["2x + 3y = 7  →  2x + 3y − 7 = 0"] },
    { say: "So the number on x is 2, the number on y is 3, and the one on its own is minus 7. Keep the minus sign.", write: ["a₁ = 2,  b₁ = 3,  c₁ = −7"] },
    { say: "Do the same with the second equation.", write: ["4x + 6y = 20  →  4x + 6y − 20 = 0", "a₂ = 4,  b₂ = 6,  c₂ = −20"] },
    { say: "Now divide, always the first equation's number over the second's. The x numbers: 2 over 4, which is a half.", write: ["a₁/a₂ = 2/4 = 1/2"] },
    {
      say: "Now the y numbers.",
      after: true,
      write: ["b₁/b₂ = 3/6 = 1/2"],
      ask: {
        q: "What is b₁/b₂?",
        options: [
          { text: "2", reply: "That's 6 over 3, upside down. First equation over second: 3 over 6." },
          { text: "1/2", right: true, reply: "Yes: 3 over 6 is a half." },
          { text: "−1/2", reply: "Both numbers are positive here, so the ratio is positive too." },
        ],
      },
    },
    { say: "And the last ones: minus 7 over minus 20. Two minuses cancel, so it's 7 over 20.", write: ["c₁/c₂ = (−7)/(−20) = 7/20"] },
    {
      say: "The first two ratios match, so the lines lean the same way. The third one doesn't match, so they aren't the same line. Side by side: parallel.",
      wipe: true,
      write: ["a₁/a₂ = b₁/b₂ = 1/2,  but  c₁/c₂ = 7/20", "So: parallel, no solution"],
      graph: { equations: ["2x + 3y = 7", "4x + 6y = 20"], grid: { x: [0, 8], y: [0, 5] } },
    },
    {
      say: "If all three ratios had matched, it would be one line written twice.",
      wipe: true,
      write: ["a₁/a₂ = b₁/b₂ = c₁/c₂"],
      ask: {
        q: "Ratios 4, 4 and 4. What do the lines do?",
        options: [
          { text: "They are parallel", reply: "Parallel needs the third ratio to be different. Here all three are equal." },
          { text: "They cross once", reply: "They cross only when the first two ratios are different." },
          { text: "They are the same line", right: true, reply: "Yes. Every number in one equation is 4 times the other's." },
        ],
      },
    },
    {
      say: "And if the first two are different, the lines lean differently. They must cross, so you needn't even look at the third.",
      wipe: true,
      write: ["a₁/a₂ ≠ b₁/b₂"],
      ask: {
        q: "Ratios 1/3, 2 and 5. What do the lines do?",
        options: [
          { text: "They cross once", right: true, reply: "Yes: 1/3 and 2 are different, and that's enough." },
          { text: "They are parallel", reply: "Parallel needs the first two ratios to be equal. 1/3 and 2 aren't." },
          { text: "They are the same line", reply: "The same line needs all three equal." },
        ],
      },
    },
  ],
  rule: "First two ratios different: the lines cross. All three equal: the same line. Only the first two equal: parallel.",
};

export const agesLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-ages",
  title: "Ages, then and now",
  letters: ["m", "k"],
  steps: [
    { say: "Bunty is 14 and his cousin is 9. Five years ago, both of them were five years younger. Nine, and four.", write: ["Now: 14 and 9", "5 years ago: 14 − 5 = 9 and 9 − 5 = 4"] },
    { say: "With letters it's the same. A mother is m years old and her child is k. Three years ago they were m − 3 and k − 3.", write: ["Now: m and k", "3 years ago: m − 3 and k − 3"] },
    { say: "Three years ago she was six times as old as the child. Six times the child's age then, so k − 3 goes in a bracket and the 6 multiplies all of it.", write: ["m − 3 = 6(k − 3)"] },
    {
      say: "Three years from now, she'll be four times as old as the child will be.",
      after: true,
      write: ["m + 3 = 4(k + 3)"],
      ask: {
        q: "Which equation says that?",
        options: [
          { text: "m + 3 = 4k", reply: "The child gets three years older too: k + 3." },
          { text: "m + 3 = 4(k + 3)", right: true, reply: "Yes. Both get three years older, and the 4 multiplies the whole bracket." },
          { text: "m + 3 = 4k + 3", reply: "Here the 4 multiplies only k. It should multiply the child's whole age then, k + 3." },
        ],
      },
    },
  ],
  rule: "Years ago: take away from both ages. Years from now: add to both ages. The times number multiplies the whole bracket.",
};

export const substituteLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-substitute",
  title: "The substitution way",
  letters: XY,
  steps: [
    { say: "Here's a pair to practise on. Which letter is easiest to get alone? The y in the first one. It has no number stuck to it.", write: ["2x + y = 11     (1)", "3x + 4y = 24     (2)"] },
    { say: "Move the 2x across, and y stands alone.", write: ["From (1):  y = 11 − 2x"] },
    { say: "Now go to the other equation. Wherever it says y, write 11 − 2x instead, in a bracket.", write: ["In (2):  3x + 4(11 − 2x) = 24"] },
    {
      say: "Open the bracket. The 4 multiplies both parts.",
      after: true,
      write: ["3x + 44 − 8x = 24"],
      ask: {
        q: "What is 4(11 − 2x)?",
        options: [
          { text: "44 − 2x", reply: "The 4 multiplies the 2x as well." },
          { text: "44 + 8x", reply: "Watch the sign: 4 times −2x is −8x." },
          { text: "44 − 8x", right: true, reply: "Yes: 4 times 11, and 4 times −2x." },
        ],
      },
    },
    { say: "One unknown left. 3x take away 8x is −5x, so −5x = −20, and x is 4.", write: ["−5x = −20,  so x = 4"] },
    { say: "Put 4 back into y = 11 − 2x, and y is 3. Then check both equations: 8 + 3 is 11, and 12 + 12 is 24.", write: ["y = 11 − 8 = 3"] },
  ],
  rule: "Get one letter alone. Put it into the other equation. Solve. Put the answer back, and check both.",
};

export const vanishLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-vanish",
  title: "When the letters disappear",
  letters: XY,
  steps: [
    { say: "Sometimes you substitute and every letter goes. Watch. From the first equation, y is 6 − x.", write: ["x + y = 6     (1)", "2x + 2y = 12     (2)", "From (1):  y = 6 − x"] },
    { say: "Put it into the second. The x cancels, and what's left says 12 = 12.", write: ["2x + 2(6 − x) = 12", "2x + 12 − 2x = 12", "12 = 12"] },
    { say: "That's true whatever x is. So every point on the line is an answer. Infinitely many." },
    { say: "Now change one number: the second equation ends in 15. The letters go again, but this time 12 = 15 is left.", wipe: true, write: ["x + y = 6     (1)", "2x + 2y = 15     (2)", "2x + 2(6 − x) = 15", "12 = 15"] },
    { say: "That's false whatever x is. So nothing fits both. No solution." },
  ],
  rule: "Letters gone and a true statement left: infinitely many solutions. Letters gone and a false one left: no solution.",
};

export const eliminateLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-eliminate",
  title: "The elimination way",
  letters: XY,
  steps: [
    { say: "In this pair, x has 4 in the first and 2 in the second. Double the second, and both will have 4x.", write: ["4x + 3y = 18     (1)", "2x − y = 4     (2)"] },
    { say: "Double everything in it: both letters and the number on the right.", write: ["(2) × 2:  4x − 2y = 8     (3)"] },
    { say: "Both 4x's have the same sign, so subtract, and x is gone. Take care with y: it's 3y take away −2y.", write: ["(1) − (3):"] },
    {
      say: "Taking away a minus is adding.",
      after: true,
      write: ["3y − (−2y) = 5y,  and 18 − 8 = 10"],
      ask: {
        q: "What is 3y − (−2y)?",
        options: [
          { text: "5y", right: true, reply: "Yes: 3y + 2y. And on the right, 18 − 8 is 10." },
          { text: "y", reply: "That's 3y − 2y. Here you take away −2y, which adds." },
          { text: "−5y", reply: "3y plus 2y is positive." },
        ],
      },
    },
    { say: "5y = 10, so y is 2. Put it back into the second equation: 2x − 2 = 4, so x is 3.", write: ["5y = 10,  so y = 2", "2x − 2 = 4,  so x = 3"] },
    { say: "If the matching numbers have opposite signs, like +3y and −3y, add the equations instead. They cancel." },
  ],
  rule: "Make one letter's numbers match. Same signs: subtract. Opposite signs: add. Solve, then put the answer back.",
};

export const digitsLesson: LessonBeat = {
  kind: "lesson",
  id: "learn-digits",
  title: "What a two-digit number is made of",
  letters: XY,
  steps: [
    { say: "Take 47. The 4 isn't worth four. It's four tens. So 47 is 10 times 4, plus 7.", write: ["47 = 10 × 4 + 7"] },
    { say: "With letters: tens digit x, units digit y. The number is 10x + y. Never write xy, because that means x times y.", write: ["Number:  10x + y"] },
    { say: "Turn 47 round and you get 74. The digits have changed places, so now the 7 is worth seven tens.", write: ["74 = 10 × 7 + 4", "Reversed:  10y + x"] },
    {
      say: "One more thing a lock might ask about.",
      after: true,
      write: ["Sum of its digits:  x + y"],
      ask: {
        q: "What is the sum of the digits?",
        options: [
          { text: "10x + y", reply: "That's the number itself. For 47 it gives 47, but the digits add up to 11." },
          { text: "x + y", right: true, reply: "Yes. For 47: 4 + 7 = 11." },
          { text: "10y + x", reply: "That's the number turned round. For 47 it gives 74." },
        ],
      },
    },
  ],
  rule: "The number is 10x + y. Turned round, it's 10y + x. The sum of its digits is x + y.",
};
