// What one square of road costs on each kind of ground.
import { BUILDINGS, type ResourceBag, type Terrain } from "./config";

/** Coins on top for felling the trees or breaking the rock. */
export const ROAD_CUT: Partial<Record<Terrain, number>> = { forest: 15, rock: 35 };
export const roadCostOn = (t: Terrain | undefined): ResourceBag => ({ ...BUILDINGS.road.cost, coins: (BUILDINGS.road.cost.coins ?? 0) + ((t && ROAD_CUT[t]) ?? 0) });
