// Keeps time with the screen. A screen shows a new picture 60, 120 or 144 times a second. When a frame takes
// longer than one of those steps, some pictures would stay up for one step and others for two, and movement looks
// rough however many frames there are. So every picture stays up for the same number of steps: as few as this
// machine can keep up with, and never so many that there are fewer than about sixty a second.

export class Beat {
  /** Milliseconds between two refreshes of the screen. */ refresh = 16.7;
  /** Refreshes each picture stays up for. */ every = 1;
  /** Share of the last pictures that came too late. */ late = 0;
  private last = 0; private since = 0; private gaps: number[] = []; private easy = 0; private patience = 2.5; private free = true;

  /** The longest a picture may stay up, in refreshes. */
  get most() { return Math.max(1, Math.floor(17.6 / this.refresh)); }
  /** Milliseconds there are for a picture at the slowest pace allowed. */
  get room() { return this.most * this.refresh; }

  /** Called at every refresh: is it time for the next picture? */
  due(now: number): boolean {
    const gap = now - this.last; this.last = now; if (gap <= 0) return false; if (gap > 250) { this.since = 0; return true; }
    // The quickest quarter of the gaps tells the pace of the screen, even while pictures come late.
    this.gaps.push(gap); if (this.gaps.length >= 60) { this.gaps.sort((a, b) => a - b); this.refresh = Math.min(16.9, Math.max(3.5, this.gaps[15])); this.gaps.length = 0; if (this.free) { this.every = this.most; this.free = false; } else if (this.every > this.most) this.every = this.most; }
    this.since += Math.max(1, Math.round(gap / this.refresh)); if (this.since < this.every) return false;
    this.late += ((this.since > this.every ? 1 : 0) - this.late) * .04; this.since = 0; return true;
  }

  /** After each picture. cost: milliseconds it took (0: not known); whole: nothing has been given up to get there. True while the pace itself is still being settled. */
  judge(cost: number, whole: boolean, dt: number): boolean {
    const quick = this.every > 1 && whole && cost > 0 && cost < (this.every - 1) * this.refresh * .72 && this.late < .06; this.easy = quick ? this.easy + dt : 0;
    if (this.easy > this.patience) { this.every--; this.easy = 0; this.late = 0; return true; }
    if (this.every < this.most && (this.late > .2 || cost > this.every * this.refresh * .95)) { this.every++; this.late = 0; this.patience = Math.min(300, this.patience * 3); return true; }
    return this.every < this.most;
  }
}
