// Soldiers away from home: marching on the band that holds a lost place, and
// riding beside a caravan. Both fight on the way and come home later, and
// until then they cannot defend the town. Explorers may still slip past a band
// (wilds.ts); those who went first can say what the band is up to. Pure; it
// runs inside advance() and is told the time. The commands are in muster.ts.

import { addForce, fight, foeOf, sizeOf, type Foe, type Force, type Tactic } from "./army";
import { MARKETS, marketById, type Caravan } from "./caravans";
import { chronicle } from "./chronicle";
import type { ResourceBag } from "./config";
import { enginesOf, hauledHome, soften } from "./engines";
import { roll } from "./fire";
import { addRelic, type RelicId } from "./relics";
import { valeAway } from "./vale";
import { RINGS, gain, goodsText, isFound, lostPlace, lostReward, type LostPlace, type Ring } from "./wilds";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, GameState } from "./sim";

/** The bands in the lost places, by ring, before the place's own share (±15%). */
export const BANDS: Record<Ring, number> = { 1: 40, 2: 95, 3: 200 };
/** Coins in a band's hoard, for each of them. */
export const HOARD = 10;
/** Robbers on the road to each market with robbers, and coins for each one beaten. */
export const ROBBERS: Record<number, number> = { 2: 30, 3: 55, 4: 90 };
export const BOUNTY = 5;
/** Soldiers go looking for the robbers: the chance that they find them. */
export const HUNT = 0.5;

export interface March { place: number; force: Force; tactic: Tactic; departs: number; meets: number; returns: number; won?: boolean; loot?: ResourceBag; catapults?: number }
export interface MarchResult { place: number; at: number; won: boolean; relic: RelicId | null }
export interface Escort { force: Force; tactic: Tactic; meets: number; met?: boolean }

export const isCleared = (s: GameState, id: number) => !!s.cleared?.includes(id);
const uncap = (name: string) => name.replace(/^The /, "the ").replace(/^A /, "a ");

/** The band in a lost place: always the same one. */
export const placeFoe = (s: GameState, p: LostPlace): Foe => foeOf(s.seed, 8_000 + p.id, Math.round(BANDS[p.ring] * (0.85 + 0.3 * roll(s.seed, p.id, 331))));
/** What beating them brings: their hoard, and what the place holds if nobody has been there. */
export function placeLoot(s: GameState, p: LostPlace): { goods: ResourceBag; reputation: number } {
  const hoard = HOARD * placeFoe(s, p).strength, fresh = isFound(s, p.id) ? null : lostReward(p);
  return { goods: { ...fresh?.goods, coins: hoard + (fresh?.goods.coins ?? 0) }, reputation: p.ring + (fresh?.reputation ?? 0) };
}
/** Why the army cannot march on this place, or null (who marches is checked by the command). */
export function placeBlocker(s: GameState, a: Pick<Analysis, "townhallLevel">, p: LostPlace | undefined): string | null {
  if (!p) return "There is no such place";
  if (isCleared(s, p.id)) return "Already cleared";
  if (a.townhallLevel < RINGS[p.ring].unlockAt) return `Too far until Town Hall level ${RINGS[p.ring].unlockAt}`;
  if (s.army?.march) return "The army is already on a march";
  if (s.survey?.place === p.id) return "Wait for your explorers to come back";
  return null;
}

/** The robbers a caravan's soldiers may find. The most there can be, and the ones there are. */
export const mostRobbers = (market: number) => Math.round((ROBBERS[market] ?? 0) * 1.2);
export const robbersOf = (s: GameState, c: Pick<Caravan, "id" | "market">): Foe => foeOf(s.seed, 9_000 + c.id, Math.round((ROBBERS[c.market] ?? 0) * (0.8 + 0.4 * roll(s.seed, c.id, 332))));
const found = (s: GameState, c: Caravan) => !!ROBBERS[c.market] && roll(s.seed, c.id, 59) < HUNT;

/** Everybody away from home. */
export const awayOf = (s: GameState) => (s.army?.march ? sizeOf(s.army.march.force) : 0) + (s.caravans ?? []).reduce((n, c) => n + (c.escort ? sizeOf(c.escort.force) : 0), 0) + valeAway(s);

export function nextMarch(s: GameState, t: number) {
  let at = Infinity;
  const m = s.army?.march;
  if (m) for (const x of [m.meets, m.returns]) if (x > t) at = Math.min(at, x);
  for (const c of s.caravans ?? []) if (c.escort && !c.escort.met && c.escort.meets > t) at = Math.min(at, c.escort.meets);
  return at;
}

/** Fights due by `t`, and the march coming home. Runs before the caravans are paid. Mutates `s`. */
export function resolveMarches(s: GameState, a: Analysis, t: number) {
  const m = s.army?.march, p = m && lostPlace(m.place);
  if (m && p) {
    const name = uncap(p.name);
    if (m.won === undefined && m.meets <= t) {
      const foe = placeFoe(s, p), b = fight(s, m.meets, soften(foe, m.catapults ?? 0), "place", { ...m.force }, 0, m.tactic, { force: m.force, home: m.returns });
      b.where = p.id;
      if (m.catapults) b.engines = m.catapults;
      m.won = b.won;
      if (b.won) {
        b.loot = m.loot = placeLoot(s, p).goods;
        s.cleared = [...(s.cleared ?? []), p.id];
        chronicle(s, m.meets, `The army drove ${foe.strength} bandits out of ${name}.`);
      } else chronicle(s, m.meets, `The army (${b.power}) was beaten back from ${name}, held by ${foe.strength} bandits.`);
    }
    if (m.returns <= t) {
      let relic: RelicId | null = null;
      if (m.catapults) s.engines = { ...enginesOf(s), catapult: enginesOf(s).catapult + hauledHome(m.catapults, !!m.won) };
      if (m.won) {
        const fresh = !isFound(s, p.id);
        s.reputation = (s.reputation ?? 0) + placeLoot(s, p).reputation;
        gain(s, m.loot ?? {}, a.storage);
        if (fresh) {
          s.found = [...(s.found ?? []), p.id];
          if (addRelic(s, p.relic, t)) relic = p.relic;
        }
        chronicle(s, t, `The army came home from ${name} with ${goodsText(m.loot ?? {})}.${fresh ? ` ${p.tale}` : ""}`);
      }
      s.army!.ready = addForce(s.army!.ready, m.force);
      s.lastMarch = { place: p.id, at: t, won: !!m.won, relic };
      delete s.army!.march;
    }
  }
  for (const c of s.caravans ?? []) {
    const e = c.escort;
    if (!e || e.met || e.meets > t) continue;
    e.met = true;
    if (!found(s, c)) continue;
    const foe = robbersOf(s, c), b = fight(s, e.meets, foe, "road", { ...e.force }, 0, e.tactic, { force: e.force, home: c.returns }), road = marketById(c.market)?.name ?? MARKETS[0].name;
    b.where = c.market;
    if (b.won) {
      const coins = BOUNTY * foe.strength;
      b.loot = { coins };
      c.coins += coins;
      s.reputation = (s.reputation ?? 0) + 1;
      chronicle(s, e.meets, `Soldiers beat ${foe.strength} robbers on the ${road} road.`);
    } else {
      c.robbed = true;
      chronicle(s, e.meets, `Robbers got the better of the soldiers on the ${road} road.`);
    }
  }
}
