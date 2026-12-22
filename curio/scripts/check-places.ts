/**
 * The 3D places against the stories told in them: everything the case file names must have a spot in its
 * place, and the player must be able to walk to every one of them from every door.
 *   npx jiti scripts/check-places.ts
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { case01 } from "../src/game/case/case01";
import { case01act2 } from "../src/game/case/case01-act2";
import { case01act3 } from "../src/game/case/case01-act3";
import { job01 } from "../src/heist/jobs/job01";
import { SETS, TIPS } from "../src/heist/world/staging";
import { bench01 } from "../src/workshop/jobs/bench01";
import { SETS as MELA, TIPS as MELA_TIPS } from "../src/workshop/world/staging";
import { Floor } from "../src/world/floor";
import type { PlaceInfo, V2 } from "../src/world/place";

const DIR = join(__dirname, "..", "public", "game", "3d");
const ROOM: Record<string, string> = { "dusk-bar": "inn-bar", "store-night": "store" };
const BODY: Record<string, string> = { boys: "boy" };
let checks = 0;
const bad: string[] = [];
const ok = (c: unknown, what: string) => { checks++; if (!c) bad.push(what); };

const cache = new Map<string, PlaceInfo>();
export function info(name: string): PlaceInfo | null {
  const hit = cache.get(name); if (hit) return hit; const p = join(DIR, `${name}.place`); if (!existsSync(p)) return null;
  const b = gunzipSync(readFileSync(p)), n = b.readUInt32LE(4), i = JSON.parse(b.subarray(8, 8 + n).toString("utf8")).place as PlaceInfo; cache.set(name, i); return i;
}
const people = new Set(existsSync(join(DIR, "people")) ? readdirSync(join(DIR, "people")).map((f) => f.replace(".glb", "")) : []);
const missing = new Set<string>();

/** Can the player get within reach of a spot from every way in? */
function reach(name: string, I: PlaceInfo, what: string, to: V2, near = .4) {
  const f = new Floor(I);
  for (const [from, s] of Object.entries(I.starts)) { const way = f.path(s[0], s[1], to[0], to[1]), end = way?.[way.length - 1]; ok(end && Math.hypot(end[0] - to[0], end[1] - to[1]) < near, `${name}: ${what} can't be reached from ${from}${end ? ` (stops ${Math.hypot(end[0] - to[0], end[1] - to[1]).toFixed(2)} m short)` : ""}`); }
}

const seen = new Set<string>();
for (const [act, c] of [[1, case01], [2, case01act2], [3, case01act3]] as const) for (const loc of Object.values(c.locations)) {
  const name = ROOM[loc.id] ?? loc.id, I = info(name); if (!I) { missing.add(name); continue; }
  for (const h of loc.hotspots) ok(I.spots[h.id], `act ${act} ${loc.id}: no spot for "${h.id}"`);
  for (const x of loc.exits) ok(I.exits[x.id], `act ${act} ${loc.id}: no way out "${x.id}"`);
  for (const n of loc.npcs) { ok(I.people[n.id], `act ${act} ${loc.id}: nobody stands for "${n.id}"`); ok(people.has(BODY[n.id] ?? n.id), `no body for ${n.id}`); }
  if (loc.trail) ok(((I as { trail?: V2[] }).trail?.length ?? 0) >= 6, `${loc.id}: no trail of prints`);
  for (const other of Object.values(c.locations)) for (const x of other.exits) if (x.to === loc.id) ok(I.starts[ROOM[other.id] ?? other.id] ?? I.starts[other.id], `${name}: nowhere to arrive from ${other.id}`);
  if (seen.has(name)) continue; seen.add(name); const f = new Floor(I);
  for (const [k, s] of Object.entries(I.starts)) ok(f.free(s[0], s[1], .28), `${name}: start "${k}" is inside something`);
  for (const [k, s] of Object.entries(I.spots)) reach(name, I, `spot "${k}"`, s.stand);
  for (const [k, s] of Object.entries(I.exits)) reach(name, I, `exit "${k}"`, s.stand);
  for (const [k, p] of Object.entries(I.people)) { ok(f.inside(p.at[0], p.at[1]), `${name}: ${k} stands outside`); reach(name, I, `talking to ${k}`, p.talk ?? p.at, p.talk ? .4 : 1.6); }
  const trail = (I as { trail?: V2[] }).trail; trail?.forEach((t, i) => reach(name, I, `print ${i + 1}`, t, .6));
}

// The heist: every lock, person and tip has its corner, and you can walk there from where the crew stands.
for (const room of job01.rooms) {
  const S = SETS[room.id], I = S && info(S.place); if (!S || !I) { missing.add(S?.place ?? room.id); continue; } const f = new Floor(I);
  // Barred doorways open one after another as the locks are solved; whether they open is the play-through's job.
  const barred = I.blocks.filter((b) => b[5] <= 1.3 && Math.hypot(b[3], b[2]) < 4.5); for (const b of barred) f.unbar(b[0], b[1]);
  const walk = (what: string, to: V2, near = .4) => { const s = I.starts.start, way = f.path(s[0], s[1], to[0], to[1]), end = way?.[way.length - 1]; ok(end && Math.hypot(end[0] - to[0], end[1] - to[1]) < near, `${room.id}: ${what} can't be reached${end ? `, gets to ${end.map((v) => v.toFixed(2))}` : ""}`); };
  for (const [beat, a] of Object.entries(S.at)) { ok(room.beats[+beat], `${room.id}: no beat ${beat}`); const w = I.spots[a.spot] ?? I.exits[a.spot], p = I.people[a.spot]; ok(w || p, `${room.id}: no spot "${a.spot}"`); if (w || p) walk(a.spot, w ? w.stand : (p.talk ?? p.at), w || p.talk ? .4 : 1.6); }
  for (const t of TIPS.filter((q) => q.room === room.id)) { ok(I.spots[t.spot], `${room.id}: no spot for the tip "${t.id}"`); if (I.spots[t.spot]) walk(`tip ${t.id}`, I.spots[t.spot].stand); }
  for (const [, s] of S.from ?? []) ok(I.starts[s], `${room.id}: no start "${s}"`);
  for (const n of ["nani", "bunty"]) { ok(I.people[n], `${room.id}: ${n} has no place`); ok(people.has(n), `no body for ${n}`); }
}

// The mela: one fairground; every station, tip and standing place of the eight stalls can be walked to from every start.
const fair = info("mela");
if (!fair) missing.add("mela");
else {
  const f = new Floor(fair), go = (what: string, spot: string) => { const w = fair.spots[spot], p = fair.people[spot]; ok(w || p, `mela: ${what}: no spot "${spot}"`); if (w) reach("mela", fair, what, w.stand); else if (p) { ok(f.inside(p.at[0], p.at[1]), `mela: ${spot} stands outside`); reach("mela", fair, what, p.talk ?? p.at, p.talk ? .4 : 1.6); } };
  for (const [k, s] of Object.entries(fair.starts)) ok(f.free(s[0], s[1], .28), `mela: start "${k}" is inside something`);
  for (const stall of bench01.stalls) { const S = MELA[stall.id]; ok(S, `mela: no stations for ${stall.id}`); if (!S) continue; for (const [beat, a] of Object.entries(S.at)) { ok(stall.beats[+beat], `mela: ${stall.id} has no beat ${beat}`); go(`${stall.id} beat ${beat}`, a.spot); } const sw = stall.beats.findIndex((b) => b.kind === "switch"); ok(sw < 0 || S.at[sw]?.spot === `sw-${stall.id}`, `mela: ${stall.id}'s switch beat ${sw} isn't at its switch`); for (const [who, mark] of Object.entries(S.cast)) { go(`${who} at ${stall.id}`, mark); ok(people.has(who), `no body for ${who}`); } }
  for (const t of MELA_TIPS) go(`tip ${t.id}`, t.spot);
}

bad.forEach((b) => console.log("  ✗", b));
console.log(`${checks} checks, ${bad.length} wrong${missing.size ? `; not built yet: ${[...missing].join(", ")}` : ""}`);
if (bad.length || missing.size) process.exit(1);
