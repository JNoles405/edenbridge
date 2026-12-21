// World events: realm-wide happenings that every town shares, because they come
// from the date alone (not the seed): every WORLD_EVENT_MS a new one, or a
// quiet spell. They need no server, and when towns go online, neighbours will
// all be living through the same one. Pure.

import type { BuildingType } from "./config";
import { roll } from "./fire";

export const WORLD_EVENT_MS = 48 * 3_600_000;
/** The realm's events began here; before it (old saves, and the tests' calendar) there are none. */
export const WORLD_EPOCH = Date.UTC(2026, 11, 1);

export type WorldEventId = "bumper" | "ironrush" | "wedding" | "shoals" | "timber";

export const WORLD_EVENTS: Record<WorldEventId, { name: string; icon: string; text: string; types?: BuildingType[]; mult?: number; mood?: number }> = {
  bumper: { name: "A bumper year", icon: "🌾", text: "Fields all over the realm are heavy with grain: farms make 25% more.", types: ["farm", "hopfarm"], mult: 1.25 },
  ironrush: { name: "The iron rush", icon: "⛏️", text: "A rich seam was struck in the mountains and smiths are busy everywhere: mines and smithies make 20% more.", types: ["mine", "smithy"], mult: 1.2 },
  wedding: { name: "A royal wedding", icon: "💍", text: "The whole realm is celebrating the royal wedding: +6 mood.", mood: 6 },
  shoals: { name: "Silver shoals", icon: "🐟", text: "Great shoals have come up the rivers: fisheries make 30% more.", types: ["fishery"], mult: 1.3 },
  timber: { name: "The timber fair", icon: "🪵", text: "Timber merchants are buying up the realm's wood: woodcutters and sawmills work 15% faster.", types: ["woodcutter", "sawmill"], mult: 1.15 },
};
const IDS = Object.keys(WORLD_EVENTS) as WorldEventId[];
/** Share of spells that are quiet. */
const QUIET = 0.3;

/** The realm's event at `t`, if any, with when it ends. */
export function worldEventAt(t: number): { id: WorldEventId; endsAt: number } | null {
  if (t < WORLD_EPOCH) return null;
  const k = Math.floor((t - WORLD_EPOCH) / WORLD_EVENT_MS);
  const r = roll(k, 91);
  if (r < QUIET) return null;
  const id = IDS[Math.floor(roll(k, 92) * IDS.length)];
  return { id, endsAt: WORLD_EPOCH + (k + 1) * WORLD_EVENT_MS };
}

export const nextWorldEventChange = (t: number) => t < WORLD_EPOCH ? WORLD_EPOCH : WORLD_EPOCH + (Math.floor((t - WORLD_EPOCH) / WORLD_EVENT_MS) + 1) * WORLD_EVENT_MS;

export function worldOutputMult(type: BuildingType, t: number) {
  const e = worldEventAt(t);
  const d = e && WORLD_EVENTS[e.id];
  return d?.types?.includes(type) ? d.mult ?? 1 : 1;
}

export function worldMood(t: number) {
  const e = worldEventAt(t);
  return e ? WORLD_EVENTS[e.id].mood ?? 0 : 0;
}
