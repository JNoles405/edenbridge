"use client";

// The second settlement's troubles (game/vale.ts): the card among the notices,
// and what the world map's card says about its mood, taxes and guard.

import { useState } from "react";
import {
  VALE_TAXES, VALE_TAX_ORDER, sendBlocker, sizeOf, soldiersOf, valeFoe, valeMilitia, valeMoodOf, valeOptions, valeText, valeThreat,
  type Force, type GameState, type Tactic, type ValeTax,
} from "@/game";
import { FoeLine, Planner } from "./army";
import { fmtTime } from "./ui";
import { Line } from "./ventures";
import { AskCard } from "./weddings";

export type ValeOrder = { do: "tax"; tax: ValeTax } | { do: "guard"; send: Force; tactic: Tactic } | { do: "recall" };

/** They ask for something, or bandits are on their road. */
export function ValeCard({ state, now, onAnswer, onMap }: { state: GameState; now: number; onAnswer: (i: number) => void; onMap: () => void }) {
  const v = state.vale, c = state.colony;
  if (!v || !c) return null;
  if (v.ask && now < v.ask.until) return <AskCard state={state} now={now} until={v.ask.until} {...valeText(state, v.ask)} options={valeOptions(state, v.ask)} tone="border-sky-300/40 bg-sky-950/85" onAnswer={onAnswer} />;
  if (!v.band || now >= v.band.at) return null;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-rose-400/50 bg-rose-950/85 px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-stone-100">⚔️ Bandits near {c.name}</span>
        <span className="shrink-0 text-[11px] tabular-nums text-stone-300">{fmtTime((v.band.at - now) / 1000)}</span>
      </div>
      <p className="mt-1 text-xs text-stone-300">{v.band.strength} of them, and {valeMilitia(state, c)} of its people will fight. {v.guard ? `${sizeOf(v.guard.force)} soldiers are ${v.guard.arrives > now ? "on their way" : "standing guard"}.` : "No soldiers are there."}</p>
      <button onClick={onMap} className="mt-2 block w-full rounded-lg bg-rose-400/25 px-2.5 py-1.5 text-xs font-semibold text-stone-100 hover:bg-rose-400/35">{v.guard ? "See it on the map" : "Send soldiers"}</button>
    </div>
  );
}

export function ValeLines({ state, now, onOrder }: { state: GameState; now: number; onOrder: (o: ValeOrder) => void }) {
  const [planning, setPlanning] = useState(false);
  const v = state.vale, c = state.colony;
  if (!v || !c) return null;
  const m = valeMoodOf(v.mood), foe = valeFoe(state), men = v.guard ? sizeOf(v.guard.force) : 0;
  return (
    <>
      <Line label="Mood">
        <span className={v.mood >= 50 ? "text-emerald-200" : v.mood >= 30 ? "text-amber-200" : "text-rose-200"}>{m.name}</span>{m.text && <span className="text-stone-300"> · {m.text}</span>}
        <span className="mt-1 block h-1.5 w-40 overflow-hidden rounded-full bg-black/40"><span className={`block h-full rounded-full ${v.mood >= 50 ? "bg-emerald-400" : v.mood >= 30 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${v.mood}%` }} /></span>
      </Line>
      <Line label="Taxes">
        <span className="flex gap-1">
          {VALE_TAX_ORDER.map((t) => (
            <button key={t} aria-pressed={v.tax === t} onClick={() => onOrder({ do: "tax", tax: t })} className={`rounded-lg px-2 py-1 ${v.tax === t ? "bg-amber-400 font-semibold text-slate-950" : "bg-white/10 text-stone-200 hover:bg-white/20"}`}>{VALE_TAXES[t].name}</button>
          ))}
        </span>
        <span className="mt-0.5 block text-stone-300">{VALE_TAXES[v.tax].text}</span>
      </Line>
      {foe && v.band && <Line label="Bandits"><b className="text-rose-200">{foe.strength} strong, here in <span className="tabular-nums">{fmtTime((v.band.at - now) / 1000)}</span></b></Line>}
      <Line label="Guard">
        {v.guard ? (
          <span className="flex items-center justify-between gap-2">
            <span>🚩 {men} soldiers{v.guard.arrives > now && <>, there in <span className="tabular-nums">{fmtTime((v.guard.arrives - now) / 1000)}</span></>}</span>
            <button onClick={() => onOrder({ do: "recall" })} className="rounded-lg bg-white/10 px-2 py-1 hover:bg-white/20">Call home</button>
          </span>
        ) : (
          <span className="flex items-center justify-between gap-2">
            <span>{valeMilitia(state, c)} of its own people</span>
            {soldiersOf(state) > 0 ? <button onClick={() => setPlanning(!planning)} className="rounded-lg bg-white/10 px-2 py-1 font-semibold hover:bg-white/20">{planning ? "Back" : "⚔️ Send soldiers"}</button> : <span className="text-stone-400">you have no soldiers</span>}
          </span>
        )}
      </Line>
      {planning && !v.guard && (
        <div className="my-2 space-y-2 rounded-lg bg-white/5 p-2">
          {foe ? <FoeLine foe={foe} known hint="" /> : <p className="text-xs text-stone-300">Nobody is on the road now. This is the most that would come.</p>}
          <Planner state={state} foe={valeThreat(state)} known={!!foe} support={valeMilitia(state, c)} go="Stand guard" stop={(send) => sendBlocker(state, send)} onGo={(send, tactic) => { onOrder({ do: "guard", send, tactic }); setPlanning(false); }} />
          <p className="text-[11px] text-stone-400">They march for 45 minutes, stay until called home, and cannot defend the town meanwhile.</p>
        </div>
      )}
    </>
  );
}
