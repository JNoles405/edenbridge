// The town's own boats. A shipyard on the river builds them, and they carry
// one good to a far port and bring home that port's own good in trade. Longer
// routes trade better and run more risk of a storm, unless a pilot is taken
// on. The river freezes in winter: boats at sea come home, none set out. Pure:
// a storm is a roll on the seed and the voyage's number.

import { ORDER_VALUE, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import { RELICS, addRelic, relicCargoMult, type RelicId } from "./relics";
import { cargoMult, sailMult, termsMult } from "./research";
import { worksCargoMult } from "./works";
import { seasonAt } from "./seasons";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, GameState } from "./sim";

const HOUR = 3_600_000;
export interface Port {
  id: number; name: string; icon: string; blurb: string; unlockAt: number; tripMs: number;
  /** Goods it takes, the good it gives, and the worth of what comes back for each coin's worth sent. */
  takes: Resource[]; gives: Resource; rate: number; risk: number; relic: RelicId;
}
export const PORTS: Port[] = [
  { id: 1, name: "Port Amity", icon: "⚓", blurb: "a free port, open to every flag", unlockAt: 5, tripMs: 3 * HOUR, takes: ["bread", "planks", "ale", "wool", "grain"], gives: "tools", rate: 1.5, risk: 0.05, relic: "astrolabe" },
  { id: 2, name: "The Glass Isles", icon: "🏝️", blurb: "furnaces glowing on every beach", unlockAt: 5, tripMs: 5 * HOUR, takes: ["wood", "fruit", "honey", "cloth", "fish"], gives: "glass", rate: 1.8, risk: 0.1, relic: "glassfish" },
  { id: 3, name: "Whalehaven", icon: "🐋", blurb: "a cold harbour with warm inns", unlockAt: 6, tripMs: 8 * HOUR, takes: ["ale", "bread", "wood", "cloth", "honey", "cheese"], gives: "iron", rate: 2.2, risk: 0.15, relic: "tusk" },
  { id: 4, name: "The Fair Coast", icon: "🌅", blurb: "white towns at the edge of the charts", unlockAt: 7, tripMs: 12 * HOUR, takes: ["tools", "books", "cloth", "glass", "honey"], gives: "fine", rate: 2.6, risk: 0.2, relic: "pearl" },
];
export const portById = (id: number) => PORTS.find((p) => p.id === id);

export const BOAT_MS = HOUR;
/** What one boat holds per Town Hall level. */
export const HOLD = 100;
/** A pilot's fee, as a share of the cargo's worth in coins. A pilot keeps out of every storm. */
export const PILOT_SHARE = 0.12;
const NAMES = ["Swift", "Good Hope", "Marigold", "Little Heron", "Brave Goose", "Morning Star"];

export interface Voyage { n: number; port: number; good: Resource; amount: number; brings: number; departs: number; returns: number; piloted: boolean }
export interface Boat { id: number; name: string; /** When the shipwrights finish it. */ ready: number; voyage?: Voyage }
export interface VoyageResult { n: number; boat: string; port: number; at: number; amount: number; storm: boolean; relic: RelicId | null }

/** Level of the working shipyard (0 without road or crew, or while it burns). */
export const yardLevel = (s: GameState, a: Analysis) =>
  s.buildings.reduce((n, b) => (b.type === "shipyard" && !b.fire && !b.strike && a.reports.get(b.id)?.active && a.reports.get(b.id)!.staffed > 0 ? Math.max(n, b.level) : n), 0);
/** Boats a yard can keep: 1, then 2 at level 4 and 3 at level 7. */
export const berths = (level: number) => (level >= 7 ? 3 : level >= 4 ? 2 : level >= 1 ? 1 : 0);
export const boatCost = (owned: number): ResourceBag => ({ coins: 600 * (owned + 1), planks: 100 * (owned + 1), cloth: 15 * (owned + 1) });
export const holdOf = (s: GameState, a: Pick<Analysis, "townhallLevel">) => HOLD * Math.max(1, a.townhallLevel) * cargoMult(s) * worksCargoMult(s);
/** There and back. */
export const voyageTime = (s: GameState, p: Port) => Math.round(p.tripMs * sailMult(s));

const worth = (good: Resource, n: number) => (ORDER_VALUE[good] ?? 1) * n;
/** What `amount` of `good` fetches at a port, in the port's own good. */
export const portTrade = (s: GameState, p: Port, good: Resource, amount: number) => Math.floor((worth(good, amount) * p.rate * relicCargoMult(s) * termsMult(s)) / (ORDER_VALUE[p.gives] ?? 1));
export const pilotFee = (good: Resource, amount: number) => Math.ceil(worth(good, amount) * PILOT_SHARE);

export function boatBlocker(s: GameState, a: Analysis): string | null {
  const level = yardLevel(s, a), have = s.fleet?.length ?? 0;
  if (!level) return "A working shipyard is needed first";
  if (have >= berths(level)) return have >= 3 ? "Three boats are all the river will bear" : `No berth free until the shipyard reaches level ${have === 1 ? 4 : 7}`;
  return null;
}
/** Why this boat cannot sail to this port with this cargo now, or null (the pilot's fee is checked by the command). */
export function voyageBlocker(s: GameState, a: Analysis, boatId: number, p: Port | undefined, good: Resource, amount: number, t: number): string | null {
  const boat = s.fleet?.find((b) => b.id === boatId);
  if (!p) return "There is no such port";
  if (!boat) return "There is no such boat";
  if (!yardLevel(s, a)) return "A working shipyard is needed to send boats out";
  if (boat.ready > t) return "The boat is still being built";
  if (boat.voyage) return "The boat is at sea";
  if (seasonAt(s, t).season === "winter") return "The river is frozen until spring";
  if (a.townhallLevel < p.unlockAt) return `${p.name} is reached from Town Hall level ${p.unlockAt}`;
  if (!p.takes.includes(good)) return `${p.name} does not take that`;
  if (!Number.isInteger(amount) || amount < 1) return "Load at least one";
  if (amount > holdOf(s, a)) return `The hold takes at most ${holdOf(s, a)}`;
  if (s.resources[good] < amount) return "Not enough goods in store";
  if (portTrade(s, p, good, amount) < 1) return "Too little to be worth the voyage";
  return null;
}
export const stormHits = (s: GameState, v: Voyage) => !v.piloted && roll(s.seed, v.n, 311) < (portById(v.port)?.risk ?? 0);

export function nextFleet(s: GameState, t: number) {
  let at = Infinity;
  for (const b of s.fleet ?? []) if (b.voyage && b.voyage.returns > t) at = Math.min(at, b.voyage.returns);
  return at;
}

/** Boats due by `t` come home. What the stores have no room for is sold on the quay at its plain worth. Mutates `s`. */
export function resolveFleet(s: GameState, a: Analysis, t: number) {
  for (const b of s.fleet ?? []) {
    const v = b.voyage, p = v && portById(v.port);
    if (!v || v.returns > t) continue;
    delete b.voyage;
    if (!p) continue;
    const storm = stormHits(s, v), amount = storm ? Math.floor(v.brings / 2) : v.brings;
    const kept = Math.max(0, Math.min(amount, Math.floor(a.storage - s.resources[p.gives]))), sold = Math.round(worth(p.gives, amount - kept));
    s.resources[p.gives] += kept;
    s.resources.coins += sold;
    s.voyagesDone = (s.voyagesDone ?? 0) + 1;
    const relic = !storm && addRelic(s, p.relic, t) ? p.relic : null;
    s.lastVoyage = { n: v.n, boat: b.name, port: p.id, at: t, amount, storm, relic };
    const goods = p.gives === "fine" ? "fine goods" : p.gives;
    chronicle(s, t, storm
      ? `The ${b.name} limped home from ${p.name} through a storm, with half her cargo: ${amount} ${goods}.`
      : `The ${b.name} came home from ${p.name} with ${amount} ${goods}${sold ? ` (the stores were full, so some was sold for ${sold} coins)` : ""}${relic ? `, and ${RELICS[relic].name.replace(/^The /, "the ").replace(/^A /, "a ")} for the museum` : ""}.`);
  }
}
export const boatName = (id: number) => NAMES[(id - 1) % NAMES.length];
