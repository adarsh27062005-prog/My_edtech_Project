// How people really walk, jog and sprint, as numbers. The curves below are the joint angles gait labs publish for
// healthy adults over one stride, from one heel strike (0) to the next of the same foot (1). Nothing here knows
// about three.js: it answers "where is the ankle, seen from the hip, at this moment of the stride".

const N = 256, RAD = Math.PI / 180;
export type Curve = Float32Array;

/** A smooth closed curve through [moment, value] points. */
export function curve(points: [number, number][]): Curve {
  const n = points.length, out = new Float32Array(N), at = (i: number): [number, number] => { const k = ((i % n) + n) % n, turns = Math.floor(i / n); return [points[k][0] + turns, points[k][1]]; };
  const slope = (i: number) => { const [a, p] = at(i - 1), [b, q] = at(i), [c, r] = at(i + 1), s0 = (q - p) / (b - a), s1 = (r - q) / (c - b); if (s0 * s1 <= 0) return 0; const w0 = 2 * (c - b) + (b - a), w1 = (c - b) + 2 * (b - a); return (w0 + w1) / (w0 / s0 + w1 / s1); };
  for (let k = 0; k < N; k++) {
    const t = k / N; let i = n - 1; if (t < points[0][0]) i = -1; else while (i >= 0 && points[i][0] > t) i--;
    const [a, p] = at(i), [b, q] = at(i + 1), h = b - a, u = (t - a) / h, m0 = slope(i) * h, m1 = slope(i + 1) * h; out[k] = p * (1 + 2 * u) * (1 - u) ** 2 + m0 * u * (1 - u) ** 2 + q * u * u * (3 - 2 * u) - m1 * u * u * (1 - u);
  }
  // A light polish takes out the last corners.
  for (let pass = 0; pass < 3; pass++) { const c = out.slice(); for (let k = 0; k < N; k++) out[k] = (c[(k + N - 2) % N] + c[(k + N - 1) % N] * 2 + c[k] * 3 + c[(k + 1) % N] * 2 + c[(k + 2) % N]) / 9; }
  return out;
}
export function read(c: Curve, p: number) { const x = (((p % 1) + 1) % 1) * N, i = Math.floor(x), u = x - i; return c[i % N] * (1 - u) + c[(i + 1) % N] * u; }

export type Gait = {
  /** Thigh from straight down, forward positive; knee bend; sole from flat, toes up positive. Degrees. */
  thigh: Curve; knee: Curve; foot: Curve;
  /** The part of the stride this foot is on the ground. */ duty: number;
};

export const WALK: Gait = {
  duty: .61,
  thigh: curve([[0, 23], [.06, 21.5], [.15, 15], [.30, 1], [.42, -11], [.51, -17.5], [.56, -16.5], [.61, -9], [.70, 10], [.80, 23.5], [.88, 27], [.94, 25]]),
  knee: curve([[0, 5], [.05, 11], [.13, 18], [.22, 15], [.32, 8], [.41, 5.5], [.48, 9], [.55, 22], [.61, 38], [.67, 54], [.72, 60], [.78, 54], [.86, 29], [.93, 8], [.97, 3]]),
  foot: curve([[0, 21], [.035, 11], [.08, 0], [.15, 0], [.27, 0], [.34, -1.5], [.42, -7], [.50, -21], [.56, -44], [.61, -62], [.66, -66], [.73, -42], [.80, -12], [.87, 8], [.94, 20], [.98, 22]]),
};
export const JOG: Gait = {
  duty: .36,
  thigh: curve([[0, 27], [.05, 25], [.12, 15], [.20, 2], [.28, -11], [.35, -20], [.40, -21], [.47, -13], [.56, 6], [.66, 25], [.75, 36], [.82, 39.5], [.90, 36], [.96, 30]]),
  knee: curve([[0, 14], [.05, 26], [.12, 40], [.17, 43], [.24, 35], [.31, 22], [.36, 17], [.42, 28], [.50, 57], [.58, 84], [.65, 95], [.72, 90], [.80, 65], [.88, 33], [.94, 15], [.97, 12]]),
  foot: curve([[0, 9], [.035, 3], [.07, 0], [.12, 0], [.17, -2], [.23, -14], [.30, -40], [.36, -64], [.43, -86], [.52, -103], [.60, -104], [.69, -80], [.78, -42], [.87, -8], [.94, 8], [.98, 10]]),
};
export const SPRINT: Gait = {
  duty: .29,
  thigh: curve([[0, 32], [.05, 27], [.11, 14], [.18, -4], [.25, -20], [.30, -26], [.36, -24], [.44, -9], [.53, 18], [.62, 46], [.70, 64], [.78, 68], [.87, 55], [.95, 38]]),
  knee: curve([[0, 20], [.05, 32], [.10, 40], [.15, 38], [.21, 26], [.27, 17], [.31, 18], [.38, 48], [.46, 92], [.54, 120], [.61, 128], [.69, 116], [.78, 82], [.87, 40], [.94, 18], [.98, 17]]),
  foot: curve([[0, 4], [.03, 0], [.09, 0], [.13, -5], [.19, -26], [.25, -54], [.29, -70], [.36, -94], [.46, -116], [.55, -116], [.65, -88], [.76, -46], [.87, -10], [.95, 3]]),
};

/** Length of one stride (two steps) at a speed, for an adult of ordinary height. */
export function strideAt(v: number, run: number) { const walk = 1.45 * Math.pow(Math.max(v, .05) / 1.4, .56), jog = v < 3.3 ? 1.62 + (v - 2.2) * .69 : 2.379 + (v - 3.3) * .56; return walk + (jog - walk) * run; }
/** Share of the stride each foot is down. */
export function dutyAt(v: number, run: number) { const walk = Math.min(.66, Math.max(.575, .615 - (v - 1.4) * .055)), jog = Math.min(.40, Math.max(.27, .36 - (v - 3.1) * .042)); return walk + (jog - walk) * run; }

export type Leg = { /** Ankle ahead of the hip, in leg lengths. */ x: number; /** Hip to ankle, in leg lengths. */ len: number; /** Sole tilt, radians, toes up positive. */ pitch: number };
const one = (g: Gait, p: number, thighShare: number, out: Leg) => { const a = read(g.thigh, p) * RAD, b = a - read(g.knee, p) * RAD, s = 1 - thighShare; const x = thighShare * Math.sin(a) + s * Math.sin(b), y = thighShare * Math.cos(a) + s * Math.cos(b); out.x = x; out.len = Math.hypot(x, y); out.pitch = read(g.foot, p) * RAD; };
const A: Leg = { x: 0, len: 1, pitch: 0 };
/**
 * The leg at moment p of a stride with this duty, mixed from the three gaits. Each gait is read at the same share of
 * its own stance or swing, so a foot that is down is down in all three.
 */
export function leg(p: number, duty: number, run: number, sprint: number, thighShare: number, out: Leg): Leg {
  const down = p < duty, k = down ? p / duty : (p - duty) / (1 - duty), at = (g: Gait) => (down ? k * g.duty : g.duty + k * (1 - g.duty)); let x = 0, len = 0, pitch = 0;
  for (const [g, w] of [[WALK, 1 - run], [JOG, run * (1 - sprint)], [SPRINT, run * sprint]] as const) { if (w < .001) continue; one(g, at(g), thighShare, A); x += A.x * w; len += A.len * w; pitch += A.pitch * w; }
  out.x = x; out.len = len; out.pitch = pitch; return out;
}
