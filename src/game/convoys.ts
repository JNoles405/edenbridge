// Player caravans and guild halls (server features: on only with accounts).
//
// A caravan carries goods from one player's town to another's across the
// world map. It takes as long as the road is long (world distance at
// UNITS_PER_HOUR), arrives on its own, and is drawn on the map on its way.
// Bigger than a gift (GIFT_MAX), but only CONVOYS_PER_DAY a day.
//
// A guild hall stands on the world map in the middle of its members' towns.
// Pure: time comes in as `now`.

import { RESOURCES, type Resource } from "./config";
import { landNear, worldSpot, UNITS_PER_HOUR, type Place } from "./world";

export const CONVOY_MAX = 1000;
export const CONVOYS_PER_DAY = 3;
/** The shortest and longest a caravan can take, in hours. */
export const CONVOY_MIN_H = 0.25;
export const CONVOY_MAX_H = 12;

export interface Convoy {
  id: number;
  sender: string;
  recipient: string;
  good: Resource;
  amount: number;
  sentAt: number;
  arriveAt: number;
  claimed: boolean;
}

/** Hours a caravan takes between two players' towns. */
export function convoyHours(from: string, to: string): number {
  const [ax, ay] = worldSpot(from), [bx, by] = worldSpot(to);
  const h = Math.hypot(bx - ax, by - ay) / UNITS_PER_HOUR;
  return Math.min(CONVOY_MAX_H, Math.max(CONVOY_MIN_H, Math.round(h * 4) / 4));
}

export function convoyProblem(good: unknown, amount: unknown): string | null {
  if (!(RESOURCES as readonly string[]).includes(good as string) || good === "coins") return "Unknown goods";
  if (!(typeof amount === "number" && Number.isInteger(amount) && amount >= 1 && amount <= CONVOY_MAX)) return `Between 1 and ${CONVOY_MAX}`;
  return null;
}

/** Where each caravan on the road is now, in world units, for the map. */
export function convoyPositions(convoys: Pick<Convoy, "id" | "sender" | "recipient" | "sentAt" | "arriveAt" | "good">[], now: number) {
  return convoys.filter((c) => now >= c.sentAt && now < c.arriveAt).map((c) => {
    const [ax, ay] = worldSpot(c.sender), [bx, by] = worldSpot(c.recipient);
    const f = (now - c.sentAt) / (c.arriveAt - c.sentAt);
    return { id: c.id, x: ax + (bx - ax) * f, y: ay + (by - ay) * f, from: [ax, ay] as [number, number], to: [bx, by] as [number, number], good: c.good };
  });
}

/** A guild hall for each guild with members on the map, in the middle of their towns. */
export function guildHalls(towns: { owner: string; guildId?: number | null }[], guilds: { id: number; name: string; tag: string; level?: number }[]): Place[] {
  const out: Place[] = [];
  for (const g of guilds) {
    const members = towns.filter((t) => t.guildId === g.id);
    if (!members.length) continue;
    const spots = members.map((m) => worldSpot(m.owner));
    const cx = spots.reduce((n, [x]) => n + x, 0) / spots.length, cy = spots.reduce((n, [, y]) => n + y, 0) / spots.length;
    // Not on top of a member's own town: a little to the north.
    const [x, y] = landNear(cx, cy - 6);
    out.push({ key: `gh${g.id}`, kind: "hall", id: g.id, name: `[${g.tag}] ${g.name}`, icon: "🏛️", x, y,
      note: `Guild hall · level ${g.level ?? 0} · ${members.length} member${members.length === 1 ? "" : "s"}`, residents: members.length });
  }
  return out;
}
