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

## Compared with the CBSE sample papers for 2026-27

Checked on 2026-12-13 against the four papers the user downloaded (`sample_question_paper/`, kept out of
git): English 184, Mathematics Standard 041, Mathematics Basic 241 and Science 086. All are 80 marks in 3 hours.

| Chapter | What the paper asks | Our topics |
|---|---|---|
| Linear equations | Standard: Q3 (1), Q36 case study (1 + 1 + 2). Basic: Q3 and Q4 (1 each), Q31 digits (3). 5 marks in each | `one`, `case`, `digits` |
| Electricity | Q31 (1), Q34 in two parts (2), Q37 circuit from a figure (3). 6 marks | `one`, `apply`, `figure` |
| Footprints without Feet | This chapter isn't in the paper. Its book is asked in Q6 extract (1 + 1 + 1 + 2), Q9 (3 marks, 40 to 50 words) and Q11 (6 marks, 100 to 120 words) | `extract`, `short`, `long` |

- The other topics (graph, derivations, drawing circuits and so on) aren't in these papers, but they are in
  the chapter, so they stay. The page says which kinds the sample paper has.
- `trait` and `one` in English aren't board questions. The page says that they are training.
- Where the paper prints "OR", practice gives the two versions in turn, so that both get learnt.
- The passage of an extract question is NCERT's text. It loads from the private `public/story-text/`. Without that
  file the page tells the student where to read in the book.

## Still open

- The folder has no marking schemes, so how a marker splits 3-mark and 6-mark English answers is our own estimate.
- It has not been tried by real students yet.
