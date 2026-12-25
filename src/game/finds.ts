// The four baskets: flowers, finds and fish that turn up about the town each
// season for somebody to pick up. Four a season; a whole set earns a prize and
// a small lasting perk, all four sets another. Up to four lie about at once,
// a new one comes every quarter of an hour, and what is left when the season
// turns is gone. Spare ones are asked for by the neighbours (favours.ts). Pure.

import { BUILDINGS, MAP_SIZE, SEASONS, isWay, type BuildingType, type Season } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { roll } from "./fire";
import { landOf, plotOf } from "./land";
import { KEYSTONE_MAX } from "./packet";
import { seasonAt } from "./seasons";
import { advance, analyze, type GameState } from "./sim";
import { perksMood, perksOutputMult, type Perk } from "./story";
import { terrainOf } from "./terrain";

export type FindId =
  | "bluebell" | "primrose" | "eggshell" | "trout"
  | "poppy" | "strawberry" | "shell" | "perch"
  | "toadstool" | "chestnut" | "pumpkin" | "salmon"
  | "snowdrop" | "holly" | "mitten" | "pike";

export const FINDS: Record<FindId, { name: string; one: string; season: Season; fish?: boolean; text: string }> = {
  bluebell: { name: "Bluebells", one: "a bunch of bluebells", season: "spring", text: "They nod even when there is no wind." },
  primrose: { name: "Primroses", one: "a posy of primroses", season: "spring", text: "The first yellow of the year." },
  eggshell: { name: "Robin's eggshell", one: "a robin's eggshell", season: "spring", text: "Half of one, as blue as a plate. The robin has done with it." },
  trout: { name: "Brown trout", one: "a brown trout", season: "spring", fish: true, text: "Spotted like a thrush and twice as clever." },
  poppy: { name: "Poppies", one: "a bunch of poppies", season: "summer", text: "They last a day, and are worth it." },
  strawberry: { name: "Wild strawberries", one: "a leaf of wild strawberries", season: "summer", text: "Small ones. Most never reach the basket." },
  shell: { name: "River shell", one: "a river shell", season: "summer", text: "Hold it to your ear and you hear the miller shouting." },
  perch: { name: "Striped perch", one: "a striped perch", season: "summer", fish: true, text: "It put its back up at once." },
  toadstool: { name: "Red toadstools", one: "a ring of red toadstools", season: "autumn", text: "To look at. Only to look at." },
  chestnut: { name: "Chestnuts", one: "a handful of chestnuts", season: "autumn", text: "One of them is a champion." },
  pumpkin: { name: "Runaway pumpkin", one: "a runaway pumpkin", season: "autumn", text: "It rolled off a cart, and nobody has claimed it." },
  salmon: { name: "River salmon", one: "a river salmon", season: "autumn", fish: true, text: "On its way home, and in no mood to stop." },
  snowdrop: { name: "Snowdrops", one: "a clump of snowdrops", season: "winter", text: "They came up through the ice to see." },
  holly: { name: "Holly", one: "a sprig of holly", season: "winter", text: "With berries, and with opinions." },
  mitten: { name: "Lost mitten", one: "a lost mitten", season: "winter", text: "There is always one. Never two." },
  pike: { name: "Old pike", one: "an old pike", season: "winter", fish: true, text: "Older than the mayor, and with better teeth." },
};
export const FIND_IDS = Object.keys(FINDS) as FindId[];
export const findsOf = (season: Season) => FIND_IDS.filter((f) => FINDS[f].season === season);

/** What a whole basket does for the town, for good. */
export const BASKETS: Record<Season, { name: string; icon: string; perk: Perk; perkText: string }> = {
  spring: { name: "Spring basket", icon: "🌼", perk: { kind: "output", types: ["farm", "orchard", "apiary"], mult: 1.05 }, perkText: "Farms, orchards and bee gardens make 5% more" },
  summer: { name: "Summer basket", icon: "🍓", perk: { kind: "mood", value: 2 }, perkText: "+2 mood" },
  autumn: { name: "Autumn basket", icon: "🌰", perk: { kind: "output", types: ["woodcutter", "bakery"], mult: 1.05 }, perkText: "Woodcutters and bakeries make 5% more" },
  winter: { name: "Winter basket", icon: "🧤", perk: { kind: "output", types: ["fishery", "lodge"], mult: 1.05 }, perkText: "Fisheries and lodges bring in 5% more" },
};
/** Mood for all four baskets. */
export const ALL_BASKETS_MOOD = 3;
/** This many of each of the four makes a gold basket: a purse, once. */
export const GOLD_EACH = 3;

export const FINDS_TOWNHALL = 2;
/** How many lie about at once, and how often a new one turns up. */
export const FINDS_OUT = 4;
export const FIND_EVERY_MS = 15 * 60_000;
/** Coins per Town Hall level: for the first of a kind, for one more, for a full basket and for a gold one. */
export const FIND_COINS = { fresh: 25, again: 8, basket: 150, gold: 400 };

export interface Lying { n: number; id: FindId; x: number; y: number }
export interface Finds {
  /** Lying about now. */
  out: Lying[];
  seq: number;
  next: number;
  /** When the season they belong to began. */
  season: number;
  /** In the basket, to give away; and found in all. */
  have: Partial<Record<FindId, number>>;
  total: Partial<Record<FindId, number>>;
  sets: Season[];
  gold: Season[];
}

export const findsOpen = (s: GameState, th: number) => !s.challenge && th >= FINDS_TOWNHALL;
export const foundEver = (s: GameState, f: FindId) => s.finds?.total[f] ?? 0;
export const foundInAll = (s: GameState) => Object.values(s.finds?.total ?? {}).reduce((n, v) => n + (v ?? 0), 0);

const perks = (s: GameState): Perk[] => (s.finds?.sets ?? []).map((q) => BASKETS[q].perk);
export const findsMult = (s: GameState, type: BuildingType) => (s.finds?.sets.length ? perksOutputMult(perks(s), type) : 1);
export const findsMood = (s: GameState) => perksMood(perks(s)) + ((s.finds?.sets.length ?? 0) >= SEASONS.length ? ALL_BASKETS_MOOD : 0);

const covers = (b: { type: BuildingType; x: number; y: number }, x: number, y: number) => {
  const k = BUILDINGS[b.type].size;
  return x >= b.x && y >= b.y && x < b.x + k && y < b.y + k;
};

/** Where the next one could lie: on the town's own land, near buildings but with nothing standing in front of it. Fish leap close to the bank. */
export function findSpots(s: GameState, fish: boolean): [number, number][] {
  const land = new Set(landOf(s)), terrain = terrainOf(s), { occupancy } = analyze(s, terrain), N = MAP_SIZE;
  const ways = new Set(s.buildings.filter((b) => isWay(b.type)).map((b) => b.id));
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= N || y >= N ? null : terrain[y * N + x]);
  const clear = (x: number, y: number) => { const t = at(x, y), id = t ? occupancy[y * N + x] : 0; return !!t && t !== "forest" && t !== "rock" && (!id || ways.has(id)); };
  const out: [number, number][] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (occupancy[y * N + x] || at(x, y) !== (fish ? "water" : "grass")) continue;
    if (fish ? ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b) === "grass" && land.has(plotOf(x + a, y + b))) : !land.has(plotOf(x, y))) continue;
    // Whatever stands on the next two tiles towards the viewer would hide it.
    if (![[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2]].every(([a, b]) => clear(x + a, y + b))) continue;
    if (s.finds?.out.some((o) => Math.abs(o.x - x) + Math.abs(o.y - y) < 5)) continue;
    let near = false;
    for (let b = -5; b <= 5 && !near; b++) for (let a = -5; a <= 5 && !near; a++) if (at(x + a, y + b) && occupancy[(y + b) * N + x + a]) near = true;
    if (near) out.push([x, y]);
  }
  return out;
}

function lay(s: GameState, season: Season) {
  const f = s.finds!, n = f.seq++, r = (k: number) => roll(s.seed, n, 700 + k);
  const lying = new Set(f.out.map((o) => o.id)), all = findsOf(season);
  const missing = all.filter((x) => !f.total[x] && !lying.has(x)), few = all.filter((x) => !lying.has(x));
  const from = missing.length && r(0) < 0.6 ? missing : few.length ? few : all;
  let id = from[Math.floor(r(1) * from.length)], spots = findSpots(s, !!FINDS[id].fish);
  if (!spots.length && FINDS[id].fish) { id = all[Math.floor(r(2) * 3)]; spots = findSpots(s, false); }
  if (!spots.length) return;
  const [x, y] = spots[Math.floor(r(3) * spots.length)];
  f.out.push({ n, id, x, y });
}

/** Clear away what the season or a new building took, and lay out what is due. Called at the end of advance(). Mutates `s`. */
export function resolveFinds(s: GameState, now: number) {
  const th = s.buildings.find((b) => b.type === "townhall")?.level ?? 0;
  if (!findsOpen(s, th)) return;
  const { season, startsAt } = seasonAt(s, now);
  const f = (s.finds ??= { out: [], seq: 0, next: now - (FINDS_OUT - 1) * FIND_EVERY_MS, season: startsAt, have: {}, total: {}, sets: [], gold: [] });
  if (f.season !== startsAt) { f.season = startsAt; f.out = []; f.next = Math.max(startsAt, now - (FINDS_OUT - 1) * FIND_EVERY_MS); }
  if (f.out.length) f.out = f.out.filter((o) => !s.buildings.some((b) => covers(b, o.x, o.y)));
  for (let k = 0; k < FINDS_OUT && f.out.length < FINDS_OUT && f.next <= now; k++) { lay(s, season); f.next += FIND_EVERY_MS; }
  // The clock waits while everything there is room for lies about.
  if (f.next < now) f.next = now;
}

export interface Picked { find: FindId; fresh: boolean; coins: number; basket?: Season; gold?: Season; keystone?: boolean }
export function pickFind(state: GameState, n: number, now: number): Result & { picked?: Picked } {
  const s = advance(state, now), lying = s.finds?.out.find((o) => o.n === n);
  if (!lying) return { ok: false, error: "It is not there any more" };
  const next = structuredClone(s), f = next.finds!, th = analyze(s).townhallLevel, { id } = lying, season = FINDS[id].season;
  if (f.out.length >= FINDS_OUT) f.next = Math.max(f.next, now + FIND_EVERY_MS);
  f.out = f.out.filter((o) => o.n !== n);
  f.have[id] = (f.have[id] ?? 0) + 1;
  const fresh = !f.total[id], picked: Picked = { find: id, fresh, coins: (fresh ? FIND_COINS.fresh : FIND_COINS.again) * th };
  f.total[id] = (f.total[id] ?? 0) + 1;
  if (!f.sets.includes(season) && findsOf(season).every((x) => f.total[x])) {
    f.sets.push(season);
    picked.basket = season;
    picked.coins += FIND_COINS.basket * th;
    if ((next.keystones ?? 0) < KEYSTONE_MAX) { next.keystones = (next.keystones ?? 0) + 1; picked.keystone = true; }
    chronicle(next, now, `The ${BASKETS[season].name.toLowerCase()} is full: ${findsOf(season).map((x) => FINDS[x].name.toLowerCase()).join(", ")}.${f.sets.length === SEASONS.length ? " All four baskets stand in the hall, and people bring their children to see them." : ""}`);
  } else if (!f.gold.includes(season) && findsOf(season).every((x) => (f.total[x] ?? 0) >= GOLD_EACH)) {
    f.gold.push(season);
    picked.gold = season;
    picked.coins += FIND_COINS.gold * th;
    chronicle(next, now, `The ${BASKETS[season].name.toLowerCase()} was tied with a gold ribbon.`);
  }
  next.resources.coins += picked.coins;
  return { ok: true, state: next, picked };
}
