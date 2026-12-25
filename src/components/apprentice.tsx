"use client";

// Apprentices (game/apprentice.ts): the notice, and the sheet where a child is
// matched with a master, takes their lessons and shows a masterpiece.

import { useState } from "react";
import { BUILDINGS, GIFTS, LESSONS, MASTERPIECES, TRADES, TRADE_ORDER, apprenticeNews, bentOf, hopefuls, lessonOf, openTrades, schoolroom, type Analysis, type Bent, type GameState, type Trade } from "@/game";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { fmtTime } from "./ui";
import { DO } from "./ventures";

export function ApprenticeCard({ state, analysis, now, onOpen, onGo }: { state: GameState; analysis: Analysis; now: number; onOpen: () => void; onGo: (building: number) => void }) {
  const news = apprenticeNews(state, analysis, now), l = state.learning?.now;
  if (!news) return null;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 bg-slate-950/85 px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100">{news.stage === "show" ? "🏅" : "🎓"} {news.title}</div>
      <p className="mt-1 text-xs text-stone-300">{news.stage === "start" ? "Choose who learns, and from which workshop. They finish with a masterpiece for the town and a gift that lasts." : news.stage === "lesson" ? `Lesson ${l!.taken.length + 1} of ${LESSONS}, in ${TRADES[l!.trade].name.toLowerCase()}. What you say decides what kind of master they become.` : `${LESSONS} lessons are done. Come and see what ${l!.name} has made.`}</p>
      <div className="mt-2 flex gap-1.5">
        <button onClick={onOpen} className="min-h-9 flex-1 rounded-lg bg-amber-400 px-2 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300">{news.stage === "start" ? "Choose a child" : news.stage === "lesson" ? "Give the lesson" : "See the masterpiece"}</button>
        {l && <button onClick={() => onGo(l.at)} className="min-h-9 rounded-lg bg-white/10 px-2 py-1 text-xs hover:bg-white/20">Show me</button>}
      </div>
    </div>
  );
}

const PICK = "flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm";
const lit = (on: boolean) => (on ? "bg-amber-300/25 text-amber-50 ring-1 ring-amber-300/60" : "bg-white/5 hover:bg-white/10");

export function ApprenticeSheet({ state, analysis, now, onTake, onLesson, onShow, onClose }: {
  state: GameState; analysis: Analysis; now: number; onTake: (home: number, i: number, trade: Trade) => void; onLesson: (b: Bent) => void; onShow: () => void; onClose: () => void;
}) {
  const kids = hopefuls(state, now), trades = openTrades(state, analysis), l = state.learning?.now, done = state.learning?.done ?? [];
  const [kid, setKid] = useState(0), [trade, setTrade] = useState<Trade | null>(null), want = trade && trades.includes(trade) ? trade : trades[0], who = kids[Math.min(kid, kids.length - 1)];
  const lesson = l && l.taken.length < LESSONS && now >= l.next ? lessonOf(state, l) : null, ready = l && l.taken.length >= LESSONS && now >= l.next, bent = l && l.taken.length ? bentOf(l.taken) : null;
  return (
    <Sheet label="Apprentices" onClose={onClose}>
      <div className="flex items-start gap-3">
        <h2 className="min-w-0 flex-1 font-display text-xl text-amber-100">{l ? `${l.name} ${l.surname}, ${TRADES[l.trade].name.toLowerCase()}` : "A child wants to learn a trade"}</h2>
        <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-400 hover:bg-white/10 hover:text-white">✕</button>
      </div>
      {l ? <>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-400" aria-label={`${l.taken.length} of ${LESSONS} lessons done`}>
          {Array.from({ length: LESSONS }, (_, i) => <span key={i} title={l.taken[i] ? `Took it the ${GIFTS[l.taken[i]].way} way` : `Lesson ${i + 1}`} className={`grid h-8 w-8 place-items-center rounded-full ${l.taken[i] ? "bg-amber-300/25" : "bg-white/5"}`}>{l.taken[i] ? GIFTS[l.taken[i]].icon : i + 1}</span>)}
          {bent && <span className="ml-1">So far, a {GIFTS[bent].way} one</span>}
        </div>
        {lesson ? <>
          <p className="mt-3 text-sm text-stone-200">{lesson.text}</p>
          <div className="mt-2 space-y-1.5">{lesson.ways.map((w) => <button key={w.bent} onClick={() => onLesson(w.bent)} className={`${PICK} ${lit(false)}`}><span aria-label={GIFTS[w.bent].way}>{GIFTS[w.bent].icon}</span>{w.text}</button>)}</div>
          <ul className="mt-3 space-y-0.5 text-xs text-stone-400"><li>The way they learn most often becomes their gift:</li>{(["care", "bold", "kind"] as const).map((b) => <li key={b}>{GIFTS[b].icon} {GIFTS[b].name}. {GIFTS[b].text(l.trade)}</li>)}</ul>
        </> : ready ? (
          <div className="mt-3 text-center">
            <p className="text-sm text-stone-300">There is something under a cloth by the {BUILDINGS[schoolroom(state, analysis, l.trade)?.type ?? "townhall"].name.toLowerCase()}.</p>
            <button onClick={onShow} className={DO}>Pull off the cloth</button>
          </div>
        ) : <p className="mt-3 text-sm text-stone-300">{l.name} is practising. {l.taken.length < LESSONS ? "The next lesson" : "The masterpiece"} is ready in {fmtTime((l.next - now) / 1000)}, and a notice will say so.</p>}
      </> : who && want ? <>
        <p className="mt-3 text-sm">Who learns?</p>
        <div className="mt-1 space-y-1.5" role="radiogroup" aria-label="Who learns">{kids.map((c, i) => <button key={`${c.home}.${c.i}`} role="radio" aria-checked={c === who} onClick={() => setKid(i)} className={`${PICK} justify-between ${lit(c === who)}`}><span>{c.name} {c.surname}</span><span className="text-xs text-stone-400">aged {c.age}</span></button>)}</div>
        <p className="mt-3 text-sm">What, and from whom?</p>
        <div className="mt-1 grid gap-1.5 sm:grid-cols-2" role="radiogroup" aria-label="Which trade">{trades.map((t) => <button key={t} role="radio" aria-checked={t === want} onClick={() => setTrade(t)} className={`${PICK} ${lit(t === want)}`}><span>{TRADES[t].icon}</span><span>{TRADES[t].name}<span className="block text-[11px] text-stone-400">at the {BUILDINGS[schoolroom(state, analysis, t)!.type].name.toLowerCase()}</span></span></button>)}</div>
        <button onClick={() => onTake(who.home, who.i, want)} className={DO}>{who.name} learns {TRADES[want].name.toLowerCase()}</button>
        <p className="mt-2 text-xs text-stone-400">{LESSONS} short lessons, half an hour apart. Each trade can have one master of the town&apos;s own.</p>
      </> : <p className="mt-3 text-sm text-stone-300">{trades.length || done.length < TRADE_ORDER.length ? "Nobody is looking for a trade just now." : "Every trade has a master of the town's own."}</p>}
      {done.length > 0 && <>
        <h3 className="mt-4 text-sm text-stone-400">Masters of our own: {done.length} of {TRADE_ORDER.length}</h3>
        <ul className="mt-1 space-y-1.5">{done.map((d) => (
          <li key={d.trade} className="flex items-center gap-3 rounded-xl bg-white/5 p-2 text-sm"><SpriteThumb id={`mp_${d.trade}`} w={48} h={48} /><span><b className="block text-stone-100">{MASTERPIECES[d.trade].name}, by {d.name} {d.surname}</b><span className="text-xs text-emerald-200">{GIFTS[d.bent].icon} {GIFTS[d.bent].text(d.trade)}</span></span></li>
        ))}</ul>
      </>}
    </Sheet>
  );
}

/** The moment the cloth comes off. */
export function MasterpieceSheet({ state, trade, onLook, onClose }: { state: GameState; trade: Trade; onLook: () => void; onClose: () => void }) {
  const d = state.learning?.done.find((x) => x.trade === trade), m = MASTERPIECES[trade];
  if (!d) return null;
  return (
    <Sheet label={m.name} onClose={onClose}>
      <div className="text-center">
        <div className="mx-auto grid w-fit place-items-center rounded-2xl bg-emerald-900/40 p-4"><SpriteThumb id={`mp_${trade}`} w={150} h={150} /></div>
        <h2 className="mt-3 font-display text-2xl text-amber-100">{m.name}</h2>
        <p className="text-sm text-stone-300">{m.text[d.bent]}</p>
        <p className="mt-3 rounded-xl bg-emerald-400/10 p-2 text-sm"><b>{d.name} {d.surname}: {GIFTS[d.bent].name.toLowerCase()}</b><span className="block text-xs text-emerald-200">{GIFTS[d.bent].icon} {GIFTS[d.bent].text(trade)}, for good</span></p>
      </div>
      <button onClick={onLook} className={DO}>See it in the town</button>
    </Sheet>
  );
}
