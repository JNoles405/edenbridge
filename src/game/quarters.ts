// Town districts: a box of ground given over to a market, to crafts, to farms or
// to fine houses. The buildings that belong there do better for every other kind
// that stands with them, and wear the district's roofs. (Neighbours of one and
// the same kind help each other already: DISTRICT_TYPES in config.ts.) Pure.

import { BUILDINGS, type BuildingType } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { roll } from "./fire";
import { landOf, plotOf } from "./land";
import { wears, type Hue } from "./looks";
import { advance, type Building, type GameState } from "./sim";

export type QuarterKind = "market" | "craft" | "farm" | "noble";
export interface Quarter { id: number; kind: QuarterKind; name: string; x0: number; y0: number; x1: number; y1: number; /** Roofs as they were built. */ plain?: boolean }
export type Box = Pick<Quarter, "x0" | "y0" | "x1" | "y1">;

export const QUARTERS: Record<QuarterKind, { icon: string; name: string; sign: string; roof: Hue; rgb: string; types: BuildingType[]; help: string; names: string[] }> = {
  market: {
    icon: "scales", name: "Market", sign: "dist_market", roof: "honey", rgb: "244,190,80", types: ["tavern", "bakery", "tradepost", "warehouse", "museum", "theatre", "stables", "harbour", "landing", "shipyard", "bank"],
    help: "Tavern, bakery, trading post, warehouse, museum, theatre, stables, bank and the harbour", names: ["Penny Row", "Cheapside", "Scales Corner", "Basket Street"],
  },
  craft: {
    icon: "hammer", name: "Craft", sign: "dist_craft", roof: "slate", rgb: "130,170,225", types: ["sawmill", "weaver", "brewery", "smithy", "glassworks", "jeweller", "printer", "pottery", "woodcutter", "quarry", "mine"],
    help: "Sawmill, weaver, brewery, smithy, glassworks, jeweller, printer, pottery, woodcutters, quarries and mines", names: ["Anvil Yard", "Thimble Lane", "Sawdust Row", "Lantern Works"],
  },
  farm: {
    icon: "wheat", name: "Farm", sign: "dist_farm", roof: "green", rgb: "130,205,95", types: ["farm", "sheepfarm", "dairy", "hopfarm", "orchard", "apiary", "fishery", "watermill", "lodge", "vineyard"],
    help: "Farm, sheep farm, dairy, hop garden, orchard, bee garden, fishery, vineyard, watermill and hunting lodge", names: ["Barley End", "Clover Hill", "Long Meadow", "Applegarth"],
  },
  noble: {
    icon: "steward", name: "Noble", sign: "dist_noble", roof: "violet", rgb: "200,140,235", types: ["house", "townhouse", "manor", "garden", "fountain", "statue", "ornament", "banner", "park", "chapel", "bathhouse"],
    help: "Homes of every size, with gardens, fountains, statues, ornaments, banners, a chapel or a bathhouse among them", names: ["Rose Hill", "Kingsgate", "Swan Terrace", "Silver Close"],
  },
};
export const QUARTER_IDS = Object.keys(QUARTERS) as QuarterKind[];
export const QUARTER_TOWNHALL = 4;
export const QUARTER_LEAST = 4, QUARTER_MOST = 10;
/** Output for each kind of building beyond the first, and the most of it. */
export const QUARTER_BONUS = 0.03, QUARTER_CAP = 0.15;

const hallLevel = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;
export const quartersOf = (s: GameState): Quarter[] => s.quarters ?? [];
/** One district at Town Hall 4, and another every second level. */
export const quarterRoom = (s: GameState) => { const l = hallLevel(s); return l < QUARTER_TOWNHALL ? 0 : 1 + Math.floor((l - QUARTER_TOWNHALL) / 2); };
export const quarterCost = (s: GameState) => 400 * (quartersOf(s).length + 1);

const holds = (q: Box, x: number, y: number) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1;
/** The district a building stands in: where its middle is. */
export const quarterAt = (s: GameState, b: Pick<Building, "type" | "x" | "y">) => {
  if (!s.quarters?.length) return undefined;
  const h = (BUILDINGS[b.type].size - 1) / 2;
  return s.quarters.find((q) => holds(q, Math.floor(b.x + h), Math.floor(b.y + h)));
};
export const belongs = (q: Quarter, type: BuildingType) => QUARTERS[q.kind].types.includes(type);

/** The kinds that stand finished in a district and belong there. */
export function quarterKinds(s: GameState, q: Quarter): BuildingType[] {
  return [...new Set(s.buildings.filter((b) => b.level >= 1 && belongs(q, b.type) && quarterAt(s, b)?.id === q.id).map((b) => b.type))];
}
export const quarterMult = (kinds: number) => 1 + Math.min(QUARTER_CAP, Math.max(0, kinds - 1) * QUARTER_BONUS);
/** What each building's district does for it, by building id. Worked out once for the whole town. */
export function quarterBonuses(s: GameState): Map<number, number> {
  const out = new Map<number, number>();
  for (const q of quartersOf(s)) {
    const mult = quarterMult(quarterKinds(s, q).length);
    for (const b of s.buildings) if (belongs(q, b.type) && quarterAt(s, b)?.id === q.id) out.set(b.id, mult);
  }
  return out;
}

export function quarterBlocker(s: GameState, box: Box): string | null {
  if (s.challenge) return "There is no time to lay out districts here";
  const room = quarterRoom(s), n = quartersOf(s).length;
  if (!room) return `Districts can be laid out from Town Hall level ${QUARTER_TOWNHALL}`;
  if (n >= room) return `Your Town Hall can look after ${n} ${n === 1 ? "district" : "districts"}: raise it to level ${QUARTER_TOWNHALL + 2 * n} for another`;
  const w = box.x1 - box.x0 + 1, h = box.y1 - box.y0 + 1;
  if (![box.x0, box.y0, w, h].every(Number.isInteger) || w < QUARTER_LEAST || h < QUARTER_LEAST) return `Too small: drag a box at least ${QUARTER_LEAST} squares each way`;
  if (w > QUARTER_MOST || h > QUARTER_MOST) return `Too big: a district is at most ${QUARTER_MOST} squares each way`;
  const own = new Set(landOf(s));
  for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) if (!own.has(plotOf(x, y))) return "Part of that is outside your land";
  const hit = quartersOf(s).find((q) => box.x0 <= q.x1 && box.x1 >= q.x0 && box.y0 <= q.y1 && box.y1 >= q.y0);
  if (hit) return `That runs into ${hit.name}`;
  if (s.resources.coins < quarterCost(s)) return `Laying out a district costs ${quarterCost(s).toLocaleString("en")} coins`;
  return null;
}

export function layQuarter(state: GameState, kind: QuarterKind, box: Box, now: number): Result {
  if (!Object.hasOwn(QUARTERS, kind)) return { ok: false, error: "No such district" };
  const s = advance(state, now), why = quarterBlocker(s, box);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), id = next.nextId++, k = QUARTERS[kind], used = quartersOf(s).map((q) => q.name);
  const free = k.names.filter((n) => !used.includes(n)), name = free.length ? free[Math.floor(roll(s.seed, id, 8301) * free.length)] : `${k.name} district ${id}`;
  next.resources.coins -= quarterCost(s);
  next.quarters = [...quartersOf(next), { id, kind, name, x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y1 }];
  chronicle(next, now, `The council laid out ${name}, a ${k.name.toLowerCase()} district.`);
  return { ok: true, state: next };
}

export function clearQuarter(state: GameState, id: number, now: number): Result {
  const s = advance(state, now), left = quartersOf(s).filter((q) => q.id !== id);
  if (left.length === quartersOf(s).length) return { ok: false, error: "No such district" };
  const next = { ...s, quarters: left };
  if (!left.length) delete (next as GameState).quarters;
  return { ok: true, state: next };
}

/** Roofs in the district's colour, or as each was built. */
export function paintQuarter(state: GameState, id: number, on: boolean, now: number): Result {
  const s = advance(state, now);
  if (!quartersOf(s).some((q) => q.id === id)) return { ok: false, error: "No such district" };
  return { ok: true, state: { ...s, quarters: quartersOf(s).map((q) => { if (q.id !== id) return q; const { plain, ...rest } = q; void plain; return on ? rest : { ...rest, plain: true }; }) } };
}

/** A building as it looks where it stands: a roof the player painted always wins. */
export function inQuarterDress(s: GameState, b: Building): Building {
  if (!s.quarters?.length || b.dress?.roof || !wears(b.type, "roof")) return b;
  const q = quarterAt(s, b);
  return q && !q.plain && belongs(q, b.type) ? { ...b, dress: { ...b.dress, roof: QUARTERS[q.kind].roof } } : b;
}
