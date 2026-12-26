// How far new players get. Each device reports each step once, as a bare name
// with nothing about who or where; the server only adds one to a number.
// Pure: which steps a town has reached. components/tally.ts does the sending.

import type { GameState } from "./sim";

/** Steps in the order most people meet them. Only a device that began with a new town counts them. */
export const MILESTONES = {
  open: "Opened the game", act: "Built something", min5: "Played 5 minutes", min15: "Played 15 minutes", th2: "Reached Town Hall 2", hour: "Played an hour",
  th3: "Reached Town Hall 3", th4: "Reached Town Hall 4", th6: "Reached Town Hall 6", signin: "Signed in", back1: "Came back the next day", back7: "Came back after a week",
} as const;
export type Milestone = keyof typeof MILESTONES;
export const MILESTONE_IDS = Object.keys(MILESTONES) as Milestone[];
/** "day": this device played today, whoever's it is. */
export type Count = Milestone | "day";
export const isCount = (v: unknown): v is Count => v === "day" || (typeof v === "string" && Object.hasOwn(MILESTONES, v));

/** What a device remembers of its own steps. */
export interface Trail {
  /** The town was new when counting began. */
  fresh: boolean;
  first: number;
  /** The last day it was counted as playing. */
  day: number;
  minutes: number;
  /** Buildings on the first look. */
  began: number;
  sent: Milestone[];
}
const hallOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;
export const newTrail = (s: GameState, today: number): Trail => ({ fresh: hallOf(s) <= 1 && s.buildings.length <= 30, first: today, day: -1, minutes: 0, began: s.buildings.length, sent: [] });

/** What to report now, and the trail once that is done. */
export function countSteps(t: Trail, s: GameState, today: number, signedIn: boolean): { counts: Count[]; trail: Trail } {
  const counts: Count[] = t.day === today ? [] : ["day"], hall = hallOf(s), away = today - t.first;
  const is: Record<Milestone, boolean> = {
    open: true, act: s.buildings.length > t.began, min5: t.minutes >= 5, min15: t.minutes >= 15, hour: t.minutes >= 60,
    th2: hall >= 2, th3: hall >= 3, th4: hall >= 4, th6: hall >= 6, signin: signedIn, back1: away === 1, back7: away >= 7 && away <= 13,
  };
  const steps = t.fresh ? MILESTONE_IDS.filter((k) => is[k] && !t.sent.includes(k)) : [];
  return { counts: [...counts, ...steps], trail: { ...t, day: today, sent: [...t.sent, ...steps] } };
}
