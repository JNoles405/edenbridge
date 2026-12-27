"use client";

// Under the town: the cutaway, and what can be done with the place picked in it.

import { useEffect, useRef, useState } from "react";
import {
  BEDS_MS, BUILDINGS, DEPTH_TOWNHALL, FIRST_CELL, LARDER_ROOM, OLD_ROOMS, UNDER_KINDS, UNDER_KIND_IDS, bedsCrop, bedsRipe, canAfford, cellBlocker, digPlan, foundRooms, hollow, isRock, larderFood, larders, oldRooms, rowOf, stairTargets, underCall, underOf,
  type Analysis, type GameState, type OldRoom, type UnderKind,
} from "@/game";
import { UNDER_H, UNDER_W, cellAt, drawUnder } from "@/render/under";
import { SpritePic } from "./board";
import { Mark } from "./glyph";
import { Cost, fmtTime } from "./ui";

const PICS: Record<UnderKind, string> = { larder: "under_larder_full", store: "under_store", beds: "under_beds_ripe", stair: "under_stair" };

function Cutaway({ state, townhall, picked, onPick }: { state: GameState; townhall: number; picked: number | null; onPick: (c: number | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), scene = useRef({ state, townhall, picked }), [ready, setReady] = useState(false);
  useEffect(() => { scene.current = { state, townhall, picked }; });
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0, shown = false;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 40) return;
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / UNDER_W, w = Math.round(UNDER_W * k), h = Math.round(UNDER_H * k), s = scene.current;
      if (!w) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, UNDER_W, UNDER_H);
      ctx.imageSmoothingQuality = "high";
      if (drawUnder(ctx, s.state, s.townhall, s.picked, still ? 0 : t, Date.now()) && !shown) { shown = true; setReady(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="relative">
      <canvas ref={ref} role="img" aria-label="The ground under the town, cut open" className="mx-auto block w-full max-w-[calc(56dvh*0.924)] cursor-pointer select-none md:max-w-[calc(78dvh*0.924)]" style={{ aspectRatio: `${UNDER_W} / ${UNDER_H}` }}
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(), k = UNDER_W / r.width; onPick(cellAt((e.clientX - r.left) * k, (e.clientY - r.top) * k)); }} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Fetching a lamp…</p>}
    </div>
  );
}

export function UnderView({ state, analysis, now, onDig, onThrough, onFit, onStock, onPickBeds, onClose }: {
  state: GameState; analysis: Analysis; now: number; onDig: (c: number) => void; onThrough: () => { found?: OldRoom; coins: number } | null; onFit: (c: number, kind: UnderKind | null, to: number) => boolean;
  onStock: (good: "bread" | "fish", n: number) => void; onPickBeds: () => void; onClose: () => void;
}) {
  const u = underOf(state), th = analysis.townhallLevel, dig = u.dig, done = !!dig && dig.until <= now;
  const [picked, setPicked] = useState<number | null>(dig?.cell ?? FIRST_CELL), [stair, setStair] = useState(false), [found, setFound] = useState<{ room: OldRoom; coins: number } | null>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") { if (found) setFound(null); else onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [found, onClose]);
  const pick = (c: number | null) => { setPicked(c); setStair(false); };
  const through = () => { const c = dig?.cell ?? null, r = onThrough(); if (!r) return; pick(c); if (r.found) setFound({ room: r.found, coins: r.coins }); };
  const ripe = Object.values(u.dug).filter((c) => bedsRipe(c, now)).length, rooms = foundRooms(state).length;

  const c = picked, cell = c === null ? undefined : u.dug[c], old = c !== null && cell ? oldRooms(state.seed).get(c) : undefined;
  const detail = () => {
    if (c === null) return <p className="py-2 text-center text-sm text-stone-300">Tap a place to see what can be done with it.</p>;
    if (dig?.cell === c) return <p className="py-1 text-sm text-stone-300">{done ? "One more swing and they are through." : `The diggers are at it: ${fmtTime((dig.until - now) / 1000)} to go.`}</p>;
    if (old) return <><b className="text-amber-100">{OLD_ROOMS[old].name}</b><p className="mt-0.5 text-sm italic text-stone-300">{OLD_ROOMS[old].story}</p><p className="mt-0.5 text-sm text-stone-200">{OLD_ROOMS[old].gain}.</p></>;
    if (!cell) {
      const plan = digPlan(state.seed, c), why = cellBlocker(state, c, th), rock = isRock(state.seed, c);
      return (
        <>
          <b className="text-amber-100">{hollow(state, c) ? "It sounds hollow in there" : rock ? "Solid rock" : "Earth"}</b>
          <p className="mt-0.5 text-sm text-stone-300">{hollow(state, c) ? "Knock, and something answers. There is a room behind this wall." : rock ? "Twice the work, and four times the stone." : "Dig it out, and make a room of it."} Brings {plan.stone} stone.</p>
          {why ? <p className="mt-2 text-sm text-amber-200">{why}.</p>
            : <button disabled={!canAfford(state.resources, plan.cost)} onClick={() => onDig(c)} className="mt-2 flex min-h-10 w-full flex-wrap items-center justify-center gap-2 rounded-lg btn-main px-3 py-1 text-sm font-semibold disabled:opacity-60">Dig here · {fmtTime(plan.ms / 1000)} <Cost cost={plan.cost} have={state.resources} size={16} /></button>}
        </>
      );
    }
    if (!cell.kind) return stair ? (
      <>
        <p className="mb-1.5 text-sm text-stone-300">Where should the stair come up?</p>
        <div className="grid max-h-44 grid-cols-2 gap-1 overflow-y-auto sm:grid-cols-3">
          {stairTargets(state).map((b) => <button key={b.id} onClick={() => { if (onFit(c, "stair", b.id)) setStair(false); }} className="min-h-9 truncate rounded-lg tile px-2 text-left text-xs hover:bg-veil/10">{BUILDINGS[b.type].name} <span className="text-stone-400">level {b.level}</span></button>)}
        </div>
        <button onClick={() => setStair(false)} className="mt-2 min-h-9 w-full rounded-lg btn-plain px-3 text-xs">Back</button>
      </>
    ) : (
      <>
        <p className="mb-1.5 text-sm text-stone-300">{c === FIRST_CELL ? "The Town Hall's own cellar. " : ""}Empty. What should it be?</p>
        <div className="grid grid-cols-2 gap-1.5">
          {UNDER_KIND_IDS.map((k) => {
            const no = k === "stair" && rowOf(c) !== 0 ? "Only right under the street" : k === "stair" && !stairTargets(state).length ? "No workplace left without one" : null;
            return (
              <button key={k} disabled={!!no || !canAfford(state.resources, UNDER_KINDS[k].cost)} onClick={() => (k === "stair" ? setStair(true) : onFit(c, k, 0))} className="flex flex-col items-start gap-1 rounded-xl tile p-2 text-left text-xs hover:bg-veil/10 disabled:opacity-60">
                <span className="flex w-full items-center gap-2"><SpritePic name={PICS[k]} size={36} /><b className="text-sm text-amber-100">{UNDER_KINDS[k].name}</b></span>
                <span className="text-stone-300">{no ?? UNDER_KINDS[k].text}</span>
                <span className="mt-auto"><Cost cost={UNDER_KINDS[k].cost} have={state.resources} size={14} /></span>
              </button>
            );
          })}
        </div>
      </>
    );
    const to = cell.to !== undefined ? state.buildings.find((b) => b.id === cell.to) : undefined;
    return (
      <>
        <div className="flex items-center justify-between gap-2"><b className="text-amber-100">{UNDER_KINDS[cell.kind].name}</b><button onClick={() => onFit(c, null, 0)} className="min-h-8 rounded-lg btn-plain px-2.5 text-xs">Clear it out</button></div>
        {cell.kind === "larder" ? (
          <>
            <p className="mt-0.5 text-sm text-stone-300">{Math.floor(larderFood(state))} of {larders(state) * LARDER_ROOM} laid by{larders(state) > 1 ? `, in ${larders(state)} larders` : ""}. The town eats it when the stores run out, and at least {LARDER_ROOM / 2} in winter cheers everybody up.</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {(["bread", "fish"] as const).map((g) => (
                <div key={g} className="flex items-center gap-1.5 rounded-lg tile p-1.5 text-xs">
                  <span className="flex-1 pl-1 capitalize">{g} <b className="tabular-nums">{Math.floor(u.food[g])}</b></span>
                  <button aria-label={`Take 100 ${g} back up`} disabled={u.food[g] < 1} onClick={() => onStock(g, -100)} className="min-h-9 rounded-lg btn-plain px-2 disabled:opacity-50">−100</button>
                  <button aria-label={`Lay 100 ${g} by`} disabled={state.resources[g] < 1 || larderFood(state) >= larders(state) * LARDER_ROOM} onClick={() => onStock(g, 100)} className="min-h-9 rounded-lg btn-main px-2 disabled:opacity-50">+100</button>
                </div>
              ))}
            </div>
          </>
        ) : cell.kind === "beds" ? <p className="mt-0.5 text-sm text-stone-300">{bedsRipe(cell, now) ? `Ready to pick: worth ${bedsCrop(th)} bread.` : `Growing. Ready in ${fmtTime(((cell.at ?? 0) + BEDS_MS - now) / 1000)}, and worth ${bedsCrop(th)} bread.`}</p>
          : cell.kind === "stair" ? <p className="mt-0.5 text-sm text-stone-300">{to ? `Comes up in the ${BUILDINGS[to.type].name.toLowerCase()}, which makes 10% more.` : "The workplace over it is gone. Clear it out, and build it to another."}</p>
            : <p className="mt-0.5 text-sm text-stone-300">{UNDER_KINDS[cell.kind].text}</p>}
      </>
    );
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Under the town" className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div className="relative flex max-h-full w-full max-w-5xl flex-col overflow-hidden frame text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="min-w-0"><h2 className="truncate font-display text-xl leading-tight text-amber-100">Under the town</h2><p className="text-xs text-stone-300">{rooms} of 5 old rooms found{th < DEPTH_TOWNHALL[3] ? ` · deeper from Town Hall ${DEPTH_TOWNHALL.find((d) => d > th)}` : ""}</p></div>
          <button onClick={onClose} aria-label="Close" className="ml-auto h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
        </div>
        <div className="min-h-0 overflow-y-auto md:grid md:grid-cols-[1fr_20rem] md:gap-3 md:pr-3">
          <div className="px-1"><Cutaway state={state} townhall={th} picked={picked} onPick={pick} /></div>
          <div className="space-y-2 px-3 pb-3 md:px-0" aria-live="polite">
            {done && <button onClick={through} className="min-h-11 w-full rounded-lg btn-main px-3 text-sm font-semibold">Break through</button>}
            {ripe > 0 && <button onClick={onPickBeds} className="min-h-10 w-full rounded-lg btn-main px-3 text-sm font-semibold">Pick the mushrooms · +{ripe * bedsCrop(th)} bread</button>}
            <div className="rounded-xl tile p-3">{detail()}</div>
          </div>
        </div>
        {found && (
          <div className="absolute inset-0 grid place-items-center bg-slate-950/75 p-4">
            <div className="w-full max-w-sm frame p-4 text-center">
              <p className="text-xs uppercase tracking-wide text-stone-400">Behind the wall</p>
              <h3 className="font-display text-2xl text-amber-100">{OLD_ROOMS[found.room].name}</h3>
              <div className="my-2 flex justify-center"><SpritePic name={`under_${found.room}`} size={150} /></div>
              <p className="text-sm italic text-stone-300">{OLD_ROOMS[found.room].story}</p>
              <p className="mt-2 text-sm">{OLD_ROOMS[found.room].gain}. <span className="text-amber-200">+{found.coins} coins</span></p>
              <button onClick={() => setFound(null)} className="mt-3 min-h-10 w-full rounded-lg btn-main px-3 text-sm font-semibold">Look round</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const SAYS = {
  start: ["What is under the Town Hall?", "A cellar, and nobody has looked past its walls. Dig rooms to store food and goods, grow mushrooms, and link workplaces below the street.", "Take a lamp down"],
  through: ["The diggers are through", "Come down before the wall does.", "Go down"],
  ripe: ["Mushrooms to pick", "The beds under the town are ready.", "Go down and pick"],
  stock: ["Lay food by for the winter", "The larder under the town is less than half full. What is in it keeps the town fed when the stores run out.", "Open the larder"],
  idle: ["Something hollow under the town", "The diggers knocked on a wall, and it sounded like a room.", "Go and look"],
} as const;
export function UnderCard({ state, analysis, now, onOpen }: { state: GameState; analysis: Analysis; now: number; onOpen: () => void }) {
  const k = underCall(state, analysis, now);
  if (!k) return null;
  const [title, text, go] = SAYS[k];
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="⛏️" /> {title}</div>
      <p className="mt-1 text-xs text-stone-300">{text}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{go}</button>
    </div>
  );
}
