"use client";

// The night sky (game/night.ts): find the season's figures among the stars, and
// join them up.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  FIGURES, NIGHTS_A_DAY, SEASONS, SEASON_META, SKY_GRACE, SKY_H, SKY_NEW, SKY_W, chartsLeft, clearNight, lineOf, nextDayIn, nextSky, nightBook, nightIndex, seasonsFull, skyEnds, skyOf, wonderLevel,
  type Analysis, type Charted, type Figure, type GameState,
} from "@/game";
import { WRONG_MS, drawSky, type SkyScene } from "@/render/stars";
import { SpritePic } from "./board";
import { Mark, Rich } from "./glyph";
import { fmt, fmtTime } from "./ui";

/** A figure as the star book has it. */
function Chart({ f, lit, size = 54 }: { f: Figure; lit: boolean; size?: number }) {
  return (
    <svg viewBox="-6 -6 112 112" width={size} height={size} aria-hidden className={`shrink-0 ${lit ? "text-amber-200" : "text-sky-200/80"}`}>
      {f.lines.map(([a, b], i) => <line key={i} x1={f.at[a][0]} y1={f.at[a][1]} x2={f.at[b][0]} y2={f.at[b][1]} stroke="currentColor" strokeWidth="2.4" opacity="0.6" />)}
      {f.at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="currentColor" />)}
    </svg>
  );
}

type View = Omit<SkyScene, "sky" | "at" | "to">;
const scale = (c: HTMLCanvasElement) => Math.max(0.78, c.clientHeight / 560);
/** The nearest place the eye may rest: never past the edge of the sky. */
function hold(c: HTMLCanvasElement, x: number, y: number): [number, number] {
  const k = scale(c), keep = (v: number, half: number, all: number) => (half * 2 >= all ? all / 2 : Math.min(all - half, Math.max(half, v)));
  return [keep(x, c.clientWidth / k / 2, SKY_W), keep(y, c.clientHeight / k / 2, SKY_H)];
}
function Glass({ sky, view, onStar }: { sky: SkyScene["sky"]; view: View; onStar: (i: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), eye = useRef<{ at: [number, number]; to?: [number, number] }>({ at: [SKY_W / 2, SKY_H / 2] }), grab = useRef<{ x: number; y: number; at: [number, number]; moved: boolean } | null>(null);
  const { hint } = view, shown = useRef(view);
  useEffect(() => { shown.current = view; });
  useEffect(() => { if (hint) { const A = sky.stars[hint.a], B = sky.stars[hint.b]; eye.current.at = hold(ref.current!, (A.x + B.x) / 2, (A.y + B.y) / 2); } }, [hint, sky]);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 33) return;
      last = t;
      const r = window.devicePixelRatio || 1, w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r);
      if (!w || !h) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; eye.current.at = hold(c, ...eye.current.at); }
      ctx.setTransform(r, 0, 0, r, 0, 0);
      drawSky(ctx, { sky, at: eye.current.at, to: eye.current.to, ...shown.current }, c.clientWidth, c.clientHeight, scale(c), t, still);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [sky]);
  const world = (e: React.PointerEvent): [number, number] => { const c = ref.current!, b = c.getBoundingClientRect(), k = scale(c); return [(e.clientX - b.left - c.clientWidth / 2) / k + eye.current.at[0], (e.clientY - b.top - c.clientHeight / 2) / k + eye.current.at[1]]; };
  return (
    <canvas ref={ref} role="img" aria-label="The night sky. Drag to look around, press a star and then another to join them." className="block h-[42dvh] w-full cursor-crosshair touch-none rounded-xl md:h-[min(62dvh,30rem)]"
      onPointerDown={(e) => { grab.current = { x: e.clientX, y: e.clientY, at: eye.current.at, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        const g = grab.current, c = ref.current!;
        eye.current.to = world(e);
        if (!g) return;
        if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) g.moved = true;
        if (g.moved) eye.current.at = hold(c, g.at[0] - (e.clientX - g.x) / scale(c), g.at[1] - (e.clientY - g.y) / scale(c));
      }}
      onPointerCancel={() => { grab.current = null; }}
      onPointerUp={(e) => {
        const g = grab.current;
        grab.current = null;
        if (!g || g.moved) return;
        const [x, y] = world(e), near = sky.stars.map((o, i) => ({ i, d: Math.hypot(o.x - x, o.y - y) })).reduce((a, b) => (b.d < a.d ? b : a));
        if (near.d * scale(ref.current!) < 26) onStar(near.i);
      }} />
  );
}

export function SkyView({ state, analysis, now, onChart, onClose }: { state: GameState; analysis: Analysis; now: number; onChart: (id: string, pairs: number[]) => Charted | null; onClose: () => void }) {
  const night = nightIndex(now), ends = skyEnds(now), open = clearNight(state, night) && now < ends + SKY_GRACE, left = chartsLeft(state, now), k = nightBook(state), hints = wonderLevel(state, "observatory");
  // A new night is a new sky, and everything drawn on the old one goes with it.
  return (
    <Frame onClose={onClose} sub={<>{Object.keys(k.found).length} of 16 figures in the book · {left > 0 ? `${left} of ${NIGHTS_A_DAY} paid charts left today` : `for the love of it now: paid again ${nextDayIn(now, state)}`}</>}>
      {open ? <Night key={night} state={state} night={night} ends={ends} now={now} th={analysis.townhallLevel} hints={hints} onChart={onChart} /> : (
        <div className="min-h-0 overflow-y-auto px-3 pb-3 text-sm">
          <div className="mb-3 flex items-center gap-3 rounded-xl tile p-3"><SpritePic name="observatory" size={76} /><p>{now < ends + SKY_GRACE && now > ends - 30 * 60_000 && !clearNight(state, night) ? "Cloud tonight, from one side to the other. " : ""}The stars come out in <b className="text-amber-100">{fmtTime((nextSky(state, now) - now) / 1000)}</b>. Clear nights show them always; rain and snow part for about one night in two.</p></div>
          <Book state={state} />
        </div>
      )}
    </Frame>
  );
}

function Frame({ sub, onClose, children }: { sub: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="The night sky" className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div className="relative flex max-h-full w-full max-w-5xl flex-col overflow-hidden frame text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="min-w-0 flex-1"><h2 className="truncate font-display text-xl leading-tight text-amber-100">The night sky</h2><p className="text-xs text-stone-300">{sub}</p></div>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Sixteen pages, four to a season. */
function Book({ state }: { state: GameState }) {
  const { found } = nightBook(state);
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {FIGURES.map((q, i) => (
        <section key={i} className="rounded-xl tile p-2.5">
          <h3 className="flex justify-between text-xs"><span className="sect flex-1 capitalize">{SEASON_META[SEASONS[i]].label}</span><span className="pl-2 text-stone-400">{q.filter((f) => f.id in found).length} of 4</span></h3>
          <ul className="mt-1.5 space-y-1.5">{q.map((f) => <li key={f.id} className="flex items-center gap-2">{f.id in found ? <Chart f={f} lit size={40} /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-black/25 text-stone-500">?</span>}<span className="text-xs"><b className={f.id in found ? "text-amber-100" : "text-stone-400"}>{f.name}</b>{f.id in found && <span className="block text-stone-300">{f.tale}</span>}</span></li>)}</ul>
        </section>
      ))}
      <p className="text-xs text-stone-400 sm:col-span-2">A season’s four figures bring a gold hourglass and +1 mood for good ({seasonsFull(state)} of 4). All sixteen: the guilds cast something in bronze.</p>
    </div>
  );
}

function Night({ state, night, ends, now, th, hints, onChart }: { state: GameState; night: number; ends: number; now: number; th: number; hints: number; onChart: (id: string, pairs: number[]) => Charted | null }) {
  const { seed, seasonEpoch } = state;
  // The sky hangs on these alone, so it is not worked out again with every tick.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sky = useMemo(() => skyOf(state, night), [seed, seasonEpoch, night]);
  const { found } = nightBook(state), fresh = sky.figures.findIndex((f) => !(f.id in found));
  const [pick, setPick] = useState(Math.max(0, fresh)), [tries, setTries] = useState<number[]>([]), [from, setFrom] = useState<number>(), [done, setDone] = useState<number[]>([]), [over, setOver] = useState<Charted | null>(null), [used, setUsed] = useState(0), [wrong, setWrong] = useState<View["wrong"]>([]), [hint, setHint] = useState<View["hint"]>(), [book, setBook] = useState(false);
  const figure = sky.figures[pick], pairs: [number, number][] = [];
  for (let i = 0; i < tries.length; i += 2) pairs.push([tries[i], tries[i + 1]]);
  const right = pairs.filter(([a, b]) => lineOf(sky, pick, a, b) >= 0), slips = pairs.length - right.length;
  const starOf = (n: number, i: number) => sky.stars.findIndex((o) => o.of?.[0] === n && o.of[1] === i);
  const whole = done.flatMap((n) => sky.figures[n].lines.map(([a, b]): [number, number] => [starOf(n, a), starOf(n, b)]));
  const view: View = { from, wrong, hint, right: [...whole, ...(done.includes(pick) ? [] : right)], names: done.map((n) => { const own = sky.stars.filter((o) => o.of?.[0] === n); return { name: sky.figures[n].name, x: own.reduce((t, o) => t + o.x, 0) / own.length, y: Math.min(SKY_H - 14, Math.max(...own.map((o) => o.y)) + 26) }; }) };
  const start = (n: number) => { setPick(n); setTries([]); setFrom(undefined); setUsed(0); setOver(null); };
  const star = (i: number) => {
    if (over) return;
    if (from === undefined || from === i) { setFrom(from === i ? undefined : i); return; }
    if (right.some(([a, b]) => (a === from && b === i) || (a === i && b === from))) { setFrom(i); return; }
    const next = [...tries, from, i], good = lineOf(sky, pick, from, i) >= 0;
    if (!good) { const t = performance.now(); setWrong([...wrong.filter((w) => t - w.t < WRONG_MS), { a: from, b: i, t }]); }
    if (tries.length < 380 || good) setTries(next);
    setFrom(good ? i : undefined);
    if (good && right.length + 1 === figure.lines.length) {
      const r = onChart(figure.id, next);
      setFrom(undefined);
      if (r) { setOver(r); setDone((d) => [...d, pick]); }
    }
  };
  const show = () => {
    const l = figure.lines.find(([a, b]) => !right.some(([p, q]) => lineOf(sky, pick, p, q) === figure.lines.findIndex(([c, d]) => c === a && d === b)));
    if (!l) return;
    const [a, b] = l.map((i) => starOf(pick, i));
    setHint({ a, b, t: performance.now() });
    setUsed(used + 1);
  };
  const next = sky.figures.findIndex((f, n) => !done.includes(n) && !(f.id in found)), other = next >= 0 ? next : sky.figures.findIndex((_, n) => !done.includes(n));

  return (
    <div className="min-h-0 overflow-y-auto md:grid md:grid-cols-[1fr_20rem] md:gap-3 md:pr-3">
      <div className="px-3 pb-2 md:pr-0">
        <Glass sky={sky} view={view} onStar={star} />
        <p className="mt-1 flex justify-between gap-2 text-[11px] text-stone-400"><span>Drag to look around. Press one star, then the next.</span><span className="whitespace-nowrap">{now < ends ? `Dawn in ${fmtTime((ends - now) / 1000)}` : "Dawn is here: finish this one"}</span></p>
      </div>
      <div className="space-y-2 px-3 pb-3 text-sm md:px-0">
        {book ? <><Book state={state} /><button onClick={() => setBook(false)} className="min-h-10 w-full rounded-lg btn-main px-3 font-semibold">Back to the sky</button></> : over ? (
          <section aria-live="polite" className="rounded-xl border border-amber-300/40 bg-amber-300/10 p-3">
            <div className="flex items-center gap-3"><Chart f={over.figure} lit size={72} /><div><b className="font-display text-lg text-amber-100">{over.figure.name}</b><p className="text-xs italic text-stone-200">{over.figure.tale}</p></div></div>
            <p className="mt-2 text-xs">{over.coins > 0 ? <><Rich>🪙</Rich> +{fmt(over.coins)}</> : "No coins for this one: three are paid for in a day."}{over.first && " · new in the star book, +1 mood"}</p>
            {over.season && <p className="mt-1 text-xs"><Mark e="⏳" /> The whole {SEASON_META[SEASONS[sky.season]].label.toLowerCase()} sky is in the book: a gold hourglass, and +1 mood for good.</p>}
            {over.all && <div className="mt-1 flex items-center gap-2 text-xs"><SpritePic name="rare_stargazer" size={64} /><span>All sixteen. The guilds have cast The Stargazer: build an ornament from the Decor group to stand it in the town.</span></div>}
            {other >= 0 && <button onClick={() => start(other)} className="mt-2 min-h-10 w-full rounded-lg btn-main px-3 font-semibold">Look for {sky.figures[other].name}</button>}
          </section>
        ) : (
          <>
            <section className="flex items-center gap-3 rounded-xl tile p-2.5">
              <Chart f={figure} lit={false} size={92} />
              <div className="min-w-0 text-xs"><b className="font-display text-base text-amber-100">{figure.name}</b>
                <p className="text-stone-300">Find this among the stars. It may be leaning.</p>
                <p className="mt-1" aria-live="polite"><b className="text-amber-100">{right.length}</b> of {figure.lines.length} lines{slips > 0 && <span className={slips > 2 ? "text-rose-300" : "text-stone-400"}> · {slips} wrong</span>}</p>
                <p className="text-stone-400">Up to <Rich>🪙</Rich> {fmt((figure.id in found ? 30 : SKY_NEW) * th)}. Two wrong lines are forgiven.</p></div>
            </section>
            <button disabled={used >= hints} onClick={show} className="min-h-10 w-full rounded-lg btn-plain px-3 disabled:opacity-45">Show me two stars ({hints - used} left)</button>
          </>
        )}
        {!book && <section>
          <h3 className="text-xs sect">Up tonight</h3>
          <div className="mt-1 grid grid-cols-4 gap-1.5">
            {sky.figures.map((f, n) => <button key={f.id} onClick={() => start(n)} disabled={done.includes(n)} aria-pressed={pick === n && !over} aria-label={`${f.name}${f.id in found ? ", in the book" : ""}`} className={`flex flex-col items-center rounded-lg p-1 text-[10px] ${pick === n && !over ? "chosen" : "tile hover:bg-veil/10"}`}><Chart f={f} lit={f.id in found} size={38} />{f.name.replace("The ", "")}</button>)}
          </div>
          <button onClick={() => setBook(true)} className="mt-1.5 min-h-9 w-full rounded-lg btn-plain px-3 text-xs">Open the star book</button>
        </section>}
      </div>
    </div>
  );
}

export function SkyCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const { found } = nightBook(state), sky = skyOf(state, nightIndex(now)), fresh = sky.figures.filter((f) => !(f.id in found));
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🌟" /> The stars are out</div>
      <div className="mt-1 flex items-center gap-2"><Chart f={fresh[0] ?? sky.figures[0]} lit={!fresh.length} size={48} /><p className="text-xs text-stone-300">{fresh.length ? `${fresh.length} of tonight's figures ${fresh.length > 1 ? "are" : "is"} not in your star book yet.` : "Four old friends to find again."} Dawn in {fmtTime((skyEnds(now) - now) / 1000)}.</p></div>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">Look up</button>
    </div>
  );
}
