"use client";

// Street designs (game/designs.ts): the drawer they are kept in, and the bar while one is being put down.

import { useState } from "react";
import { BUILDINGS, BUILD_GROUPS, MOST_DESIGNS, NAME_LENGTH, STARTERS, designCost, designsOf, type BuildingType, type Design, type GameState } from "@/game";
import { designLink, readDesign } from "./codes";
import { Sheet } from "./scenarios";
import { ShareButton } from "./share";
import { Cost } from "./ui";
import { DO } from "./ventures";

const FILL = ["#f59e0b", "#a3734a", "#84cc16", "#c084fc", "#94a3b8", "#fb7185", "#ef4444", "#4ade80", "#38bdf8"];
const colour = (t: BuildingType) => (t === "road" ? "#d6c08a" : t === "bridge" ? "#8a6a42" : FILL[Math.max(0, BUILD_GROUPS.findIndex((g) => g.types.includes(t))) % FILL.length]);

/** The street from above, as a builder's plan. */
function Plan({ d }: { d: Design }) {
  return (
    <svg viewBox={`-0.5 -0.5 ${d.w + 1} ${d.h + 1}`} className="h-20 w-24 shrink-0 rounded-lg bg-sky-950/80" role="img" aria-label={`Plan of ${d.name}, ${d.w} by ${d.h} squares`}>
      {d.parts.map(([t, x, y], i) => <rect key={i} x={x + 0.06} y={y + 0.06} width={BUILDINGS[t].size - 0.12} height={BUILDINGS[t].size - 0.12} rx={0.15} fill={colour(t)} fillOpacity={t === "road" ? 0.6 : 0.85}><title>{BUILDINGS[t].name}</title></rect>)}
    </svg>
  );
}
const list = (d: Design) => [...new Set(d.parts.map(([t]) => t))].map((t) => { const n = d.parts.filter((p) => p[0] === t).length; return `${n > 1 ? `${n}× ` : ""}${BUILDINGS[t].name.toLowerCase()}`; }).join(", ");

function Item({ d, state, onUse, onDrop }: { d: Design; state: GameState; onUse: (d: Design) => void; onDrop?: (name: string) => void }) {
  return (
    <li className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="flex gap-3">
        <Plan d={d} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2"><b className="min-w-0 flex-1 break-words text-amber-100">{d.name}</b>
            {onDrop && <button onClick={() => onDrop(d.name)} aria-label={`Throw away ${d.name}`} title="Throw away" className="-mr-1 -mt-1 h-8 w-8 rounded-lg text-stone-400 hover:bg-white/10 hover:text-white">✕</button>}</div>
          <p className="text-xs text-stone-300">{list(d)}</p>
          <div className="mt-1 flex flex-wrap gap-1 text-xs"><Cost cost={designCost(d)} have={state.resources} size={14} /></div>
        </div>
      </div>
      <button onClick={() => onUse(d)} className={DO}>Put it on the map</button>
      <ShareButton text={`A street for your Edenbridge town: ${d.name}\n${designLink(d)}`} label="📣 Send it to a friend" quiet />
    </li>
  );
}

export function DesignsSheet({ state, draft, onCopy, onDraft, onKeep, onUse, onDrop, onClose }: {
  state: GameState; /** Just copied or sent by a friend, not kept yet. */ draft: Design | null; onCopy: () => void; onDraft: (d: Design | null) => void; onKeep: (d: Design) => void; onUse: (d: Design) => void; onDrop: (name: string) => void; onClose: () => void;
}) {
  const [name, setName] = useState<string | null>(null), [paste, setPaste] = useState(""), [bad, setBad] = useState(false);
  const mine = designsOf(state);
  return (
    <Sheet label="Street designs" onClose={onClose}>
      <div className="flex items-center gap-3">
        <h2 className="font-display text-2xl text-amber-100">Street designs</h2>
        <button onClick={onClose} aria-label="Close" className="ml-auto h-9 w-9 rounded-lg text-stone-300 hover:bg-white/10">✕</button>
      </div>
      {draft ? (
        <form className="mt-2 rounded-xl border border-sky-300/50 bg-sky-300/10 p-3" onSubmit={(e) => { e.preventDefault(); onKeep({ ...draft, name: name?.trim() || draft.name }); setName(null); }}>
          <div className="flex gap-3">
            <Plan d={draft} />
            <div className="min-w-0 flex-1">
              <label className="text-xs text-stone-300">Name it<input value={name ?? draft.name} maxLength={NAME_LENGTH} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg bg-black/40 px-2 py-1.5 text-sm text-stone-100" /></label>
              <p className="mt-1 text-xs text-stone-300">{list(draft)}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button className={DO}>Keep it</button>
            <button type="button" onClick={() => { setName(null); onDraft(null); }} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20">Leave it</button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-1 text-sm text-stone-300">Copy a street you like and draw it again elsewhere. It goes down as a town plan: the builders raise it as goods come in.</p>
          <button onClick={onCopy} className={DO}>✂️ Copy a street from the map</button>
          <div className="mt-2 flex gap-2">
            <input value={paste} onChange={(e) => { setPaste(e.target.value); setBad(false); }} placeholder="Or paste what a friend sent" aria-label="Paste what a friend sent" className="min-w-0 flex-1 rounded-lg bg-black/40 px-2 py-1.5 text-sm text-stone-100" />
            <button disabled={!paste.trim()} onClick={() => { const d = readDesign(paste); if (d) { onDraft(d); setPaste(""); } else setBad(true); }} className="rounded-lg bg-white/10 px-3 text-sm hover:bg-white/20 disabled:opacity-40">Open</button>
          </div>
          {bad && <p role="alert" className="mt-1 text-xs text-rose-200">There is no street in that. Copy the whole message and try again.</p>}
        </>
      )}
      <h3 className="mt-4 text-sm font-semibold text-stone-200">Yours <span className="font-normal text-stone-400">{mine.length} of {MOST_DESIGNS}</span></h3>
      {mine.length ? <ul className="mt-2 space-y-2">{mine.map((d) => <Item key={d.name} d={d} state={state} onUse={onUse} onDrop={onDrop} />)}</ul> : <p className="mt-1 text-xs text-stone-400">None yet.</p>}
      <h3 className="mt-4 text-sm font-semibold text-stone-200">To begin with</h3>
      <ul className="mt-2 space-y-2">{STARTERS.map((d) => <Item key={d.name} d={d} state={state} onUse={onUse} />)}</ul>
    </Sheet>
  );
}

export function StampBar({ design, out, placed, onTurn, onPlace, onDone }: { design: Design; /** Pieces that would be left out here. */ out: number; /** A spot has been tapped. */ placed: boolean; onTurn: () => void; onPlace: () => void; onDone: () => void }) {
  return (
    <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-950/85 p-2 text-xs text-stone-200 shadow-2xl backdrop-blur-md">
      <div className="flex items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate px-1 text-sm font-medium">📐 {design.name}</span>
        <button onClick={onTurn} className="min-h-10 rounded-lg bg-white/10 px-3 font-medium hover:bg-white/20">⟳ Turn</button>
        {placed && <button onClick={onPlace} className="min-h-10 rounded-lg bg-sky-400 px-3 font-semibold text-slate-950">Draw it here</button>}
        <button onClick={onDone} className="min-h-10 rounded-lg bg-white/10 px-3 font-semibold hover:bg-white/20">Done</button>
      </div>
      <p className="mt-1.5 px-1 text-stone-300">{placed ? "Tap another spot to move it" : "Click or tap where it should go"}{out ? <span className="text-orange-200">. {out} {out === 1 ? "piece does" : "pieces do"} not fit here</span> : null}.</p>
    </div>
  );
}
