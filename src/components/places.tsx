"use client";

// Panels for the places a building opens: the stables and the midsummer race.

import { useEffect, useRef, useState } from "react";
import {
  PREPS, PREP_ORDER, RACE_SHOW_MS, canAfford, haulMult, horseName, nextRace, prepsFor, raceOdds, racePrize, tripMult,
  type Analysis, type GameState, type Prep, type RaceResult,
} from "@/game";
import { drawRace, silkOf } from "@/render/horses";
import { Cost, PANEL, fmt, fmtTime } from "./ui";

export function PanelHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between">
      <h2 className="font-display text-2xl text-amber-100">{title}</h2>
      <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-white/10 hover:text-white">✕</button>
    </div>
  );
}
export const ROW = "flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-2 text-sm";
export const GO = "rounded-xl bg-amber-300/20 px-3 py-2 text-sm font-medium text-amber-100 hover:bg-amber-300/30 disabled:cursor-not-allowed disabled:opacity-40";

const SILK: Record<string, string> = { gold: "#f0b73a", red: "#d64545", blue: "#4b7fd6", green: "#3f9d58" };
/** How long a showing of the race takes. */
const SHOW_MS = 16_000;

/** The last race, run again on a canvas. */
function RaceView({ result }: { result: RaceResult }) {
  // The state is copied every second: keep the first copy, or every tick would start the race again.
  const [race] = useState(result);
  const ref = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [over, setOver] = useState(false);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = c.getContext("2d")!;
    let id = 0, t0 = 0, last = 0;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      t0 ||= t;
      if (t - last < 30) return;
      last = t;
      const u = Math.min(1, (t - t0) / SHOW_MS);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRace(ctx, w, h, race, u, t);
      if (u >= 1) { cancelAnimationFrame(id); setOver(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [race, run]);
  return (
    <>
      <canvas ref={ref} aria-label="The midsummer race" className="mt-2 block h-40 w-full rounded-xl" />
      {/* The order is only told once the horses are home. */}
      {over && (
        <ol className="mt-2 space-y-1 text-sm">
          {race.runners.map((r, i) => (
            <li key={r.name} className={`flex items-center gap-2 rounded-lg px-2 py-1 ${r.ours ? "bg-amber-300/15 text-amber-100" : "bg-white/5 text-stone-300"}`}>
              <span className="w-4 tabular-nums">{i + 1}</span>
              <span className="h-3 w-3 rounded-full" style={{ background: SILK[silkOf(race, r.name)] }} />
              {r.name}{r.ours && " (yours)"}
            </li>
          ))}
        </ol>
      )}
      {over && <button onClick={() => { setOver(false); setRun((n) => n + 1); }} className={`${GO} mt-2 w-full`}>Watch it again</button>}
    </>
  );
}

export function StablesPanel({ state, analysis, now, onPrepare, onClose }: {
  state: GameState; analysis: Analysis; now: number; onPrepare: (p: Prep) => void; onClose: () => void;
}) {
  const level = analysis.horses, race = nextRace(state, now), done = prepsFor(state, race.year), last = state.lastRace;
  const [watch, setWatch] = useState(() => !!last && now - last.at < RACE_SHOW_MS);
  const prize = racePrize(analysis.townhallLevel, 1);
  return (
    <aside className={PANEL}>
      <PanelHead title="Stables" onClose={onClose} />
      {level <= 0 ? (
        <p className="mt-2 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The horses are idle: they need grain in store, grooms at work and a road to the Town Hall.</p>
      ) : (
        <div className="mt-2 space-y-1.5">
          <div className={ROW}><span>🐎 Hauling raw goods</span><span className="tabular-nums text-emerald-300">+{Math.round((haulMult(level) - 1) * 100)}% output</span></div>
          <div className={ROW}><span>🐪 Caravans on the road</span><span className="tabular-nums text-emerald-300">{Math.round((1 - tripMult(level)) * 100)}% less time</span></div>
        </div>
      )}
      <h3 className="mt-4 font-display text-xl text-amber-100">The midsummer race</h3>
      <p className="mt-1 text-sm text-stone-300">
        {horseName(state)} runs against three neighbours in {fmtTime((race.at - now) / 1000)}. The winner takes {fmt(prize.coins)} coins, {prize.reputation} reputation and an hour of festival.
      </p>
      {level > 0 && (
        <>
          <div className={`${ROW} mt-2`}><span>Chance of winning</span><span className="tabular-nums text-amber-200">about {Math.round(raceOdds(state, level, race.year) * 20) * 5}%</span></div>
          <ul className="mt-2 space-y-1.5">
            {PREP_ORDER.map((k) => {
              const p = PREPS[k], has = done.includes(k);
              return (
                <li key={k} className="rounded-xl bg-white/5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-100">{p.icon} {p.name}</span>
                    {has ? <span className="text-xs text-emerald-300">Done</span>
                      : <button onClick={() => onPrepare(k)} disabled={!canAfford(state.resources, p.cost)} className={`${GO} !py-1`}>Prepare</button>}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs text-stone-400"><span>{p.text}</span>{!has && <Cost cost={p.cost} have={state.resources} />}</div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {last && (
        <section className="mt-4 border-t border-white/10 pt-3">
          <h3 className="font-display text-xl text-amber-100">Year {last.year}&apos;s race</h3>
          {watch ? <RaceView key={last.at} result={last} /> : <button onClick={() => setWatch(true)} className={`${GO} mt-2 w-full`}>🏇 Watch the race</button>}
          {!!state.racing?.runs && <p className="mt-2 text-xs text-stone-400">{horseName(state)}: {state.racing.runs} run, {state.racing.wins} won.</p>}
        </section>
      )}
    </aside>
  );
}
