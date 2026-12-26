// The weekend contest as a story: played on both stores, it must read the same.

import { newGame } from "../game";
import { memoryStore } from "./cities";
import { socialAction, updateProfile, type SocialStore } from "./social";

const MON = Date.UTC(2026, 0, 5), H = 3_600_000, D = 24 * H, FRI = MON + 4 * D;

export async function tourStory(store: SocialStore) {
  const cities = memoryStore(), out: unknown[] = [];
  const act = async (o: string, b: Record<string, unknown>, now: number) => { const r = await socialAction(store, cities, o, b, now); out.push(r); return r as Record<string, unknown> & { ok: boolean }; };
  for (const o of ["ann", "bea", "cy", "dov"]) await updateProfile(store, o, newGame(1, MON), `Town ${o}`, MON);
  await act("ann", { action: "createGuild", name: "Oarsmen", tag: "OAR" }, MON);
  await act("bea", { action: "joinGuild", id: ((await act("ann", { action: "guilds" }, MON)).guilds as { id: number }[])[0].id }, MON);
  await act("ann", { action: "tour" }, MON);
  await act("ann", { action: "tourPlay", score: 40 }, MON);
  await act("ann", { action: "tourPlay", score: -4 }, FRI);
  // Two of one guild share a seat; a town alone has its own; a stranger has none.
  await act("ann", { action: "tourPlay", score: 9999 }, FRI);
  await act("bea", { action: "tourPlay", score: 30 }, FRI + 1);
  await act("cy", { action: "tourPlay", score: 0 }, FRI + 2);
  for (let i = 0; i < 3; i++) await act("bea", { action: "tourPlay", score: 20 + i * 20 }, FRI + 3);
  // Leaving the guild does not move a player who has played.
  await act("bea", { action: "leaveGuild" }, FRI + 4);
  await act("bea", { action: "tour" }, FRI + 5);
  await act("eve", { action: "tourPlay", score: 5 }, FRI + 5);
  await act("cy", { action: "tourPlay", score: 50 }, FRI + D);
  await act("ann", { action: "tourPlay", score: 9999 }, FRI + D);
  // A newcomer on Saturday takes over a valley team that is still in.
  await act("dov", { action: "tourPlay", score: 9999 }, FRI + D + 1);
  await act("ann", { action: "tourPlay", score: 9999 }, FRI + 2 * D);
  await act("dov", { action: "tourPlay", score: 12 }, FRI + 2 * D);
  await act("ann", { action: "claimTour" }, FRI + 2 * D);
  for (const o of ["ann", "bea", "cy", "dov", "ann"]) await act(o, { action: "claimTour" }, FRI + 3 * D);
  await act("ann", { action: "tour" }, FRI + 3 * D);
  return out;
}
