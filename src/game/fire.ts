import { landFire } from "./lands";
import {
  BUILDINGS, FIRE_BURN_MS, FIRE_CHANCE, FIRE_CROWD, FIRE_CROWD_CAP, FIRE_DOUSE_MS, FIRE_RISK, FIRE_SPREAD, FIRE_TICK_MS, isWay,
} from "./config";
import { seasonAt, seasonEpoch } from "./seasons";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Building, GameState } from "./sim";
import { wellBonus } from "./research";
import { lightningTarget, rainy } from "./weather";
import { DIFFICULTY } from "./difficulty";
import { paceOf } from "./pace";
import { lawFireMult } from "./laws";
import { WATER_DOUSE, waterNear } from "./waterworks";

export interface Fire {
  since: number;
  endsAt: number;
  /** Within reach of a well: out quickly, no damage, no spread. */
  doused: boolean;
  /** When a bucket chain last failed to put it out (buckets.ts). */
  tried?: number;
}

/** A deterministic roll in [0, 1) from integers (the seed, a building, a tick). */
export function roll(...parts: number[]) {
  let h = 0x811c9dc5;
  for (const p of parts) {
    for (const v of [p >>> 0, Math.floor(p / 0x100000000) >>> 0]) {
      h = Math.imul(h ^ v, 0x01000193);
      h ^= h >>> 15;
      h = Math.imul(h, 0x2c1b3c6d);
      h ^= h >>> 12;
    }
  }
  return (h >>> 0) / 0x100000000;
}

/** The first fire tick strictly after `t`. */
export function nextFireTick(s: GameState, t: number) {
  const e = seasonEpoch(s);
  return e + (Math.floor((t - e) / FIRE_TICK_MS) + 1) * FIRE_TICK_MS;
}

/** Whether fire ticks matter after `t`: in summer, or while anything burns. */
export const fireSeason = (s: GameState, t: number) => seasonAt(s, t).season === "summer" || s.buildings.some((b) => b.fire);

/** Empty tiles between two footprints (0 when they touch, -1 when they overlap). */
export function gap(a: Building, b: Building) {
  const as = BUILDINGS[a.type].size, bs = BUILDINGS[b.type].size;
  const gx = Math.max(a.x - (b.x + bs), b.x - (a.x + as));
  const gy = Math.max(a.y - (b.y + bs), b.y - (a.y + as));
  return Math.max(gx, gy);
}

export const flammable = (b: Building) => !!FIRE_RISK[b.type] && b.level >= 1 && !b.construction && !b.fire;

/** A finished well within reach of this building. */
export function wellCovers(s: GameState, b: Building) {
  return waterNear(s, b) || s.buildings.some((w) => w.level >= 1 && BUILDINGS[w.type].douses !== undefined && gap(w, b) < wellReach(s, w.type));
}

/** Buildings near enough to crowd it or catch its fire: at most one empty tile between. */
export const neighbours = (s: GameState, b: Building) =>
  s.buildings.filter((o) => o !== b && !isWay(o.type) && gap(o, b) <= 1);

/** Chance per summer tick that this building catches fire on its own. */
export function fireChance(s: GameState, b: Building) {
  const risk = FIRE_RISK[b.type] ?? 0;
  if (!risk) return 0;
  return FIRE_CHANCE * risk * landFire(s) * lawFireMult(s) * DIFFICULTY[s.difficulty ?? "normal"].fire * (paceOf(b)?.fire ?? 1) * (1 + Math.min(FIRE_CROWD_CAP, FIRE_CROWD * neighbours(s, b).length));
}

/** In the great fire (scenarios.ts) and on a day of sparks fires are quick, wells reach less far, and a building at level 1 is lost. */
const blazing = (s: GameState) => { const r = s.challenge?.scenario; return r?.id === "fire" || r?.id === "daily" || r?.made?.trouble === "sparks"; };
export const wellReach = (s: GameState, type: Building["type"]) => BUILDINGS[type].douses! + wellBonus(s) - (s.challenge?.scenario?.id === "fire" ? 1 : 0);

/** How long a fire lasts once there is water on it: less beside running water. */
const douseTime = (s: GameState, b: Building) => FIRE_DOUSE_MS * (waterNear(s, b) ? WATER_DOUSE : 1);

export function ignite(s: GameState, b: Building, t: number) {
  const doused = wellCovers(s, b);
  b.fire = { since: t, endsAt: t + (doused ? douseTime(s, b) : blazing(s) ? 9 * 60_000 : FIRE_BURN_MS), doused };
}

/**
 * Settle fires at time `t` (an event boundary in advance()): fires that are
 * due burn out (an unchecked one costs a level, never below 1); then, on a
 * fire tick, unchecked fires spread and, in summer, new ones start. Mutates `s`.
 * Returns the buildings that lost a level.
 */
export function resolveFires(s: GameState, t: number): Building[] {
  const damaged: Building[] = [], lost = new Set<number>();
  // A well finished since the fire started puts it out too (finishing is an event, so this is on time).
  for (const b of s.buildings) {
    if (b.fire && !b.fire.doused && wellCovers(s, b)) b.fire = { ...b.fire, endsAt: Math.min(b.fire.endsAt, t + douseTime(s, b)), doused: true };
  }
  for (const b of s.buildings) {
    if (!b.fire || b.fire.endsAt > t) continue;
    if (!b.fire.doused && blazing(s)) {
      s.challenge!.scenario!.lost++;
      if (b.level === 1) lost.add(b.id);
    }
    if (!b.fire.doused && b.level > 1) {
      b.burned = Math.max(b.burned ?? 0, b.level--);
      damaged.push(b);
    }
    delete b.fire;
  }
  if (lost.size) s.buildings = s.buildings.filter((b) => !lost.has(b.id));
  // A storm's lightning may strike as it begins.
  const struck = lightningTarget(s, t, s.buildings.filter(flammable));
  if (struck) {
    ignite(s, struck as Building, t);
    s.lightning = { id: struck.id, at: t };
  }
  const since = t - seasonEpoch(s);
  if (since % FIRE_TICK_MS !== 0) return damaged;
  const slot = since / FIRE_TICK_MS;
  const sources = s.buildings.filter((b) => b.fire && !b.fire.doused);
  for (const src of sources)
    for (const n of neighbours(s, src)) if (flammable(n) && roll(s.seed, n.id, slot, src.id) < FIRE_SPREAD) ignite(s, n, t);
  if (seasonAt(s, t).season === "summer" && !rainy(s, t)) {
    for (const b of s.buildings) if (flammable(b) && roll(s.seed, b.id, slot, 0) < fireChance(s, b)) ignite(s, b, t);
  }
  return damaged;
}
