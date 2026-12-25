"use client";

// The time capsule (game/capsule.ts): burying it, waiting for it, and the town
// then beside the town now.

import { useEffect, useMemo, useRef, useState } from "react";
import { BUILDINGS, CAPSULE_MS, CAPSULE_NOTE, KEEPSAKES, KEEPSAKE_IDS, PURSE_COINS, analyze, buryBlocker, capsuleNews, capsuleReady, townThen, type GameState, type Keepsake, type TerrainMap } from "@/game";
import { P, type Ctx } from "@/render/draw";
import { drawFrame, type Camera } from "@/render/renderer";
import { ResIcon } from "./goods";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { fmt, fmtTime } from "./ui";
import { DO } from "./ventures";

export function CapsuleCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const dig = capsuleNews(state, now) === "dig";
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 bg-slate-950/85 px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100">⏳ {dig ? "Time to dig up the capsule" : "Bury a time capsule"}</div>
      <p className="mt-1 text-xs text-stone-300">{dig ? "A year has gone by since it was buried. See what the town looked like then." : "Write a note, put a keepsake in, and dig it up in a year. You will see the town as it is today beside the town it has become."}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg bg-amber-400 px-2 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300">{dig ? "Dig it up" : "Write the note"}</button>
    </div>
  );
}

const W = 390, H = 200;
/** The same view for both pictures: the middle of what stands now or stood then. */
function framing(...towns: GameState[]): Camera {
  const xs: number[] = [], ys: number[] = [];
  for (const s of towns) for (const b of s.buildings) {
    if (b.type === "road" || b.type === "wall") continue;
    const n = BUILDINGS[b.type].size, [x, y] = P(b.x + n / 2, b.y + n / 2);
    xs.push(x); ys.push(y);
  }
  // The farms out on the edge may fall outside it, so that the streets can be made out.
  const cut = (v: number[], k: number) => v.sort((a, b) => a - b)[Math.floor(k * (v.length - 1))];
  const x0 = cut(xs, 0.12), x1 = cut(xs, 0.88), y0 = cut(ys, 0.12), y1 = cut(ys, 0.88);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - 20, zoom: Math.min(0.9, W / (x1 - x0 + 160), H / (y1 - y0 + 160)) };
}

function Picture({ town, terrain, at, view, label }: { town: GameState; terrain: TerrainMap; at: number; view: Camera; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const paint = () => {
      const c = ref.current, ctx = c?.getContext("2d") as Ctx | null | undefined;
      if (!c || !ctx) return;
      const w = window as { edenPhase?: number }, was = w.edenPhase;
      w.edenPhase = 0.35; // By daylight, whenever it was.
      drawFrame(ctx, { state: town, analysis: analyze(town, terrain), terrain, now: at, camera: view, hover: null, ghost: null, selectedId: null, movingId: null, photo: { season: null }, villagers: false, weatherFx: false, still: true });
      if (was === undefined) delete w.edenPhase; else w.edenPhase = was;
    };
    // Art that this town needs and the live one does not may still be on its way: look again.
    const again = [0, 700, 2500].map((ms) => setTimeout(paint, ms));
    return () => again.forEach(clearTimeout);
  }, [town, terrain, at, view]);
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return (
    <figure className="relative">
      <canvas ref={ref} width={W * dpr} height={H * dpr} role="img" aria-label={`The town ${label.toLowerCase()}`} className="block w-full rounded-xl ring-1 ring-white/15" style={{ aspectRatio: `${W} / ${H}` }} />
      <figcaption className="absolute left-2 top-2 rounded-lg bg-slate-950/75 px-2 py-0.5 text-xs font-semibold text-amber-100">{label}</figcaption>
    </figure>
  );
}

export function CapsuleSheet({ state, terrain, now, onBury, onDig, onShow, onClose }: {
  state: GameState; terrain: TerrainMap; now: number; onBury: (note: string, keep: Keepsake) => void; onDig: () => void; onShow: () => void; onClose: () => void;
}) {
  const c = state.capsule, opened = c?.openedAt, [again, setAgain] = useState(false), [note, setNote] = useState(""), [keep, setKeep] = useState<Keepsake>("purse");
  const burying = !c || (!!opened && again), why = buryBlocker(state);
  // Taken once: the live town goes on changing under the sheet.
  const [today] = useState(state), [when] = useState(now);
  const pictures = useMemo(() => { if (!c || !opened) return null; const then = townThen(today, c); return { then, view: framing(then, today) }; }, [c, opened, today]);
  const change = (label: string, a: number, b: number) => <li key={label} className="rounded-xl bg-white/5 px-2 py-2 text-center text-xs text-stone-300"><b className="block text-sm tabular-nums text-stone-50">{a} → {b}</b>{label}</li>;
  return (
    <Sheet label="The time capsule" onClose={onClose}>
      <div className="flex items-start gap-3">
        <h2 className="min-w-0 flex-1 font-display text-xl text-amber-100">{burying ? "Bury a time capsule" : opened ? "A year ago, and today" : "The time capsule"}</h2>
        <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-400 hover:bg-white/10 hover:text-white">✕</button>
      </div>
      {burying ? <>
        <label className="mt-2 block text-sm text-stone-300">A note to whoever digs it up
          <textarea value={note} maxLength={CAPSULE_NOTE} rows={3} onChange={(e) => setNote(e.target.value)} placeholder="What should they know about the town today?" className="mt-1 w-full resize-none rounded-xl bg-white/10 px-3 py-2 text-base text-stone-50 placeholder:text-stone-500" />
        </label>
        <div role="radiogroup" aria-label="A keepsake" className="mt-2 space-y-1.5">
          {KEEPSAKE_IDS.map((k) => (
            <button key={k} role="radio" aria-checked={keep === k} onClick={() => setKeep(k)} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left ${keep === k ? "bg-amber-300/25 ring-1 ring-amber-300" : "bg-white/5 hover:bg-white/10"}`}>
              <ResIcon r={KEEPSAKES[k].icon} size={26} /><span><b className="block text-sm text-stone-100">{KEEPSAKES[k].name}</b><span className="block text-xs text-stone-400">{KEEPSAKES[k].gives}</span></span>
            </button>
          ))}
        </div>
        <button disabled={!!why || !note.trim()} onClick={() => { onBury(note, keep); setAgain(false); }} className={DO}>{why ?? (note.trim() ? "Bury it near the Town Hall" : "Write a note first")}</button>
        <p className="mt-2 text-xs text-stone-400">It can be dug up in four seasons, {fmtTime(CAPSULE_MS / 1000)} from now.</p>
      </> : opened && pictures ? <>
        <div className="mt-3 space-y-2">
          <Picture town={pictures.then} terrain={terrain} at={c.at} view={pictures.view} label="Then" />
          <Picture town={today} terrain={terrain} at={when} view={pictures.view} label="Now" />
        </div>
        <blockquote className="mt-3 rounded-xl bg-amber-100/10 px-3 py-2 text-center text-sm italic text-amber-50 [overflow-wrap:anywhere]">“{c.note}”</blockquote>
        <ul className="mt-3 grid grid-cols-3 gap-2">{change("people", c.was.people, c.now!.people)}{change("buildings", c.was.buildings, c.now!.buildings)}{change("Town Hall", c.was.townhall, c.now!.townhall)}</ul>
        <p className="mt-3 flex items-center justify-center gap-2 text-sm text-emerald-200"><ResIcon r={KEEPSAKES[c.keep].icon} size={18} />{c.keep === "purse" ? `The purse has grown: ${fmt(PURSE_COINS * c.now!.townhall)} coins` : KEEPSAKES[c.keep].gives}</p>
        <button onClick={() => setAgain(true)} className={DO}>Bury another</button>
      </> : <>
        <div className="mt-3 grid place-items-center rounded-2xl bg-emerald-900/40 p-3"><SpriteThumb id={capsuleReady(state, now) ? "capsule_chest" : "capsule_stone"} w={150} h={120} /></div>
        {capsuleReady(state, now) ? <button onClick={onDig} className={DO}>Open it</button>
          : <><p className="mt-3 text-center text-sm text-stone-300">It lies under its stone near the Town Hall. Dig it up in {fmtTime((c!.at + CAPSULE_MS - now) / 1000)}.</p>
            <button onClick={onShow} className={DO}>Show me the stone</button></>}
      </>}
    </Sheet>
  );
}
