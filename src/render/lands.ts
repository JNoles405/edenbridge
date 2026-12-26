// What grows and stands in each land (game/lands.ts): its own trees and rocks, one landmark, and small things about.
// All of it Blender models (scripts/props/edenbridge_lands.py). Where they stand follows from the land and the town; nothing is stored.

import { MAP_SIZE, type Analysis, type GameState, type Island, type TerrainMap } from "@/game";
import { hash } from "./draw";
import type { SpriteLook } from "./sprites";

type Look = SpriteLook | undefined;
type Own = "shore" | "dale" | "deepwood" | "fen";
const OWN: Partial<Record<Island, Own>> = { shore: "shore", dale: "dale", deepwood: "deepwood", fen: "fen" };

let here: Own | undefined;
/** Which land is being drawn: the renderer says so before each frame. */
export const drawLand = (island: Island | undefined) => { here = island && OWN[island]; };

export const landDrawn = () => here;

/** Trees that keep their needles; the rest turn and lose their leaves. */
const EVERGREEN = new Set(["lt_shore_0", "lt_shore_1", "lt_shore_2", "lt_dale_1", "lt_dale_2"]);

/** This land's own tree for a seed, or null where one of the common trees stands. */
export function landTree(seed: number, season: string): { key: string; look: Look } | null {
  if (!here || (seed * 613) % 1 > 0.84) return null;
  const r = (seed * 331) % 1, key = `lt_${here}_${here === "fen" ? (r < 0.42 ? 0 : r < 0.82 ? 1 : 2) : Math.min(2, Math.floor(r * 3))}`;
  const green = EVERGREEN.has(key), dead = key === "lt_fen_2";
  return { key, look: season === "winter" ? (green || dead ? "roofsnow" : "bare+roofsnow") : season === "autumn" && !green && !dead ? "autumn" : undefined };
}

/** This land's own rock, or null for a common one. */
export function landRock(seed: number): string | null {
  if (!here || (seed * 613) % 1 > (here === "dale" ? 0.6 : 0.75)) return null;
  const r = (seed * 331) % 1;
  return here === "dale" ? `lr_dale_${Math.min(2, Math.floor(r * 3))}` : `lr_${here === "shore" ? "shore" : "deepwood"}_${r < 0.5 ? 0 : 1}`;
}

/** The landmark stands on this kind of ground, as near as it can to this tile. */
const MARK: Record<Own, { on: "water" | "grass"; at: [number, number]; clear: number }> = {
  shore: { on: "water", at: [42, 30], clear: 1 }, dale: { on: "grass", at: [33, 13], clear: 1 }, deepwood: { on: "grass", at: [33, 14], clear: 1 }, fen: { on: "water", at: [33, 27], clear: 0 },
};
/** The small things: which ground, how many, how far apart. */
const ABOUT: Record<Own, { key: "a" | "b"; on: "water" | "grass"; many: number; apart: number }[]> = {
  shore: [{ key: "a", on: "water", many: 4, apart: 9 }, { key: "b", on: "grass", many: 4, apart: 8 }],
  dale: [{ key: "a", on: "grass", many: 5, apart: 9 }, { key: "b", on: "grass", many: 3, apart: 10 }],
  deepwood: [{ key: "a", on: "grass", many: 5, apart: 8 }, { key: "b", on: "grass", many: 2, apart: 12 }],
  fen: [{ key: "a", on: "water", many: 8, apart: 5 }, { key: "b", on: "grass", many: 4, apart: 9 }],
};
/** East of this no water is the river's. */
const PAST_RIVER = 19;

export interface LandThing { key: string; x: number; y: number }
let laid: { key: GameState["buildings"]; terrain: TerrainMap; things: LandThing[] } | null = null;

export function landThings(s: Pick<GameState, "island" | "buildings">, a: Pick<Analysis, "occupancy">, terrain: TerrainMap): LandThing[] {
  const land = s.island && OWN[s.island];
  if (!land) return [];
  if (laid?.key === s.buildings && laid.terrain === terrain) return laid.things;
  const n = MAP_SIZE, things: LandThing[] = [];
  const free = (x: number, y: number, on: string) => x > 0 && y > 0 && x < n - 1 && y < n - 1 && terrain[y * n + x] === on && !a.occupancy[y * n + x] && (on !== "water" || x > PAST_RIVER);
  const room = (x: number, y: number, on: string, r: number) => { for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) if (!free(x + p, y + q, on)) return false; return true; };
  /** A building right in front would hide it, and a small thing beside a door is in the way. */
  const quiet = (x: number, y: number) => ![[1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]].some(([p, q]) => a.occupancy[(y + q) * n + x + p]);
  const { on, at, clear } = MARK[land];
  let best: [number, number] | null = null, near = Infinity;
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const d = Math.hypot(x - at[0], y - at[1]);
    if (d < near && room(x, y, on, clear) && quiet(x, y)) { near = d; best = [x, y]; }
  }
  if (best) things.push({ key: `ll_${land}`, x: best[0], y: best[1] });
  for (const k of ABOUT[land]) {
    const spots: [number, number, number][] = [];
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) if (free(x, y, k.on) && quiet(x, y)) spots.push([x, y, hash(x + (k.key === "a" ? 0 : 97), y)]);
    let left = k.many;
    // The same order whatever is built, so that a new house moves the thing in its way and no other.
    for (const [x, y] of spots.sort((p, q) => p[2] - q[2])) {
      if (!left) break;
      if (things.some((o) => Math.hypot(o.x - x, o.y - y) < (o.key.endsWith(`_${k.key}`) ? k.apart : 3.5))) continue;
      things.push({ key: `ll_${land}_${k.key}`, x, y });
      left--;
    }
  }
  laid = { key: s.buildings, terrain, things };
  return things;
}
