// The harbour's ships. One calls every spring, summer and autumn, fifteen
// minutes into the season (the river freezes in winter), if the harbour is
// working. It sells rare goods, wants one large order loaded, and sometimes
// carries settlers. What it brings is settled when it moors and kept in the
// state, so it does not change while the player thinks. Pure.

import { FESTIVAL_MS, FIELD_TYPES, ORDER_VALUE, RESOURCE_META, SEASON_MS, type BuildingType, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import { grossOutput, reputationMult } from "./orders";
import { payMult } from "./research";
import { seasonEpoch } from "./seasons";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, GameState } from "./sim";

const MIN = 60_000;
/** Into the season, and how long a ship stays. */
export const SHIP_AFTER = 15 * MIN;
export const SHIP_STAY = 75 * MIN;
/** Goods from far away cost this much over their usual value. */
export const SHIP_MARKUP = 1.6;
/** A ship's order pays this over the goods' value, and this much more again when all of it is aboard. */
export const SHIP_PREMIUM = 2.2;
export const SHIP_BONUS = 0.15;
export const SHIP_REPUTATION = 5;
/** Settlers the harbour quarter can house per harbour level, and what each needs to settle. */
export const SETTLERS_PER_LEVEL = 3;
export const SETTLER_COST: ResourceBag = { bread: 10, coins: 20 };

export type Curio = "wine" | "seeds" | "tools";
const CURIO_HOURS = 6;
const CRAFTS: BuildingType[] = ["weaver", "brewery", "smithy", "glassworks", "jeweller", "printer"];
export const CURIOS: Record<Curio, { icon: string; name: string; text: string; coins: number; types?: BuildingType[] }> = {
  wine: { icon: "🍷", name: "Casks of southern wine", text: "Two more hours of festival.", coins: 600 },
  seeds: { icon: "🌱", name: "Seed from abroad", text: `Everything grown in fields does 25% better for ${CURIO_HOURS} hours.`, coins: 700, types: FIELD_TYPES },
  tools: { icon: "🧰", name: "A master's tools", text: `Every craft workshop works 25% faster for ${CURIO_HOURS} hours.`, coins: 800, types: CRAFTS },
};

export interface ShipLot { good: Resource; amount: number; coins: number; done?: boolean }
export interface Ship {
  /** Which season it belongs to, counted from the first spring. */
  slot: number;
  name: string;
  port: string;
  arrivedAt: number;
  leavesAt: number;
  sells: ShipLot[];
  curio: { id: Curio; coins: number; done?: boolean };
  /** The order, crate by crate: each line pays when it is loaded. */
  wants: ShipLot[];
  /** Settlers aboard (0 once they are ashore, or if none came). */
  settlers: number;
}

const SHIPS = ["The Grey Heron", "The Merry Widow", "The Salt Lark", "The Long Tide", "The Amber Queen", "The Kittiwake", "The Good Intent", "The Northern Star"];
const PORTS = ["Saltmere", "Port Amity", "the Glass Isles", "Sunreach", "Whalehaven", "the Fair Coast"];
const RARE: Resource[] = ["fine", "glass", "books", "tools", "cloth", "honey", "iron"];

const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
const sails = (slot: number) => ((slot % 4) + 4) % 4 !== 3;

/** The next moment a ship is due, strictly after `t`. */
export function nextShip(s: GameState, t: number) {
  const e = seasonEpoch(s);
  let k = Math.floor((t - e) / SEASON_MS);
  while (!sails(k) || e + k * SEASON_MS + SHIP_AFTER <= t) k++;
  return e + k * SEASON_MS + SHIP_AFTER;
}
export const shipIn = (s: GameState, t = s.time) => (s.ship && t >= s.ship.arrivedAt && t < s.ship.leavesAt ? s.ship : null);

/** Level of the working harbour (0 without road, crew or while it burns). */
export const harbourLevel = (s: GameState, a: Analysis) =>
  s.buildings.reduce((n, b) => (b.type === "harbour" && !b.fire && !b.strike && a.reports.get(b.id)?.active && a.reports.get(b.id)!.staffed > 0 ? Math.max(n, b.level) : n), 0);
export const settlerRoom = (level: number) => SETTLERS_PER_LEVEL * level;

export const settlersCost = (n: number): ResourceBag => ({ bread: SETTLER_COST.bread! * n, coins: SETTLER_COST.coins! * n });
/** Paid on top when the whole order is aboard. */
export const shipBonus = (ship: Ship) => round5(ship.wants.reduce((n, l) => n + l.coins, 0) * SHIP_BONUS);

/** What the ship of this slot brings to the town as it stands. */
export function makeShip(s: GameState, a: Analysis, level: number, slot: number, t: number): Ship {
  const r = (k: number) => roll(s.seed, slot, 260 + k), th = Math.max(1, a.townhallLevel);
  const first = Math.floor(r(1) * RARE.length), step = 1 + Math.floor(r(2) * (RARE.length - 1));
  const sells = [RARE[first], RARE[(first + step) % RARE.length]].map((good, i) => {
    const value = ORDER_VALUE[good] ?? 1;
    const amount = Math.min(round5((90 * th * (0.8 + 0.5 * r(3 + i)) * (1 + 0.08 * level)) / value), Math.floor(a.storage / 10) * 5);
    return { good, amount, coins: round5(amount * value * SHIP_MARKUP) };
  });
  const id = (Object.keys(CURIOS) as Curio[])[Math.floor(r(5) * 3)];

  // The order: up to three goods the town makes, hours of work each.
  const gross = grossOutput(a);
  const made = (Object.keys(gross) as Resource[]).map((g, i) => ({ g, k: r(20 + i) })).sort((x, y) => x.k - y.k).slice(0, 3);
  const pay = SHIP_PREMIUM * reputationMult(s.reputation ?? 0) * payMult(s);
  const line = (good: Resource, n: number): ShipLot => {
    const amount = Math.max(5, Math.min(round5(n), Math.floor((a.storage * 0.8) / 5) * 5));
    return { good, amount, coins: round5(amount * (ORDER_VALUE[good] ?? 1) * pay) };
  };
  const wants = made.length ? made.map(({ g }, i) => line(g, Math.max(10, gross[g]! * (4 + 3 * r(10 + i)) * (1 + 0.05 * level)))) : [line("wood", 40), line("stone", 40)];

  const room = Math.max(0, settlerRoom(level) - (s.settlers ?? 0));
  const settlers = r(6) < 0.7 ? Math.min(room, 2 + Math.floor(r(7) * 3) + Math.floor(level / 3)) : 0;
  return {
    slot, name: SHIPS[Math.floor(r(8) * SHIPS.length)], port: PORTS[Math.floor(r(9) * PORTS.length)], arrivedAt: t, leavesAt: t + SHIP_STAY,
    sells, curio: { id, coins: round5(CURIOS[id].coins * (1 + 0.25 * (th - 1))) }, wants, settlers,
  };
}

/** A ship moors if `t` is its moment and the harbour is working. Mutates `s`. */
export function resolveShips(s: GameState, a: Analysis, t: number) {
  const e = seasonEpoch(s), slot = Math.floor((t - e) / SEASON_MS);
  if (!sails(slot) || t !== e + slot * SEASON_MS + SHIP_AFTER || s.ship?.slot === slot) return;
  const level = harbourLevel(s, a);
  if (!level) return;
  s.ship = makeShip(s, a, level, slot, t);
  chronicle(s, t, `${s.ship.name} moored at the harbour, out of ${s.ship.port}.`);
}

/** Put a bought curiosity to use. Mutates `s`. */
export function applyCurio(s: GameState, id: Curio, t: number) {
  const c = CURIOS[id];
  if (!c.types) s.festivalUntil = Math.max(s.festivalUntil ?? 0, t) + 2 * FESTIVAL_MS;
  else (s.modifiers ??= []).push({ label: c.name, types: c.types, mult: 1.25, until: t + CURIO_HOURS * 60 * MIN });
}

export const lotName = (l: ShipLot) => `${l.amount} ${RESOURCE_META[l.good].label.toLowerCase()}`;
