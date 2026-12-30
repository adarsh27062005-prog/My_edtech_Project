import type * as THREE from "three";

// A shader program is made in two steps. The browser translates it beside everything else, many at a time; then the
// page has to take it over, and that holds everything up for 10 to 90 ms. A place needs about sixty of them. Taken over
// one by one while the others are still being translated, they cost no time at all; left to the first picture, a second.

type Program = { isReady?: () => boolean; getUniforms: () => unknown };

const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

export class Takeover {
  private known = new WeakSet<object>(); private work = 0; private running = false;
  constructor(private r: THREE.WebGLRenderer) {}
  /** A program that is translated and not yet taken over. */
  private next() { return this.r.getContext().isContextLost() ? undefined : (this.r.info.programs as unknown as Program[] | null)?.find((p) => !this.known.has(p) && p.isReady?.() !== false); }
  /** Takes over all that are done by now, and lets the page breathe after each. */
  private async take() { for (let p = this.next(); p; p = this.next()) { this.known.add(p); p.getUniforms(); await pause(0); } }
  private async run() { if (this.running) return; this.running = true; while (this.work) { await this.take(); await pause(12); } this.running = false; }
  /** Wait for shaders that are being prepared. When it is over, all that are done have been taken over too. */
  async during<T>(preparing: Promise<T>): Promise<T> { this.work++; void this.run(); try { return await preparing; } finally { this.work--; await this.take(); } }
}
