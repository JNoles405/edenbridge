"use client";

// The world map's card for the second settlement: founding it, feeding it,
// building it up and choosing its trade.

import { useState } from "react";
import {
  COLONY_START, COLONY_TIERS, COLONY_TOP, COLONY_TRADES, COLONY_TRADE_ORDER, RETRAIN, canAfford, colonyBlocker, colonyCap, colonyEats, colonyFed, colonyLoad, larderRoom, nameProblem, supplyOf,
  type Analysis, type ColonyTrade, type GameState,
} from "@/game";
import { ValeLines, type ValeOrder } from "./vale";
import { ResIcon } from "./goods";
import { Cost, fmtTime } from "./ui";
import { DO, Goods, Line } from "./ventures";

export type ColonyOrder = { do: "found"; name: string; trade: ColonyTrade } | { do: "supply" } | { do: "grow" } | { do: "retrain"; trade: ColonyTrade } | ValeOrder;

function Trades({ value, onPick }: { value: ColonyTrade; onPick: (t: ColonyTrade) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {COLONY_TRADE_ORDER.map((k) => (
        <button key={k} onClick={() => onPick(k)} aria-pressed={k === value}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs ${k === value ? "bg-amber-400 font-semibold text-slate-950" : "bg-white/10 text-stone-200 hover:bg-white/20"}`}><ResIcon r={COLONY_TRADES[k].good} size={16} />{COLONY_TRADES[k].name}</button>
      ))}
    </div>
  );
}

export function ColonyCard({ state, analysis, now, onOrder, onVisit }: { state: GameState; analysis: Analysis; now: number; onOrder: (o: ColonyOrder) => void; /** Go there (holding.tsx). */ onVisit?: () => void }) {
  const c = state.colony;
  const [name, setName] = useState(""), [trade, setTrade] = useState<ColonyTrade>("weavers"), [changing, setChanging] = useState(false);
  const why = colonyBlocker(state, analysis.townhallLevel);
  if (!c) {
    const cost = COLONY_TIERS[1].cost, bad = why ?? (canAfford(state.resources, cost) ? (name.trim() ? nameProblem(name) : "Give it a name") : "Not enough resources");
    return (
      <>
        <p className="mt-2 text-xs text-stone-300">Send {COLONY_START} settlers to live here. Feed them and the place grows into a town, sending goods and taxes home every three hours.</p>
        {!why && <>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Name the settlement" aria-label="Name of the settlement"
            className="mt-2 h-9 w-full rounded-lg bg-white/10 px-2 text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-300/60" />
          <Trades value={trade} onPick={setTrade} />
          <Line label="Sends"><Goods bag={{ [COLONY_TRADES[trade].good]: Math.round(COLONY_TRADES[trade].load / 2) }} /><span className="text-stone-300">a wagon at first, eight times that from a full town</span></Line>
        </>}
        <Line label="Takes"><Cost cost={cost} have={state.resources} size={18} /></Line>
        <button disabled={!!bad} onClick={() => onOrder({ do: "found", name, trade })} className={DO}>{bad ?? "Send the settlers"}</button>
      </>
    );
  }
  const up = COLONY_TIERS[c.tier + 1], room = larderRoom(c), eats = colonyEats(c.folk), fed = colonyFed(c), send = supplyOf(state), poor = !!up && !canAfford(state.resources, up.cost);
  return (
    <>
      {onVisit && <button onClick={onVisit} className={DO}>{c.town ? `Go to ${c.name}` : `Go there and build ${c.name}`}</button>}
      <ValeLines state={state} now={now} onOrder={onOrder} />
      <Line label="People"><b className="tabular-nums">{c.folk} of {colonyCap(state, c)}</b> <span className={fed ? "text-emerald-200" : "text-rose-200"}>{!fed ? "· hungry, and leaving" : c.folk < colonyCap(state, c) ? "· growing" : "· full"}</span></Line>
      <Line label="Wagon"><Goods bag={colonyLoad(state, c, analysis.horses)} /><span className="mt-0.5 block text-stone-300">home in <span className="tabular-nums">{fmtTime((c.next - now) / 1000)}</span>, then every three hours</span></Line>
      <Line label="Larder">
        <span className="tabular-nums">{c.larder} of {room} bread</span> <span className="text-stone-300">· {fed ? `lasts about ${Math.floor(c.larder / eats) * 3} h` : "not enough for the next meal"}</span>
        <span className="mt-1 block h-1.5 w-40 overflow-hidden rounded-full bg-black/40"><span className={`block h-full rounded-full ${fed ? "bg-emerald-400" : "bg-rose-400"}`} style={{ width: `${Math.min(100, (c.larder / room) * 100)}%` }} /></span>
      </Line>
      <button disabled={!send} onClick={() => onOrder({ do: "supply" })} className={DO}>{send ? `Send ${send} bread` : c.larder >= room ? "The larder is full" : "No bread to send"}</button>
      {c.tier < COLONY_TOP && (
        <div className="mt-2 border-t border-white/10 pt-1">
          <Line label="Next">{up.name}, room for {up.cap}</Line>
          <Line label="Takes"><Cost cost={up.cost} have={state.resources} size={18} /></Line>
          <button disabled={!!why || poor} onClick={() => onOrder({ do: "grow" })} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 font-semibold text-stone-100 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50">{why ?? (poor ? "Not enough resources" : `Build it up to a ${up.name.toLowerCase()}`)}</button>
        </div>
      )}
      <button onClick={() => setChanging(!changing)} className="mt-2 text-xs text-stone-300 underline">{changing ? "Keep the trade" : `${COLONY_TRADES[c.trade].name}: change the trade`}</button>
      {changing && <>
        <Trades value={trade} onPick={setTrade} />
        <Line label="Takes"><Cost cost={RETRAIN} have={state.resources} size={18} /></Line>
        <button disabled={trade === c.trade || !canAfford(state.resources, RETRAIN)} onClick={() => { onOrder({ do: "retrain", trade }); setChanging(false); }} className={DO}>{trade === c.trade ? "That is their trade now" : `Become ${COLONY_TRADES[trade].name.toLowerCase()}`}</button>
      </>}
    </>
  );
}
