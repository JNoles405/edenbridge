// Shaping the land: trees planted or felled, rock broken, ponds and canals dug,
// and dug water filled in again. It is paid for when it is marked, and a gang of
// labourers works through the squares one at a time, while the player is away as
// well. What they have changed lies over the generated map (terrain.ts), so every
// rule that looks at the ground sees it. The river itself stays as it was: boats
// and floods keep to it, and dug water never floods. Pure but for resolveGround,
// which changes the state it is given.

import { canAfford, pay, type Result } from "./commands";
import { BUILDINGS, MAP_SIZE, type BuildingType, type Resource, type ResourceBag, type Terrain } from "./config";
import { landOf, plotOf } from "./land";
import { wetPlot } from "./marsh";
import { plansOf } from "./plans";
import { advance, analyze, type GameState } from "./sim";
import { generateTerrain, squareKey, squareXY, terrainAt, terrainOf } from "./terrain";

export type Tool = "plant" | "clear" | "dig" | "fill";
/** One square to work on: `n` is its squareKey. */
export interface Groundwork { n: number; to: Terrain; ms: number }
export const TOOLS: Record<Tool, { icon: string; name: string; hint: string }> = {
  plant: { icon: "🌲", name: "Plant", hint: "Drag over open grass to plant trees. Woodcutters work faster beside trees" },
  clear: { icon: "🪓", name: "Clear", hint: "Drag over trees or rock to get open grass" },
  dig: { icon: "💧", name: "Dig", hint: "Drag over open grass for a pond or a canal. Farms and fisheries do better beside water" },
  fill: { icon: "⛰️", name: "Fill in", hint: "Drag over water you dug to make it grass again" },
};
export const TOOL_IDS = Object.keys(TOOLS) as Tool[];
export const SHAPE_TOWNHALL = 3;
export const MOST_GROUND = 120;
const S = 1000;
const footprintSize = (t: BuildingType) => BUILDINGS[t].size;
interface Work { to: Terrain; cost: ResourceBag; ms: number; /** What comes out of the ground when it is done. */ gives?: ResourceBag }
const WORK: Record<Tool, Partial<Record<Terrain, Work>>> = {
  plant: { grass: { to: "forest", cost: { coins: 30 }, ms: 40 * S } },
  clear: { forest: { to: "grass", cost: { coins: 15 }, ms: 20 * S, gives: { wood: 5 } }, rock: { to: "grass", cost: { coins: 40 }, ms: 60 * S, gives: { stone: 6 } } },
  dig: { grass: { to: "water", cost: { coins: 60 }, ms: 75 * S } },
  fill: { water: { to: "grass", cost: { coins: 40, stone: 5 }, ms: 45 * S } },
};

export const groundOf = (s: GameState): Groundwork[] => s.ground?.jobs ?? [];
const from = (map: Terrain[], n: number) => { const { x, y } = squareXY(n); return terrainAt(map, x, y)!; };
const at = (s: GameState, n: number) => from(terrainOf(s), n);
/** What the tool would do to this square, if it is the right kind of ground. */
export const workAt = (s: GameState, tool: Tool, x: number, y: number): Work | undefined => WORK[tool][at(s, squareKey(x, y))];

/** Why this square cannot be worked on, or null. */
export function shapeBlocker(s: GameState, tool: Tool, x: number, y: number): string | null {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return "Out of bounds";
  if (s.challenge) return "There is no time to shape the land here";
  const a = analyze(s), n = squareKey(x, y);
  if (a.townhallLevel < SHAPE_TOWNHALL) return `Labourers can be hired from Town Hall level ${SHAPE_TOWNHALL}`;
  if (!landOf(s).includes(plotOf(x, y))) return "Outside your land: buy that plot first";
  if (wetPlot(s, plotOf(x, y))) return "Marsh: drain this land first";
  if (groundOf(s).some((j) => j.n === n)) return "The labourers have this square on their list";
  if (groundOf(s).length >= MOST_GROUND) return "The labourers have enough to do: let them catch up";
  if (a.occupancy[y * MAP_SIZE + x]) return "Something stands there";
  if (plansOf(s).some((p) => x >= p.x && y >= p.y && planCovers(p, x, y))) return "A building is planned there";
  const w = workAt(s, tool, x, y), ground = at(s, n);
  if (!w) return tool === "clear" ? (ground === "grass" ? "This is open grass already" : "Fill in dug water instead") : tool === "fill" ? "Only water you dug can be filled in" : "This needs open grass: clear it first";
  if (tool === "fill" && from(generateTerrain(s.seed, s.island), n) === "water") return "The river and the lakes were here first: only water you dug can be filled in";
  if (!canAfford(s.resources, w.cost)) return "Not enough to pay the labourers";
  return null;
}
const planCovers = (p: { type: BuildingType; x: number; y: number }, x: number, y: number) => footprintSize(p.type) > Math.max(x - p.x, y - p.y);

export function shapeLand(state: GameState, tool: Tool, x: number, y: number, now: number): Result {
  const s = advance(state, now), why = shapeBlocker(s, tool, x, y);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), w = workAt(s, tool, x, y)!, job: Groundwork = { n: squareKey(x, y), to: w.to, ms: w.ms };
  pay(next, w.cost);
  if (next.ground) next.ground.jobs.push(job);
  else next.ground = { jobs: [job], until: now + job.ms };
  return { ok: true, state: next };
}

const toolFor = (from: Terrain, to: Terrain): Tool => (to === "forest" ? "plant" : to === "water" ? "dig" : from === "water" ? "fill" : "clear");
/** Send the labourers home: what they have not begun is paid back. */
export function stopGround(state: GameState, now: number): Result {
  const s = advance(state, now), [first, ...rest] = groundOf(s);
  if (!first) return { ok: false, error: "The labourers are idle" };
  const next = structuredClone(s);
  for (const j of rest) for (const [r, v] of Object.entries(WORK[toolFor(at(s, j.n), j.to)][at(s, j.n)]?.cost ?? {}) as [Resource, number][]) next.resources[r] += v;
  next.ground!.jobs = [first];
  return { ok: true, state: next };
}

/** When the labourers finish everything on their list. */
export const groundDone = (s: GameState) => (s.ground ? s.ground.until + s.ground.jobs.slice(1).reduce((n, j) => n + j.ms, 0) : s.time);
/** When the square they are on is finished. */
export const nextGround = (s: GameState, t: number) => (s.ground && s.ground.until > t ? s.ground.until : Infinity);

/** Finish the squares that are due at `t`, an event boundary in advance(). Changes `s`. */
export function resolveGround(s: GameState, t: number) {
  while (s.ground && s.ground.until <= t) {
    const [job, ...rest] = s.ground.jobs;
    const { x, y } = squareXY(job.n);
    const taken = s.buildings.some((b) => x >= b.x && y >= b.y && Math.max(x - b.x, y - b.y) < footprintSize(b.type));
    if (!taken) {
      const was = at(s, job.n), a = WORK[toolFor(was, job.to)][was];
      // A new object each time: the map made from it is remembered by it (terrain.ts).
      const shaped = { ...s.shaped, [job.n]: job.to };
      if (from(generateTerrain(s.seed, s.island), job.n) === job.to) delete shaped[job.n];
      s.shaped = shaped;
      const room = a?.gives ? analyze(s).storage : 0;
      for (const [r, v] of Object.entries(a?.gives ?? {}) as [Resource, number][]) s.resources[r] = Math.max(s.resources[r], Math.min(room, s.resources[r] + v));
      if (job.to !== "grass" && s.finds) s.finds.out = s.finds.out.filter((f) => f.x !== x || f.y !== y);
    }
    if (rest.length) s.ground = { jobs: rest, until: s.ground.until + rest[0].ms };
    else delete s.ground;
  }
}
