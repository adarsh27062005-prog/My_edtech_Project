import * as Phaser from "phaser";
import { CASE, useGame } from "../state/store";

/** Loads every painting and builds the small procedural textures. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload() {
    const bgs = new Set(Object.values(CASE.locations).map((l) => l.bg));
    bgs.forEach((bg) => this.load.image(`bg-${bg}`, `/game/bg/${bg}.webp`));
    Object.values(CASE.characters).forEach((c) => this.load.image(`ch-${c.art}`, `/game/ch/${c.art}.webp`));
    this.load.on("progress", (p: number) => useGame.setState({ loadProgress: p }));
  }

  create() {
    this.radial("glow", 128, [
      [0, "rgba(255,255,255,1)"],
      [0.35, "rgba(255,255,255,0.45)"],
      [1, "rgba(255,255,255,0)"],
    ]);
    this.radial("shadow", 128, [
      [0, "rgba(0,0,0,0.55)"],
      [0.6, "rgba(0,0,0,0.25)"],
      [1, "rgba(0,0,0,0)"],
    ]);
    this.radial("snow", 16, [
      [0, "rgba(255,255,255,1)"],
      [0.5, "rgba(255,255,255,0.7)"],
      [1, "rgba(255,255,255,0)"],
    ]);
    this.radial("mote", 8, [
      [0, "rgba(255,236,200,1)"],
      [1, "rgba(255,236,200,0)"],
    ]);
    this.sparkle();
    this.footprint();
    this.vignette();
    useGame.setState({ loadProgress: 1 });
    this.scene.start("location");
  }

  private radial(key: string, size: number, stops: [number, string][]) {
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  private sparkle() {
    const s = 48;
    const tex = this.textures.createCanvas("sparkle", s, s);
    if (!tex) return;
    const ctx = tex.getContext();
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "rgba(255,240,200,0.9)");
    g.addColorStop(0.25, "rgba(255,200,120,0.25)");
    g.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(255,246,220,0.95)";
    ctx.lineCap = "round";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c, 4);
    ctx.lineTo(c, s - 4);
    ctx.moveTo(4, c);
    ctx.lineTo(s - 4, c);
    ctx.stroke();
    tex.refresh();
  }

  private footprint() {
    const tex = this.textures.createCanvas("print", 24, 12);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.fillStyle = "rgba(60,62,80,0.55)";
    ctx.beginPath();
    ctx.ellipse(12, 6, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    tex.refresh();
  }

  private vignette() {
    const w = 1376;
    const h = 768;
    const tex = this.textures.createCanvas("vignette", w, h);
    if (!tex) return;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.35, w / 2, h * 0.5, w * 0.72);
    g.addColorStop(0, "rgba(10,8,14,0)");
    g.addColorStop(1, "rgba(10,8,14,0.62)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    tex.refresh();
  }
}
