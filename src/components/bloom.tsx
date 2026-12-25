"use client";

// The flower and produce show (game/bloom.ts): entering it, what the crop looks
// like and wants, and the judge's table.

import { useState } from "react";
import { CROPS, CROP_IDS, RIBBONS, RIBBON_MOOD, TENDINGS, bloomNow, cropAt, enterBlocker, placeOfShow, showCoins, showNews, tendingOf, type Analysis, type Crop, type GameState } from "@/game";
import { ResIcon } from "./goods";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { fmt, fmtTime } from "./ui";
import { DO } from "./ventures";

export function BloomCard({ state, analysis, now, onOpen, onGo }: { state: GameState; analysis: Analysis; now: number; onOpen: () => void; onGo?: () => void }) {
  const news = showNews(state, analysis, now), b = bloomNow(state, now);
  if (!news) return null;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 bg-slate-950/85 px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100">{news.stage === "result" ? "🎀" : "💐"} {news.title}</div>
      <p className="mt-1 text-xs text-stone-300">{news.stage === "enter" ? "Three neighbouring towns send their best this summer. Choose what we grow, and look after it. Entries close when spring ends." : news.stage === "tend" ? `Something has changed. Look closely, and choose what to do (${b!.care.length + 1} of ${TENDINGS}).` : "The ribbons are on the tables. Come and see."}</p>
      <div className="mt-2 flex gap-1.5">
        <button onClick={onOpen} className="min-h-9 flex-1 rounded-lg bg-amber-400 px-2 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300">{news.stage === "enter" ? "Choose what to grow" : news.stage === "tend" ? "Look at it" : "See the ribbons"}</button>
        {onGo && news.stage !== "enter" && <button onClick={onGo} className="min-h-9 rounded-lg bg-white/10 px-2 py-1 text-xs hover:bg-white/20">Show me</button>}
      </div>
    </div>
  );
}

const MARKS = [["★", "text-amber-300", "Just what it wanted"], ["●", "text-emerald-300", "That helped a little"], ["○", "text-stone-400", "It did not like that"]] as const;

export function BloomSheet({ state, analysis, now, onEnter, onTend, onSeen, onClose }: {
  state: GameState; analysis: Analysis; now: number; onEnter: (c: Crop) => void; onTend: (w: number) => void; onSeen: () => void; onClose: () => void;
}) {
  const b = bloomNow(state, now), [pick, setPick] = useState<Crop>("rose"), place = b?.result ? placeOfShow(b) : -1, x = b && tendingOf(state, b), shut = enterBlocker(state, analysis, now);
  // Leaving the results is having seen them.
  const close = b?.result && !b.seen ? onSeen : onClose;
  return (
    <Sheet label="The flower and produce show" onClose={close}>
      <div className="flex items-start gap-3">
        <h2 className="min-w-0 flex-1 font-display text-xl text-amber-100">{b?.result ? (place === 0 ? "The blue ribbon is ours!" : "The judge has decided") : b ? CROPS[b.crop].name : "The flower and produce show"}</h2>
        <button onClick={close} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-400 hover:bg-white/10 hover:text-white">✕</button>
      </div>
      {!b ? <>
        <p className="mt-1 text-sm text-stone-300">What shall we send to the judge&apos;s table?</p>
        <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="What to grow">
          {CROP_IDS.map((c) => {
            const can = !!cropAt(state, analysis, c);
            return <button key={c} role="radio" aria-checked={pick === c} disabled={!can} onClick={() => setPick(c)} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-center text-xs disabled:opacity-45 ${pick === c ? "bg-amber-300/25 text-amber-50 ring-1 ring-amber-300/60" : "bg-white/5 hover:bg-white/10"}`}>
              <SpriteThumb id={`show_${c}`} w={80} h={68} />{CROPS[c].name}{!can && <span className="text-[11px] text-stone-400">needs a working {CROPS[c].needs === "apiary" ? "bee garden" : "farm"}</span>}</button>;
          })}
        </div>
        <button onClick={() => onEnter(pick)} disabled={!!shut || !cropAt(state, analysis, pick)} className={DO}>{shut ?? `Grow the ${CROPS[pick].name.toLowerCase()}`}</button>
        <p className="mt-2 text-xs text-stone-400">It wants looking after three times. The judge comes an hour into summer.</p>
      </> : b.result ? <>
        <ol className="mt-3 space-y-1.5">
          {b.result.map((e, i) => (
            <li key={i} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${e.mine ? "bg-amber-300/20 ring-1 ring-amber-300/50" : "bg-white/5"}`}>
              <span className={`size-4 shrink-0 rounded-full ring-2 ring-white/30 ${["bg-blue-500", "bg-red-500", "bg-yellow-400", "bg-stone-500"][i]}`} title={RIBBONS[i]} />
              <span className="flex-1"><b className="text-stone-100">{e.town}</b><span className="block text-xs text-stone-400">{RIBBONS[i]}</span></span><span className="tabular-nums">{e.score}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-center justify-center gap-1 text-sm text-emerald-200"><ResIcon r="coins" size={18} />{fmt(showCoins(state, place))}{place === 0 ? `, and +${RIBBON_MOOD} mood for a year` : ""}</p>
        <p className="mt-1 text-center text-xs text-stone-400">{b.care.length < TENDINGS ? `It was looked after ${b.care.length === 0 ? "not once" : b.care.length === 1 ? "once" : "twice"}, and it showed.` : place === 0 ? "The judge asked for a cutting." : "The judge says: look at the signs, and do what they ask for."}</p>
        <button onClick={close} className={DO}>{place === 0 ? "Hang it in the hall" : "Next year, then"}</button>
      </> : <>
        <div className="mt-3 grid place-items-center rounded-2xl bg-emerald-900/40 p-3"><SpriteThumb id={`grow_${b.crop}_${Math.min(3, 1 + b.care.length)}`} w={150} h={120} /></div>
        <p className="mt-2 flex justify-center gap-2 text-sm">{b.care.map((w, i) => <span key={i} title={MARKS[w][2]} className={MARKS[w][1]}>{MARKS[w][0]} <span className="text-xs">{MARKS[w][2]}</span></span>)}</p>
        {x && now >= b.next ? <>
          <p className="mt-2 text-sm text-stone-200">{x.sign}</p>
          <div className="mt-2 space-y-1.5">{x.ways.map((w) => <button key={w.w} onClick={() => onTend(w.w)} className="flex min-h-11 w-full items-center rounded-lg bg-white/5 px-3 py-1.5 text-left text-sm hover:bg-white/10">{w.text}</button>)}</div>
        </> : <p className="mt-2 text-center text-sm text-stone-300">{x ? `It is doing well by itself. Look again in ${fmtTime((b.next - now) / 1000)}.` : "It is as good as it will ever be. Now we wait for the judge."}</p>}
      </>}
    </Sheet>
  );
}
