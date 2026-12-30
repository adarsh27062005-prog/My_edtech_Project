# Build Plan: Detective Learning Game (working name: Curio)

Version 2 · 10 Dec 2026 · Owner: founder (solo) · Builder: Claude

**Changes in v2:** subject changed to CBSE English (literature); zero-cost AI setup (no paid AI API); runs locally on the founder's laptop for now, deployment later.

---

## 1. The product in one paragraph

Students already spend hours in games. Curio turns their syllabus into a game world they explore. A student picks a chapter (or later uploads their own notes), and Curio builds a **detective case** from it: a town, characters who know things, clues, suspects and a mystery that can only be solved by understanding the chapter. Nobody reads a wall of text and answers a quiz. You question people, collect evidence, connect causes to effects, catch liars using facts, and solve the case. Days later the game reopens "cold cases" just before the student would forget them.

**Rule we never break:** if a player could win without understanding the concept, the design is wrong.

---

## 2. Phase 1 target: one group, done perfectly

**Long-term target:** CBSE English, Classes 6–12 (the founder's choice).
**Phase 1 slice (proposed, confirm before build):** start with one class and three stories, done perfectly, then widen class by class.

| | Phase 1 decision (proposed) |
|---|---|
| **Who** | CBSE Class 10 students (age 15–16): board-exam year, strongest reason to revise |
| **Subject** | English Literature, supplementary reader *Footprints without Feet* + main reader *First Flight* |
| **Scope** | 3 cases, one per story, all from **public-domain** authors: **"Footprints without Feet"** (H.G. Wells), **"The Necklace"** (Guy de Maupassant), **"The Proposal"** (Anton Chekhov) |
| **Where it runs** | The founder's laptop, in a browser (local). Phones on the same Wi-Fi can also open it. Online deployment later. |
| **Upload-your-own-notes** | Not in Phase 1. Upload comes in Phase 2. |

**Why literature fits the detective format:** stories already have characters with motives, secrets and lies, and exam questions are about exactly that: character traits with evidence, sequence of events, cause and consequence, themes, "who said this and why".

**Why these three stories:** they're in the current Class 10 syllabus (confirmed in the official CBSE 2025–26 English LL (184) syllabus: "Footprints Without Feet" and "The Necklace" in *Footprints without Feet*, "The Proposal" in *First Flight*), they have mystery built in (an invisible thief, a lost necklace, a quarrel over land), and their authors died long enough ago that the stories are public domain. That avoids copyright trouble for the demo: we retell the stories in our own words and don't copy NCERT's adapted text. Most other chapters (Ruskin Bond, Anne Frank, etc.) are still under copyright, which we'll need to plan for before covering all of Classes 6–12.

**Grammar and writing skills** (also part of CBSE English) don't fit the detective format. They get their own framework in a later phase.

### Quality bar: Phase 1 is "done" only when all of these are true

- [ ] **Zero factual errors** in all 3 cases (every clue checked by AI verifier + human review against the syllabus)
- [ ] Every case can be finished; no dead ends, no soft-locks (automated playthrough tests)
- [ ] First screen loads in under 3 s on a mid-range Android phone on 4G
- [ ] Game runs at a steady 60 fps on that phone
- [ ] NPC replies start in under 1.5 s; voices play without gaps
- [ ] NPCs never give away the answer, never break character, never go off-topic or unsafe (tested with 200+ adversarial prompts)
- [ ] A case takes 15–25 minutes (one sitting)
- [ ] 10 real students play it without help; at least 8 finish a case and say they'd play another
- [ ] Students score higher on a 7-day delayed test than a textbook-only comparison group (see section 10)

---

## 3. Game design: the Detective framework

### Core loop (one case)

1. **Briefing.** A short animated intro sets up the mystery.
   *Example ("Footprints without Feet"):* "Iping, England. Clothes are vanishing from the vicarage, money is missing, and a stranger wrapped in bandages has taken a room at the inn. Who is the thief, and how is he doing it?"
   On the deduction board the student links *Griffin → traits* (brilliant, lawless, bad-tempered) with evidence, puts events in order, and connects the story's theme (science without ethics) to what happened. These are exactly the board-exam question types.
2. **Explore.** Walk a small top-down town (4–6 locations: tavern, press, palace, market, docks).
3. **Interview.** Talk to characters. Each knows certain facts from the chapter. You type or pick questions; they answer in character and in voice. Ask vague questions and you get vague answers, so good questions are rewarded.
4. **Collect evidence.** Facts become **evidence cards** (documents, objects, testimony), each tied to a line in the syllabus.
5. **Deduction board.** The main learning mechanic. Pin cards and draw links: *cause → effect*, *person → idea*, *event → date*, *before → after*. The game checks every link. A correct link unlocks new leads; a wrong one gets a nudge from the detective partner. This is active recall plus connecting ideas, and you can't fake it.
6. **Confrontation.** Suspects tell lies that contradict the facts. You catch a lie by presenting the right evidence card at the right moment. This tests whether you actually understood.
7. **Accusation.** Name the culprit, motive and chain of causes. You only win if the reasoning is correct.
8. **Case file.** A one-page summary of what you learned, in your own case notes. This becomes the revision sheet.
9. **Cold cases (spaced repetition).** 1, 3 and 7 days later, a short 3-minute "the case was reopened" challenge brings back the facts the student is about to forget.

### What makes it feel like a game, not a quiz

- A world to move through, with characters who have personalities, secrets and moods
- Choices: who to question first, which evidence to show, who to trust
- Consequences: accuse the wrong person and the real culprit escapes (you replay part of the case)
- A partner character (the student's sidekick) who reacts, jokes and gives hints when the student is stuck
- Progression: detective rank, case badges, an unlockable office you decorate
- Sound and voice: every main character is voiced; the town has ambient sound

### Learning science built in (not bolted on)

| Technique | Where it lives in the game |
|---|---|
| Active recall | Deduction board and confrontations: you produce the fact, the game doesn't show it |
| Elaboration | Linking causes and effects on the board |
| Spaced repetition | Cold cases at 1/3/7 days |
| Feedback | Wrong links get a specific in-world nudge, not "Wrong!" |
| Interleaving | Later cases reuse evidence from earlier ones |
| Mastery | You can't accuse until key links are proven |

### Controls

- Phone: tap to move, tap characters, drag cards on the board
- Laptop: WASD or click, keyboard shortcuts
- Typing questions is optional; suggested questions always available (for slow typists and small screens)

---

## 4. How the system works

```
                 ┌──────────────────────── OFFLINE (before students play) ─────────────────────────┐
Syllabus chapter │  1. Ingest      2. Knowledge map      3. Case generator      4. Verifier       │
(PDF / text)  ──►│  read & split → facts, people,     →  fills Detective     →  every clue must   │
                 │                 causes, dates,         template (cast,        trace to a source │
                 │                 misconceptions         clues, lies, board)    line; AI + human  │
                 └──────────────────────────────────────────────────────────────────┬─────────────┘
                                                                                     │ approved case (JSON)
                                                                                     ▼
                 ┌──────────────────────── LIVE (while students play) ────────────────────────────┐
Student ────────►│  Game engine (browser)        NPC brain (AI)            Learning tracker        │
 phone/laptop    │  world, movement, board,  ◄►  in-character replies,  ►  what the student knows, │
                 │  rules, right/wrong           grounded in case facts    schedules cold cases    │
                 └────────────────────────────────────────────────────────────────────────────────┘
```

**Who decides right and wrong:** always the game engine, using the approved case file. The AI never decides if a student is correct. It only talks.

### Main parts

1. **Content pipeline** (offline): turns a chapter into an approved case. Runs as a background job; a human reviews before publishing.
2. **Case format**: a strict, versioned JSON schema (locations, characters, facts, evidence, valid links, lies, solution). The engine refuses any case that doesn't match.
3. **Game engine**: 2D top-down world, dialogue system, evidence inventory, deduction board, save/load.
4. **NPC brain**: for each character, a prompt containing only what that character knows, their personality, what they must never reveal, and safety rules. Replies are checked before display.
5. **Learning tracker**: every action becomes data (which links were right/wrong, time taken, hints used). Builds a per-student memory model and schedules cold cases.
6. **App shell**: sign-up/login, case library, progress, settings, parent view.
7. **Admin/review tool**: where we review generated cases, fix clues and approve them.

---

## 5. Technology choices

| Need | Choice | Why |
|---|---|---|
| Web app | **Next.js** (React, TypeScript) | Standard, fast, works great on Vercel, I can build and test it end-to-end |
| Game engine | **Phaser** (2D web game framework) | Mature, fast on phones, no install, huge community |
| Maps | **Tiled** map format (JSON) | Industry-standard 2D map format Phaser reads directly; I can generate and edit the files |
| Hosting | **Local** (founder's laptop) in Phase 1; **Vercel** when we go online | No cost now; same code deploys later |
| Database, login | **SQLite** on the laptop in Phase 1; **Supabase** when online | Free, no setup; easy move to Supabase's Postgres later |
| Voices | **Kokoro** (open-source, runs on the laptop, free) | Every scripted line is generated **once** and saved as an audio file. ElevenLabs' free tier (10,000 characters a month) is too small for a whole chapter (about 20,000) |

### Zero-cost AI setup (no paid AI API in Phase 1)

| Job | Who does it | Cost |
|---|---|---|
| Knowledge maps, case writing, all scripted dialogue | **Claude, in this workspace, while building** | Nothing extra |
| Fact verification | Claude + a second independent check pass + your human review | Nothing extra |
| What characters say during play | **Scripted dialogue trees** with suggested questions (like the best detective games) | Free, instant, 100% reviewed |
| Free-typed questions to characters (optional extra) | A **local AI model on your laptop** via Ollama (already installed). Your RTX 3050 (6 GB) can run a small model such as Qwen 3 or Gemma 3 | Free, runs offline |
| Later, when funded | Claude API through Vercel AI Gateway for live chat and auto-generating cases from uploads | Pay per use |

**Why this is a quality upgrade, not just a cheap option:** scripted dialogue is written and checked before any student sees it, so it's never wrong, never off-topic and never slow. The local model only handles extra questions outside the script, it's strictly limited to that character's facts, and when unsure the character steers back to the suggested questions. If the local model isn't running, the game still works fully.
| Product analytics & session replay | **PostHog** | See exactly where students get stuck or quit |
| Error monitoring | **Sentry** | Know about crashes before students tell us |
| Code storage & history | **GitHub** | Every change saved and reversible |
| Automated testing | **Playwright** | Bots play every case start to finish on every change |
| Phone install (later) | PWA in Phase 1; Capacitor wrapper for Play Store in Phase 3 | |

---

## 6. Accuracy safeguards (fixing the hackathon's "dumb results")

1. **AI only writes from the knowledge map.** Every fact in a case links back to a sentence in the source chapter.
2. **Strict schema.** Generated cases must match the case format exactly or are rejected and regenerated.
3. **Two-model check.** A different model re-reads each clue against the source and flags anything unsupported.
4. **Rule-based checks.** The case must be solvable: every required link must be discoverable, no circular clues, no missing evidence. Code checks this, not AI.
5. **Human approval.** Nothing reaches students until reviewed in the admin tool. (Phase 1: you review, with my checklist. Later: paid subject teachers.)
6. **NPC guardrails.** Characters only know their own facts. A filter blocks answers that reveal the solution, go off-topic, or are unsafe for teens.
7. **Test set.** A fixed list of tricky questions is run against every NPC on every change. If accuracy drops, the change doesn't ship.

---

## 7. Art, sound and feel

- **Art style:** detailed top-down 2D (think Stardew Valley / classic Pokémon in feel, but our own art), period-correct for each case (1840s Europe, 1920s India, etc.)
- **Base tilesets:** licensed packs (CC0 or paid commercial licence) so the world looks consistent from day one
- **Custom art via AI:** character sprites and portraits (SpriteCook), key art and cutscene illustrations (Higgsfield), all with one fixed style guide so everything matches
- **Characters:** every main character gets a portrait, 4-direction walk sprite and 3–4 expressions (neutral, nervous, angry, happy)
- **Voices:** Kokoro, one voice per character (British voices; blends for the boys and the reporter)
- **Music & sound:** a calm investigation theme, a tense confrontation theme, a victory sting, ambient town sounds, UI sounds
- **No copyrighted characters.** Everything is original or properly licensed.

---

## 8. Build milestones (Phase 1)

Estimates assume steady daily work together. Each milestone ends with something you can click and see.

| # | Milestone | What you'll see | Done when |
|---|---|---|---|
| **M0** ✅ | Setup | Empty Curio app running on your laptop, opening in your browser | Starts with one command; voice key working. **Done 10 Dec 2026** |
| **M1** 🟡 | Game design doc + paper test | Full design of case 1 written out; you test it on paper with 2–3 students | Students understand the loop without explanation. **Design + kit done 10 Dec 2026 (`docs/`); paper test skipped for now at your request: test with real students on the playable build instead** |
| **M2** ✅ | Playable grey-box | Walk a placeholder town, talk to placeholder NPCs, pick up evidence | Case 1 playable start-to-finish with boxes and plain text. **Skipped grey-box: built straight with painted art. Act 1 playable start to finish, 10 Dec 2026** |
| **M3** ✅ | Deduction board + confrontations | The core learning mechanics working | A tester can solve case 1 only by getting the links right. **Done for all three acts of “Footprints without Feet”, 10 Dec 2026: Act 1 (Iping), Act 2 (London: footprint trail, disguise matching, flashbacks played as Griffin, 10-event story order, character board, reporter confrontation) and Act 3 finale “The Voice in the Bar” (Griffin's unseen voice argues his own case; break five lies with evidence from both acts, then answer what the story shows)** |
| **M4** | Case format + review screen | Cases stored as checked data files; a review screen where you read every clue and line before it goes live | Case 1 fully written, checked and approved |
| **M5** 🟡 | Voices + optional free-typed questions | Every scripted line voiced; local AI answers extra questions in character, with guardrails | Game works fully with the local AI switched off; with it on, passes the 200-prompt safety/accuracy test. **Voices done for both chapters, 10 Dec 2026: all 392 scripted lines (329 English, 63 Maths) have a Kokoro recording and an acted Chatterbox recording, each checked word-for-word by a speech recogniser. The Maths heist speaks with Indian accents (voices made with Indic Parler-TTS). See `curio/voice-source/README.md`. Free-typed questions are an app-wide feature, not chapter work: to be planned with the next framework** |
| **M6** ✅ | Art & audio pass | Real art, voices, music | Looks and sounds like a real game on a phone. **Done 10 Dec 2026: art, procedural sound, voices (Kokoro + acted Chatterbox set) and music for both chapters. Music is composed in code (`src/game/audio/music.ts`): a music-box waltz for Footprints, a 1970s Bombay caper for the heist, each with a calm and a tense mood, ducking under voices, own on/off button** |
| **M7** 🟡 | Accounts, progress, cold cases | Login, save, case library, spaced repetition, parent view | A student can play case 1 today and get a cold case tomorrow. **Cold cases done 10 Dec 2026 (in this browser, no account yet): finishing a chapter books 3-minute reviews for day 1, 3 and 7, then every two weeks, shown on the library page (`/footprints/review`, `/heist/review`). Missed questions come back first (Leitner boxes). Maths questions are made fresh each time and checked by `scripts/check-review.ts`. Printable revision sheets at `/footprints/revise` and `/heist/revise`. Accounts and the parent view are app-wide features (they need a database and login), to be planned with the next framework** |
| **M8** | Cases 2 & 3 | All 3 cases reviewed and live | Zero factual errors after review |
| **M9** | Quality hardening | Speed on phones, bug fixes, accessibility | All quality-bar boxes in section 2 ticked except the pilot |
| **M10** | Pilot study | Real students, real results | Pilot report with numbers (section 10) |
| **M11** 🟡 | Show-ready | Landing page, demo video, pitch deck | Ready to show investors, schools, competitions. **Landing page done 10 Dec 2026: `/` speaks for Curio as a whole (no chapter cards; those live at `/chapters`), with a living hero painting (lamp, laser beams, snow, footprints, steam from the chai) and smooth page-to-page transitions. Demo video and pitch deck not started** |
| **H1** ✅ | Heist framework, first job (brought forward from Phase 3) | “The Two-Line Job”: NCERT Class 10 Maths Ch. 3, *Pair of Linear Equations in Two Variables*, at `/heist`. Library home at `/`, detective case moved to `/footprints` | **Playable start to finish, 10 Dec 2026.** Design and fact sheet in `docs/job-01-pair-of-linear-equations.md`. Exact maths engine (any equivalent equation accepted; `scripts/check-heist-math.ts`, 71 checks) and every puzzle replayed by `scripts/check-heist-job.ts` (432 checks). Rooms: writing equations, plotting laser beams, consistent/inconsistent/dependent pairs, the ratio test, substitution and elimination machines, two-case digits problem, a word-problem getaway. **Complete, 10 Dec 2026:** painted art for all six rooms and Nani, Bunty and Seth; a 1970s Bombay caper score with calm and tense moods; every line voiced in Indian-accented acted voices; cold cases at `/heist/review` and a revision sheet at `/heist/revise` |
| **W1** ✅ | Workshop framework, first chapter | “Light Up the Mela”: NCERT Class 10 Science Ch. 11, *Electricity*, at `/mela`. Design in `docs/bench-01-electricity.md` | Every idea in the chapter taught before it is tested; plays from start to end on laptop and phone. **Done 13 Dec 2026.** Still to come: the founder's own play-through, then real students |
| **3D1** ✅ | Third-person 3D world (brought forward from Phase 4) | Every chapter walked through in 3D: nine places for Footprints, seven for the heist, one fairground for the mela, 24 people modelled from painted sheets. The puzzles stay on top as sharp panels | All three chapters play from start to end by walking. **Done 23 Dec 2026; running, jumping and the mouse camera on 23 Dec, full screen on 27 Dec** |
| **3D2** ✅ | Look upgrade | One picture engine for all chapters: bounced light, live shadows, surfaces with relief, skin and cloth light, weather, glowing lamps, film colours. Method in `curio/docs/upgrade-look.md` | Steady 60 pictures a second or more on an ordinary laptop, a lighter version for phones and old computers, everything played through again. **Done 30 Dec 2026** (started 28 Dec): 66 to 72 pictures a second at 1920×1080 on a laptop with built-in Radeon 780M graphics, a chapter opens in 5 to 6 seconds the first time and in 2 to 4 after that, all acts, rooms and stalls replayed |

---

## 9. Testing (how we keep quality high)

- **Automated playthroughs:** bots play every case start to finish on every change (Playwright)
- **AI evals:** fixed accuracy and safety test sets for NPCs and the pipeline; results tracked over time
- **Phone testing:** real mid-range Android device + emulated slow network
- **Accessibility audit:** readable text sizes, colour contrast, works without sound (subtitles)
- **Design reviews:** structured critique of every screen before it's final
- **Session replays:** watch real students' sessions (with consent) to find confusion

---

## 10. Pilot study (the proof that matters)

- **Group:** 20–30 Class 10 students (friends, family, a local tuition centre)
- **Method:** pre-test → half play the case, half read the chapter for the same time → post-test right after → **delayed test 7 days later**
- **Measure:** delayed test score difference, completion rate, "would you play another?" and time spent voluntarily
- **Consent:** written parental consent for every under-18 participant (required by India's DPDP Act 2023)
- **Output:** a one-page result you can put in front of investors and schools

---

## 11. Tools Claude needs (connectors, plugins, skills)

### Already available in this setup

| Tool | Used for |
|---|---|
| Frontend design skills (frontend-design, impeccable, ui-ux-pro-max, design-taste-frontend) | App screens, menus, landing page |
| Design plugin (critique, accessibility review, UX copy, user research) | Screen reviews, a11y audit, interview guides for students |
| Vercel plugin + skills (AI SDK, AI Gateway, Workflows, storage, auth, deploy) | Hosting, AI wiring, background jobs |
| claude-api skill | Correct, current Claude API usage and caching |
| Playwright skill + built-in browser | Automated tests, screenshots, playthroughs |
| unslop / stop-slop | NPC dialogue and marketing copy that doesn't read as AI-written |
| deep-research | Competitor and learning-science research |
| dataviz | Pilot results and progress dashboards |
| pptx / docs | Pitch deck, pilot report |
| Higgsfield (read-only now) | Browsing models and past generations |
| Blender MCP | Phase 3+ (3D), or rendering consistent sprites from 3D models |

### Needs connecting or installing

| Tool | Why | Priority |
|---|---|---|
| **Vercel connector** (installed, needs sign-in via /mcp) | Deploy, logs, env vars, domains | Must have, M0 |
| **GitHub** plugin (+ a GitHub account) | Code storage, history, reviews | Must have, M0 |
| **Supabase** plugin | Database, login, storage, vector search | Must have, M0 |
| **SpriteCook** plugin | Character sprites, tilesets, UI kit, animations | Must have, M6 |
| **Higgsfield full connector** (higgsfield.ai/mcp?tab=claude) | The current one is read-only; full one generates key art and cutscene images | Must have, M6 |
| **ElevenLabs** account + API key | Character voices (used by the app directly; their Claude connector is for voice agents, not needed) | Must have, M5–M6 |
| **Sentry** plugin | Crash and error tracking | Should have, M7 |
| **PostHog** plugin | Analytics, session replay, AI cost tracking | Should have, M7 |
| **Figma** connector (installed, needs sign-in) | Only if you want to see or edit designs in Figma | Optional |
| **Linear** or **Notion** (installed, need sign-in) | Task tracking, if you want a board to follow progress | Optional |
| **Razorpay** | Payments in India | Phase 3 |

### Art and music without spending money

- **Free CC0 asset packs** (no licence fee, no attribution required, commercial use allowed), e.g. Kenney.nl and CC0 packs on OpenGameArt, as the base for maps and UI
- **SpriteCook / Higgsfield** for custom characters and key art, using whatever free credits the accounts have; we spend them only on final art
- **Music:** CC0 tracks; sound effects synthesised in code (no files needed)

---

## 12. Cost in Phase 1 (local, zero-budget setup)

| Service | Phase 1 cost | Notes |
|---|---|---|
| Code, game engine, database | Free | All open-source, runs on your laptop |
| AI for content writing | Free | Done by Claude in this workspace |
| AI for live free-typed chat | Free | Local model via Ollama on your laptop |
| ElevenLabs voices | Free tier to start | Lines generated once and saved. The free tier has a monthly character limit and requires attribution; a paid plan is needed before commercial use |
| SpriteCook / Higgsfield | Existing credits | Spent only on final art |
| GitHub, PostHog, Sentry | Free tiers | Optional in a local-only phase |
| Vercel, Supabase, domain | Not needed yet | Only when we go online |

---

## 13. Risks and how we handle them

| Risk | Plan |
|---|---|
| Game is fun but students don't learn more | Pilot measures it; we iterate on the deduction board until the numbers move |
| Students find it slow or confusing | Paper test in M1, session replays, cases kept to 15–25 min |
| AI says something wrong or unsafe to a minor | Guardrails, test sets, human-approved cases, NPCs only know their own facts |
| AI costs grow with users | Pre-generate and cache everything possible; cheap model for live chat; per-user limits |
| Copyright | Phase 1 uses public-domain stories only, retold in our own words; never copy NCERT's text. Copyrighted chapters (most of Classes 6–12) need a plan (summaries and analysis only, or licences) before we cover them |
| Children's data | Parental consent, minimal data, no personal info sent to AI, Indian data-protection compliance |
| Solo founder bandwidth | Clear milestones; you focus on students, schools and feedback; I build |

---

## 14. After Phase 1

- **Phase 2:** More of CBSE English: Class 9 and Class 12 stories, then Classes 6–8 with a younger art style and simpler cases; go online (Vercel + Supabase); upload-your-own-notes; teacher dashboard
- **Phase 2b:** A **grammar and writing** framework for CBSE English (e.g. an "editor's desk" or "forger" game where you fix tampered documents)
- **Phase 3:** More **Heist** jobs (the first, Class 10 Maths Ch. 3, is built: see H1); Play Store app; payments; school licences
- **Phase 4:** More **Workshop** chapters (the first, Class 10 *Electricity*, is built: see W1), **Code Robot**, multiplayer detective teams (the 3D world is built: see 3D1 and 3D2)

---

## 15. Decisions needed from you

1. Confirm the Phase 1 slice: CBSE Class 10 English, 3 public-domain stories (then widen to Classes 6–12)
2. ~~Product name~~ Decided: **Curio** for now
3. ~~Connectors~~ Done. No paid AI: using the zero-cost setup in section 5
4. Testing students: founder is arranging 10–30 Class 10 students
