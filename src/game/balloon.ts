// The hot-air balloon: a late project. Once the field is laid out the balloon
// drifts over the town by day, and every few hours the mayor can go up in it,
// look down for what is hidden among the houses, and be paid for what they
// spot. From up there they may also see over the edge of the map. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { reveal, scoutable } from "./explore";
import { roll } from "./fire";
import { advance, type GameState } from "./sim";

export const SPIES = {
  goat: { name: "a goat on the loose", pay: 40 },
  kite: { name: "a lost kite", pay: 40 },
  nest: { name: "a stork's nest", pay: 40 },
  wash: { name: "somebody's washing", pay: 40 },
  chest: { name: "a forgotten chest", pay: 80 },
  scarecrow: { name: "a scarecrow out of its field", pay: 40 },
} as const;
export type SpyId = keyof typeof SPIES;
export const SPY_IDS = Object.keys(SPIES) as SpyId[];
/** How long a ride is, how often one can go up, and how much a bigger field takes off that. */
export const RIDE_MS = 60_000, RIDE_EVERY_MS = 3 * 3_600_000, RIDE_LESS_MS = 30 * 60_000;
/** This many spotted and there was time to look over the edge of the map too. */
export const SPY_FAR = 4;

export interface Balloon { flownAt: number; rides: number; best: number }

export const balloonField = (s: GameState) => s.buildings.find((b) => b.type === "balloon" && b.level >= 1);
export const nextRide = (s: GameState) => (s.balloon ? s.balloon.flownAt + RIDE_EVERY_MS - RIDE_LESS_MS * Math.max(0, (balloonField(s)?.level ?? 1) - 1) : 0);
export function rideBlocker(s: GameState, now: number): string | null {
  const b = balloonField(s);
  if (!b) return "Needs a balloon field";
  if (b.fire || b.flood) return "Not while the field is in trouble";
  if (now < nextRide(s)) return "The balloon is being filled for the next ride";
  return null;
}
const townhall = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
export const ridePay = (s: GameState, found: readonly SpyId[]) => found.reduce((n, id) => n + SPIES[id].pay, 0) * townhall(s);

/** Come down again, with what was spotted. */
export function rideBalloon(state: GameState, found: SpyId[], now: number): Result {
  const s = advance(state, now), why = rideBlocker(s, now);
  if (why) return { ok: false, error: why };
  const seen = [...new Set(found)].filter((id) => id in SPIES), next = structuredClone(s), rides = (s.balloon?.rides ?? 0) + 1;
  if (!s.balloon) chronicle(next, now, "The mayor went up in the balloon, and saw the whole town at once.");
  next.balloon = { flownAt: now, rides, best: Math.max(s.balloon?.best ?? 0, seen.length) };
  next.resources.coins += ridePay(s, seen);
  if (seen.length === SPY_IDS.length && (s.balloon?.best ?? 0) < seen.length) chronicle(next, now, "Nothing in town is hidden from the balloon: the mayor spotted every last thing.");
  const far = seen.length >= SPY_FAR ? scoutable(s).filter((p) => p !== s.scouting?.plot) : [];
  if (far.length) reveal(next, far[Math.floor(roll(s.seed, rides, 83) * far.length)], now, "From the balloon the mayor saw");
  return { ok: true, state: next };
}
