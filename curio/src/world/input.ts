// Keyboard, mouse, touch and gamepad, all turned into "walk this way", "look that way" and "use this".

/** Where the thumb stick is and how far it is pushed; hard is well past the rim. */
export type Stick = { x: number; y: number; dx: number; dy: number; hard?: boolean } | null;

export class Input {
  /** Walking, in stick terms: x right, y forward, up to 1. */
  move = { x: 0, y: 0 }; run = false; private on = true; private onAt = 0;
  /** Is the player walking about just now, rather than reading or choosing? */
  get enabled() { return this.on; } set enabled(v: boolean) { if (v === this.on) return; this.on = v; if (v) this.onAt = performance.now(); this.mouse = null; this.onEnabled?.(v); } onEnabled: ((on: boolean) => void) | null = null;
  /** Jump, unless this very press has only just closed a conversation. */
  jump() { if (this.on && performance.now() - this.onAt > 220) this.onJump?.(); }
  onTap: ((x: number, y: number, double: boolean) => void) | null = null; onLook: ((dx: number, dy: number) => void) | null = null; onZoom: ((k: number) => void) | null = null; onHover: ((x: number, y: number) => void) | null = null; onUse: (() => void) | null = null; onStick: ((s: Stick) => void) | null = null; onJump: (() => void) | null = null; /** A thumb or a stick decides how fast, not just which way. */ thumb = false; private mouse: { x: number; y: number; t: number; w: number } | null = null;
  private keys = new Set<string>(); private ptr = new Map<number, { x: number; y: number; sx: number; sy: number; t: number; role: "look" | "stick"; moved: boolean }>(); private stick: Stick = null; private lastTap = 0; private pad = false; private padJump = false; private off: (() => void)[] = []; private pinch = 0;

  constructor(private el: HTMLElement) {
    const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement | Window, k: K | string, f: (e: never) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f as EventListener, o); this.off.push(() => t.removeEventListener(k, f as EventListener, o)); };
    const map: Record<string, string> = { KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", ShiftLeft: "run", ShiftRight: "run" };
    on(window, "keydown", (e: KeyboardEvent) => { const t = e.target as HTMLElement | null; if (e.ctrlKey || e.metaKey || e.altKey || (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return; if (e.code === "Space" && this.enabled) { e.preventDefault(); if (t && t !== document.body) t.blur?.(); if (!e.repeat) this.jump(); return; } const k = map[e.code]; if (k) { this.keys.add(k); if (this.enabled && e.code.startsWith("Arrow")) e.preventDefault(); } });
    on(window, "keyup", (e: KeyboardEvent) => { const k = map[e.code]; if (k) this.keys.delete(k); }); on(window, "blur", () => { this.keys.clear(); this.ptr.clear(); this.setStick(null); });
    on(el, "pointerleave", () => { this.mouse = null; });
    // Going full screen moves the picture under a mouse that stood still: that is not a look around.
    on(window, "resize", () => { this.mouse = null; });
    on(el, "contextmenu", (e: Event) => e.preventDefault());
    on(el, "pointerdown", (e: PointerEvent) => {
      if (!this.enabled) return; const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, touch = e.pointerType === "touch"; const role = touch && x < r.width * .44 && y > r.height * .28 && ![...this.ptr.values()].some((p) => p.role === "stick") ? "stick" : "look";
      this.ptr.set(e.pointerId, { x, y, sx: x, sy: y, t: performance.now(), role, moved: false }); try { el.setPointerCapture(e.pointerId); } catch { /* the pointer may already be gone */ }
    });
    on(el, "pointermove", (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, p = this.ptr.get(e.pointerId); if (!p) { if (e.pointerType === "touch") return; this.onHover?.(x, y); const m = this.mouse; if (m && this.enabled && this.free) { const k = 1.9 / Math.max(480, r.height), dx = x - m.x, dy = y - m.y; if (Math.hypot(dx, dy) < 260) this.onLook?.(dx * k, dy * k * .62); } this.mouse = { x, y, t: performance.now(), w: r.width }; return; } const far = Math.hypot(x - p.sx, y - p.sy); if (!p.moved && far > (e.pointerType === "touch" ? 9 : 5)) p.moved = true;
      if (p.role === "stick") { if (p.moved) { const R = Math.max(44, r.height * .12), k = Math.min(1, far / R), a = Math.atan2(y - p.sy, x - p.sx); this.setStick({ x: p.sx, y: p.sy, dx: Math.cos(a) * k, dy: Math.sin(a) * k, hard: far > R * (this.stick?.hard ? 1.25 : 1.6) }); } }
      else if (p.moved && this.enabled) { const looks = [...this.ptr.values()].filter((q) => q.role === "look"); if (looks.length === 2) { p.x = x; p.y = y; const d = Math.hypot(looks[0].x - looks[1].x, looks[0].y - looks[1].y); if (this.pinch) this.onZoom?.(this.pinch / d); this.pinch = d; return; } const k = 3.4 / Math.max(480, r.height); this.onLook?.((x - p.x) * k, (y - p.y) * k * .8); }
      p.x = x; p.y = y;
    });
    const up = (e: PointerEvent) => { const p = this.ptr.get(e.pointerId); if (!p) return; this.ptr.delete(e.pointerId); this.pinch = 0; if (p.role === "stick") this.setStick(null); if (!p.moved && this.enabled && performance.now() - p.t < 600 && e.type === "pointerup" && e.button !== 2) { const now = performance.now(); this.onTap?.(p.x, p.y, now - this.lastTap < 340); this.lastTap = now; } };
    on(el, "pointerup", up); on(el, "pointercancel", up); on(el, "wheel", (e: WheelEvent) => { if (this.enabled) this.onZoom?.(Math.exp(Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY)) * .0012)); }, { passive: true });
  }
  /** The view turns as the mouse moves, no button held. People who asked their computer for less motion drag instead. */
  private readonly free = typeof matchMedia === "undefined" || !matchMedia("(prefers-reduced-motion: reduce)").matches;
  private setStick(s: Stick) { this.stick = s; this.onStick?.(s); }

  poll(dt: number) {
    const k = this.keys; let x = (k.has("r") ? 1 : 0) - (k.has("l") ? 1 : 0), y = (k.has("u") ? 1 : 0) - (k.has("d") ? 1 : 0); this.run = k.has("run"); this.thumb = false; if (this.stick) { x = this.stick.dx; y = -this.stick.dy; this.run = !!this.stick.hard; this.thumb = true; }
    // The mouse has reached the edge of the picture: keep turning that way for a moment.
    const c = this.mouse; if (c && this.enabled && this.free && !this.ptr.size) { const edge = c.x < c.w * .045 ? -1 : c.x > c.w * .955 ? 1 : 0, since = (performance.now() - c.t) / 1000; if (edge && since < 2.4) this.onLook?.(edge * dt * 1.9 * Math.min(1, (2.4 - since) * 1.5), 0); }
    const g = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads().find((p) => p?.connected && p.mapping === "standard") : null;
    if (g) { const dz = (v: number) => (Math.abs(v) < .16 ? 0 : v); const gx = dz(g.axes[0]), gy = dz(g.axes[1]); if (gx || gy) { x = gx; y = -gy; this.thumb = true; this.run = !!(g.buttons[7]?.pressed || g.buttons[1]?.pressed || g.buttons[10]?.pressed); } const lx = dz(g.axes[2]), ly = dz(g.axes[3]); if (this.enabled && (lx || ly)) this.onLook?.(lx * dt * 2.6, ly * dt * 1.7); const a = g.buttons[0]?.pressed; if (a && !this.pad && this.enabled) this.onUse?.(); this.pad = !!a; const j = g.buttons[3]?.pressed || g.buttons[2]?.pressed; if (j && !this.padJump) this.jump(); this.padJump = !!j; }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (!this.enabled) { x = y = 0; } this.move.x = x; this.move.y = y;
  }
  release() { this.keys.clear(); this.ptr.clear(); this.setStick(null); }
  dispose() { this.off.forEach((f) => f()); }
}
