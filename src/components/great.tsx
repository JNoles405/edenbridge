"use client";

// The panels of the animal park (game/animals.ts) and of the great works (game/works.ts).

import {
  ANIMALS, ANIMAL_IDS, PAIR_MAX, PARK_MOOD, RESOURCE_META, STAGE_HOURS, WORKS, WORK_TOP, canAfford, homeless, housed, parkMood, penBlocker, pensAt, rescued, stageOf, stillWanted, workEffect,
  type AnimalId, type Building, type GameState, type Resource, type Work,
} from "@/game";
import { ResIcon } from "./goods";
import { Cost, fmt } from "./ui";

export function ParkView({ state, building, open, onPen, onExpedition }: { state: GameState; building: Building; /** A road reaches it. */ open: boolean; onPen: (a: AnimalId) => void; onExpedition: () => void }) {
  const homes = state.park?.homes ?? [], pens = pensAt(building.level), wait = homeless(state), met = ANIMAL_IDS.filter((a) => (state.park?.found[a] ?? 0) > 0).length, all = rescued(state) >= ANIMAL_IDS.length * PAIR_MAX;
  return (
    <div className="mt-3 rounded-xl bg-white/5 p-3 text-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-stone-100">The animals</span>
        <span className="text-xs tabular-nums text-stone-400">{homes.length} of {pens} pens used</span>
      </div>
      {homes.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {homes.map((a) => {
            const x = ANIMALS[a], n = state.park!.found[a] ?? 0;
            return (
              <li key={a}>
                <div className="flex justify-between gap-2"><span className="text-stone-100">{x.icon} {x.name}</span><span className="text-xs text-stone-300">{x.names.slice(0, n).join(" and ")}</span></div>
                <p className="text-xs text-stone-400">{x.text}</p>
              </li>
            );
          })}
        </ul>
      )}
      {wait.map((a) => {
        const x = ANIMALS[a], why = penBlocker(state, a), short = why && !canAfford(state.resources, x.cost) && homes.length < pens;
        return (
          <div key={a} className="mt-2 rounded-lg bg-amber-300/10 p-2">
            <div className="text-stone-100">{x.icon} {x.names[0]} the {x.name.toLowerCase()} is waiting</div>
            <p className="mb-1.5 text-xs text-stone-300">Needs {x.home}.</p>
            <Cost cost={x.cost} have={state.resources} size={17} />
            <button disabled={!!why} onClick={() => onPen(a)} className="mt-2 w-full rounded-lg bg-amber-300/25 py-1.5 text-xs font-semibold text-amber-50 hover:bg-amber-300/35 disabled:cursor-not-allowed disabled:opacity-50">{why ? (short ? "Not enough materials yet" : why) : "Build a home"}</button>
          </div>
        );
      })}
      <p className="mt-2 text-xs text-stone-400">
        {housed(state) ? `Every kind with a home adds +${PARK_MOOD} mood while the park has keepers and a road (+${open ? parkMood(state) : 0} now), and every animal brings more visitors.` : "Until an animal lives here, nobody pays to come in."}
        {met < ANIMAL_IDS.length ? ` ${ANIMAL_IDS.length - met} kinds are still out in the hills.` : all ? " You have found every one." : " Some are still missing a mate."}
      </p>
      {!all && <button onClick={onExpedition} className="mt-2 w-full rounded-lg bg-sky-400/20 py-1.5 text-xs text-sky-100 hover:bg-sky-400/30">🗺️ Send an expedition to look for more</button>}
    </div>
  );
}

export function WorkView({ state, building, onGive }: { state: GameState; building: Building; onGive: (goods: Resource[]) => void }) {
  const w = building.type as Work, W = WORKS[w], stage = stageOf(building), rows = stillWanted(state, building);
  const can = rows.filter(([r, g, n]) => g < n && state.resources[r] >= 1).map(([r]) => r);
  return (
    <div className="mt-3 rounded-xl bg-white/5 p-3 text-sm">
      <ol className="mb-2 grid grid-cols-4 gap-1" aria-label={`${building.level - 1} of ${W.stages.length} stages finished`}>
        {W.stages.map((s, i) => <li key={s.name} title={s.name} className={`h-1.5 rounded-full ${i < building.level - 1 ? "bg-amber-300" : i === building.level - 1 ? "bg-amber-300/40" : "bg-white/10"}`} />)}
      </ol>
      <div className="flex justify-between gap-2 text-xs text-stone-300">
        <span>For the whole town</span>
        <span className="tabular-nums text-amber-200">{building.level > 1 ? workEffect(w, building.level) : "nothing yet"}{building.level < WORK_TOP ? ` → ${workEffect(w, building.level + 1)}` : ""}</span>
      </div>
      {stage ? (
        <>
          <p className="mt-3 font-semibold text-stone-100">Stage {building.level} of {W.stages.length}: {stage.name}</p>
          <ul className="mt-2 space-y-2">
            {rows.map(([r, g, n]) => (
              <li key={r}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 text-stone-100"><ResIcon r={r} size={18} />{RESOURCE_META[r].label}</span>
                  <span className="ml-auto tabular-nums text-stone-300">{fmt(g)} / {fmt(n)}</span>
                  {g >= n ? <span className="w-12 text-center text-emerald-300">✓</span>
                    : <button disabled={state.resources[r] < 1} title={`You have ${fmt(state.resources[r])}`} onClick={() => onGive([r])} className="w-12 rounded-md bg-amber-300/25 py-0.5 font-semibold text-amber-50 hover:bg-amber-300/35 disabled:opacity-40">Give</button>}
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40"><div className={`h-full rounded-full ${g >= n ? "bg-emerald-400" : "bg-amber-300"}`} style={{ width: `${Math.min(100, (g / n) * 100)}%` }} /></div>
              </li>
            ))}
          </ul>
          <button disabled={!can.length} onClick={() => onGive(can)} className="mt-3 w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-2 font-semibold text-slate-900 shadow hover:brightness-110 disabled:from-stone-600 disabled:to-stone-700 disabled:text-stone-400">Give all you have</button>
          <p className="mt-2 text-xs text-stone-400">Give as much as you like, as often as you like. When it is all here, the masons work for {STAGE_HOURS[building.level - 1]} hours by themselves.</p>
        </>
      ) : building.construction ? <p className="mt-3 text-xs text-stone-300">Everything is here, and the masons do the rest. They need none of your builders.</p>
        : <p className="mt-3 text-stone-200">{W.icon} {W.done}</p>}
    </div>
  );
}
