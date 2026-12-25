"use client";

// Town plans (game/plans.ts): the card that says what the builders are waiting for, and the switch between building now and planning.

import { useState } from "react";
import { BUILDINGS, plansCost, plansOf, plansWait, type Analysis, type BuildingType, type GameState } from "../game";
import { Cost, fmt } from "./ui";
import { ResIcon } from "./goods";
import type { Resource } from "../game";

/** Build now, or draw a plan and let the builders get to it. */
export function PlanSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <span className="inline-flex shrink-0 overflow-hidden rounded-lg bg-white/10 text-xs" role="group" aria-label="Build now or plan">
      {([[false, "🔨 Now"], [true, "📐 Plan"]] as [boolean, string][]).map(([v, name]) => (
        <button key={name} onClick={() => onChange(v)} aria-pressed={on === v} title={v ? "Draw it on the ground. The builders start when the stores can pay for it." : "Pay for it and start at once"}
          className={`px-2.5 py-1.5 font-medium ${on === v ? (v ? "bg-sky-400 text-slate-950" : "bg-amber-300 text-slate-950") : "text-stone-300 hover:bg-white/10"}`}>{name}</button>
      ))}
    </span>
  );
}

export function PlansCard({ state, analysis, onDraw, onPause, onRub, onFirst }: {
  state: GameState; analysis: Analysis; onDraw: () => void; onPause: (on: boolean) => void; onRub: (type: BuildingType | null) => void; onFirst: (type: BuildingType) => void;
}) {
  const [folded, setFolded] = useState(false), plans = plansOf(state);
  if (!plans.length) return null;
  const wait = plansWait(state), kinds = [...new Set(plans.map((p) => p.type))], name = (t: BuildingType) => BUILDINGS[t].name.toLowerCase();
  return (
    <aside className="pointer-events-auto w-full max-w-full rounded-xl border border-sky-300/40 bg-slate-950/80 px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <button onClick={() => setFolded((v) => !v)} className="flex w-full items-center justify-between gap-2 text-left">
        <span className="text-sm font-semibold text-sky-100">📐 Town plans</span>
        <span className="shrink-0 text-[11px] tabular-nums text-stone-400">{plans.length} to build {folded ? "▸" : "▾"}</span>
      </button>
      {!folded && (
        <>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-stone-200">
            {wait?.for === "goods" ? <>Next, a {name(wait.plan.type)}. Still short of {(Object.entries(wait.missing) as [Resource, number][]).map(([r, v]) => <span key={r} className="inline-flex items-center gap-0.5 text-amber-200"><ResIcon r={r} size={14} />{fmt(v)}</span>)}</>
              : wait?.for === "builder" ? <>Next, a {name(wait.plan.type)}, when one of {analysis.buildersBusy} busy builders is free</>
              : wait?.for === "ground" ? <>The {name(wait.plan.type)} cannot start: {wait.why.toLowerCase()}</>
              : wait?.for === "paused" ? "The builders have put the plans away until you say so" : "The builders are on their way"}
          </p>
          <ul className="mt-1.5 space-y-1">
            {kinds.map((t, i) => (
              <li key={t} className="flex items-center gap-1.5 text-xs text-stone-300">
                <span className="w-6 text-right tabular-nums text-stone-400">{plans.filter((p) => p.type === t).length}×</span><span className="truncate">{BUILDINGS[t].name}</span>
                {i > 0 && <button onClick={() => onFirst(t)} title="Build these first" className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[11px] hover:bg-white/20">First</button>}
                <button onClick={() => onRub(t)} aria-label={`Rub out every ${name(t)}`} title="Rub these out" className={`${i > 0 ? "" : "ml-auto"} rounded px-1.5 py-0.5 text-stone-400 hover:bg-white/10 hover:text-white`}>✕</button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-center gap-1 text-[11px] text-stone-400">All of it: <Cost cost={plansCost(state)} have={state.resources} size={14} /></div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-xs font-medium">
            <button onClick={onDraw} className="rounded-lg bg-sky-400/25 py-1.5 text-sky-100 hover:bg-sky-400/35">Draw more</button>
            <button onClick={() => onPause(!state.plansPaused)} className="rounded-lg bg-white/10 py-1.5 hover:bg-white/20">{state.plansPaused ? "▶ Go on" : "⏸ Pause"}</button>
            <button onClick={() => onRub(null)} className="rounded-lg bg-white/10 py-1.5 text-rose-200 hover:bg-white/20">Clear all</button>
          </div>
        </>
      )}
    </aside>
  );
}
