"use client";

// Panels for the places a building opens: the stables and the midsummer race,
// the tavern with its heroes, and the harbour with its ships.

import { useEffect, useRef, useState } from "react";
import {
  CURIOS, RESOURCE_META, SHIP_REPUTATION, harbourLevel, nextShip, settlerRoom, settlersCost, shipBonus, shipIn, HEROES, STAYS, heroBlocker, heroCost, heroOffers, heroRooms, type HeroId, PREPS, PREP_ORDER, RACE_SHOW_MS, canAfford, haulMult, horseName, nextRace, prepsFor, raceOdds, racePrize, tripMult,
  type Analysis, type Cooked, type DishId, type Food, type GameState, type Prep, type RaceResult,
} from "@/game";
import { drawRace, silkOf } from "@/render/horses";
import { Rich } from "./glyph";
import { ResIcon } from "./goods";
import { KitchenView } from "./kitchen";
import { Cost, PANEL, fmt, fmtTime } from "./ui";

export function PanelHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex flex-wrap items-start justify-between">
      <h2 className="min-w-0 flex-1 font-display text-2xl text-amber-200">{title}</h2>
      <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      <div className="rule mt-1 basis-full" />
    </div>
  );
}
export const ROW = "flex items-center justify-between gap-3 rounded-xl tile px-3 py-2 text-sm";
export const GO = "rounded-xl btn-gold px-3 py-2 text-sm font-medium text-amber-100 disabled:cursor-not-allowed disabled:opacity-40";

const SILK: Record<string, string> = { gold: "#f0b73a", red: "#d64545", blue: "#4b7fd6", green: "#3f9d58" };
/** How long a showing of the race takes. */
const SHOW_MS = 16_000;

/** The last race, run again on a canvas. */
function RaceView({ result }: { result: RaceResult }) {
  // The state is copied every second: keep the first copy, or every tick would start the race again.
  const [race] = useState(result);
  const ref = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [over, setOver] = useState(false);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = c.getContext("2d")!;
    let id = 0, t0 = 0, last = 0;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      t0 ||= t;
      if (t - last < 30) return;
      last = t;
      const u = Math.min(1, (t - t0) / SHOW_MS);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRace(ctx, w, h, race, u, t);
      if (u >= 1) { cancelAnimationFrame(id); setOver(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [race, run]);
  return (
    <>
      <canvas ref={ref} aria-label="The midsummer race" className="mt-2 block h-40 w-full rounded-xl" />
      {/* The order is only told once the horses are home. */}
      {over && (
        <ol className="mt-2 space-y-1 text-sm">
          {race.runners.map((r, i) => (
            <li key={r.name} className={`flex items-center gap-2 rounded-lg px-2 py-1 ${r.ours ? "bg-amber-300/15 text-amber-100" : "tile text-stone-300"}`}>
              <span className="w-4 tabular-nums">{i + 1}</span>
              <span className="h-3 w-3 rounded-full" style={{ background: SILK[silkOf(race, r.name)] }} />
              {r.name}{r.ours && " (yours)"}
            </li>
          ))}
        </ol>
      )}
      {over && <button onClick={() => { setOver(false); setRun((n) => n + 1); }} className={`${GO} mt-2 w-full`}>Watch it again</button>}
    </>
  );
}

/** A hero's portrait: the first standing frame of their sprite sheet (48 x 60 cells; row 2 is "idle"). */
function Portrait({ id }: { id: HeroId }) {
  return <span aria-hidden className="h-[60px] w-12 shrink-0 rounded-lg bg-veil/10" style={{ backgroundImage: `url(/sprites/char_hero_${id}.png)`, backgroundPosition: "0 -120px", backgroundRepeat: "no-repeat" }} />;
}

export function TavernPanel({ state, analysis, now, onHire, onCook, onServe, onClose }: {
  state: GameState; analysis: Analysis; now: number; onHire: (id: HeroId, days: number) => void; onCook: (pot: Food[]) => Cooked; onServe: (d: DishId) => void; onClose: () => void;
}) {
  const [tab, setTab] = useState<"kitchen" | "heroes">("kitchen");
  const rooms = heroRooms(state, analysis), offers = heroOffers(state, now), here = (state.heroes ?? []).filter((h) => h.until > now);
  const inn = offers.heroes.filter((id) => !here.some((h) => h.id === id));
  return (
    <aside className={PANEL}>
      <PanelHead title="Tavern" onClose={onClose} />
      {rooms === 0 && <p className="mt-2 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The tavern is closed: it needs workers and a road to the Town Hall.</p>}
      <div role="tablist" className="mt-3 grid grid-cols-2 gap-1 rounded-xl tile p-1 text-sm">
        {([["kitchen", "🍲 Kitchen"], ["heroes", "🍺 Heroes"]] as const).map(([id, name]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-9 rounded-lg ${tab === id ? "bg-amber-300/25 text-amber-50" : "text-stone-300 hover:bg-veil/10"}`}><Rich>{name}</Rich></button>)}
      </div>
      {tab === "kitchen" ? <KitchenView state={state} analysis={analysis} now={now} onCook={onCook} onServe={onServe} /> : <>
      {here.length > 0 && (
        <>
          <h3 className="mt-3 text-sm sect">In the town&apos;s service ({here.length} of {Math.max(rooms, here.length)})</h3>
          <ul className="mt-1 space-y-1.5">
            {here.map((h) => (
              <li key={h.id} className="flex gap-3 rounded-xl bg-amber-300/10 p-2.5">
                <Portrait id={h.id} />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="flex justify-between gap-2"><span className="font-semibold text-amber-100">{HEROES[h.id].name}</span><span className="shrink-0 text-xs tabular-nums text-stone-300">{fmtTime((h.until - now) / 1000)} left</span></span>
                  <span className="text-xs text-stone-300">{HEROES[h.id].skill}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className="mt-4 text-sm sect">At the bar for {fmtTime((offers.until - now) / 1000)}</h3>
      <ul className="mt-1 space-y-2">
        {inn.map((id) => {
          const why = heroBlocker(state, analysis, id, 1, now);
          return (
            <li key={id} className="rounded-xl tile p-2.5">
              <div className="flex gap-3">
                <Portrait id={id} />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-semibold text-stone-100">{HEROES[id].name}</span>
                  <span className="block text-xs text-stone-400">{HEROES[id].title}</span>
                  <span className="mt-1 block text-xs text-stone-200">{HEROES[id].skill}</span>
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {STAYS.map((x) => (
                  <button key={x.days} disabled={!!heroBlocker(state, analysis, id, x.days, now)} onClick={() => onHire(id, x.days)} className={`${GO} !px-2 text-xs`}>
                    {x.days} day{x.days > 1 ? "s" : ""} · {fmt(heroCost(id, x.days, analysis.townhallLevel).coins!)} coins
                  </button>
                ))}
              </div>
              {why && <p className="mt-1 text-[11px] text-rose-200">{why}</p>}
            </li>
          );
        })}
        {inn.length === 0 && <li className="rounded-xl tile p-3 text-sm text-stone-300">Everyone here already works for the town. New faces come in later.</li>}
      </ul>
      </>}
    </aside>
  );
}

const LINE = "flex items-center justify-between gap-2 rounded-xl tile p-2.5 text-sm";

export function HarbourPanel({ state, analysis, now, onBuy, onLoad, onWelcome, onClose }: {
  state: GameState; analysis: Analysis; now: number; onBuy: (i: number) => void; onLoad: (i: number) => void; onWelcome: () => void; onClose: () => void;
}) {
  const ship = shipIn(state, now), level = harbourLevel(state, analysis), coins = state.resources.coins;
  const curio = ship && CURIOS[ship.curio.id];
  const buy = (i: number, lot: { coins: number; done?: boolean }) => (
    <button disabled={lot.done || coins < lot.coins} onClick={() => onBuy(i)} className={`${GO} shrink-0 !px-2.5 text-xs`}>{lot.done ? "✓ Bought" : `${fmt(lot.coins)} coins`}</button>
  );
  return (
    <aside className={PANEL}>
      <PanelHead title="Harbour" onClose={onClose} />
      {level === 0 && <p className="mt-2 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The harbour is closed, so no ship will call: it needs workers and a road to the Town Hall.</p>}
      <div className={`${ROW} mt-2`}><span className="text-stone-300"><Rich>🏘️ Settlers by the quay</Rich></span><span className="tabular-nums text-stone-100">{state.settlers ?? 0} of {settlerRoom(level)}</span></div>
      {!ship ? (
        <p className="mt-2 rounded-xl tile p-3 text-sm text-stone-300">
          The quay is quiet. The next ship is due in <b className="text-amber-100">{fmtTime((nextShip(state, now) - now) / 1000)}</b>. Ships call in spring, summer and autumn, and stay a little over an hour. Fill your stores: they pay well for a full hold.
        </p>
      ) : (
        <>
          <div className="mt-3 rounded-xl bg-amber-300/10 p-3 text-sm">
            <span className="block font-semibold text-amber-100"><Rich>⛵ </Rich>{ship.name}</span>
            <span className="text-stone-300">out of {ship.port}, sails in <b className="tabular-nums text-amber-100">{fmtTime((ship.leavesAt - now) / 1000)}</b></span>
          </div>
          <h3 className="mt-4 text-sm sect">Cargo it wants</h3>
          <ul className="mt-1 space-y-1.5">
            {ship.wants.map((l, i) => {
              const have = Math.floor(state.resources[l.good]);
              return (
                <li key={l.good} className={LINE}>
                  <span className="flex min-w-0 items-center gap-1.5"><ResIcon r={l.good} /><span><span className="text-stone-100">{l.amount} {RESOURCE_META[l.good].label.toLowerCase()}</span>
                    {!l.done && <span className={`block text-[11px] tabular-nums ${have >= l.amount ? "text-teal-300" : "text-rose-300"}`}>you have {fmt(have)}</span>}</span></span>
                  <button disabled={l.done || have < l.amount} onClick={() => onLoad(i)} className={`${GO} shrink-0 !px-2.5 text-xs`}>{l.done ? "✓ Aboard" : `Load for ${fmt(l.coins)}`}</button>
                </li>
              );
            })}
          </ul>
          <p className="mt-1 text-xs text-stone-400">{ship.wants.every((l) => l.done) ? "The hold is full. The captain drinks your health." : `A full hold pays ${fmt(shipBonus(ship))} coins and ${SHIP_REPUTATION} reputation more.`}</p>
          <h3 className="mt-4 text-sm sect">For sale</h3>
          <ul className="mt-1 space-y-1.5">
            {ship.sells.map((l, i) => (
              <li key={l.good} className={LINE}><span className="flex items-center gap-1.5 text-stone-100"><ResIcon r={l.good} />{l.amount} {RESOURCE_META[l.good].label.toLowerCase()}</span>{buy(i, l)}</li>
            ))}
            <li className={LINE}><span className="min-w-0"><span className="block text-stone-100"><Rich>{curio!.icon}</Rich> {curio!.name}</span><span className="block text-[11px] text-stone-400">{curio!.text}</span></span>{buy(2, ship.curio)}</li>
          </ul>
          {ship.settlers > 0 && (
            <>
              <h3 className="mt-4 text-sm sect">Looking for a home</h3>
              <div className={`${LINE} mt-1`}>
                <span><span className="block text-stone-100"><Rich>🧳 </Rich>{ship.settlers} settlers</span><Cost cost={settlersCost(ship.settlers)} have={state.resources} /></span>
                <button disabled={!canAfford(state.resources, settlersCost(ship.settlers))} onClick={onWelcome} className={`${GO} shrink-0 !px-2.5 text-xs`}>Welcome them</button>
              </div>
            </>
          )}
        </>
      )}
    </aside>
  );
}

export function StablesPanel({ state, analysis, now, onPrepare, onClose }: {
  state: GameState; analysis: Analysis; now: number; onPrepare: (p: Prep) => void; onClose: () => void;
}) {
  const level = analysis.horses, race = nextRace(state, now), done = prepsFor(state, race.year), last = state.lastRace;
  const [watch, setWatch] = useState(() => !!last && now - last.at < RACE_SHOW_MS);
  const prize = racePrize(analysis.townhallLevel, 1);
  return (
    <aside className={PANEL}>
      <PanelHead title="Stables" onClose={onClose} />
      {level <= 0 ? (
        <p className="mt-2 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The horses are idle: they need grain in store, grooms at work and a road to the Town Hall.</p>
      ) : (
        <div className="mt-2 space-y-1.5">
          <div className={ROW}><span><Rich>🐎 Hauling raw goods</Rich></span><span className="tabular-nums text-emerald-300">+{Math.round((haulMult(level) - 1) * 100)}% output</span></div>
          <div className={ROW}><span><Rich>🐪 Caravans on the road</Rich></span><span className="tabular-nums text-emerald-300">{Math.round((1 - tripMult(level)) * 100)}% less time</span></div>
        </div>
      )}
      <h3 className="mt-4 font-display text-xl text-amber-100">The midsummer race</h3>
      <p className="mt-1 text-sm text-stone-300">
        {horseName(state)} runs against three neighbours in {fmtTime((race.at - now) / 1000)}. The winner takes {fmt(prize.coins)} coins, {prize.reputation} reputation and an hour of festival.
      </p>
      {level > 0 && (
        <>
          <div className={`${ROW} mt-2`}><span>Chance of winning</span><span className="tabular-nums text-amber-200">about {Math.round(raceOdds(state, level, race.year) * 20) * 5}%</span></div>
          <ul className="mt-2 space-y-1.5">
            {PREP_ORDER.map((k) => {
              const p = PREPS[k], has = done.includes(k);
              return (
                <li key={k} className="rounded-xl tile p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-100"><Rich>{p.icon}</Rich> {p.name}</span>
                    {has ? <span className="text-xs text-emerald-300">Done</span>
                      : <button onClick={() => onPrepare(k)} disabled={!canAfford(state.resources, p.cost)} className={`${GO} !py-1`}>Prepare</button>}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs text-stone-400"><span>{p.text}</span>{!has && <Cost cost={p.cost} have={state.resources} />}</div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {last && (
        <section className="mt-4 border-t border-veil/10 pt-3">
          <h3 className="font-display text-xl text-amber-100">Year {last.year}&apos;s race</h3>
          {watch ? <RaceView key={last.at} result={last} /> : <button onClick={() => setWatch(true)} className={`${GO} mt-2 w-full`}><Rich>🏇 Watch the race</Rich></button>}
          {!!state.racing?.runs && <p className="mt-2 text-xs text-stone-400">{horseName(state)}: {state.racing.runs} run, {state.racing.wins} won.</p>}
        </section>
      )}
    </aside>
  );
}
