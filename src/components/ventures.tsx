"use client";

// The world beyond the town: what the map says about a lost place, an outpost
// or a port, and the panels of the shipyard and the museum.

import { useState } from "react";
import {
  OUTPOST_MAX, PORTS, RELICS, RELIC_COINS, RELIC_SETS, RESOURCE_META, RINGS, SET_ORDER, berths, boatBlocker, boatCost, canAfford, hasRelic, holdOf, relicPayMult, voyageTime, lostPlace, lostReward, museumOpen,
  outpostBlocker, outpostCost, outpostLoad, outpostOf, pilotFee, portById, portTrade, relicsOf, setWhole, surveyBlocker, surveyTime, voyageBlocker, yardLevel,
  type Analysis, type GameState, type OutpostKind, type Place, type Resource, type ResourceBag,
} from "@/game";
import { ResIcon } from "./goods";
import { GO, PanelHead, ROW } from "./places";
import { Cost, PANEL, fmt, fmtTime } from "./ui";

const DO = "mt-2 w-full rounded-lg bg-amber-400 py-1.5 font-semibold text-slate-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-stone-400";

function Goods({ bag }: { bag: ResourceBag }) {
  return (
    <span className="flex flex-wrap gap-x-2 gap-y-1">
      {(Object.entries(bag) as [Resource, number][]).map(([r, v]) => <span key={r} title={RESOURCE_META[r].label} className="flex items-center gap-1 text-xs tabular-nums text-emerald-200"><ResIcon r={r} size={18} />{fmt(v)}</span>)}
    </span>
  );
}
const Line = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="mt-1.5 flex items-start gap-2 text-xs"><span className="w-14 shrink-0 text-stone-400">{label}</span><span className="min-w-0 text-stone-100">{children}</span></div>
);

/** The part of the map's card that is about a lost place, an outpost or a port. */
export function VentureCard({ place, state, analysis, now, onExplore, onOutpost, onPort }: {
  place: Place; state: GameState; analysis: Analysis; now: number; onExplore: (id: number) => void; onOutpost: (kind: OutpostKind) => void; onPort: () => void;
}) {
  if (place.kind === "lost") {
    const p = lostPlace(Number(place.id));
    if (!p) return null;
    if (!place.hidden) return <Line label="Found">🏺 {RELICS[p.relic].name}, for the museum</Line>;
    if (state.survey?.place === p.id) return <p className="mt-2 rounded-lg bg-white/5 p-2 text-xs">🧭 Your explorers are on their way. Back in <b className="tabular-nums text-amber-100">{fmtTime((state.survey.returns - now) / 1000)}</b>.</p>;
    const { goods, reputation } = lostReward(p), { cost } = RINGS[p.ring], why = surveyBlocker(state, analysis, p);
    return (
      <>
        <Line label="Journey">{fmtTime(surveyTime(p, analysis.horses, state) / 1000)}, there and back</Line>
        <Line label="Takes"><Cost cost={cost} have={state.resources} size={18} /></Line>
        <Line label="Brings"><Goods bag={goods} /><span className="mt-0.5 block text-stone-300">+{reputation} reputation, and a piece for the museum</span></Line>
        <button disabled={!!why || !canAfford(state.resources, cost)} onClick={() => onExplore(p.id)} className={DO}>{why ?? (canAfford(state.resources, cost) ? "Send explorers" : "Not enough supplies")}</button>
      </>
    );
  }
  if (place.kind === "outpost") {
    const kind = place.id as OutpostKind, o = outpostOf(state, kind), level = o?.level ?? 0, why = outpostBlocker(state, analysis, kind), full = level >= OUTPOST_MAX, cost = outpostCost(kind, level + 1);
    return (
      <>
        {o && <Line label={`Level ${level}`}><Goods bag={outpostLoad(kind, level, analysis.horses, state)} /><span className="mt-0.5 block text-stone-300">every two hours; next wagon in <span className="tabular-nums">{fmtTime((o.next - now) / 1000)}</span></span></Line>}
        {!full && <Line label={o ? "Next level" : "Sends"}><Goods bag={outpostLoad(kind, level + 1, analysis.horses, state)} />{!o && <span className="mt-0.5 block text-stone-300">home by wagon, every two hours</span>}</Line>}
        {!full && <Line label="Takes"><Cost cost={cost} have={state.resources} size={18} /></Line>}
        <button disabled={!!why || !canAfford(state.resources, cost)} onClick={() => onOutpost(kind)} className={DO}>{why ?? (!canAfford(state.resources, cost) ? "Not enough resources" : o ? `Raise to level ${level + 1}` : "Found the camp")}</button>
      </>
    );
  }
  const p = portById(Number(place.id));
  if (!p) return null;
  const yard = yardLevel(state, analysis) > 0, open = analysis.townhallLevel >= p.unlockAt;
  return (
    <>
      <Line label="Takes"><span className="flex flex-wrap gap-1">{p.takes.map((g) => <span key={g} title={RESOURCE_META[g].label}><ResIcon r={g} size={18} /></span>)}</span></Line>
      <Line label="Gives"><span className="flex items-center gap-1"><ResIcon r={p.gives} size={18} />{RESOURCE_META[p.gives].label}</span></Line>
      <Line label="Voyage">{fmtTime(voyageTime(state, p) / 1000)}, there and back</Line>
      <button disabled={!yard || !open} onClick={onPort} className={DO}>{!open ? `Opens at Town Hall level ${p.unlockAt}` : !yard ? "Needs a working shipyard" : "Send a boat"}</button>
    </>
  );
}

export function ShipyardPanel({ state, analysis, now, port, onBuild, onSail, onClose }: {
  state: GameState; analysis: Analysis; now: number;
  /** The port to start with, when the panel is opened from the map. */
  port?: number;
  onBuild: () => void; onSail: (boat: number, port: number, good: Resource, amount: number, piloted: boolean) => void; onClose: () => void;
}) {
  const level = yardLevel(state, analysis), fleet = state.fleet ?? [], why = boatBlocker(state, analysis), cost = boatCost(fleet.length), hold = holdOf(state, analysis);
  const [portId, setPort] = useState(port ?? 1);
  const p = portById(portId) ?? PORTS[0];
  const [goodRaw, setGood] = useState<Resource | null>(null);
  // The fullest store the port takes, until the player picks another.
  const good = goodRaw && p.takes.includes(goodRaw) ? goodRaw : p.takes.reduce((a, b) => (state.resources[b] > state.resources[a] ? b : a));
  const [part, setPart] = useState(1), [piloted, setPiloted] = useState(true);
  const amount = Math.floor(Math.min(hold, state.resources[good]) * part), fee = piloted ? pilotFee(good, amount) : 0;
  const idle = fleet.find((b) => !b.voyage && b.ready <= now);
  const stop = idle ? voyageBlocker(state, analysis, idle.id, p, good, amount, now) ?? (state.resources.coins < fee ? "Not enough coins for a pilot" : null) : fleet.length ? "No boat is in port" : "Build a boat first";
  return (
    <aside className={PANEL}>
      <PanelHead title="Shipyard" onClose={onClose} />
      {level === 0 && <p className="mt-2 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The yard is closed: it needs shipwrights and a road to the Town Hall.</p>}
      <h3 className="mt-3 text-sm text-stone-400">Your boats, {fleet.length} of {Math.max(fleet.length, berths(level))}</h3>
      <ul className="mt-1 space-y-1.5">
        {fleet.map((b) => (
          <li key={b.id} className={ROW}>
            <span className="text-stone-100">⛵ {b.name}</span>
            <span className="text-right text-xs text-stone-300">{b.ready > now ? <>building, <b className="tabular-nums">{fmtTime((b.ready - now) / 1000)}</b></> : b.voyage ? <>{portById(b.voyage.port)?.name}, back in <b className="tabular-nums">{fmtTime((b.voyage.returns - now) / 1000)}</b></> : "in port"}</span>
          </li>
        ))}
        {fleet.length < 3 && (
          <li className={ROW}>
            <span>{fleet.length ? "Another boat" : "Your first boat"}<Cost cost={cost} have={state.resources} />{why && <span className="block text-[11px] text-stone-400">{why}</span>}</span>
            <button disabled={!!why || !canAfford(state.resources, cost)} onClick={onBuild} className={`${GO} shrink-0 !px-2.5 text-xs`}>Build</button>
          </li>
        )}
      </ul>
      {fleet.length > 0 && (
        <>
          <h3 className="mt-4 text-sm text-stone-400">Where to</h3>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {PORTS.map((q) => {
              const shut = analysis.townhallLevel < q.unlockAt;
              return (
                <button key={q.id} disabled={shut} aria-pressed={q.id === p.id} onClick={() => setPort(q.id)} className={`rounded-xl px-2.5 py-2 text-left text-xs disabled:opacity-40 ${q.id === p.id ? "bg-amber-300/25 ring-1 ring-amber-300/60" : "bg-white/5 hover:bg-white/10"}`}>
                  <span className="block text-stone-100">{q.icon} {q.name}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-stone-400">{shut ? `Town Hall ${q.unlockAt}` : <>{fmtTime(voyageTime(state, q) / 1000)} for <ResIcon r={q.gives} size={16} /></>}</span>
                </button>
              );
            })}
          </div>
          <h3 className="mt-4 text-sm text-stone-400">Cargo</h3>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {p.takes.map((g) => (
              <button key={g} aria-pressed={g === good} onClick={() => setGood(g)} title={RESOURCE_META[g].label} className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs tabular-nums ${g === good ? "bg-amber-300/25 ring-1 ring-amber-300/60" : "bg-white/5 hover:bg-white/10"}`}><ResIcon r={g} size={18} />{fmt(state.resources[g])}</button>
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2 text-xs"><span className="w-24 shrink-0 tabular-nums">{fmt(amount)} of {fmt(hold)}</span><input type="range" min={0.05} max={1} step={0.05} value={part} onChange={(e) => setPart(Number(e.target.value))} className="w-full accent-amber-300" aria-label="How much to load" /></label>
          <label className={`${ROW} mt-2 cursor-pointer`}><span>🧭 Take a pilot<span className="block text-[11px] text-stone-400">{fmt(pilotFee(good, amount))} coins. Without one, {Math.round(p.risk * 100)}% chance of a storm taking half the cargo.</span></span><input type="checkbox" checked={piloted} onChange={(e) => setPiloted(e.target.checked)} className="h-4 w-4 accent-amber-300" /></label>
          <div className={`${ROW} mt-2`}><span className="text-stone-300">Brings home</span><span className="flex items-center gap-1 tabular-nums text-emerald-200"><ResIcon r={p.gives} />{fmt(portTrade(state, p, good, amount))} {RESOURCE_META[p.gives].label.toLowerCase()}</span></div>
          {!hasRelic(state, p.relic) && <p className="mt-1.5 text-xs text-violet-200">🏺 The first safe voyage there brings a piece for the museum.</p>}
          <button disabled={!!stop} onClick={() => idle && onSail(idle.id, p.id, good, amount, piloted)} className={DO}>{stop ?? `Send the ${idle?.name}`}</button>
        </>
      )}
      {state.lastVoyage && <p className="mt-3 rounded-xl bg-white/5 p-2.5 text-xs text-stone-300">Last home: the {state.lastVoyage.boat} from {portById(state.lastVoyage.port)?.name}, with {fmt(state.lastVoyage.amount)} {RESOURCE_META[portById(state.lastVoyage.port)!.gives].label.toLowerCase()}{state.lastVoyage.storm ? " after a storm" : ""}.</p>}
    </aside>
  );
}

export function MuseumPanel({ state, onClose }: { state: GameState; onClose: () => void }) {
  const open = museumOpen(state), have = state.relics?.length ?? 0;
  return (
    <aside className={PANEL}>
      <PanelHead title="Museum" onClose={onClose} />
      {!open && <p className="mt-2 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The doors are shut: it needs staff. Nothing is lost, but no set helps the town until it opens.</p>}
      <p className="mt-2 text-sm text-stone-300">{have} of {Object.keys(RELICS).length} pieces found. Each on show earns at least {RELIC_COINS * relicPayMult(state)} coins an hour from visitors.</p>
      <ul className="mt-3 space-y-2">
        {SET_ORDER.map((id) => {
          const set = RELIC_SETS[id], all = relicsOf(id), n = all.filter((r) => hasRelic(state, r)).length, whole = setWhole(state, id);
          return (
            <li key={id} className={`rounded-xl p-2.5 text-sm ${whole ? "bg-amber-300/10 ring-1 ring-amber-300/30" : "bg-white/5"}`}>
              <div className="flex items-center justify-between gap-2"><span className="text-amber-100">{set.icon} {set.name}</span><span className="text-xs tabular-nums text-stone-300">{n} of {all.length}</span></div>
              <div className={`text-xs ${whole && open ? "text-emerald-300" : "text-stone-400"}`}>{whole ? (open ? "✓ " : "Paused: ") : "Whole set: "}{set.bonus}</div>
              <ul className="mt-1.5 space-y-1">
                {all.map((r) => hasRelic(state, r)
                  ? <li key={r} className="text-xs"><span className="text-stone-100">🏺 {RELICS[r].name}</span> <span className="text-stone-400">{RELICS[r].text}</span></li>
                  : <li key={r} className="text-xs text-stone-500">▫️ Not found yet</li>)}
              </ul>
              {!whole && <div className="mt-1.5 text-[11px] text-stone-400">From: {set.from.charAt(0).toLowerCase() + set.from.slice(1)}</div>}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
