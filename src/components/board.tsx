"use client";

// The town board: what the neighbours ask for (game/favours.ts) and the four
// seasonal baskets (game/finds.ts), one tab each.

import { useEffect, useRef } from "react";
import {
  BASKETS, FAVOURS_TOWNHALL, FINDS, FINDS_OUT, FINDS_TOWNHALL, FRIEND_AT, FRIEND_MOOD, FRIEND_MOOD_CAP, GOLD_EACH, SEASONS, SEASON_META, favourCoins, favourMet, favourText, favoursOpen, findsOf, findsOpen, foundEver, friendsMood, friendsOf, heartsOf, seasonAt,
  type Analysis, type FindId, type GameState, type GoalShow,
} from "@/game";
import { drawSpriteAt, spriteBox, wantSprite } from "@/render/sprites";
import { Glyph, Rich } from "./glyph";
import { ResIcon } from "./goods";
import { GO, PanelHead } from "./places";
import { Cost, PANEL, fmt, fmtTime } from "./ui";

/** A baked sprite, sized to fit a small box. */
export function SpritePic({ name, size, dim }: { name: string; size: number; dim?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const paint = () => {
      // Some pictures are only sent for when they are wanted.
      wantSprite(name);
      const ctx = ref.current?.getContext("2d"), box = spriteBox(name);
      if (ctx && box) {
        const k = Math.min(size / box.w, size / box.h);
        ctx.setTransform(2, 0, 0, 2, 0, 0);
        ctx.clearRect(0, 0, size, size);
        drawSpriteAt(ctx, name, (size - box.w * k) / 2 + box.ax * k, (size - box.h * k) / 2 + box.ay * k, k);
      } else if (tries++ < 40) timer = setTimeout(paint, 500);
    };
    paint();
    return () => clearTimeout(timer);
  }, [name, size]);
  return <canvas ref={ref} width={size * 2} height={size * 2} aria-hidden style={{ width: size, height: size, filter: dim ? "brightness(0) invert(0.55) opacity(0.45)" : undefined }} />;
}

export type BoardTab = "favours" | "finds";

function Favours({ state, analysis, now, onDo, onRefuse, onShow }: {
  state: GameState; analysis: Analysis; now: number; onDo: (slot: number) => void; onRefuse: (slot: number) => void; onShow: (s: GoalShow) => void;
}) {
  if (!favoursOpen(state, analysis.townhallLevel) || !state.favours) return <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">The neighbours start to ask for small favours at Town Hall level {FAVOURS_TOWNHALL}.</p>;
  const friends = friendsOf(state).length, mood = friendsMood(state);
  return (
    <>
      <ul className="mt-3 space-y-2">
        {state.favours.slots.map((slot, i) => {
          const f = slot.favour;
          if (!f) return <li key={i} className="rounded-xl tile px-3 py-2 text-xs text-stone-400">Somebody else will knock in <span className="tabular-nums">{fmtTime((slot.readyAt - now) / 1000)}</span></li>;
          const x = favourText(state, analysis, f), met = favourMet(state, f), hearts = heartsOf(state, f.home), coins = favourCoins(state, f, analysis.townhallLevel);
          return (
            <li key={i} className={`rounded-xl p-3 text-sm ${met ? "bg-emerald-400/15" : "tile"}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-stone-100">{f.name} {f.surname}</span>
                <span className="shrink-0 text-xs text-rose-300" title={x.past ?? "You have not helped them before"} aria-label={`${Math.min(hearts, FRIEND_AT)} of ${FRIEND_AT} favours to be friends`}>{"♥".repeat(Math.min(hearts, FRIEND_AT))}<span className="text-stone-600">{"♥".repeat(Math.max(0, FRIEND_AT - hearts))}</span></span>
              </div>
              <p className="mt-1 text-xs text-stone-300">“{x.says}”</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-100">
                {f.kind === "find" && <SpritePic name={`find_${f.find}`} size={26} />}
                <span className="font-medium">{x.task}</span>
                {f.kind === "goods" && !met && <span className="tabular-nums text-rose-300">you have {fmt(state.resources[f.good!])}</span>}
                {f.kind === "near" && x.cost && <Cost cost={x.cost} have={state.resources} size={16} />}
              </div>
              <div className="mt-2 flex items-center gap-2">
                {met ? <button onClick={() => onDo(i)} className="rounded-lg btn-main px-3 py-1 text-xs font-semibold">{f.kind === "near" ? "Show them" : "Give it"}</button>
                  : x.show ? <button onClick={() => onShow(x.show!)} className="rounded-lg btn-gold px-2.5 py-1 text-xs text-sky-100 ">{x.label ?? "Show me"}</button> : null}
                <span className="flex items-center gap-1 text-xs tabular-nums text-stone-300"><ResIcon r="coins" size={16} />{fmt(coins)}</span>
                <button onClick={() => onRefuse(i)} className="ml-auto rounded-lg px-1.5 py-1 text-[11px] text-stone-400 underline hover:text-white">Not today</button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-stone-400">
        {FRIEND_AT} favours make a household friends of the town: +{FRIEND_MOOD} mood for good, up to +{FRIEND_MOOD_CAP}. {friends ? `Friends so far: ${friends}, for +${mood} mood.` : "No friends yet."}
      </p>
    </>
  );
}

function Baskets({ state, analysis, now, onLook }: { state: GameState; analysis: Analysis; now: number; onLook: (x: number, y: number, f: FindId) => void }) {
  const f = state.finds;
  if (!findsOpen(state, analysis.townhallLevel) || !f) return <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">Flowers, finds and fish start to turn up about the town at Town Hall level {FINDS_TOWNHALL}.</p>;
  const { season, endsAt } = seasonAt(state, now), B = BASKETS[season], mine = findsOf(season), full = f.sets.includes(season), gold = f.gold.includes(season);
  const n = mine.filter((x) => foundEver(state, x)).length;
  return (
    <>
      <div className="mt-3 rounded-xl tile p-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold text-stone-100"><Rich>{B.icon}</Rich> {B.name}<Rich>{gold ? " 🎀" : ""}</Rich></span>
          <span className="text-xs tabular-nums text-stone-400">{n} of {mine.length} · {fmtTime((endsAt - now) / 1000)} left</span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {mine.map((x) => {
            const all = foundEver(state, x);
            return (
              <div key={x} title={all ? FINDS[x].text : "Not found yet"} className="flex flex-col items-center rounded-lg bg-black/20 px-1 py-1.5 text-center">
                <SpritePic name={`find_${x}`} size={44} dim={!all} />
                <span className={`mt-1 text-[10px] leading-tight ${all ? "text-stone-200" : "text-stone-500"}`}>{FINDS[x].name}</span>
                <span className="text-[10px] tabular-nums text-stone-400">{all ? `${f.have[x] ?? 0} to give` : "–"}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-stone-300">
          {full ? <span className="text-emerald-300">✓ {B.perkText}. </span> : <>One of each earns coins, a keystone and, for good: <span className="text-amber-100">{B.perkText.toLowerCase()}</span>. </>}
          {full && !gold && `Find ${GOLD_EACH} of each for a gold ribbon and a purse (${mine.filter((x) => foundEver(state, x) >= GOLD_EACH).length} of ${mine.length} done).`}
        </p>
      </div>
      <div className="mt-2 rounded-xl tile p-3">
        <div className="text-sm text-stone-100">About the town now</div>
        {f.out.length ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {f.out.map((o) => (
              <button key={o.n} onClick={() => onLook(o.x + 0.5, o.y + 0.5, o.id)} className={`${GO} flex items-center gap-1.5 !px-2 !py-1 text-xs`}><SpritePic name={`find_${o.id}`} size={22} />Show me</button>
            ))}
          </div>
        ) : <p className="mt-1 text-xs text-stone-300">You have picked up everything there was.</p>}
        <p className="mt-2 text-xs text-stone-400">Tap one on the map to pick it up.{f.out.length < FINDS_OUT ? ` The next turns up in ${fmtTime(Math.max(0, f.next - now) / 1000)}.` : ""}</p>
      </div>
      <ul className="mt-2 space-y-1 text-xs">
        {SEASONS.filter((q) => q !== season).map((q) => {
          const done = f.sets.includes(q), k = findsOf(q).filter((x) => foundEver(state, x)).length;
          return (
            <li key={q} className="flex items-baseline justify-between gap-3 rounded-lg px-1 py-1">
              <span className="shrink-0 text-stone-200"><Rich>{BASKETS[q].icon}</Rich> {SEASON_META[q].label}<Rich>{f.gold.includes(q) ? " 🎀" : ""}</Rich></span>
              <span className={`text-right ${done ? "text-emerald-300" : "text-stone-400"}`}>{done ? `✓ ${BASKETS[q].perkText}` : `${k} of 4`}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function BoardPanel({ state, analysis, now, tab, onTab, onDo, onRefuse, onShow, onLook, onClose }: {
  state: GameState; analysis: Analysis; now: number; tab: BoardTab; onTab: (t: BoardTab) => void;
  onDo: (slot: number) => void; onRefuse: (slot: number) => void; onShow: (s: GoalShow) => void; onLook: (x: number, y: number, f: FindId) => void; onClose: () => void;
}) {
  const tabs: [BoardTab, string][] = [["favours", "🤝 Favours"], ["finds", "🧺 Baskets"]];
  return (
    <aside className={PANEL}>
      <PanelHead title="Town board" onClose={onClose} />
      <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl tile p-1">
        {tabs.map(([id, label]) => <button key={id} onClick={() => tab !== id && onTab(id)} aria-pressed={tab === id} className={`rounded-lg py-1.5 text-sm ${tab === id ? "bg-amber-300/25 font-medium text-amber-100" : "text-stone-300 hover:bg-veil/10"}`}><Rich>{label}</Rich></button>)}
      </div>
      {tab === "favours" ? <Favours state={state} analysis={analysis} now={now} onDo={onDo} onRefuse={onRefuse} onShow={onShow} /> : <Baskets state={state} analysis={analysis} now={now} onLook={onLook} />}
    </aside>
  );
}

/** Two buttons under the steward's jobs: the quest log, and how full the season's basket is. */
export function BoardLine({ state, analysis, now, quests, onOpen }: { state: GameState; analysis: Analysis; now: number; /** Waiting in the quest log, or null while it is not open. */ quests: number | null; onOpen: (t: "quests" | "finds") => void }) {
  const th = analysis.townhallLevel, { season } = seasonAt(state, now), out = state.finds?.out.length ?? 0;
  if (quests === null) return null;
  const btn = "pointer-events-auto flex min-w-0 flex-1 items-center justify-between gap-1 rounded-xl border border-amber-300/40 card px-3 py-2 text-xs text-stone-100 shadow-xl backdrop-blur-md hover:bg-slate-900";
  return (
    <div className="flex w-full gap-1.5 sm:w-72">
      <button onClick={() => onOpen("quests")} className={btn}><span className="flex items-center gap-1.5 whitespace-nowrap"><Glyph id="quests" fallback="" size={16} />Quests</span>{quests > 0 ? <span className="rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-white" title="Waiting for you">{quests}</span> : <span aria-hidden className="text-stone-500">›</span>}</button>
      {findsOpen(state, th) && <button onClick={() => onOpen("finds")} className={btn}><span className="whitespace-nowrap"><Rich>🧺 Basket </Rich>{findsOf(season).filter((x) => foundEver(state, x)).length}/4</span>{out > 0 ? <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white" title="Lying about the town, waiting to be picked up">{out}</span> : <span className="text-stone-500">›</span>}</button>}
    </div>
  );
}
