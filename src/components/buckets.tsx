"use client";

// Fighting a fire by hand: the bucket chain, its rules and how it ended.

import { useMemo, useState } from "react";
import { BUILDINGS, CHAIN_REST_MS, chainBlocker, needsChain, type Building, type GameState } from "@/game";
import { Buckets } from "@/render/buckets";
import type { Noise } from "@/render/pastimes";
import { PlayCanvas } from "./pastimes";
import { DO } from "./ventures";

const mins = (ms: number) => `${Math.max(1, Math.ceil(ms / 60_000))} min`;

export function FireCard({ state, now, onFight, onGo }: { state: GameState; now: number; onFight: (id: number) => void; onGo: (id: number) => void }) {
  const b = needsChain(state, now);
  if (!b?.fire) return null;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-orange-400/50 bg-slate-950/85 px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-orange-100">🔥 Fire at the {BUILDINGS[b.type].name.toLowerCase()}</div>
      <p className="mt-1 text-xs text-stone-300">No well reaches it. {b.level > 1 ? `In ${mins(b.fire.endsAt - now)} it falls to level ${b.level - 1}` : `It burns for ${mins(b.fire.endsAt - now)} more`}, unless a bucket chain puts it out.</p>
      <div className="mt-2 flex gap-1.5 text-sm">
        <button onClick={() => onFight(b.id)} className="flex-1 rounded-lg bg-amber-400 py-1.5 font-semibold text-slate-950 hover:bg-amber-300">🪣 Bucket chain</button>
        <button onClick={() => onGo(b.id)} className="rounded-lg bg-white/10 px-3 py-1.5 hover:bg-white/20">Show me</button>
      </div>
    </div>
  );
}

/** The button in a burning building's panel, or why there is none. */
export function ChainButton({ state, id, now, onFight }: { state: GameState; id: number; now: number; onFight: () => void }) {
  const why = chainBlocker(state, id, now), tried = state.buildings.find((b) => b.id === id)?.fire?.tried;
  return <button onClick={onFight} disabled={!!why} className={DO}>{why ? `${why}${tried !== undefined ? `: ${mins(tried + CHAIN_REST_MS - now)}` : ""}` : "🪣 Call out a bucket chain"}</button>;
}

export function BucketsView({ building, onHeard, onDone, onClose }: { building: Building; onHeard: (n: Noise) => void; /** Says whether it counted. */ onDone: (score: number) => boolean; onClose: () => void }) {
  // The building as it was when the chain formed: it may burn down meanwhile.
  const [at] = useState(building), [play, setPlay] = useState<Buckets | null>(null), [shown, setShown] = useState({ score: 0, left: "", hint: "" }), [end, setEnd] = useState<{ score: number; counted: boolean } | null>(null);
  const still = useMemo(() => new Buckets(at), [at]), name = BUILDINGS[at.type].name.toLowerCase(), playing = !!play && !end;
  return (
    <div role="dialog" aria-modal="true" aria-label="Bucket chain" className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 text-stone-200 shadow-2xl">
        <div className="flex items-center gap-2 px-3 py-2">
          <h2 className="min-w-0 truncate font-display text-xl text-amber-100">🪣 Save the {name}</h2>
          {playing && <span className="ml-auto shrink-0 text-sm tabular-nums text-stone-300">{shown.left}</span>}
          <button onClick={onClose} aria-label="Close" className={`h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-white/10 ${playing ? "" : "ml-auto"}`}>✕</button>
        </div>
        <div className="relative min-h-0">
          <PlayCanvas play={play} still={still} name="Bucket chain" onShown={setShown} onHeard={onHeard} onClose={onClose} onOver={(score) => setEnd({ score, counted: onDone(score) })} />
          {playing && shown.hint && <p className="pointer-events-none absolute bottom-3 left-3 max-w-[55%]"><span className="block rounded-xl bg-slate-950/75 px-3 py-1.5 text-sm font-medium text-amber-50">{shown.hint}</span></p>}
          {!playing && (
            <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-slate-950/60 p-4">
              <div className="w-full max-w-xs rounded-2xl border border-white/10 bg-slate-950/90 p-4 text-sm">
                {end ? (
                  <div aria-live="polite" className="text-center">
                    <p className="font-display text-2xl text-amber-100">{end.score === 100 ? "The fire is out!" : "It got away from you"}</p>
                    <p className="mt-1 text-stone-300">{!end.counted ? "It was over before the chain was done." : end.score === 100 ? `The ${name} keeps its level.` : end.score > 0 ? "The water slowed it down. Try again in 3 minutes." : "Try again in 3 minutes."}</p>
                    <button onClick={onClose} className={DO}>Done</button>
                  </div>
                ) : (
                  <>
                    <ul className="space-y-1.5">
                      {["Tap each time the blue ring meets the circle: the buckets change hands.", "A late or early tap spills water. A full bucket does the most good.", `Put the fire out within 45 seconds and the ${name} keeps its level.`].map((h) => <li key={h} className="flex gap-2"><span className="text-amber-300">•</span>{h}</li>)}
                    </ul>
                    <button onClick={() => setPlay(new Buckets(at))} className={DO}>Start</button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
