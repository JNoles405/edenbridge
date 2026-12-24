"use client";

import { PAVING, paveBlocker, pavePlan, pavedOf, pavedShare, streetOf, PAVE_HAUL, type Analysis, type Building, type GameState } from "@/game";
import { Cost } from "./ui";

/** What a road tile is paved with, and paving its street or the whole town (game/streets.ts). */
export function StreetView({ state, analysis, building, onPave }: { state: GameState; analysis: Analysis; building: Building; onPave: (id: number) => void }) {
  const grade = pavedOf(building), street = streetOf(state, analysis, building.id);
  const row = (id: number | undefined, name: string) => {
    const plan = pavePlan(state, analysis, id), why = paveBlocker(state, analysis, id);
    if (!plan) return null;
    return (
      <button key={name} disabled={!!why} onClick={() => onPave(id ?? 0)}
        className="mt-2 flex w-full flex-wrap items-center justify-between gap-x-2 rounded-lg bg-amber-300/20 px-2.5 py-2 text-left text-xs text-amber-100 hover:bg-amber-300/30 disabled:cursor-not-allowed disabled:opacity-60">
        <span>{name}, {plan.n < plan.of ? `${plan.n} of ${plan.of}` : plan.n} tile{plan.n === 1 ? "" : "s"}</span>
        {why && why !== "Not enough resources" ? <span>{why}</span> : <span className="flex items-center gap-1">{PAVING[plan.grade].name} <Cost cost={plan.cost} have={state.resources} size={15} /></span>}
      </button>
    );
  };
  return (
    <div className="mt-3 rounded-xl bg-white/5 p-3 text-sm">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold text-stone-100">{grade > 1 ? PAVING[grade].name : "Packed earth"}</span>
        <span className="text-[11px] text-stone-400">{Math.round(pavedShare(state) * 100)}% of the town is paved</span>
      </div>
      <p className="mt-1 text-xs text-stone-300">Homes on cobbles have {PAVING[2].harmony} more harmony, on flagstones {PAVING[3].harmony}. A workshop makes up to {PAVE_HAUL * 100}% more when its way to the Town Hall is cobbled, {PAVE_HAUL * 200}% when it is flagged.</p>
      {row(building.id, street.length > 1 ? "This street" : "This tile")}
      {row(undefined, "The whole town")}
    </div>
  );
}
