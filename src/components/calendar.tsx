"use client";

// The feasts of the year (game/calendar.ts): the story of the one that is on,
// and what else the year holds.

import { useState } from "react";
import {
  FEASTS_OF_YEAR, FEAST_IDS, FEAST_TOWNHALL, FORMS, answerFeast, canAfford, feastBlocker, feastOn, heldNow, inTime, wayCost, yearAhead,
  type FeastId, type GameState, type Result,
} from "@/game";
import { Mark, Rich } from "./glyph";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { Cost, fmt, fmtTime } from "./ui";
import { DO } from "./ventures";

const day = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

export function FeastCard({ now, state, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const f = feastOn(now), h = heldNow(state, now);
  if (!f || !h) return null;
  const d = FEASTS_OF_YEAR[f.id];
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-rose-200/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e={d.icon} /> {d.name}</div>
      <p className="mt-1 text-xs text-stone-300">{h.ways.length ? `The story goes on: part ${h.ways.length + 1} of ${d.scenes.length}.` : d.blurb}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{h.ways.length ? "Hear the next part" : "Somebody has come"}</button>
    </div>
  );
}

function Story({ state, now, apply, onAnswer, onPlace }: { state: GameState; now: number; apply: (f: (s: GameState) => Result) => boolean; onAnswer: (last: boolean) => void; onPlace: () => void }) {
  const f = feastOn(now)!, h = heldNow(state, now)!, d = FEASTS_OF_YEAR[f.id], why = feastBlocker(state, now), n = h.ways.length, told = n >= d.scenes.length, scene = d.scenes[n];
  const before = n ? d.scenes[n - 1].ways[h.ways[n - 1]] : null;
  return (
    <section className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-center gap-3">
        <SpriteThumb id={`fe_${f.id}_main`} w={56} h={66} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg text-amber-100">{d.name}</h3>
          <p className="text-xs text-stone-400">{f.ends - now > 2 * 86_400_000 ? `${Math.ceil((f.ends - now) / 86_400_000)} days` : fmtTime((f.ends - now) / 1000)} left · {told ? "told to the end" : `part ${n + 1} of ${d.scenes.length}`}</p>
        </div>
      </div>
      {before && <p className="mt-2 border-l-2 border-amber-300/40 pl-2 italic text-stone-300">{before.then}</p>}
      {told ? (
        <>
          <p className="mt-2">{d.end}</p>
          <div className="mt-2 flex items-center gap-3 rounded-lg bg-amber-300/10 p-2"><SpriteThumb id={FORMS.ornament![d.form].key} w={70} h={78} /><span><b className="text-amber-100">{d.keepsake}</b><span className="block text-xs text-stone-300">Yours to keep, and to stand in town.</span></span></div>
          <button onClick={onPlace} className={DO}>Stand it in town</button>
        </>
      ) : why ? <p className="mt-2 text-stone-300">{why}.</p> : (
        <>
          <p className="mt-2 leading-relaxed">{scene.text}</p>
          <div className="mt-3 grid gap-2">
            {scene.ways.map((w, i) => {
              const { wants, coins } = wayCost(state, w), can = canAfford(state.resources, wants);
              return (
                <button key={w.say} disabled={!can} onClick={() => { if (apply((s) => answerFeast(s, i, Date.now()))) onAnswer(n + 1 === d.scenes.length); }} className="rounded-lg btn-gold px-3 py-2 text-left disabled:opacity-60">
                  <b className="block text-stone-100">{w.say}</b>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"><Cost cost={wants} have={state.resources} /><span className="text-emerald-200"><Rich>{`🪙 +${fmt(coins)}`}</Rich></span></span>
                </button>
              );
            })}
          </div>
          {!inTime(state, now) && <p className="mt-2 text-xs text-stone-400">There are too few days left to hear it all this year.</p>}
        </>
      )}
    </section>
  );
}

export function YearSheet({ state, now, apply, onAnswer, onPlace, onClose }: {
  state: GameState; now: number; apply: (f: (s: GameState) => Result) => boolean; onAnswer: (last: boolean) => void; onPlace: () => void; onClose: () => void;
}) {
  const on = feastOn(now), days = yearAhead(now), [look, setLook] = useState<FeastId | null>(null);
  return (
    <Sheet label="Calendar" onClose={onClose}>
      <div className="flex items-start justify-between gap-2">
        <div><h2 className="font-display text-xl text-amber-100">The feasts of the year</h2><p className="text-sm text-stone-300">Real dates. Each brings a story in four parts, one a day, and leaves a keepsake.</p></div>
        <button onClick={onClose} aria-label="Close" className="-mr-1 -mt-1 h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
      </div>
      {on && <Story state={state} now={now} apply={apply} onAnswer={onAnswer} onPlace={onPlace} />}
      <ul className="mt-3 space-y-1.5">
        {days.map((x) => {
          const mid = x.id === "midwinter", d = mid ? null : FEASTS_OF_YEAR[x.id as FeastId], had = !mid && state.keepsakes?.[x.id as FeastId], open = look === x.id;
          return (
            <li key={x.id} className="rounded-xl tile">
              <button onClick={() => setLook(open || mid ? null : (x.id as FeastId))} aria-expanded={mid ? undefined : open} className="flex min-h-12 w-full items-center gap-3 px-2.5 py-1.5 text-left">
                <SpriteThumb id={mid ? "midwinter_tree" : `fe_${x.id}_main`} w={36} h={42} className="shrink-0" />
                <span className="min-w-0 flex-1"><b className="block text-sm text-stone-100">{d?.name ?? "Midwinter"}</b><span className="text-xs text-stone-400">{mid ? "18 December to 2 January" : `${day(x.at)} to ${day(x.ends - 1)}`}</span></span>
                <span className={`shrink-0 text-right text-xs ${x.on ? "font-semibold text-emerald-300" : "text-stone-300"}`}>{x.on ? "On now" : `in ${Math.ceil((x.at - now) / 86_400_000)} days`}{had ? <span className="block text-amber-200">Kept {had}</span> : null}</span>
              </button>
              {open && d && (
                <div className="flex items-center gap-3 px-3 pb-2.5 text-xs text-stone-300">
                  <span className={had ? "" : "opacity-30 brightness-0 invert"}><SpriteThumb id={FORMS.ornament![d.form].key} w={54} h={60} /></span>
                  <p>{d.blurb} <span className="text-amber-200">{had ? d.keepsake : "Its keepsake can only be had then"}.</span></p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-stone-400">{FEAST_IDS.filter((k) => state.keepsakes?.[k]).length} of {FEAST_IDS.length} keepsakes{(state.buildings.find((b) => b.type === "townhall")?.level ?? 1) < FEAST_TOWNHALL ? ` · the stories need Town Hall ${FEAST_TOWNHALL}` : ""}</p>
    </Sheet>
  );
}
