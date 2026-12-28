import type { PlaceInfo, V2 } from "./place";

// The floor plan: what stops you, how to get from here to there, and what blocks the camera.

const CELL = .25, BODY = .3;
type Rect = { x: number; z: number; c: number; s: number; hw: number; hd: number; h: number };
const rect = ([x, z, w, d, ry, h]: PlaceInfo["blocks"][number]): Rect => { const t = (ry * Math.PI) / 180; return { x, z, c: Math.cos(t), s: Math.sin(t), hw: w / 2, hd: d / 2, h }; };

export class Floor {
  private rects: Rect[]; /** Where only the camera may not go. */ private shy: Rect[]; private rounds: { x: number; z: number; r: number; h: number }[];
  private levels: NonNullable<PlaceInfo["levels"]>; readonly bounds: V2[]; private x0: number; private z0: number; readonly nx: number; readonly nz: number; private open: Uint8Array;
  /** People and other things that move or come and go. */
  extra: { x: number; z: number; r: number }[] = [];

  constructor(info: Pick<PlaceInfo, "blocks" | "rounds" | "bounds" | "levels" | "shy">) {
    this.levels = info.levels ?? [];
    this.rects = info.blocks.map(rect); this.shy = (info.shy ?? []).map(rect);
    this.rounds = info.rounds.map(([x, z, r, h]) => ({ x, z, r, h })); this.bounds = info.bounds;
    const xs = info.bounds.map((b) => b[0]), zs = info.bounds.map((b) => b[1]); this.x0 = Math.min(...xs); this.z0 = Math.min(...zs);
    this.nx = Math.ceil((Math.max(...xs) - this.x0) / CELL) + 1; this.nz = Math.ceil((Math.max(...zs) - this.z0) / CELL) + 1; this.open = new Uint8Array(this.nx * this.nz);
    this.survey();
  }
  private survey() { for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) this.open[j * this.nx + i] = this.free(this.x0 + i * CELL, this.z0 + j * CELL, BODY + .02) ? 1 : 0; }
  /** A door swings open: the low block that stood for it goes. */
  unbar(x: number, z: number) { const n = this.rects.length; this.rects = this.rects.filter((q) => q.h > 1.3 || Math.hypot(q.x - x, q.z - z) > .6); if (this.rects.length !== n) this.survey(); }

  inside(x: number, z: number): boolean {
    let c = false; const b = this.bounds;
    for (let i = 0, j = b.length - 1; i < b.length; j = i++) if (b[i][1] > z !== b[j][1] > z && x < ((b[j][0] - b[i][0]) * (z - b[i][1])) / (b[j][1] - b[i][1]) + b[i][0]) c = !c;
    return c;
  }
  private edge(x: number, z: number): { d: number; x: number; z: number } {
    let best = { d: 1e9, x, z }; const b = this.bounds;
    for (let i = 0, j = b.length - 1; i < b.length; j = i++) { const dx = b[i][0] - b[j][0], dz = b[i][1] - b[j][1], t = Math.max(0, Math.min(1, ((x - b[j][0]) * dx + (z - b[j][1]) * dz) / (dx * dx + dz * dz))), px = b[j][0] + dx * t, pz = b[j][1] + dz * t, d = Math.hypot(x - px, z - pz); if (d < best.d) best = { d, x: px, z: pz }; }
    return best;
  }
  free(x: number, z: number, r: number): boolean {
    if (!this.inside(x, z)) return false;
    for (const q of this.rounds) if (Math.hypot(x - q.x, z - q.z) < q.r + r) return false;
    for (const q of this.rects) { const dx = x - q.x, dz = z - q.z, lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c; if (Math.hypot(Math.max(0, Math.abs(lx) - q.hw), Math.max(0, Math.abs(lz) - q.hd)) < r) return false; }
    return true;
  }

  /** How high the ground is here. */
  y(x: number, z: number): number {
    let y = 0; for (const [x0, z0, x1, z1, y0, y1, along] of this.levels) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) y = Math.max(y, y0 + (y1 - y0) * (along === "x" ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0)));
    return y;
  }

  /** Push a point sideways out of thin upright things (lamp posts, trees): the camera must not look out of one. */
  dodge(p: { x: number; y: number; z: number }, gap = .34) {
    for (const q of this.rounds) { if (q.h < p.y - .1 || q.r > .6) continue; const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), m = q.r + gap; if (d < m) { const k = d > .01 ? m / d : 0; p.x = q.x + (k ? dx * k : m); p.z = q.z + (k ? dz * k : 0); } }
  }

  /** Is this spot inside something at least h tall? */
  within(x: number, z: number, h: number, pad = 0): boolean {
    for (const q of this.rects) { if (q.h < h) continue; const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.s) < q.hw + pad && Math.abs(dx * q.s + dz * q.c) < q.hd + pad) return true; }
    return this.rounds.some((q) => q.h >= h && Math.hypot(x - q.x, z - q.z) < q.r + pad);
  }

  /** Slide a body out of anything it ran into. */
  settle(p: { x: number; z: number }, r = BODY) {
    for (let pass = 0; pass < 3; pass++) {
      let hit = false;
      for (const q of this.rects) {
        const dx = p.x - q.x, dz = p.z - q.z; let lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c; const ox = Math.abs(lx) - q.hw, oz = Math.abs(lz) - q.hd; if (ox > r || oz > r) continue;
        if (ox <= 0 && oz <= 0) { if (ox > oz) lx = Math.sign(lx || 1) * (q.hw + r); else lz = Math.sign(lz || 1) * (q.hd + r); }
        else { const nx = Math.max(0, ox) * Math.sign(lx), nz = Math.max(0, oz) * Math.sign(lz), d = Math.hypot(nx, nz); if (d >= r) continue; lx += (nx / d) * (r - d); lz += (nz / d) * (r - d); }
        p.x = q.x + lx * q.c + lz * q.s; p.z = q.z - lx * q.s + lz * q.c; hit = true;
      }
      for (const list of [this.rounds, this.extra]) for (const q of list) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), m = q.r + r; if (d < m) { const k = d > 1e-4 ? m / d : 1; p.x = d > 1e-4 ? q.x + dx * k : q.x + m; p.z = q.z + dz * k; hit = true; } }
      const e = this.edge(p.x, p.z);
      if (!this.inside(p.x, p.z)) { const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1; p.x = e.x + (dx / d) * r * .98; p.z = e.z + (dz / d) * r * .98; hit = true; } else if (e.d < r * .95) { const k = (r * .95 - e.d) / Math.max(e.d, 1e-4); p.x += (p.x - e.x) * k; p.z += (p.z - e.z) * k; hit = true; }
      if (!hit) return;
    }
  }

  /** How far (0 to 1) a straight look from a to b gets before something taller than h is in the way. */
  sight(ax: number, az: number, bx: number, bz: number, h: number, pad = .16, /** Also keep out from under awnings: for the camera that follows the player. */ shy = false): number {
    let best = 1; const dx = bx - ax, dz = bz - az;
    for (const list of shy ? [this.rects, this.shy] : [this.rects]) for (const q of list) {
      if (q.h < h) continue; const ox = ax - q.x, oz = az - q.z, lx = ox * q.c - oz * q.s, lz = ox * q.s + oz * q.c, vx = dx * q.c - dz * q.s, vz = dx * q.s + dz * q.c; let t0 = 0, t1 = 1;
      if (Math.abs(lx) < q.hw + pad && Math.abs(lz) < q.hd + pad) continue;
      for (const [o, v, half] of [[lx, vx, q.hw + pad], [lz, vz, q.hd + pad]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(o) > half) { t0 = 2; break; } continue; } let a = (-half - o) / v, b = (half - o) / v; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
      if (t0 <= t1 && t0 < best) best = t0;
    }
    return best;
  }

  private cell(x: number, z: number) { return [Math.max(0, Math.min(this.nx - 1, Math.round((x - this.x0) / CELL))), Math.max(0, Math.min(this.nz - 1, Math.round((z - this.z0) / CELL)))]; }
  /** Closest open spot on the floor. */
  nearest(x: number, z: number): V2 {
    const [ci, cj] = this.cell(x, z); if (this.open[cj * this.nx + ci] && this.free(x, z, BODY)) return [x, z]; let best: V2 = [x, z], d = 1e9;
    for (let r = 1; r < 28 && d > (r - 1) * CELL; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i += j === cj - r || j === cj + r ? 1 : r * 2) { if (i < 0 || j < 0 || i >= this.nx || j >= this.nz || !this.open[j * this.nx + i]) continue; const px = this.x0 + i * CELL, pz = this.z0 + j * CELL, q = Math.hypot(px - x, pz - z); if (q < d) { d = q; best = [px, pz]; } }
    return best;
  }
  private clear(ax: number, az: number, bx: number, bz: number): boolean {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .12);
    for (let k = 0; k <= n; k++) { const t = k / Math.max(1, n), [i, j] = this.cell(ax + (bx - ax) * t, az + (bz - az) * t); if (!this.open[j * this.nx + i]) return false; }
    return true;
  }
  /** A walkable way from a to b as a few corner points, or null. `round`: people to walk around, where there is room. */
  path(ax: number, az: number, bx: number, bz: number, round: { x: number; z: number; r: number }[] = []): V2[] | null {
    const near = round.filter((q) => Math.hypot(q.x - bx, q.z - bz) > .4 && Math.hypot(q.x - ax, q.z - az) > .12); if (near.length) {
      const all = this.open; this.open = all.slice();
      for (const q of near) { const m = q.r + BODY + .06, [i0, j0] = this.cell(q.x - m, q.z - m), [i1, j1] = this.cell(q.x + m, q.z + m); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(this.x0 + i * CELL - q.x, this.z0 + j * CELL - q.z) < m) this.open[j * this.nx + i] = 0; }
      try { const way = this.path(ax, az, bx, bz); if (way && Math.hypot(way[way.length - 1][0] - bx, way[way.length - 1][1] - bz) < .8) return way; } finally { this.open = all; }
    }
    const A = this.nearest(ax, az), B = this.nearest(bx, bz); if (this.clear(A[0], A[1], B[0], B[1])) return [B];
    const { nx, nz, open } = this, [si, sj] = this.cell(...A), [ti, tj] = this.cell(...B), start = sj * nx + si, goal = tj * nx + ti, g = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1), done = new Uint8Array(nx * nz);
    const heap: [number, number][] = [[0, start]]; g[start] = 0; const H = (k: number) => { const dx = Math.abs((k % nx) - ti), dz = Math.abs(((k / nx) | 0) - tj); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    const push = (f: number, k: number) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
    while (heap.length) {
      const k = pop(); if (k === goal) break; if (done[k]) continue; done[k] = 1; const i = k % nx, j = (k / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const q = b * nx + a; if (!open[q] || (di && dj && (!open[j * nx + a] || !open[b * nx + i]))) continue;
        // Keep a little away from walls where there's room.
        let near = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = a + u * 2, n = b + v * 2; if (m < 0 || n < 0 || m >= nx || n >= nz || !open[n * nx + m]) near += .22; }
        const c = g[k] + (di && dj ? 1.414 : 1) + near; if (c < g[q]) { g[q] = c; from[q] = k; push(c + H(q), q); }
      }
    }
    if (from[goal] < 0) return null; const cells: V2[] = [B]; for (let k = from[goal]; k >= 0 && k !== start; k = from[k]) cells.push([this.x0 + (k % nx) * CELL, this.z0 + ((k / nx) | 0) * CELL]); cells.push(A); cells.reverse();
    const out: V2[] = []; let i = 0; while (i < cells.length - 1) { let j = cells.length - 1; while (j > i + 1 && !this.clear(...cells[i], ...cells[j])) j--; out.push(cells[j]); i = j; }
    return out;
  }
}
