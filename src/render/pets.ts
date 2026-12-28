// The strays and the pets that families have taken in (game/pets.ts). A pet
// walks in the footsteps of somebody of its own house, sits down when they
// stop, and keeps to the street outside its home while they are all indoors.

import { BREEDS, BUILDINGS, isWay, MAP_SIZE, personOf, petHome, type Analysis, type GameState, type Who } from "@/game";
import { emojiBubble } from "./buildings";
import { animal, isStroked, outing, petSpot, seePet, stroll } from "./critters";
import { P, hash, type Ctx } from "./draw";
import { figures, sameWho } from "./folk";
import { drawSpriteAt } from "./sprites";

type Obj = { depth: number; draw: () => void };
/** How far behind its person a pet keeps, in tiles, and how far apart the footsteps are. */
const BEHIND = 0.62, STEP = 0.06;
type Trail = { who: Who; steps: [number, number][]; dx: number; dy: number; still: number };
const trails = new Map<number, Trail>();
let owners: { key: GameState["buildings"]; kept: number; at: number; who: (Who | null)[] } | null = null;

/** Somebody of each pet's house who is out of doors. Looked up now and then, and at once when the one it had goes in. */
function ownersOf(s: GameState, a: Analysis, now: number, t: number, out: { who: Who }[]): (Who | null)[] {
  const kept = s.pets!.kept, had = owners?.key === s.buildings && owners.kept === kept.length ? owners : null;
  const lost = !had || had.who.some((w) => (w ? !out.some((f) => sameWho(f.who, w)) : t - had.at > 5000));
  if (had && (!lost || t - had.at < 1000)) return had.who;
  const taken: Who[] = [];
  const who = kept.map((p, i) => {
    const old = had?.who[i];
    if (old && out.some((f) => sameWho(f.who, old))) { taken.push(old); return old; }
    const home = petHome(s, p)?.id, f = out.find((x) => !taken.some((w) => sameWho(w, x.who)) && personOf(s, a, x.who, now)?.home?.id === home);
    if (f) taken.push(f.who);
    return f?.who ?? null;
  });
  owners = { key: s.buildings, kept: kept.length, at: t, who };
  return who;
}

/** A pet's place behind its person: on the way they came, never across a corner or through a wall. */
export function heel(tr: Trail, x: number, y: number, t: number): { x: number; y: number; dx: number; dy: number; sits: boolean } {
  const last = tr.steps.at(-1);
  if (!last || Math.hypot(x - last[0], y - last[1]) > 1.5) { tr.steps = [[x + 0.3, y + 0.3], [x, y]]; tr.still = t; }
  else if (Math.hypot(x - last[0], y - last[1]) >= STEP) { tr.steps.push([x, y]); tr.still = t; }
  let far = 0, k = tr.steps.length - 1;
  while (k > 0 && far < BEHIND) { far += Math.hypot(tr.steps[k][0] - tr.steps[k - 1][0], tr.steps[k][1] - tr.steps[k - 1][1]); k--; }
  tr.steps.splice(0, Math.max(0, k - 2));
  const at = tr.steps[Math.min(k, 2, tr.steps.length - 1)], next = tr.steps[Math.min(tr.steps.indexOf(at) + 3, tr.steps.length - 1)], dx = next[0] - at[0], dy = next[1] - at[1];
  if (Math.abs(dx) + Math.abs(dy) > 0.02) { const along = Math.abs(dx) > Math.abs(dy); tr.dx = along ? Math.sign(dx) : 0; tr.dy = along ? 0 : Math.sign(dy); }
  return { x: at[0], y: at[1], dx: tr.dx, dy: tr.dy, sits: t - tr.still > 700 };
}

/** The street outside a building, for a stray to sit in or a pet to stroll in. */
let streets: { key: GameState["buildings"]; of: Map<number, [number, number][]> } | null = null;
function streetBy(s: GameState, a: Analysis, id: number): [number, number][] | null {
  if (streets?.key !== s.buildings) streets = { key: s.buildings, of: new Map() };
  const had = streets.of.get(id), b = s.buildings.find((x) => x.id === id);
  if (had) return had.length > 1 ? had : null;
  let path: [number, number][] = [];
  if (b) {
    const roads = new Set(s.buildings.filter((o) => isWay(o.type) && o.level > 0).map((o) => o.id)), n = BUILDINGS[b.type].size;
    const isRoad = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && roads.has(a.occupancy[y * MAP_SIZE + x]);
    // In front of it first, where it can be seen.
    const beside: [number, number][] = [];
    for (let y = b.y + n; y >= b.y - 1; y--) for (let x = b.x + n; x >= b.x - 1; x--) if (isRoad(x, y)) beside.push([x, y]);
    beside.sort((p, q) => q[0] + q[1] - p[0] - p[1]);
    path = beside.map(([x, y]) => stroll(x, y, id, isRoad)).find((p) => p.length > 1) ?? [];
  }
  streets.of.set(id, path);
  return path.length > 1 ? path : null;
}

/** Two pets sitting nearer than this, in tiles, have bubbles that run together. */
const APART = 1.9;
/**
 * Where the pets that have found something sit, no two in one place, however many homes share a street. Each keeps
 * the seat it had while it waits: if one moved up when another left, it would look as if nothing had been taken.
 */
export function seats(waiting: { id: string; street: [number, number][] }[], had: Map<string, { street: [number, number][]; at: number }>, stray?: [number, number], hidden: (x: number, y: number) => boolean = () => false): Map<string, { street: [number, number][]; at: number }> {
  const out = new Map<string, { street: [number, number][]; at: number }>(), taken: [number, number][] = stray ? [stray] : [];
  for (const w of waiting) {
    const old = had.get(w.id);
    if (old?.street === w.street) { out.set(w.id, old); taken.push(petSpot(w.street, old.at)); }
  }
  for (const w of waiting) if (!out.has(w.id)) {
    let best = 0, room = -9;
    // The nearest seat to its door in plain view and with room round it, or else the best there is.
    for (let at = 0; at <= w.street.length - 1 && room < APART; at += 0.5) {
      const [x, y] = petSpot(w.street, at), near = Math.min(APART, ...taken.map(([p, q]) => Math.hypot(p - x, q - y))) - (hidden(x, y) ? 1.2 : 0);
      if (near > room + 0.01) { room = near; best = at; }
    }
    out.set(w.id, { street: w.street, at: best });
    taken.push(petSpot(w.street, best));
  }
  return out;
}
let sat = new Map<string, { street: [number, number][]; at: number }>();

export function petDraws(ctx: Ctx, s: GameState, a: Analysis, now: number, t: number, sun: number, visible: (x: number, y: number) => boolean): Obj[] {
  const p = s.pets, out: Obj[] = [];
  if (!p) return out;
  const put = (o: { key: string; cat: boolean; x: number; y: number; dx: number; dy: number; sits: boolean; bubble?: string; name: string; coat: string; stray?: boolean; kept?: number; home: number }) => {
    const [px, py] = P(o.x, o.y);
    if (!visible(px, py)) return;
    seePet({ home: o.home, name: o.name, coat: o.coat, cat: o.cat, stray: o.stray, kept: o.kept, wants: !!o.bubble, px, py, x: o.x, y: o.y });
    const pose = o.sits ? "s" : Math.floor(t / (o.cat ? 210 : 175)) % 2 ? "a" : "b", loved = isStroked(o.home, t);
    // A farm is drawn as one thing, at its middle: whoever walks in it comes just after.
    const id = a.occupancy[Math.floor(o.y) * MAP_SIZE + Math.floor(o.x)], on = id ? s.buildings.find((b) => b.id === id) : undefined;
    const depth = on && !isWay(on.type) ? Math.max(o.x + o.y, on.x + on.y + BUILDINGS[on.type].size) + 0.02 : o.x + o.y + 0.03;
    out.push({ depth, draw: () => {
      animal(ctx, `${o.key}_${pose}`, o.x, o.y, o.dx, o.dy, o.cat ? 5 : 6.5);
      if (loved && !o.bubble) emojiBubble(ctx, P(o.x, o.y, 26), "❤️", t, "#f472b6");
    } });
    // What it wants shows over whatever stands in front, since a tap there counts.
    if (o.bubble) out.push({ depth: 1e4 + depth, draw: () => emojiBubble(ctx, P(o.x, o.y, 26), loved ? "❤️" : o.bubble!, t, loved ? "#f472b6" : "#fbbf24") });
  };
  const x = p.stray, by = x && streetBy(s, a, x.at);
  if (x && by) {
    const [px, py] = petSpot(by, 0), b = BREEDS[x.breed];
    put({ key: x.breed, cat: b.cat, x: px, y: py, dx: by[1][0] - by[0][0], dy: by[1][1] - by[0][1], sits: true, bubble: x.fed ? "🏠" : b.cat ? "🐟" : "🍞", name: "", coat: b.name, stray: true, home: -1 });
  }
  if (!p.kept.length) { trails.clear(); return out; }
  const people = figures(), who = ownersOf(s, a, now, t, people), idOf = (k: (typeof p.kept)[number]) => `${k.since}:${k.name}`;
  sat = seats(p.kept.flatMap((k) => {
    const home = k.find !== undefined && petHome(s, k), street = home && streetBy(s, a, home.id);
    return street ? [{ id: idOf(k), street }] : [];
  }), sat, by ? petSpot(by, 0) : undefined, (x, y) => [1, 2].some((k) => {
    // Something tall stands between this place and the eye.
    const id = a.occupancy[Math.min(MAP_SIZE - 1, Math.floor(y) + k) * MAP_SIZE + Math.min(MAP_SIZE - 1, Math.floor(x) + k)], b = id ? s.buildings.find((o) => o.id === id) : undefined;
    return !!b && !isWay(b.type);
  }));
  p.kept.forEach((k, i) => {
    const b = BREEDS[k.breed], home = petHome(s, k), base = { key: k.breed, cat: b.cat, name: k.name, coat: b.name, kept: i, home: home?.id ?? -2 - i };
    const street = home && streetBy(s, a, home.id);
    if (k.find !== undefined && street) {
      // It sits by the hole until somebody comes to look.
      const { at } = sat.get(idOf(k))!, n = Math.min(street.length - 2, Math.floor(at)), [hx, hy] = petSpot(street, at), dx = street[n + 1][0] - street[n][0], dy = street[n + 1][1] - street[n][1];
      if (visible(...P(hx, hy))) out.push({ depth: hx + hy - 0.02, draw: () => { const [px, py] = P(hx + dx * 0.32, hy + dy * 0.32); drawSpriteAt(ctx, "game_dig", px, py, 0.8); } });
      return put({ ...base, x: hx, y: hy, dx, dy, sits: true, bubble: "🦴" });
    }
    const f = who[i] && people.find((o) => sameWho(o.who, who[i]!));
    if (f) {
      let tr = trails.get(i);
      if (!tr || !sameWho(tr.who, f.who)) trails.set(i, (tr = { who: f.who, steps: [], dx: 1, dy: 0, still: t }));
      return put({ ...base, ...heel(tr, f.x, f.y, t) });
    }
    trails.delete(i);
    if (!street || (sun < 0.05 && !b.cat)) return;
    const len = street.length - 1, o = outing(len, b.cat ? 0.5 : 0.7, b.cat ? 14 : 8, t / 1000 + hash(k.home, i) * 90), n = Math.min(len - 1, Math.floor(o.at)), [px, py] = petSpot(street, o.at);
    put({ ...base, x: px, y: py, dx: (street[n + 1][0] - street[n][0]) * o.way, dy: (street[n + 1][1] - street[n][1]) * o.way, sits: o.resting });
  });
  return out;
}
