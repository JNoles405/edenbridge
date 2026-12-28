"use client";

// The hands-on games: a list of them, and the table they are played at.

import { useEffect, useMemo, useRef, useState } from "react";
import { PASTIMES, PASTIME_IDS, PLAYS_A_DAY, bestOf, medalOf, nextDayIn, pastimeBlocker, pastimePrize, playsLeft, type Analysis, type GameState, type PastimeId, type ResourceBag } from "@/game";
import { VIEW_H, VIEW_W, startPlay, type Noise, type Play, type Thumb } from "@/render/pastimes";
import { Rich } from "./glyph";
import { DO, Goods } from "./ventures";

const MEDALS = ["", "🥉", "🥈", "🥇"], MEDAL_NAMES = ["No medal", "Bronze", "Silver", "Gold"];
const time = () => Date.now();

/** The canvas a game is played on, with the thumb and the keys that work it. `still` is the place itself, drawn while nothing is being played. */
export function PlayCanvas({ play, still, name, onShown, onHeard, onOver, onClose }: {
  play: Play | null; still: Play | null; name: string; onShown: (s: { score: number; left: string; hint: string }) => void; onHeard: (n: Noise) => void; onOver: (score: number) => void; onClose: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null), thumb = useRef<Thumb>({ x: 0, y: 0, down: false, hit: false, up: false, lean: 0 }), calls = useRef({ onShown, onHeard, onOver, onClose });
  useEffect(() => { calls.current = { onShown, onHeard, onOver, onClose }; });
  useEffect(() => {
    if (!play) return;
    const c = canvas.current!, ctx = c.getContext("2d")!;
    thumb.current = { x: 0, y: 0, down: false, hit: false, up: false, lean: 0 };
    let raf = 0, last = 0, told = "";
    const frame = (t: number) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0), k = (c.clientWidth * (window.devicePixelRatio || 1)) / VIEW_W, w = Math.round(VIEW_W * k), h = Math.round(VIEW_H * k), u = thumb.current;
      last = t;
      play.step(dt, u);
      u.hit = u.up = false;
      for (const n of play.heard.splice(0)) calls.current.onHeard(n);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.imageSmoothingQuality = "high";
      play.draw(ctx, t);
      const says = `${play.score}|${play.left}|${play.hint}`;
      if (says !== told) { told = says; calls.current.onShown({ score: play.score, left: play.left, hint: play.hint }); }
      if (play.over) { calls.current.onOver(play.score); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [play]);

  // Behind the rules card stands the place itself.
  useEffect(() => {
    if (play || !still) return;
    const c = canvas.current!, draw = () => {
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / VIEW_W;
      c.width = Math.round(VIEW_W * k);
      c.height = Math.round(VIEW_H * k);
      const ctx = c.getContext("2d")!;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      still.draw(ctx, 0);
    }, raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [play, still]);

  useEffect(() => {
    const press = (on: boolean) => { const u = thumb.current; if (on && !u.down) u.hit = true; if (!on && u.down) u.up = true; u.down = on; };
    const key = (on: boolean) => (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === "Escape") { if (on) calls.current.onClose(); return; }
      const lean = { ArrowUp: -1, ArrowRight: -1, ArrowDown: 1, ArrowLeft: 1 }[e.key];
      if (lean) {
        const u = thumb.current, was = u.keys ?? { x: 0, y: 0 }, way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]!;
        u.lean = on ? lean : 0;
        u.keys = way[0] ? { x: on ? way[0] : 0, y: was.y } : { x: was.x, y: on ? way[1] : 0 };
        e.preventDefault();
      }
      // A held button keeps its own space bar: only the game's table takes it.
      if (e.key === " " && !(e.target as HTMLElement)?.closest?.("button")) { press(on); e.preventDefault(); }
    };
    const down = key(true), up = key(false);
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => { window.removeEventListener("keydown", down, true); window.removeEventListener("keyup", up, true); };
  }, []);

  const at = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(), u = thumb.current; u.x = ((e.clientX - r.left) / r.width) * VIEW_W; u.y = ((e.clientY - r.top) / r.height) * VIEW_H; return u; };
  return (
    <canvas ref={canvas} className="mx-auto block w-full touch-none select-none" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}`, maxWidth: `calc((100dvh - 8rem) * ${VIEW_W / VIEW_H})` }} aria-label={name}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const u = at(e); u.down = u.hit = true; }}
      onPointerMove={at} onPointerUp={(e) => { const u = at(e); u.down = false; u.up = true; }} onPointerCancel={() => { thumb.current.down = false; thumb.current.up = true; }} />
  );
}

export function PastimeView({ state, analysis, now, id, onPick, onDone, onHeard, onClose }: {
  state: GameState; analysis: Analysis; now: number; /** The game open, or null for the list. */ id: PastimeId | null;
  onPick: (id: PastimeId | null) => void; /** Played to its end: says whether it was paid. */ onDone: (id: PastimeId, score: number) => boolean; onHeard: (n: Noise) => void; onClose: () => void;
}) {
  const [play, setPlay] = useState<Play | null>(null), [shown, setShown] = useState({ score: 0, left: "", hint: "" }), [end, setEnd] = useState<{ score: number; won: ResourceBag | null; best: boolean } | null>(null);
  const still = useMemo(() => (id ? startPlay(id, 5) : null), [id]);
  const begin = () => { if (!id) return; setEnd(null); setPlay(startPlay(id, time() & 0xffffff)); };

  useEffect(() => {
    if (id) return;
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [id, onClose]);

  const p = id && PASTIMES[id], why = id && pastimeBlocker(state, id, now), playing = !!play && !end;
  const medals = (g: PastimeId) => <span className="text-xs text-stone-300"><Rich>{PASTIMES[g].marks.map((m, i) => `${MEDALS[i + 1]} ${m}`).join("  ")}</Rich></span>;

  return (
    <div role="dialog" aria-modal="true" aria-label={p ? p.name : "Games"} className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden frame text-stone-200 shadow-2xl">
        <div className="flex items-center gap-2 px-3 py-2">
          <h2 className="min-w-0 truncate font-display text-xl text-amber-100"><Rich>{p ? `${p.icon} ${p.name}` : "Games"}</Rich></h2>
          {playing && <span className="ml-auto shrink-0 text-sm tabular-nums"><b className="text-amber-200">{shown.score}</b> <span className="text-stone-300">· {shown.left}</span></span>}
          <button onClick={onClose} aria-label="Close" className={`h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10 ${playing ? "" : "ml-auto"}`}>✕</button>
        </div>
        {!p || !id ? (
          <ul className="space-y-2 overflow-y-auto px-3 pb-3">
            {PASTIME_IDS.map((g) => {
              const q = PASTIMES[g], no = pastimeBlocker(state, g, now), left = playsLeft(state, g, now), best = bestOf(state, g), built = !no || left <= 0;
              return (
                <li key={g}>
                  <button disabled={!built} onClick={() => { setPlay(null); setEnd(null); onPick(g); }} className="flex w-full items-center gap-3 rounded-xl border border-veil/10 tile p-3 text-left hover:border-amber-300/60 hover:bg-veil/10 disabled:opacity-50">
                    <span className="text-3xl" aria-hidden><Rich>{q.icon}</Rich></span>
                    <span className="min-w-0 flex-1"><b className="block text-amber-100">{q.name}</b><span className="text-xs text-stone-300">{!built ? no : left > 0 ? `${left} of ${PLAYS_A_DAY} prizes left today` : `Play for fun: more prizes ${nextDayIn(now, state)}`}</span></span>
                    {best > 0 && <span className="shrink-0 text-right text-xs text-stone-300">Best<b className="block text-sm tabular-nums text-stone-100"><Rich>{MEDALS[medalOf(g, best)]}</Rich> {best}</b></span>}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="relative min-h-0">
            <PlayCanvas play={play} still={still} name={p.name} onShown={setShown} onHeard={onHeard} onClose={onClose}
              onOver={(score) => { const best = score > bestOf(state, id), prize = pastimePrize(id, score, analysis); setEnd({ score, best, won: onDone(id, score) ? prize : null }); }} />
            {playing && shown.hint && <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center"><span className="rounded-full bg-slate-950/75 px-3 py-1.5 text-sm font-medium text-amber-50">{shown.hint}</span></p>}
            {!playing && (
              <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-slate-950/70 p-4">
                <div className="w-full max-w-xs frame p-4 text-sm">
                  {end ? (
                    <div aria-live="polite">
                      <p className="text-center font-display text-2xl text-amber-100"><Rich>{MEDALS[medalOf(id, end.score)]}</Rich> {end.score}</p>
                      <p className="text-center text-stone-300">{MEDAL_NAMES[medalOf(id, end.score)]}{end.best && end.score > 0 ? " · your best yet!" : ""}</p>
                      <div className="mt-2 flex justify-center">{end.won && Object.keys(end.won).length ? <Goods bag={end.won} /> : <span className="text-xs text-stone-400">{end.won ? "Nothing to bring home this time" : `Played for fun: more prizes ${nextDayIn(now, state)}`}</span>}</div>
                    </div>
                  ) : (
                    <><ul className="space-y-1.5">{p.how.map((h) => <li key={h} className="flex gap-2"><span className="text-amber-300">•</span>{h}</li>)}</ul>
                      <p className="mt-3 flex items-center justify-between gap-2 border-t border-veil/10 pt-2">{medals(id)}<Goods bag={pastimePrize(id, p.marks[2], analysis)} /></p></>
                  )}
                  <button onClick={begin} className={DO}>{end ? "Play again" : "Play"}{why ? " for fun" : ` · ${playsLeft(state, id, now)} left today`}</button>
                  <button onClick={() => { setPlay(null); setEnd(null); onPick(null); }} className="mt-2 w-full rounded-lg btn-plain py-1.5 text-xs">Other games</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
