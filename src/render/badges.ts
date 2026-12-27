// The round badges that float over the map: which one a building wears, where
// each is drawn, and which is under a tap. The renderer draws from the same
// functions, so a badge is always tapped where it is seen.

import { BUILDINGS, PLOT, isWay, plotXY, siteMarks, type Analysis, type Building, type GameState, type SiteKind } from "@/game";
import { P } from "./draw";
import { HELD_MS } from "./patrol";

export type Badge = "cut" | "strike" | "visitor" | "wolves" | "theft" | "ripe";

/** The one badge over a building, if it wears any. */
export function badgeOn(s: GameState, a: Analysis, b: Building, now: number): Badge | null {
  const rep = a.reports.get(b.id), v = s.visitor && now < s.visitor.leavesAt ? s.visitor : undefined;
  if (rep && !rep.connected) return "cut";
  if (b.strike) return "strike";
  if (v && b.type === "townhall") return "visitor";
  if (v?.kind === "wolves" && b.type === "woodcutter" && b.level >= 1) return "wolves";
  if (b.field && b.level >= 1 && now >= b.field.ripe) return "ripe";
  if (s.lastTheft?.id === b.id && !s.lastTheft.caught && now - s.lastTheft.at < HELD_MS) return "theft";
  return null;
}

/** Where a building's badge floats, in world pixels. */
export function badgeSpot(b: Building, kind: Badge) {
  const s = BUILDINGS[b.type].size;
  return P(b.x + s / 2, b.y + s / 2, kind === "visitor" ? 46 + s * 12 : 34 + s * 10);
}

/** A known site's marker keeps its size on the screen when the map is far away. */
export const siteRadius = (zoom: number) => 11 / Math.min(1, zoom);
export function siteSpot(plot: number) {
  const { px, py } = plotXY(plot);
  return P(px * PLOT + PLOT / 2, py * PLOT + PLOT / 2, 30);
}

export type Tapped = { building: Building; kind: Badge } | { plot: number; site: SiteKind; owned: boolean };

/** The badge under a tap, in world pixels. `slack` widens it for a finger. */
export function badgeAt(s: GameState, a: Analysis, now: number, wx: number, wy: number, zoom: number, slack: number): Tapped | null {
  const on = ([x, y]: readonly [number, number], r: number) => Math.hypot(wx - x, wy - y) <= r + slack;
  for (const k of siteMarks(s)) if (on(siteSpot(k.plot), siteRadius(zoom))) return { plot: k.plot, site: k.kind, owned: k.owned };
  let best: Tapped | null = null, front = -1;
  for (const b of s.buildings) {
    if (isWay(b.type) || b.x + b.y <= front) continue;
    const kind = badgeOn(s, a, b, now);
    if (kind && on(badgeSpot(b, kind), 12)) { best = { building: b, kind }; front = b.x + b.y; }
  }
  return best;
}
