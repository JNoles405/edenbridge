"use client";

// The night watch, in the info panel of a watch house.

import { RESOURCE_META, THEFT_TALK_MS, theftChance, watchReach, watchedHomes, type Building, type GameState } from "@/game";

import { Rich } from "./glyph";
export function WatchView({ state, building, now }: { state: GameState; building: Building; now: number }) {
  const l = state.lastTheft, risk = theftChance(state);
  return (
    <div className="mt-3 space-y-1 rounded-xl tile p-3 text-sm">
      <div className="flex justify-between"><span><Rich>🏮 Keeps watch over</Rich></span><span className="tabular-nums">{watchReach(building.level)} tiles round</span></div>
      <div className="flex justify-between text-stone-400"><span>Homes watched in town</span><span className="tabular-nums">{Math.round(watchedHomes(state) * 100)}%</span></div>
      <div className="flex justify-between text-stone-400"><span>A thief tries, every 3 hours</span><span className="tabular-nums">{Math.round(risk * 100)}%</span></div>
      <div className="flex justify-between text-stone-400"><span>Thieves caught so far</span><span className="tabular-nums">{state.thievesCaught ?? 0}</span></div>
      {!(building.workers ?? 0) && <p className="text-xs text-amber-300">Nobody is on duty: give the watch house workers.</p>}
      {l && now - l.at < THEFT_TALK_MS && <p className="text-xs text-stone-400">{l.caught ? `The last thief was caught and fined ${l.n} coins.` : `The last thief got away with ${l.n} ${RESOURCE_META[l.res].label.toLowerCase()}.`}</p>}
    </div>
  );
}
