"use client";

// The old mine: who leads, the room by lamplight, and what to do in it.

import { useEffect, useRef, useState } from "react";
import { DELVE_LEADS, DELVE_ROOMS, HEARTS, TRIPS_A_DAY, climb, delveChoices, tripsLeft, type DelveLead, type GameState, type Resource } from "@/game";
import { drawDelve } from "@/render/delve";
import { ROOM_H, ROOM_W } from "@/render/inside";
import { DO, Goods } from "./ventures";

export function DelveView({ state, now, onStart, onGo, onDo, onHome, onClose }: {
  state: GameState; now: number; onStart: (lead: DelveLead) => void; onGo: (way: number) => void; onDo: (pick: number) => void; onHome: () => void; onClose: () => void;
}) {
  const d = state.delve, [shut, setShut] = useState<number | null>(null), run = d?.run && !(d.run.end && shut === d.n) ? d.run : undefined;
  const [lead, setLead] = useState<DelveLead>("digger"), [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), shown = useRef(run), close = useRef(onClose);
  useEffect(() => { shown.current = run; close.current = onClose; });
  const on = !!run;
  useEffect(() => {
    const c = canvas.current;
    if (!on || !c) return;
    const ctx = c.getContext("2d")!;
    let raf = 0, last = 0, key = "", from = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const r = shown.current;
      if (t - last < 40 || !r) return;
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / ROOM_W, w = Math.round(ROOM_W * k), h = Math.round(ROOM_H * k), is = `${r.step}:${r.floor}:${r.room}`;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, ROOM_W, ROOM_H);
      if (is !== key) { key = is; from = t; }
      if (drawDelve(ctx, r, t, t - from)) setReady(true); else from = t;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") close.current(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);

  const left = tripsLeft(state, now), up = run ? climb(run) : 0, tight = !!run && !run.end && run.lamps <= up + 1;
  const bag = run ? (Object.entries(run.bag) as [Resource, number][]).filter(([, v]) => v > 0) : [];
  const pick = "flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left hover:border-amber-300/60 hover:bg-white/10 disabled:opacity-40";
  return (
    <div role="dialog" aria-modal="true" aria-label="The old mine" className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 text-stone-200 shadow-2xl">
        <div className="flex items-center gap-3 px-3 py-2">
          <h2 className="min-w-0 truncate font-display text-xl text-amber-100">⛏️ <span className={run && !run.end ? "hidden sm:inline" : ""}>The old mine</span></h2>
          {run && !run.end && <span className="ml-auto flex shrink-0 items-center gap-3 text-sm tabular-nums">
            <span>Floor <b className="text-amber-200">{run.floor}</b></span>
            <span aria-label={`${run.hearts} of ${HEARTS} knocks left`}>{"❤️".repeat(run.hearts)}<span className="opacity-25 grayscale">{"❤️".repeat(HEARTS - run.hearts)}</span></span>
            <span className={tight ? "text-red-300" : ""}>🏮 <b>{run.lamps}</b></span>
          </span>}
          <button onClick={onClose} aria-label="Close" className={`h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-white/10 ${run && !run.end ? "" : "ml-auto"}`}>✕</button>
        </div>
        {!run ? (
          <div className="space-y-2 overflow-y-auto px-3 pb-3 text-sm">
            <p className="text-stone-300">Behind the quarry there is an older way down. Send three people with twelve lamps. Every tunnel burns a lamp, and the way home burns one for each floor. Turn back before they run out.</p>
            <p className="pt-1 text-xs text-stone-400">Who leads?</p>
            {(Object.keys(DELVE_LEADS) as DelveLead[]).map((l) => (
              <button key={l} aria-pressed={lead === l} onClick={() => setLead(l)} className={`${pick} ${lead === l ? "!border-amber-300 !bg-amber-300/15" : ""}`}>
                <span className="text-2xl" aria-hidden>{DELVE_LEADS[l].icon}</span><span><b className="block text-amber-100">{DELVE_LEADS[l].name}</b><span className="text-xs text-stone-300">{DELVE_LEADS[l].text}</span></span>
              </button>
            ))}
            {!!d?.n && <p className="text-xs text-stone-400">Deepest so far: floor {d.deepest}. Miners brought home: {d.saved}.</p>}
            <button onClick={() => { setReady(false); onStart(lead); }} className={DO}>Go down · {left > 0 ? `${left} of ${TRIPS_A_DAY} trips left today` : "picked over today: a quarter of the usual"}</button>
          </div>
        ) : (
          <div className="flex min-h-0 flex-col">
            <div className="relative shrink-0 bg-[#0b0912]">
              <canvas ref={canvas} aria-hidden className="mx-auto block w-full" style={{ aspectRatio: `${ROOM_W} / ${ROOM_H}`, maxWidth: `calc(44dvh * ${ROOM_W / ROOM_H})` }} />
              {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Lighting the lamps…</p>}
              {bag.length > 0 && !run.end && <p className="absolute left-2 top-2 flex flex-wrap gap-x-3 rounded-lg bg-slate-950/70 px-2 py-1 text-xs"><span className="text-stone-300">In the bag</span><Goods bag={run.bag} /></p>}
              {run.saved > 0 && <p className="absolute right-2 top-2 rounded-lg bg-slate-950/70 px-2 py-1 text-xs text-emerald-200">⛑️ {run.saved} {run.saved === 1 ? "miner" : "miners"} with you</p>}
            </div>
            <div className="min-h-[19.75rem] space-y-2 overflow-y-auto p-3 text-sm">
              <p aria-live="polite" className={run.luck < 0 ? "text-red-200" : run.luck > 0 ? "text-emerald-200" : "text-stone-200"}>{run.room && !run.end && <b className="block font-display text-lg text-amber-100">{DELVE_ROOMS[run.room].name}</b>}{run.said}</p>
              {run.end ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 px-3 py-2"><span className="text-stone-300">{run.end === "home" ? "Brought home" : "Saved from the bag"}</span>{bag.length ? <Goods bag={run.bag} /> : <span className="text-stone-400">nothing but the story</span>}{run.saved > 0 && <span className="text-emerald-200">and {run.saved} {run.saved === 1 ? "miner" : "miners"}</span>}</div>
                  <button onClick={() => setShut(d!.n)} className={DO}>Another trip · {left > 0 ? `${left} left today` : "for a quarter"}</button>
                  <button onClick={onClose} className="w-full rounded-lg bg-white/10 py-2 text-xs hover:bg-white/20">Back to town</button>
                </>
              ) : (
                <>
                  {run.ways ? run.ways.map((w, i) => (
                    <button key={i} onClick={() => onGo(i)} className={pick}><span className="w-7 text-center text-xl" aria-hidden>{w.dark ? "❔" : DELVE_ROOMS[w.room].icon}</span><b className="text-amber-100">{w.dark ? "Silence. It could be anything" : DELVE_ROOMS[w.room].sign}</b></button>
                  )) : delveChoices(run).map((c, i) => (
                    <button key={c.label} disabled={(c.lamps ?? 0) > run.lamps || (c.bread ?? 0) > state.resources.bread} onClick={() => onDo(i)} className={pick}><span><b className="block text-amber-100">{c.label}</b><span className="text-xs text-stone-300">{c.note}</span></span></button>
                  ))}
                  <button onClick={onHome} className={`w-full rounded-lg py-2 text-xs ${tight ? "bg-amber-300 font-semibold text-slate-950 hover:bg-amber-200" : "bg-white/10 hover:bg-white/20"}`}>Head home · {up} {up === 1 ? "lamp" : "lamps"}{run.lamps < up ? ": not enough, and the dark takes its share" : ""}</button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
