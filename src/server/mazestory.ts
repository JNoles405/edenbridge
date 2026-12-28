// Mazes between players as a story: played on both stores, it must read the same.

import { growMaze, newGame, parOf, readMaze } from "../game";
import { memoryStore } from "./cities";
import { socialAction, updateProfile, type SocialStore } from "./social";

const T0 = Date.UTC(2026, 0, 5);
export async function mazeStory(store: SocialStore) {
  const cities = memoryStore(), out: unknown[] = [], plan = growMaze(5), par = parOf(readMaze(plan)!);
  const act = async (o: string, b: Record<string, unknown>) => { out.push(await socialAction(store, cities, o, b, T0 + out.length)); };
  for (const o of ["ann", "bea", "cy"]) await updateProfile(store, o, newGame(1, T0), `Town ${o}`, T0);
  await act("ann", { action: "mazeOpen", plan: "0.zz" });
  await act("ann", { action: "mazeOpen", plan });
  await act("bea", { action: "mazes" });
  await act("bea", { action: "maze", owner: "ann" });
  await act("bea", { action: "mazeRun", owner: "ann", plan, ms: 900 });
  await act("bea", { action: "mazeRun", owner: "ann", plan, ms: par });
  await act("cy", { action: "mazeRun", owner: "ann", plan, ms: par - 2000 });
  await act("bea", { action: "mazeRun", owner: "ann", plan, ms: par + 5000 });
  await act("ann", { action: "mazeRun", owner: "ann", plan, ms: par });
  await act("ann", { action: "mazeThanks" });
  await act("ann", { action: "mazeThanks" });
  await act("ann", { action: "mazes" });
  await act("ann", { action: "mazeOpen", plan });
  await act("ann", { action: "mazes" });
  await act("ann", { action: "mazeOpen", plan: growMaze(6) });
  await act("cy", { action: "mazeRun", owner: "ann", plan, ms: par });
  await act("bea", { action: "mazes" });
  await act("ann", { action: "mazeShut" });
  await act("bea", { action: "maze", owner: "ann" });
  return out;
}
