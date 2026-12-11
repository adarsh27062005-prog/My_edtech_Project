import * as Phaser from "phaser";
import { ACTS, useGame } from "../state/store";

/** Loads every painting and builds the small procedural textures. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload() {
    // Every act's paintings, so moving between acts never waits on a download.
    const acts = Object.values(ACTS);
    const bgs = new Set(acts.flatMap((a) => Object.values(a.locations).map((l) => l.bg)));
    const chs = new Set(acts.flatMap((a) => Object.values(a.characters).map((c) => c.art)).filter(Boolean));
    bgs.forEach((bg) => this.load.image(`bg-${bg}`, `/game/bg/${bg}.webp`));
    chs.forEach((art) => this.load.image(`ch-${art}`, `/game/ch/${art}.webp`));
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
    this.bareFoot();
    this.leadPrint();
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

  /**
   * A boot print seen on the ground, toe to the right: lamp-gold with a dark rim, so it reads on
   * white snow as well as on dark floorboards. It marks the way to the next lead.
   */
  private leadPrint() {
    const tex = this.textures.createCanvas("leadprint", 92, 44);
    if (!tex) return;
    const ctx = tex.getContext();
    const boot = () => {
      ctx.beginPath(); // the sole: wide at the toe, narrow at the waist
      ctx.moveTo(40, 14);
      ctx.bezierCurveTo(52, 8, 76, 7, 84, 16);
      ctx.bezierCurveTo(90, 23, 86, 34, 74, 36);
      ctx.bezierCurveTo(62, 38, 50, 33, 40, 30);
      ctx.closePath();
      ctx.roundRect(8, 12, 24, 20, 8); // the heel
    };
    ctx.shadowColor = "rgba(255,190,80,0.9)";
    ctx.shadowBlur = 7;
    ctx.fillStyle = "#ffd27a";
    boot();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(96,52,12,0.85)";
    ctx.lineWidth = 2.5;
    boot();
    ctx.stroke();
    tex.refresh();
  }

  /** A muddy bare footprint, toes up, for the London trail. */
  private bareFoot() {
    const tex = this.textures.createCanvas("bareprint", 40, 64);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.fillStyle = "rgba(104,72,42,0.96)";
    ctx.beginPath();
    ctx.ellipse(20, 40, 10, 17, 0.08, 0, Math.PI * 2); // sole
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(19, 58, 8, 6, 0, 0, Math.PI * 2); // heel
    ctx.fill();
    const toes: [number, number, number][] = [
      [13, 17, 4.4],
      [20, 14, 3.6],
      [26, 15, 3.2],
      [30, 18, 2.8],
      [33, 22, 2.4],
    ];
    toes.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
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
