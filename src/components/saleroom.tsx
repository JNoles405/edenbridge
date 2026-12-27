"use client";

// The saleroom: three lots a season, bid for against three others. Their faces
// say how much further they will go; the hammer falls when nobody answers.

import { useEffect, useRef, useState } from "react";
import {
  BIDDERS, PORTRAIT_REPUTATION, RARITIES, RARITY_IDS, RARITY_MOOD, RARITY_REPUTATION, lotsOf, mindAt, raritiesUp, saleCall, saleName, saleOf, saleView, seasonAt,
  type Analysis, type GameState, type Mind, type RarityId, type SaleLot,
} from "@/game";
import { ROOM_H, ROOM_W } from "@/render/inside";
import { drawSale, lotSprite, type SaleScene } from "@/render/saleroom";
import { SpritePic } from "./board";
import { Mark, Rich } from "./glyph";
import { fmt, fmtTime } from "./ui";

const FACE: Record<Mind, [string, string]> = { keen: ["Keen", "text-rose-300"], counting: ["Counting", "text-amber-200"], last: ["Nearly done", "text-emerald-300"], out: ["Out", "text-stone-500"] };

function Room({ scene }: { scene: SaleScene }) {
  const ref = useRef<HTMLCanvasElement>(null), now = useRef(scene), [ready, setReady] = useState(false);
  useEffect(() => { now.current = scene; });
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0, shown = false;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 33) return;
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / ROOM_W, w = Math.round(ROOM_W * k), h = Math.round(ROOM_H * k);
      if (!w) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, ROOM_W, ROOM_H);
      ctx.imageSmoothingQuality = "high";
      if (drawSale(ctx, now.current, still ? 0 : t, Date.now()) && !shown) { shown = true; setReady(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="relative">
      <canvas ref={ref} role="img" aria-label="The saleroom" className="mx-auto block w-full max-w-[calc(28dvh*1.29)] md:max-w-[calc(44dvh*1.29)]" style={{ aspectRatio: `${ROOM_W} / ${ROOM_H}` }} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Lighting the candles…</p>}
    </div>
  );
}

const about = (l: SaleLot) => l.kind === "rarity" ? `${RARITIES[l.id].text} There is only one. +${RARITY_REPUTATION} reputation, and +${RARITY_MOOD} mood while it stands in the town.`
  : l.kind === "portrait" ? `The best painter in the valley, for a whole season. +${PORTRAIT_REPUTATION} reputation.`
    : l.kind === "load" ? "Delivered to the door, straight into the stores." : "To keep until you want it: Menu, Power-ups.";

export function SaleView({ state, analysis, now, onBid, onLeave, onStand, onClose }: {
  state: GameState; analysis: Analysis; now: number; onBid: (lot: number, bold: boolean) => { won?: SaleLot; paid?: number } | null; onLeave: () => void; /** Choose a place for one. */ onStand: (id: RarityId) => void; onClose: () => void;
}) {
  const th = analysis.townhallLevel, u = saleOf(state, now), [chosen, setChosen] = useState(() => u.live?.lot ?? Math.max(0, [0, 1, 2].findIndex((i) => !u.gone[i])));
  const [tab, setTab] = useState<"sale" | "own">("sale"), [won, setWon] = useState<{ lot: SaleLot; paid: number } | null>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") { if (won) setWon(null); else onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [won, onClose]);
  const n = u.live?.lot ?? chosen, v = saleView(state, n, th, now), lot = v.lots[n], live = !!u.live, coins = state.resources.coins, up = raritiesUp(state);
  const room = lot.kind !== "load" || state.resources[lot.good] + lot.n <= analysis.storage;
  const bid = (bold: boolean) => { const r = onBid(n, bold); if (r?.won) setWon({ lot: r.won, paid: r.paid ?? 0 }); };
  const scene: SaleScene = { lot, bidders: v.bidders.map((b) => ({ who: b.who, name: b.name, out: v.status === "won" || (live && mindAt(b, v.price, v.step) === "out" && u.live!.by !== b.who) })), call: u.live && u.live.by >= 0 ? { who: u.live.by, text: `${fmt(u.live.price)}!` } : undefined };

  return (
    <div role="dialog" aria-modal="true" aria-label="The saleroom" className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div className="relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden frame text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="min-w-0"><h2 className="truncate font-display text-xl leading-tight text-amber-100">The saleroom</h2><p className="whitespace-nowrap text-xs text-stone-300"><span className="hidden sm:inline">New lots in </span>{fmtTime((seasonAt(state, now).endsAt - now) / 1000)} · <Rich>🪙</Rich> {fmt(coins)}</p></div>
          <div className="ml-auto flex shrink-0 gap-1">{(["sale", "own"] as const).map((k) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-9 rounded-lg px-2.5 text-xs ${tab === k ? "btn-main" : "btn-plain"}`}>{k === "sale" ? "Lots" : `Yours ${u.own.length}/12`}</button>)}</div>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
        </div>
        {tab === "own" ? (
          <div className="grid min-h-0 grid-cols-2 gap-2 overflow-y-auto p-3 pt-1 sm:grid-cols-4">
            {RARITY_IDS.map((id) => {
              const has = u.own.includes(id), stands = up.includes(id);
              return (
                <div key={id} className="flex flex-col items-center gap-1 rounded-xl tile p-2 text-center text-xs">
                  <div className={has ? "" : "opacity-30 grayscale"}><SpritePic name={`rare_${id}`} size={76} /></div>
                  <b className={has ? "text-amber-100" : "text-stone-400"}>{RARITIES[id].name}</b>
                  {has && (stands ? <span className="mt-auto py-2 text-emerald-300">In the town</span> : <button onClick={() => onStand(id)} className="mt-auto min-h-9 w-full rounded-lg btn-main px-2">Choose a place</button>)}
                  {!has && <span className="mt-auto py-2 text-stone-400">Not yet won</span>}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="min-h-0 overflow-y-auto md:grid md:grid-cols-[1fr_19rem] md:gap-3 md:pr-3">
            <div className="px-1"><Room scene={scene} /></div>
            <div className="space-y-2 px-3 pb-3 md:px-0">
              <div className="grid grid-cols-3 gap-1.5">
                {lotsOf(state, now).map((l, i) => (
                  <button key={i} disabled={live && i !== n} aria-pressed={i === n} onClick={() => setChosen(i)} className={`flex min-w-0 flex-col items-center gap-0.5 rounded-xl p-1.5 text-[11px] leading-tight disabled:opacity-45 ${i === n ? "chosen" : "tile hover:bg-veil/10"}`}>
                    <SpritePic name={lotSprite(l)} size={40} dim={!!u.gone[i]} /><span className="line-clamp-2">{saleName(l)}</span>
                    {u.gone[i] && <span className={u.gone[i] === "won" ? "text-emerald-300" : "text-stone-400"}>{u.gone[i] === "won" ? "Yours" : "Gone"}</span>}
                  </button>
                ))}
              </div>
              <div className="rounded-xl tile p-3" aria-live="polite">
                <b className="text-amber-100">{saleName(lot)}</b>
                <p className="mt-0.5 text-xs text-stone-300">{about(lot)}</p>
                {v.status ? <p className="mt-2 text-sm">{v.status === "won" ? "The town won this." : "It went to somebody else."} {u.gone[0] && u.gone[1] && u.gone[2] ? "That was the last lot this season." : "Choose another lot above."}</p> : (
                  <>
                    <p className="mt-2 flex flex-wrap justify-between gap-x-2 text-sm"><span>{u.live ? <>{BIDDERS[u.live.by]}: <b className="tabular-nums text-amber-200">{fmt(v.price)}</b></> : <>Bidding starts at <b className="tabular-nums text-amber-200">{fmt(v.price)}</b></>}</span><span className="text-stone-400">worth about {fmt(v.worth)}</span></p>
                    <ul className="mt-1.5 space-y-0.5 text-xs">{v.bidders.map((b) => { const f = FACE[mindAt(b, v.price, v.step)]; return <li key={b.who} className="flex justify-between gap-2"><span className="truncate">{b.name}</span><span className={`shrink-0 ${f[1]}`}>{u.live?.by === b.who && f === FACE.out ? "Last bid" : f[0]}</span></li>; })}</ul>
                    <div className={`mt-2 grid gap-1.5 ${live ? "grid-cols-3" : "grid-cols-2"}`}>
                      <button disabled={coins < v.plain || !room} onClick={() => bid(false)} className="min-h-11 rounded-lg btn-main px-2 text-sm font-semibold disabled:opacity-50">Bid {fmt(v.plain)}</button>
                      <button disabled={coins < v.bold || !room} onClick={() => bid(true)} className="min-h-11 rounded-lg btn-plain px-2 text-sm font-semibold disabled:opacity-50">Jump <span className="whitespace-nowrap">to {fmt(v.bold)}</span></button>
                      {live && <button onClick={onLeave} className="min-h-11 rounded-lg btn-plain px-2 text-sm">Let it go</button>}
                    </div>
                    <p className="mt-1.5 text-[11px] text-stone-400">{!room ? "There is no room in the stores for this lot." : coins < v.plain ? "Not enough coins for the next bid." : "You pay only if you win. A jump costs more, and scares the others a little."}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
        {won && (
          <div className="absolute inset-0 grid place-items-center bg-slate-950/75 p-4">
            <div className="w-full max-w-sm frame p-4 text-center">
              <p className="text-xs uppercase tracking-wide text-stone-400">Going, going, gone</p>
              <h3 className="font-display text-2xl text-amber-100">{saleName(won.lot)}</h3>
              <div className="my-2 flex justify-center"><SpritePic name={lotSprite(won.lot)} size={140} /></div>
              <p className="text-sm">Yours for <b className="tabular-nums text-amber-200">{fmt(won.paid)}</b> coins.</p>
              {won.lot.kind === "rarity" && <button onClick={() => onStand((won.lot as { id: RarityId }).id)} className="mt-3 min-h-10 w-full rounded-lg btn-main px-3 text-sm font-semibold">Choose a place for it</button>}
              <button onClick={() => setWon(null)} className={`mt-2 min-h-10 w-full rounded-lg px-3 text-sm ${won.lot.kind === "rarity" ? "btn-plain" : "btn-main font-semibold"}`}>Back to the sale</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function SaleCard({ state, analysis, now, onOpen }: { state: GameState; analysis: Analysis; now: number; onOpen: () => void }) {
  if (!saleCall(state, analysis.townhallLevel, now)) return null;
  const u = saleOf(state, now), l = lotsOf(state, now)[u.live?.lot ?? 0];
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🏷️" /> For sale: {saleName(l).replace(/^The/, "the")}</div>
      <div className="mt-1 flex items-center gap-2"><SpritePic name={lotSprite(l)} size={48} /><p className="text-xs text-stone-300">{u.live ? "The room is waiting for your next bid." : "Three others want it too. Bid in the saleroom before the season turns."}</p></div>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">Go to the saleroom</button>
    </div>
  );
}
