// How each scenario town starts (scenarios.ts has their rules).

import { BUILDINGS, SEASON_MS, isWay, type BuildingType, type ResourceBag } from "./config";
import { place } from "./commands";
import { suggestSpot } from "./guide";
import { layLane } from "./lanes";
import { madeSeason, madeStart, type Made } from "./made";
import { SCENARIOS, SCENARIO_IDS, bandAt, scenarioOf, troubleOf, type ScenarioId } from "./scenarios";
import { analyze, jobsAt, newGame, type GameState } from "./sim";
import { terrainAt, terrainOf, type Island } from "./terrain";
import { dayOf } from "./daily";
import { todayStart } from "./today";

const STARTS: Record<Exclude<ScenarioId, "daily" | "made">, { seed: number; island: Island; hall: number; purse: ResourceBag; built: BuildingType[] }> = {
  drowned: { seed: 41, island: "drowned", hall: 1, purse: { coins: 2600, wood: 900, stone: 500, planks: 250, bread: 260, grain: 60, fish: 60 }, built: [] },
  siege: { seed: 12, island: "river", hall: 3, purse: { coins: 1800, wood: 600, stone: 450, planks: 250, bread: 250, grain: 100, fish: 40 }, built: ["house", "house", "house", "house", "farm", "bakery", "fishery", "woodcutter", "quarry", "sawmill", "watchtower"] },
  fire: { seed: 52, island: "river", hall: 2, purse: { coins: 900, wood: 500, stone: 260, planks: 120, bread: 220, grain: 80, fish: 30 }, built: ["house", "house", "house", "house", "house", "house", "woodcutter", "woodcutter", "farm", "bakery", "quarry"] },
  plague: { seed: 33, island: "river", hall: 3, purse: { coins: 900, wood: 600, stone: 350, planks: 150, bread: 260, grain: 100, fish: 40 }, built: ["house", "house", "house", "house", "house", "house", "farm", "bakery", "fishery", "woodcutter", "quarry"] },
  rival: { seed: 64, island: "lakeland", hall: 2, purse: { coins: 1100, wood: 500, stone: 300, planks: 120, bread: 220, grain: 60, fish: 40 }, built: ["house", "house", "house", "woodcutter", "fishery"] },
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

/** Streets out from the hall on four sides, so that a town already full of houses is not shut in by them. */
function layStreets(s: GameState) {
  const land = terrainOf(s), hall = s.buildings[0], put = (x: number, y: number) => {
    if (terrainAt(land, x, y) !== "grass" && terrainAt(land, x, y) !== "forest") return false;
    if (!s.buildings.some((b) => isWay(b.type) && b.x === x && b.y === y)) s.buildings.push({ id: s.nextId++, type: "road", level: 1, x, y });
    return true;
  };
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 2; i <= 8; i++) if (!put(hall.x + 1 + dx * i, hall.y + 1 + dy * i)) break;
}

export function newScenarioTown(id: ScenarioId, now: number, made?: Made): GameState {
  if (id === "made" && !made) id = "drowned"; // never asked for without its rules
  const day = dayOf(now), d = id === "daily" ? todayStart(day) : id === "made" ? madeStart(made!) : STARTS[id];
  let s = newGame(d.seed, now, { island: d.island });
  s.buildings[0].level = d.hall;
  // The valley floods in spring, the siege is a summer's, and the hungry town is founded half an hour before the snow.
  // The great fire is a summer's too, and the race and the plague begin with the spring.
  s.seasonEpoch = id === "siege" || id === "fire" ? now - SEASON_MS : id === "made" ? madeSeason(made!, now) : id !== "hunger" ? now : now - 3 * SEASON_MS + 30 * 60_000;
  if (id === "fire" || id === "plague" || (id === "made" && d.built.length > 3)) layStreets(s);
  for (const type of d.built) s = raise(s, type, now);
  s.resources = { ...s.resources, ...d.purse };
  s.name = made?.name ?? SCENARIOS[id].name;
  s.goal = 999;
  s.challenge = { week: -1, goal: "residents", startedAt: now, scenario: { id, come: 0, lost: 0, hungry: 0, ...(id === "daily" ? { day } : {}), ...(id === "made" ? { made } : {}) } };
  // A village already: the crown sends no purse for it on the first tick.
  if (["siege", "fire", "plague"].includes(id) || (id === "made" && d.built.length > 3)) s.title = 1;
  if (troubleOf(scenarioOf(s)!) === "bands") s.raid = bandAt(s, 0);
  return s;
}

/** The most stars there are to earn. */
export const ALL_STARS = SCENARIO_IDS.length * 3;
