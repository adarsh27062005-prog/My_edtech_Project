# Curio technical overview

Copy of the Claude Doc "Curio technical overview" (updated 30 December 2026). The doc is the main version; this copy keeps the same text, with the two diagrams redrawn in Mermaid so GitHub can show them.

Curio is a browser app that turns three CBSE Class 10 chapters into games: an English detective case, a Maths heist and a Science repair workshop. The student walks through every chapter in third-person 3D. It is built with Next.js 16, React 19 and three.js. Everything runs in the student's browser, with no server database, no login and no AI at play time.

## At a glance

| What | Count |
| --- | --- |
| Chapters playable | 3 (English, Maths, Science) |
| Pages (routes) | 16: the home page, the chapter list, today's five, the progress page, and four per chapter (game, exam practice, cold-case review, revision sheet) |
| 3D places | 17: nine for English, seven for Maths, one large fairground for Science |
| 3D people | 24, each modelled from a painted turnaround sheet |
| Surface materials | 52, made by a program: stone, brick, wood, cloth, metal, each with colour and height |
| Source code | 34,900 lines of TypeScript in 201 files, and 10,100 lines of Python that build the 3D world |
| Painted backgrounds | 26 (WebP) |
| Painted characters | 20 (PNG, background removed) |
| Recorded voice lines | 1,238 (MP3), every one checked by a speech recogniser |
| Exam-practice question types | 32, with about 395,000 automatic checks |
| Commits | More than 60, from 10 to 30 December 2026 |
| Running cost | ₹0: free tools, free hosting, no paid AI |

## Technical approach

Eight rules shaped every part of the build.

1. **Content is data.** A chapter is a set of TypeScript files that describe places, people, clues, puzzles and lessons. Each engine reads that data and decides right and wrong from it. A second English case would reuse the same engine with new data files.
2. **Exact engines judge every answer.** Maths answers go through an equation parser that works in exact fractions. Science circuits go through a circuit solver. English answers are matched against the case data. The same answer always gets the same mark, and nothing is sent anywhere to be judged.
3. **The NCERT text is the source of truth.** Each chapter starts as a fact sheet (F01 to F46 for English, E01 to E19 for Science), with the textbook page for every fact. Every clue, line and answer points to a fact ID. Story material we invented is tagged `[frame]` and adds no facts.
4. **Teach before testing.** Every idea gets a worked example with different numbers or a different passage before any puzzle uses it. We assume the student has not read the chapter.
5. **A wrong answer still teaches.** Each judge explains a wrong answer in words written for that mistake.
6. **Make assets once, offline.** Voices, paintings and music are produced on the developer's laptop before release. At play time the browser only plays files and runs code, so a student's visit costs nothing.
7. **Free tools only.** Open-source voice models, free image credits, free hosting. No card details anywhere.
8. **Progress stays on the student's device.** It is saved in the browser (localStorage). There are no accounts, so there is no personal data to protect.

## Tech stack

| Layer | Tool | Version | What it does in Curio |
| --- | --- | --- | --- |
| App framework | Next.js (App Router, Turbopack) | 16.5.1 | Pages, routing, builds every page ahead of time, page-to-page transitions |
| UI | React | 19.3.1 | Every screen: dialogue, notebooks, benches, exam sheets. `<ViewTransition>` animates page changes |
| Game world | three.js, with our own shaders | 0.188 | Draws the 3D places and people of all three chapters |
| 3D building | Blender (Cycles) with Python scripts | 5.3 | Builds each place without a window open, traces how light bounces round it and stores the result in pictures |
| Surfaces and plants | Python with NumPy | | Makes every material, tree and flower from formulas. No downloaded textures |
| Game state | zustand | 5.1 | One store per game, saved to the browser |
| Styling | Tailwind CSS | 4.3.3 | All layout and styling |
| Language | TypeScript | 5 | All app code and the check scripts |
| Check runner | jiti | (via npx) | Runs the TypeScript check scripts without a build step |
| Lint | ESLint with Next.js rules | 10 | Code quality, including React hook rules |
| Sound and music | Web Audio API | built into the browser | Every effect and every music track is made in code. No audio files apart from voices |
| Acted voices | Chatterbox (Resemble AI, MIT licence) | on a laptop graphics card | Speaks every line in each character's voice |
| Voice samples | Kokoro-82M (English) and Indic Parler-TTS (AI4Bharat) | Python 3.11 | Make the short sample each character's voice is copied from. Parler gives the Indian accents in Maths and Science |
| Voice check | faster-whisper | local | Listens to every take and compares it with the script |
| Paintings | Figma's AI image generator, on a free education account | | Backgrounds and characters in one gouache style |
| Image processing | Python with Pillow and NumPy (`process_art.py`) | | Removes the green screen behind characters, trims, converts to WebP |
| Browser tests | Playwright (Python) driving headless Chrome | | Plays every chapter through the real buttons |
| Hosting | Vercel, free (Hobby) plan | free | Serves the private test link |
| Code storage | Git and GitHub | | Daily commits to `main` |

Five font families are served from the app itself, so pages never wait on Google: IM Fell English, Literata, Hind, Kalam and Rozha One.

## Architecture

```mermaid
flowchart TB
  subgraph V["Vercel, free Hobby plan"]
    P["Proxy lock (src/proxy.ts)<br/>checks the test code, sets a 60-day cookie"]
    F["Built pages and static files<br/>paintings, 3D places and people, 1,238 voice MP3s, story text"]
  end
  subgraph B["The student's browser"]
    N["Next.js 16 pages, React 19 screens<br/>16 routes, chapter frame, page transitions"]
    A["Web Audio<br/>music and effects in code"]
    E1["English case<br/>case data, deduction board, lead finder"]
    E2["Maths heist<br/>equation parser, exact fractions, step judges"]
    E3["Science workshop<br/>circuit solver (nodal analysis), drawing marker"]
    E4["Exam, reviews and daily five<br/>step-by-step marker, question generators, Leitner dates"]
    W["3D world, shared by the three games<br/>three.js, walking, camera, people"]
    Z["zustand stores<br/>one per game, plus exam practice and reviews"]
    L["localStorage on the student's device<br/>progress, settings, review dates; nothing sent to a server"]
    N --> E1 & E2 & E3 & E4
    E1 & E2 & E3 --> W
    E1 & E2 & E3 & E4 --> Z --> L
  end
  V -- "pages and files over HTTPS" --> B
```

Vercel runs the proxy on each visit and serves pages built ahead of time. The engines, stores and sound all run on the student's device, which is why a visit costs nothing to serve.

## The three game engines

Each subject got its own kind of game, because each one is tested in a different way. All three share the chapter frame: title screen, sound switches, story log and the rule that sound stops when you leave.

| Chapter | Game | Engine | How it judges | Main files |
| --- | --- | --- | --- | --- |
| English: *Footprints without Feet* (`/footprints`) | The Footprints Case, a detective story in three acts | Nine 3D places to walk through, with React panels on top for dialogue, casebook, deduction board, re-enactment and confrontation | Each claim on the deduction board lists the clue cards that prove it, and each tempting wrong card has its own explanation. A lead finder (`lead.ts`) works out the next useful step from the case data, for hints | `src/game/` (case data in `case/`, the 3D side in `world/`) |
| Maths, Ch. 3: *Pair of Linear Equations* (`/heist`) | The Two-Line Job, a heist in eight stages | 3D rooms where each task has its own spot to walk to. React panels run the "beats": lesson, write an equation, plot a line, solve | `heist/math/linear.ts` parses what the student types into an equation stored in exact fractions, so any equivalent equation is accepted and 49/29 never turns into 1.6896. Wrong answers raise an alarm meter | `src/heist/` |
| Science, Ch. 11: *Electricity* (`/mela`) | Light Up the Mela, eight repair stalls | One 3D fairground that lights up stall by stall. A React bench opens at each stall, with a circuit board on a grid of posts | `workshop/circuit.ts` solves any circuit the student builds by nodal analysis, short circuits included. A circuit passes if it does the job, whatever its layout, and lamps glow, burn out or melt fuses from the real numbers | `src/workshop/` |

All three games stand on one shared 3D world, described next. The puzzles stay in React and SVG on top of it, because text, equations and circuit diagrams need to be sharp and readable. A "simple view" setting swaps the 3D world for paintings on a computer that can't draw it.

## The 3D world

`src/world/` holds the engine that every chapter uses. It replaced the earlier side-view engine (Phaser) on 23 December 2026.

- **Places.** A Python script describes each place. Blender builds it and traces the light, bounces included, into one picture, plus separate pictures for lights the story switches: a fire, an alarm, a row of stalls. In the browser the engine adds those pictures together, so a lamp can come on at no cost. The game fetches the next place while the student is still playing this one (3 to 6 MB on a computer, 2 to 5 MB on a phone). The fair is one single place and takes 13 MB, or 9 MB on a phone.
- **Picture.** Each frame is worked out in real light values and then developed like film (`film.ts`): bloom round lamps, soft focus when the camera is handed a shot, and a colour grade chosen for each place. The light pictures also store the direction light came from, so mortar, planks and cobbles show real relief. People throw live shadows from the lamps nearest them. Fog glows round lamps, wet roads mirror the street, clouds have depth, and snow, rain, embers and fireworks move through all of it. The method and its limits are in `curio/docs/upgrade-look.md`.
- **People.** Each person starts as a painted sheet of front, side and back views. `sculpt.py` and a short file of measurements turn it into a model with bones, then `ears.py`, `hems.py` and `lids.py` add shaped ears, the backs of dark scarves and eyelids that close. Feet stay planted while they carry weight, and coats and plaits move late, like cloth.
- **Controls.** Keyboard, mouse, touch or gamepad: walk, run with Shift, jump with Space, and turn the view by moving the mouse. A grid of the floor, saved with each place, stops the student at walls and finds the way to whatever they click.
- **Camera.** The camera follows on a pole that starts in the student's head and leans over a shoulder. It looks ahead, both along the way the student walks and round to the sides, so it has moved in before a wall arrives. `solid.py` reads the finished models and saves a small map of everything massive (2 to 30 KB a place), which keeps the lens out of door posts, branches and cars. With a wall at the student's back it climbs and looks over their head.
- **Opening screens.** Every chapter opens in its own live world. The camera shows one view after another, and the fair already shows how many stalls the student has lit. A still picture stands there until the world is ready.
- **Full screen.** The corners button (top right, and on each opening screen) or the F key fills the whole screen (`components/chapter/fullscreen.ts`). The browser keeps Esc for leaving full screen, so every window also closes with the key that opened it. iPhones don't let a web page do this, so the button stays hidden there.
- **Movement.** The engine works out every step as it happens and plays no recorded animation. `gait.ts` holds the joint angles of a walk, a jog and a sprint, taken from published gait measurements, and blends them by speed. The standing foot is locked to the ground, then the knee and hip are solved from it. Bodies have momentum, so they lean into turns and need a few steps to stop.
- **Direction.** `director.ts` connects a place to its game: who stands where, what can be examined, where the camera goes when someone speaks.
- **Speed.** The engine watches which part is late. If it is the graphics chip, it lowers the sharpness a step; if it is the processor, it draws mirrors and far people less often. Phones and older chips start with a lighter picture. A laptop with built-in Radeon 780M graphics draws 66 to 72 pictures a second at 1920×1080 in the scenes we timed, the crowded fair included, while other programs run beside it; from where a student enters a place, one picture costs that chip 6.4 to 10.3 of the 13.9 milliseconds it has. While a place opens, its pictures, its shaders and the player are prepared side by side, and nobody appears before they are ready to be drawn. A new browser also has to build small programs of its own for painting labels and panels, which used to stop the world for up to half a second. `FirstPaint.tsx` makes it build them on the chapters page, while the student is choosing.
- **Memory.** In a running chapter the browser holds about 690 MB on the graphics card at full HD in the village and 1,160 MB in the large fairground. At the size of a phone it holds 220 and 410 MB. Computers with less than 8 GB of memory load surfaces and people at half size. When the student leaves a chapter, the engine hands all of it back.

## Shared systems

These sit beside the games and work the same way in every chapter.

- **Exam practice** (`/<chapter>/exam`, code in `src/exam/`). Questions follow the CBSE sample papers for 2026–27. A question is a list of steps, each worth its own marks, the way a marking scheme splits an answer. Finished steps write their lines on a ruled answer sheet, so the student ends up looking at a full written answer. Maths and Science questions get new numbers every time, made by generators that keep drawing numbers until they pass that question's test for a fair sum. Written answers of 15 to 120 words are self-marked against a list of key points, with a model answer. A topic counts as "ready" when every form of it got full marks the last time it came up. Practice papers of 20 marks each: one for English, two each for Maths and Science.
- **Cold-case reviews** (`/<chapter>/review`, `src/review/`). Short reviews come back 1, 3 and 7 days after a chapter is finished, then every two weeks. Each question sits in a Leitner box: right moves it up a box, wrong sends it back to the start.
- **Today's five** (`/today`, `src/study/daily.ts`). Five questions a day, mixed from the chapters the student has finished or ticked. Shakiest boxes come first, and the fifth is a one-mark exam question. The date sets the numbers, so closing the page and coming back finds the same five.
- **Progress** (`/progress`, `src/study/progress.ts`). What to do next, each chapter's state, a list of shaky spots, a five-week calendar and a countdown to the exam. It prints as a one-page report. A progress file moves everything to another phone or laptop.
- **Revision sheets** (`/<chapter>/revise`). One printable page per chapter, with NCERT page numbers (section numbers for Science). A button covers the answers, so the student says each one from memory and taps to check.
- **Story book.** In the English case the textbook's own paragraphs open one by one as the student collects the clues that tell them. The text loads from `public/story-text/`, which is kept out of the public repository.
- **Sound.** Music and effects are synthesised with the Web Audio API: a music-box waltz for the English case, a 1970s Bombay caper for the heist, a night-fair tune in the Khamaj scale for the mela, each with calm and tense moods that dip while someone speaks. Voice files are named by a hash of who speaks and the exact words, so an edited line goes silent until it is recorded again. A wrong recording can never play against a changed line.

## Build pipeline

```mermaid
flowchart TB
  subgraph C["Content"]
    C1["NCERT chapter<br/>read page by page"] --> C2["Fact sheet in docs/<br/>numbered facts with pages"] --> C3["Game data (TypeScript)<br/>each line cites a fact ID"]
  end
  subgraph A["Art"]
    A1["Figma AI paintings<br/>free education credits"] --> A2["Python and Blender<br/>build models, bake light"] --> A3["Art files<br/>17 places, 24 people, 26 paintings"]
  end
  subgraph VO["Voice"]
    V1["vo-lines.ts<br/>lists every spoken line"] --> V2["Chatterbox on the GPU<br/>copies a voice sample"] --> V3{"Whisper hears<br/>the script?"}
    V3 -- "no: retry, up to 5 times" --> V2
    V3 -- yes --> V4["MP3 files<br/>1,238 lines, named by hash"]
  end
  C3 & A3 & V4 --> K["Nine check scripts, tsc, eslint, build<br/>every answer solved a second way; all 16 pages must build"]
  K --> S["Student bot (Playwright)<br/>plays every chapter at laptop, tablet and phone sizes"]
  S --> G["git push to GitHub<br/>public repo; NCERT text and test code stay out"]
  S --> D["vercel deploy --prod<br/>from this computer, with the story text"]
  D --> T["Private test link<br/>curio-playtest.vercel.app, locked by a code"]
```

The three tracks run on the developer's laptop, and only the voice track has a retry loop. Chatterbox records each line, faster-whisper transcribes the take, and a take that does not match the script is recorded again, up to five times. Each character's sample comes from Kokoro-82M for the English case and from Indic Parler-TTS for the Indian voices in Maths and Science. The finished code goes to two places: GitHub gets everything except the NCERT text and the test code, and Vercel gets the full build straight from this computer.

## Testing

Every change runs through nine check scripts, the type checker, the linter and a full build before it is committed. The scripts re-solve every answer by a different route from the one the game uses.

| Check | What it proves | Size of the last run |
| --- | --- | --- |
| `check-case.ts` | Every clue, card, character, place and choice in the three English acts points at something that exists | No problems found |
| `check-leads.ts` | Following only the hints reaches the end of each act, so no player gets stuck | Acts 1 to 3 finish in 17, 18 and 1 steps |
| `check-heist-math.ts` | The equation parser and exact fractions | 71 checks |
| `check-heist-job.ts` | Every Maths puzzle and worked example, replayed | 1,134 checks |
| `check-workshop.ts` | Every Science circuit, puzzle and number | 1,192 checks |
| `check-review.ts` | Every cold-case question, many times over | Passes |
| `check-places.ts` | Everything the student must reach in the 17 places can be walked to | 908 checks |
| `check-study.ts` | Two years of daily fives for six mixes of chapters, the day count, the exam plan and the progress file | 93,241 checks |
| `check-exam.ts` | Marks add up; model answers earn full marks; a nonsense answer earns none; every printed circuit is solved again from the drawing alone | 394,913 checks over 32 topics |
| `npx tsc --noEmit`, `npx eslint`, `npm run build` | Types, code rules, and that all 16 pages build | Clean |

A student bot (Playwright, headless Chrome) then plays each chapter through the real buttons on laptop, tablet and phone sizes. It works every exam topic until the page says "ready", sits every practice paper, and does a second run with only wrong answers to make sure those score zero. It records console errors and screenshots every screen for a person to look at.

## Data, privacy and the test link

Curio collects nothing. There is no server database, no account and no analytics. Progress, settings and review dates live in the browser's localStorage under keys starting `curio-` (for example `curio-exam`, `curio-story-log`, `curio-muted`), so a new phone or browser starts empty until the student opens a progress file saved from the old one.

The private test link runs on Vercel's free plan as the project `curio-playtest`. A small proxy (`src/proxy.ts`) runs before every page:

1. A tester opens the link with `?key=<code>`.
2. If the code matches the host's `TEST_KEY` setting, the proxy sets a cookie for 60 days and removes the code from the address bar.
3. Every later visit with that cookie goes straight through. Without it, the visitor sees a "private testing" page with a box for the code.

Pictures, voices, fonts and code files stay open, because they hold no textbook text. Every page and the story text are locked. Every page also sends `X-Robots-Tag: noindex, nofollow`, so search engines leave it out.

The GitHub repository is public, so the NCERT text and the test code never go into it. The text travels from the developer's computer straight to Vercel when the app is deployed (`vercel deploy --prod`). For the same reason the Vercel project must not be connected to GitHub: a build from there would have no chapter text. Steps are in `docs/test-link.md`.

## Code layout

```
My_edtech_project/
├─ curio/                 the app
│  ├─ src/app/            16 pages: /, /chapters, /today, /progress, and per chapter: game, /exam, /review, /revise
│  ├─ src/components/     every screen; chapter/ holds what all chapters share
│  ├─ src/game/           English case: case data, store, audio, story book
│  ├─ src/world/          the 3D engine all three chapters share
│  ├─ src/heist/          Maths heist: rooms, exact equation engine, notebook
│  ├─ src/workshop/       Science workshop: stalls, circuit solver, drawing marker
│  ├─ src/exam/           exam practice for all three chapters, and the marker
│  ├─ src/review/         cold-case questions and the review schedule
│  ├─ src/study/          today's five, days studied, progress, the progress file
│  ├─ src/proxy.ts        the lock on the test link
│  ├─ scripts/            the nine check scripts, voice line lister
│  ├─ public/game/        3D places and people (3d/), paintings (bg/, ch/), voices (vo-natural/)
│  ├─ voice-source/       Python scripts that record and check voices
│  └─ art-source/         raw paintings, process_art.py, and the 3D scripts (3d/)
├─ docs/                  each chapter's design and fact sheet, exam notes, test-link notes
└─ tools/                 voice models and environments (on this computer only)
```

Kept on the developer's computer only: `curio/public/story-text/` and `curio/private/` (NCERT text), `sample_question_paper/` (CBSE papers), `tools/` (models), `.env*` files (keys).

## Limits today

- **No backend.** Progress moves between devices only by a file the student saves, and a teacher sees only the report a student prints.
- **No usage data.** Testers have to be watched or asked, because Curio records nothing.
- **Writing is self-marked.** Long English answers are checked by the student against key points. No teacher or AI reads them.
- **NCERT permission** is needed before a public release that shows the textbook text.
- **One laptop.** Voices and art are made on one machine with a graphics card. Another developer would need the same setup from `tools/README.md`.
