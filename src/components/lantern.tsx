"use client";

// The lantern market: choose three goods, put prices on them, and watch the
// evening go by. Between the bells the prices can be changed.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BELLS, GOOD_EVENING, LANTERN_MOOD, PRICES, PRICE_WORDS, RESOURCE_META, basketOf, basketPrice, eveningOf, happy, lanternBlocker, lanternStock, lanternTime, lanternsLeft, takings, talkOf,
  type GameState, type Guest, type Resource,
} from "@/game";
import sheet from "@/assets/goods.png";
import { BELL_S, SCENE_H, SCENE_W, bellName, drawLanternScene } from "@/render/lantern";
import { fmt, fmtTime } from "./ui";
import { Mark, Rich } from "./glyph";
import { ResIcon } from "./goods";
import { DO } from "./ventures";

export function LanternCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🏮" /> The lantern market is open</div>
      <p className="mt-1 text-xs text-stone-300">Set out three of your goods, name your prices, and see who buys. The lanterns burn for {fmtTime(Math.max(0, lanternTime(state, now).at - now) / 1000)}.</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">Set up your stall</button>
    </div>
  );
}

function Scene({ goods, guests, bell, run, onRung }: { goods: Resource[]; guests: Guest[]; bell: number; run: boolean; onRung: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), rung = useRef(onRung);
  useEffect(() => { rung.current = onRung; });
  useEffect(() => {
    const c = canvas.current!, ctx = c.getContext("2d")!, img = new Image();
    img.src = sheet.src;
    let raf = 0, from = 0, told = false;
    const frame = (t: number) => {
      from ||= t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / SCENE_W, at = run ? (t - from) / 1000 : -1;
      if (c.width !== Math.round(SCENE_W * k)) { c.width = Math.round(SCENE_W * k); c.height = Math.round(SCENE_H * k); }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.imageSmoothingQuality = "high";
      drawLanternScene(ctx, img, goods, guests, bell, at, t);
      if (at >= BELL_S && !told) { told = true; rung.current(); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [goods, guests, bell, run]);
  return <canvas ref={canvas} className="block w-full" style={{ aspectRatio: `${SCENE_W} / ${SCENE_H}` }} aria-label="Your stalls in the square" />;
}

const sayings = (guests: Guest[], r: Resource) => {
  const of = guests.filter((g) => g.good === r), n = (k: Guest["said"]) => of.filter((g) => g.said === k).length, bought = of.filter((g) => g.coins).length;
  if (!of.length) return "Nobody asked for it";
  if (n("gone") && !bought) return "Sold out";
  return [bought ? `${bought} bought` : "", n("bargain") ? `${n("bargain")} called it a bargain` : "", n("dear") ? `${n("dear")} said too dear` : "", n("gone") ? `${n("gone")} found none left` : ""].filter(Boolean).join(", ");
};

export function LanternView({ state, now, onHold, onHeard, onClose }: {
  state: GameState; now: number; onHold: (night: number, goods: Resource[], prices: number[]) => boolean; onHeard: (n: "bell" | "coin" | "bad") => void; onClose: () => void;
}) {
  const [goods, setGoods] = useState<Resource[]>([]), [steps, setSteps] = useState<number[]>([2, 2, 2]), [said, setSaid] = useState<number[]>([]);
  /** The evening being held: the town as it was at the first bell, so what is shown is what was worked out. */
  const [eve, setEve] = useState<{ from: GameState; night: number } | null>(null), [bell, setBell] = useState(0), [run, setRun] = useState(false), [end, setEnd] = useState<Guest[] | null>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);

  const when = lanternTime(state, now), why = eve ? null : lanternBlocker(state, when.night, now), talk = talkOf(eve?.from ?? state, eve?.night ?? when.night), stock = lanternStock(state);
  // The bells still to come are worked out at the prices now asked: a bell never depends on one after it.
  const [guests, setGuests] = useState<Guest[]>([]), passed = eve ? guests.filter((g) => g.bell < bell || (!run && g.bell === bell)) : [];
  const full = (p: number[]) => [...p, ...Array<number>(BELLS * 3 - p.length).fill(2)];
  const ring = (at: GameState, night: number, b: number) => {
    const asked = [...said.slice(0, b * 3), ...steps];
    setSaid(asked); setGuests(eveningOf(at, night, goods, full(asked))); setBell(b); setRun(true); onHeard("bell");
  };
  const start = () => { const e = { from: state, night: when.night }; setEve(e); ring(e.from, e.night, 0); };
  const rung = () => {
    setRun(false);
    onHeard(guests.some((g) => g.bell === bell && g.coins) ? "coin" : "bad");
    if (bell === BELLS - 1 && eve) { if (onHold(eve.night, goods, said)) setEnd(guests); else onClose(); }
  };
  const toggle = (r: Resource) => setGoods((v) => (v.includes(r) ? v.filter((x) => x !== r) : v.length < 3 ? [...v, r] : v));
  const here = useMemo(() => guests.filter((g) => g.bell === bell), [guests, bell]), coins = takings(passed);

  return (
    <div role="dialog" aria-modal="true" aria-label="The lantern market" className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden frame text-stone-200 shadow-2xl">
        <div className="flex items-center gap-2 px-3 py-2">
          <h2 className="min-w-0 truncate font-display text-xl text-amber-100"><Rich>{eve && !end ? "🏮 Lanterns" : "🏮 The lantern market"}</Rich></h2>
          {eve && !end && <span className="ml-auto shrink-0 text-sm tabular-nums"><b className="text-amber-200">{fmt(coins)}</b> <span className="text-stone-300">coins · {bellName(bell)}</span></span>}
          <button onClick={onClose} aria-label="Close" className={`h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10 ${eve && !end ? "" : "ml-auto"}`}>✕</button>
        </div>
        <div className="min-h-0 overflow-y-auto">
          {eve && !end && <Scene key={`${bell}${run}`} goods={goods} guests={here} bell={bell} run={run} onRung={rung} />}
          <div className="space-y-3 p-3 text-sm">
            {end ? (
              <div aria-live="polite">
                <p className="text-center font-display text-2xl text-amber-100">{fmt(takings(end))} coins</p>
                <p className="text-center text-stone-300">{happy(end)} of {end.length} went home with something{takings(end) >= (state.lanterns?.best ?? 0) && (state.lanterns?.held ?? 0) > 1 ? " · your best evening yet" : ""}.</p>
                <p className="mt-1 text-center text-xs text-stone-400">{happy(end) >= GOOD_EVENING ? `The town talks of it: +${LANTERN_MOOD} mood for three hours.` : `Please ${GOOD_EVENING} of them and the whole town is in better spirits.`}</p>
                <ul className="mt-2 space-y-1 text-xs">{goods.map((r) => <li key={r} className="flex items-center gap-2"><ResIcon r={r} /> <span>{sayings(end, r)}</span></li>)}</ul>
                <button onClick={onClose} className={DO}>Put out the lanterns</button>
              </div>
            ) : why ? (
              <p className="rounded-xl tile p-3 text-center text-stone-300">{why}.{!when.open && <span className="mt-1 block text-xs text-stone-400">The next market evening begins in {fmtTime(Math.max(0, when.at - now) / 1000)}.</span>}</p>
            ) : (
              <>
                <p className="text-xs text-stone-300">People talk of <b className="text-amber-200">{talk.map((r) => RESOURCE_META[r].label.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")}</b> tonight, and will pay more for {talk.length > 1 ? "them" : "it"}.</p>
                {!eve && (
                  <div>
                    <p className="mb-1 text-xs text-stone-400">{goods.length < 3 ? `Choose ${3 - goods.length} more to sell` : "Your three goods"}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {stock.map((r) => (
                        <button key={r} onClick={() => toggle(r)} aria-pressed={goods.includes(r)} aria-label={RESOURCE_META[r].label} title={RESOURCE_META[r].label}
                          className={`relative flex h-11 min-w-11 items-center gap-1 rounded-lg px-1.5 text-xs tabular-nums ${goods.includes(r) ? "chosen" : "tile hover:bg-veil/10"}`}>
                          <ResIcon r={r} /> {fmt(state.resources[r])}
                          {talk.includes(r) && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400" aria-label="Wanted tonight" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {goods.length > 0 && (
                  <ul className="space-y-1.5">
                    {goods.map((r, i) => (
                      <li key={r} className="flex items-center gap-2 rounded-xl tile px-2 py-1.5">
                        <ResIcon r={r} size={26} />
                        <span className="min-w-0 flex-1"><b className="block text-xs">{basketOf(state, r)} {RESOURCE_META[r].label.toLowerCase()}</b><span className="block text-xs text-stone-400">{eve && !run ? sayings(here, r) : PRICE_WORDS[steps[i]]}</span></span>
                        <button aria-label={`${RESOURCE_META[r].label}: ask less`} disabled={run || steps[i] === 0} onClick={() => setSteps((v) => v.map((x, k) => (k === i ? x - 1 : x)))} className="h-9 w-9 rounded-lg btn-plain text-lg disabled:opacity-40">−</button>
                        <span className="w-14 text-center tabular-nums"><b className="text-amber-200">{basketPrice(state, r, steps[i])}</b><span className="block text-[10px] leading-none text-stone-400">coins</span></span>
                        <button aria-label={`${RESOURCE_META[r].label}: ask more`} disabled={run || steps[i] === PRICES.length - 1} onClick={() => setSteps((v) => v.map((x, k) => (k === i ? x + 1 : x)))} className="h-9 w-9 rounded-lg btn-plain text-lg disabled:opacity-40">+</button>
                      </li>
                    ))}
                  </ul>
                )}
                {run ? <p className="py-1.5 text-center text-xs text-stone-300">Six people come by at each bell.</p>
                  : eve ? <button onClick={() => ring(eve.from, eve.night, bell + 1)} className={DO}>Ring the next bell</button>
                    : <button disabled={goods.length < 3} onClick={start} className={`${DO} disabled:opacity-40`}>Light the lanterns</button>}
                {!eve && <p className="text-center text-xs text-stone-400">{lanternsLeft(state, now)} of 3 market evenings left today</p>}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
