import type { Lesson } from "./types";

/** The worked example taught before each kind of question. None of these numbers come up in practice. */
const lessons = {
  solve: {
    ask: "Solve by elimination.",
    show: ["3x + 2y = 16   … (1)", "4x − 3y = −7   … (2)"],
    steps: [
      { say: "You want one letter to vanish. The y terms are 2 and 3, so make both of them 6. Multiply (1) by 3 and (2) by 2, and say so on the paper.", ink: ["(1) × 3:  9x + 6y = 48   … (3)", "(2) × 2:  8x − 6y = −14   … (4)"], marks: 1 },
      { say: "+6y and −6y have opposite signs, so adding removes them. With the same sign you would subtract.", ink: ["(3) + (4):  17x = 34"], marks: 1 },
      { say: "Now x is one division away.", ink: ["x = 34 ÷ 17 = 2"], marks: 0.5 },
      { say: "Put x back into one of the first two equations. Then try both numbers in the other one: 4(2) − 3(5) = −7, so they are right.", ink: ["Put x = 2 in (1):  2y = 16 − 6 = 10", "y = 5"], marks: 0.5 },
    ],
    keep: "Number your equations, and write what you did to them: “(1) × 3” or “(3) + (4)”. If you slip, the marker can still follow you and give you the marks for the method.",
  },
  substitute: {
    ask: "Solve by substitution.",
    show: ["3x + y = 10   … (1)", "2x + 4y = 20   … (2)"],
    steps: [
      { say: "Look for a letter with no number in front of it. That's the y in (1). Get it alone, and give the line a number, because you will use it twice.", ink: ["From (1):  y = 10 − 3x   … (3)"], marks: 1 },
      { say: "Now go to the other equation. Where it says y, write 10 − 3x in a bracket. If you put it back into (1), everything cancels and you learn nothing.", ink: ["Put (3) in (2):  2x + 4(10 − 3x) = 20"], marks: 0.5 },
      { say: "The 4 multiplies both parts of the bracket. Then collect the x terms.", ink: ["2x + 40 − 12x = 20", "−10x = −20"], marks: 0.5 },
      { say: "One letter is left, so solve for it.", ink: ["x = 2"], marks: 0.5 },
      { say: "Use (3) for y, since it already says y = . Then try both numbers in (2): 2(2) + 4(4) = 20, so they are right.", ink: ["Put x = 2 in (3):  y = 10 − 6 = 4"], marks: 0.5 },
    ],
    keep: "Use the method the question names. Elimination gives the same answer, but a marker who was told to look for substitution may not give you its marks.",
  },
  kinds: {
    ask: "Is this pair consistent? How many solutions does it have?",
    show: ["2x − 5y = 4   … (1)", "6x − 15y = 8   … (2)"],
    steps: [
      { say: "Write the three ratios with equation (1) on top. Keep the signs. Cut each one down.", ink: ["a₁/a₂ = 2/6 = 1/3", "b₁/b₂ = −5/−15 = 1/3", "c₁/c₂ = 4/8 = 1/2"], marks: 1.5 },
      { say: "The first two are equal, so the lines have the same slope. The third is different, so they are not the same line. They are parallel.", ink: ["a₁/a₂ = b₁/b₂ ≠ c₁/c₂, so the lines are parallel.", "The pair is inconsistent. It has no solution."], marks: 0.5 },
    ],
    keep: "First two ratios different: one solution. All three equal: infinitely many. Only the first two equal: none. “Consistent” means there is at least one solution.",
  },
  findk: {
    ask: "For what value of k does this pair have no solution?",
    show: ["3x + y = 7   … (1)", "kx + 5y = 20   … (2)"],
    steps: [
      { say: "Start with the condition for what the question asks. No solution means parallel lines.", ink: ["For no solution:  a₁/a₂ = b₁/b₂ ≠ c₁/c₂"], marks: 1 },
      { say: "k is the number of x in equation (2). So k is a₂, and it goes underneath.", ink: ["3/k = 1/5"], marks: 1 },
      { say: "Cross-multiply. Then look at the third ratio, because it has to be different.", ink: ["k = 3 × 5 = 15", "Check: c₁/c₂ = 7/20, which is not 1/5. So k = 15."], marks: 1 },
    ],
    keep: "Condition, numbers, k, check. If a question asks for a unique solution, find the k that makes the first two ratios equal. Every other number is allowed.",
  },
  graph: {
    ask: "Solve by graph. Find the area of the triangle made by the lines and the x-axis.",
    show: ["x + y = 7   … (1)", "x − y = 1   … (2)"],
    steps: [
      { say: "Make a table for each line. Two points fix a line, and the third one catches mistakes: if the three aren't in a row, something is wrong.", ink: ["x + y = 7:  (2, 5), (4, 3), (7, 0)", "x − y = 1:  (1, 0), (4, 3), (6, 5)"], marks: 2 },
      {
        say: "Mark the points, draw each line with a ruler and write its equation beside it. The answer is where they cross.",
        ink: ["The lines cross at (4, 3). So x = 4, y = 3."],
        marks: 1,
        graph: {
          x: [0, 8], y: [-2, 9], xName: "x", yName: "y",
          lines: [
            { label: "x + y = 7", given: true, points: [{ x: 2, y: 5 }, { x: 4, y: 3 }, { x: 7, y: 0 }] },
            { label: "x − y = 1", given: true, points: [{ x: 1, y: 0 }, { x: 4, y: 3 }, { x: 6, y: 5 }] },
          ],
          shade: { from: 0, points: [{ x: 1, y: 0 }, { x: 7, y: 0 }, { x: 4, y: 3 }] },
        },
      },
      { say: "Two corners of the triangle are where the lines meet the x-axis. There y is 0. The third corner is the crossing point.", ink: ["Corners: (1, 0), (7, 0) and (4, 3)", "Base = 7 − 1 = 6 units"], marks: 1 },
      { say: "The height is how far the crossing point is above the x-axis, so it is the y of that point.", ink: ["Area = ½ × 6 × 3 = 9 square units"], marks: 1 },
    ],
    keep: "Choose x values that give whole numbers, and include the point where y = 0. You need it for the triangle.",
  },
  ages: {
    ask: "Two years ago, a father was six times as old as his son. Ten years from now, he will be three times as old as him. How old are they now?",
    steps: [
      { say: "The letters stand for the ages now. Write that down first.", ink: ["Let the father’s age now be x years, and the son’s be y years."] },
      { say: "Two years ago both of them were 2 years younger. Change both ages, and put brackets round the one that is multiplied.", ink: ["x − 2 = 6(y − 2)", "x − 6y = −10   … (1)"], marks: 1 },
      { say: "In ten years, both are 10 years older.", ink: ["x + 10 = 3(y + 10)", "x − 3y = 20   … (2)"], marks: 1 },
      { say: "Subtract and solve. Then finish with a sentence that answers the question.", ink: ["(2) − (1):  3y = 30, so y = 10", "x = 20 + 30 = 50", "The father is 50 and the son is 10."], marks: 1 },
    ],
    keep: "Time passes for everybody. If one age changes by 5, so does the other.",
  },
  digits: {
    ask: "The digits of a two-digit number add up to 8. Reversing the digits makes it 18 less. Find the number.",
    steps: [
      { say: "Take 47. It is 4 tens and 7 ones, or 10 × 4 + 7. With letters, tens digit x and units digit y make 10x + y. Turned round, they make 10y + x.", ink: ["Let the tens digit be x and the units digit be y.", "Number = 10x + y,  reversed = 10y + x"], marks: 0.5 },
      { say: "The sum of the digits is only x + y.", ink: ["x + y = 8   … (1)"], marks: 0.5 },
      { say: "The reversed number is 18 less than the number. Say it in that order: reversed = number − 18. It always tidies up, because everything divides by 9.", ink: ["10y + x = 10x + y − 18", "9x − 9y = 18,  so x − y = 2   … (2)"], marks: 1 },
      { say: "Add, solve, and write the number. The question asked for the number, so “x = 5, y = 3” isn't the end.", ink: ["(1) + (2):  2x = 10, so x = 5 and y = 3", "The number is 53."], marks: 1 },
    ],
    keep: "A two-digit number is 10x + y, never xy. Check at the end: 53 turned round is 35, and 35 is 18 less.",
  },
  fraction: {
    ask: "A fraction becomes 1/2 when 1 is added to the numerator. It becomes 1/3 when 2 is added to the denominator. Find the fraction.",
    steps: [
      { say: "Give the top and the bottom a letter each. The numerator is the top.", ink: ["Let the fraction be x/y."] },
      { say: "Make the first change: only the top grows. Then cross-multiply to get rid of the fractions.", ink: ["(x + 1)/y = 1/2", "2(x + 1) = y,  so 2x − y = −2   … (1)"], marks: 1 },
      { say: "The second change starts again from x/y, not from the new fraction.", ink: ["x/(y + 2) = 1/3", "3x = y + 2,  so 3x − y = 2   … (2)"], marks: 1 },
      { say: "Subtract and solve.", ink: ["(2) − (1):  x = 4", "y = 2(4) + 2 = 10", "The fraction is 4/10."], marks: 1 },
    ],
    keep: "Leave the answer as x over y. If you cut 4/10 down to 2/5 and add 1 to its top, you no longer get 1/2.",
  },
  angles: {
    ask: "Two angles are complementary. The larger is 6° more than three times the smaller. Find them.",
    steps: [
      { say: "Complementary angles add up to 90°. Supplementary angles add up to 180°. That fact is your first equation, and the question doesn't print it for you.", ink: ["Let the larger be x° and the smaller y°.", "x + y = 90   … (1)"], marks: 1 },
      { say: "Read the second sentence slowly: the larger is six more than three times the smaller.", ink: ["x = 3y + 6   … (2)"], marks: 1 },
      { say: "x is already on its own in (2), so substitution is quickest.", ink: ["3y + 6 + y = 90", "4y = 84, so y = 21 and x = 69", "The angles are 69° and 21°."], marks: 1 },
    ],
    keep: "Complementary, 90°. Supplementary, 180°. Check your two answers against the sum.",
  },
  money: {
    ask: "A box has 18 coins, all ₹1 and ₹5. They are worth ₹50. How many of each are there?",
    steps: [
      { say: "Let the letters count coins.", ink: ["Let there be x coins of ₹1 and y coins of ₹5."] },
      { say: "How many coins are there?", ink: ["x + y = 18   … (1)"], marks: 1 },
      { say: "What are they worth? y coins of ₹5 are worth 5y rupees.", ink: ["x + 5y = 50   … (2)"], marks: 1 },
      { say: "Subtract and solve.", ink: ["(2) − (1):  4y = 32, so y = 8 and x = 10", "There are 10 coins of ₹1 and 8 coins of ₹5."], marks: 1 },
    ],
    keep: "Never mix the two. 18 is a number of coins and 50 is rupees, so they belong in different equations.",
  },
  fixed: {
    ask: "A hall costs a fixed amount for the first 2 hours, and extra for each hour after that. 5 hours cost ₹900 and 8 hours cost ₹1,500. Find both charges.",
    steps: [
      { say: "One letter for what you pay once, and one for what you pay each time.", ink: ["Let the fixed charge be ₹x and each extra hour ₹y."] },
      { say: "Careful with “the first 2 hours”. Those are inside the fixed charge. 5 hours means 3 extra hours.", ink: ["x + 3y = 900   … (1)"], marks: 1 },
      { say: "8 hours means 6 extra hours.", ink: ["x + 6y = 1500   … (2)"], marks: 1 },
      { say: "x is the same in both, so subtracting removes it.", ink: ["(2) − (1):  3y = 600, so y = 200", "x = 900 − 600 = 300", "Fixed charge ₹300, and ₹200 for each extra hour."], marks: 1 },
    ],
    keep: "Look for the word “first”. If some days or hours are covered by the fixed charge, take them off before you multiply.",
  },
  case: {
    ask: "Case study. A shop sells pens for ₹10 and notebooks for ₹30. On Monday it sold 50 things for ₹900. On Tuesday both prices went up by ₹1, and it sold 40 things for ₹840.",
    show: ["Monday: x pens, y notebooks.  Tuesday: p pens, q notebooks.", "(i) Form an equation for Monday's money. (1)", "(ii) Form an equation for Tuesday's money. (1)", "(iii) How many of each were sold on Monday? (2)"],
    steps: [
      { say: "There are two facts about Monday: how many things, and how much money. Part (i) wants the money, so multiply each price by its number.", ink: ["(i)  10x + 30y = 900   … (1)"], marks: 1 },
      { say: "Part (ii) has a trap. The prices have changed, so add ₹1 to both before you write anything.", ink: ["(ii)  11p + 31q = 840"], marks: 1 },
      { say: "Part (iii) needs a second equation in x and y. That's the fact you haven't used: the number of things.", ink: ["(iii)  x + y = 50   … (2)"], marks: 0.5 },
      { say: "Two equations, two letters. Solve them by any method you like, because the question doesn't name one.", ink: ["(2) × 30:  30x + 30y = 1500   … (3)", "(3) − (1):  20x = 600, so x = 30"], marks: 1 },
      { say: "Finish with the other letter and a sentence that answers the question. In the paper, part (iii) comes in two versions, A and B. Answer only one.", ink: ["Put x = 30 in (2):  y = 50 − 30 = 20", "30 pens and 20 notebooks"], marks: 0.5 },
    ],
    keep: "In the passage, find how many and how much. The money gives one equation and the count gives the other. Watch for prices that change.",
  },
  one: {
    ask: "Assertion and reason. Which option is right?",
    show: ["A: The pair x − y = 1 and 3x − 3y = 3 has infinitely many solutions.", "R: If a₁/a₂ = b₁/b₂ = c₁/c₂, the two lines coincide."],
    steps: [
      { say: "Cover R and judge A by itself. The ratios are 1/3, 1/3 and 1/3, so the lines coincide and A is true.", ink: ["A is true."] },
      { say: "Now cover A and judge R by itself. It is the rule from the chapter, so it is true.", ink: ["R is true."] },
      { say: "Both are true, so one question is left: does R tell you why A is true? Read it as “A, because R”. Here it makes sense.", ink: ["(A) Both A and R are true, and R is the correct explanation of A."], marks: 1 },
    ],
    keep: "Judge A, judge R, then try the word “because” between them. Two true sentences that have nothing to do with each other are option (B).",
  },
} satisfies Record<string, Lesson>;

export const MATHS_LESSONS: Record<keyof typeof lessons, Lesson> = lessons;
