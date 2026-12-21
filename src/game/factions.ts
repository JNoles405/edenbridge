// Factions and elections. Three factions want different things for the town;
// their favour is read from the town as it stands (no stored scores). Once a
// game year, from the council's Town Hall level, the town elects a mayor from
// the most favoured faction: a bonus and a quirk for the year. The player can
// back one faction a year with coins. Pure: time comes in as `now`.

import { type BuildingType } from "./config";
import { activeRoutes } from "./bridges";
import { chronicle } from "./chronicle";
import { COUNCIL_TOWNHALL } from "./council";
import { canAfford, type Result } from "./commands";
import { TRADES, tradeJobs, type Trade } from "./school";
import { seasonAt } from "./seasons";
import { advance, analyze, type Analysis, type GameState } from "./sim";

export type Faction = "farmers" | "guilds" | "merchants";
export const FACTION_IDS: Faction[] = ["farmers", "guilds", "merchants"];

export interface FactionDef {
  name: string;
  icon: string;
  /** Trades whose workers belong to the faction. */
  trades: Trade[];
  /** What their mayor does, in words. */
  mayor: string;
}

export const FACTIONS: Record<Faction, FactionDef> = {
  farmers: { name: "Farmers", icon: "🌾", trades: ["farming", "fishing"], mayor: "food buildings +10%, workshops −5%" },
  guilds: { name: "Guilds", icon: "⚒️", trades: ["woodcraft", "masonry", "milling", "crafts"], mayor: "workshops and raw trades +10%, taxes −5%" },
  merchants: { name: "Merchants", icon: "💰", trades: [], mayor: "taxes +10%, food buildings −5%" },
};

/** Favour a backing buys for the coming election. */
export const BACKING_FAVOUR = 15;
export const backingCost = (th: number) => 200 * th;
export const MAYOR_BONUS = 0.1, MAYOR_QUIRK = 0.05;

const FOOD_TYPES = new Set<BuildingType>([...TRADES.farming.types, ...TRADES.fishing.types]);
const GUILD_TYPES = new Set<BuildingType>([...TRADES.woodcraft.types, ...TRADES.masonry.types, ...TRADES.milling.types, ...TRADES.crafts.types]);

const thOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
export const yearOf = (s: GameState, t: number) => seasonAt(s, t).year;

/** Each faction's favour, 0..100, and the one thing that would please them most. */
export function factionFavour(s: GameState, a: Analysis, t: number): Record<Faction, { favour: number; wants: string }> {
  const jobs = Object.fromEntries(Object.keys(TRADES).map((k) => [k, tradeJobs(s, k as Trade)])) as Record<Trade, number>;
  const all = Object.values(jobs).reduce((n, v) => n + v, 0) || 1;
  const share = (f: Faction) => FACTIONS[f].trades.reduce((n, tr) => n + jobs[tr], 0) / all;
  const food = s.resources.bread + s.resources.fish;
  const routes = activeRoutes(s, a).length;
  const rep = s.reputation ?? 0;
  const back = (f: Faction) => (s.backing?.faction === f && s.backing.year === yearOf(s, t) ? BACKING_FAVOUR : 0);
  const clamp = (v: number) => Math.round(Math.max(0, Math.min(100, v)));
  return {
    farmers: {
      favour: clamp(30 + 50 * share("farmers") + (food < 1 ? -20 : food > 200 ? 10 : 0) + back("farmers")),
      wants: food < 1 ? "A full larder: fish or bread" : "More farms and fisheries",
    },
    guilds: {
      favour: clamp(30 + 50 * share("guilds") + (s.resources.planks < 10 ? -10 : 5) + Math.min(10, Object.values(s.school?.skilled ?? {}).reduce((n, v) => n + (v ?? 0), 0)) + back("guilds")),
      wants: s.resources.planks < 10 ? "Planks in stock" : "More workshops and skilled hands",
    },
    merchants: {
      favour: clamp(30 + 8 * routes + Math.min(25, rep / 2) + back("merchants")),
      wants: routes === 0 ? "Trade routes with the neighbours" : "More trade and a better name abroad",
    },
  };
}

/** The faction with the most favour (ties go to the earlier one). */
export function frontRunner(s: GameState, a: Analysis, t: number): Faction {
  const f = factionFavour(s, a, t);
  return FACTION_IDS.reduce((best, x) => (f[x].favour > f[best].favour ? x : best), FACTION_IDS[0]);
}

/** The mayor's effect on a building's output. */
export function mayorWorkMult(s: GameState, type: BuildingType) {
  const m = s.mayor?.faction;
  if (!m) return 1;
  const food = FOOD_TYPES.has(type), guild = GUILD_TYPES.has(type);
  if (m === "farmers") return food ? 1 + MAYOR_BONUS : guild ? 1 - MAYOR_QUIRK : 1;
  if (m === "guilds") return guild ? 1 + MAYOR_BONUS : 1;
  return food ? 1 - MAYOR_QUIRK : 1;
}

/** The mayor's effect on taxes. */
export function mayorTaxMult(s: GameState) {
  const m = s.mayor?.faction;
  return m === "merchants" ? 1 + MAYOR_BONUS : m === "guilds" ? 1 - MAYOR_QUIRK : 1;
}

export function backBlocker(s: GameState, f: Faction, t: number): string | null {
  if (!FACTIONS[f]) return "No such faction";
  if (thOf(s) < COUNCIL_TOWNHALL) return `Elections start at Town Hall ${COUNCIL_TOWNHALL}`;
  if (s.backing?.year === yearOf(s, t)) return `You already backed the ${FACTIONS[s.backing.faction].name.toLowerCase()} this year`;
  if (!canAfford(s.resources, { coins: backingCost(thOf(s)) })) return "Not enough coins";
  return null;
}

/** Back a faction in this year's election: +15 favour until the vote. */
export function backFaction(state: GameState, f: Faction, now: number): Result {
  const s = advance(state, now);
  const why = backBlocker(s, f, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  next.resources.coins -= backingCost(thOf(next));
  next.backing = { faction: f, year: yearOf(next, now) };
  chronicle(next, now, `The town hall put its weight behind the ${FACTIONS[f].name.toLowerCase()} in this year's election.`);
  return { ok: true, state: next };
}

/** When a year turns (from the council's Town Hall level), the town elects a mayor. Mutates `s`. */
export function resolveElection(s: GameState, from: number, to: number) {
  const y0 = yearOf(s, from), y1 = yearOf(s, to);
  if (y1 <= y0 || thOf(s) < COUNCIL_TOWNHALL) return;
  // The vote counts the backing from the year just ended.
  const votedAt = seasonAt(s, to).startsAt - 1;
  const winner = frontRunner(s, analyze(s), Math.max(from, votedAt));
  const again = s.mayor?.faction === winner;
  s.mayor = { faction: winner, year: y1 };
  delete s.backing;
  chronicle(s, to, again
    ? `Year ${y1}: the ${FACTIONS[winner].name.toLowerCase()} held the mayoralty (${FACTIONS[winner].mayor}).`
    : `Year ${y1}: a new mayor from the ${FACTIONS[winner].name.toLowerCase()} (${FACTIONS[winner].mayor}).`);
}
