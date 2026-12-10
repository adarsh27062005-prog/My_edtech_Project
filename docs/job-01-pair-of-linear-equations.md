# Job 1: The Two-Line Job

**Framework:** Heist (step-by-step procedures). **Subject:** CBSE Class 10 Mathematics.
**Chapter:** NCERT Class 10 Mathematics, Chapter 3, *Pair of Linear Equations in Two Variables* (`jemh103`, reprint 2026–27, book pages 24–37).

## 1. Why this chapter

- It is in the 2026–27 syllabus (Unit 2 Algebra), and the chapter is short after rationalisation: graphical method, ratio test, substitution, elimination, word problems.
- Every idea has a physical heist form: a line is a laser beam, a solution is where two beams cross, parallel beams never meet, coincident beams overlap everywhere, and each algebraic method is a lock you open one step at a time.
- Answers are exact, so the game engine can judge every step with certainty. No AI judges anything.

## 2. What the chapter teaches (fact sheet)

Everything the game asks for must trace to one of these rows. Our problems are our own; we do not copy NCERT's examples or exercises.

| ID | Fact | Section / page |
|---|---|---|
| M01 | A situation with two unknowns can be written as a pair of linear equations in two variables | 3.1, p. 24–25 |
| M02 | Each linear equation in two variables is a line; every point on the line is a solution of that equation | 3.2, p. 25–27 |
| M03 | To draw a line, find two solutions (a small table of x and y) and join them | 3.2, Table 3.2, p. 26–27 |
| M04 | Lines intersect at one point: exactly one solution (unique); the pair is **consistent** | 3.2, p. 25 |
| M05 | Lines are parallel: no solution; the pair is **inconsistent** | 3.2, p. 25 |
| M06 | Lines coincide: infinitely many solutions; the pair is **dependent** (and consistent) | 3.2, p. 25 |
| M07 | For a₁x + b₁y + c₁ = 0 and a₂x + b₂y + c₂ = 0: a₁/a₂ ≠ b₁/b₂ means intersecting lines | 3.2, Table 3.1, p. 26 |
| M08 | a₁/a₂ = b₁/b₂ = c₁/c₂ means coincident lines | 3.2, p. 26 |
| M09 | a₁/a₂ = b₁/b₂ ≠ c₁/c₂ means parallel lines | 3.2, p. 26 |
| M10 | The graphical method is hard to read when the answer is not a whole number; algebraic methods fix that | 3.3, p. 30 |
| M11 | Substitution, step 1: write one variable in terms of the other from either equation | 3.3.1, p. 31 |
| M12 | Substitution, step 2: put it into the other equation to get an equation in one variable, and solve it | 3.3.1, p. 31 |
| M13 | Substitution, step 3: put that value back into the step 1 equation to get the other variable | 3.3.1, p. 31 |
| M14 | If substitution gives a true statement with no variable (like 18 = 18), there are infinitely many solutions | 3.3.1, p. 31–32 |
| M15 | If it gives a false statement with no variable (like −4 = 0), there is no solution | 3.3.1, p. 32–33 |
| M16 | Elimination, step 1: multiply the equations by suitable non-zero numbers so one variable's coefficients are numerically equal | 3.3.2, p. 35 |
| M17 | Elimination, step 2: add or subtract to remove that variable | 3.3.2, p. 35 |
| M18 | Elimination, steps 3–4: solve for one variable, then substitute into either original equation | 3.3.2, p. 35 |
| M19 | Elimination giving a true statement with no variable: infinitely many solutions; a false one: no solution | 3.3.2, p. 35 |
| M20 | A two-digit number with tens digit x and units digit y is 10x + y; reversed it is 10y + x | 3.3.2, Example 10, p. 35–36 |
| M21 | A word problem can have more than one answer if a clue allows two cases (digits "differ by 2" gives two numbers) | Example 10, p. 36 |
| M22 | Always verify: put the answer back into the conditions of the problem | Examples 3, 5, 8, 10 |

Not in the 2026–27 book (removed): cross-multiplication method, equations reducible to linear form. The game does not teach them.

## 3. The story `[frame]`

Bombay, a monsoon night in 1975. A rich collector, **Seth Bhandari**, has cheated a girls' school out of the deed to its land and locked the deed in his mansion vault. At dawn he will auction the land. A retired safecracker, **Nani**, gathers a crew to take the deed back and return it before the auction.

- **The player** is "the Brain", Nani's new recruit. Every lock in the mansion needs maths, and that is the Brain's job.
- **Nani** (mentor, hints): sharp, funny, has cracked every safe in Bombay and now runs a tea stall.
- **Bunty** (sidekick): a teenage electrician with a homemade laser cutter.
- **Seth Bhandari** (antagonist), seen only at the end.

All of this is invented frame. The maths is the chapter.

## 4. The job, room by room

A wrong answer raises the **alarm meter**. Nothing is lost forever: Nani steps in with a hint when the meter gets high. The final rank depends on alarms and hints.

| # | Room | Teaches | The puzzle (our own numbers) | Answer |
|---|---|---|---|---|
| 1 | **The Gate** | M01–M04, M22 | Bunty's intel: 12 guards on the night shift; the garden has 2 more than the house. Choose what x and y stand for, write both equations, then plot each as a beam on the CCTV grid from two points. Read where they cross. | x + y = 12, y − x = 2 → house 5, garden 7 |
| 2 | **The Laser Hall** | M02, M04–M06 | Three doors, each guarded by two beams. Bunty's cutter must hit both beams at one point. For each door say where it can go. | A: 2x − y = −2, 4x − 2y = −4 (same beam: anywhere on it). B: x + y = 2, x + y = 5 (parallel: nowhere). C: x + y = 5, 2x − y = 1 (only (2, 3)) |
| 3 | **The Fuse Room** | M07–M09, M04–M06 | No time to draw. Four fuse pairs feed the cameras; a pair is live only if it has a common solution. Work out a₁/a₂, b₁/b₂, c₁/c₂ for each and pull the live ones. | 4x + 3y = 7, 2x − 5y = 1 (unique, live); 3x − 6y = 9, x − 2y = 3 (dependent, live); 5x + 10y = 12, x + 2y = 3 (inconsistent); 6x + 4y = 3, 9x + 6y = 2 (inconsistent) |
| 4 | **The Study Safe** | M10–M15, M22 | First the study door: its screen shows 2x + 3y = 8 and 4x − 3y = 1, which cross at (3/2, 5/3), between grid points. The player tries a point, sees the crossing can't be read off the graph, and chooses algebra (M10). Nani gives the exact answer and the room moves on. The safe opens to Seth's age and his grandson's. Plaque: "Four years ago I was sixteen times as old as my grandson. Four years from now I will be six times as old as he will be." Solve by substitution, step by step. Then a jammed drawer: 3 gold and 2 silver coins weigh 40 g; 6 gold and 4 silver weigh 80 g. Substitution gives 80 = 80: the clue can't decide. | s = 68, g = 8 |
| 5 | **The Vault Door** | M16–M19, M22 | Delivery ledger: 3 big crates and 4 small weigh 190 kg; 5 big and 2 small weigh 200 kg. Dials are the two weights. Solve by elimination. A decoy lock: x + 2y = 5, 3x + 6y = 12 gives 0 = 3, so it can never open. | big 30 kg, small 25 kg |
| 6 | **The Deed Box** | M20–M22, any method | A two-digit lock. The digits add to 9 and differ by 3. Two numbers fit (36 and 63); a third clue ("reversed, it gets bigger") picks one. The player chooses substitution or elimination. | 36 |
| — | **Getaway** | M01, M22 | The taxi charges a fixed amount plus a rate per km. 6 km cost ₹64, 11 km cost ₹104. The school is 15 km away and the crew has ₹140. Is it enough? | ₹16 + ₹8/km; 15 km costs ₹136, so yes |

## 5. Rules for every step

- The engine checks maths exactly (fractions, no rounding). Any equivalent equation is accepted: `y − x = 2`, `−x + y − 2 = 0` and `2y = 2x + 4` are all right.
- Wrong answers get feedback that says what the wrong answer *means* ("Your equation says the house has 2 more than the garden"), never just "wrong".
- Hints come in two levels: a nudge first, then the next step spelled out.
- The player can't win by guessing: every number they enter has to satisfy the equations, and beams only appear where the player's points are really on the line.

## 6. What the player knows at the end (debrief list)

1. Two unknowns need two equations; each equation alone is a whole line of possibilities. (3.1–3.2)
2. The solution is where the two lines meet. (3.2)
3. Intersecting lines: one solution, consistent. Parallel: none, inconsistent. Coincident: infinitely many, dependent. (3.2)
4. a₁/a₂ ≠ b₁/b₂ → one solution; all three equal → infinitely many; first two equal but not the third → none. (3.2, Table 3.1)
5. Substitution: make one variable the subject, substitute, solve, substitute back. (3.3.1)
6. Elimination: match one variable's coefficients, add or subtract, solve, substitute. (3.3.2)
7. A true statement with no variable means infinitely many solutions; a false one means none. (3.3.1, 3.3.2)
8. Always check your answer in the original conditions. (Examples 3, 5, 8, 10)
