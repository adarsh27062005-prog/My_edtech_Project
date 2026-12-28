# The look upgrade (started 2026-12-28)

The aim: all three chapters look like a modern game, in the browser, at a steady 60 frames a second on an
ordinary laptop, and still run on a phone. The world keeps its colours, so it belongs with the painted
portraits. It loses the comic-book ink lines, the flat painted textures and the flat light.

Unreal Engine can't run inside a web page, so its best-known features are rebuilt here for WebGL 2:

| Asked for | What the game does | Where |
| --- | --- | --- |
| Lumen, global illumination | Light is path-traced in Blender (Cycles) and stored with its direction, so relief and highlights react to it. People stand in a grid of light probes | `kit.py`, `paint.ts`, `skin.ts` |
| Virtual Shadow Maps | Live soft shadows of people from the two strongest lamps near them, or from the moon or sun | `shadow.ts` |
| Nanite | Bevelled edges on everything built, doors and windows modelled instead of painted, simpler trees far away | `kit.py`, `fronts.py`, `plants.py` |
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
6. Film: bloom, the wide streak on the brightest lamps, soft focus (only while the camera is handed a shot), exposure,
   ACES, the place's colour grade, sepia, fade, vignette, grain.

Tiers: `high` gets all of it. `mid` (touch screens) keeps HDR, bloom, live shadows and simple reflections. `low`
(3 GB of memory or less) draws straight to the screen (`DIRECT`) with the painted sky.

`beat.ts` keeps the time between pictures even: on a 144 Hz screen it draws every second refresh. When pictures come
late for a while, `pace()` first lowers the size of the inner picture, then drops the dearest effects one by one. The
interface always stays sharp.

## People

- `skin.ts` lights each person from a grid of probes, less the two strongest lamps near them, which it works out for each
  pixel with a live shadow. Skin, hair and cloth each answer light in their own way.
- **See-through people** (someone between the camera and the player, or a person the story fades out) are painted last, in
  two steps: `frontOf()` notes their nearest surface, then the skin is blended over the picture once. No dots, and their
  far side never shows. Below half strength they leave the depth picture and stop throwing a shadow.
- **Griffin** is glass on high: the frame paints the room without him first (half size, only the part he covers, `behind()`),
  then bends that picture through him. On mid and low he keeps the pale outline.
- `crown.py` closes the hole that a sculpted head leaves at the very top. `sculpt.py` runs it on every new person.

## Edges that stay calm

With 4 samples a pixel, light and slopes read at the pixel's centre can fall outside a thin triangle and turn into white
sparks. All of them are `centroid` now. `calm()` widens a highlight where the slope turns within one pixel, so distant
cobbles and tiles don't glitter. `film()` lets colours grow quieter in the dark, the way eyes do, so brick at night is brown.

There is no blending of one frame into the next here, so random noise in anything painted straight into the picture shows as
dots. Shadows, reflections and see-through people use one fixed, dense pattern instead (32 looks at a shadow, 32 even steps
along a reflection). Noise stays in the half-size passes that are blurred afterwards, and in the film grain.

## The picture fills the window

Words and controls keep to a 16:9 stage (`.stage` in `globals.css`). The 3D world goes on to the edges of the window: `--bx`
is how far it reaches past the stage on the left and right (up to a picture of 12:5), `--by` how far above and below.

- Anything that covers the world has the class `bleed`, a bar along the top `bleed-top`.
- `onWorld(x, y)` places a sign at a point of the picture. `Stage.project()` gives that point in per cent of the picture.
- `Stage.resize()` tells the camera how much taller the picture is than the stage (`eye.tall`), so what the camera sees inside
  the stage is the same in every window.
- The painted view has no more picture to show, so it sets both to 0 (`data-painted`) and keeps its plain bars.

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
points wide, and half that size in `tex/s/` for phones. Size in metres, depth, roughness and metal live in one table:
`SURFACES` in `tiles.ts`. Names can carry more:

- `name~wet`, `name~wind` (cloth; the corner weight says how loose it hangs)
- `mix:a|b|c` blends three layers by corner weight, through their height, so gravel shows between snow.
  Fourth part: `w` upright, `z` along z, `p` puddles at the spots in `data["puddles"]`
- `room:<kind>|<across>x<up>`: a furnished room, or the street, worked out behind flat glass
- `pic:`, `cut:`, `glow@n`, `coal@n` and plain colours

A shader may read 16 pictures at most, so all tiles of a place share two layered pictures (`Tiles`), all small
pictures one (`Pics`), and the light pictures one. That also lets a street be drawn in a dozen strokes.

## Building and baking

From `curio/art-source/3d`: `python forge.py <tile>`, `python plants.py`, `python detective.py`, `python cast.py <name>`.
A place: `blender --background --factory-startup --python places/<name>.py -- [fast]`, then `python pack.py <name>`.
`fast` is a draft with little light; the shipped files are full bakes.

To look at one place in the running game: `/lab?place=village&who=detective&look=high|mid|low` (development only).
