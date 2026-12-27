"use client";

// Asking a neighbour town for goods (game/aid.ts): the page where it is done,
// and the line under a price that leads there when the stores fall short.

import { useState } from "react";
import {
  AID_COST, AID_GOODS, AID_REST_MS, AID_TOWNHALL, ALLY_KEEP, MAX_FRIENDSHIP, RESOURCES, RESOURCE_META, aidBlocker, aidOffer, cartsComing, friendshipOf, isAlly, goodsMissing, neighbourTowns,
  type Analysis, type GameState, type Resource, type ResourceBag,
} from "@/game";
import { Rich } from "./glyph";
import { ResIcon } from "./goods";
import { PANEL, fmt, fmtTime } from "./ui";

const lower = (r: Resource) => RESOURCE_META[r].label.toLowerCase();
const list = (rs: Resource[]) => (rs.length > 1 ? `${rs.slice(0, -1).map(lower).join(", ")} and ${lower(rs[rs.length - 1])}` : lower(rs[0]));

/** Under a price: what is missing, and a button to ask for it. Nothing when nothing is. */
export function AskShort({ state, townhall, cost, onAsk }: { state: GameState; townhall: number; cost: ResourceBag; onAsk: (need: ResourceBag) => void }) {
  const need = goodsMissing(state.resources, cost), goods = Object.keys(need) as Resource[];
  if (state.challenge || townhall < AID_TOWNHALL || !goods.length) return null;
  return (
    <button onClick={() => onAsk(Object.fromEntries(goods.map((r) => [r, cost[r]])))} className="mt-2 flex min-h-9 w-full items-center justify-between gap-2 rounded-lg tile px-2.5 py-1.5 text-left text-xs text-stone-300 hover:bg-veil/10">
      <span>Short of {list(goods)}</span><span className="shrink-0 text-sky-300 underline">Ask for some</span>
    </button>
  );
}

/** Pick a good, then a town. `want` is the price they came from: the goods in it that were short. */
export function AskPanel({ state, analysis, now, want, onAsk, onPlayers, onClose }: {
  state: GameState; analysis: Analysis; now: number; want: ResourceBag;
  onAsk: (town: number, good: Resource) => void;
  /** Ask other players instead, when signed in. */
  onPlayers?: (good: Resource, amount: number) => void; onClose: () => void;
}) {
  const need = goodsMissing(state.resources, want);
  const short = (Object.keys(want) as Resource[]).sort((a, b) => Number(AID_GOODS[b] !== undefined) - Number(AID_GOODS[a] !== undefined));
  const goods = [...short, ...RESOURCES.filter((r) => AID_GOODS[r] !== undefined && !short.includes(r))];
  const [good, setGood] = useState<Resource>(goods[0]);
  const carts = cartsComing(state), have = Math.floor(state.resources[good]);
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Ask for goods</h2>
          <p className="text-xs text-stone-400">A neighbour town sends a cart, for {AID_COST} friendship</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      {carts.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-xl bg-emerald-400/10 p-2 text-xs text-emerald-100">
          {carts.map(({ town, aid }) => <li key={town.id} className="flex items-center gap-1.5"><ResIcon r={aid.good} size={18} /><span className="flex-1">{fmt(aid.amount)} {lower(aid.good)} from {town.name}</span><span className="tabular-nums">{fmtTime((aid.due - now) / 1000)}</span></li>)}
        </ul>
      )}
      <h3 className="mt-2 text-sm font-semibold text-amber-100">What do you need?</h3>
      <div role="radiogroup" aria-label="Which goods" className="mt-1 grid grid-cols-7 gap-1 sm:grid-cols-5">
        {goods.map((r) => (
          <button key={r} role="radio" aria-checked={r === good} onClick={() => setGood(r)} title={RESOURCE_META[r].label}
            className={`flex min-h-12 min-w-0 flex-col items-center justify-center rounded-lg px-0.5 py-1 text-[10px] leading-tight ${r === good ? "chosen" : "tile text-stone-300 hover:bg-veil/10"}`}>
            <ResIcon r={r} size={22} /><span className="max-w-full truncate">{RESOURCE_META[r].label}</span>
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-stone-300">You have {fmt(have)} {lower(good)}{need[good] ? <>, and need <b className="text-amber-200">{fmt(need[good]!)}</b> more</> : want[good] ? ", which is enough now" : null}.</p>
      <h3 className="mt-3 text-sm font-semibold text-amber-100">Who will you ask?</h3>
      <ul className="mt-1 space-y-1.5">
        {neighbourTowns(state.seed).map((t) => {
          const why = aidBlocker(state, analysis, t.id, good, now), offer = aidOffer(state, analysis.townhallLevel, t, good), friends = friendshipOf(state, t.id), last = state.aid?.[t.id];
          const rest = why === "They helped you lately" && last ? last.at + AID_REST_MS - now : 0;
          return (
            <li key={t.id} className="rounded-xl tile p-2 text-xs">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base text-amber-100">{t.name}</p>
                  <p className="text-stone-400">Friendship <span className="tabular-nums text-rose-200">{friends}</span> of {MAX_FRIENDSHIP}{AID_GOODS[good] !== undefined && t.sells === good && ", and they make it"}</p>
                </div>
                <button disabled={!!why} onClick={() => onAsk(t.id, good)} className="min-h-10 shrink-0 rounded-lg btn-main px-3 py-1 font-semibold disabled:cursor-not-allowed">
                  {why ? "Ask" : <>Ask for {fmt(offer.amount)}<span className="block text-[10px] font-normal opacity-80">here in {fmtTime(offer.ms / 1000)}</span></>}
                </button>
              </div>
              {why && <p className="mt-1 text-amber-200/90">{why}{rest > 0 ? `. Ask again in ${fmtTime(rest / 1000)}` : ""}.</p>}
              {!why && isAlly(state, t.id) && friends - AID_COST < ALLY_KEEP && <p className="mt-1 text-rose-200">Asking now would end your alliance: it needs {ALLY_KEEP} friendship.</p>}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-stone-400">Friends send more, and sooner. Make friends by delivering what the towns ask for, on the Trade page.</p>
      {onPlayers && <button onClick={() => onPlayers(good, need[good] ?? 0)} className="mt-2 min-h-10 w-full rounded-xl btn-plain px-2 py-1.5 text-sm"><Rich>📣 Ask other players for </Rich>{lower(good)}</button>}
    </aside>
  );
}
