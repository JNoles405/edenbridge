"use client";

// The balloon (game/balloon.ts): the strip along the bottom during a ride, and
// what the mayor saw when it is back down.

import { useEffect, useRef, useState } from "react";
import { RIDE_MS, SPIES, SPY_FAR, SPY_IDS, type SpyId } from "@/game";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { fmt } from "./ui";

export function BalloonCard({ onRide, onGo }: { onRide: () => void; onGo: () => void }) {
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-sky-200/40 bg-slate-950/85 px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100">🎈 The balloon is ready</div>
      <p className="mt-1 text-xs text-stone-300">Go up for a minute and look for six things hidden about the town. Spot {SPY_FAR} and you will see new land as well.</p>
      <div className="mt-2 flex gap-1.5">
        <button onClick={onRide} className="min-h-9 flex-1 rounded-lg bg-amber-400 px-2 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300">Go up</button>
        <button onClick={onGo} className="min-h-9 rounded-lg bg-white/10 px-2 py-1 text-xs hover:bg-white/20">Show me</button>
      </div>
    </div>
  );
}

export function RideBar({ start, found, there, onDown }: { start: number; found: SpyId[]; there: SpyId[]; onDown: () => void }) {
  const [left, setLeft] = useState(RIDE_MS), down = useRef(onDown);
  useEffect(() => { down.current = onDown; });
  useEffect(() => {
    let done = false;
    const end = () => { if (!done) { done = true; down.current(); } };
    const i = setInterval(() => { const n = start + RIDE_MS - Date.now(); setLeft(Math.max(0, n)); if (n <= 0) end(); }, 200);
    // The town's own shortcuts wait until the ride is over; Escape brings it down.
    const key = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === "Escape") end(); };
    window.addEventListener("keydown", key, true);
    return () => { clearInterval(i); window.removeEventListener("keydown", key, true); };
  }, [start]);
  // Nothing left to look for: a moment to enjoy it, and down.
  const all = there.length > 0 && found.length === there.length;
  useEffect(() => { if (!all) return; const i = setTimeout(() => down.current(), 1600); return () => clearTimeout(i); }, [all]);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center px-2 sm:bottom-4">
      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-slate-950/75 px-3 py-2 text-stone-200 shadow-xl ring-1 ring-white/10 backdrop-blur">
        <ul aria-label={`Spotted ${found.length} of ${there.length}`} className="flex gap-1">
          {there.map((id) => (
            <li key={id} title={SPIES[id].name} className={`grid h-10 w-10 place-items-center rounded-lg ${found.includes(id) ? "bg-amber-300/30 ring-1 ring-amber-300" : "bg-white/10"}`}>
              <SpriteThumb id={`spy_${id}`} w={34} h={34} />
            </li>
          ))}
        </ul>
        <span className="w-9 text-right text-sm tabular-nums">{Math.ceil(left / 1000)} s</span>
        <button onClick={onDown} aria-label="Come down" className="h-10 rounded-lg bg-white/10 px-3 hover:bg-white/15">✕</button>
      </div>
    </div>
  );
}

export interface RideNews { found: SpyId[]; pay: number; land: boolean }
export function RideSheet({ news, onClose, onMap }: { news: RideNews; onClose: () => void; onMap: () => void }) {
  const n = news.found.length;
  return (
    <Sheet label="Back on the ground" onClose={onClose}>
      <div className="flex items-start gap-3">
        <h2 className="min-w-0 flex-1 font-display text-xl text-amber-100">{n === SPY_IDS.length ? "You missed nothing!" : n ? `You spotted ${n} of ${SPY_IDS.length}` : "A fine view, all the same"}</h2>
        <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg bg-white/10 hover:bg-white/20">✕</button>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2">
        {SPY_IDS.map((id) => (
          <li key={id} className={`flex flex-col items-center rounded-xl p-2 text-center text-xs ${news.found.includes(id) ? "bg-amber-300/15 text-amber-50" : "bg-white/5 text-stone-400"}`}>
            <span className={news.found.includes(id) ? "" : "opacity-40"}><SpriteThumb id={`spy_${id}`} w={52} h={52} /></span>
            <span className="mt-1">{SPIES[id].name}</span>
          </li>
        ))}
      </ul>
      {news.pay > 0 && <p className="mt-3 text-sm text-stone-200">People were glad to have their things back: <b className="text-amber-200">{fmt(news.pay)} coins</b>.</p>}
      {news.land ? (
        <p className="mt-2 text-sm text-stone-200">🔭 You also saw over the edge of the map: one more piece of land is known.</p>
      ) : n < SPY_FAR && <p className="mt-2 text-sm text-stone-300">Spot {SPY_FAR} or more and you will see new land too.</p>}
      <div className="mt-4 flex gap-2">
        {news.land && <button onClick={onMap} className="min-h-10 flex-1 rounded-xl bg-amber-400 font-semibold text-slate-950 hover:bg-amber-300">Show the land</button>}
        <button onClick={onClose} className="min-h-10 flex-1 rounded-xl bg-white/10 hover:bg-white/20">Done</button>
      </div>
    </Sheet>
  );
}
