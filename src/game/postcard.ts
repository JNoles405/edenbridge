// What a visitor sees of another player's town: its land, buildings, people at
// work and the fair on its green, but not its stores. The server sends the card,
// and the visitor's browser draws the town from it. Pure.

import { neighbourStalls, type FairStall, type GuestFair, type HomeFair } from "./fairs";
import { BUILDINGS, type BuildingType } from "./config";
import { titleOf } from "./achievements";
import type { HallPiece } from "./hall";
import { analyze, newGame, type Building, type GameState } from "./sim";

const KEEP = ["workers", "construction", "form", "dress", "look", "paved", "gate", "gateLevel", "spec", "fine"] as const;
type Shown = Pick<Building, "id" | "type" | "level" | "x" | "y"> & Partial<Pick<Building, (typeof KEEP)[number]>>;

export interface Postcard {
  seed: number; island?: GameState["island"]; shaped?: GameState["shaped"]; land?: number[]; seasonEpoch?: number; crest?: GameState["crest"]; park?: GameState["park"]; quarters?: GameState["quarters"];
  buildings: Shown[];
  /** What stands in the Great Hall. */
  hall?: HallPiece[];
  title: string; residents: number; achievements: number; townhall: number;
}

export function postcardOf(s: GameState): Postcard {
  const a = analyze(s);
  return {
    seed: s.seed, island: s.island, shaped: s.shaped, land: s.land, seasonEpoch: s.seasonEpoch, crest: s.crest, park: s.park, quarters: s.quarters,
    buildings: s.buildings.map((b) => ({ id: b.id, type: b.type, level: b.level, x: b.x, y: b.y, ...Object.fromEntries(KEEP.filter((k) => b[k] !== undefined).map((k) => [k, b[k]])) })),
    ...(s.hall ? { hall: s.hall.out } : {}),
    title: titleOf(s).name, residents: a.residents, achievements: s.achievements?.length ?? 0, townhall: a.townhallLevel,
  };
}

/** The fair as the host's own map draws it, from what the server has. */
export const homeFair = (seed: number, f: GuestFair, stalls: (Pick<FairStall, "kind"> & { from?: string })[]): HomeFair =>
  ({ id: f.id, theme: f.theme, opensAt: f.opensAt, endsAt: f.endsAt, stalls: [...neighbourStalls(seed, f.id), ...stalls.map((x) => ({ from: x.from ?? "", kind: x.kind }))] });

/** A town to draw from its card: nothing going on in it but what the card says. */
export function townSeen(c: Postcard, name: string, fair: HomeFair | null, now: number): GameState {
  const base = newGame(c.seed, now, { island: c.island });
  // A newer save may hold a building this version does not know.
  const buildings = c.buildings.filter((b) => (b.type as string) in BUILDINGS) as (Shown & { type: BuildingType })[];
  return { ...base, shaped: c.shaped, land: c.land, seasonEpoch: c.seasonEpoch ?? base.seasonEpoch, crest: c.crest, park: c.park, quarters: c.quarters, name, buildings, ...(fair ? { guestFair: fair } : {}) };
}
