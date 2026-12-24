"use client";

// The army's panel (train, standing orders, march on a camp) and the battle
// view that plays a report from game/army.ts.

import { useEffect, useRef, useState } from "react";
import {
  BREACH, BREACH_MOST, enginesOf, haulBlocker, soften, HUNGRY, RATION, RESOURCE_META, TACTICS, TACTIC_META, TROOPS, TROOP_META, VETERAN, VETERAN_CAP, armyPower, attackForce, bedsOf, campFoe, campLoot, campsAt, crewedLevel, fallenShare, lordFoe, lostPlace, marchBlocker, marketById, noForce, raidFoe, readyForce,
  scouted, sizeOf, soldiersOf, trainBlocker, trainCost, trainSeconds, type Analysis, type Battle, type Foe, type Force, type GameState, type Resource, type Tactic, type Troop,
} from "@/game";
import { BATTLE_MS, castOf, drawBattle } from "@/render/battle";
import { GO, PanelHead, ROW } from "./places";
import { Cost, PANEL, fmt, fmtTime } from "./ui";

/** The first standing frame of a soldier's sheet (104 x 96 cells), or a rider's picture. */
function TroopPic({ t }: { t: Troop }) {
  if (t === "horse") return <span aria-hidden className="h-14 w-12 shrink-0 rounded-lg bg-white/10 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: "url(/sprites/lancer_b_xp.png)" }} />;
  return <span aria-hidden className="h-14 w-12 shrink-0 rounded-lg bg-white/10" style={{ backgroundImage: `url(/sprites/char_soldier_${t}.png)`, backgroundPosition: "-28px -214px" }} />;
}

const small = "h-8 min-w-8 rounded-lg bg-white/10 px-2 text-sm font-semibold text-stone-100 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-35";

/** Who they brought, and what they mean to do if anybody is watching. */
export function FoeLine({ foe, known, hint = "staff a watchtower to see it" }: { foe: Foe; known: boolean; hint?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-stone-300">
      {TROOPS.map((t) => <span key={t} title={TROOP_META[t].name}>{TROOP_META[t].icon} {foe.force[t]}</span>)}
      <span className={known ? "text-amber-200" : "text-stone-400"}>{known ? `They mean to ${TACTIC_META[foe.tactic].name.toLowerCase()}` : `Plan unknown: ${hint}`}</span>
    </div>
  );
}

function TacticPicker({ value, onPick }: { value: Tactic; onPick: (t: Tactic) => void }) {
  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5">
        {TACTICS.map((k) => (
          <button key={k} onClick={() => onPick(k)} aria-pressed={value === k} className={`rounded-lg px-1.5 py-1.5 text-xs font-medium ${value === k ? "bg-amber-300 text-slate-950" : "bg-white/10 text-stone-200 hover:bg-white/20"}`}>
            {TACTIC_META[k].icon} {TACTIC_META[k].name}
          </button>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-stone-400">{TACTIC_META[value].text}. Best for {TROOP_META[TACTIC_META[value].suits].name.toLowerCase()}, and beats “{TACTIC_META[TACTIC_META[value].beats].name}”.</p>
    </div>
  );
}

/**
 * Who goes, how they fight, and what will come of it. Used for camps, lost
 * places and caravans. `foe` is who they meet; `most` its greatest strength
 * where that is not known (robbers).
 */
export function Planner({ state, foe, known, most, support = 0, haul, go, stop, children, onGo }: {
  state: GameState; foe: Foe; known: boolean; most?: number; support?: number; go: string; stop: (send: Force) => string | null; children?: React.ReactNode; onGo: (send: Force, tactic: Tactic, catapults: number) => void;
  /** Can catapults come along? */
  haul?: boolean;
}) {
  const own = haul ? Math.min(BREACH_MOST, enginesOf(state).catapult) : 0;
  const [left, setLeft] = useState(0);
  // Who stays at home, so new soldiers march without being asked.
  const [stay, setStay] = useState<Force>(noForce());
  const [plan, setPlan] = useState<Tactic | null>(null);
  const ready = readyForce(state), send = Object.fromEntries(TROOPS.map((t) => [t, Math.max(0, ready[t] - stay[t])])) as Force, tactic = plan ?? state.army?.tactic ?? "hold";
  const cats = Math.max(0, own - left), strength = most ?? soften(foe, cats).strength, powers = (known ? [foe.tactic] : TACTICS).map((x) => armyPower(state, send, tactic, { ...foe, tactic: x }) + support);
  const low = Math.min(...powers), high = Math.max(...powers), why = stop(send) ?? haulBlocker(state, send, cats), sure = low >= strength, maybe = !sure && high >= strength, falls = Math.round(sizeOf(send) * fallenShare(low, strength));
  return (
    <div className="space-y-2">
      {sizeOf(ready) > 0 && (
        <div className="grid grid-cols-3 gap-1.5">
          {TROOPS.map((t) => (
            <div key={t} className="rounded-lg bg-white/5 p-1.5 text-center text-xs text-stone-300">
              {TROOP_META[t].name}
              <div className="mt-0.5 flex items-center justify-between">
                <button className={small} aria-label={`Send fewer ${TROOP_META[t].name.toLowerCase()}`} disabled={send[t] < 1} onClick={() => setStay({ ...stay, [t]: ready[t] - send[t] + 1 })}>−</button>
                <b className="tabular-nums text-stone-100">{send[t]}</b>
                <button className={small} aria-label={`Send more ${TROOP_META[t].name.toLowerCase()}`} disabled={send[t] >= ready[t]} onClick={() => setStay({ ...stay, [t]: ready[t] - send[t] - 1 })}>+</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <TacticPicker value={tactic} onPick={setPlan} />
      {children}
      {own > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-white/5 p-1.5 text-xs text-stone-300">
          <span>🪨 Catapults: {cats ? `the foe is ${Math.round(BREACH * 100 * cats)}% weaker` : "none"}</span>
          <span className="flex shrink-0 items-center gap-2">
            <button className={small} aria-label="Take fewer catapults" disabled={cats < 1} onClick={() => setLeft(own - cats + 1)}>−</button>
            <b className="tabular-nums text-stone-100">{cats}</b>
            <button className={small} aria-label="Take more catapults" disabled={cats >= own} onClick={() => setLeft(own - cats - 1)}>+</button>
          </span>
        </div>
      )}
      <div className={ROW}>
        <span className={sure ? "text-emerald-200" : maybe ? "text-amber-200" : "text-rose-200"}>{sure ? "You will win" : maybe ? "Could go either way" : "They are too strong"}</span>
        <span className="tabular-nums">{low === high ? low : `${low} to ${high}`} against {most ? `up to ${most}` : strength}</span>
      </div>
      <button disabled={!!why} onClick={() => onGo(send, tactic, cats)} className={`${GO} w-full`}>{why ?? `${go}${falls ? ` · about ${falls} may fall` : ""}`}</button>
    </div>
  );
}

export function ArmyPanel({ state, analysis, now, onTrain, onDismiss, onTactic, onMarch, onWatch, onClose }: {
  state: GameState; analysis: Analysis; now: number; onClose: () => void;
  onTrain: (t: Troop, n: number) => void; onDismiss: (t: Troop) => void; onTactic: (t: Tactic) => void;
  onMarch: (id: number, send: Force, tactic: Tactic, militia: boolean, catapults: number) => void; onWatch: (b: Battle) => void;
}) {
  const ready = readyForce(state), all = soldiersOf(state), beds = bedsOf(state), hurt = state.army?.wounded ?? [], last = state.lastBattle, wins = state.army?.wins ?? 0;
  const camps = campsAt(state, now), known = scouted(state);
  const [pick, setPick] = useState<number | null>(null);
  const [militia, setMilitia] = useState(false);
  const camp = camps.find((c) => c.id === pick) ?? camps[0];
  const help = attackForce(state, analysis);
  const foe = camp && campFoe(state, camp), march = state.army?.march, riding = (state.caravans ?? []).filter((c) => c.escort);
  const threat = raidFoe(state) ?? (state.lord?.stage === "march" ? lordFoe(state) : null);
  return (
    <aside className={PANEL}>
      <PanelHead title="Army" onClose={onClose} />
      <div className={`${ROW} mt-2`}><span>Soldiers and beds</span><span className="tabular-nums text-amber-200">{all} / {beds}</span></div>
      <p className="mt-1 text-[11px] text-stone-400">
        Soldiers hold no job and eat {fmt(all * RATION)} bread an hour.{crewedLevel(state, "smithy") ? " The smithy arms them: +15% strength." : " A working smithy would make them 15% stronger."}
        {wins ? ` ${wins} won ${wins === 1 ? "battle has" : "battles have"} made them ${Math.round(Math.min(VETERAN_CAP, wins * VETERAN) * 100)}% better.` : ""}
      </p>
      {all > 0 && (state.army?.fed ?? 1) < 0.5 && <p className="mt-2 rounded-xl bg-rose-500/15 p-2 text-xs text-rose-200">They are hungry, and fight {Math.round((1 - HUNGRY) * 100)}% worse. Bake more bread.</p>}
      <ul className="mt-2 space-y-1.5">
        {TROOPS.map((t) => {
          const m = TROOP_META[t], stop = trainBlocker(state, analysis, t, 1), five = trainBlocker(state, analysis, t, 5), busy = state.army?.training?.find((x) => x.troop === t);
          return (
            <li key={t} className="flex gap-2 rounded-xl bg-white/5 p-2">
              <TroopPic t={t} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between"><span className="text-sm font-semibold text-stone-100">{m.name}</span><span className="text-lg font-semibold tabular-nums text-amber-100">{ready[t]}</span></div>
                <div className="text-[11px] text-stone-400">{m.text}. Beats {TROOP_META[m.beats].name.toLowerCase()}.</div>
                {busy ? <div className="mt-1 text-xs text-sky-200">{busy.n} in training · {fmtTime((busy.endsAt - now) / 1000)}</div> : (
                  <div className="mt-1 flex items-center justify-between gap-1">
                    <Cost cost={m.cost} have={state.resources} size={15} />
                    <span className="flex shrink-0 gap-1">
                      <button className={small} disabled={!!stop} title={stop ?? `Train one (${fmtTime(trainSeconds(state, t, 1))})`} aria-label={`Train one ${m.one.toLowerCase()}`} onClick={() => onTrain(t, 1)}>+1</button>
                      <button className={small} disabled={!!five} title={five ?? `Train five (${fmtTime(trainSeconds(state, t, 5))}, ${trainCost(t, 5).coins} coins)`} aria-label={`Train five ${m.name.toLowerCase()}`} onClick={() => onTrain(t, 5)}>+5</button>
                    </span>
                  </div>
                )}
                {!busy && stop && <div className="mt-0.5 text-[11px] text-amber-300/80">{stop}</div>}
                {ready[t] > 0 && <button className="mt-0.5 text-[11px] text-stone-400 underline hover:text-stone-200" onClick={() => onDismiss(t)}>Send one back to work</button>}
              </div>
            </li>
          );
        })}
      </ul>
      {hurt.length > 0 && <div className={`${ROW} mt-1.5`}><span>🩹 Wounded</span><span className="text-xs text-stone-300">{hurt.reduce((n, x) => n + sizeOf(x.force), 0)}, up again in {fmtTime((Math.min(...hurt.map((x) => x.back)) - now) / 1000)}</span></div>}

      {march && <div className={`${ROW} mt-1.5`}><span>🚩 {sizeOf(march.force)} {march.won === undefined ? "marching on" : "coming home from"} {lostPlace(march.place)?.name.replace(/^The /, "the ")}</span><span className="shrink-0 text-xs tabular-nums text-stone-300">home in {fmtTime((march.returns - now) / 1000)}</span></div>}
      {riding.map((c) => <div key={c.id} className={`${ROW} mt-1.5`}><span>🐪 {sizeOf(c.escort!.force)} with the caravan to {marketById(c.market)?.name}</span><span className="shrink-0 text-xs tabular-nums text-stone-300">home in {fmtTime((c.returns - now) / 1000)}</span></div>)}
      <p className="mt-2 text-[11px] text-stone-400">Soldiers can also clear lost places on the world map, and ride with caravans to distant markets.</p>

      <h3 className="mt-4 font-display text-xl text-amber-100">March on a camp</h3>
      {!camp || !foe ? <p className="mt-1 text-sm text-stone-400">No bandits are camped near the town.</p> : (
        <div className="mt-2 space-y-2">
          {camps.length > 1 && (
            <div className="flex flex-wrap gap-1.5">{camps.map((c) => (
              <button key={c.id} onClick={() => setPick(c.id)} aria-pressed={c.id === camp.id} className={`rounded-lg px-2 py-1 text-xs ${c.id === camp.id ? "bg-amber-300 text-slate-950" : "bg-white/10 text-stone-200"}`}>{c.den ? "🏴 Stronghold" : "⛺ Camp"} · {c.strength}</button>
            ))}</div>
          )}
          <div className="rounded-xl bg-white/5 p-2">
            <div className="mb-1 text-sm font-semibold text-stone-100">{camp.den ? "🏴 A bandit stronghold" : "⛺ A bandit camp"} of {camp.strength}</div>
            <FoeLine foe={foe} known={known} />
            <div className="mt-1 flex items-center gap-1 text-xs text-stone-300">Holds <Cost cost={campLoot(camp)} have={{ ...state.resources, ...campLoot(camp) } as GameState["resources"]} size={15} /></div>
          </div>
          <Planner key={camp.id} state={state} foe={foe} known={known} support={militia ? help.force : 0} haul go="March" stop={(send) => marchBlocker(state, analysis, camp.id, send, militia, now)} onGo={(send, tactic, cats) => onMarch(camp.id, send, tactic, militia, cats)}>
            <label className="flex items-center gap-2 text-xs text-stone-300"><input type="checkbox" checked={militia} onChange={(e) => setMilitia(e.target.checked)} className="size-4 accent-amber-300" /> Take the watch and the militia too: +{help.force} for {help.bread} bread</label>
          </Planner>
        </div>
      )}

      <h3 className="mt-4 font-display text-xl text-amber-100">Standing orders</h3>
      <p className="mb-1.5 mt-1 text-xs text-stone-400">What the army at home does when somebody attacks the town.</p>
      {threat && <div className="mb-1.5"><FoeLine foe={threat} known={known} /></div>}
      <TacticPicker value={state.army?.tactic ?? "hold"} onPick={onTactic} />
      {last && <button onClick={() => onWatch(last)} className={`${GO} mt-4 w-full`}>⚔️ Watch the last battle</button>}
    </aside>
  );
}

const titleOf = (b: Battle) => ({ camp: "The battle at the camp", raid: "Bandits at the gates", vale: "The fight for the settlement", siege: "The siege", place: `The fight for ${lostPlace(b.where ?? 0)?.name.replace(/^The /, "the ") ?? "the ruins"}`, road: `Robbers on the ${marketById(b.where ?? 0)?.name ?? "market"} road` })[b.foe];

/** A battle played from its report, over everything else. */
export function BattleView({ battle, onOver, onClose }: { battle: Battle; onOver?: (won: boolean) => void; onClose: () => void }) {
  const [b] = useState(battle);
  const [cast] = useState(() => castOf(battle));
  const ref = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [over, setOver] = useState(false);
  const told = useRef(onOver);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = c.getContext("2d")!;
    let id = 0, t0 = 0, last = 0, done = false;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      t0 ||= t;
      if (t - last < 30) return;
      last = t;
      const u = Math.min(1, (t - t0) / BATTLE_MS);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBattle(ctx, w, h, b, cast, u, t);
      if (u >= 0.86 && !done) { done = true; setOver(true); told.current?.(b.won); told.current = undefined; }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [b, cast, run]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  const men = (f: Force) => TROOPS.filter((t) => f[t]).map((t) => `${TROOP_META[t].icon} ${f[t]}`).join("  ");
  const loot = Object.entries(b.loot ?? {}).filter(([, v]) => v).map(([r, v]) => `${fmt(v as number)} ${RESOURCE_META[r as Resource].label.toLowerCase()}`).join(", ");
  return (
    <div role="dialog" aria-modal="true" aria-label={titleOf(b)} className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-2">
          <h2 className="font-display text-xl text-amber-100">{titleOf(b)}</h2>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 rounded-lg text-stone-400 hover:bg-white/10 hover:text-white">✕</button>
        </div>
        <canvas ref={ref} aria-label="The battle" className="block h-64 w-full sm:h-80" />
        <div className="flex justify-between gap-3 px-4 pt-2 text-xs">
          <span><b className="text-sm text-stone-100">Ours</b> · {TACTIC_META[b.tactic].name}<br />{men(b.ours)}{b.support ? `${sizeOf(b.ours) ? "  +  " : ""}watch and walls ${b.support}` : ""}</span>
          <span className="text-right"><b className="text-sm text-stone-100">Theirs</b> · {TACTIC_META[b.theirTactic].name}<br />{men(b.theirs)}</span>
        </div>
        <div className="min-h-24 px-4 pb-4 pt-2">
          {over ? (
            <>
              <p className={`text-sm font-semibold ${b.won ? "text-emerald-200" : "text-rose-200"}`}>{b.won ? "Victory" : "Beaten back"}: {b.power} against {b.strength}</p>
              <p className="text-xs text-stone-300">
                {sizeOf(b.ours) ? `${sizeOf(b.hurt)} wounded, ${sizeOf(b.dead)} lost for good.` : ""}{loot ? ` ${b.foe === "place" || b.foe === "road" ? "On its way home: " : "Brought home "}${loot}.` : ""}
              </p>
              <div className="mt-2 flex justify-end gap-2">
                <button className={GO} onClick={() => { setOver(false); setRun((n) => n + 1); }}>Again</button>
                <button className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300" onClick={onClose}>Done</button>
              </div>
            </>
          ) : <button className="text-xs text-stone-400 underline hover:text-stone-200" onClick={() => { setOver(true); told.current?.(b.won); told.current = undefined; }}>Skip to the end</button>}
        </div>
      </div>
    </div>
  );
}
