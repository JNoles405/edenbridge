"use client";

// Looking inside a building: its room, with the people who are in it. Tap one
// to hear who they are.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BUILDINGS, insideOf, interiorOf, type Analysis, type Building, type GameState } from "@/game";
import { ROOM_H, ROOM_W, drawRoom, hitRoom, idOf, seat } from "@/render/inside";

export function InsideView({ state, analysis, building, now, onClose, children }: { /** What there is to do in here, over the talk. */ children?: ReactNode; state: GameState; analysis: Analysis; building: Building; now: number; onClose: () => void }) {
  const room = interiorOf(building);
  // The town ticks every second, but people keep their places while you look: who is in changes only with the minute.
  const minute = Math.floor(now / 60_000);
  const [seen, setSeen] = useState({ minute, people: insideOf(state, analysis, building, now) });
  if (seen.minute !== minute) setSeen({ minute, people: insideOf(state, analysis, building, now) });
  const people = seen.people, cast = useMemo(() => (room ? seat(room, people) : []), [room, people]);
  const [picked, setPicked] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !room) return;
    const ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0, shown = false;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 40) return;
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / ROOM_W, w = Math.round(ROOM_W * k), h = Math.round(ROOM_H * k);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, ROOM_W, ROOM_H);
      if (drawRoom(ctx, room, cast, picked, still ? 0 : t, Date.now()) && !shown) { shown = true; setReady(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [room, cast, picked]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  if (!room) return null;
  const name = BUILDINGS[building.type].name, who = cast.find((c) => idOf(c.who) === picked)?.who;
  return (
    <div role="dialog" aria-modal="true" aria-label={`Inside the ${name}`} className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-full w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/95 text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-2">
          <h2 className="font-display text-xl text-amber-100">{name}</h2>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 rounded-lg text-stone-400 hover:bg-white/10 hover:text-white">✕</button>
        </div>
        <div className="relative px-2">
          <canvas ref={ref} aria-hidden="true" className="mx-auto block w-full cursor-pointer" style={{ aspectRatio: `${ROOM_W} / ${ROOM_H}`, maxWidth: `calc(62vh * ${ROOM_W / ROOM_H})` }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect(), k = ROOM_W / r.width;
              const hit = hitRoom(cast, (e.clientX - r.left) * k, (e.clientY - r.top) * k);
              setPicked(hit && idOf(hit.who));
            }} />
          {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Opening the door…</p>}
        </div>
        <div className="px-4 pb-4 pt-1">
          {children}
          <div className="min-h-16 text-sm" aria-live="polite">
            {who ? (
              <><p><b className="text-amber-100">{who.name}</b> <span className="text-xs text-stone-400">{who.role}</span></p><p className="italic text-stone-200">“{who.says}”</p></>
            ) : <p className="text-stone-400">{building.strike ? "Nobody has come in: they are on strike." : cast.length ? "Tap somebody to hear from them." : "Nobody is in just now."}</p>}
          </div>
          {cast.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {cast.map(({ who: p }, i) => (
                <button key={i} onClick={() => setPicked(idOf(p))} aria-pressed={idOf(p) === picked}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${idOf(p) === picked ? "bg-amber-400 text-slate-950" : "bg-white/10 hover:bg-white/15"}`}>{p.name}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
