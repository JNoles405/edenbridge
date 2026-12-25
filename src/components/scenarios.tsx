"use client";

// Scenarios (game/scenarios.ts): the list to pick from, the card shown in a
// scenario town, and how it ended.

import { useEffect } from "react";
import { ALL_STARS, SCENARIOS, SCENARIO_IDS, nextTrouble, scenarioEnds, scenarioOf, starsNow, type Analysis, type GameState, type ScenarioId } from "@/game";
import { fmtTime } from "./ui";
import { DO } from "./ventures";

/** Each scenario town is saved here, by its id, never in the player's own save. */
export const scenarioKey = (id: ScenarioId) => `edenbridge.scenario.${id}`;
const STARS_KEY = "edenbridge.scenario.stars";
type Won = Partial<Record<ScenarioId, number>>;
export const starsWon = (): Won => { try { return (JSON.parse(localStorage.getItem(STARS_KEY) ?? "{}") as Won | null) ?? {}; } catch { return {}; } };
/** Scenarios with a star at least: their prizes may stand in the town (looks.ts). */
export const prizesWon = () => SCENARIO_IDS.filter((id) => (starsWon()[id] ?? 0) > 0);
/** Keeps the best; says whether this one beat it. */
export function keepStars(id: ScenarioId, stars: number): boolean {
  const won = starsWon();
  if (stars <= (won[id] ?? 0)) return false;
  localStorage.setItem(STARS_KEY, JSON.stringify({ ...won, [id]: stars }));
  return true;
}
const underWay = (id: ScenarioId) => { try { const s = JSON.parse(localStorage.getItem(scenarioKey(id)) ?? "null") as GameState | null; return !!s && !scenarioOf(s)?.over; } catch { return false; } };
const lasts = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`);

function Stars({ n, size = "text-lg" }: { n: number; size?: string }) {
  return <span className={size} role="img" aria-label={`${n} of 3 stars`}>{[0, 1, 2].map((i) => <span key={i} className={i < n ? "text-amber-300" : "text-white/20"}>★</span>)}</span>;
}
function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/95 p-4 text-stone-200 shadow-2xl">{children}</div>
    </div>
  );
}

export function ScenarioPicker({ here, onStart, onResume, onClose }: { here: ScenarioId | null; onStart: (id: ScenarioId) => void; onResume: (id: ScenarioId) => void; onClose: () => void }) {
  const won = starsWon(), total = SCENARIO_IDS.reduce((n, id) => n + (won[id] ?? 0), 0);
  return (
    <Sheet label="Scenarios" onClose={onClose}>
      <div className="flex items-center gap-3">
        <h2 className="font-display text-2xl text-amber-100">Scenarios</h2>
        <span className="text-sm text-amber-200">★ {total} of {ALL_STARS}</span>
        <button onClick={onClose} aria-label="Close" className="ml-auto h-9 w-9 rounded-lg text-stone-300 hover:bg-white/10">✕</button>
      </div>
      <p className="mt-1 text-sm text-stone-300">Another town, one great trouble, and an ending. Your own town is left as it is. The clock stops when you leave.</p>
      <ul className="mt-3 space-y-3">
        {SCENARIO_IDS.map((id) => {
          const c = SCENARIOS[id], on = id !== here && underWay(id);
          return (
            <li key={id} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-start gap-2">
                <span className="text-2xl" aria-hidden>{c.icon}</span>
                <div className="min-w-0 flex-1"><b className="block text-amber-100">{c.name}</b><span className="text-xs text-stone-400">Lasts {lasts(c.minutes)}</span></div>
                <Stars n={won[id] ?? 0} />
              </div>
              <p className="mt-2 text-sm">{c.story}</p>
              <p className="mt-1 text-sm font-medium text-amber-50">{c.task}</p>
              <details className="mt-2 text-xs text-stone-300"><summary className="cursor-pointer text-stone-200">Stars and advice</summary>
                <ul className="mt-1 space-y-1">{c.stars.map((x) => <li key={x.text}><span className="text-amber-300">★</span> {x.text}</li>)}{c.tips.map((x) => <li key={x}>• {x}</li>)}</ul>
              </details>
              <div className="flex gap-2">
                {on && <button onClick={() => onResume(id)} className={DO}>Carry on</button>}
                <button onClick={() => onStart(id)} className={on ? "mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20" : DO}>{on || id === here ? "Start over" : "Start"}</button>
              </div>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/** In the town: what is asked, what comes next, and which stars would be earned now. */
export function ScenarioCard({ state, analysis, now, onLeave }: { state: GameState; analysis: Analysis; now: number; onLeave: () => void }) {
  const r = scenarioOf(state);
  if (!r) return null;
  const c = SCENARIOS[r.id], next = nextTrouble(state), met = starsNow(state, analysis), mins = Math.floor(r.hungry / 60_000);
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-amber-300/50 bg-slate-950/85 px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-amber-100">{c.icon} {c.name}</span>
        <span className="shrink-0 text-[11px] tabular-nums text-stone-300">{r.over ? "over" : `${fmtTime(Math.max(0, scenarioEnds(state) - now) / 1000)} left`}</span>
      </div>
      <p className="mt-1 text-xs text-stone-200">{c.task}</p>
      {next !== null && c.trouble && <p className="mt-1 text-xs font-medium text-rose-200">{c.trouble.name} in {fmtTime(Math.max(0, next - now) / 1000)} ({r.come + 1} of {c.trouble.at.length})</p>}
      <ul className="mt-1.5 space-y-0.5 text-xs">
        {c.stars.map((x, i) => <li key={x.text} className={met[i] ? "text-stone-100" : "text-stone-400"}><span className={met[i] ? "text-amber-300" : "text-white/25"}>★</span> {x.text}</li>)}
      </ul>
      <p className="mt-1 text-[11px] text-stone-400">Now: {analysis.residents} people{r.id === "drowned" ? `, ${r.lost} flooded` : r.id === "siege" ? `, ${r.lost} broke in` : `, hungry for ${mins} min`}</p>
      <button onClick={onLeave} className="mt-2 w-full rounded-lg bg-white/10 py-1 text-xs text-stone-100 hover:bg-white/20">🏠 Back to my town</button>
    </aside>
  );
}

export function ScenarioEnd({ state, analysis, best, onAgain, onLeave, onClose }: { state: GameState; analysis: Analysis; best: boolean; onAgain: () => void; onLeave: () => void; onClose: () => void }) {
  const r = scenarioOf(state);
  if (!r?.over) return null;
  const c = SCENARIOS[r.id], met = starsNow(state, analysis);
  return (
    <Sheet label={`${c.name}: the end`} onClose={onClose}>
      <div className="text-center">
        <Stars n={r.over.stars} size="text-5xl" />
        <h2 className="font-display text-2xl text-amber-100">{c.name}</h2>
        <p className="mt-1 text-sm">{r.over.how}{best ? " Your best yet!" : ""}</p>
      </div>
      <ul className="mx-auto mt-3 max-w-xs space-y-1 text-sm">{c.stars.map((x, i) => <li key={x.text} className={met[i] ? "" : "text-stone-400"}>{met[i] ? "✅" : "▫️"} {x.text}</li>)}</ul>
      <button onClick={onLeave} className={DO}>Back to my town</button>
      <div className="flex gap-2">
        <button onClick={onAgain} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20">Try again</button>
        <button onClick={onClose} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20">Look around</button>
      </div>
    </Sheet>
  );
}
