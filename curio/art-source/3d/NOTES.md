# People: where this stands

`python cast.py wren mrs-hall landlord` builds those people (about 10 s each), `python cast.py all` builds everyone in `CAST`,
and `python detective.py` builds the detective. All write `public/game/3d/people/<name>.glb` and `sheets/<name>-atlas.jpg`.

English: detective, wren, mrs-hall, landlord, clergyman, clergy-wife, jaffers, assistant, reporter, shopkeeper, boy, griffin.
Heist: brain, nani, bunty, guard. Mela: apprentice, bua, pinky, chachi, halwai, babu, and villager and villager-f for the crowd.
Looked at in the engine: all of them.

`python crown.py public/game/3d/people/<name>.glb` closes the open ring at the top of a head. `sculpt.py` calls it for every new person.
Sheets of assistant, boy, clergy-wife, clergyman, guard, jaffers, landlord, reporter, shopkeeper and wren were painted with older
versions of the scripts: a rebuild with `cast.py` changes them, so compare before keeping it.

## Known blemishes
- mrs-hall: the shawl gapes when her arms are folded. Don't use the `folded` pose for her.
- landlord: a dark gap shows beside the apron from the side when his arms are folded.
- assistant: a darker patch at the nape and temple. reporter: a thin outline round the ear. shopkeeper: a stray ink line on the upper arm.
- Everyone: at a full stride the legs reach a little further than a real walk would.

## Adding a person
1. Paint a turnaround sheet (front, left side, back, same height, green or clear background) into `sheets/<name>.png`.
2. Read the landmarks off ruled views, in front-view rows and sheet pixels. Side views often sit 3 to 6 px lower at the head:
   give `align={"side": [(row in the side view, row in the front view), ...]}`.
3. Write a function in `cast.py` and add it to `CAST`. Order of calls: bones, measure, hang, clothes, sleeves, hands, legs, shoes,
   head, neck, hats and hair pieces, build. Ring counts must be multiples of 4.
4. Bare ears: pass the `face` half widths by hand, or the skin finder swallows the ears.
5. Look at them in the engine from all sides, walking and talking, before calling it done.

# Places

English: village, inn-bar (also the bar at dusk), inn-room, study, jaffers, london-street, burnt-house, drury-lane, store (day and night).
Heist: rooftop, gate, hall, fuses, den, vault, getaway. Mela: mela, one fairground with eight stalls.

- `kit.py` is the drawing kit, `builds.py` houses and outdoor things, `rooms.py` interiors, `city.py` London terraces, shopfronts and kerbs.
- `forge.py` makes the surfaces (colour and height), `plants.py` the trees and flowers, `fronts.py` modelled doors, windows and shutters.
  `matter.py` marks which part of a painted person is skin, hair, cloth or leather, so each can answer light its own way. How light, surfaces and baking work: `docs/upgrade-look.md`.
- A full bake of one place takes two to four minutes on the graphics card. `-- fast` is a draft: never ship it.
- `python data.py <place>` changes spots, starts, people and effects without baking again.
- Wet ground: a tile name ending in `~wet` shines once `s.data["wet"]` is above 0, and mirrors the place on fast machines.
- Raised ground (steps, kerbs): `s.data["levels"]`.
- `mix:a|b|c|w` blends three tiles up a wall by the wall's own metres; `sooty()` in `city.py` uses it.
- Leave at least 0.9 m between solid things or nobody can walk through.
- `shy(x, z, w, d, h)`: a space the following camera keeps out of, such as under an awning. People can walk there.
- Colours, exposure and fog of a place: `LOOKS` in `src/world/looks.ts`. A place can have three moods: the first, `then` (the fair with
  its power back) and `high` (seen from up on the giant wheel, with thinner fog). Fields and far trees under the horizon come from `plain` in `sky.ts`.
- `python stills.py` (with the app running on port 3000) retakes the opening pictures and chapter cards after a place has changed.
- `npx jiti scripts/check-places.ts` proves that every clue, door and person in the case has a spot you can walk to.

Small things to fix at the next bake: a bottle and candle stand on the very edge of a table in inn-bar.
