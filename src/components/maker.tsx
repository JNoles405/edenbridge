"use client";

// Making a scenario (game/made.ts): the form, and the shelf where your own and
// your friends' are kept, on this device.

import { useEffect, useRef, useState } from "react";
import { ISLANDS, MADE_AIMS, MADE_BANS, MADE_EVERY, MADE_LANDS, MADE_MINUTES, MADE_NAME, MADE_STORES, MADE_STORY, MADE_TOWNS, TROUBLES, checkMade, generateTerrain, newMade, sameMade, type HomeIsland, type Island, type Made, type MadeAim, type MadeBan, type MadeTrouble } from "@/game";
import { groundPicture } from "@/render/terrainArt";
import { DO } from "./ventures";

const SHELF_KEY = "edenbridge.made", SHELF = 20;
export interface OnShelf { m: Made; stars: number; mine: boolean }
export function shelf(): OnShelf[] {
  try {
    const v = JSON.parse(localStorage.getItem(SHELF_KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.flatMap((x: OnShelf) => { const m = checkMade(x?.m); return m ? [{ m, stars: Math.min(3, Math.max(0, Number(x.stars) || 0)), mine: !!x.mine }] : []; }) : [];
  } catch { return []; }
}
const keep = (all: OnShelf[]) => { try { localStorage.setItem(SHELF_KEY, JSON.stringify(all.slice(0, SHELF))); } catch { /* full: nothing is lost that was there */ } };
/** Puts it on the shelf, in place of `old` if it was changed. */
export function putOnShelf(m: Made, mine: boolean, old?: Made) {
  const all = shelf(), i = all.findIndex((x) => sameMade(x.m, old ?? m));
  if (i < 0) keep([{ m, stars: 0, mine }, ...all]);
  else if (!sameMade(all[i].m, m)) keep(all.map((x, k) => (k === i ? { m, stars: 0, mine } : x)));
}
export const takeOffShelf = (m: Made) => keep(shelf().filter((x) => !sameMade(x.m, m)));
/** Keeps the best stars; says whether these beat them. */
export function madeStars(m: Made, stars: number): boolean {
  const all = shelf(), x = all.find((y) => sameMade(y.m, m));
  if (!x || stars <= x.stars) return false;
  keep(all.map((y) => (y === x ? { ...y, stars } : y)));
  return true;
}

const landName = (l: Island) => (l === "drowned" ? "🌊 Drowned valley" : `${ISLANDS[l as HomeIsland].icon} ${ISLANDS[l as HomeIsland].name}`);
const SEASONS = ["🌱 Spring", "☀️ Summer", "🍂 Autumn", "❄️ Winter"];
const BOX = "w-full min-w-0 rounded-lg bg-slate-800 px-2 py-2 text-sm text-stone-100";

function Pick<T extends string | number>({ label, value, of, onChange }: { label: string; value: T; of: [T, string][]; onChange: (v: T) => void }) {
  return (
    <label className="block min-w-0 text-xs text-stone-300">{label}
      <select value={value} onChange={(e) => onChange((typeof value === "number" ? Number(e.target.value) : e.target.value) as T)} className={`mt-1 ${BOX}`}>
        {of.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
      </select>
    </label>
  );
}

/** The land from above. */
function LandPicture({ seed, land }: { seed: number; land: Island }) {
  const box = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // After the press has been drawn: painting the land takes a moment.
    const id = setTimeout(() => { const c = box.current, ctx = c?.getContext("2d"); if (c && ctx) { ctx.imageSmoothingQuality = "high"; ctx.drawImage(groundPicture(seed, generateTerrain(seed, land)), 0, 0, c.width, c.height); } }, 20);
    return () => clearTimeout(id);
  }, [seed, land]);
  return <canvas ref={box} width={240} height={240} role="img" aria-label="The land from above" className="h-28 w-28 shrink-0 rounded-lg bg-slate-800" />;
}

export function Maker({ from, onDone, onBack }: { /** One to change; none to begin afresh. */ from: Made | null; onDone: (m: Made, play: boolean) => void; onBack: () => void }) {
  const [m, setM] = useState<Made>(() => from ?? newMade(Math.floor(Math.random() * 2 ** 31))), [why, setWhy] = useState<string | null>(null);
  const set = (x: Partial<Made>) => { setWhy(null); setM((o) => ({ ...o, ...x })); };
  const done = (play: boolean) => {
    if (!m.name.trim()) return setWhy("Give it a name first.");
    const good = checkMade(m);
    if (good) onDone(good, play); else setWhy("One of the star numbers is not a number that can be reached. Look at the last part.");
  };
  const setStar = (i: number, x: [MadeAim, number]) => set({ stars: m.stars.map((o, k) => (k === i ? x : o)) });
  return (
    <form onSubmit={(e) => { e.preventDefault(); done(true); }} className="space-y-4">
      <div className="space-y-2">
        <label className="block text-xs text-stone-300">Name<input value={m.name} maxLength={MADE_NAME} onChange={(e) => set({ name: e.target.value })} placeholder="The mill at the edge of the world" className={`mt-1 ${BOX}`} /></label>
        <label className="block text-xs text-stone-300">What has happened here?<textarea value={m.story} maxLength={MADE_STORY} rows={2} onChange={(e) => set({ story: e.target.value })} placeholder="A line or two for whoever plays it" className={`mt-1 ${BOX}`} /></label>
      </div>
      <fieldset><legend className="text-sm font-semibold text-amber-100">The land</legend>
        <div className="mt-1 flex gap-3">
          <LandPicture seed={m.seed} land={m.land} />
          <div className="min-w-0 flex-1 space-y-2">
            <Pick label="Kind of land" value={m.land} of={MADE_LANDS.map((l) => [l, landName(l)])} onChange={(land) => set({ land })} />
            <button type="button" onClick={() => set({ seed: Math.floor(Math.random() * 2 ** 31) })} className="w-full rounded-lg bg-white/10 py-2 text-sm hover:bg-white/20">🎲 Another map</button>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Pick label="Begins in" value={m.season} of={SEASONS.map((n, i) => [i, n])} onChange={(season) => set({ season })} />
          <Pick label="Lasts" value={m.minutes} of={MADE_MINUTES.map((n) => [n, `${n} minutes`])} onChange={(minutes) => set({ minutes })} />
        </div>
      </fieldset>
      <fieldset><legend className="text-sm font-semibold text-amber-100">The town</legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          <Pick label="Stands there" value={m.town} of={MADE_TOWNS.map((t, i) => [i, t.name])} onChange={(town) => set({ town, hall: Math.max(m.hall, MADE_TOWNS[town].hall) })} />
          <Pick label="Town Hall" value={m.hall} of={[1, 2, 3, 4, 5, 6].filter((n) => n >= MADE_TOWNS[m.town].hall).map((n) => [n, `Level ${n}`])} onChange={(hall) => set({ hall })} />
          <Pick label="Stores" value={m.stores} of={MADE_STORES.map((t, i) => [i, t.name])} onChange={(stores) => set({ stores })} />
        </div>
      </fieldset>
      <fieldset><legend className="text-sm font-semibold text-amber-100">The trouble</legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          <Pick label="What comes" value={m.trouble} of={(Object.keys(TROUBLES) as MadeTrouble[]).map((t) => [t, `${TROUBLES[t].icon} ${TROUBLES[t].name}`])}
            onChange={(trouble) => set({ trouble, stars: trouble === "none" ? m.stars.map(([a, n]): [MadeAim, number] => (a === "safe" ? ["roofs", 15] : [a, n])) : m.stars })} />
          {m.trouble !== "none" && <>
            <Pick label="Every" value={m.every} of={MADE_EVERY.map((n) => [n, `${n} min`])} onChange={(every) => set({ every })} />
            <Pick label="How bad" value={m.force} of={[[1, "Mild"], [2, "Hard"], [3, "Terrible"]]} onChange={(force) => set({ force })} />
          </>}
        </div>
        <p className="mt-2 text-xs text-stone-300">Not allowed</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {(Object.keys(MADE_BANS) as MadeBan[]).map((b) => { const on = m.bans.includes(b); return (
            <button key={b} type="button" aria-pressed={on} onClick={() => set({ bans: on ? m.bans.filter((x) => x !== b) : [...m.bans, b] })} className={`rounded-lg px-2.5 py-1.5 text-xs ${on ? "bg-rose-400/80 font-medium text-slate-950" : "bg-white/10 hover:bg-white/20"}`}>{on ? "✕ " : ""}{MADE_BANS[b].name}</button>
          ); })}
        </div>
      </fieldset>
      <fieldset><legend className="text-sm font-semibold text-amber-100">The three stars</legend>
        <ul className="mt-1 space-y-2">
          {m.stars.map(([aim, n], i) => (
            <li key={i} className="flex items-center gap-2">
              <span aria-hidden className="text-lg text-amber-300">★</span>
              <select value={aim} aria-label={`Star ${i + 1}: what counts`} onChange={(e) => setStar(i, [e.target.value as MadeAim, n])} className={`flex-1 ${BOX}`}>
                {(Object.keys(MADE_AIMS) as MadeAim[]).filter((a) => a !== "safe" || m.trouble !== "none").map((a) => <option key={a} value={a}>{MADE_AIMS[a].name}</option>)}
              </select>
              <input type="number" inputMode="numeric" min={aim === "safe" ? 0 : 1} max={MADE_AIMS[aim].most} value={Number.isNaN(n) ? "" : n} aria-label={`Star ${i + 1}: how many`} onChange={(e) => setStar(i, [aim, e.target.value === "" ? NaN : Math.floor(Number(e.target.value))])} className={`${BOX} !w-24`} />
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-stone-400">Play it yourself before you send it: that is the only way to know the stars can be won.</p>
      </fieldset>
      {why && <p role="alert" className="text-sm text-rose-200">{why}</p>}
      <div className="flex gap-2">
        <button className={DO}>Play it</button>
        <button type="button" onClick={() => done(false)} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20">Keep it</button>
        <button type="button" onClick={onBack} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20">Back</button>
      </div>
    </form>
  );
}
