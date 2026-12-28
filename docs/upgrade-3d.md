# The 3D upgrade: plan and running notes

**Since 28 December 2026 the picture is made in a new way** (real light values, surfaces with relief, live shadows, new skies, weather and plants): see `curio/docs/upgrade-look.md`. Where this page says "inked gouache", that was the first look of the 3D places.

Started 22 December 2026. Reason: a friend of the project said the side-to-side walking feels old, and players expect to walk *into* the picture as in big-budget games. Users also find the chapters slightly boring.

## What the play-through measured

| Chapter | Reading and listening | Hands-on | Dull spots |
|---|---|---|---|
| English | 210 lines, about 2,600 words over 11 places | 40 things to look at, 28 questions, 9 puzzles | Walking is left and right only. People stand still while they talk. The attack in the inn room is over in three seconds. |
| Maths | 96 spoken lines, 44 lesson steps | about 27 puzzles over 8 rooms | No movement at all. The map has one button. The alarm only flashes. The rooftop has nine lines and nothing to do. |
| Science | 134 spoken lines, 168 lesson steps | about 45 tasks over 8 stalls | The map is one still picture with one button. The first stall has 40 lesson steps. The giant wheel is a still picture. |

## What changes

All three chapters move into walkable 3D places drawn in the same inked-gouache style. The questions, judges, lessons, voices, exam practice and check scripts stay as they are. The 3D world sits under the existing panels and talks to the same stores, so nothing already tested is thrown away.

### Engine (`curio/src/world/`)
- `place.ts` loads a place, `paint.ts` holds every shader, `person.ts` moves a body, `floor.ts` stops you at walls and finds paths, `camera.ts`, `input.ts`, `fx.ts`, `stage.ts` runs the frame.
- Feet are planted in the world while they carry weight, so nobody slides. Coats, scarves and plaits move late, like cloth.
- `gait.ts` holds the shapes of a walk, a jog and a sprint. See "Movement" below.
- Light is baked in Blender. Lights the story controls (a fire, a stall, an alarm) are baked apart and switched live.
- Measured on this laptop's built-in graphics: 5.2 ms a frame at 1536 x 864 for the village (39 draw calls, 127,000 triangles).

### Movement (rewritten 23 December 2026)
A play-through of all three chapters found the walking awkward and the run no different from a fast walk. What changed:

- **Walk, jog and sprint are three different gaits**, blended by speed. Each has its own thigh, knee and foot angles through one stride (`gait.ts`), taken from published gait measurements. A walk always has a foot on the ground. A sprint spends about half its time in the air, leans forward and kicks the heels up.
- **Bodies have momentum.** Speed builds up and dies away within limits, and a fast runner turns in a wider curve and leans into it. Stopping from a sprint takes about 0.7 s and 1.2 m.
- **Legs are solved from the foot up.** The standing foot is locked to the ground and rolls from heel to toe; the hip and knee follow from where it is.
- **Speeds in metres a second:** outdoors walk 1.75 and run 5.6, indoors walk 1.75 and run 3.2. A thumb stick pushed most of the way jogs at 3.2 and past its ring sprints.
- **Jump** (`Person.jump`): bend, push off, tuck, land on bent knees. On the run it becomes a leap with one leg in front. A press just before landing is remembered. Players can't jump onto things.
- **Camera** (`camera.ts`): follows a little late, drops lower and widens during a run, dips on a landing, and turns with the mouse without a button held. At the edge of the picture it keeps turning for up to 2.4 s. Computers set to reduced motion get no bob and turn by dragging.
- **People in front of the lens** turn nearly see-through while they stand between the camera and the player (`Stage.unveil`).
- **Talking shots** (`director.ts`): the camera tries several spots and rejects any with a wall, a tall piece of furniture or a person in the way. It also checks parts that move, such as the vault door, which the floor plan doesn't hold.
- **Standing spots:** when a place opens, every spot the story sends the player to is moved clear of walls and tables, so a door always answers to E.
- **Other people:** companions match the player's pace, set off a moment later and slow down before they stop. Anyone the player bumps into sways and looks round. Routes go round people. Friends at the mela and the heist crew step aside when the player walks into them, and Bua and Pinky run when the player runs, so they arrive together. Overlapping bodies ease apart over a few frames.
- **Ground:** running, landing and hard stops throw up snow, dust or drops, and footsteps grow louder with speed. In the heist garden the guard hears running and landing.

The Unreal Engine skills on this computer drive a live Unreal editor, which can't run inside a web page, so the same techniques were written for this engine.

### Art pipeline (`curio/art-source/3d/`)
- People: a painted turnaround sheet, then `sculpt.py` plus one short file of measurements per person, then a rigged `.glb`.
- Places: a Python description using `kit.py` and `builds.py`, baked by Blender without a window, then `pack.py`.
  `blender --background --factory-startup --python places/village.py -- fast` for a draft, without `-- fast` for the real one (two to four minutes), then `python pack.py village`.
- `/lab?place=village&who=detective` shows any place with any person (development only).

### English, "The Footprints Case"
1. Every place in 3D: village, inn bar, inn room, study, Jaffers' cottage, London street, burnt house, Drury Lane, the big store by day and by night, the bar at dusk.
2. Talking has camera cuts. People look at you, gesture and move their mouths.
3. Looking at a thing moves the camera in on it.
4. A detective's eye: hold a key and clues glow while the rest goes dim.
5. The attack in the inn room plays out around you.
6. The London trail: fresh muddy prints appear one by one and you run after them.
7. The night in the store is played as the invisible man himself, down to the chase where he gets away by taking off his clothes (all in the NCERT text).

### Maths, "The Two-Line Job"
1. Bombay, 1975, in the rain: a rooftop, the garden, the mansion's rooms, the street.
2. Guards with torches to slip past.
3. The laser hall floor is the graph paper: you walk to (x, y), and the beams are the two lines.
4. Fuses to plug, a drawer and a painting to open, a balance to load, dials to turn.
5. The alarm is real light: the rooms go red as it climbs.

### Science, "Light Up the Mela"
1. One fairground at night that starts dark. Your torch is the first thing you mend.
2. Each stall you mend lights up for good, the crowd comes and the music grows.
3. You can walk about freely between stalls and talk to people.
4. You ride the giant wheel over everything you lit.

### Useful for study
1. A desk page: what you know, what is weak, what to do next.
2. A short daily practice drawn from weak topics, with a streak.
3. A one-page report a student can print or show a teacher.
4. Works offline once installed.

## Status
- [x] Engine, detective, village
- [x] English people, English places, director. A script followed the leads to the end of all three acts on 23 December 2026 (puzzle answers filled in by the script)
- [x] Maths people, places, director. All eight stages walked by a script (puzzle answers filled in by the script)
- [x] Science people, place, director. All eight stalls walked by a script (puzzles skipped by the script)
- [x] Study features: today's five, progress page with report and progress file, revision sheets with answers to cover. Left out: working offline, because the lock on the test link would stop it and it would store the NCERT text on students' devices
- [x] Technical overview updated
