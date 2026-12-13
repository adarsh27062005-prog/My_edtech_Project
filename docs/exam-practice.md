# Exam practice

Each chapter has an exam practice page: `/footprints/exam`, `/heist/exam`, `/mela/exam`. It is linked from
the end of the game, the chapters page, the revision sheet and the reviews.

For every kind of question: a worked example, then practice on a ruled answer sheet with marks in the
margin, line by line. Then practice papers of 20 marks, with a clock and one try at each step.

## How it works

- Questions live in `curio/src/exam/` (`maths.ts`, `science.ts`, `english.ts`), worked examples in the
  `*-lessons.ts` files. Screens are in `curio/src/components/exam/`.
- Sums get new numbers every time. A worked example never uses the numbers of a practice question.
- A topic has several sorts of question (`formsOf` in `store.ts`). It counts as ready only when every sort
  came out right the last time. The next question is always a sort that isn't right yet.
- Right and wrong are worked out by exact rules, not by AI. English answers are the exception: the page
  looks for the points by their words, shows a model answer, and the student confirms the marks. Nobody
  checks grammar or spelling.
- Progress is kept in the browser (`curio-exam`).

## Before changing a question

Facts must come from the NCERT chapter; problems and numbers are our own. Then run, in `curio/`:

```
npx jiti scripts/check-exam.ts
```

It makes every question hundreds of times, answers it, tries each known mistake and redoes the sums.

## Still open

- The marks and kinds of question follow the usual board pattern. They have not been compared with the
  current official CBSE sample papers. The page tells students to ask their teacher.
- It has not been tried by real students yet.
