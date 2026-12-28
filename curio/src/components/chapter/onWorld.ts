/**
 * Where in the stage a point of the world's picture lies. x and y are per cent of the picture,
 * which is wider than the stage on a wide window (see .stage in globals.css).
 */
export const onWorld = (x: number, y: number) => ({
  left: `calc((100% + 2 * var(--bx)) * ${x / 100} - var(--bx))`,
  top: `calc((100% + 2 * var(--by)) * ${y / 100} - var(--by))`,
});
