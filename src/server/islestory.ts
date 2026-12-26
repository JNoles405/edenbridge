// The shared island as a story: played on both stores, it must read the same.

import { newGame } from "../game";
import { memoryStore } from "./cities";
import { socialAction, updateProfile, type SocialStore } from "./social";

const T0 = Date.UTC(2026, 0, 5), H = 3_600_000;
export async function isleStory(store: SocialStore) {
  const cities = memoryStore(), out: unknown[] = [];
  const act = async (o: string, b: Record<string, unknown>, now: number) => { const r = await socialAction(store, cities, o, b, now); out.push(r); return r as Record<string, unknown> & { ok: boolean }; };
  for (const o of ["ann", "bea", "cy"]) await updateProfile(store, o, newGame(1, T0), `Town ${o}`, T0);
  await act("ann", { action: "isle" }, T0);
  await act("ann", { action: "isleBegin", name: "x" }, T0);
  await act("ann", { action: "isleBegin", name: "  Gull   Rock " }, T0);
  await act("ann", { action: "isleBegin", name: "Another" }, T0);
  await act("bea", { action: "isleAnswer", id: 1, yes: true }, T0);
  await act("ann", { action: "isleAsk", owner: "nobody" }, T0);
  await act("ann", { action: "isleAsk", owner: "bea" }, T0);
  await act("bea", { action: "isle" }, T0);
  await act("bea", { action: "isleAnswer", id: 1, yes: true }, T0 + 1);
  await act("cy", { action: "isleAnswer", id: 1, yes: true }, T0 + 2);
  // Both build in the same moment: neither building is lost.
  await Promise.all([act("ann", { action: "isleAct", act: { do: "build", type: "kcabin", x: 20, y: 23 } }, T0 + 3), act("bea", { action: "isleAct", act: { do: "build", type: "korchard", x: 20, y: 25 } }, T0 + 3)]);
  await act("bea", { action: "isleAct", act: { do: "build", type: "kloom", x: 27, y: 23 } }, T0 + 4);
  await act("bea", { action: "isleBoat" }, T0 + 5);
  await act("bea", { action: "isleBoat" }, T0 + 6 * H);
  await act("bea", { action: "isleBoat" }, T0 + 6 * H);
  await act("ann", { action: "isleBoat" }, T0 + 7 * H);
  await act("ann", { action: "isleLeave" }, T0 + 8 * H);
  await act("bea", { action: "isle" }, T0 + 8 * H);
  await act("bea", { action: "isleAsk", owner: "cy" }, T0 + 8 * H);
  await act("cy", { action: "isleAnswer", id: 1, yes: false }, T0 + 8 * H);
  await act("bea", { action: "isleAsk", owner: "cy" }, T0 + 8 * H);
  await act("cy", { action: "isleAnswer", id: 1, yes: true }, T0 + 9 * H);
  return out;
}
