"use client";

// The herd of a dairy or a sheep farm, in its info panel: how many animals the
// town keeps, what they give, and the buying and selling of them.

import { STOCK, birthsDue, hayNeed, hayShare, herdOf, roomOf, seasonAt, stockMult, youngOf, type GameState, type Stock } from "@/game";

import { Rich } from "./glyph";
const BTN = "flex-1 rounded-lg btn-gold py-1.5 text-xs font-medium text-amber-100 disabled:cursor-not-allowed disabled:opacity-40";

export function HerdView({ state, kind, now, onTrade }: { state: GameState; kind: Stock; now: number; onTrade: (n: number) => void }) {
  const d = STOCK[kind], have = herdOf(state, kind), room = roomOf(state, kind), free = room - have, young = youngOf(state, kind, now);
  const winter = seasonAt(state, now).season === "winter", births = birthsDue(state, kind), hungry = hayShare(state) < 0.99;
  const some = Math.min(5, free, Math.floor(state.resources.coins / d.buy));
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex justify-between">
        <span><Rich>{d.icon}</Rich> The town&apos;s {d.many}</span><span className="tabular-nums">{have} of {room}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-emerald-400/80" style={{ width: `${room ? (have / room) * 100 : 0}%` }} /></div>
      <p className="mt-1.5 text-xs text-stone-400">
        {free > 0 ? `Every ${d.name} short of a full herd costs output: ×${stockMult(state, d.at).toFixed(2)} now. ` : "A full herd. "}
        {young > 0 && `${young} of them are this year's ${d.young}. `}
        {births > 0 && `About ${births} ${d.young} next spring. `}
        {winter
          ? hungry ? "They are going hungry: without hay some will not see the spring." : `They eat ${Math.round(hayNeed(state, now))} grain an hour until spring.`
          : `All of them together will need ${Math.round(have * d.hay * 2)} grain this winter.`}
      </p>
      <div className="mt-2 flex gap-2">
        <button className={BTN} disabled={free < 1 || state.resources.coins < d.buy} onClick={() => onTrade(1)}>Buy 1 · {d.buy}</button>
        {some > 1 && <button className={BTN} onClick={() => onTrade(some)}>Buy {some} · {some * d.buy}</button>}
        <button className={BTN} disabled={have < 1} onClick={() => onTrade(-1)}>Sell 1 · +{d.sell}</button>
      </div>
    </div>
  );
}
