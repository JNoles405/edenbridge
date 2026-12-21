// Timelapse (photo mode): the town as it stood after its first N buildings,
// in the order they were put up (building ids only ever grow). Pure.

import type { GameState } from "./sim";

/** How many frames a timelapse takes, whatever the town's size. */
export const TIMELAPSE_FRAMES = 60;

/** The town with only its first `n` buildings, in build order. */
export function townAtStep(s: GameState, n: number): GameState {
  const order = [...s.buildings].sort((a, b) => a.id - b.id);
  return { ...s, buildings: order.slice(0, Math.max(1, n)) };
}

/** Buildings added per frame, so a timelapse lasts about TIMELAPSE_FRAMES frames. */
export const timelapseStep = (s: GameState) => Math.max(1, Math.ceil(s.buildings.length / TIMELAPSE_FRAMES));
