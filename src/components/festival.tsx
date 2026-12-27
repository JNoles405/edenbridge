"use client";
// The festival planner: three rows to choose from, what it will do, one button.

import { useState } from "react";
import {
  festivalLength, wineLevel, FEST, FEST_PARTS, FEST_PART_NAMES, FEST_SPEND, PLAIN_FESTIVAL, SEASON_META, canAfford, festMood, festivalBonus, festivalCost, festivalCrowd, festivalGuests, festivalOn, festivalReputation, seasonAt,
  suggestFestival, type Analysis, type FestChoice, type FestPlan, type GameState,
} from "@/game";
import { Rich } from "./glyph";
import { Cost, fmt, fmtTime } from "./ui";

export function FestivalCard({ state, analysis, now, onFestival }: { state: GameState; analysis: Analysis; now: number; onFestival: (p: FestPlan) => void }) {
  const [plan, setPlan] = useState<FestPlan>(PLAIN_FESTIVAL);
  const until = state.festivalUntil ?? 0, on = until > now, mine = festivalOn(state, now);
  const season = seasonAt(state, now).season;
  if (on) {
    const crowd = festivalCrowd(state, now);
    return (
      <div className="mt-3 rounded-xl bg-amber-400/10 p-3 text-sm">
        <div className="flex justify-between"><span className="font-semibold text-amber-100"><Rich>🎉 Festival under way</Rich></span><span className="text-xs text-stone-400">{fmtTime((until - now) / 1000)} left</span></div>
        {mine ? (
          <>
            <p className="mt-1 text-xs text-stone-300">{FEST_PARTS.map((k) => { const c = (FEST[k] as Record<string, FestChoice>)[mine.plan[k]]; return `${c.icon} ${c.name}`; }).join(" · ")}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-veil/10"><div className="h-full rounded-full bg-amber-300" style={{ width: `${crowd * 100}%` }} /></div>
            <p className="mt-1 text-xs text-stone-400">{crowd < 0.95 && until - now > 600_000 ? "The square is filling" : "The square is full"} · +{Math.round(mine.bonus)} mood · {fmt(mine.guests)} guests from other towns</p>
          </>
        ) : <p className="mt-1 text-xs text-stone-400">+20 mood while it lasts.</p>}
      </div>
    );
  }
  const cost = festivalCost(analysis, plan), bonus = festivalBonus(state, plan, now), guests = festivalGuests(state, analysis, bonus), rep = festivalReputation(plan, bonus);
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-stone-100"><Rich>🎉 Plan a festival</Rich></span>
        <button onClick={() => setPlan(suggestFestival(state, analysis, now))} className="rounded-lg btn-plain px-2 py-1 text-xs">Best we can afford</button>
      </div>
      {FEST_PARTS.map((part) => (
        <div key={part} className="mt-2.5">
          <div className="mb-1 text-xs text-stone-400">{FEST_PART_NAMES[part]}</div>
          <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label={FEST_PART_NAMES[part]}>
            {(Object.entries(FEST[part]) as [string, FestChoice][]).map(([id, c]) => {
              const picked = plan[part] === id, liked = c.season === season, again = state.lastFestival?.plan[part] === id;
              return (
                <button key={id} role="radio" aria-checked={picked} onClick={() => setPlan({ ...plan, [part]: id } as FestPlan)}
                  title={`${c.name}${liked ? `: a favourite in ${SEASON_META[season].label.toLowerCase()}` : ""}${again ? ". You had this last time, so it counts half" : ""}`}
                  className={`flex flex-col items-center rounded-lg px-1 py-1.5 text-center leading-tight ring-1 transition ${picked ? "bg-amber-400/20 ring-amber-300/70" : "tile ring-transparent hover:bg-veil/10"}`}>
                  <span className="text-lg"><Rich>{c.icon}</Rich></span>
                  <span className="text-[11px] text-stone-200">{c.name}</span>
                  <span className={`mt-auto pt-0.5 text-[11px] tabular-nums ${again ? "text-stone-400" : liked ? "text-amber-300" : "text-emerald-300"}`}>+{Number(festMood(state, part, id, now).toFixed(1))}<Rich>{liked ? ` ${SEASON_META[season].icon}` : ""}</Rich>{again ? " again" : ""}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="mt-3 text-xs text-stone-300">+{Math.round(bonus)} mood for {fmtTime(festivalLength(state) / 1000)}{wineLevel(state) ? " (with wine)" : ""}{guests ? ` · about ${fmt(guests)} guests leave ${fmt(guests * FEST_SPEND)} coins` : ""}<Rich>{rep ? ` · +${rep} ⭐` : ""}</Rich></p>
      <div className="mt-2"><Cost cost={cost} have={state.resources} /></div>
      <button onClick={() => onFestival(plan)} disabled={!canAfford(state.resources, cost)}
        className="mt-3 w-full rounded-xl btn-main py-2 font-semibold transition disabled:cursor-not-allowed">
        Hold the festival
      </button>
    </div>
  );
}
