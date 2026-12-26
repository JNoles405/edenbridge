"use client";

// Building catapults and ballistas, in the info panel of the siege workshop.

import { ENGINES, ENGINE_KINDS, ballistasUp, engineBlocker, engineCount, engineRoom, enginesOf, type Engine, type GameState } from "@/game";
import { Rich } from "./glyph";
import { Cost, fmtTime } from "./ui";

export function EnginesView({ state, now, onMake }: { state: GameState; now: number; onMake: (k: Engine) => void }) {
  const e = enginesOf(state), m = e.making, away = state.army?.march?.catapults ?? 0, up = ballistasUp(state);
  return (
    <div className="mt-3 space-y-2 rounded-xl tile p-3 text-sm">
      <div className="flex justify-between"><span><Rich>🛠️ Engines</Rich></span><span className="tabular-nums">{engineCount(state)} of {engineRoom(state)}</span></div>
      {m && (
        <div>
          <div className="flex justify-between text-xs text-sky-200"><span>{ENGINES[m.kind].name} being built</span><span className="tabular-nums">{fmtTime((m.endsAt - now) / 1000)}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-sky-400/80" style={{ width: `${Math.min(100, ((now - m.startedAt) / (m.endsAt - m.startedAt)) * 100)}%` }} /></div>
        </div>
      )}
      {ENGINE_KINDS.map((k) => {
        const d = ENGINES[k], why = engineBlocker(state, k);
        return (
          <div key={k} className="rounded-lg bg-black/25 p-2">
            <div className="flex justify-between"><span><Rich>{d.icon}</Rich> {d.many[0].toUpperCase() + d.many.slice(1)}</span><b className="tabular-nums text-amber-100">{e[k]}{k === "catapult" && away ? ` (+${away} away)` : ""}</b></div>
            <p className="text-xs text-stone-400">{d.text}{k === "ballista" && e.ballista > up ? ` ${e.ballista - up} waiting for more wall.` : ""}</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <Cost cost={d.cost} have={state.resources} size={15} />
              <button disabled={!!why} title={why ?? undefined} onClick={() => onMake(k)} className="shrink-0 rounded-lg btn-gold px-3 py-1.5 text-xs font-medium text-amber-100 disabled:cursor-not-allowed disabled:opacity-40">Build</button>
            </div>
            {why && !m && <p className="mt-0.5 text-[11px] text-amber-300/80">{why}</p>}
          </div>
        );
      })}
    </div>
  );
}
