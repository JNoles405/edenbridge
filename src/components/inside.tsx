"use client";

// Looking inside a building: its room, with the people who are in it. Tap one
// to hear who they are.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BUILDINGS, TROPHIES, TROPHY_IDS, TROPHY_MOOD, insideOf, interiorOf, trophiesOf, trophyMood, type TrophyId, type Analysis, type Building, type GameState } from "@/game";
import { SpritePic } from "./board";
import { ROOM_H, ROOM_W, drawRoom, hitRoom, hitTrophy, idOf, seat } from "@/render/inside";

export function InsideView({ state, analysis, building, now, onClose, children }: { /** What there is to do in here, over the talk. */ children?: ReactNode; state: GameState; analysis: Analysis; building: Building; now: number; onClose: () => void }) {
  const room = interiorOf(building);
  // The town ticks every second, but people keep their places while you look: who is in changes only with the minute.
  const minute = Math.floor(now / 60_000);
  const [seen, setSeen] = useState({ minute, people: insideOf(state, analysis, building, now) });
  if (seen.minute !== minute) setSeen({ minute, people: insideOf(state, analysis, building, now) });
  const people = seen.people, cast = useMemo(() => (room ? seat(room, people) : []), [room, people]);
  const [picked, setPicked] = useState<string | null>(null);
  const hall = room === "trophyhall", won = useMemo(() => (hall ? trophiesOf(state) : []), [hall, state]), wonKey = won.join();
  const [trophy, setTrophy] = useState<TrophyId | null>(null);
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !room) return;
    const ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0, shown = false;
    const held = wonKey ? (wonKey.split(",") as TrophyId[]) : [];
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 40) return;
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / ROOM_W, w = Math.round(ROOM_W * k), h = Math.round(ROOM_H * k);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, ROOM_W, ROOM_H);
      if (drawRoom(ctx, room, cast, picked, still ? 0 : t, Date.now(), held) && !shown) { shown = true; setReady(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [room, cast, picked, wonKey]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  if (!room) return null;
  const name = BUILDINGS[building.type].name, who = cast.find((c) => idOf(c.who) === picked)?.who;
  return (
    <div role="dialog" aria-modal="true" aria-label={`Inside the ${name}`} className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-full w-full max-w-2xl overflow-y-auto frame text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-2">
          <h2 className="font-display text-xl text-amber-100">{name}</h2>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 rounded-lg text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
        </div>
        <div className="relative px-2">
          <canvas ref={ref} aria-hidden="true" className="mx-auto block w-full cursor-pointer" style={{ aspectRatio: `${ROOM_W} / ${ROOM_H}`, maxWidth: `calc(62vh * ${ROOM_W / ROOM_H})` }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect(), k = ROOM_W / r.width;
              const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, hit = hitRoom(cast, x, y);
              setPicked(hit && idOf(hit.who));
              setTrophy(hit ? null : hitTrophy(won, x, y));
            }} />
          {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Opening the door…</p>}
        </div>
        <div className="px-4 pb-4 pt-1">
          {children}
          <div className="min-h-16 text-sm" aria-live="polite">
            {trophy ? (
              <><p><b className="text-amber-100">{TROPHIES[trophy].name}</b></p><p className={won.includes(trophy) ? "italic text-stone-200" : "text-stone-300"}>{won.includes(trophy) ? TROPHIES[trophy].tale : `${TROPHIES[trophy].how}.`}</p></>
            ) : who ? (
              <><p><b className="text-amber-100">{who.name}</b> <span className="text-xs text-stone-400">{who.role}</span></p><p className="italic text-stone-200">“{who.says}”</p></>
            ) : <p className="text-stone-400">{building.strike ? "Nobody has come in: they are on strike." : hall ? `${won.length} of ${TROPHY_IDS.length} won, for +${trophyMood(state)} mood (${TROPHY_MOOD} each). Tap one to hear about it.` : cast.length ? "Tap somebody to hear from them." : "Nobody is in just now."}</p>}
          </div>
          {hall && (
            <div className="mb-2 grid grid-cols-6 gap-1.5 sm:grid-cols-12">
              {TROPHY_IDS.map((id) => (
                <button key={id} onClick={() => { setPicked(null); setTrophy(id); }} aria-pressed={trophy === id} aria-label={`${TROPHIES[id].name}${won.includes(id) ? "" : ", not won yet"}`} className={`grid aspect-square place-items-center rounded-lg ${trophy === id ? "chosen" : "tile"}`}><SpritePic name={`trophy_${id}`} size={36} dim={!won.includes(id)} /></button>
              ))}
            </div>
          )}
          {cast.length > 0 && !hall && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {cast.map(({ who: p }, i) => (
                <button key={i} onClick={() => setPicked(idOf(p))} aria-pressed={idOf(p) === picked}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${idOf(p) === picked ? "chosen" : "btn-plain"}`}>{p.name}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
