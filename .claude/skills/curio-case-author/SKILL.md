---
name: curio-case-author
description: Write or extend a Curio detective case (the CaseFile data in curio/src/game/case/) from an NCERT English chapter, keeping every fact true to the NCERT text. Use this whenever the work is about a Curio case or act: designing a new case such as "The Necklace" or "The Proposal", adding Act 2 of "Footprints without Feet", writing NPC dialogue, evidence cards, the deduction board, a re-enactment puzzle or a confrontation, or checking existing case text for canon mistakes, even if the user only says "next story" or "add the London part".
---

# Curio case author

Curio teaches CBSE English chapters by letting a student solve the story as a detective. Students are examined on the **NCERT adapted text**, so a fact that is true in the original novel but absent from NCERT is still a bug: it teaches the student something they could lose marks for. Everything below serves that.

## 1. Build the fact sheet first

Before writing any game text, read the chapter itself (the NCERT PDF; on ncert.nic.in use the built-in browser, because plain web fetch fails TLS there). Write a numbered fact table into `docs/case-NN-<slug>.md`, one row per fact with its page, in the style of `docs/case-01-footprints-without-feet.md` (F01, F02, ...).

Rules for the table:
- Quote or closely paraphrase. If NCERT is vague ("some time", "one morning"), stay vague. Do not sharpen it into "hours" or "the same day".
- If NCERT leaves a character unnamed (the clergyman, his wife), they stay unnamed in the game.
- Mark anything you invent for the game frame (the detective, Wren, why we are in the village) as `[frame]`. Frame material may set the scene but must never add story facts.

## 2. Plan the case around what the student should learn

Pick 4–6 learning points (who did what, why, what it shows about a character, the story's order of events). Each learning point should be something the student *proves* on the deduction board or *uses* in a confrontation, not something they just read. Then design:
- **Places**: 4–6 painted locations. Each needs a 1376×768 background and a walk band.
- **Witnesses**: topic-menu conversations. Each topic that gives evidence should come from a fact row.
- **Evidence**: 8–10 cards, each with `facts` (fact IDs) and `page`.
- **Board**: one question, three claims, each needing at least two valid cards, with a "wrong" explanation for every tempting wrong card that tells the student *why* it does not prove the claim.
- **Re-enactment or similar puzzle**: ordering events from the text.
- **Confrontation**: three false statements, each broken by specific cards.
- **Learned list** for the end screen: plain sentences, each with its NCERT page.

## 3. Write the data

The schema lives in `curio/src/game/case/types.ts`; `curio/src/game/case/case01.ts` is the worked example. Copy its shapes rather than inventing new ones. If a case truly needs a new mechanic, add it to `types.ts`, the store (`curio/src/game/state/store.ts`) and the UI in one change.

Things that are easy to get wrong:
- Every evidence ID used in `effects`, `board.claims[].valid/required/wrong`, `confrontation.statements[].answer`, `boardNeeds` and conditions must exist in `evidence`.
- `heard` conditions use `"npc:topic"`. Topics that depend on earlier ones need a `when`.
- The board unlocks when all `boardNeeds` cards are held, so every one of them must be reachable without the board.
- Hotspot rects, stand points and NPC positions are in 1376×768 stage pixels; stand points must be inside the walk band.

## 4. Voice

Dialogue is short, spoken and in character. A Class 10 student reads it, many in their second language, so keep sentences plain and under about 20 words. Wren hints by asking a question or pointing at a place, not by giving the answer. Avoid stock AI phrasing (run the copy past the unslop or stop-slop skill).

## 5. Check before calling it done

1. Canon pass: go through every line of dialogue, every card summary and the learned list against the fact table. Any claim without a fact row is either cut or marked `[frame]` and kept free of story facts.
2. `npx tsc --noEmit -p .` and `npx eslint src` in `curio/`.
3. Play it in the browser preview from a fresh save (clear `localStorage` key `curio-case-NN`) to the end screen, including one wrong board pin and one wrong confrontation card.
4. Update `BUILD_PLAN.md` milestones.

## Art

Art is made on free daily credits (Figma AI), painted gouache style matching the existing backgrounds. Characters are generated on a flat chroma-green background and keyed by `curio/art-source/process_art.py`; add the new names there. Never add payment details to get more credits.
