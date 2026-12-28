// Dice between players as a story: played on both stores, it must read the same.

import { DUEL_REST_MS, newGame, type DuelView } from "../game";
import { duelAction, duelsWaiting } from "./duel";
import { updateProfile, type SocialStore } from "./social";

const T0 = Date.UTC(2026, 0, 5);
export interface Told { ok: boolean; error?: string; won?: boolean; tell?: { to: string }; tables?: { id: number; name: string | null; left: boolean; view: DuelView | null }[]; asking?: { id: number }[]; open?: { id: number }[] }
export async function duelStory(store: SocialStore) {
  const out: Told[] = [], waits: number[][] = [];
  let now = T0, k = 0;
  // The same throws every time the story is told.
  const roll = () => { k = (k * 7 + 3) % 11; return k / 11; };
  const act = async (o: string, b: Record<string, unknown>) => { now += 1000; const r = (await duelAction(store, store, o, b, now, roll)) as unknown as Told; out.push(r); return r; };
  const wait = async () => { waits.push([await duelsWaiting(store, "ann"), await duelsWaiting(store, "bea")]); };
  for (const o of ["ann", "bea", "cy"]) await updateProfile(store, o, newGame(1, T0), `Town ${o}`, T0);
  await act("ann", { action: "duelAsk", owner: "ann" });
  await act("ann", { action: "duelAsk", owner: "bea" });
  await act("ann", { action: "duelAsk", owner: "bea" });
  await wait();
  const [{ id }] = (await act("bea", { action: "duels" })).asking!;
  await act("cy", { action: "duelJoin", id });
  await act("bea", { action: "duelJoin", id });
  await act("bea", { action: "duelJoin", id });
  await wait();
  await act("ann", { action: "duelBid", id, count: 1, face: 2 });
  await act("bea", { action: "duelCall", id });
  await act("cy", { action: "duelBid", id, count: 1, face: 2 });
  // Each says one more than the last until somebody will not have it.
  for (let n = 0; n < 60; n++) {
    const mover = (await act("ann", { action: "duels" })).tables!.find((t) => t.id === id)!.view!;
    if (mover.over) break;
    const o = mover.myTurn ? "ann" : "bea", all = mover.mine.length + mover.theirs, was = mover.said.at(-1);
    await act(o, was && was.count >= Math.min(3, all) ? { action: "duelCall", id } : { action: "duelBid", id, count: (was?.count ?? 0) + 1, face: 1 + (n % 6), habit: n % 9 });
  }
  await wait();
  await act("ann", { action: "duelPrize", id });
  await act("ann", { action: "duelPrize", id });
  await act("bea", { action: "duelPrize", id });
  await wait();
  // A table for anybody; whoever sits down says something, and the other never comes back.
  await act("cy", { action: "duelAsk" });
  await act("cy", { action: "duels" });
  const free = (await act("ann", { action: "duels" })).open![0].id;
  await act("ann", { action: "duelJoin", id: free });
  await act("ann", { action: "duelBid", id: free, count: 2, face: 4, habit: 1 });
  await act("ann", { action: "duelTake", id: free });
  now += DUEL_REST_MS;
  await act("ann", { action: "duels" });
  await act("ann", { action: "duelTake", id: free });
  await act("cy", { action: "duelPrize", id: free });
  // Three tables at most; one that nobody came to can be cleared.
  for (let n = 0; n < 4; n++) await act("bea", { action: "duelAsk" });
  await act("bea", { action: "duelDrop", id: (await act("bea", { action: "duels" })).tables![0].id });
  return { out, waits };
}
