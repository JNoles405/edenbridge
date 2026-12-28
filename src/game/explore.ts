// Exploring: the land past the town's plots hides special sites, seeded per
// plot, that only show once a scouting party has been there (or the plot is
// bought). A building whose corner stands on a known site's plot gets its
// bonus; a ruin pays once when found; a hot spring cheers the town once owned.
// Scouting takes SCOUT_MS and is settled at the end of advance(). Pure.

import { BUILDINGS, FIELD_TYPES, type BuildingType } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { roll } from "./fire";
import { PLOTS, START_HI, START_LO, landOf, plotAt, plotOf, plotXY } from "./land";
import type { Building, GameState } from "./sim";
import { advance } from "./sim";

export type SiteKind = "seam" | "meadow" | "grove" | "spring" | "ruin";
export const SITES: Record<SiteKind, { name: string; icon: string; text: string; types?: BuildingType[]; mult?: number; mood?: number }> = {
  seam: { name: "Rich seam", icon: "⛏️", text: "Quarries and mines here dig 40% more.", types: ["quarry", "mine"], mult: 1.4 },
  meadow: { name: "Fertile meadow", icon: "🌼", text: "Farms, hop gardens, orchards and sheep here yield 30% more.", types: FIELD_TYPES, mult: 1.3 },
  grove: { name: "Old grove", icon: "🌳", text: "Woodcutters here fell 30% more.", types: ["woodcutter"], mult: 1.3 },
  spring: { name: "Hot spring", icon: "♨️", text: "Owning it gives the town +4 mood.", mood: 4 },
  ruin: { name: "Old ruin", icon: "🏚️", text: "Treasure for whoever finds it first.", },
};
export const SCOUT_MS = 15 * 60_000;
export const SITE_CHANCE = 0.4;

const inStart = (p: number) => {
  const { px, py } = plotXY(p);
  return px >= START_LO && px <= START_HI && py >= START_LO && py <= START_HI;
};

/** The site hidden in a plot, if any (from the seed alone). */
export function siteAt(seed: number, plot: number): SiteKind | null {
  if (inStart(plot) || roll(seed, plot, 81) >= SITE_CHANCE) return null;
  const kinds = Object.keys(SITES) as SiteKind[];
  return kinds[Math.floor(roll(seed, plot, 82) * kinds.length)];
}

/** Plots whose site the town knows: explored or owned. */
export const knownPlots = (s: GameState) => new Set([...(s.explored ?? []), ...landOf(s)]);
/** Sites the town knows of, by plot. */
export function knownSites(s: GameState): { plot: number; kind: SiteKind; owned: boolean }[] {
  const own = new Set(landOf(s));
  return [...knownPlots(s)].flatMap((plot) => {
    const kind = siteAt(s.seed, plot);
    return kind ? [{ plot, kind, owned: own.has(plot) }] : [];
  });
}

/** A ruin on land that was bought before any scouts came: its treasure is still in it. */
export const ruinWaiting = (s: GameState, plot: number) => siteAt(s.seed, plot) === "ruin" && landOf(s).includes(plot) && !(s.explored ?? []).includes(plot);
/** The sites worth a marker on the map: a ruin that has been searched is only stones. */
export const siteMarks = (s: GameState) => knownSites(s).filter((k) => k.kind !== "ruin" || ruinWaiting(s, k.plot));
/** The coins in a ruin. */
export const ruinPay = (s: GameState) => 300 * (s.buildings.find((b) => b.type === "townhall")?.level ?? 1);

export function searchRuin(state: GameState, plot: number, now: number): Result {
  const s = advance(state, now);
  if (!ruinWaiting(s, plot)) return { ok: false, error: "There is no ruin here to search" };
  const next = structuredClone(s);
  reveal(next, plot, now, "The townsfolk searched");
  return { ok: true, state: next };
}

/** Plots in sight: owned, explored, or beside either. Beyond them lies fog. */
export function seenPlots(s: GameState) {
  const known = knownPlots(s), out = new Set(known);
  for (const p of known) {
    const { px, py } = plotXY(p);
    for (const [x, y] of [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]]) if (x >= 0 && y >= 0 && x < PLOTS && y < PLOTS) out.add(plotAt(x, y));
  }
  return out;
}
/** Plots a party can be sent to: in sight but not yet known. */
export const scoutable = (s: GameState) => [...seenPlots(s)].filter((p) => !knownPlots(s).has(p));

export function scoutCost(s: GameState) {
  return { coins: 120 * ((s.explored?.length ?? 0) + 1), bread: 20 };
}

export function siteMult(s: GameState, b: Building) {
  const kind = siteAt(s.seed, plotOf(b.x, b.y));
  if (!kind || !SITES[kind].types?.includes(b.type)) return 1;
  return knownPlots(s).has(plotOf(b.x, b.y)) ? SITES[kind].mult ?? 1 : 1;
}
export const springMood = (s: GameState) => knownSites(s).filter((k) => k.owned && k.kind === "spring").length * (SITES.spring.mood ?? 0);

export function scoutBlocker(s: GameState, plot: number): string | null {
  if (!Number.isInteger(plot) || plot < 0 || plot >= PLOTS * PLOTS) return "No such plot";
  if (s.scouting) return "A party is already out scouting";
  if (knownPlots(s).has(plot)) return "That land is already known";
  if (!scoutable(s).includes(plot)) return "Scout land next to land you know";
  const c = scoutCost(s);
  if (s.resources.coins < c.coins || s.resources.bread < c.bread) return `Needs ${c.coins} coins and ${c.bread} bread`;
  return null;
}

export function scout(state: GameState, plot: number, now: number): Result {
  const s = advance(state, now);
  const why = scoutBlocker(s, plot);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  const c = scoutCost(next);
  next.resources.coins -= c.coins;
  next.resources.bread -= c.bread;
  next.scouting = { plot, back: now + SCOUT_MS };
  return { ok: true, state: next };
}

/** Bring a scouting party home if it is due (mutates; called by advance). */
export function resolveScouting(s: GameState, now: number) {
  if (!s.scouting || s.scouting.back > now) return;
  const { plot, back } = s.scouting;
  delete s.scouting;
  reveal(s, plot, back, "The scouts found");
}

/** A piece of land becomes known, with whatever it holds (mutates). `who` starts the line in the chronicle. */
export function reveal(s: GameState, plot: number, back: number, who: string) {
  s.explored = [...(s.explored ?? []), plot];
  const kind = siteAt(s.seed, plot);
  if (!kind) chronicle(s, back, "The scouts came back from the borderlands: nothing out of the ordinary.");
  else if (kind === "ruin") {
    const coins = ruinPay(s);
    s.resources.coins += coins;
    s.reputation = (s.reputation ?? 0) + 2;
    chronicle(s, back, `${who} an old ruin, and the town has ${coins} coins of treasure from it.`);
  } else chronicle(s, back, `${who} a ${SITES[kind].name.toLowerCase()}. ${SITES[kind].text}`);
}

export const siteTypesText = (kind: SiteKind) => (SITES[kind].types ?? []).map((t) => BUILDINGS[t].name.toLowerCase()).join(", ");
