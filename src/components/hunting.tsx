"use client";

import { CUT_BACK, GAMES, GAME_META, HUNT_ORDER, HUNT_PLANS, forecast, forestLeft, gameRoom, hunters, planOf, wolfCause, type GameState, type HuntPlan } from "@/game";

import { Rich } from "./glyph";
/** The woods and what the hunters may take from them (game/hunting.ts). */
export function HuntView({ state, now, onHunt }: { state: GameState; now: number; onHunt?: (p: HuntPlan) => void }) {
  const w = state.woods, plan = planOf(state), cause = wolfCause(state), f = forestLeft(state);
  if (!w) return <p className="mt-3 rounded-xl tile p-3 text-xs text-stone-300">The hunters are walking the woods. They will know them soon.</p>;
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold text-stone-100"><Rich>🌲 The woods</Rich></span>
        <span className="text-[11px] text-stone-400">{Math.round((f.free / Math.max(1, f.all)) * 100)}% standing · wolves come under {Math.round(CUT_BACK * 100)}%</span>
      </div>
      {GAMES.map((g) => {
        const room = gameRoom(state, g), n = Math.round(w[g]), { born, bag } = forecast(state, g, now), d = born - bag;
        const trend = !n ? "gone" : Math.abs(d) < 0.25 ? "steady" : d > 0 ? "growing" : "falling";
        return (
          <div key={g} className="mt-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-stone-200"><Rich>{GAME_META[g].icon}</Rich> {GAME_META[g].name}</span>
              <span className="tabular-nums text-stone-400">{n} of {room} · <span className={trend === "falling" || trend === "gone" ? "text-amber-200" : trend === "growing" ? "text-emerald-300" : ""}>{trend}</span></span>
            </div>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-veil/10"><div className={`h-full ${n / Math.max(1, room) < 0.3 ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${Math.min(100, (n / Math.max(1, room)) * 100)}%` }} /></div>
          </div>
        );
      })}
      <p className={`mt-2 text-xs ${w.pack >= 2 ? "text-rose-300" : "text-stone-400"}`}>
        <Rich>🐺 </Rich>{w.pack >= 2 ? `${w.pack} wolves are after the sheep and cows.` : w.pack ? "A lone wolf has been seen." : "No wolves about."}
        {cause === "cut" && " Too little of the woods is left standing, and that draws them."}
        {cause === "empty" && " There is no game left in the woods, and that draws them."}
      </p>
      {onHunt && (
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {HUNT_ORDER.map((p) => (
            <button key={p} onClick={() => onHunt(p)} aria-pressed={plan === p}
              className={`rounded-lg px-2 py-1.5 text-left text-xs ${plan === p ? "bg-emerald-400/30 font-semibold text-emerald-50" : "btn-plain text-stone-200"}`}>
              <Rich>{HUNT_PLANS[p].icon}</Rich> {HUNT_PLANS[p].name}
            </button>
          ))}
        </div>
      )}
      <p className="mt-1.5 text-xs text-stone-400">{hunters(state) ? HUNT_PLANS[plan].text : "Nobody is hunting: the lodge needs workers."}</p>
    </div>
  );
}
