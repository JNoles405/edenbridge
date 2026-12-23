"use client";

import { useState } from "react";
import {
  LORD, LORD_CHAPTERS, LORD_ENDINGS, SEARCH_COINS, SIEGE_PREPS, SPY_WORK, canAfford, lordTribute, prepValue, siegeDefence, type Analysis, type GameState, type SiegePrep,
} from "@/game";
import { Cost, fmtTime } from "./ui";

export interface LordActions {
  onEnvoy: (give: boolean) => void; onSearch: () => void; onPrep: (p: SiegePrep) => void; onMeet: () => void; onSeen: () => void; onEnd: (pick: number) => void; onLook: () => void;
}

const main = "shrink-0 rounded-lg bg-rose-400 px-2.5 py-1 font-semibold text-slate-950 hover:bg-rose-300 disabled:bg-white/10 disabled:text-stone-400";
const plain = "shrink-0 rounded-lg bg-white/10 px-2.5 py-1 text-stone-100 hover:bg-white/15";

/** The rival lord's story (warlord.ts): one card that changes with the chapter. */
export function LordCard({ state, analysis, now, ...on }: { state: GameState; analysis: Analysis; now: number } & LordActions) {
  const [open, setOpen] = useState(true);
  const l = state.lord;
  if (!l || l.stage === "done") return null;
  const wait = l.stage === "quiet" || l.stage === "eve", left = l.until - now;
  const strength = l.strength ?? 0, def = l.stage === "march" ? siegeDefence(state) : 0, safe = def >= strength;
  const tribute = lordTribute(analysis);
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-rose-400/50 bg-slate-950/85 px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-2 text-left">
        <span className="text-sm font-semibold text-rose-100">{LORD.icon} {LORD_CHAPTERS[l.stage]}</span>
        <span className="whitespace-nowrap text-[11px] tabular-nums text-stone-400">{!wait && l.stage !== "won" ? `${fmtTime(left / 1000)} ` : ""}{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-2 text-xs text-stone-300">
          {l.stage === "envoy" && <>
            <p>{LORD.name} of {LORD.hold} wants tribute. Pay, and he thinks less of the danger you are. Refuse, and the valley hears of it.</p>
            <div className="flex flex-wrap items-center gap-1"><Cost cost={tribute} have={state.resources} /></div>
            <div className="flex justify-between gap-2">
              <button className={plain} onClick={() => on.onEnvoy(false)}>Refuse (+2 reputation)</button>
              <button className={main} disabled={!canAfford(state.resources, tribute)} onClick={() => on.onEnvoy(true)}>Pay him</button>
            </div>
          </>}
          {l.stage === "quiet" && <p>{l.paid ? "The tribute went north." : "The envoy went home with nothing."} It is too quiet. Something is coming.</p>}
          {l.stage === "spy" && <>
            <p>Somebody in town works for {LORD.hold}. All work is {Math.round((1 - SPY_WORK) * 100)}% slower while they are here.</p>
            <p className="text-amber-200">Tap the people walking the roads and listen. The spy asks too many questions.</p>
            <button className={`${plain} w-full`} onClick={on.onSeen}>👀 Where were they last seen?</button>
            <div className="flex items-center justify-between gap-2"><span className="text-stone-400">Or have the watch search every house</span>
              <button className={main} disabled={state.resources.coins < SEARCH_COINS} onClick={on.onSearch}>{SEARCH_COINS} coins</button></div>
          </>}
          {l.stage === "eve" && <p>{l.lost ? `He was not stopped, and he has gone home to count what he took. He will be back in ${fmtTime(left / 1000)}, with fewer men.`
            : `${l.spied === "caught" ? "The spy told us everything. " : l.spied === "escaped" ? "The spy got away with our secrets. " : ""}Fires burn on the hills. He marches in ${fmtTime(left / 1000)}.`} Staffed watchtowers and walls will count.</p>}
          {l.stage === "march" && <>
            <div className="flex items-center gap-2">
              <span className="text-rose-200">{strength} men</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-rose-500/30"><div className={`h-full rounded-full ${safe ? "bg-emerald-400" : "bg-amber-300"}`} style={{ width: `${Math.min(100, (def / Math.max(1, strength)) * 100)}%` }} /></div>
              <span className={safe ? "text-emerald-200" : "text-amber-200"}>{def} defence</span>
            </div>
            {(Object.keys(SIEGE_PREPS) as SiegePrep[]).map((k) => {
              const p = SIEGE_PREPS[k], cost = p.cost(analysis.residents), did = l.preps?.includes(k);
              return (
                <div key={k} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5">
                  <div><div className="font-semibold text-stone-100">{p.icon} {p.name} <span className="font-normal text-emerald-300">+{prepValue(l)}</span></div>
                    {did ? <div className="text-stone-400">{p.text}</div> : <Cost cost={cost} have={state.resources} size={16} />}</div>
                  {did ? <span className="text-emerald-300">✓ Done</span> : <button className={main} disabled={!canAfford(state.resources, cost)} onClick={() => on.onPrep(k)}>Do it</button>}
                </div>
              );
            })}
            <p className="text-stone-400">{safe ? "Enough to break him." : "Not enough yet. Staffed watchtowers and walls add more; without them he carries off a share of your stored goods (never coins)."}</p>
            <div className="flex justify-between gap-2">
              <button className={plain} onClick={on.onLook}>See his camp</button>
              <button className={main} disabled={!safe} onClick={on.onMeet}>Meet him now</button>
            </div>
          </>}
          {l.stage === "won" && <>
            <p>{LORD.name} came with {l.last?.strength} men and broke on {l.last?.defence} defenders. What becomes of him? The choice lasts.</p>
            {LORD_ENDINGS.map((e, i) => (
              <button key={e.label} onClick={() => on.onEnd(i)} className="w-full rounded-lg bg-white/5 p-2 text-left hover:bg-rose-400/20">
                <div className="font-semibold text-rose-100">{e.label}</div><div className="text-emerald-300">{e.perkText}</div>
              </button>
            ))}
          </>}
        </div>
      )}
    </aside>
  );
}
