# The look upgrade (started 2026-12-28)

The aim: all three chapters should look like a modern game, in the browser, at 60 frames a second on an
ordinary laptop, and still run on a phone. The world keeps its colours, so it still belongs with the painted
portraits. It loses the comic-book ink lines, the flat painted textures and the flat light.

Unreal Engine can't run inside a web page, so its best-known features are rebuilt for WebGL 2:

| Asked for | What the game does |
| --- | --- |
| Lumen, global illumination | Light is path-traced in Blender (Cycles) and stored with its direction, so relief and highlights react to it |
| Virtual Shadow Maps | Live soft shadows from the two strongest lamps near the player, or from the moon or sun |
| Nanite | Bevelled edges on everything built, real tree models, simpler copies far away |
| PBR materials, normal maps, ORM, parallax | `forge.py` makes colour and height for each material; the game turns height into normals, roughness and depth |
| Subsurface scattering | Skin shading in `skin.ts` |
| Volumetric fog, clouds | Light in the air is marched at quarter size; clouds are marched into a sky picture a strip at a time |
| GTAO, bloom, depth of field, ACES, colour grade, anamorphic lens | `film.ts` |
| Screen-space reflections | Polished floors, tables and metal look into the last frame; wet ground keeps its true mirror picture |
| Wave shaders | Sea, puddles, cloth |
| Procedural foliage, instancing, particles | `plants.ts` and `fx.ts` |
| HDRI sky | The sky picture is HDR and also lights reflections |

## Order of a frame (high tier)

1. Shadow pictures: people and movers, from up to two lamps (`shadow.ts`).
2. Mirror picture for wet ground (simple shading, no AO, no parallax).
3. Half-size depth, then GTAO with a blur that respects depth. Texture holds (ao, linear depth).
4. Quarter-size light in the air: moon or sun shafts through a fixed shadow picture of the place, halos of near
   lamps by formula. Texture holds (rgb, linear depth).
5. The picture itself into RGBA16F with 4 samples. Materials write linear light, not display colour. They read
   AO, air light and shadows themselves, by their own depth, so edges stay clean.
6. Film step: depth of field while the camera is handed a shot (`eye.busy`), bloom pyramid, wide streak on the
   brightest lamps, exposure, ACES, colour grade, sepia, fade to dark, vignette, grain, dither.

Tiers: `high` gets all of it. `mid` (touch) keeps HDR, bloom, one shadow picture and simple fog. `low`
(3 GB or less) draws straight to the screen: the define `DIRECT` puts the film curve into each material.
`pace()` lowers resolution first and then switches effects off one by one.

## Light with a direction

`kit.py` bakes, besides the plain light E0, the light that falls on the surface when its normal leans to
b1 = (-1/√6, -1/√2, 1/√3), b2 = (-1/√6, 1/√2, 1/√3), b3 = (√(2/3), 0, 1/√3) in the frame
T = X when |N.y| > .985, else normalize(Y × N); B = N × T. One set for the fixed light, one for the sum of all
light groups. Stored as q_i = sqrt(E_i / (3 E0)), one colour channel each (`-dir.webp`, `-gdir.webp`; small
things carry the same three numbers in their corners).

In the shader: E_i = 3 q_i² E0, D = Σ E_i b_i, ambient share t = clamp((D.z / E0 - 1) / .367, 0, 1),
L = (D.xy, (1 - t) E0). Then E(n) = t E0 + max(0, n · L), and L also gives the highlight.
A live shadow takes away the L part where L points towards the lamp that casts the shadow. No other
bookkeeping is needed, and places already in shadow don't get darker twice.

Tested in Blender 5.3: a leaning normal fed into the material is respected by the bake (one lamp, measured
.036/.034/.293 against .038/.038/.309 by formula).

## Materials

`forge.py` (numpy, no downloads, no AI) writes `tex/<name>.webp` (colour without painted light) and
`tex/<name>-h.webp` (height, grey). On load the graphics card turns height into a texture with normal, roughness
and height. Roughness, metalness, bump depth and parallax depth per material live in one table in `paint.ts`.
Mean colours follow the old painted tiles, so bounced light and the painted pictures still fit.

## Texture units

A shader may read 16 pictures at most (Windows, D3D11), so tiles share array textures: `tiles.ts` draws every
tile of a place into one layered colour picture and one layered relief picture (normal xy, cavity, height), and the
light pictures into a third (base, glow0-2, dir, gdir). World materials then need: tiles, reliefs, lights, uAO,
uAir, uShade, uShadeD, uEnv, uLast, uDepth, uPool, and `map` + its relief for cut-out pictures.

Layers of the scene: 0 the picture, 1 not mirrored (prints, glints, puffs), 2 depth picture, 3 throws live shadows,
4 the still place seen from the moon or sun (`LAYER` in `shadow.ts`). Every solid thing has a second mesh with
`depthMaterial()` for layers 2 to 4.

Lamps: `kit.py` writes every lamp of the bake into the place file as `lamps` (at, color, power, size, kind, angle,
area, aim, group). Brightness by formula: point power/(4 pi^2 r^2), area power cos/(pi^2 r^2), sun power/pi
(checked against Blender).

## Files

- `glsl.ts` shared shader code, `PIPE` switches (direct, live) - written
- `film.ts` passes after and before the picture - written, not yet wired into `stage.ts`
- `shadow.ts` live shadows, `depthMaterial`, `LAYER`, `reach()` - written, not yet wired
- `paint.ts` mood and world materials (rewrite), `tiles.ts` array pictures, `skin.ts` people, `sky.ts`, `water.ts`,
  `plants.ts` - to write
- `stage.ts` canvas stays at full size without its own antialiasing; only the inner picture follows `pace()`

## Progress

- [x] Method chosen
- [ ] Film camera
- [ ] Shadows, AO, reflections, air light
- [ ] Materials and people
- [ ] Sky, clouds, water
- [ ] Plants and particles
- [ ] All 17 places baked again
- [ ] Played, measured, phone checked
- [ ] Pushed and live
