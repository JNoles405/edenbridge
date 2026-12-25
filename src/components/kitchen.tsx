"use client";

// The tavern's kitchen (game/kitchen.ts): what goes in the pot, what came out,
// the cookbook and today's menu. And the notice that sends you there.

import { useState } from "react";
import { DISHES, DISH_IDS, LARDER, RESOURCE_META, TRY, cookBlocker, dishOf, kitchenNews, menuBlocker, menuNow, potKey, serveCost, type Analysis, type Cooked, type DishId, type Food, type GameState } from "@/game";
import { ResIcon } from "./goods";
import { SpriteThumb } from "./thumb";
import { fmt, fmtTime } from "./ui";
import { DO } from "./ventures";

export function KitchenCard({ state, analysis, now, onOpen }: { state: GameState; analysis: Analysis; now: number; onOpen: () => void }) {
  const news = kitchenNews(state, analysis, now);
  if (!news) return null;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 bg-slate-950/85 px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100">🍲 {news.title}</div>
      <p className="mt-1 text-xs text-stone-300">{news.first ? "Put two or three things from the larder in one pot, and see what comes out. A good dish on the menu helps the town for a day." : "Put a dish from the cookbook on the menu, and it helps the town for a day. Or try a new pot."}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg bg-amber-400 px-2 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300">Go to the kitchen</button>
    </div>
  );
}

export function KitchenView({ state, analysis, now, onCook, onServe }: { state: GameState; analysis: Analysis; now: number; onCook: (pot: Food[]) => Cooked; onServe: (d: DishId) => void }) {
  const [pot, setPot] = useState<Food[]>([]), [out, setOut] = useState<{ dish: DishId | null; fresh: boolean; says: string } | null>(null);
  const k = state.kitchen, book = k?.book ?? [], menu = menuNow(state, now), key = potKey(pot);
  const known = pot.length > 1 && dishOf(pot), had = known && book.includes(known), spoiled = !!k?.tried.includes(key), why = pot.length > 1 ? cookBlocker(state, analysis, pot) : null;
  const flip = (r: Food) => { setOut(null); setPot((p) => (p.includes(r) ? p.filter((x) => x !== r) : p.length < 3 ? [...p, r] : p)); };
  return (
    <div className="mt-3 text-sm">
      <div className="grid min-h-[92px] place-items-center rounded-xl bg-white/5 p-2 text-center" aria-live="polite">
        {out ? (
          <div className="flex items-center gap-3 text-left">
            <SpriteThumb id={`dish_${out.dish ?? "mystery"}`} w={84} h={68} />
            <span><b className={`block ${out.dish ? "text-amber-100" : "text-rose-200"}`}>{out.dish ? `${out.fresh ? "New dish: " : ""}${DISHES[out.dish].name}` : "Nobody will eat this"}</b><span className="text-xs text-stone-300">{out.says}</span></span>
          </div>
        ) : pot.length ? <div className="flex items-center gap-2">{pot.map((r) => <button key={r} onClick={() => flip(r)} aria-label={`Take out the ${RESOURCE_META[r].label.toLowerCase()}`} className="rounded-xl bg-white/10 p-2 hover:bg-white/20"><ResIcon r={r} size={36} /></button>)}</div>
          : <p className="text-xs text-stone-400">The pot is empty. Choose two or three things.</p>}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5" role="group" aria-label="The larder">
        {LARDER.map((r) => {
          const on = pot.includes(r), short = state.resources[r] < TRY;
          return (
            <button key={r} onClick={() => flip(r)} aria-pressed={on} disabled={short && !on} title={short ? `Not enough ${RESOURCE_META[r].label.toLowerCase()}` : RESOURCE_META[r].label}
              className={`flex min-h-14 flex-col items-center justify-center rounded-lg px-1 py-1 text-[11px] disabled:opacity-35 ${on ? "bg-amber-300/25 ring-1 ring-amber-300/60" : "bg-white/5 hover:bg-white/10"}`}>
              <ResIcon r={r} size={24} />{RESOURCE_META[r].label}<span className="tabular-nums text-stone-400">{fmt(Math.floor(state.resources[r]))}</span>
            </button>
          );
        })}
      </div>
      <button disabled={pot.length < 2 || !!why || spoiled || !!had} className={DO} onClick={() => { const c = onCook(pot); if (c.ok) { setOut({ dish: c.dish ?? null, fresh: !!c.fresh, says: c.says ?? "" }); setPot([]); } }}>
        {pot.length < 2 ? "Choose two or three things" : had ? `That is ${DISHES[known].name.toLowerCase()}: it is in the book` : spoiled ? "Tried before, and regretted" : why ?? `Cook it (${TRY} of each)`}
      </button>

      <h3 className="mt-4 text-stone-400">On the menu</h3>
      {menu ? (
        <p className="mt-1 flex items-center gap-3 rounded-xl bg-emerald-400/10 p-2"><SpriteThumb id={`dish_${menu}`} w={48} h={40} /><span className="flex-1"><b className="block text-stone-100">{DISHES[menu].name}</b><span className="text-xs text-emerald-200">{DISHES[menu].good}</span></span><span className="text-xs tabular-nums text-stone-300">{fmtTime((k!.menu!.until - now) / 1000)}</span></p>
      ) : <p className="mt-1 text-xs text-stone-300">{book.length ? "Nothing yet. Choose a dish from the book." : "Nothing yet. Find a dish first."}</p>}

      <h3 className="mt-4 text-stone-400">The cookbook: {book.length} of {DISH_IDS.length}</h3>
      <ul className="mt-1 space-y-1.5">
        {book.map((d) => {
          const no = menuBlocker(state, analysis, d);
          return (
            <li key={d} className="flex items-center gap-2 rounded-xl bg-white/5 p-2">
              <SpriteThumb id={`dish_${d}`} w={48} h={40} />
              <span className="min-w-0 flex-1"><b className="block text-stone-100">{DISHES[d].name}</b><span className="block text-xs text-emerald-200">{DISHES[d].good}</span>
                <span className="mt-0.5 flex gap-2 text-xs tabular-nums text-stone-300">{Object.entries(serveCost(d, analysis)).map(([r, n]) => <span key={r} className="flex items-center gap-0.5"><ResIcon r={r as Food} size={15} />{n}</span>)}</span></span>
              <button disabled={menu === d || !!no} title={no ?? undefined} onClick={() => onServe(d)} className="min-h-9 shrink-0 rounded-lg bg-amber-300/20 px-2.5 text-xs font-medium text-amber-100 hover:bg-amber-300/30 disabled:cursor-not-allowed disabled:opacity-40">{menu === d ? "On now" : no?.startsWith("Not enough") ? no.replace(/:.*/, "") : "Serve"}</button>
            </li>
          );
        })}
      </ul>
      {book.length < DISH_IDS.length && <p className="mt-2 text-xs text-stone-400">{DISH_IDS.length - book.length} pages are still empty.{k?.tried.length ? ` ${k.tried.length} ${k.tried.length === 1 ? "pot has" : "pots have"} gone wrong so far.` : ""}</p>}
    </div>
  );
}
