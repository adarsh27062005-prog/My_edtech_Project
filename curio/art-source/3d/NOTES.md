# People: where this stands

`python cast.py wren mrs-hall landlord` builds those people (about 10 s each), `python cast.py all` builds everyone in `CAST`,
and `python detective.py` builds the detective. All write `public/game/3d/people/<name>.glb` and `sheets/<name>-atlas.jpg`.
Then run `python ears.py <name>` (gives the head its ears), `python hems.py <name>` (detective and boy only: the back of the dark scarf,
and the strip under the slit of the coat) and `python lids.py` (everybody's eyelids), in that order. All three end with
`node mesh.mjs people <name>`, which adds two simpler bodies for farther away. Without them the full body is drawn at any distance.
`python detective.py some-file.glb` is a test build: it writes no material map and no large picture, so never copy it into the game.

English: detective, wren, mrs-hall, landlord, clergyman, clergy-wife, jaffers, assistant, reporter, shopkeeper, boy, griffin.
Heist: brain, nani, bunty, guard. Mela: apprentice, bua, pinky, chachi, halwai, babu, and villager and villager-f for the crowd.
Looked at in the engine: all of them.

`python crown.py public/game/3d/people/<name>.glb` closes the open ring at the top of a head. `sculpt.py` calls it for every new person.
Sheets of assistant, boy, clergy-wife, clergyman, guard, jaffers, landlord, reporter, shopkeeper and wren were painted with older
versions of the scripts: a rebuild with `cast.py` changes them, so compare before keeping it.

## Known blemishes
- mrs-hall: the shawl gapes when her arms are folded. Don't use the `folded` pose for her.
- landlord: a dark gap shows beside the apron from the side when his arms are folded.
- assistant: a few light flecks at the hairline of the nape. shopkeeper: a stray ink line on the upper arm.
- Everyone: at a full stride the legs reach a little further than a real walk would.

## Adding a person
1. Paint a turnaround sheet (front, left side, back, same height, green or clear background) into `sheets/<name>.png`.
2. Read the landmarks off ruled views, in front-view rows and sheet pixels. Side views often sit 3 to 6 px lower at the head:
   give `align={"side": [(row in the side view, row in the front view), ...]}`.
3. Write a function in `cast.py` and add it to `CAST`. Order of calls: bones, measure, hang, clothes, sleeves, hands, legs, shoes,
   head, neck, hats and hair pieces, build. Ring counts must be multiples of 4.
4. Bare ears: pass the `face` half widths by hand, or the skin finder swallows the ears. Then give the ear a line in `EARS` (`ears.py`).
5. Look at them in the engine from all sides, walking and talking, before calling it done.

`f.rope()` hangs a band or a plait from one point. `f.strap()` carries a flat band over a shoulder and down the back (Nani's sari); it
takes its colours along the cloth from the back view (`ink`), so the pattern doesn't smear where the band bends.

Necklines have no gaps, whatever the head does. `f.neck(rows, skin=…, into=dress, melt=(a, b))` runs the neck on into the top edge of a
garment, moves with it there, and lets plain skin turn into the painted chest between rows a and b. `f.yoke(coat, back, front, col, w, d, box)`
puts a shirt between a collar and the wider edge of a jumper or waistcoat; `box` is a plain patch of that shirt in the painting.
`"bare": .17` in a garment's paint says that skin is painted on the top 17 % of it, so that part answers light as skin.

# Places

English: village, inn-bar (also the bar at dusk), inn-room, study, jaffers, london-street, burnt-house, drury-lane, store (day and night).
Heist: rooftop, gate, hall, fuses, den, vault, getaway. Mela: mela, one fairground with eight stalls.

- `kit.py` is the drawing kit, `builds.py` houses and outdoor things, `rooms.py` interiors, `city.py` London terraces, shopfronts and kerbs.
- `forge.py` makes the surfaces (colour and height), `plants.py` the trees and flowers, `fronts.py` modelled doors, windows and shutters.
  `matter.py` marks which part of a painted person is skin, hair, cloth or leather, so each can answer light its own way. How light, surfaces and baking work: `docs/upgrade-look.md`.
- `machines.py` models the machines (fuse boxes, switchboard, knife switches, meters, generator, van, balloons, the big wheel's cabins),
  `wares.py` the clothes, the stag's head and the goods on the stalls' shelves, `players.py` the three puppets, masks, false noses, whiskers
  and wigs. `s.picture("pic:<name>", …)` puts the model there when one of these files has it (`@model("<name>")`), and the flat
  picture when none does. `letter()` in `bombay.py` makes the A, B, C and 1 to 4 on plates.
  Shoes and boots come from `shoe()` in `wares.py`, hats from `headgear()` in `rooms.py`, the wheel's cabins from `gondola()` in `machines.py` (the one the player rides in is the finer one).
- A new plain colour goes into `COLOR` in `kit.py` (for the bake) and into `PLAIN` and `MADE` in `src/world/paint.ts` (for the game).
- Look at a new model alone first: `blender --background --python preview.py -- <folder> <name>:-30,30`. It takes a few seconds, and a hole shows magenta.
- The handle of a knife switch is a mover named `lever-<group>`; `stir()` in `src/workshop/world/mela.ts` throws it when the stall gets its power.
  The player's hand holds on to it (`Person.grip`, a point in the world that may move) and they step in as far as the arm needs.
- Something that turns round for good (a door, a puppet) says so with `open=<degrees>`, so the bake lights it in both positions.
- Small things catch their light on three hidden copies (`catcher()` in `kit.py`). Those copies must stay out of sight of every ray: for a
  while they shaded one another, and small things lost a quarter of their lamplight in random patches.
- Glass that glows is the brightest thing in a picture, so every corner on it shows: give it `blown()` profiles (`pear(r)` for bulbs) and 20 segments.
- A full bake of one place takes two to four minutes on the graphics card. `-- fast` is a draft: never ship it.
- `python data.py <place>` changes spots, starts, people and effects without baking again.
- Wet ground: a tile name ending in `~wet` shines once `s.data["wet"]` is above 0, and mirrors the place on fast machines.
- Raised ground (steps, kerbs): `s.data["levels"]`.
- `mix:a|b|c|w` blends three tiles up a wall by the wall's own metres; `sooty()` in `city.py` uses it.
- Leave at least 0.9 m between solid things or nobody can walk through.
- One car in `bombay.py`: `saloon()` is an Ambassador, round all over; `taxi=True` gives it the yellow roof, the carrier and the fare
  meter. A car that drives off gets `wheels=False` and four `wheel()` movers (see `places/getaway.py`). `hose()` bends a bar or pipe
  smoothly round corners. `headlamps()` in `src/world/fx.ts` lights its lamps and the road in front of it.
- `fireplace()` in `rooms.py` lays a fire: `log()` the wood, `coals()` the lumps (each knows its number and how high up on it a corner
  sits, so `ember` glows from below), the effects `hearth` and `halo` the flames and the light in the air. Candles and stoves use `fire`.
- Something that turns round in the game (`mover(…, open=180)`) is baked in both positions, or its far side stays black. A door made with
  `rooms.leaf()` gets `open=80` by itself when it stands shut in the bake. Hang bolts, locks and signs on it with `on=lambda x: …`, or they
  stay in the air when it swings. A thing that flies gets `pose=[dx, dy, dz, rx, ry, rz]` (metres, radians): how far it goes from its place.
- `shy(x, z, w, d, h)`: a space the following camera keeps out of, such as under an awning. People can walk there.
- `lintel(x, z, w, d, y)`: a doorway people walk through, with wall above height y. The camera follows only below that.
- `python solid.py <place>` maps what the camera must not run into, from the finished models. `pack.py` does it after every bake.
- Behind every gap between houses there has to be ground and a wall: the player can turn the camera anywhere. Yard walls, `mist_row` and `street_row`
  close a street; `vista()` in `rooms.py` sets a painted view outside a window and carries it on to the wall all round.
- Colours, exposure and fog of a place: `LOOKS` in `src/world/looks.ts`. A place can have three moods: the first, `then` (the fair with
  its power back) and `high` (seen from up on the giant wheel, with thinner fog). Fields and far trees under the horizon come from `plain` in `sky.ts`.
- `python views.py` (with the app running on port 3000) photographs our streets again for the windows of the rooms, after the London street, the
  gate or the village has changed. Which room looks out on which street: `OUTSIDE` in `src/world/looks.ts`. `view-street`
  and `view-church` hang outside the bedroom and the study instead (`vista()`); their camera spot is in `JOBS`.
- `pack.py` lists the triangles of a place square by square (`squares.py`), so that the game draws only what its camera sees, and gives small
  things and movers of outdoor places two simpler shapes for mirrors (`mesh.mjs`, runs in node).
- `pack.py` turns the grain of wood by itself (`grain()`): along every bar and board, round every arch. A new wooden colour goes into `WOODS` there.
- `python stills.py` (with the app running on port 3000) retakes the opening pictures and chapter cards after a place has changed.
- `npx jiti scripts/check-places.ts` proves that every clue, door and person in the case has a spot you can walk to.
