import * as THREE from "three";
import { setAmbience, sfx } from "../audio/sound";
import { speakingNow } from "../audio/voice";
import type { Exit, Line, Location } from "../case/types";
import { pickLead } from "../state/lead";
import { ACTS, CASE, check, currentObjective, isLocked, spotHasNews, stagecraft, useGame, type GameState } from "../state/store";
import { goLabel, isSpecial, lookLabel } from "./labels";
import { Director } from "@/world/director";
import { ease, POSES, type Person, type Pose } from "@/world/person";
import { fetchPlace, PRINT, type Near, type Stage, type Thing } from "@/world/stage";
import type { V2, V3 } from "@/world/place";

// The Footprints Case on the 3D stage: who stands where comes from the case file, where exactly from the place itself.

/** Two of the story's places are rooms we already know, in another light. */
const ROOM: Record<string, string> = { "dusk-bar": "inn-bar", "store-night": "store" };
const roomOf = (loc: string) => ROOM[loc] ?? loc;
/** Rooms that exist in 3D so far. The others show as paintings until they are built. */
const BUILT = new Set(["village", "inn-bar", "inn-room", "study", "jaffers", "london-street", "burnt-house", "drury-lane", "store"]);
export const inWorld = (loc: string) => BUILT.has(roomOf(loc));
/** The body each person wears, where it isn't their own name. */
const BODY: Record<string, string> = { boys: "boy" };
/** How long the morning in the empty room plays before Wren speaks. */
const REPLAY_MS = 6400;
/** Down on one knee over something on the floor. */
const STOOP: Pose = { crouch: .8, right: { at: [.02, -.1, .42], elbow: [.8, -1, -.1] } };
const v = (a: V3) => new THREE.Vector3(...a);

/** Slow views of a place for the title screen and for lines that just tell the story. */
const VIEWS: Record<string, { from: V3; at: V3; fov?: number }[]> = {
  village: [
    { from: [7.5, 2.1, 9.5], at: [-1.5, 3.0, -5], fov: 46 },
    { from: [-9, 1.7, 7.5], at: [2.5, 3.2, -4], fov: 46 },
    { from: [12.5, 2.4, 3], at: [17.5, 5.6, -30], fov: 42 },
  ],
};

export class Footprints extends Director {
  private loc!: Location;
  private from = "start";
  private unsub: () => void;
  private wrenThing: Thing | null = null;
  private seen = "";
  private idle = 0; private leadTried = false;
  private line: Line | null = null; private lineFor: string | null = null; private quietTill = 0; private lineBeat = 0;
  private trail: { at: V2; yaw: number; side: 1 | -1 }[] = []; private trailAt = -1;
  private title = false; private view = 0; private haunting = false; private focusing = 0; private keen = false;
  private ghosts: Person[] = [];
  onFail: ((e: unknown) => void) | null = null;

  constructor(stage: Stage) {
    super(stage); stagecraft.replayMs = REPLAY_MS; stagecraft.seen = (who) => !!this.body(who);
    stage.onStep = (e) => this.step(e.x, e.z, e.yaw, e.side, e.who);
    stage.onNear = (n) => this.near(n);
    stage.onHover = (t, x, y) => this.hover(t, x, y);
    stage.input.onUse = () => this.use(true);
    this.unsub = useGame.subscribe((s, p) => this.changed(s, p));
    window.addEventListener("keydown", this.onKey); window.addEventListener("keyup", this.onKeyUp); window.addEventListener("blur", this.onBlur);
    void this.begin();
  }
  dispose() { stagecraft.replayMs = 300; stagecraft.seen = () => false; this.unsub(); window.removeEventListener("keydown", this.onKey); window.removeEventListener("keyup", this.onKeyUp); window.removeEventListener("blur", this.onBlur); useGame.getState().setNear(null); useGame.getState().setHover(null); super.dispose(); }

  /** The first place, then the rest of the act in the quiet moments after it. */
  private async begin() {
    const set = (p: number) => useGame.setState({ loadProgress: p }); set(.04);
    try { const first = this.titlePlace(); await fetchPlace(first); if (this.gone) return; set(.45); await this.show(true); if (this.gone) return; set(1); } catch (e) { this.onFail?.(e); }
  }
  private titlePlace() { return "village"; }

  // ------------------------------------------------------------ following the story
  private changed(s: GameState, p: GameState) {
    if (s.screen !== p.screen || (s.location !== p.location && s.screen === "play") || (s.act !== p.act && s.screen === "play")) { this.from = p.screen === "play" && s.screen === "play" && s.act === p.act ? p.location : "start"; void this.show(); return; }
    if (s.keen !== p.keen) { this.keen = s.keen; if (s.keen) sfx.reveal(); this.glints(); }
    if (this.entering) return;
    if (s.replayTick !== p.replayTick) this.playHaunting();
    if (s.modal === "choice" && s.choice && s.choice !== p.choice) this.stageChoice(s.choice); else if (s.picked && s.picked !== p.picked) this.playOut(s.picked); else if (this.scene && s.modal !== "choice" && p.modal === "choice") this.after(.06, () => { const n = useGame.getState(); if (this.scene && n.modal !== "choice" && !this.entering) { this.endScene(); this.lock(isLocked(n)); this.speech(n); } });
    const locked = isLocked(s), was = isLocked(p); if (locked !== was) this.lock(locked);
    if (s.dialogue !== p.dialogue || s.reveals !== p.reveals || s.modal !== p.modal) this.speech(s);
    if (locked !== was || s.flags !== p.flags || s.evidence !== p.evidence || s.heard !== p.heard) this.forget();
    if (s.modal === "trail" && p.modal !== "trail") this.startTrail();
    if (s.flags !== p.flags || s.evidence !== p.evidence || s.heard !== p.heard || s.examined !== p.examined) { this.refresh(); this.dress(); }
  }
  private forget() { if (this.leading) this.clearLead(); this.idle = 0; this.leadTried = false; }
  private lock(on: boolean) { this.stage.input.enabled = !on && !this.title && !this.haunting; if (on) { this.stage.stop(); this.setKeen(false); useGame.getState().setHover(null); } }

  /** Bring up whatever place the story is in now. */
  private async show(first = false) {
    const s = useGame.getState(), title = s.screen !== "play"; this.title = title; this.haunting = false; this.trail = []; this.trailAt = -1; this.ghosts = []; this.line = null; this.scene = null; this.cast = []; this.night = 1; this.setKeen(false);
    const id = title ? this.titlePlace() : s.location; this.loc = title ? ACTS[1].locations.village : CASE.locations[id]; const flash = !title && !!this.loc.flashback, wren = !title && !flash;
    if (!first) useGame.setState({ arriving: true });
    try {
      const ok = await this.enter(roomOf(id), {
        from: title ? "start" : this.from, player: flash ? "griffin" : "detective", mate: wren ? "wren" : null, quiet: title, walkIn: !title,
        fill: async () => {
          this.stage.hidden = title; this.mood(id, flash);
          if (title) { this.view = 0; this.titleView(true); return; }
          const st = useGame.getState(), spots = this.stage.place!.file.info.people;
          await Promise.all(this.loc.npcs.filter((n) => check(n.showWhen, st)).map(async (n) => {
            const a = spots[n.id]; if (!a) { console.error(`${id}: no place for ${n.id}`); return; } const q = await this.stage.add(n.id, BODY[n.id] ?? n.id, a.at[0], a.at[1], (a.ry * Math.PI) / 180, { solid: true }); q.pose = POSES[a.pose ?? "stand"] ?? POSES.stand;
            if (n.id === "boys" && spots["boys-2"]) { const b = spots["boys-2"], r = await this.stage.add("boys-2", "boy", b.at[0], b.at[1], (b.ry * Math.PI) / 180, { scale: .94, tint: "#cfe0ff" }); r.pose = POSES[b.pose ?? "stand"] ?? POSES.stand; }
          }));
          const drop = this.stage.place!.movers.clothes; if (drop) drop.visible = false; this.seen = ""; this.refresh(); this.dress(true);
        },
      });
      if (!ok || this.gone) return; setAmbience(this.loc.ambience); this.forget(); const now = useGame.getState(); this.lock(isLocked(now)); this.speech(now, true); if (now.modal === "trail") this.startTrail();
      if (!title) this.ahead();
    } catch (e) { if (!this.gone) this.onFail?.(e); } finally { if (!this.entering) useGame.setState({ arriving: false }); }
  }
  /** Fetch the places behind the doors of this one before anybody opens them. */
  private ahead() { const next = this.loc.exits.map((x) => roomOf(x.to)); this.after(1.5, () => next.forEach((n) => void fetchPlace(n).catch(() => undefined))); }

  /** The same rooms by lamplight, at dusk, or as somebody remembers them. */
  private mood(id: string, flash: boolean) {
    const L = this.stage.levels, u = this.stage.mood.u; u.uSepia.value = flash ? .55 : 0;
    if (id === "dusk-bar") Object.assign(L, { fire: .28, lamps: .3, window: 2.1 }); if (id === "store-night") Object.assign(L, { day: 0, lamps: .16, moon: 1 }); if (id === "store") Object.assign(L, { day: 1, lamps: 1, moon: 0 });
  }

  // ------------------------------------------------------------ what can be used here
  private refresh() {
    const place = this.stage.place; if (!place || this.title || !this.loc) return; const st = useGame.getState(), info = place.file.info, T: Thing[] = [];
    for (const n of this.loc.npcs) { const q = this.stage.people.get(n.id), a = info.people[n.id]; if (!q || !a) continue; T.push({ id: `npc:${n.id}`, kind: "talk", label: `Talk to ${CASE.characters[n.id].name.replace(/^The /, "the ")}`, stand: a.talk ?? a.at, look: new THREE.Vector3(a.at[0], q.height * q.scale + .16, a.at[1]), reach: 2.0, use: () => this.talk(n.id) }); }
    for (const h of this.loc.hotspots) { if (!check(h.showWhen, st)) continue; const a = info.spots[h.id]; if (!a) { console.error(`${this.loc.id}: no place for ${h.id}`); continue; } T.push({ id: `look:${h.id}`, kind: isSpecial(h) ? "use" : "look", label: lookLabel(h), stand: a.stand, look: v(a.look), use: () => { if (isLocked(useGame.getState())) return; this.examining = v(a.look); const p = this.stage.player; if (p) { if (a.look[1] < .62) p.pose = STOOP; else if (a.look[1] < 1.9) p.play("reach"); } useGame.getState().examine(this.loc.id, h.id); } }); }
    for (const x of this.loc.exits) { if (!check(x.showWhen, st)) continue; const a = info.exits[x.id]; if (!a) { console.error(`${this.loc.id}: no way out ${x.id}`); continue; } T.push({ id: `go:${x.id}`, kind: "go", label: goLabel(x.label), stand: a.stand, look: v(a.look), use: () => this.leave(x) }); }
    this.wrenThing = this.mate ? { id: "wren", kind: "use", label: "Ask Wren for a hint", stand: [0, 0], look: new THREE.Vector3(), quiet: true, use: () => useGame.getState().hint() } : null; if (this.wrenThing) T.push(this.wrenThing); this.stage.things = T; this.glints();
  }
  private glints() {
    const st = useGame.getState(), info = this.stage.place?.file.info; if (!info || this.title) return void this.stage.glints.set([]); const L = this.loc.hotspots.filter((h) => check(h.showWhen, st) && info.spots[h.id] && (!st.examined.includes(`${this.loc.id}:${h.id}`) || spotHasNews(this.loc.id, h.id, st) || isSpecial(h))).map((h) => info.spots[h.id].look); this.stage.glints.through(this.keen); this.stage.glints.set(L, this.keen ? 1.9 : .8);
  }

  private talk(npc: string) {
    const q = this.stage.people.get(npc), p = this.stage.player; if (!q || !p || isLocked(useGame.getState())) return; sfx.select(); q.turnTo(p.pos.x, p.pos.z); p.turnTo(q.pos.x, q.pos.z); useGame.getState().talk(npc);
  }
  private leave(x: Exit) {
    if (isLocked(useGame.getState()) || this.entering) return; const door = (this.stage.place?.file.info.exits[x.id] as { door?: string } | undefined)?.door; this.stage.input.enabled = false; this.entering = true; sfx.door(); this.clearLead(); useGame.getState().setNear(null); useGame.getState().setHover(null);
    if (door) this.door(door, 78, .5); this.stage.fadeTo(1); const a = this.stage.place!.file.info.exits[x.id]; this.stage.go([a.look[0], a.look[2]]); this.after(.42, () => { this.entering = false; useGame.getState().travel(x.to, x.arrive); });
  }

  // ------------------------------------------------------------ prompts
  private lastNear = "";
  private near(n: Near) {
    const st = useGame.getState(); if (!n || this.title) { if (this.lastNear) { this.lastNear = ""; st.setNear(null); } return; } const x = THREE.MathUtils.clamp(n.x * 100, 9, 91), y = THREE.MathUtils.clamp(n.y * 100, 17, 88), key = `${n.thing.id}|${x.toFixed(1)}|${y.toFixed(1)}`; if (key === this.lastNear) return; this.lastNear = key;
    st.setNear({ label: n.thing.label, kind: n.thing.kind === "use" ? "look" : n.thing.kind, x, y, use: () => this.use(false), spot: n.thing.id.startsWith("look:") ? `${this.loc.id}:${n.thing.id.slice(5)}` : undefined }); this.nearThing = n.thing;
  }
  private nearThing: Thing | null = null;
  private hovered = false;
  private hover(t: Thing | null, x: number, y: number) {
    const st = useGame.getState(); if (!t || isLocked(st)) { if (this.hovered) st.setHover(null); this.hovered = false; return; } const { w, h } = this.stage.size; this.hovered = true; st.setHover({ label: t.label, kind: t.id === "wren" ? "hint" : t.kind === "use" ? "look" : t.kind, x: (x / w) * 100, y: (y / h) * 100 });
  }
  /** E, the gamepad's button, or a tap on the prompt. */
  private use(pad: boolean) {
    const st = useGame.getState(); if (st.modal === "trail") return this.nextPrint(); if (isLocked(st)) { if (pad) window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); return; } if (!st.near || !this.nearThing || this.entering) return; if (this.nearThing.kind !== "talk") sfx.select(); this.stage.approach(this.nearThing);
  }
  private onKey = (e: KeyboardEvent) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.title) return; if (e.code === "KeyE") this.use(false); if (e.code === "KeyQ" && !isLocked(useGame.getState())) this.setKeen(true); };
  private onKeyUp = (e: KeyboardEvent) => { if (e.code === "KeyQ") this.setKeen(false); };
  private onBlur = () => this.setKeen(false);
  /** The detective's eye: the room dims and everything worth a look stands out. */
  private setKeen(on: boolean) { if (on !== useGame.getState().keen) useGame.setState({ keen: on }); }

  // ------------------------------------------------------------ feet
  private step(x: number, z: number, yaw: number, side: 1 | -1, who: Person) {
    const p = this.stage.player, snow = !!this.loc?.fx.prints, near = p ? Math.hypot(x - p.pos.x, z - p.pos.z) < 6 : false; if (this.title) return; if (who === p) sfx.step(snow ? "snow" : this.surface, who.speed > 4.2 ? 1.05 : who.speed > 2.2 ? .85 : .6); if (!near) return;
    if (this.loc.flashback && who === p && !this.clothed) { this.stage.prints.add(x, z, yaw, side, PRINT.bare, 7, 0, .95); return; } if (snow) this.stage.prints.add(x, z, yaw, side, PRINT.boot, who === p ? 90 : 60, 0, who === p ? 1 : .86);
  }

  // ------------------------------------------------------------ every frame
  protected frame(dt: number) {
    super.frame(dt); const s = this.stage, p = s.player, st = useGame.getState(); if (!s.place) return;
    this.focusing += ((this.keen ? 1 : 0) - this.focusing) * Math.min(1, dt * 7); s.mood.u.uExposure.value = (1 - this.focusing * .5) * this.night; this.moveCast();
    if (this.title) { if (s.time > this.viewEnd) { this.view++; this.titleView(); } return; } if (!p) return;
    if (this.wrenThing && this.mate) { const m = this.mate; m.headAt(this.wrenThing.look); this.wrenThing.look.y += .12; this.wrenThing.stand = [p.pos.x, p.pos.z]; }
    this.act(dt, st); s.glints.mesh.visible = !s.eye.busy || this.haunting;
    // Stand still for a moment, and the way to the next lead lights up.
    if (isLocked(st) || s.walking || p.speed > .25 || this.entering || this.haunting) { if (p.speed > .9 && this.leading && !s.walking) this.idle = 0; if (!isLocked(st) && p.speed > .5 && this.leadTried && !this.onTheWay()) this.forget(); this.idle = 0; } else if (!this.leadTried) { this.idle += dt; if (this.idle > .5) this.showLead(); }
    if (st.modal === "trail" && this.trailAt >= 0 && this.trailAt < this.trail.length) { const t = this.trail[this.trailAt]; if (Math.hypot(p.pos.x - t.at[0], p.pos.z - t.at[1]) < .75) this.reached(); }
  }
  private leadTo: V2 | null = null; private leadFar = 1e9;
  /** Walking along the prints keeps them; wandering off puts them out until you stop again. */
  private onTheWay() { const p = this.stage.player; if (!p || !this.leadTo) return false; const d = Math.hypot(p.pos.x - this.leadTo[0], p.pos.z - this.leadTo[1]); this.leadFar = Math.min(this.leadFar, d); return d < this.leadFar + 1.6; }

  private showLead() {
    this.leadTried = true; const st = useGame.getState(), obj = currentObjective(st), info = this.stage.place?.file.info; if (!obj || !info || this.loc.flashback === undefined && false) return; const lead = pickLead(CASE, obj.when, { flags: st.flags, evidence: st.evidence, heard: st.heard, location: this.loc.id })?.lead; if (!lead?.location) return; let to: V2 | null = null, mark: THREE.Vector3 | null = null; const a = lead.action;
    if (lead.location !== this.loc.id) { const x = lead.exit && info.exits[lead.exit.id]; if (!x) return; to = x.stand; mark = v(x.look); mark.y = Math.max(mark.y + 1.05, 2.5); }
    else if (a.do === "look") { const h = info.spots[a.hotspot]; if (!h) return; to = h.stand; mark = v(h.look); mark.y += .42; }
    else if (a.do === "talk" || a.do === "confront") { const n = info.people[a.npc], q = this.stage.people.get(a.npc); if (!n || !q) return; to = n.talk ?? n.at; mark = new THREE.Vector3(n.at[0], q.height * q.scale + .42, n.at[1]); }
    if (!to) return; this.leadTo = to; this.leadFar = 1e9; this.drawLead(to, mark);
  }

  // ------------------------------------------------------------ talking
  private body(who: string): Person | null { if (who === "detective") return this.stage.player; if (who === "wren") return this.mate; return this.stage.people.get(who) ?? null; }
  /** A new line, a menu, or nothing more to say: give the camera and the people their cue. */
  private speech(s: GameState, arriving = false) {
    if (this.title || this.haunting) return; const d = s.dialogue, p = this.stage.player; if (!p) return;
    if (!d || s.screen !== "play") { const hold = s.reveals.length > 0 || (s.modal !== null && s.modal !== "trail" && s.modal !== "controls"); if (!hold) { if (this.lineFor && this.matePlace && !this.nearThing) p.faceYaw(this.stage.eye.yaw); this.line = null; this.lineFor = null; this.matePlace = null; this.examining = null; p.pose = POSES.stand; this.stage.eye.show(null); for (const q of this.stage.people.values()) q.look = null; p.look = null; } return; }
    const npc = d.npc ? this.stage.people.get(d.npc) ?? null : null; const talkKey = d.npc ?? (this.lineFor?.startsWith("thing:") ? this.lineFor : d.lines[0]?.text ?? "");
    if (this.lineFor !== talkKey) {                                                      // a conversation begins: everyone takes their place
      this.lineFor = talkKey; if (npc) { const dx = npc.pos.x - p.pos.x, dz = npc.pos.z - p.pos.z, L = Math.hypot(dx, dz) || 1; this.camSide = this.roomier(p, npc); const f = this.stage.place!.floor, [ax, az] = this.beside(p, npc, -this.camSide as 1 | -1); const at: V2 = f.free(ax, az, .28) ? [ax, az] : f.nearest(p.pos.x - (dx / L) * 2, p.pos.z - (dz / L) * 2); this.matePlace = at; npc.turnTo(p.pos.x, p.pos.z); p.turnTo(npc.pos.x, npc.pos.z); } else if (this.mate) this.matePlace = [this.mate.pos.x, this.mate.pos.z];
    }
    if (d.menu) { this.line = null; if (npc) this.faceShot(npc, p.pos, { listener: p }); return; }
    const line = d.lines[d.i]; if (line === this.line) return; const fresh = !this.line; this.line = line; this.lineBeat = 0; this.quietTill = this.stage.time + Math.max(1.1, line.text.length / 15); const who = this.body(line.who), thing = this.lookingAt(s);
    if (line.who === "narration" || !who) { if (thing) this.thingShot(thing, { cut: false }); else if (npc) this.pairShot(p, npc); else this.wide(arriving || fresh); return; }
    if (who === p) { if (npc) this.faceShot(p, npc.pos, { listener: npc, close: true }); else if (thing) this.thingShot(thing); else this.faceShot(p, null); }
    else if (who === this.mate) { const f = npc ? npc.pos : p.pos; who.turnTo(f.x, f.z); if (!npc) p.turnTo(who.pos.x, who.pos.z); this.faceShot(who, f, npc ? {} : { listener: p }); }
    else { who.turnTo(p.pos.x, p.pos.z); this.faceShot(who, p.pos, { listener: p }); }
    if (/^(No|Look|There|That|You|Surrender|Get)\b.*!/.test(line.text)) who.play("point"); else if (/\?$/.test(line.text) && line.text.length < 80) who.play("shrug"); else if (/\b(think|suppose|wonder|perhaps|maybe)\b/i.test(line.text)) who.play("think");
  }
  /** A place next to someone who faces somebody else: side 1 is where the camera stands, -1 the other shoulder. */
  private beside(p: Person, n: Person, side: 1 | -1, wide = .88, back = .15): V2 { const dx = n.pos.x - p.pos.x, dz = n.pos.z - p.pos.z, L = Math.hypot(dx, dz) || 1; return [p.pos.x - (dx / L) * back + (dz / L) * wide * side, p.pos.z - (dz / L) * back - (dx / L) * wide * side]; }
  private roomier(p: Person, n: Person): 1 | -1 { const f = this.stage.place!.floor, k = (s: 1 | -1) => { const [x, z] = this.beside(p, n, s, .74, 1), [a, b] = this.beside(p, n, -s as 1 | -1); return (f.inside(x, z) && !f.within(x, z, 1.3, .15) ? f.sight(x, z, n.pos.x, n.pos.z, 1.3, .06) : 0) + (f.free(a, b, .28) ? .4 : 0); }; return k(1) >= k(-1) ? 1 : -1; }
  private examining: THREE.Vector3 | null = null;
  private lookingAt(s: GameState): THREE.Vector3 | null { if (s.dialogue?.npc) return null; return this.examining; }
  private wide(cut: boolean) { const V = VIEWS[roomOf(this.loc.id)] ?? this.corner(); const w = V[this.view++ % V.length]; if (!w) return; this.stage.eye.show({ from: v(w.from), at: v(w.at), fov: w.fov ?? 48, drift: .05, time: 1.6, cut }); }
  /** Any room can be seen from its own corners. */
  private corner(): { from: V3; at: V3; fov?: number }[] { const p = this.stage.player!, y = p.yaw, f = this.stage.place!.floor, out: { from: V3; at: V3; fov?: number }[] = []; for (const [a, d] of [[2.6, 3.4], [-2.6, 3.4], [2.9, 2.2], [-2.9, 2.2]]) { const x = p.pos.x + Math.sin(y + a) * d, z = p.pos.z + Math.cos(y + a) * d; if (f.inside(x, z) && !f.within(x, z, 1.5, .2) && f.sight(x, z, p.pos.x, p.pos.z, 1.6, .1) > .97) out.push({ from: [x, 1.95, z], at: [p.pos.x + Math.sin(y) * 2.2, 1.0, p.pos.z + Math.cos(y) * 2.2], fov: 54 }); } return out; }

  private act(dt: number, st: GameState) {
    const p = this.stage.player!, talk = speakingNow(), line = this.line, L = this.stage.time; this.lineBeat += dt; const says = line && !st.reveals.length ? (talk ? talk === line.who : L < this.quietTill) : false;
    const all: [string, Person][] = [["detective", p], ...(this.mate ? [["wren", this.mate] as [string, Person]] : []), ...[...this.stage.people].filter(([, q]) => q !== this.mate)]; const on = line && line.who !== "narration" ? this.body(line.who) : null, npc = st.dialogue?.npc ? this.stage.people.get(st.dialogue.npc) ?? null : null;
    for (const [id, q] of all) {
      const want = says && (q === on || (id === "boys-2" && line?.who === "boys" && Math.sin(L * .9) > .2)) ? 1 : 0; q.talking += (want - q.talking) * Math.min(1, dt * 9); if (this.haunting) continue; let to: THREE.Vector3 | null = null;
      if (st.dialogue) { if (q === on) to = this.headOf(q === p ? npc ?? this.mate : p); else if (on) to = this.headOf(on); else if (npc) to = q === p ? this.headOf(npc) : q === npc ? this.headOf(p) : this.headOf(npc); else if (this.examining) to = this.examining; }
      else if (q !== p && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < 3.4) to = this.headOf(p); else if (q === p && this.nearThing && this.lastNear) to = this.nearThing.look;
      q.look = to;
    }
    if (this.haunting) { if (this.mate) this.mate.fade = 0; } else this.tidyMate(dt, on === this.mate);
  }
  private heads = new Map<Person, THREE.Vector3>();
  private headOf(q: Person | null): THREE.Vector3 | null { if (!q) return null; let h = this.heads.get(q); if (!h) this.heads.set(q, (h = new THREE.Vector3())); return q.headAt(h); }

  // ------------------------------------------------------------ the title screen
  private viewEnd = 0;
  private titleView(cut = false) { const V = VIEWS.village, w = V[this.view % V.length]; this.viewEnd = this.stage.time + 13; const go = () => this.stage.eye.show({ from: v(w.from), at: v(w.at), fov: w.fov ?? 46, drift: .13, cut: true, time: .01 }); if (cut) go(); else { this.stage.fadeTo(1); this.after(.5, () => { if (this.title) { go(); this.stage.fadeTo(0); } }); } }

  // ------------------------------------------------------------ following the muddy prints
  private startTrail() {
    const t = (this.stage.place?.file.info as { trail?: V2[] } | undefined)?.trail; if (!t?.length || this.trailAt >= 0) return; const p = this.stage.player!; this.trail = t.map((at, i) => { const a = t[Math.max(0, i - 1)], b = t[Math.min(t.length - 1, i + 1)]; return { at, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), side: i % 2 ? 1 : -1 }; }); this.trailAt = 0; this.stage.input.enabled = true; this.stage.eye.show(null); p.look = null; this.pointAt();
  }
  /** Show the next print or two, and mark the one to walk to. */
  private pointAt() { const i = this.trailAt, t = this.trail[i]; if (!t) return; const life = 60; this.stage.prints.add(t.at[0], t.at[1], t.yaw, t.side, PRINT.mud, life, 0, 1.15 - (i / this.trail.length) * .25); this.beacon.show(new THREE.Vector3(t.at[0], .62, t.at[1]), t.at); this.stage.things = [{ id: "print", kind: "look", label: "Follow the footprint", stand: t.at, look: new THREE.Vector3(t.at[0], .3, t.at[1]), quiet: true, turn: false, use: () => undefined }]; }
  private nextPrint() { const t = this.trail[this.trailAt]; if (t) this.stage.go(t.at); }
  private reached() { sfx.pin(); this.trailAt++; if (this.trailAt < this.trail.length) return this.pointAt(); this.beacon.hide(); this.stage.stop(); this.stage.input.enabled = false; this.trailAt = -1; this.after(.6, () => { useGame.getState().finishTrail(); this.refresh(); }); }

  // ------------------------------------------------------------ somebody nobody can see
  private clothed = false;
  private dress(now = false) {
    const p = this.stage.player, f = this.loc?.flashback; if (!p) return; if (!f) { p.light.uGhost.value = 0; return; } const on = check(f.clothedWhen, useGame.getState()); if (on === this.clothed && !now) return; this.clothed = on; const a = p.light.uGhost.value, b = on ? 0 : 1; if (now) p.light.uGhost.value = b; else { sfx.reveal(); this.over(.9, (k) => { p.light.uGhost.value = a + (b - a) * ease(0, 1, k); }); }
  }

  // ------------------------------------------------------------ working out what happened, seen as it happens
  private scene: string | null = null; private night = 1;
  private cast: { q: Person; to: V2[]; v: number; then?: () => void }[] = [];
  private cue(t: number, f: () => void) { const id = this.scene; this.after(t, () => { if (this.scene === id && !this.gone) f(); }); }
  private walk(q: Person, to: V2[], speed = 1.5, then?: () => void) { this.cast = this.cast.filter((c) => c.q !== q); this.cast.push({ q, to: [...to], v: speed, then }); }
  private moveCast() {
    for (const c of [...this.cast]) { const w = c.to[0], dx = w ? w[0] - c.q.pos.x : 0, dz = w ? w[1] - c.q.pos.z : 0, d = Math.hypot(dx, dz); if (!w || d < .16) { c.to.shift(); if (!c.to.length) { c.q.want.x = c.q.want.z = 0; this.cast = this.cast.filter((o) => o !== c); c.then?.(); } continue; } c.q.want.x = (dx / d) * c.v; c.q.want.z = (dz / d) * c.v; if (c.q === this.stage.player) this.stage.led = { x: c.q.want.x, z: c.q.want.z }; }
  }
  /** Bare prints running away on their own. */
  private runOff(way: V2[]) {
    let t = .5, side: 1 | -1 = 1, left = .3; for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); while (left < L) { const x = ax + ((bx - ax) * left) / L + Math.cos(yaw) * .11 * side, z = az + ((bz - az) * left) / L - Math.sin(yaw) * .11 * side, k = side; this.cue(t, () => { this.stage.prints.add(x, z, yaw, k, PRINT.ghost, 9, 0, 1.15); sfx.step("wood"); }); left += .72; t += .17; side = side === 1 ? -1 : 1; } left -= L; }
  }
  private shot(from: V3, at: V3, fov: number, drift = .05, time?: number) { this.stage.eye.show({ from: v(from), at: v(at), fov, drift, ...(time ? { time } : { cut: true }) }); }
  private strip(q: Person) { const a = q.light.uGhost.value; sfx.reveal(); this.over(1.1, (k) => { q.light.uGhost.value = a + (1 - a) * ease(0, 1, k); }); this.cue(1.25, () => { if (q === this.stage.player) this.stage.hidden = true; else this.over(.7, (k) => { q.fade = 1 - k; }); }); const drop = this.stage.place?.movers.clothes; if (drop) this.cue(.55, () => { drop.visible = true; }); }

  private stageChoice(id: string) {
    const s = this.stage, p = s.player, L = s.levels; if (!s.place || !p) return; const fire = id.startsWith("fire"), here = this.loc.id; if (fire ? here !== "burnt-house" : here !== "store-night") return; const first = !this.scene; this.scene = id; this.haunting = true; s.input.enabled = false; s.stop(); this.clearLead(); s.glints.set([]);
    const actor = async (n: string, body: string, at: V2, to: V2, tint?: string) => { const q = await s.add(n, body, at[0], at[1], Math.atan2(to[0] - at[0], to[1] - at[1]), tint ? { tint } : {}); q.radius = 0; return q; };
    if (fire) {
      if (first) { s.hidden = true; for (const q of s.people.values()) q.fade = 0; setAmbience("fire"); sfx.whoosh(); const u = s.mood.u; this.over(1.6, (k) => { const e = ease(0, 1, k); L.blaze = e * .5; this.night = 1 - .42 * e; u.uSepia.value = .3 * e; }); }
      if (id === "fire-why") this.shot([-.9, 1.75, 6.3], [-1.9, 1.3, -4], 66, .09);
      else { this.shot([.5, 1.9, 3.4], [-1.75, -.8, -2.0], 58, .06); void actor("memory-1", "griffin", [-1.9, -4.5], [-1.9, 0]).then((g) => { if (this.scene !== id) return; g.light.uGhost.value = 0; this.ghosts = [g]; this.walk(g, [[-1.9, -2.05]], 1.35, () => { g.play("think"); g.look = v([3, 1.5, 3]); }); }).catch(() => undefined); }
      return;
    }
    if (id === "store-morning") {
      p.light.uGhost.value = 0; const bed: V2 = [2.78, 3.2]; p.place(bed[0], bed[1], -Math.PI / 2); p.pose = POSES.sit; p.look = v([1.2, .1, 3.4]); this.shot([-.3, 1.6, 1.3], [2.8, -.35, 3.2], 50, .06); const m0 = L.moon, d0 = L.day, l0 = L.lamps; this.over(3.2, (k) => { const e = ease(0, 1, k); L.moon = m0 * (1 - e); L.day = d0 + (.85 - d0) * e; L.lamps = l0 + (.4 - l0) * e; });
    } else {
      p.pose = POSES.stand; this.cast = []; p.want.x = p.want.z = 0; this.shot([1.2, 1.8, -5.4], [-.1, -.55, -1.4], 60, .05); p.place(.1, -2.7, 0); const [a, b] = this.ghosts; if (a && b) { this.walk(a, [[-.55, -.15]], 1.0); this.walk(b, [[.8, .2]], 1.0); }
    }
  }
  /** The right answer: let it happen. */
  private playOut(id: string) {
    const s = this.stage, p = s.player; if (this.scene !== id || !p) return;
    if (id === "fire-why") { this.over(.5, (k) => { s.levels.blaze = .5 + .3 * Math.sin(k * Math.PI); }); s.eye.bump(1.2); sfx.whoosh(); }
    if (id === "fire-how") { const g = this.ghosts[0]; if (g) { this.strip(g); this.cue(1.2, () => this.runOff([[-1.9, -1.9], [-1.2, -.6], [.2, .9], [2.4, 1.9], [6, 2.3]])); } }
    if (id === "store-morning") {
      const add = (n: string, at: V2, tint?: string) => s.add(n, "assistant", at[0], at[1], Math.PI, tint ? { tint, scale: .97 } : {}); void Promise.all([add("memory-1", [-.3, 4.9]), add("memory-2", [.55, 5.2], "#d9e6ff")]).then(([a, b]) => { if (this.scene !== id) return; this.ghosts = [a, b]; a.radius = b.radius = 0; this.walk(a, [[.7, 3.6]], 1.3, () => a.play("point")); this.walk(b, [[1.2, 4.4]], 1.3); this.cue(1.5, () => { sfx.lead(); p.pose = POSES.stand; p.look = null; const x0 = p.pos.x; this.over(.34, (k) => { if (this.scene === id) p.pos.x = x0 - .5 * ease(0, 1, k); }, () => { if (this.scene === id) this.walk(p, [[1.7, 2.3], [.4, .6], [.1, -2.4]], 4.2); }); this.shot([-2.4, 1.8, -1.6], [1.1, -.2, 2.6], 58, .05); }); this.cue(2.0, () => { this.walk(a, [[.6, 1.4], [0, -.2]], 3.4); this.walk(b, [[1.0, 2.0], [.6, .3]], 3.3); }); }).catch(() => undefined);
    }
    if (id === "store-escape") { this.strip(p); const [a, b] = this.ghosts; this.cue(1.3, () => { this.runOff([[.1, -2.7], [-1.0, -1.4], [-1.5, .4], [-.8, 2.6], [0, 5.2]]); a?.play("shrug"); b?.play("shrug"); }); this.cue(1.9, () => { a?.turnTo(-1.2, 3); b?.turnTo(-1, 4); }); }
  }
  private endScene() {
    const s = this.stage, L = s.levels, fire = this.scene?.startsWith("fire"); this.scene = null; this.haunting = false; this.cast = []; for (const n of ["memory-1", "memory-2"]) s.remove(n); this.ghosts = []; const p = s.player; if (p) { p.want.x = p.want.z = 0; p.pose = POSES.stand; p.look = null; } if (!fire) { s.hidden = false; return; }
    s.fadeTo(1); this.after(.35, () => { L.blaze = 0; this.night = 1; s.mood.u.uSepia.value = 0; s.hidden = false; for (const q of s.people.values()) q.fade = 1; const drop = s.place?.movers.clothes; if (drop) drop.visible = false; s.prints.clear(); setAmbience(this.loc.ambience); this.refresh(); if (!useGame.getState().dialogue) s.eye.show(null); s.fadeTo(0); });
  }

  /** The morning Mrs Hall and her husband went into the empty room, played where it happened. */
  private playHaunting() {
    const s = this.stage, place = s.place, p = s.player; if (!place || this.loc.id !== "inn-room" || !p) return; const M = place.movers, I = place.file.info.movers, hat = M.hat, chair = M.chair, u = s.mood.u; if (!hat || !chair) return; this.haunting = true; s.input.enabled = false; s.stop(); this.clearLead(); this.beacon.hide(); const end = REPLAY_MS / 1000 - .5;
    const hatHome = hat.position.clone(), hatTurn = hat.rotation.clone(), chairHome = chair.position.clone(), chairTurn = chair.rotation.clone(); const sepia = u.uSepia.value; this.over(.5, (k) => { u.uSepia.value = sepia + (.55 - sepia) * k; });
    s.hidden = true; if (this.mate) this.mate.fade = 0; const cam = (f: V3, a: V3, fov: number, drift = .1) => s.eye.show({ from: v(f), at: v(a), fov, cut: true, drift }); cam([-.15, 1.5, .55], [1.75, 1.22, -1.15], 40, .06);
    void Promise.all([s.add("memory-1", "mrs-hall", 1.55, -1.2, -2.3), s.add("memory-2", "landlord", 2.3, -.75, -2.2)]).then(([a, b]) => {
      if (!this.haunting || this.gone) return; this.ghosts = [a, b]; a.radius = b.radius = 0; a.look = b.look = new THREE.Vector3(-1.6, 1, -2.6); const at = (t: number, f: () => void) => this.after(t, () => this.haunting && f()); const near = (q: Person) => new THREE.Vector3(q.pos.x, q.height - .16, q.pos.z);
      at(.35, () => { sfx.sniff(); const e = near(a); e.x -= .35; a.look = e; s.glints.set([[e.x, e.y, e.z]], 2.4); }); at(.75, () => { a.play("shrug"); b.look = near(a); }); at(1.15, () => s.glints.set([]));
      at(1.3, () => cam([-.35, 1.55, .75], [-.35, 1.05, -2.6], 52, .1)); at(1.42, () => { sfx.whoosh(); const from = hat.position.clone(); let cut = false; a.look = from.clone(); this.over(.66, (k) => { if (k > .45 && !cut) { cut = true; cam([.2, 1.6, .3], [1.6, 1.2, -1.3], 44, .05); } const h = near(a); hat.position.lerpVectors(from, h, k * k * .4 + k * .6); hat.position.y += Math.sin(k * Math.PI) * .55; hat.rotation.set(k * 5.2, k * 7, k * 2.4); }, () => { sfx.wrong(); s.eye.bump(.7); a.play("wave"); a.want.x = .8; a.want.z = .5; const h0 = hat.position.clone(); this.over(.5, (k) => { hat.position.set(h0.x - k * .5, Math.max(.03, h0.y - k * k * h0.y), h0.z - k * .25); hat.rotation.set(6.28 + k * 1.2, 7, 2.4 + k * .7); }); }); });
      at(2.4, () => { cam([.75, 1.35, -.7], [-.95, .98, -2.35], 46, .12); a.want.x = a.want.z = 0; sfx.whoosh(); a.look = b.look = chair.position; const y = chair.rotation.y; this.over(.65, (k) => { const e = ease(0, 1, k); chair.position.y = e * .85 + Math.sin(k * 40) * .015; chair.rotation.set(-1.25 * e, y + (1.75 - y) * e, Math.sin(k * 34) * .05); }); });
      at(3.12, () => { cam([-1.75, 1.75, 1.2], [1.35, .95, -2.2], 48, .16); this.door("door", 85, .01); sfx.whoosh(); const c = chair.position.clone(); this.over(1.1, (k) => { const e = k * k; chair.position.set(c.x + (2.05 - c.x) * e, .85 + Math.sin(k * 21) * .05, c.z + (-2.15 - c.z) * e); }); });
      at(3.35, () => { b.want.x = .35; b.want.z = -2.1; b.turnTo(2.6, -3.4); }); at(3.6, () => { a.want.x = 1.05; a.want.z = -1.9; a.turnTo(2.6, -3.4); s.eye.bump(1); }); at(4.35, () => { this.over(.35, (k) => { a.fade = b.fade = 1 - k; }); });
      at(4.6, () => { this.door("door", 0, .13); }); at(4.72, () => { sfx.slam(); s.eye.bump(2.2); a.want.x = a.want.z = b.want.x = b.want.z = 0; }); at(4.85, () => { const c = chair.position.clone(), r = chair.rotation.clone(); this.over(.3, (k) => { chair.position.y = c.y * (1 - k * k); chair.rotation.x = r.x * (1 - k); }, () => sfx.pin()); });
    }).catch(() => undefined);
    this.after(end - .3, () => { s.fadeTo(1); });
    this.after(end + .12, () => { this.haunting = false; this.ghosts = []; s.remove("memory-1"); s.remove("memory-2"); s.glints.set([]); hat.position.copy(hatHome); hat.rotation.copy(hatTurn); chair.position.copy(chairHome); chair.rotation.copy(chairTurn); const d = M.door; if (d) d.rotation.y = (I.door.ry * Math.PI) / 180; u.uSepia.value = sepia; s.hidden = false; if (this.mate) this.mate.fade = 1; s.eye.show(null); s.eye.snap(); s.fadeTo(0); this.refresh(); this.lock(isLocked(useGame.getState())); this.speech(useGame.getState()); });
  }
}
