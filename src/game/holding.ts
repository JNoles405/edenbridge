// The second settlement as a place: its own small island, by the sea or in the
// mountains, built tile by tile with buildings the town does not have. Nothing
// here is a second economy: everything is paid from the town's stores, and what
// the place makes rides home on the wagon the settlement sends anyway
// (colony.ts). Homes make room for more people, a garden helps the larder, a
// green lifts their mood, a watch-post puts more of them in arms.
// The layout lives on the colony, so an old save simply has none yet.
// Pure: time comes in as `now`.

import { chronicle } from "./chronicle";
import { COLONY_TIERS, COLONY_TOP, colonyBlocker, colonyCap, type Colony } from "./colony";
import { canAfford, pay, type Result } from "./commands";
import { BUILDINGS, MAP_SIZE, type BuildingType, type ResourceBag, type Terrain } from "./config";
import { PLOT, PLOTS } from "./land";
import { ROAD_CUT, roadCostOn } from "./roadcost";
import { seasonEpoch } from "./seasons";
import { advance, analyze, type Building, type GameState } from "./sim";
import { CENTER, generateTerrain, terrainAt } from "./terrain";

export type HoldingSite = "coast" | "mountain";
export const HOLDING_SITES: Record<HoldingSite, { icon: string; name: string; text: string }> = {
  coast: { icon: "🌊", name: "By the sea", text: "A sandy bay. Jetties for fish, pans for salt, and a kiln that turns sand into glass." },
  mountain: { icon: "🏔️", name: "In the mountains", text: "A high meadow under the crags. Goats for cheese, iron in the rock, and an inn on the pass." },
};
export type HoldingType = "vcottage" | "vgarden" | "vgreen" | "vlookout" | "vjetty" | "vsalt" | "vkiln" | "vboats" | "vgoats" | "vadit" | "vinn" | "vmules";
export interface HoldingDef {
  /** Only on this kind of land. */
  site?: HoldingSite;
  cost: ResourceBag;
  minutes: number;
  /** What each level adds to every wagon. */
  makes?: ResourceBag;
  /** People each level keeps busy. */
  hands?: number;
  /** Room for people, bread for the larder every round, goodwill, people in arms, and how much more every wagon carries: each a level. */
  folk?: number;
  bread?: number;
  mood?: number;
  arms?: number;
  haul?: number;
  limit?: number;
  /** Where it does best, in words; the numbers are in holdingFit(). */
  best?: string;
}
export const HOLDINGS: Record<HoldingType, HoldingDef> = {
  vcottage: { cost: { coins: 400, planks: 60, stone: 30 }, minutes: 10, folk: 12, best: "near the village green: room for a quarter more" },
  vgarden: { cost: { coins: 250, planks: 30 }, minutes: 8, bread: 8, hands: 3 },
  vgreen: { cost: { coins: 600, planks: 40, stone: 40 }, minutes: 15, mood: 8, limit: 1, best: "in the middle of the homes" },
  vlookout: { cost: { coins: 500, planks: 50, stone: 80 }, minutes: 15, arms: 6, limit: 3 },
  vjetty: { site: "coast", cost: { coins: 450, planks: 90 }, minutes: 12, makes: { fish: 45 }, hands: 6, best: "well apart from other jetties" },
  vsalt: { site: "coast", cost: { coins: 700, planks: 40, stone: 60 }, minutes: 20, makes: { coins: 260 }, hands: 8, best: "within two tiles of the sea" },
  vkiln: { site: "coast", cost: { coins: 900, planks: 50, stone: 120, tools: 5 }, minutes: 30, makes: { glass: 9 }, hands: 8, limit: 2 },
  vboats: { site: "coast", cost: { coins: 900, planks: 140, tools: 5 }, minutes: 30, haul: 0.1, hands: 4, limit: 1 },
  vgoats: { site: "mountain", cost: { coins: 450, planks: 70 }, minutes: 12, makes: { cheese: 14 }, hands: 6, best: "with open grass around it" },
  vadit: { site: "mountain", cost: { coins: 900, planks: 80, stone: 60, tools: 5 }, minutes: 30, makes: { iron: 18 }, hands: 9, limit: 3, best: "right beside rock" },
  vinn: { site: "mountain", cost: { coins: 700, planks: 90, stone: 60 }, minutes: 20, makes: { coins: 240 }, hands: 6, limit: 2 },
  vmules: { site: "mountain", cost: { coins: 900, planks: 100, tools: 5 }, minutes: 30, haul: 0.1, hands: 4, limit: 1 },
};
/** The order they are offered in, and the order the steward suggests them. */
export const HOLDING_ORDER = Object.keys(HOLDINGS) as HoldingType[];
export const holdingTypes = (site: HoldingSite) => HOLDING_ORDER.filter((k) => !HOLDINGS[k].site || HOLDINGS[k].site === site);
export const isHolding = (t: string): t is HoldingType => Object.hasOwn(HOLDINGS, t);

/** Buildings that fit at each size (paths and the meeting house aside). */
export const HOLDING_ROOM: Record<number, number> = { 1: 8, 2: 14, 3: 22 };
/** The plots that belong to it at each size: first and last column, then row. */
const REACH: Record<number, [number, number, number, number]> = { 1: [2, 5, 2, 5], 2: [2, 6, 2, 6], 3: [1, 6, 1, 6] };
export const HOLDING_TOP = 3;
export const HOLDING_BACK = 0.5;

export interface Holding { site: HoldingSite; buildings: Building[]; nextId: number }

const HALL = 1;
function firstLayout(): Pick<Holding, "buildings" | "nextId"> {
  const buildings: Building[] = [{ id: HALL, type: "townhall", level: 1, x: CENTER, y: CENTER }];
  let id = 2;
  for (let i = -1; i <= 3; i++)
    for (const [x, y] of [[CENTER + i, CENTER - 1], [CENTER + i, CENTER + 3], [CENTER - 1, CENTER + i], [CENTER + 3, CENTER + i]])
      if (!buildings.some((b) => b.x === x && b.y === y)) buildings.push({ id: id++, type: "road", level: 1, x, y });
  return { buildings, nextId: id };
}

/** Its island has a shape of its own, always the same for this town. */
export const holdingSeed = (s: Pick<GameState, "seed">) => (s.seed ^ 0x2c0a57) >>> 0;
export const holdingTerrain = (s: Pick<GameState, "seed">, h: Pick<Holding, "site">) => generateTerrain(holdingSeed(s), h.site);

/** The settlement as a town of its own, for the renderer and the path finding. Null before a site is chosen. */
export function holdingView(s: GameState): GameState | null {
  const c = s.colony, h = c?.town;
  if (!c || !h) return null;
  const [x0, x1, y0, y1] = REACH[c.tier] ?? REACH[1], land: number[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) land.push(y * PLOTS + x);
  return {
    version: 1, seed: holdingSeed(s), time: s.time, resources: s.resources, nextId: h.nextId, seasonEpoch: seasonEpoch(s), island: h.site, land, contentment: 60, name: c.name,
    // Their meeting house stands where a town has its hall, so roads, walkers and lamps know the middle.
    buildings: h.buildings.map((b) => (b.id === HALL ? { ...b, level: 1, look: `vhall_${c.tier}` } : b)),
  };
}

const seen = new WeakMap<Building[], Set<number>>();
/** Buildings a path joins to the meeting house. */
export function holdingJoined(s: GameState): Set<number> {
  const h = s.colony?.town, v = h && holdingView(s);
  if (!h || !v) return new Set();
  const hit = seen.get(h.buildings);
  if (hit) return hit;
  const reports = analyze(v).reports, out = new Set(h.buildings.filter((b) => reports.get(b.id)?.connected).map((b) => b.id));
  seen.set(h.buildings, out);
  return out;
}

const gapTo = (a: { type: BuildingType; x: number; y: number }, b: { type: BuildingType; x: number; y: number }) => {
  const m = BUILDINGS[a.type].size, n = BUILDINGS[b.type].size;
  return Math.max(b.x - (a.x + m), a.x - (b.x + n), b.y - (a.y + m), a.y - (b.y + n)) + 1;
};
/** What a building makes of where it stands: 1 is plain. */
export function holdingFit(s: GameState, type: HoldingType, x: number, y: number, id = 0): number {
  const h = s.colony?.town;
  if (!h) return 1;
  const me = { type, x, y }, others = h.buildings.filter((b) => b.id !== id), n = BUILDINGS[type].size;
  if (type === "vcottage") return others.some((b) => b.type === "vgreen" && b.level >= 1 && gapTo(me, b) <= 4) ? 1.25 : 1;
  if (type === "vjetty") return Math.max(0.4, 1 - 0.2 * others.filter((b) => b.type === "vjetty" && gapTo(me, b) <= 4).length);
  if (type !== "vgoats" && type !== "vadit") return 1;
  const land = holdingTerrain(s, h), want: Terrain = type === "vadit" ? "rock" : "grass";
  let k = 0;
  for (let ty = y - 2; ty < y + n + 2; ty++) for (let tx = x - 2; tx < x + n + 2; tx++) {
    if (terrainAt(land, tx, ty) !== want || (tx >= x && ty >= y && tx < x + n && ty < y + n)) continue;
    if (want === "grass" && others.some((b) => b.type !== "road" && tx >= b.x && ty >= b.y && tx < b.x + BUILDINGS[b.type].size && ty < b.y + BUILDINGS[b.type].size)) continue;
    k++;
  }
  return 1 + Math.min(0.5, want === "rock" ? 0.1 * k : 0.02 * k);
}

export interface HoldingSum { folk: number; bread: number; mood: number; arms: number; haul: number; makes: ResourceBag; hands: number; used: number; room: number }
/** What all its joined, finished buildings come to. Hands are counted but not yet set against the people. */
export function holdingSum(s: GameState): HoldingSum {
  const c = s.colony, h = c?.town, out: HoldingSum = { folk: 0, bread: 0, mood: 0, arms: 0, haul: 0, makes: {}, hands: 0, used: 0, room: HOLDING_ROOM[c?.tier ?? 1] };
  if (!h) return out;
  const joined = holdingJoined(s);
  for (const b of h.buildings) {
    if (!isHolding(b.type)) continue;
    out.used++;
    if (b.level < 1 || !joined.has(b.id)) continue;
    const d = HOLDINGS[b.type], fit = holdingFit(s, b.type, b.x, b.y, b.id);
    out.folk += Math.round((d.folk ?? 0) * b.level * fit);
    out.bread += (d.bread ?? 0) * b.level;
    out.mood += (d.mood ?? 0) * b.level;
    out.arms += (d.arms ?? 0) * b.level;
    out.haul += (d.haul ?? 0) * b.level;
    out.hands += (d.hands ?? 0) * b.level;
    for (const [r, v] of Object.entries(d.makes ?? {}) as [keyof ResourceBag, number][]) out.makes[r] = (out.makes[r] ?? 0) + v * b.level * fit;
  }
  return out;
}
/** The share of its people who can work in the buildings; the rest mind their own trade. */
export const HOLDING_ABLE = 0.6;
export const holdingStaffed = (c: Pick<Colony, "folk">, sum: Pick<HoldingSum, "hands">) => (sum.hands ? Math.min(1, (c.folk * HOLDING_ABLE) / sum.hands) : 1);

export const holdingCost = (type: HoldingType, level: number): ResourceBag =>
  Object.fromEntries(Object.entries(HOLDINGS[type].cost).map(([r, v]) => [r, Math.round((v as number) * [1, 1.8, 3][level - 1])])) as ResourceBag;
export const holdingMs = (type: HoldingType, level: number) => HOLDINGS[type].minutes * 60_000 * level;
/** One crew, and a second once it is a town. */
export const holdingCrews = (c: Pick<Colony, "tier">) => (c.tier >= COLONY_TOP ? 2 : 1);
const busy = (h: Holding) => h.buildings.filter((b) => b.construction).length;

/** Why it cannot stand there, or null (what it costs is the command's to check). */
export function holdingBlocker(s: GameState, type: HoldingType | "road", x: number, y: number, id = 0): string | null {
  const c = s.colony, h = c?.town;
  if (!c || !h) return "Choose where they settled first";
  if (!Number.isInteger(x) || !Number.isInteger(y)) return "Out of bounds";
  const land = holdingTerrain(s, h), n = BUILDINGS[type].size, [x0, x1, y0, y1] = REACH[c.tier] ?? REACH[1];
  if (type !== "road") {
    const d = HOLDINGS[type];
    if (d.site && d.site !== h.site) return "Not on this land";
    if (!id && d.limit && h.buildings.filter((b) => b.type === type).length >= d.limit) return `They have ${d.limit > 1 ? `the ${d.limit}` : "the one"} they need`;
    if (!id && h.buildings.filter((b) => isHolding(b.type)).length >= HOLDING_ROOM[c.tier]) return c.tier < COLONY_TOP ? `No room for more until it is a ${COLONY_TIERS[c.tier + 1].name.toLowerCase()}` : "There is no room for more";
  }
  let shore = false, front = false;
  const near = type === "vsalt" ? 2 : 1;
  for (let ty = y - near; ty < y + n + near; ty++) for (let tx = x - near; tx < x + n + near; tx++) {
    const t = terrainAt(land, tx, ty);
    if (t === "water") { shore = true; if (tx === x + n && ty >= y && ty < y + n) front = true; }
    if (tx < x || ty < y || tx >= x + n || ty >= y + n) continue;
    if (tx < 0 || ty < 0 || tx >= MAP_SIZE || ty >= MAP_SIZE) return "Out of bounds";
    const px = Math.floor(tx / PLOT), py = Math.floor(ty / PLOT);
    if (px < x0 || px > x1 || py < y0 || py > y1) return c.tier < COLONY_TOP ? "Too far out: they clear more land as they grow" : "Too far out";
    if (t !== "grass" && !(type === "road" && ROAD_CUT[t!])) return `Blocked by ${t}`;
    if (h.buildings.some((b) => b.id !== id && tx >= b.x && ty >= b.y && tx < b.x + BUILDINGS[b.type].size && ty < b.y + BUILDINGS[b.type].size)) return "Something stands there";
  }
  if ((type === "vjetty" || type === "vboats") && !front) return "Must stand on the shore, with the sea at its front right";
  if (type === "vsalt" && !shore) return "Too far from the sea: two tiles at most";
  return null;
}

/** A good spot for it: beside a path if there is one, where it does best, and close in. */
export function holdingSpot(s: GameState, type: HoldingType): { x: number; y: number } | null {
  const h = s.colony?.town;
  if (!h) return null;
  const joined = holdingJoined(s), paths = new Set(h.buildings.filter((b) => b.type === "road" && (joined.has(b.id) || b.id < 20)).map((b) => b.y * MAP_SIZE + b.x)), n = BUILDINGS[type].size;
  let best: { x: number; y: number } | null = null, top = -Infinity;
  for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) {
    if (holdingBlocker(s, type, x, y)) continue;
    let road = false;
    for (let i = 0; i < n; i++) if ([[x + i, y - 1], [x + i, y + n], [x - 1, y + i], [x + n, y + i]].some(([a, b]) => paths.has(b * MAP_SIZE + a))) road = true;
    const far = Math.max(Math.abs(x + n / 2 - CENTER - 1.5), Math.abs(y + n / 2 - CENTER - 1.5));
    const score = (road ? 3 : 0) + holdingFit(s, type, x, y) * 14 - far * 0.6;
    if (score > top) { top = score; best = { x, y }; }
  }
  return best;
}

/** The shortest path from a building to the paths already joined up, or null when it is joined or cannot be. */
export function holdingLane(s: GameState, id: number): { x: number; y: number }[] | null {
  const h = s.colony?.town, me = h?.buildings.find((b) => b.id === id);
  if (!h || !me || !isHolding(me.type) || holdingJoined(s).has(id)) return null;
  const at = (x: number, y: number) => y * MAP_SIZE + x, from = new Map<number, number>(), queue: number[] = [], roads = new Set(h.buildings.filter((b) => b.type === "road").map((b) => at(b.x, b.y)));
  const goal = new Set(h.buildings.filter((b) => b.type === "road" && joinedRoad(h, b)).map((b) => at(b.x, b.y))), n = BUILDINGS[me.type].size;
  const step = (x: number, y: number, prev: number) => {
    const i = at(x, y);
    if (from.has(i) || (!roads.has(i) && holdingBlocker(s, "road", x, y))) return;
    from.set(i, prev);
    queue.push(i);
  };
  for (let i = 0; i < n; i++) for (const [x, y] of [[me.x + i, me.y - 1], [me.x + i, me.y + n], [me.x - 1, me.y + i], [me.x + n, me.y + i]]) step(x, y, -1);
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k], x = i % MAP_SIZE, y = Math.floor(i / MAP_SIZE);
    if (goal.has(i)) {
      const lane: { x: number; y: number }[] = [];
      for (let j = i; j >= 0; j = from.get(j)!) if (!roads.has(j)) lane.push({ x: j % MAP_SIZE, y: Math.floor(j / MAP_SIZE) });
      return lane;
    }
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) step(a, b, i);
  }
  return null;
}
/** Is this path joined to the ring round the meeting house? */
function joinedRoad(h: Holding, road: Building) {
  let net = nets.get(h.buildings);
  if (!net) {
    net = new Set();
    const roads = new Map(h.buildings.filter((b) => b.type === "road").map((b) => [b.y * MAP_SIZE + b.x, b] as const)), queue = [...roads.values()].filter((b) => b.x >= CENTER - 1 && b.x <= CENTER + 3 && b.y >= CENTER - 1 && b.y <= CENTER + 3);
    for (const b of queue) net.add(b.id);
    for (let k = 0; k < queue.length; k++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = roads.get((queue[k].y + b) * MAP_SIZE + queue[k].x + a);
      if (next && !net.has(next.id)) { net.add(next.id); queue.push(next); }
    }
    nets.set(h.buildings, net);
  }
  return net.has(road.id);
}
const nets = new WeakMap<Building[], Set<number>>();

export type HoldingStep =
  | { do: "wait"; text: string }
  | { do: "lane"; id: number; type: HoldingType; text: string }
  | { do: "build"; type: HoldingType; text: string }
  | { do: "raise"; id: number; type: HoldingType; text: string }
  | { do: "supply"; text: string }
  | { do: "grow"; text: string }
  | { do: "done"; text: string };
/** The one thing most worth doing there now, in words that say how. */
export function holdingNext(s: GameState, townhall: number): HoldingStep | null {
  const c = s.colony, h = c?.town;
  if (!c || !h) return null;
  const joined = holdingJoined(s), cut = h.buildings.find((b) => isHolding(b.type) && !joined.has(b.id)), name = (t: BuildingType) => BUILDINGS[t].name.toLowerCase();
  if (cut) return { do: "lane", id: cut.id, type: cut.type as HoldingType, text: `The ${name(cut.type)} has no path to the meeting house, so it does nothing. Lay one.` };
  if (c.larder < Math.ceil(c.folk / 4)) return { do: "supply", text: `${c.name} has no bread for its next meal. Send some.` };
  if (busy(h) >= holdingCrews(c)) return { do: "wait", text: "The builders are at work." };
  const sum = holdingSum(s), many = (t: HoldingType) => h.buildings.filter((b) => b.type === t).length;
  if (sum.used < sum.room) {
    // Short of hands with every bed taken: homes come first.
    const homes: HoldingType[] = holdingStaffed(c, sum) < 1 && c.folk >= colonyCap(s, c) * 0.9 && many("vcottage") < 6 && holdingSpot(s, "vcottage") ? ["vcottage"] : [];
    const want = homes[0] ?? [...holdingTypes(h.site).filter((t) => !many(t)), ...(["vcottage", "vjetty", "vsalt", "vgoats", "vadit", "vinn", "vkiln", "vcottage", "vgarden", "vlookout"] as HoldingType[]).filter((t) => holdingTypes(h.site).includes(t) && many(t) < (HOLDINGS[t].limit ?? 5))]
      .sort((a, b) => many(a) - many(b)).find((t) => holdingSpot(s, t));
    if (want) return { do: "build", type: want, text: `Build ${/^[aeiou]/.test(name(want)) ? "an" : "a"} ${name(want)}: ${WHY[want]}.` };
  }
  if (c.tier < COLONY_TOP && !colonyBlocker(s, townhall)) return { do: "grow", text: `It is full of people. Make it a ${COLONY_TIERS[c.tier + 1].name.toLowerCase()}, with more land and room for more buildings.` };
  const low = h.buildings.filter((b) => isHolding(b.type) && !b.construction && b.level < Math.min(HOLDING_TOP, c.tier)).sort((a, b) => a.level - b.level)[0];
  if (low) return { do: "raise", id: low.id, type: low.type as HoldingType, text: `Raise the ${name(low.type)} to level ${low.level + 1}.` };
  if (busy(h)) return { do: "wait", text: "The builders are at work." };
  return { do: "done", text: c.tier < COLONY_TOP ? `All is built. It can grow when ${colonyBlocker(s, townhall)?.replace(/^First it must fill up/, "it is full").replace(/^Needs/, "the town has") ?? "it is full"}.` : "All is built, and the wagons go home full." };
}
const WHY: Record<HoldingType, string> = {
  vcottage: "room for a dozen more people", vgarden: "less bread to send", vgreen: "they think better of the town", vlookout: "more of them will fight off bandits",
  vjetty: "fish on every wagon", vsalt: "salt sells for coins", vkiln: "glass from the sand", vboats: "every load goes home a tenth bigger",
  vgoats: "cheese on every wagon", vadit: "iron out of the rock", vinn: "travellers pay in coins", vmules: "every load goes home a tenth bigger",
};

// ------------------------------------------------------------------ commands

const no = (error: string): Result => ({ ok: false, error });
function open(state: GameState, now: number): { s: GameState; c: Colony; h: Holding } | string {
  const s = structuredClone(advance(state, now));
  if (!s.colony) return "There is no settlement yet";
  return s.colony.town ? { s, c: s.colony, h: s.colony.town } : "Choose where they settled first";
}
export function chooseSite(state: GameState, site: HoldingSite, now: number): Result {
  if (!Object.hasOwn(HOLDING_SITES, site)) return no("There is no such place");
  const s = structuredClone(advance(state, now)), c = s.colony;
  if (!c) return no("There is no settlement yet");
  if (c.town) return no("They have settled already");
  c.town = { site, ...firstLayout() };
  chronicle(s, now, `The people of ${c.name} raised their meeting house ${site === "coast" ? "by the sea" : "in the mountains"}.`);
  return { ok: true, state: s };
}
export function buildHolding(state: GameState, type: HoldingType | "road", x: number, y: number, now: number): Result {
  if (type !== "road" && !isHolding(type)) return no("There is no such building");
  const o = open(state, now);
  if (typeof o === "string") return no(o);
  const { s, c, h } = o, why = holdingBlocker(s, type, x, y), cost = type === "road" ? roadCostOn(terrainAt(holdingTerrain(s, h), x, y)) : holdingCost(type, 1);
  if (why) return no(why);
  if (type !== "road" && busy(h) >= holdingCrews(c)) return no("The builders there are busy");
  if (!canAfford(s.resources, cost)) return no("Not enough resources");
  pay(s, cost);
  h.buildings = [...h.buildings, type === "road" ? { id: h.nextId++, type, level: 1, x, y } : { id: h.nextId++, type, level: 0, x, y, construction: { toLevel: 1, startedAt: now, endsAt: now + holdingMs(type, 1) } }];
  return { ok: true, state: s };
}
/** Lays the whole path a cut-off building needs. */
export function joinHolding(state: GameState, id: number, now: number): Result {
  const o = open(state, now);
  if (typeof o === "string") return no(o);
  const { s, h } = o, lane = holdingLane(s, id), land = holdingTerrain(s, h), cost: ResourceBag = { coins: (lane ?? []).reduce((sum, p) => sum + roadCostOn(terrainAt(land, p.x, p.y)).coins!, 0) };
  if (!lane) return no("No path can reach it: move it closer");
  if (!canAfford(s.resources, cost)) return no("Not enough resources");
  pay(s, cost);
  h.buildings = [...h.buildings, ...lane.map((p) => ({ id: h.nextId++, type: "road" as const, level: 1, ...p }))];
  return { ok: true, state: s };
}
/** Why it cannot be raised a level, or null (cost aside). */
export function raiseBlocker(c: Colony, b: Building): string | null {
  if (b.construction) return "The builders are at work on it";
  if (b.level >= HOLDING_TOP) return "It is as good as it can be";
  if (b.level >= c.tier) return `First ${c.name} must be a ${COLONY_TIERS[c.tier + 1].name.toLowerCase()}`;
  return c.town && busy(c.town) >= holdingCrews(c) ? "The builders there are busy" : null;
}
export function raiseHolding(state: GameState, id: number, now: number): Result {
  const o = open(state, now);
  if (typeof o === "string") return no(o);
  const { s, c, h } = o, b = h.buildings.find((x) => x.id === id);
  if (!b || !isHolding(b.type)) return no("There is nothing to raise there");
  const why = raiseBlocker(c, b), cost = holdingCost(b.type, Math.min(HOLDING_TOP, b.level + 1));
  if (why) return no(why);
  if (!canAfford(s.resources, cost)) return no("Not enough resources");
  pay(s, cost);
  b.construction = { toLevel: b.level + 1, startedAt: now, endsAt: now + holdingMs(b.type, b.level + 1) };
  h.buildings = [...h.buildings];
  return { ok: true, state: s };
}
export function moveHolding(state: GameState, id: number, x: number, y: number, now: number): Result {
  const o = open(state, now);
  if (typeof o === "string") return no(o);
  const { s, h } = o, b = h.buildings.find((q) => q.id === id);
  if (!b || !isHolding(b.type)) return no("That stays where it is");
  const why = holdingBlocker(s, b.type, x, y, id);
  if (why) return no(why);
  h.buildings = h.buildings.map((q) => (q.id === id ? { ...q, x, y } : q));
  return { ok: true, state: s };
}
/** Takes a building or a path away; half of what a building cost comes back. */
export function clearHolding(state: GameState, id: number, now: number): Result {
  const o = open(state, now);
  if (typeof o === "string") return no(o);
  const { s, h } = o, b = h.buildings.find((x) => x.id === id);
  if (!b || b.id === HALL) return no("The meeting house stays");
  const room = analyze(s).storage;
  if (isHolding(b.type)) for (let l = 1; l <= (b.construction?.toLevel ?? b.level); l++)
    for (const [r, v] of Object.entries(holdingCost(b.type, l)) as [keyof GameState["resources"], number][]) s.resources[r] = Math.max(s.resources[r], Math.min(room, s.resources[r] + Math.floor(v * HOLDING_BACK)));
  h.buildings = h.buildings.filter((x) => x.id !== id);
  return { ok: true, state: s };
}

/** When the next building there is finished. */
export const nextHolding = (s: GameState, t: number) => Math.min(Infinity, ...(s.colony?.town?.buildings ?? []).flatMap((b) => (b.construction && b.construction.endsAt > t ? [b.construction.endsAt] : [])));
/** Finishes what is due by `t`. Mutates `s`. */
export function resolveHolding(s: GameState, t: number) {
  const c = s.colony, h = c?.town;
  if (!c || !h) return;
  const done = h.buildings.filter((b) => b.construction && b.construction.endsAt <= t).sort((a, b) => a.construction!.endsAt - b.construction!.endsAt);
  if (!done.length) return;
  for (const b of done) {
    if (b.level === 0) chronicle(s, b.construction!.endsAt, `The ${BUILDINGS[b.type].name.toLowerCase()} in ${c.name} is finished.`);
    b.level = b.construction!.toLevel;
    delete b.construction;
  }
  // A new list, so that what was worked out from the old one is worked out again.
  h.buildings = [...h.buildings];
}
