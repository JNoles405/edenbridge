"use client";

// Choosing a play, in the info panel of the theatre.

import { useState } from "react";
import { PLAYS, RESOURCE_META, TOWN_PLAYS, guestsOf, seasonAt, seatsOf, showBlocker, showCost, showMood, showOn, staleAt, takingsOf, theatreOf, troupeAt, type Analysis, type GameState, type PlayId, type Resource } from "@/game";
import { ResIcon } from "./goods";

const mins = (ms: number) => { const m = Math.max(1, Math.ceil(ms / 60_000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

export function TheatreView({ state, analysis, now, onPlay }: { state: GameState; analysis: Analysis; now: number; onPlay: (id: PlayId) => void }) {
  const troupe = troupeAt(state, now), on = showOn(state, now), last = state.theatre?.last;
  const [picked, setPicked] = useState<PlayId | null>(null);
  if (on) {
    const p = PLAYS[on.play], left = on.until - now;
    return (
      <div className="mt-3 rounded-xl bg-fuchsia-500/10 p-3 text-sm">
        <div className="flex justify-between gap-2"><span>{p.icon} {p.name}</span><span className="tabular-nums text-emerald-300">+{on.mood} mood</span></div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-fuchsia-400/80" style={{ width: `${100 - (left / (on.until - on.at)) * 100}%` }} /></div>
        <p className="mt-1.5 text-xs text-stone-400">{on.guests} on the benches. The curtain falls in {mins(left)}, with {on.guests * p.pay} coins at the door.</p>
      </div>
    );
  }
  const ids: PlayId[] = troupe ? [troupe.play, ...TOWN_PLAYS] : TOWN_PLAYS, id = picked && ids.includes(picked) ? picked : ids[0];
  const p = PLAYS[id], why = showBlocker(state, analysis, id, now), season = seasonAt(state, now).season;
  return (
    <div className="mt-3 rounded-xl bg-white/5 p-3 text-sm">
      <div className="flex justify-between"><span>🎭 Put on a play</span><span className="text-xs text-stone-400">{guestsOf(state, analysis)} would come · {seatsOf(theatreOf(state)?.level ?? 1)} seats</span></div>
      {troupe && <p className="mt-1 text-xs text-fuchsia-200">Travelling players are in town for {mins(troupe.until - now)} more.</p>}
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {ids.map((k) => (
          <button key={k} onClick={() => setPicked(k)} aria-pressed={k === id}
            className={`rounded-lg px-2 py-1.5 text-left text-xs leading-tight ${k === id ? "bg-amber-300/25 text-amber-50 ring-1 ring-amber-300/50" : "bg-black/25 text-stone-300 hover:bg-white/10"} ${k === troupe?.play ? "col-span-2" : ""}`}>
            {PLAYS[k].icon} {PLAYS[k].name}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone-300">{p.blurb}</p>
      <p className="mt-1 text-xs text-stone-400">
        +{showMood(state, id, now)} mood for 2 hours, {takingsOf(state, analysis, id, now)} coins at the door{p.reputation ? `, +${p.reputation} reputation` : ""}.
        {staleAt(state, id, now) && id !== troupe?.play ? " Seen this year already: worth half." : p.season === season && id !== troupe?.play ? " Just right for the season." : ""}
      </p>
      <button onClick={() => onPlay(id)} disabled={!!why} title={why ?? undefined}
        className="mt-2 flex w-full flex-wrap items-center justify-center gap-x-2 rounded-lg bg-amber-300/20 py-2 text-xs font-medium text-amber-100 hover:bg-amber-300/30 disabled:cursor-not-allowed disabled:opacity-40">
        Raise the curtain
        {(Object.entries(showCost(state, id)) as [Resource, number][]).map(([r, v]) => <span key={r} title={RESOURCE_META[r].label} className="flex items-center gap-0.5 tabular-nums"><ResIcon r={r} /> {v}</span>)}
      </button>
      {why && <p className="mt-1 text-xs text-amber-300">{why}</p>}
      {last && <p className="mt-1.5 text-xs text-stone-500">Last time: {PLAYS[last.play].name}, {last.coins} coins.</p>}
    </div>
  );
}
