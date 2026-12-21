// The world map: where the player's town sits among its neighbours, the
// caravan markets and (once there is a server) other players' villages.
// Pure and decided by seeds and ids, so every visit draws the same map.
//
// Coordinates are world units with the player's town at (0, 0). The game's
// own places (neighbours, markets) are placed around it; other players get a
// fixed spot in a shared world from their account id, shown relative to ours.

import { neighbourTowns } from "./bridges";
import { MARKETS, marketById } from "./caravans";
import { roll } from "./fire";
import type { GameState } from "./sim";

export type PlaceKind = "home" | "neighbour" | "market" | "player";

export interface Place {
  key: string;
  kind: PlaceKind;
  id: number | string;
  name: string;
  icon: string;
  x: number;
  y: number;
  note: string;
  /** For markets: opens at this Town Hall level. */
  locked?: boolean;
  /** A bridge (neighbours) or road (markets) is built to it. */
  linked?: boolean;
}

export interface OtherTown {
  owner: string;
  name: string;
  title: string;
  residents: number;
}

/** World units per hour of caravan travel. */
export const UNITS_PER_HOUR = 4;
/** Size of the shared world that players are scattered across. */
export const WORLD_SIZE = 400;

/** A stable spot in the shared world for an account id. */
export function worldSpot(owner: string): [number, number] {
  let h = 2166136261;
  for (let i = 0; i < owner.length; i++) h = Math.imul(h ^ owner.charCodeAt(i), 16777619);
  const a = (h >>> 0) / 2 ** 32, b = (Math.imul(h, 2654435761) >>> 0) / 2 ** 32;
  return [Math.round(a * WORLD_SIZE), Math.round(b * WORLD_SIZE)];
}

/** Every place on the map, the player's town first. `me` is the account id when signed in. */
export function worldPlaces(s: GameState, townhall: number, others: OtherTown[] = [], me: string | null = null): Place[] {
  const out: Place[] = [{ key: "home", kind: "home", id: 0, name: "Your town", icon: "🏰", x: 0, y: 0, note: `${s.buildings.length} buildings` }];
  const spin = roll(s.seed, 0, 79) * Math.PI * 2;
  neighbourTowns(s.seed).forEach((nb, i) => {
    const a = spin + (i * Math.PI * 2) / 3 + 0.4;
    const r = 9 + 3 * roll(s.seed, i, 83);
    out.push({ key: `nb${nb.id}`, kind: "neighbour", id: nb.id, name: nb.name, icon: "🏘️", x: Math.cos(a) * r, y: Math.sin(a) * r,
      note: nb.blurb, linked: !!s.bridges?.open.includes(nb.id) });
  });
  MARKETS.forEach((m, i) => {
    const a = spin + Math.PI / 3 + i * 1.7;
    const r = (m.tripMs / 3_600_000) * UNITS_PER_HOUR;
    out.push({ key: `mk${m.id}`, kind: "market", id: m.id, name: m.name, icon: m.icon, x: Math.cos(a) * r, y: Math.sin(a) * r,
      note: m.blurb, locked: townhall < m.unlockAt, linked: townhall >= m.unlockAt });
  });
  if (others.length) {
    const [mx, my] = me ? worldSpot(me) : [WORLD_SIZE / 2, WORLD_SIZE / 2];
    for (const o of others) {
      let [x, y] = worldSpot(o.owner);
      // The shortest way round a world that wraps at its edges.
      x = ((x - mx + WORLD_SIZE * 1.5) % WORLD_SIZE) - WORLD_SIZE / 2;
      y = ((y - my + WORLD_SIZE * 1.5) % WORLD_SIZE) - WORLD_SIZE / 2;
      out.push({ key: `pl${o.owner}`, kind: "player", id: o.owner, name: o.name, icon: "🏡", x, y, note: `${o.title} · ${o.residents} residents` });
    }
  }
  return out;
}

/** Where each caravan is on its way: out to the market for the first half of the trip, then back. */
export function caravanPositions(s: GameState, places: Place[], now: number) {
  return (s.caravans ?? []).flatMap((c) => {
    const m = places.find((p) => p.kind === "market" && p.id === c.market);
    if (!m || !marketById(c.market)) return [];
    const f = Math.min(1, Math.max(0, (now - c.departs) / (c.returns - c.departs)));
    const d = f < 0.5 ? f * 2 : 2 - f * 2;
    return [{ id: c.id, x: m.x * d, y: m.y * d, heading: f < 0.5 ? "out" : "home" as "out" | "home", good: c.good }];
  });
}
