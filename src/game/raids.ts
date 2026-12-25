// Bandit raids: computer-only, never against other players. From Town Hall
// level RAID_FROM_LEVEL, every RAID_TICK_MS (from the season epoch) a hashed
// roll may send a band of bandits, announced RAID_WARN_MS ahead. When they
// arrive, the town's defence (staffed watchtowers, plus the militia if it was
// called out) is weighed against their strength. Held off: a bounty and a
// point of reputation. Not held: they carry off a share of the stored goods
// (never coins, never buildings). Pure: rolls come from the seed and the slot.

import { armyDefence, defend, lordFoe, raidFoe, type Foe } from "./army";
import { HERO_DEFENCE, heroHere } from "./heroes";
import { relicDefence } from "./relics";
import { guardDefence, towerMult } from "./research";
import { heirloomDefence } from "./heirlooms";
import { storyDefence } from "./story";
import { RESOURCES, levelScale, type Resource, type ResourceBag } from "./config";
import { roll } from "./fire";
import { seasonEpoch } from "./seasons";
import { DIFFICULTY } from "./difficulty";
import { lawRaidMult } from "./laws";
import { specOf } from "./specs";
import { councilDefence } from "./council";
import { campRaidMult } from "./camps";
import { allyDefence } from "./diplomacy";
import { jobsAt, type Analysis, type GameState } from "./sim";
import { ballistaDefence } from "./engines";
import { wallDefence, wallTakeMult } from "./walls";

export const RAID_FROM_LEVEL = 3;
export const RAID_TICK_MS = 4 * 3_600_000;
export const RAID_WARN_MS = 30 * 60_000;
export const RAID_CHANCE = 0.35;
/** Defence of one fully staffed watchtower at level 1 (grows with levelScale). */
export const TOWER_GUARD = 20;
/** The militia: one defender per MILITIA_PER residents, each paid MILITIA_BREAD bread. */
export const MILITIA_PER = 4;
export const MILITIA_BREAD = 2;
/** The most a raid can carry off, as a share of each stored good. */
export const RAID_MAX_TAKE = 0.35;

export interface Raid {
  /** When the bandits arrive. */
  at: number;
  strength: number;
  /** Bread paid and defenders called out, if the militia was raised. */
  militia?: number;
}

export interface RaidResult {
  at: number;
  strength: number;
  defence: number;
  held: boolean;
  /** What the bandits took, or the bounty paid when they were held off. */
  lost?: ResourceBag;
  bounty?: number;
}

export function nextRaidTick(s: GameState, t: number) {
  const e = seasonEpoch(s);
  return e + (Math.floor((t - e) / RAID_TICK_MS) + 1) * RAID_TICK_MS;
}

/** Defence from staffed watchtowers. */
export function towerDefence(s: GameState) {
  let d = 0;
  for (const b of s.buildings) {
    if (b.type !== "watchtower" || b.level < 1) continue;
    const staffed = Math.min(1, (b.workers ?? 0) / Math.max(1, jobsAt(b.type, b.level)));
    d += TOWER_GUARD * towerMult(s) * levelScale(b.level) * staffed;
  }
  d += councilDefence(s) + allyDefence(s);
  // Armouries (specs.ts) arm the town too.
  for (const b of s.buildings) {
    const def = b.level >= 1 ? specOf(b)?.defence : 0;
    if (def) d += def * levelScale(b.level) * Math.min(1, (b.workers ?? 0) / Math.max(1, jobsAt(b.type, b.level)));
  }
  return Math.round(d);
}

/** Soldiers are no militia: they fight as an army already. */
export const militiaSize = (a: Pick<Analysis, "residents"> & { soldiers?: number }) => Math.floor((a.residents - (a.soldiers ?? 0)) / MILITIA_PER);
export const militiaCost = (a: Pick<Analysis, "residents"> & { soldiers?: number }): ResourceBag => ({ bread: militiaSize(a) * MILITIA_BREAD });

/** Everything that defends the town but its army. */
export const guardOf = (s: GameState) => towerDefence(s) + (s.raid?.militia ?? 0) + wallDefence(s) + ballistaDefence(s) + storyDefence(s) + heirloomDefence(s) + (heroHere(s, "knight") ? HERO_DEFENCE : 0) + relicDefence(s) + guardDefence(s);
/** All of it, against the foe on the road (or the lord at the gates). */
export const defenceOf = (s: GameState, foe: Foe | null = raidFoe(s) ?? lordFoe(s)) => guardOf(s) + armyDefence(s, foe);

/** The band that comes on this tick, if any. */
export function raidFor(s: GameState, a: Analysis, t: number): Raid | null {
  // A scenario's bands keep their own timetable (scenarios.ts).
  if (s.challenge?.scenario || a.townhallLevel < RAID_FROM_LEVEL || a.residents === 0) return null;
  const slot = Math.round((t - seasonEpoch(s)) / RAID_TICK_MS);
  const d = DIFFICULTY[s.difficulty ?? "normal"];
  if (roll(s.seed, slot, 41) >= RAID_CHANCE * d.raids * campRaidMult(s, t)) return null;
  const base = 10 + a.residents * 0.3 + a.townhallLevel * 6;
  const strength = Math.round(base * d.raids * lawRaidMult(s) * (0.8 + 0.4 * roll(s.seed, slot, 43)));
  return { at: t + RAID_WARN_MS, strength };
}

/** On a raid tick or arrival: fight a band that has arrived, announce a new one. Mutates `s`. */
export function resolveRaids(s: GameState, a: Analysis, t: number): RaidResult | null {
  let result: RaidResult | null = null;
  if (s.raid && t >= s.raid.at) {
    const r = s.raid, defence = defend(s, t, raidFoe(s)!, "raid", guardOf(s)).power;
    delete s.raid;
    if (defence >= r.strength) {
      const bounty = r.strength * 4;
      s.resources.coins += bounty;
      s.reputation = (s.reputation ?? 0) + 1;
      result = { at: t, strength: r.strength, defence, held: true, bounty };
      s.raidsHeld = (s.raidsHeld ?? 0) + 1;
    } else {
      const share = Math.min(RAID_MAX_TAKE, 0.1 + 0.25 * (1 - defence / r.strength)) * wallTakeMult(s);
      const lost: ResourceBag = {};
      for (const res of RESOURCES as readonly Resource[]) {
        if (res === "coins") continue;
        const take = Math.floor(s.resources[res] * share);
        if (take > 0) {
          s.resources[res] -= take;
          lost[res] = take;
        }
      }
      result = { at: t, strength: r.strength, defence, held: false, lost };
    }
    s.lastRaid = result;
  }
  const e = seasonEpoch(s);
  if (!s.raid && (t - e) % RAID_TICK_MS === 0) {
    const r = raidFor(s, a, t);
    if (r) s.raid = r;
  }
  return result;
}
