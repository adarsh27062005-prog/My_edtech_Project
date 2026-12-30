# The look upgrade (started 2026-12-28)

The aim: all three chapters look like a modern game, in the browser, at a steady 60 frames a second on an
ordinary laptop, and still run on a phone. The world keeps its colours, so it belongs with the painted
portraits. It loses the comic-book ink lines, the flat painted textures and the flat light.

Unreal Engine can't run inside a web page, so its best-known features are rebuilt here for WebGL 2:

| Asked for | What the game does | Where |
| --- | --- | --- |
| Lumen, global illumination | Light is path-traced in Blender (Cycles) and stored with its direction, so relief and highlights react to it. People stand in a grid of light probes | `kit.py`, `paint.ts`, `skin.ts` |
| Virtual Shadow Maps | Live soft shadows of people from the two strongest lamps near them, or from the moon or sun | `shadow.ts` |
| Nanite | Bevelled edges on everything built. Doors, windows, machines, clothes, puppets and goods are models where flat paintings stood. The card only gets what the camera sees, and trees and people in a simpler shape far away | `kit.py`, `fronts.py`, `machines.py`, `wares.py`, `players.py`, `plants.py`, `squares.ts` |
| PBR materials, normal maps, ORM, parallax | About 50 materials made by program: colour and height. The card turns height into slope, hollows and roughness | `forge.py`, `tiles.ts` |
| Subsurface scattering | Skin that lets light through at the edge of a shadow, hair with two highlights, cloth with a soft rim | `skin.ts` |
| Volumetric fog, light shafts | Light in the air, halos round lamps and moonbeams, worked out at a quarter of the size | `film.ts`, `glsl.ts` |
| Volumetric clouds, HDRI sky | Clouds with depth are marched into an HDR sky picture, a strip in each frame. The sky also lights reflections | `sky.ts` |
| GTAO, bloom, depth of field, ACES, colour grade, anamorphic lens | The film camera. Every place has its own grade | `film.ts`, `looks.ts` |
| Screen-space reflections | Polished floors, tables and metal look into the last frame. Wet ground and puddles have a true mirror picture | `glsl.ts`, `picture.ts` |
| Wave shaders | The sea off Bombay, ripples in puddles, cloth and flags in the wind | `sky.ts`, `paint.ts`, `glsl.ts` |
| Procedural foliage, instancing | Trees, creepers, flowers and grass are grown by program and drawn as instances that sway | `plants.py`, `plants.ts` |
| Particles | Snow, blown powder, rain, splashes, dust, embers, fire, smoke, steam, moths, fireflies, leaves, breath, fireworks with trails that light the fair | `drift.ts`, `fx.ts` |

No paid tools, no AI pictures and no downloads went into it. The painted signs, portraits and pictures on the
walls are the ones the game already had.

## Order of a frame (high tier, `Picture.draw`)

1. When a place opens: a picture from above (where snow and rain stop), a still shadow picture of the place from the
   moon or sun, and a cube of its surroundings for reflections.
2. Shadow pictures of people and movers, from up to two lamps.
3. The mirror picture for wet ground. Puddles on dry ground only need it while one is in view.
4. Half-size depth and slopes, then contact shading (GTAO) and the light in the air.
5. The picture itself, in linear light, into R11F_G11F_B10F with 4 samples. Materials read contact shading, air and
   shadows themselves, by their own depth, so edges stay clean.
6. Film: bloom, the wide streak on the brightest lamps (a soft line through the middle of a lamp, however close it is),
   soft focus, exposure, ACES, the place's colour grade, sepia, fade, vignette, grain.

Soft focus is on only while the camera is handed a shot. The lens stays sharp on the point the shot looks at, or on
`Shot.sharp` when the subject stands somewhere else (Griffin running past in the store).

Tiers: `high` gets all of it. `mid` keeps HDR, bloom, live shadows and simple reflections; it is for touch screens and for
old Intel graphics, where it looks better in full sharpness than `high` does in a blur. `low` (3 GB of memory or less) draws
straight to the screen (`DIRECT`) with the painted sky. A computer that spends 20 seconds in the lower half of the steps below
gets `mid` on its next visit, and one that finds `mid` far too easy gets `high` (`weigh()`, kept as `curio-picture-lighter`).

## Keeping pace

`beat.ts` keeps the time between pictures even: on a 144 Hz screen it draws every second refresh. Nothing is given up while
pictures come in time. When they come late, `pace()` asks who is to blame:

- **The graphics card.** The inner picture gets smaller, then the dearest effects go one by one (`LEVELS`). The interface stays
  sharp. Full sharpness is tried again after 4 seconds, later each time it fails, and every new place starts with a fresh chance.
- **The processor** (`strain`). Sharpness would not help, so it stays. 1: people more than 8 m away move in every second picture,
  puddles are mirrored in every second one. 2: the same from 6 m, every fourth. 3: no depth picture, so no shade in corners and no
  light in the air. The third step halves the work.

What makes the whole thing cheap enough, without a visible difference (each was compared picture by picture with the version before):

- Things that never move are joined by material, and drawn once more in a single plain stroke for depth and shadows.
- `squares.ts`: a place is cut into squares of ground, and each camera draws only the squares it sees. Behind the camera lies two
  thirds of a place. The mirror of puddles is only drawn in the parts of its picture that a puddle shows. The picture is the same
  point for point. Every tree is a mesh of its own for the same reason.
- People have two simpler bodies for farther away, 2.2 and 6 mm off the full one. Each is used from where the difference is less than
  half a point of the picture: about 6 and 15 m in full HD. Small things and things that move have simpler shapes too (2.5 and 8 mm),
  but only mirrors and reflections out of doors use them. In the picture itself they broke thin lines that lie close above a curved
  surface, and in rooms small brass plates went missing in the shine of the floor.
- The mirror effect that looks things up on the screen stops 12 m away on plain polished things. They are a few points big there.
- `Frame` in `person.ts` writes the bones of a body straight into the picture the card reads. No three.js bones, no matrices
  worked out twice. All that is different about a person travels in one parcel of numbers (`uOwn` in `skin.ts`).
- People who stand still for the moment, are out of sight or far away aren't worked out. A lamp's shadow picture leaves out
  whoever is not in its light, and a puddle's mirror whoever cannot be seen in it.
- The ground looks up only those of its three layers that show at a point, and ripples only where there is water.
- `Walls` in `shadow.ts` finds what stands between a lamp and a person in a grid instead of asking every wall.

Measured on 30 December 2026 in Chrome at 1920×1080 on a 144 Hz screen (Radeon 780M, built into a Ryzen 7 7840HS): 72 pictures a second,
every second refresh, in the store by day and by night, the London street, the rooftop, the gate, the getaway and the fair with all its
lights and fireworks, with at most 2 late pictures in 400. The card needs 8 to 12.5 of the 13.9 ms it has. With the processor slowed to
half its speed the fair keeps 69 and the village 72. On the `mid` tier the fair costs the card 8.5 ms. With another
program drawing at the same time (15 % of the card) and three processor cores taken, the street and the lit fair fall to 66 to 69.

**Nothing on the page over the world may move without end.** The browser paints and joins the page again for every change, at every
refresh of the screen, on the same thread that passes on the world's drawing calls. A badge on the notebook with an endless, changing
`box-shadow` took 5.5 of the 13.9 ms a picture has, in all three chapters, whenever there were unread notes. Even an endless change of
`opacity` alone costs 2 ms. So `.pulse-lamp` shines five times and rests, an alarm lamp blinks six times and stays lit, spoken text
appears two letters at a time, and signs over people and things sit on a layer of their own that is only moved (`WorldSign.tsx`).
Current has to keep running on a circuit board, so it moves in 30 steps a second and no faster (`BoardView.tsx`, `.flow`): 1 ms a
picture, where smooth movement took 3 to 7.

**Whatever can show up later is prepared in the dark.** The first use of a new shader stops everything for a fifth of a second. `open()`
prepares the place and everything a chapter has already put into the scene, seen or not. `add()` and `cast()` do it for each person, who
stays unseen until then (`Person.waits`). A person needs two programs, one of them for when they are see-through: both get ready
(`Person.seeThrough`). What a chapter makes later, such as the glowing graph on the floor of the hall, it makes hidden and hands to
`Stage.prepare()`.

**The page over the world needs the same care.** A browser paints labels and panels with small drawing programs of its own, and it builds
each one when a new kind of thing appears: a ringed box, a gradient in a round frame, a tinted picture. The world stands still until the
program is ready. In a new Chrome the first sign over a thing took 0.14 s, the first lesson panel 0.5 s, the first stall of the fair 1.3 s in
all. `FirstPaint.tsx` paints one small sample of each kind, too faint to see, on the chapters page while the player is choosing. A chapter
opened straight away does it behind its still picture, which takes a second, once. The browser keeps the programs on disk until its next
update, so `curio-painted` remembers which browser has them, and only a new profile shows such a stop in a test. A style that mixes a round
frame with a new gradient, tint, blur or shadow needs a line there. Chrome's trace names the programs (category
`disabled-by-default-skia.shaders`).

## The next place comes early

A place is 2 to 5 MB on a phone and 3 to 6 MB on a computer, the fair 9 and 13 MB. `Stage.ahead(name)` fetches the next one while the student still plays, at low
priority and packed; it is only unpacked in the dark between two places. The first two chapters call it, the fair is one single place. When a place
still takes longer than a second, a quiet sign says "On the way" (`onWait`, `.waiting-mark`).

Opening a place does everything side by side. A shader only needs to know how many surfaces and pictures there are, so all shaders are
on their way while the pictures still arrive (`Tiles.make`, `Pics.make`, `lightLayers`), the player gets dressed meanwhile, and `Takeover` in
`ready.ts` takes over each shader as soon as it is done. Left to the first picture, sixty of them would hold it up for a second.
In a test browser (1280×720) the chapters used to open in 6.9, 7.9 and 8.2 seconds and now take 5.0, 5.9 and 6.1; the second visit takes 2 to 4.

## Memory

`whole()` in `tiles.ts` hands every picture to the card in one piece. three.js first reserves the room and then fills it, and that way
Chrome on Windows keeps each picture twice for as long as it lives. The change gave back 340 MB in the fair, byte for byte the same
picture. Only films go over whole in three.js, so our pictures say they are films.

Measured in the running chapters, all that Chrome holds on the card, its own share included: 690 MB in the village and 1,160 MB in the
fair at 1920×1080, 610 and 1,070 MB at 1536×864, 220 and 410 MB at the size of a phone. Computers with less than 8 GB load surfaces and
people at half the size (`PIPE.fine`).

Leaving a chapter gives all of it back. three.js alone doesn't do that: whatever several worlds share (pictures, bodies, place files)
remembers every renderer it was drawn with, and so keeps closed worlds alive. `Stage.dispose()` therefore lets go of all shared things
through `leaveBodies()`, `leaveTextures()` and `leaveTools()`, then gives up the drawing context (`forceContextLoss`). Before that, six
visits filled 1.4 GB. Anything new that lives outside a `Stage` needs a place in one of these functions.

## People

- `skin.ts` lights each person from a grid of probes, less the two strongest lamps near them, which it works out for each
  pixel with a live shadow. Skin, hair and cloth each answer light in their own way.
- **See-through people** (someone between the camera and the player, or a person the story fades out) are painted last, in
  two steps: `frontOf()` notes their nearest surface, then the skin is blended over the picture once. No dots, and their
  far side never shows. Below half strength they leave the depth picture and stop throwing a shadow. In a story shot a person in
  the way leaves the picture altogether, and after a camera cut from its first frame (`Stage.unveil`). Anyone left half there
  looked like Griffin.
- **Griffin** is glass on high: the frame paints the room without him first (half size, only the part he covers, `behind()`),
  then bends that picture through him. On mid and low he keeps the pale outline.
- **Hands.** `Person.grip` closes a hand round a point in the world that may move, such as the lever of a switch. What people carry is in
  `held.ts`: a tin torch that is lit like the hand it lies in, and that both the player in the fair and the night guard point where they look.
- **Eyelids.** The painter only painted open eyes. `lids.py` finds each eye, fills it with the skin round about and notes when the edge
  of the lid comes past every spot on its way down. All 23 faces share one small picture (`people/lids.webp`, places in `lids.ts`).
  Eyes that lie too close to a brow or behind glasses are measured by hand in `BY_EYE`. The same outline says where the eye is wet
  (`dry()`): the first version made a whole ellipse wet, so the skin round it glinted.
- **Ears.** The heads came out of the painting without any. `ears.py` models one (rim, hollow, lobe, 148 corners a person), fits it over
  the painted ear and colours it from there. It works on the finished file, so it runs after every rebuild, then `lids.py`.
- **Hems.** The painter saw scarves and coats from the front, the player sees them from behind. `hems.py` lightens the back of the dark
  scarves of the detective and the boy, clears the black outline off their edges, and puts a strip of cloth under the slit of the
  detective's coat. Snow used to shine through it at every step.
- **Hair.** `under` paints plain skin where the front view can't see, such as below the chin. `below` keeps that rule under the jaw; without
  it the skin crept over the hair at the temples. `strands()` in `sculpt.py` paints short locks where no view shows the hair.
- **Breath** in the cold leaves from the painted lips (`Person.mouthAt`).
- **Doors.** `Director.swing()` opens a leaf that has people in front of it. Whoever it would hit, or shut in behind it, first walks to the
  nearest free spot, and the leaf waits just long enough. The great door of the vault used to pass through Nani and the player.
- **In the way of the camera.** Whoever stands between the camera and the player leaves the picture (`Stage.unveil()`); at 16 per cent, as
  it was first, Wren's scarf lay as an orange spot on the detective's coat. Somebody you could talk to at that moment stays as a faint
  shape. When the view comes to rest with Wren in the way, Wren takes a step to the side until the player walks on (`Director.stepOut()`).
- `crown.py` closes the hole that a sculpted head leaves at the very top. `sculpt.py` runs it on every new person.

## Edges that stay calm

With 4 samples a pixel, light and slopes read at the pixel's centre can fall outside a thin triangle and turn into white
sparks. All of them are `centroid` now. `calm()` widens a highlight where the slope turns within one pixel, so distant
cobbles and tiles don't glitter. `film()` lets colours grow quieter in the dark, the way eyes do, so brick at night is brown.

The card averages the four samples of a pixel as light, before the picture is developed. A lamp that covers a quarter of a
pixel would then come out nearly white, and its edge would show steps. `edge()` in `film.ts` reads the four neighbours, works
out what share of the pixel the lamp covers and mixes that share again in developed light. It starts where something is
brighter than paper white, so textures stay as they are.

There is no blending of one frame into the next here, so random noise in anything painted straight into the picture shows as
dots. Shadows, reflections and see-through people use one fixed, dense pattern instead (32 looks at a shadow, 32 even steps
along a reflection). Noise stays in the half-size passes that are blurred afterwards, and in the film grain.

## What the windows show

Rooms behind lit windows are worked out in the shader (`ROOM` in `paint.ts`): walls, a lamp, a shelf and curtains that shift as you walk
past. From inside, a window shows our own streets. `views.py` photographs them with the game's own engine through a long lens: the
London terrace by night and by day, the flats of Bombay, the cottages in the snow. The sky in these pictures is see-through, and lamps
keep the light they have above white, so they glow again behind the glass. The shader hangs the picture at its true distance, adds
mist, and puts something in front of it: a wet street that mirrors the lamps, snow, or a garden wall with rain running down the panes,
each bead with the street upside down in it. `OUTSIDE` in `looks.ts` says which room looks out on which street. Behind the open
window of the inn's bedroom and the tall one of the study hang two more such pictures, taken from a single spot in our village: the
lane with its thatched cottage, and the church. A smooth pane mirrors a lamp small and sharp; only drops and frost catch a broad
gleam (`gleam` in `paint.ts`).

## The picture fills the window

Words and controls keep to a 16:9 stage (`.stage` in `globals.css`). The 3D world goes on to the edges of the window: `--bx`
is how far it reaches past the stage on the left and right (up to a picture of 12:5), `--by` how far above and below.

- Anything that covers the world has the class `bleed`, a bar along the top `bleed-top`.
- `onWorld(x, y)` places a sign at a point of the picture. `Stage.project()` gives that point in per cent of the picture.
- `Stage.resize()` tells the camera how much taller the picture is than the stage (`eye.tall`), so what the camera sees inside
  the stage is the same in every window.
- The painted view has no more picture to show, so it sets both to 0 (`data-painted`) and keeps its plain bars.

## The camera behind the player

`Eye` in `camera.ts`. The camera sits at the end of a pole that starts in the head and leans over a shoulder. Each picture it asks
how much of the pole fits, and it never stands further out than that.

- **Walls.** `Floor.sight()` checks the pole against blocks, the outline of a room, the wall over a doorway (`lintel`), big round
  things and, softly, the space under awnings (`shy`). Things lower than 1.55 m don't stop it: `Floor.ledge()` lifts it over them.
- **Everything else.** Door posts, bay windows, fir branches and shelves stick out of their blocks. `solid.py` makes a map of
  whatever is massive in the finished models (cells of 12.5 cm, 25 cm high, one bit each, 2 to 30 KB a place) and `Floor.solid()`
  reads it. Doors and cars move, so they count as boxes (`Floor.leaves`). Where the lens would sit in one of these, it first
  tries a small step up or to the side (`Floor.beside`, up to 39 cm), and only then comes in until it is free. Scenes use the same
  map to pass over a spot with a post before the lens (`Director.open`).
- **No room at all.** With a wall at the player's back the camera climbs half a metre as it comes in and looks over their head, so
  it never sits inside it. People right beside the lens turn see-through.
- **No jumps.** `foresee()` tries the pole seven turns to either side and up to .42 s along the way the player goes. What it finds
  there counts with 3.8 m for every radian and 9 m for every second, so the camera has moved in by the time a wall arrives.
  It goes out again at a calm pace.
- **Shoulders.** Where a wall leaves no room, it changes to the other shoulder after .15 s, if that wins clearly. A post between a
  standing player and the lens counts against a shoulder too.
- **After a scene** (`Eye.behind`) it looks along the way to go, or up to 52 degrees to either side of it, where there is more room.
  `Director.face()` turns the player that way first, in all three chapters.
- **Nobody before the speaker.** `Director.open()` counts a head close to the lens as badly as a wall, and `Stage.unveil()` fades out
  whoever still stands on the line between the lens and the person speaking.
- **Speakers far off.** Somebody more than 3.4 m from the player gets a close view of their own, not one over the player's shoulder.
- **Cuts.** Between two shots the camera glides. `Director.wiped()` looks along that way first: if a back would slide across the picture
  close to the lens, the camera cuts instead, as a film would.

Checks (in `tools/scratch/3d`, which stays out of git), with the game's own camera at every spot a body can reach: `holes.py` looks for sky where there should be ground or wall,
`near.py` for anything nearer than 28 cm, and `spin.py` turns once round beside walls and walks and runs 24 routes. Before this
work the camera spent 3.5 to 10 % of a turn beside a wall inside it, now 0.03 % at most. In 99 of 100 frames
of the walks and runs it moves 7 cm or less against the player (17 cm in the store, which has the narrowest gaps).

## Opening screens

Each chapter opens in its own world. `Director.tour()` shows one view after another, 13 seconds each, with a slow drift and a
fade between them. The fair shows how far the student has come: every lamp on before the first visit, only the mended stalls
after that, fireworks at the end.

A still stands there from the first moment and melts into the live picture once that is ready (`WorldView`, `Still.tsx`).
`python art-source/3d/stills.py` takes the stills and the pictures on the chapter cards with the game's own camera. Run it
again after changing a place that shows on an opening screen, or the change-over will show a jump.

## Light with a direction

`kit.py` bakes the plain light E0 and the light that falls on the surface when its slope leans to
b1 = (-1/√6, -1/√2, 1/√3), b2 = (-1/√6, 1/√2, 1/√3), b3 = (√(2/3), 0, 1/√3) in the frame
T = normalize(X - N·N.x) if |N.y| > .6, else normalize(N.z, 0, -N.x); B = cross(N, T). One set for the fixed light,
one for the sum of all light groups. Stored as q_i = sqrt(E_i / (3 E0)), one colour channel each (`-dir.webp`,
`-gdir.webp`; small things carry the same three numbers in their corners).

In the shader: E_i = 3 q_i² E0, D = Σ E_i b_i, ambient share t = clamp((D.z / E0 - 1) / .367, 0, 1),
L = (D.xy, (1 - t) E0). Then E(n) = t E0 + max(0, n · L), and L also gives the highlight. A live shadow takes away
the L part where L points towards the lamp that casts it, so places already in shadow don't get darker twice.

Lamps: `kit.py` writes every lamp of the bake into the place file as `lamps` (at, color, power, size, kind, angle,
area, aim, group). Brightness in bake units: point power/(4 π² r²), area power cos cos/(π² r²), sun power/π (checked
against Blender). People get the probe light without the two strongest lamps, and those two for each pixel.

## Materials

`forge.py` (numpy) writes `tex/<name>.webp` (colour without painted light) and `tex/<name>-h.webp` (height), 1024
points wide, and half that size in `tex/s/` for phones. Plaster is laid on with `sweeps()`, broad pulls of a trowel; patterned paper
and cloth come from one clean repeat of the painted tile (`printed()`), so no motif breaks at an edge. Size in metres, depth, roughness and metal live in one table:
`SURFACES` in `tiles.ts`. Names can carry more:

- `name~wet`, `name~wind` (cloth; the corner weight says how loose it hangs)
- `mix:a|b|c` blends three layers by corner weight, through their height, so gravel shows between snow.
  Fourth part: `w` upright, `z` along z, `p` puddles at the spots in `data["puddles"]`
- `room:<kind>|<across>x<up>`: a furnished room, or the street, worked out behind flat glass
- `pic:`, `cut:`, `glow@n`, `coal@n` (a heating coil), `ember@n` (burning coal) and plain colours

A shader may read 16 pictures at most, so all tiles of a place share two layered pictures (`Tiles`), all small
pictures one (`Pics`), and the light pictures one. That also lets a street be drawn in a dozen strokes.

Fire in a hearth has a kind of its own (`hearth` in `fx.ts`): a tall flame behind the logs and two small ones before them, `ember@n` on
coals and charred wood, and a glow round it. Candles, stoves and the burning house use the older `fire`.

## Building and baking

From `curio/art-source/3d`: `python forge.py <tile>`, `python plants.py`, `python detective.py`, `python cast.py <name>`.
After rebuilding somebody: `python ears.py <name>`, `python hems.py <name>` (detective and boy), then `python lids.py`. Each adds the simpler
bodies at the end (`mesh.mjs`).
A place: `blender --background --factory-startup --python places/<name>.py -- [fast]`, then `python pack.py <name>`,
which also makes the camera's map (`python solid.py <name>` makes it for a file that is already there).
`fast` is a draft with little light; the shipped files are full bakes.

To look at one place in the running game: `/lab?place=village&who=detective&look=high|mid|low` (development only).
