// How each scenario town starts (scenarios.ts has their rules).

import { BUILDINGS, SEASON_MS, type BuildingType, type ResourceBag } from "./config";
import { place } from "./commands";
import { suggestSpot } from "./guide";
import { layLane } from "./lanes";
import { SCENARIOS, SCENARIO_IDS, bandAt, type ScenarioId } from "./scenarios";
import { analyze, jobsAt, newGame, type GameState } from "./sim";
import type { Island } from "./terrain";

const STARTS: Record<ScenarioId, { seed: number; island: Island; hall: number; purse: ResourceBag; built: BuildingType[] }> = {
  drowned: { seed: 41, island: "drowned", hall: 1, purse: { coins: 2600, wood: 900, stone: 500, planks: 250, bread: 260, grain: 60, fish: 60 }, built: [] },
  siege: { seed: 12, island: "river", hall: 3, purse: { coins: 1800, wood: 600, stone: 450, planks: 250, bread: 250, grain: 100, fish: 40 }, built: ["house", "house", "house", "house", "farm", "bakery", "fishery", "woodcutter", "quarry", "sawmill", "watchtower"] },
  hunger: { seed: 23, island: "highlands", hall: 2, purse: { coins: 2400, wood: 900, stone: 450, planks: 250, bread: 90, grain: 0, fish: 20 }, built: ["house", "house", "woodcutter", "fishery"] },
};

/** Puts a finished, staffed building where the steward would, with its road. */
function raise(s: GameState, type: BuildingType, now: number): GameState {
  const spot = suggestSpot(s, type), stores = { ...s.resources };
  if (!spot) return s;
  for (const r of ["coins", "wood", "stone", "planks"] as const) s.resources[r] = 1e6;
  let r = place(s, type, spot.x, spot.y, now);
  if (!r.ok) return { ...s, resources: stores };
  const b = r.state.buildings.at(-1)!, id = b.id;
  b.level = 1;
  delete b.construction;
  if (BUILDINGS[type].needsRoad) { const lane = layLane(r.state, id, now); if (lane.ok) r = lane; }
  const next = { ...r.state, resources: stores }, idle = analyze(next).idle, me = next.buildings.find((x) => x.id === id)!;
  if (BUILDINGS[type].workers) me.workers = Math.min(jobsAt(type, 1), idle);
  return next;
}

export function newScenarioTown(id: ScenarioId, now: number): GameState {
  const d = STARTS[id];
  let s = newGame(d.seed, now, { island: d.island });
  s.buildings[0].level = d.hall;
  // The valley floods in spring, the siege is a summer's, and the hungry town is founded half an hour before the snow.
  s.seasonEpoch = id === "drowned" ? now : id === "siege" ? now - SEASON_MS : now - 3 * SEASON_MS + 30 * 60_000;
  for (const type of d.built) s = raise(s, type, now);
  s.resources = { ...s.resources, ...d.purse };
  s.name = SCENARIOS[id].name;
  s.goal = 999;
  s.challenge = { week: -1, goal: "residents", startedAt: now, scenario: { id, come: 0, lost: 0, hungry: 0 } };
  // A village already: the crown sends no purse for it on the first tick.
  if (id === "siege") { s.title = 1; s.raid = bandAt(s, 0); }
  return s;
}

/** The most stars there are to earn. */
export const ALL_STARS = SCENARIO_IDS.length * 3;
