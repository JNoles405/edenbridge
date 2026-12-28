"use client";

// The town band (game/band.ts): find players, say who plays in which bar, hear it, and give the day's concert.

import { useEffect, useRef, useState } from "react";
import { TUNES, BAND_PARTS, BARS, BETTER_AFTER, INSTRUMENTS, LEAST_PLAYERS, bandOf, canAfford, concertLeft, concertPay, bandSkill, fancyText, grants, knowsTune, listeners, nextDayIn, partsIn, tryOuts, type Analysis, type BandPart, type Concert, type GameState, type Resource } from "@/game";
import { sound, type Playing } from "@/audio/sound";
import { BAND_H, BAND_W, drawBand } from "@/render/band";
import { SpritePic } from "./board";
import { Mark, Rich } from "./glyph";
import { ResIcon } from "./goods";
import { fmt } from "./ui";

const Stars = ({ n }: { n: number }) => <span className="text-amber-300" role="img" aria-label={`${n} of 3 stars`}>{"★".repeat(n)}<span className="text-stone-600">{"★".repeat(3 - n)}</span></span>;

function Stage({ state, plan, slots, play }: { state: GameState; plan: number[]; slots: number; play: Playing | null }) {
  const ref = useRef<HTMLCanvasElement>(null), now = useRef({ band: bandOf(state), plan, slots, play }), [ready, setReady] = useState(false);
  useEffect(() => { now.current = { band: bandOf(state), plan, slots, play }; });
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0, shown = false;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 33) return;
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / BAND_W, w = Math.round(BAND_W * k), h = Math.round(BAND_H * k), n = now.current;
      if (!w) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const at = n.play?.at() ?? -1, bar = at >= 0 && at < BARS * n.slots ? Math.floor(at / n.slots) : -1;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.imageSmoothingQuality = "high";
      if (drawBand(ctx, n.band, n.plan, bar, still ? 0 : at / 2, still ? 0 : t) && !shown) { shown = true; setReady(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="relative">
      <canvas ref={ref} role="img" aria-label="The band on its stage" className="mx-auto block w-full max-w-[calc(20dvh*1.6)] rounded-xl md:max-w-none" style={{ aspectRatio: `${BAND_W} / ${BAND_H}` }} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Putting out the chairs…</p>}
    </div>
  );
}

function Cost({ state, part, onBuy }: { state: GameState; part: BandPart; onBuy: (p: BandPart) => void }) {
  const { cost, name } = INSTRUMENTS[part];
  return (
    <button disabled={!canAfford(state.resources, cost)} onClick={() => onBuy(part)} aria-label={`Buy a ${name.toLowerCase()}`} className="ml-auto flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg btn-gold px-2.5 text-xs font-semibold text-amber-100 disabled:bg-veil/5 disabled:text-stone-400">
      Buy {(Object.entries(cost) as [Resource, number][]).map(([r, n]) => <span key={r} className="inline-flex items-center gap-0.5"><ResIcon r={r} /> {fmt(n)}</span>)}
    </button>
  );
}

function Players({ state, now, onBuy, onTake }: { state: GameState; now: number; onBuy: (p: BandPart) => void; onTake: (key: number) => void }) {
  const b = bandOf(state), come = tryOuts(state, now), th = "mb-1 mt-3 text-xs font-semibold text-amber-200";
  return (
    <div className="min-h-0 overflow-y-auto px-3 pb-3 text-sm">
      <h3 className={`${th} !mt-0`}>Would like to play today</h3>
      <ul className="grid gap-1.5 md:grid-cols-3">
        {come.map((w) => {
          const has = b.owned.includes(w.part), was = b.players[w.part];
          return (
            <li key={w.key} className="flex items-center gap-2 rounded-xl tile p-2 md:flex-wrap">
              <SpritePic name={`band_${w.part}`} size={44} />
              <div className="min-w-0 flex-1 md:min-w-[70%]">
                <p className="leading-tight"><b className="text-stone-100">{w.name} {w.surname}</b> <Stars n={w.skill} /></p>
                <p className="text-xs leading-snug text-stone-400"><span className="text-stone-200">{INSTRUMENTS[w.part].name}</span>: {w.says}.{was ? ` ${was.name} plays that now.` : ""}</p>
              </div>
              {has ? <button onClick={() => onTake(w.key)} className={`min-h-9 shrink-0 rounded-lg px-3 text-xs font-semibold md:ml-auto ${was ? "btn-plain" : "btn-main"}`}>{was ? "Swap" : "Take on"}</button> : <Cost state={state} part={w.part} onBuy={onBuy} />}
            </li>
          );
        })}
      </ul>
      <p className="mt-1.5 text-xs text-stone-400">Three others come {nextDayIn(now, state)}.</p>
      <h3 className={th}>The band</h3>
      <ul className="grid gap-1.5 sm:grid-cols-2 md:grid-cols-3">
        {BAND_PARTS.map((p) => {
          const w = b.players[p], own = b.owned.includes(p);
          return (
            <li key={p} className="flex items-center gap-2 rounded-xl tile p-2">
              <SpritePic name={`band_${p}`} size={36} dim={!own} />
              <div className="min-w-0 flex-1">
                <p className="leading-tight"><b className="text-stone-100">{INSTRUMENTS[p].name}</b> {w && <Stars n={w.skill} />}</p>
                <p className="text-xs leading-snug text-stone-400">{w ? `${w.name} ${w.surname}${w.skill < 3 ? `, better in ${BETTER_AFTER - w.played} more` : ""}` : own ? "Nobody to play it yet" : `It ${INSTRUMENTS[p].does}`}</p>
              </div>
              {!own && <Cost state={state} part={p} onBuy={onBuy} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BandView({ state, analysis, now, onBuy, onTake, onConcert, onClose }: { state: GameState; analysis: Analysis; now: number; onBuy: (p: BandPart) => void; onTake: (key: number) => void; onConcert: (tune: number, plan: number[]) => Concert | null; onClose: () => void }) {
  const b = bandOf(state), parts = partsIn(b), left = concertLeft(state, now), can = parts.length >= LEAST_PLAYERS;
  const [tab, setTab] = useState<"music" | "players">(can ? "music" : "players"), [tune, setTune] = useState(b.tune), [plan, setPlan] = useState(b.plan), [play, setPlay] = useState<Playing | null>(null), [bar, setBar] = useState(-1);
  // What the three made of it: worked out when it has been heard, not while the bars are being filled in.
  const [met, setMet] = useState<boolean[] | null>(null), [done, setDone] = useState<Concert | null>(null), live = useRef(plan), tuneNow = TUNES[tune], asked = done?.asked ?? listeners(state, now);
  useEffect(() => { live.current = plan; }, [plan]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  useEffect(() => () => play?.stop(), [play]);
  const judge = () => setMet(asked.map((a) => grants(a.wish, live.current, parts)));
  const finish = () => { play?.stop(); setPlay(null); setBar(-1); judge(); };
  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => {
      const at = Math.floor(play.at() / tuneNow.slots);
      setBar(at < BARS ? at : -1);
      if (at >= BARS) { clearInterval(id); finish(); }
    }, 60);
    return () => clearInterval(id);
  });
  const start = () => { setMet(null); setBar(-1); setPlay(sound.playTune(tuneNow, () => live.current, parts)); };
  const concert = () => { const c = onConcert(tune, plan); if (c) { setDone(c); start(); } };
  const change = (next: number[]) => { setPlan(next); setMet(null); setDone(null); };
  const over = done && !play && met;
  return (
    <div role="dialog" aria-modal="true" aria-label="The town band" className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div className="relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden frame text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="min-w-0 flex-1"><h2 className="truncate font-display text-xl leading-tight text-amber-100"><span className="sm:hidden">The band</span><span className="hidden sm:inline">The town band</span></h2><p className="text-xs text-stone-300">{parts.length} of 6 players · {left ? "a concert to give today" : `next concert ${nextDayIn(now, state)}`}</p></div>
          <div role="tablist" className="flex shrink-0 gap-1 rounded-lg tile p-0.5 text-xs font-semibold">
            {(["music", "players"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} disabled={t === "music" && !can} onClick={() => { if (play) finish(); setTab(t); }} className={`min-h-8 rounded-md px-3 capitalize disabled:opacity-40 ${tab === t ? "btn-gold text-amber-100" : "text-stone-300 hover:bg-veil/10"}`}>{t}</button>)}
          </div>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
        </div>
        {tab === "players" ? <><Players state={state} now={now} onBuy={onBuy} onTake={onTake} />{!can && <p className="px-4 pb-3 text-xs text-amber-200">Two make a band. Buy an instrument for somebody above, take them on, and then one more.</p>}</> : (
          <div className="grid min-h-0 gap-2.5 overflow-y-auto px-3 pb-3 text-sm md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-2">
              <Stage state={state} plan={plan} slots={tuneNow.slots} play={play} />
              <div className="flex gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0" role="group" aria-label="Tunes">
                {TUNES.map((t, i) => knowsTune(b, i) ? <button key={t.id} aria-pressed={i === tune} disabled={!!play} onClick={() => { setTune(i); setMet(null); setDone(null); }} title={t.text} className={`min-h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold ${i === tune ? "btn-gold text-amber-100" : "btn-plain"}`}>{t.name}</button>
                  : <span key={t.id} className="grid min-h-9 shrink-0 place-items-center rounded-lg tile px-2.5 text-xs text-stone-500">After {t.after} concerts</span>)}
              </div>
              <p className="hidden text-xs italic text-stone-400 md:block">{tuneNow.text}</p>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <div>
                <h3 className="mb-1 hidden text-xs font-semibold text-amber-200 sm:block">Who plays in which bar</h3>
                <div className="grid gap-1" style={{ gridTemplateColumns: `5.4rem repeat(${BARS}, minmax(0, 1fr))` }}>
                  {parts.map((p) => { const i = BAND_PARTS.indexOf(p), all = plan[i] === 255; return [
                    <button key={p} onClick={() => change(plan.map((m, j) => (j === i ? (all ? 0 : 255) : m)))} aria-label={`${INSTRUMENTS[p].name}: ${all ? "rest in every bar" : "play in every bar"}`} className="flex min-w-0 items-center gap-1 text-left text-xs text-stone-200"><SpritePic name={`band_${p}`} size={22} /><span className="truncate">{INSTRUMENTS[p].name}</span></button>,
                    ...Array.from({ length: BARS }, (_, k) => { const on = !!(plan[i] & (1 << k)); return <button key={p + k} aria-pressed={on} aria-label={`${INSTRUMENTS[p].name}, bar ${k + 1}`} onClick={() => change(plan.map((m, j) => (j === i ? m ^ (1 << k) : m)))} className={`h-7 rounded-md border sm:h-8 ${on ? "border-amber-300/70 bg-gradient-to-b from-amber-400/80 to-amber-600/80" : "border-veil/15 bg-black/30 hover:bg-veil/10"} ${k === bar ? "ring-2 ring-white/80" : ""} ${k === 4 ? "ml-0.5" : ""}`} />; }),
                  ]; })}
                </div>
              </div>
              <ul className="grid gap-1">
                {asked.map((a, i) => { const ok = met?.[i]; return <li key={i} className={`flex items-start gap-2 rounded-lg px-2.5 py-1 sm:py-1.5 ${met ? (ok ? "bg-emerald-500/15" : "bg-rose-500/15") : "tile"}`}><span className={`w-4 shrink-0 text-center font-bold ${ok ? "text-emerald-300" : "text-rose-300"}`}>{met ? (ok ? "✓" : "✗") : ""}</span><p className="leading-snug"><b className="text-stone-100">{a.name}</b> <span className="text-stone-300">“{fancyText(a.wish)}”</span></p></li>; })}
              </ul>
              {over && <div className="rounded-xl border border-amber-300/40 bg-amber-400/10 px-3 py-2"><p className="font-semibold text-amber-100"><Rich>{`🪙 +${fmt(done.coins)} in the hat · +${1 + done.met.filter(Boolean).length} mood for 2 hours`}</Rich></p>{(done.better.length > 0 || done.learnt) && <p className="text-xs text-stone-300">{done.better.length > 0 && `${done.better.join(" and ")} ${done.better.length > 1 ? "have" : "has"} got better. `}{done.learnt && `The band has learnt a new tune: ${done.learnt}.`}</p>}</div>}
              <div className="flex gap-2">
                {play ? <button onClick={finish} className="min-h-11 flex-1 rounded-xl btn-plain font-semibold">Stop</button> : <button onClick={start} className={`min-h-11 flex-1 rounded-xl font-semibold ${left ? "btn-plain" : "btn-gold text-amber-100"}`}>Hear it</button>}
                {left > 0 && !play && <button onClick={concert} className="min-h-11 flex-[1.4] rounded-xl btn-main font-semibold">Give the concert</button>}
              </div>
              {left > 0 && !play && <p className="text-xs text-stone-400">Hear it as often as you like. The hat brings <ResIcon r="coins" /> {fmt(concertPay(analysis.townhallLevel, 3, bandSkill(b)))} if all three are pleased, {fmt(concertPay(analysis.townhallLevel, 0, bandSkill(b)))} if none are.</p>}
              {!play && !sound.settings.sound && <p className="text-xs text-stone-400">Sound is off in Settings, so the band is miming.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** The notice. */
export function BandCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const b = bandOf(state), n = partsIn(b).length, a = listeners(state, now)[0];
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🎻" /> The town band</div>
      <p className="mt-1 text-xs text-stone-300">{n < LEAST_PLAYERS ? "Three villagers are at the bandstand, hoping for an instrument and a place. Two make a band." : `The benches are filling up. ${a ? `${a.name} says: “${fancyText(a.wish)}”` : ""}`}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{n < LEAST_PLAYERS ? "Meet them" : "To the bandstand"}</button>
    </div>
  );
}
