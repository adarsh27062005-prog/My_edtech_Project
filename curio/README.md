# Curio

Play the chapter. Learn the chapter. Curio turns CBSE Class 10 chapters into games that run in the browser, on a laptop or a phone held sideways.

| Chapter | Game | Address |
|---|---|---|
| English: *Footprints without Feet* | The Footprints Case, a detective story | `/footprints` |
| Maths, Chapter 3: *Pair of Linear Equations in Two Variables* | The Two-Line Job, a heist | `/heist` |
| Science, Chapter 11: *Electricity* | Light Up the Mela, a repair workshop | `/mela` |

Each chapter also has `/review` (short questions on day 1, 3 and 7) and `/revise` (a revision sheet to print).

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Progress is saved in the browser. There is no login and no server database.

## Where things are

- `src/app/`: the pages
- `src/game/`, `src/heist/`, `src/workshop/`: the story, puzzles and rules of each game
- `src/components/`: the screens; `components/chapter/` holds what every chapter shares
- `src/review/`: review questions and revision sheets
- `public/game/`: paintings and recorded voices
- `voice-source/`: how the voices are made (see its README)
- `art-source/`: original paintings and the script that prepares them
- `../docs/`: the design of each chapter, with its facts checked against the book

## Check it after a change

```bash
npx tsc --noEmit
npx eslint .
npx jiti scripts/check-case.ts        # English: every clue, card and answer fits together
npx jiti scripts/check-leads.ts       # English: following the hints reaches the end
npx jiti scripts/check-heist-job.ts   # Maths: every sum and walkthrough
npx jiti scripts/check-heist-math.ts
npx jiti scripts/check-workshop.ts    # Science: the circuits, every puzzle, every number
npx jiti scripts/check-review.ts      # all review questions
npm run build
```

After changing any spoken line, record it again: `voice-source/README.md` explains how.
