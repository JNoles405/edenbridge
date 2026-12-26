"use client";

import {
  BUILDINGS, QUARTERS, QUARTER_CAP, QUARTER_IDS, QUARTER_LEAST, QUARTER_MOST, QUARTER_TOWNHALL, quarterCost, quarterKinds, quarterMult, quarterRoom, quartersOf, type GameState, type Quarter, type QuarterKind,
} from "@/game";
import { useState } from "react";
import { Glyph } from "./glyph";
import { fmt } from "./ui";

const pct = (mult: number) => `+${Math.round((mult - 1) * 100)}%`;

function Row({ state, q, onShow, onPaint, onClear }: { state: GameState; q: Quarter; onShow: () => void; onPaint: (on: boolean) => void; onClear: () => void }) {
  const [sure, setSure] = useState(false), kinds = quarterKinds(state, q), mult = quarterMult(kinds.length), full = mult >= 1 + QUARTER_CAP;
  return (
    <li className="rounded-lg tile px-2 py-1.5">
      <div className="flex items-center gap-2">
        <Glyph id={QUARTERS[q.kind].icon} fallback="" size={18} />
        <button onClick={onShow} className="min-w-0 flex-1 truncate text-left text-sm text-stone-100 hover:underline">{q.name}</button>
        <span className={`tabular-nums ${mult > 1 ? "text-emerald-300" : "text-stone-400"}`}>{pct(mult)}</span>
        <button onClick={() => onPaint(!!q.plain)} aria-pressed={!q.plain} title="Matching roofs" className={`min-h-8 rounded-lg px-2 ${q.plain ? "btn-plain" : "chosen"}`}>Roofs</button>
        <button onClick={() => (sure ? onClear() : setSure(true))} onBlur={() => setSure(false)} className="min-h-8 rounded-lg btn-plain px-2">{sure ? "Sure?" : "Remove"}</button>
      </div>
      <p className="mt-0.5 text-[11px] leading-tight text-stone-400">
        {kinds.length ? `${kinds.length} ${kinds.length === 1 ? "kind" : "kinds"} here: ${kinds.map((t) => BUILDINGS[t].name.toLowerCase()).join(", ")}. ` : "Nothing that belongs here stands in it yet. "}
        {full ? "As good as it gets." : "Each further kind adds 3%."}
      </p>
    </li>
  );
}

/** Laying out districts: pick a kind, drag a box, and see what the ones you have are doing. */
export function QuarterBar({ state, kind, onKind, onShow, onPaint, onClear, onDone }: {
  state: GameState; kind: QuarterKind; onKind: (k: QuarterKind) => void; onShow: (q: Quarter) => void; onPaint: (id: number, on: boolean) => void; onClear: (id: number) => void; onDone: () => void;
}) {
  const all = quartersOf(state), room = quarterRoom(state), k = QUARTERS[kind];
  return (
    <div className="pointer-events-auto w-full max-w-xl rounded-2xl card p-2 text-xs text-stone-200 shadow-2xl">
      <div className="flex gap-1.5">
        {QUARTER_IDS.map((id) => (
          <button key={id} onClick={() => onKind(id)} aria-pressed={id === kind} className={`flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1 font-medium ${id === kind ? "chosen" : "btn-plain text-stone-100"}`}>
            <span className="hidden sm:block"><Glyph id={QUARTERS[id].icon} fallback="" size={16} /></span><span className="truncate">{QUARTERS[id].name}</span>
          </button>
        ))}
        <button onClick={onDone} className="rounded-lg btn-plain px-3 font-semibold text-stone-100">Done</button>
      </div>
      <p className="mt-1.5 px-1 text-stone-300">
        {all.length < room ? <>Drag a box on the map, {QUARTER_LEAST} to {QUARTER_MOST} squares each way. <span className="text-amber-200">{fmt(quarterCost(state))} coins</span>. </> : <>{all.length} of {room} laid out: Town Hall level {QUARTER_TOWNHALL + 2 * room} brings another. </>}
        <span className="text-stone-400">Belongs here: {k.help.charAt(0).toLowerCase() + k.help.slice(1)}. Every kind after the first makes them all 3% better, up to {QUARTER_CAP * 100}%.</span>
      </p>
      {all.length > 0 && <ul className="mt-1.5 max-h-40 space-y-1 overflow-y-auto">{all.map((q) => <Row key={q.id} state={state} q={q} onShow={() => onShow(q)} onPaint={(on) => onPaint(q.id, on)} onClear={() => onClear(q.id)} />)}</ul>}
    </div>
  );
}
