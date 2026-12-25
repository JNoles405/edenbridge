// Scenarios: separate towns, each with one set trouble, an ending and up to
// three stars. A scenario town is a challenge town (challenge.ts) that carries
// `challenge.scenario`, so everything kept out of a challenge town (honours,
// favours, finds, the rival lord) is kept out of it too, and it is saved under
// its own key: the player's own town is never touched. How each town starts is
// in scenariostart.ts. Pure.

import type { BuildingType } from "./config";
import { chronicle } from "./chronicle";
import { floodRisk } from "./floods";
import type { Analysis, GameState } from "./sim";

export type ScenarioId = "drowned" | "siege" | "hunger";
export const SCENARIO_IDS: ScenarioId[] = ["drowned", "siege", "hunger"];
const MIN = 60_000;

export interface ScenarioRun {
  id: ScenarioId;
  /** Troubles that have come so far (floods or bands). */
  come: number;
  /** Buildings flooded, or bands that broke in. */
  lost: number;
  /** How long the town has gone hungry, in ms. */
  hungry: number;
  /** Set when it ends: when, the stars, and one line on how it went. */
  over?: { at: number; stars: number; how: string };
}

export interface Scenario {
  name: string;
  icon: string;
  /** What has gone wrong, and what is asked. */
  story: string;
  task: string;
  minutes: number;
  /** What cannot be built here, and why. */
  ban: BuildingType[];
  why?: string;
  /** Good to know before starting. */
  tips: string[];
  stars: { text: string; met: (r: ScenarioRun, a: Analysis) => boolean }[];
  /** When the next trouble comes, in minutes from the start, and what to call it. */
  trouble?: { at: number[]; name: string };
}

/** Minutes the water stands in this valley: it is quick to rise and quick to fall. */
export const TIDE_MINUTES = 8;
/** The strength of each band of the siege. */
export const SIEGE_BANDS = [30, 50, 75, 105, 140, 160];
/** The town falls when this many have broken in. */
export const SIEGE_FALLS = 3;

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  drowned: {
    name: "The drowned valley", icon: "🌊", minutes: 110, ban: [],
    story: "The dam upriver is gone. What is left of the valley is islands, and the water has not finished rising.",
    task: "House as many people as you can before the waters settle.",
    tips: ["Whatever stands beside the water floods, unless a levee is within 3 tiles.", "Bridges reach the other islands, from Town Hall level 2."],
    trouble: { at: [15, 35, 55, 75, 95], name: "The water rises" },
    stars: [
      { text: "40 people housed at the end", met: (_, a) => a.residents >= 40 },
      { text: "80 people housed at the end", met: (_, a) => a.residents >= 80 },
      { text: "40 people, and no more than 3 buildings flooded", met: (r, a) => a.residents >= 40 && r.lost <= 3 },
    ],
  },
  siege: {
    name: "The long siege", icon: "🛡️", minutes: 75, ban: [],
    story: "The king's army is a week away and every bandit in the hills knows it. Six bands are coming, each stronger than the last.",
    task: `Hold the town through six bands. If ${SIEGE_FALLS} break in, it falls.`,
    tips: ["Towers with a full crew defend the town, and higher ones defend it better.", "Walls and a militia help too. The raid notice shows both sides' strength."],
    trouble: { at: [15, 27, 39, 51, 63, 75], name: "The next band" },
    stars: [
      { text: "The town still stands at the end", met: (r) => r.lost < SIEGE_FALLS },
      { text: "No more than one band broke in", met: (r) => r.lost <= 1 },
      { text: "Nobody broke in", met: (r) => r.lost === 0 },
    ],
  },
  hunger: {
    name: "A winter without fields", icon: "❄️", minutes: 150, ban: ["farm", "orchard", "dairy", "hopfarm", "apiary"], why: "Nothing grows in this rock",
    story: "Snow is half an hour off, there is no soil in these hills, and the last of the bread is in the store.",
    task: "Bring the town through to spring: fish, hunt and trade, for no field will feed you.",
    tips: ["Fisheries catch less once the river freezes. The Hunting Lodge does not mind the snow.", "Homes burn wood all winter. Cold ones lose heart."],
    stars: [
      { text: "70 people see the spring", met: (_, a) => a.residents >= 70 },
      { text: "140 people see the spring", met: (_, a) => a.residents >= 140 },
      { text: "70 people, hungry for no more than 10 minutes in all", met: (r, a) => a.residents >= 70 && r.hungry <= 10 * MIN },
    ],
  },
};

export const scenarioOf = (s: Pick<GameState, "challenge">) => s.challenge?.scenario;
const started = (s: GameState) => s.challenge!.startedAt;
export const scenarioEnds = (s: GameState) => started(s) + SCENARIOS[scenarioOf(s)!.id].minutes * MIN;
/** When the next flood or band comes, or null when no more will. */
export function nextTrouble(s: GameState): number | null {
  const r = scenarioOf(s), m = r && !r.over ? SCENARIOS[r.id].trouble?.at[r.come] : undefined;
  return m === undefined ? null : started(s) + m * MIN;
}
/** The first moment after `t` that this scenario cares about. */
export function nextScenario(s: GameState, t: number): number {
  const r = scenarioOf(s);
  if (!r || r.over) return Infinity;
  const next = Math.min(scenarioEnds(s), nextTrouble(s) ?? Infinity);
  return next > t ? next : Infinity;
}
/** Why it cannot be built in this scenario, or null. */
export function scenarioBan(s: GameState, type: BuildingType): string | null {
  const r = scenarioOf(s);
  return r && SCENARIOS[r.id].ban.includes(type) ? SCENARIOS[r.id].why! : null;
}
/** Which stars the town would have if it ended now. */
export const starsNow = (s: GameState, a: Analysis) => { const r = scenarioOf(s)!; return SCENARIOS[r.id].stars.map((x) => x.met(r, a)); };
/** The strength of band `n`, and when it comes: the one on the road is always known. */
export const bandAt = (s: GameState, n: number) => ({ at: started(s) + SCENARIOS.siege.trouble!.at[n] * MIN, strength: SIEGE_BANDS[n] });

/**
 * The flood or the end of a scenario at `t`, an event boundary in advance().
 * `held` is what became of a band that arrived at `t`, if one did. Mutates `s`.
 */
export function resolveScenario(s: GameState, a: Analysis, t: number, held?: boolean) {
  const r = scenarioOf(s);
  if (!r || r.over) return;
  if (r.id === "siege" && held !== undefined) {
    r.come++;
    if (!held) r.lost++;
    if (r.come < SIEGE_BANDS.length && r.lost < SIEGE_FALLS) s.raid = bandAt(s, r.come);
  }
  if (r.id === "drowned") while ((nextTrouble(s) ?? Infinity) <= t) {
    r.come++;
    const under = s.buildings.filter((b) => b.level >= 1 && !b.flood && floodRisk(s, b));
    for (const b of under) b.flood = { since: t, endsAt: t + TIDE_MINUTES * MIN };
    r.lost += under.length;
    chronicle(s, t, under.length ? `The water rose over ${under.length === 1 ? "one building" : `${under.length} buildings`}.` : "The water rose, and the levees held.");
  }
  const fallen = r.id === "siege" && r.lost >= SIEGE_FALLS;
  if (!fallen && t < scenarioEnds(s)) return;
  const met = starsNow(s, a), stars = met.filter(Boolean).length;
  r.over = { at: t, stars, how: fallen ? "The third band broke the gates, and the town fell." : stars === 3 ? "They will tell this one for years." : stars ? "It is over, and the town is still here." : "It is over, but not the way anyone hoped." };
  delete s.raid;
  chronicle(s, t, r.over.how);
}

/** The town's clock stops while the player is away: every moment in the save moves on by the time missed. */
export function wake(saved: GameState, now: number): GameState {
  const by = now - saved.time;
  // Moments are the only numbers this large in a save (ms since 1970 have thirteen digits).
  const move = (v: unknown): unknown => typeof v === "number" ? (v > 1e12 && Number.isFinite(v) ? v + by : v) : Array.isArray(v) ? v.map(move) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, move(x)])) : v;
  return by > 0 ? (move(saved) as GameState) : saved;
}
