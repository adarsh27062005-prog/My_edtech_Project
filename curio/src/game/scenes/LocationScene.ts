import * as Phaser from "phaser";
import { ACTS, CASE, check, currentObjective, isLocked, useGame } from "../state/store";
import { pickLead } from "../state/lead";
import type { Exit, Hotspot, Location, NpcPlacement, Point } from "../case/types";
import { setAmbience, sfx } from "../audio/sound";

export const STAGE_W = 1376;
export const STAGE_H = 768;

const WALK_SPEED = 300; // stage px per second at the front of the room
const ARRIVE = 6;

interface Actor {
  id: string;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  pos: Point;
  /** Which way the source art faces. */
  artFaces: "left" | "right";
  facing: "left" | "right";
  phase: number;
  moving: boolean;
  breath: number;
  /** Invisible: drawn as a faint shimmer instead of a painted figure. */
  ghost?: boolean;
}

type Pending = (() => void) | null;

/** Something the player can walk up to and use: a person, an object or a door. */
interface Target {
  id: string;
  kind: "look" | "talk" | "go";
  label: string;
  /** Where the prompt floats (above a head, or at the top of an object or door). */
  at: Point;
  /** The spot on the floor the player has to be close to. */
  near: Point;
  /** How close counts, as a share of a person's height there. */
  reach: number;
  use: () => void;
  /** For objects: "place:object", to show a tick once it's been looked at. */
  spot?: string;
}

/** "The inn" becomes "Go to the inn"; "Back to the street" stays as it is. */
const goLabel = (label: string) => (/^(Back|Upstairs|Downstairs|Into|Out)\b/.test(label) ? label : `Go to ${/^(The|A|An) /.test(label) ? lower(label) : label}`);

export class LocationScene extends Phaser.Scene {
  private loc!: Location;
  private player!: Actor;
  private wren: Actor | null = null;
  private npcs: Actor[] = [];
  private target: Point | null = null;
  private pending: Pending = null;
  /** Follows the next footprint of a trail. */
  private nextPrint: (() => void) | null = null;
  private keys!: Record<"left" | "right" | "up" | "down" | "a" | "d" | "w" | "s", Phaser.Input.Keyboard.Key>;
  /** People, objects and doors in this place; the nearest one in reach shows a prompt. */
  private npcTargets: Target[] = [];
  private zoneTargets: Target[] = [];
  private nearId = "";
  private glows: { img: Phaser.GameObjects.Image; base: number; flicker: number; seed: number }[] = [];
  private unsub: (() => void)[] = [];
  private stepToggle = false;
  private glintTimer = 0;
  private titleMode = false;
  private leaving = false;
  private zones: Phaser.GameObjects.GameObject[] = [];
  private seen = "";
  private flashback = false;
  /** The glowing footprints to the next lead, and how long the player has stood still. */
  private leadObjs: Phaser.GameObjects.GameObject[] = [];
  private leadIdle = 0;
  private leadTried = false;

  constructor() {
    super("location");
  }

  create() {
    const state = useGame.getState();
    this.titleMode = state.screen !== "play";
    this.loc = this.titleMode ? ACTS[1].locations.village : CASE.locations[state.location];
    this.flashback = !this.titleMode && !!this.loc.flashback;
    this.glows = [];
    this.npcs = [];
    this.wren = null;
    this.target = null;
    this.pending = null;
    this.leaving = false;
    this.npcTargets = [];
    this.zoneTargets = [];
    this.nearId = "";
    this.leadObjs = [];
    this.leadIdle = 0;
    this.leadTried = false;

    this.add.image(0, 0, `bg-${this.loc.bg}`).setOrigin(0).setDisplaySize(STAGE_W, STAGE_H).setDepth(-1000);
    this.buildFx();

    if (!this.titleMode) {
      this.buildPeople(state.spawn);
      this.buildHotspots();
      this.bindInput();
      if (this.flashback) this.buildFlashback();
    } else {
      // Slow drift on the title screen.
      this.cameras.main.setZoom(1.06);
      this.tweens.add({ targets: this.cameras.main, scrollX: { from: -30, to: 30 }, duration: 24000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }

    this.add.image(0, 0, "vignette").setOrigin(0).setDepth(5000).setScrollFactor(0);
    this.cameras.main.fadeIn(500, 12, 10, 16);
    setAmbience(this.loc.ambience);

    this.unsub.push(
      useGame.subscribe((s, prev) => {
        if (s.screen !== prev.screen || (s.location !== prev.location && s.screen === "play")) this.restartSoon();
        if (s.replayTick !== prev.replayTick) this.playHaunting();
        if (isLocked(s) && !isLocked(prev)) this.stopWalking();
        if (isLocked(s) !== isLocked(prev) || s.flags !== prev.flags || s.evidence !== prev.evidence || s.heard !== prev.heard) this.clearLead();
        if (s.modal === "trail" && prev.modal !== "trail") this.startTrail();
        if (!this.titleMode && this.player && (s.flags !== prev.flags || s.evidence !== prev.evidence || s.heard !== prev.heard)) {
          this.refreshZones();
          this.refreshGriffin();
        }
      }),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsub.forEach((u) => u());
      this.unsub = [];
      useGame.getState().setNear(null);
    });
  }

  private restartSoon() {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(260, 12, 10, 16);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart());
  }

  // ---------- world ----------

  private heightAt(y: number) {
    const { walk, height } = this.loc;
    const t = Phaser.Math.Clamp((y - walk.y0) / (walk.y1 - walk.y0), 0, 1);
    return height.back + (height.front - height.back) * t;
  }

  private clampToWalk(p: Point): Point {
    const w = this.loc.walk;
    return { x: Phaser.Math.Clamp(p.x, w.x0, w.x1), y: Phaser.Math.Clamp(p.y, w.y0, w.y1) };
  }

  private makeActor(id: string, art: string, artFaces: "left" | "right", at: Point, facing: "left" | "right"): Actor {
    const shadow = this.add.image(at.x, at.y, "shadow").setAlpha(0.75);
    const sprite = this.add.image(at.x, at.y, `ch-${art}`).setOrigin(0.5, 1).setTint(this.loc.light);
    const a: Actor = { id, sprite, shadow, pos: { ...at }, artFaces, facing, phase: 0, moving: false, breath: Math.random() * 6 };
    this.placeActor(a);
    return a;
  }

  private placeActor(a: Actor) {
    const h = this.heightAt(a.pos.y);
    const s = h / a.sprite.height;
    const bob = a.moving ? Math.abs(Math.sin(a.phase)) * 7 * (h / 400) : 0;
    const breathe = a.moving ? 0 : Math.sin(a.breath) * 0.006;
    if (a.ghost) a.sprite.setDisplaySize(h * 0.34 * (1 + Math.sin(a.breath * 2.3) * 0.04), h * (1 + breathe));
    else a.sprite.setScale(s, s * (1 + breathe));
    a.sprite.setPosition(a.pos.x, a.pos.y - bob);
    a.sprite.setRotation(a.moving ? Math.sin(a.phase) * 0.022 : 0);
    a.sprite.setFlipX(a.facing !== a.artFaces);
    a.sprite.setDepth(a.pos.y);
    a.shadow.setPosition(a.pos.x, a.pos.y - 2);
    a.shadow.setDisplaySize(h * 0.42, h * 0.075);
    a.shadow.setDepth(a.pos.y - 0.5);
  }

  private buildPeople(spawn: Point | null) {
    const st = useGame.getState();
    const walk = this.loc.walk;
    const start = this.clampToWalk(spawn ?? { x: (walk.x0 + walk.x1) / 2, y: walk.y1 - 20 });
    const facing = start.x > STAGE_W / 2 ? "left" : "right";
    if (this.flashback) {
      const g = CASE.characters.griffin;
      this.player = this.makeActor("griffin", g.art, g.faces, start, facing);
      this.refreshGriffin(true);
    } else {
      this.player = this.makeActor("detective", "detective", "right", start, facing);
    }

    for (const n of this.loc.npcs) {
      if (!check(n.showWhen, st)) continue;
      const c = CASE.characters[n.id];
      const a = this.makeActor(n.id, c.art, c.faces, n.at, n.facing);
      this.npcs.push(a);
      a.sprite.setInteractive({ useHandCursor: true, pixelPerfect: true, alphaTolerance: 40 });
      a.sprite.on("pointerover", (p: Phaser.Input.Pointer) => {
        a.sprite.setTint(0xffffff);
        this.hover(`Talk to ${c.name}`, p, "talk");
      });
      a.sprite.on("pointermove", (p: Phaser.Input.Pointer) => this.hover(`Talk to ${c.name}`, p, "talk"));
      a.sprite.on("pointerout", () => {
        a.sprite.setTint(this.loc.light);
        this.unhover();
      });
      a.sprite.on("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
        e.stopPropagation();
        this.talkTo(a, n);
      });
      this.npcTargets.push({
        id: `npc:${n.id}`,
        kind: "talk",
        label: `Talk to ${c.name}`,
        at: { x: a.pos.x, y: a.pos.y - this.heightAt(a.pos.y) * 1.04 },
        near: a.pos,
        reach: 0.8,
        use: () => this.talkTo(a, n),
      });
    }

    if (this.flashback) return;
    const wrenAt = this.clampToWalk({ x: start.x + (start.x > STAGE_W / 2 ? 110 : -110), y: start.y - 14 });
    this.wren = this.makeActor("wren", "wren", "left", wrenAt, this.player.facing);
    this.wren.sprite.setInteractive({ useHandCursor: true, pixelPerfect: true, alphaTolerance: 40 });
    this.wren.sprite.on("pointerover", (p: Phaser.Input.Pointer) => {
      this.wren!.sprite.setTint(0xffffff);
      this.hover("Ask Wren for a hint", p, "hint");
    });
    this.wren.sprite.on("pointermove", (p: Phaser.Input.Pointer) => this.hover("Ask Wren for a hint", p, "hint"));
    this.wren.sprite.on("pointerout", () => {
      this.wren!.sprite.setTint(this.loc.light);
      this.unhover();
    });
    this.wren.sprite.on("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      if (isLocked(useGame.getState())) return;
      this.stopWalking();
      this.face(this.player, this.wren!.pos.x);
      this.face(this.wren!, this.player.pos.x);
      useGame.getState().hint();
    });
  }

  private talkTo(a: Actor, n: NpcPlacement) {
    if (isLocked(useGame.getState())) return;
    sfx.select();
    const side = this.player.pos.x < a.pos.x ? -1 : 1;
    const stand = this.clampToWalk({ x: a.pos.x + side * this.heightAt(a.pos.y) * 0.42, y: a.pos.y + 6 });
    this.walkTo(stand, () => {
      this.face(this.player, a.pos.x);
      this.face(a, this.player.pos.x);
      useGame.getState().talk(n.id);
    });
  }

  private lookAt(h: Hotspot) {
    if (isLocked(useGame.getState())) return;
    sfx.select();
    this.walkTo(this.clampToWalk(h.stand), () => {
      this.face(this.player, h.rect.x + h.rect.w / 2);
      useGame.getState().examine(this.loc.id, h.id);
    });
  }

  private goThrough(ex: Exit) {
    if (isLocked(useGame.getState()) || this.leaving) return;
    sfx.select();
    this.walkTo(this.clampToWalk(ex.stand), () => {
      sfx.door();
      this.leaving = true;
      this.unhover();
      this.cameras.main.fadeOut(320, 12, 10, 16);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        useGame.getState().travel(ex.to, ex.arrive);
        this.scene.restart();
      });
    });
  }

  /** The nearest person, object or door within reach gets a prompt; E (or a tap on it) uses it. */
  private updateNear() {
    let best: Target | null = null;
    let bestScore = 1;
    if (!this.leaving) {
      const p = this.player.pos;
      const h = this.heightAt(p.y);
      for (const t of [...this.npcTargets, ...this.zoneTargets]) {
        const score = Phaser.Math.Distance.Between(p.x, p.y, t.near.x, t.near.y) / (h * t.reach);
        if (score < bestScore) {
          best = t;
          bestScore = score;
        }
      }
    }
    const id = best?.id ?? "";
    if (id === this.nearId) return;
    this.nearId = id;
    useGame.getState().setNear(
      best
        ? {
            label: best.label,
            kind: best.kind,
            x: (Phaser.Math.Clamp(best.at.x, 90, STAGE_W - 90) / STAGE_W) * 100,
            y: (Phaser.Math.Clamp(best.at.y, 150, STAGE_H - 60) / STAGE_H) * 100,
            use: best.use,
            spot: best.spot,
          }
        : null,
    );
  }

  /** A fingerprint of which hotspots and exits are showing, to rebuild only on change. */
  private visibleKey() {
    const st = useGame.getState();
    return [...this.loc.hotspots, ...this.loc.exits].map((h) => (check(h.showWhen, st) ? "1" : "0")).join("");
  }

  private refreshZones() {
    if (this.visibleKey() === this.seen) return;
    this.zones.forEach((z) => z.destroy());
    this.zones = [];
    this.zoneTargets = [];
    this.nearId = "";
    this.buildHotspots();
  }

  private buildHotspots() {
    const st = useGame.getState();
    this.seen = this.visibleKey();
    for (const h of this.loc.hotspots) {
      if (!check(h.showWhen, st)) continue;
      const z = this.add.zone(h.rect.x, h.rect.y, h.rect.w, h.rect.h).setOrigin(0).setDepth(1);
      z.setInteractive({ useHandCursor: true });
      const special = h.id === "reenact" || h.id === "reconstruct";
      const label = special ? h.label : `Look at ${lower(h.label)}`;
      this.zones.push(z);
      z.on("pointerover", (p: Phaser.Input.Pointer) => this.hover(label, p, "look"));
      z.on("pointermove", (p: Phaser.Input.Pointer) => this.hover(label, p, "look"));
      z.on("pointerout", () => this.unhover());
      z.on("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
        e.stopPropagation();
        this.lookAt(h);
      });
      this.zoneTargets.push({
        id: `look:${h.id}`,
        kind: "look",
        label,
        at: { x: h.rect.x + h.rect.w / 2, y: h.rect.y },
        near: this.clampToWalk(h.stand),
        reach: 0.55,
        use: () => this.lookAt(h),
        spot: `${this.loc.id}:${h.id}`,
      });
      if (special) this.ghostMarker(h.rect.x + h.rect.w / 2, h.rect.y + h.rect.h / 2, h.id === "reenact" ? 0x9fd0ff : 0xffcf8a);
    }
    for (const ex of this.loc.exits) {
      if (!check(ex.showWhen, st)) continue;
      const z = this.add.zone(ex.rect.x, ex.rect.y, ex.rect.w, ex.rect.h).setOrigin(0).setDepth(1);
      z.setInteractive({ useHandCursor: true });
      const label = goLabel(ex.label);
      this.zones.push(z);
      z.on("pointerover", (p: Phaser.Input.Pointer) => this.hover(label, p, "go"));
      z.on("pointermove", (p: Phaser.Input.Pointer) => this.hover(label, p, "go"));
      z.on("pointerout", () => this.unhover());
      z.on("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
        e.stopPropagation();
        this.goThrough(ex);
      });
      this.zoneTargets.push({
        id: `go:${ex.id}`,
        kind: "go",
        label,
        at: { x: ex.rect.x + ex.rect.w / 2, y: ex.rect.y },
        near: this.clampToWalk(ex.stand),
        reach: 0.6,
        use: () => this.goThrough(ex),
      });
    }
  }

  private ghostMarker(x: number, y: number, tint: number) {
    const g = this.add.image(x, y, "glow").setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setDepth(2).setScale(2.4, 0.9);
    this.tweens.add({ targets: g, alpha: { from: 0.18, to: 0.5 }, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.zones.push(g);
  }

  // ---------- the past, played as Griffin ----------

  private buildFlashback() {
    // Old-photograph look: the camera renders the whole room in sepia, a little faded.
    const cm = this.cameras.main.filters.internal.addColorMatrix();
    cm.colorMatrix.sepia();
    cm.colorMatrix.brightness(0.92, true);
    const grain = this.add.particles(0, 0, "mote", {
      x: { min: 0, max: STAGE_W },
      y: { min: 0, max: STAGE_H },
      lifespan: 160,
      scale: { min: 0.15, max: 0.4 },
      alpha: { min: 0.2, max: 0.5 },
      tint: 0xfff1d6,
      frequency: 18,
    });
    grain.setDepth(4802);
  }

  /** Griffin is a shimmer until he finds clothes; dressed, anyone could see him. */
  private refreshGriffin(initial = false) {
    if (!this.flashback || !this.player || !this.loc.flashback) return;
    const a = this.player;
    const clothed = check(this.loc.flashback.clothedWhen, useGame.getState());
    const wasGhost = a.ghost;
    if (clothed && (wasGhost || initial)) {
      a.ghost = false;
      a.sprite.setTexture(`ch-${CASE.characters.griffin.art}`).setAlpha(1).setBlendMode(Phaser.BlendModes.NORMAL).setTint(this.loc.light);
      a.shadow.setAlpha(0.75);
      if (!initial) {
        const puff = this.add.image(a.pos.x, a.pos.y - this.heightAt(a.pos.y) / 2, "glow").setTint(0xfff0d0).setBlendMode(Phaser.BlendModes.ADD).setDepth(a.pos.y + 1);
        this.tweens.add({ targets: puff, alpha: { from: 0.8, to: 0 }, scale: { from: 1, to: 3.2 }, duration: 700, onComplete: () => puff.destroy() });
      }
    } else if (!clothed && (!wasGhost || initial)) {
      a.ghost = true;
      a.sprite.setTexture("glow").setOrigin(0.5, 1).setTint(0xdfeeff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.22);
      a.shadow.setAlpha(0.45);
    }
    this.placeActor(a);
  }

  // ---------- the way to the next lead ----------

  private clearLead() {
    this.leadObjs.forEach((o) => o.destroy());
    this.leadObjs = [];
    this.leadIdle = 0;
    this.leadTried = false;
  }

  /** Glowing boot prints from where the player stands to the next thing worth doing. */
  private drawLead() {
    this.leadTried = true;
    const st = useGame.getState();
    const obj = currentObjective(st);
    if (!obj) return;
    const picked = pickLead(CASE, obj.when, { flags: st.flags, evidence: st.evidence, heard: st.heard, location: this.loc.id });
    const lead = picked?.lead;
    if (!lead?.location) return;

    let to: Point | null = null;
    let mark: Point | null = null;
    if (lead.location !== this.loc.id) {
      if (!lead.exit) return;
      to = this.clampToWalk(lead.exit.stand);
      mark = { x: lead.exit.rect.x + lead.exit.rect.w / 2, y: lead.exit.rect.y + lead.exit.rect.h / 2 };
    } else if (lead.action.do === "look") {
      const h = this.loc.hotspots.find((x) => x.id === (lead.action as { hotspot: string }).hotspot);
      if (!h) return;
      to = this.clampToWalk(h.stand);
      mark = { x: h.rect.x + h.rect.w / 2, y: h.rect.y + h.rect.h / 2 };
    } else if (lead.action.do === "talk" || lead.action.do === "confront") {
      const npc = this.npcs.find((n) => n.id === (lead.action as { npc: string }).npc);
      if (!npc) return;
      const side = this.player.pos.x < npc.pos.x ? -1 : 1;
      to = this.clampToWalk({ x: npc.pos.x + side * this.heightAt(npc.pos.y) * 0.42, y: npc.pos.y + 6 });
    }
    if (!to) return;

    const from = this.player.pos;
    const dist = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
    const dir = { x: (to.x - from.x) / (dist || 1), y: (to.y - from.y) / (dist || 1) };
    const heading = Phaser.Math.RadToDeg(Math.atan2(dir.y, dir.x));
    const gold = 0xffcf7a;
    // Start a little ahead of the feet, and stop at the spot.
    const prints: Point[] = [];
    for (let d = this.heightAt(from.y) * 0.3; d < dist - 10; ) {
      const p = { x: from.x + dir.x * d, y: from.y + dir.y * d };
      prints.push(p);
      d += this.heightAt(p.y) * 0.15;
    }
    const n = prints.length;
    prints.forEach((p, i) => {
      const h = this.heightAt(p.y);
      const side = i % 2 === 0 ? 1 : -1;
      const x = p.x - dir.y * side * h * 0.04;
      const y = p.y + dir.x * side * h * 0.04;
      // A warm halo under a solid amber print, so it reads on snow as well as on dark floorboards.
      const halo = this.add.image(x, y, "glow").setTint(gold).setBlendMode(Phaser.BlendModes.ADD).setScale(h / 720, h / 1500).setAlpha(0).setDepth(p.y - 4);
      const img = this.add
        .image(x, y, "leadprint")
        // Flattened a little, as if lying on the ground.
        .setScale(h / 480, (h / 480) * 0.62)
        .setAngle(heading)
        .setAlpha(0)
        .setDepth(p.y - 3);
      // A glow that runs along the prints towards the lead, again and again.
      const wave = { duration: 560, yoyo: true, delay: i * 120, repeat: -1, repeatDelay: Math.max(500, n * 120 - 560), ease: "Sine.easeInOut" };
      this.tweens.add({ targets: img, alpha: { from: 0.45, to: 1 }, ...wave });
      this.tweens.add({ targets: halo, alpha: { from: 0.05, to: 0.4 }, ...wave });
      this.leadObjs.push(img, halo);
    });
    // The spot itself: a soft pulse on the door, the thing to look at, or the ground by the person.
    const at = mark ?? to;
    const ring = this.add
      .image(at.x, at.y, "glow")
      .setTint(gold)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(mark ? 1.5 : 1.4, mark ? 1.5 : 0.55)
      .setAlpha(0)
      .setDepth(mark ? 2 : to.y - 2);
    this.tweens.add({ targets: ring, alpha: { from: 0.2, to: 0.6 }, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.leadObjs.push(ring);
  }

  // ---------- following footprints ----------

  private startTrail() {
    const pts = this.loc.trail;
    if (!pts?.length) return;
    this.stopWalking();
    let i = 0;
    const show = () => {
      const p = pts[i];
      const t = i / Math.max(1, pts.length - 1);
      const scale = 0.9 + 0.55 * Phaser.Math.Clamp((p.y - 470) / 260, 0, 1);
      const right = i % 2 === 0;
      // Toes point the way he walked (the texture's toes point up).
      const to = pts[Math.min(i + 1, pts.length - 1)];
      const from = pts[Math.max(0, Math.min(i, pts.length - 2))];
      const heading = Phaser.Math.RadToDeg(Math.atan2(to.y - from.y, to.x - from.x)) + 90;
      const print = this.add
        .image(p.x + (right ? 7 : -7) * scale, p.y, "bareprint")
        .setScale(scale)
        .setFlipX(!right)
        .setAngle(heading)
        .setAlpha(0)
        .setDepth(p.y - 2);
      // Fresh and dark on the steps, fainter with every step.
      this.tweens.add({ targets: print, alpha: 0.95 - t * 0.72, duration: 380 });
      const ring = this.add.image(p.x, p.y, "glow").setTint(0xffd08a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.55 * scale).setDepth(4300);
      this.tweens.add({ targets: ring, alpha: { from: 0.75, to: 0.25 }, scale: 0.85 * scale, duration: 700, yoyo: true, repeat: -1 });
      const hit = this.add.zone(p.x, p.y, 70 * scale + 30, 50 * scale + 26).setDepth(4400).setInteractive({ useHandCursor: true });
      hit.on("pointerover", (ptr: Phaser.Input.Pointer) =>
        useGame.getState().setHover({ label: "Follow the footprint", kind: "look", x: (ptr.x / STAGE_W) * 100, y: (ptr.y / STAGE_H) * 100 }),
      );
      hit.on("pointerout", () => this.unhover());
      const follow = () => {
        this.nextPrint = null;
        this.unhover();
        sfx.step("wood");
        ring.destroy();
        hit.destroy();
        this.tweens.add({ targets: print, alpha: 0, delay: 3500, duration: 2500, onComplete: () => print.destroy() });
        i++;
        if (i < pts.length) show();
        else this.time.delayedCall(700, () => useGame.getState().finishTrail());
      };
      hit.once("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
        e.stopPropagation();
        follow();
      });
      this.nextPrint = follow;
    };
    show();
  }

  private buildFx() {
    const fx = this.loc.fx;
    for (const gl of fx.glows ?? []) {
      const img = this.add
        .image(gl.x, gl.y, "glow")
        .setTint(gl.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale((gl.r * 2) / 128)
        .setAlpha(gl.alpha)
        .setDepth(4000);
      this.glows.push({ img, base: gl.alpha, flicker: gl.flicker, seed: Math.random() * 100 });
    }
    if (fx.snow === "heavy") {
      const base = { x: { min: -80, max: STAGE_W + 80 }, y: -20, lifespan: 12000, blendMode: Phaser.BlendModes.SCREEN };
      const far = this.add.particles(0, 0, "snow", {
        ...base,
        speedY: { min: 28, max: 52 },
        speedX: { min: -12, max: 18 },
        scale: { min: 0.18, max: 0.38 },
        alpha: { min: 0.35, max: 0.7 },
        frequency: 45,
      });
      far.setDepth(3000);
      const near = this.add.particles(0, 0, "snow", {
        ...base,
        speedY: { min: 70, max: 120 },
        speedX: { min: -30, max: 40 },
        scale: { min: 0.5, max: 0.95 },
        alpha: { min: 0.5, max: 0.95 },
        frequency: 110,
      });
      near.setDepth(4500);
      far.fastForward(10000);
      near.fastForward(8000);
    }
    if (fx.dust) {
      const dust = this.add.particles(0, 0, "mote", {
        x: { min: 100, max: STAGE_W - 100 },
        y: { min: 120, max: 620 },
        lifespan: 7000,
        speedX: { min: -6, max: 6 },
        speedY: { min: -8, max: 4 },
        scale: { min: 0.3, max: 0.8 },
        alpha: { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, t: number) => Math.sin(t * Math.PI) * 0.55 },
        blendMode: Phaser.BlendModes.ADD,
        frequency: 260,
      });
      dust.setDepth(4100);
      dust.fastForward(7000);
    }
  }

  // ---------- input & movement ----------

  private bindInput() {
    this.input.on("pointerdown", (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length || isLocked(useGame.getState())) return;
      const w = this.loc.walk;
      // Only respond to clicks near the floor.
      if (p.worldY < w.y0 - 120) return;
      this.walkTo(this.clampToWalk({ x: p.worldX, y: p.worldY }), null);
    });
    const kb = this.input.keyboard!;
    this.keys = {
      left: kb.addKey("LEFT", false),
      right: kb.addKey("RIGHT", false),
      up: kb.addKey("UP", false),
      down: kb.addKey("DOWN", false),
      a: kb.addKey("A", false),
      d: kb.addKey("D", false),
      w: kb.addKey("W", false),
      s: kb.addKey("S", false),
    };
    // E uses whatever the prompt is showing, or steps to the next print while following a trail.
    kb.addKey("E", false).on("down", () => {
      if (useGame.getState().modal === "trail") return this.nextPrint?.();
      if (isLocked(useGame.getState())) return;
      useGame.getState().near?.use();
    });
  }

  private walkTo(p: Point, then: Pending) {
    this.target = p;
    this.pending = then;
    if (Phaser.Math.Distance.Between(p.x, p.y, this.player.pos.x, this.player.pos.y) < ARRIVE) this.arrive();
  }

  private arrive() {
    this.target = null;
    this.player.moving = false;
    const fn = this.pending;
    this.pending = null;
    fn?.();
  }

  private stopWalking() {
    if (!this.player) return;
    this.target = null;
    this.pending = null;
    this.player.moving = false;
  }

  private face(a: Actor, x: number) {
    a.facing = x < a.pos.x ? "left" : "right";
  }

  private hover(label: string, p: Phaser.Input.Pointer, kind: "look" | "talk" | "go" | "hint") {
    if (isLocked(useGame.getState())) return;
    useGame.getState().setHover({ label, kind, x: (p.x / STAGE_W) * 100, y: (p.y / STAGE_H) * 100 });
  }

  private unhover() {
    useGame.getState().setHover(null);
  }

  update(time: number, delta: number) {
    const dt = delta / 1000;
    for (const g of this.glows) {
      if (!g.flicker) continue;
      const t = time / 1000 + g.seed;
      const n = Math.sin(t * 7.1) * 0.5 + Math.sin(t * 13.3) * 0.3 + Math.sin(t * 2.3) * 0.2;
      g.img.setAlpha(g.base * (1 - g.flicker * 0.22 + n * g.flicker * 0.18));
    }
    if (this.titleMode || !this.player) return;

    const locked = isLocked(useGame.getState());
    const p = this.player;
    const scale = this.heightAt(p.pos.y) / this.loc.height.front;
    const speed = WALK_SPEED * scale;

    // Keyboard walking overrides click targets.
    let kx = 0;
    let ky = 0;
    if (!locked && this.keys) {
      if (this.keys.left.isDown || this.keys.a.isDown) kx -= 1;
      if (this.keys.right.isDown || this.keys.d.isDown) kx += 1;
      if (this.keys.up.isDown || this.keys.w.isDown) ky -= 1;
      if (this.keys.down.isDown || this.keys.s.isDown) ky += 1;
    }
    let moved = false;
    // The way to the next lead shows once the player has stood still for a moment, with nobody talking.
    if (locked || this.target || kx || ky) {
      if (this.leadObjs.length || this.leadTried) this.clearLead();
    } else if (!this.leadTried) {
      this.leadIdle += delta;
      if (this.leadIdle > 450) this.drawLead();
    }
    if (kx || ky) {
      this.target = null;
      this.pending = null;
      const len = Math.hypot(kx, ky);
      const next = this.clampToWalk({ x: p.pos.x + (kx / len) * speed * dt, y: p.pos.y + (ky / len) * speed * 0.55 * dt });
      moved = next.x !== p.pos.x || next.y !== p.pos.y;
      if (kx) p.facing = kx < 0 ? "left" : "right";
      p.pos = next;
    } else if (this.target) {
      const dx = this.target.x - p.pos.x;
      const dy = this.target.y - p.pos.y;
      const dist = Math.hypot(dx, dy);
      if (dist < ARRIVE) this.arrive();
      else {
        const step = Math.min(dist, speed * dt);
        p.pos = { x: p.pos.x + (dx / dist) * step, y: p.pos.y + (dy / dist) * step };
        if (Math.abs(dx) > 2) p.facing = dx < 0 ? "left" : "right";
        moved = true;
      }
    }
    this.animateWalk(p, moved, dt, scale, true);
    if (!locked) this.updateNear();

    // Wren keeps a step behind and to the side.
    if (this.wren) {
      const w = this.wren;
      const behind = p.facing === "right" ? -1 : 1;
      const goal = this.clampToWalk({ x: p.pos.x + behind * this.heightAt(p.pos.y) * 0.36, y: p.pos.y - 16 });
      const dx = goal.x - w.pos.x;
      const dy = goal.y - w.pos.y;
      const dist = Math.hypot(dx, dy);
      let wMoved = false;
      if (dist > (w.moving ? 8 : 70) && !locked) {
        const step = Math.min(dist, speed * 1.05 * dt);
        w.pos = { x: w.pos.x + (dx / dist) * step, y: w.pos.y + (dy / dist) * step };
        if (Math.abs(dx) > 2) w.facing = dx < 0 ? "left" : "right";
        wMoved = true;
      } else if (!wMoved && !locked) {
        w.facing = p.pos.x < w.pos.x ? "left" : "right";
      }
      this.animateWalk(w, wMoved, dt, this.heightAt(w.pos.y) / this.loc.height.front, false);
    }

    for (const n of this.npcs) {
      n.breath += dt * 1.4;
      this.placeActor(n);
    }

    // Occasional glints on things not yet looked at.
    this.glintTimer -= delta;
    if (this.glintTimer <= 0 && !locked) {
      this.glintTimer = 2600 + Math.random() * 2200;
      this.glint();
    }
  }

  private animateWalk(a: Actor, moved: boolean, dt: number, scale: number, isPlayer: boolean) {
    a.moving = moved;
    if (moved) {
      const before = a.phase;
      a.phase += dt * 9.5 * Math.max(0.6, scale);
      if (Math.floor(before / Math.PI) !== Math.floor(a.phase / Math.PI)) this.onStep(a, isPlayer);
    } else {
      a.breath += dt * 1.4;
      a.phase = 0;
    }
    this.placeActor(a);
  }

  private onStep(a: Actor, isPlayer: boolean) {
    if (isPlayer) sfx.step(this.loc.fx.prints ? "snow" : "wood");
    if (!this.loc.fx.prints) return;
    this.stepToggle = !this.stepToggle;
    const h = this.heightAt(a.pos.y);
    const off = (this.stepToggle ? 1 : -1) * h * 0.035;
    const print = this.add
      .image(a.pos.x + (a.facing === "right" ? 6 : -6), a.pos.y + off * 0.4, "print")
      .setScale(h / 300)
      .setAlpha(0.6)
      .setDepth(a.pos.y - 1);
    this.tweens.add({ targets: print, alpha: 0, delay: 5000, duration: 5000, onComplete: () => print.destroy() });
  }

  private glint() {
    const st = useGame.getState();
    const spots = this.loc.hotspots.filter((h) => check(h.showWhen, st) && !st.examined.includes(`${this.loc.id}:${h.id}`));
    if (!spots.length) return;
    const h = Phaser.Utils.Array.GetRandom(spots);
    const x = h.rect.x + h.rect.w * (0.3 + Math.random() * 0.4);
    const y = h.rect.y + h.rect.h * (0.3 + Math.random() * 0.4);
    const s = this.add.image(x, y, "sparkle").setBlendMode(Phaser.BlendModes.ADD).setDepth(4200).setScale(0).setAlpha(0.95);
    this.tweens.add({
      targets: s,
      scale: { from: 0, to: 0.9 },
      angle: 45,
      alpha: { from: 1, to: 0 },
      duration: 900,
      ease: "Sine.easeOut",
      onComplete: () => s.destroy(),
    });
  }

  // ---------- the haunting replay ----------

  private playHaunting() {
    if (this.loc.id !== "inn-room") return;
    const tex = this.textures.get(`bg-${this.loc.bg}`);
    const src = tex.getSourceImage() as HTMLImageElement;
    const k = src.width / STAGE_W;
    if (!tex.has("ghost-hat")) tex.add("ghost-hat", 0, 488 * k, 188 * k, 86 * k, 112 * k);
    if (!tex.has("ghost-chair")) tex.add("ghost-chair", 0, 545 * k, 300 * k, 190 * k, 290 * k);
    const ghost = (frame: string, x: number, y: number) =>
      this.add
        .image(x, y, `bg-${this.loc.bg}`, frame)
        .setScale(1 / k)
        .setTint(0xa8dcff)
        .setAlpha(0)
        .setDepth(4300);

    const chill = this.add.rectangle(0, 0, STAGE_W, STAGE_H, 0x6aa7ff, 0).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(4400);
    this.tweens.add({ targets: chill, fillAlpha: 0.12, duration: 400 });

    // 1. A sniff by Mrs Hall's ear.
    this.time.delayedCall(200, () => {
      sfx.sniff();
      const breath = this.add.image(360, 470, "glow").setTint(0xcfe8ff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(4300);
      this.tweens.add({ targets: breath, alpha: { from: 0.7, to: 0 }, scale: { from: 0.2, to: 1.1 }, x: 330, duration: 900 });
    });
    // 2. The hat leaps.
    this.time.delayedCall(900, () => {
      sfx.whoosh();
      const hat = ghost("ghost-hat", 531, 244);
      this.tweens.add({
        targets: hat,
        alpha: { from: 0.9, to: 0 },
        x: 330,
        y: 430,
        angle: -200,
        duration: 650,
        ease: "Quad.easeIn",
        onComplete: () => hat.destroy(),
      });
    });
    // 3. The chair charges, legs first.
    this.time.delayedCall(1550, () => {
      sfx.whoosh();
      const chair = ghost("ghost-chair", 640, 445);
      this.tweens.add({
        targets: chair,
        alpha: { from: 0.85, to: 0 },
        x: 320,
        y: 520,
        angle: -28,
        duration: 600,
        ease: "Cubic.easeIn",
        onComplete: () => chair.destroy(),
      });
      this.cameras.main.shake(260, 0.006);
    });
    // 4. The door slams and locks.
    this.time.delayedCall(2250, () => {
      sfx.slam();
      this.cameras.main.shake(320, 0.012);
      this.cameras.main.flash(180, 170, 210, 255);
      this.tweens.add({ targets: chill, fillAlpha: 0, duration: 900, delay: 300, onComplete: () => chill.destroy() });
    });
  }
}

function lower(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
