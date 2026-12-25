// The weekly challenge town: a separate small town on a map everyone shares
// for the week (the seed and island come from the week number), with one goal
// to reach as fast as possible. It starts with a fuller purse so the week's
// puzzle is about planning, not waiting. The player's own town is untouched:
// a challenge town carries `state.challenge`, and the game saves it under its
// own key. Pure: time comes in as `now`.

import { isWay } from "./config";
import { roll } from "./fire";
import { advance, analyze, newGame, type Analysis, type GameState } from "./sim";
import { ISLANDS, type HomeIsland } from "./terrain";
import type { ScenarioRun } from "./scenarios";
import { weekEndsAt, weekOf } from "./weekly";

export type ChallengeGoal = "residents" | "townhall" | "coins" | "buildings";

export const CHALLENGE_GOALS: Record<ChallengeGoal, { icon: string; text: string; target: number; have: (s: GameState, a: Analysis) => number }> = {
  residents: { icon: "👥", text: "Reach 60 residents", target: 60, have: (_s, a) => a.residents },
  townhall: { icon: "🏛️", text: "Raise the Town Hall to level 3", target: 3, have: (_s, a) => a.townhallLevel },
  coins: { icon: "🪙", text: "Hold 8,000 coins", target: 8000, have: (s) => Math.floor(s.resources.coins) },
  buildings: { icon: "🏗️", text: "Put up 20 buildings (not roads)", target: 20, have: (s) => s.buildings.filter((b) => !isWay(b.type) && b.type !== "townhall" && b.level >= 1).length },
};
const GOAL_IDS = Object.keys(CHALLENGE_GOALS) as ChallengeGoal[];
const ISLAND_IDS = Object.keys(ISLANDS) as HomeIsland[];

/** What every challenge town starts with on top of a new town's goods. */
export const CHALLENGE_PURSE = { coins: 2500, wood: 600, stone: 300, planks: 150, bread: 200 } as const;

export interface Challenge {
  /** The week it belongs to; -1 for a scenario. */
  week: number;
  goal: ChallengeGoal;
  /** This is not the week's challenge but a scenario (scenarios.ts). */
  scenario?: ScenarioRun;
  startedAt: number;
  /** When the goal was first met (ms since epoch). */
  doneAt?: number;
}

/** This week's shared map and goal. */
export function weeklyChallenge(now: number) {
  const week = weekOf(now);
  return {
    week,
    seed: Math.floor(roll(week, 7171) * 2 ** 31),
    island: ISLAND_IDS[Math.floor(roll(week, 7172) * ISLAND_IDS.length)] ?? "river",
    goal: GOAL_IDS[Math.floor(roll(week, 7173) * GOAL_IDS.length)] ?? "residents",
    endsAt: weekEndsAt(now),
  };
}

/** A fresh challenge town for this week. */
export function newChallengeTown(now: number): GameState {
  const c = weeklyChallenge(now);
  const s = newGame(c.seed, now, { island: c.island });
  for (const [r, v] of Object.entries(CHALLENGE_PURSE)) s.resources[r as keyof typeof s.resources] += v;
  s.name = `Challenge, week ${c.week + 1}`;
  s.goal = 999; // no guided goals in a challenge town
  s.challenge = { week: c.week, goal: c.goal, startedAt: now };
  return s;
}

/** Progress towards the goal: [have, target]. */
export function challengeProgress(s: GameState, a: Analysis = analyze(s)): [number, number] {
  const g = CHALLENGE_GOALS[s.challenge?.goal ?? "residents"];
  return [Math.min(g.target, g.have(s, a)), g.target];
}

/** Whether a saved challenge town belongs to the week of `now` (else it is over and a new one starts). */
export const challengeCurrent = (s: GameState | null, now: number) => !!s?.challenge && s.challenge.week === weekOf(now);

/** Mark the goal met the first time it is. Mutates; called at the end of advance(). */
export function resolveChallenge(s: GameState, now: number) {
  const c = s.challenge;
  if (!c || c.scenario || c.doneAt || c.week !== weekOf(c.startedAt)) return;
  const [have, want] = challengeProgress(s);
  if (have >= want) s.challenge = { ...c, doneAt: now };
}

/** Time taken, in ms, or null while the goal is unmet. */
export const challengeTime = (s: GameState) => (s.challenge?.doneAt ? s.challenge.doneAt - s.challenge.startedAt : null);

/** Advance a challenge town, and say whether this tick met the goal. */
export function tickChallenge(s: GameState, now: number): { state: GameState; justDone: boolean } {
  const next = advance(s, now);
  return { state: next, justDone: !s.challenge?.doneAt && !!next.challenge?.doneAt };
}
