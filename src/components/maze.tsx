"use client";

// The hedge maze (game/maze.ts): today's, the one you draw, and those of other players.

import { useCallback, useEffect, useState } from "react";
import {
  FRIENDS_A_DAY, MAZE_LEAST, MAZE_N, MAZE_START, THANKED_AT_ONCE, dayOf, friendMazesLeft, gateAt, gateTile, growMaze, mazeLeft, mazeOf, mazeOfDay, mazePay, mazeUnready, nextDayIn, parOf, readMaze, stepsOf, wayOut, writeMaze,
  type Analysis, type GameState, type MazePlan,
} from "@/game";
import { MazeRun } from "@/render/maze";
import type { Noise } from "@/render/play";
import { call } from "./call";
import { Rich } from "./glyph";
import { PlayCanvas } from "./pastimes";
import { DO, Goods } from "./ventures";

export const mazeTime = (ms: number) => { const t = Math.round(ms / 100); return `${Math.floor(t / 600)}:${String(Math.floor((t % 600) / 10)).padStart(2, "0")}.${t % 10}`; };
interface Theirs { owner: string; name: string; steps: number; runs: number; best: number; mine: number }
interface Time { name: string; ms: number; me: boolean }
interface Walk { kind: "day" | "friend" | "own"; plan: string; title: string; owner?: string }
const time = () => Date.now();

/** A maze from above. With `onPaint`, a drag plants or clears hedges, and a tap on the edge moves the way out. */
function Plan({ plan, way, onPaint }: { plan: MazePlan; way?: boolean; onPaint?: (tile: number, first: boolean) => void }) {
  const path = way ? wayOut(plan) : null, gate = gateTile(plan.gate), tiles = Array.from({ length: MAZE_N * MAZE_N }, (_, i) => i);
  const at = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * MAZE_N), y = Math.floor(((e.clientY - r.top) / r.height) * MAZE_N); return x >= 0 && y >= 0 && x < MAZE_N && y < MAZE_N ? y * MAZE_N + x : null; };
  return (
    <svg viewBox={`0 0 ${MAZE_N} ${MAZE_N}`} role="img" aria-label="The maze from above" className={`block w-full rounded-lg ${onPaint ? "touch-none cursor-pointer" : ""}`} style={{ background: "#d9c497" }}
      onPointerDown={onPaint && ((e) => { e.currentTarget.setPointerCapture(e.pointerId); const t = at(e); if (t !== null) onPaint(t, true); })}
      onPointerMove={onPaint && ((e) => { if (!e.buttons) return; const t = at(e); if (t !== null) onPaint(t, false); })}>
      {tiles.filter((i) => plan.hedge[i]).map((i) => <rect key={i} x={i % MAZE_N} y={Math.floor(i / MAZE_N)} width={1.02} height={1.02} fill={(i * 7) % 3 ? "#3f7d33" : "#478a39"} />)}
      {onPaint && tiles.map((i) => <rect key={i} x={i % MAZE_N} y={Math.floor(i / MAZE_N)} width={1} height={1} fill="none" stroke="rgba(40,30,10,0.18)" strokeWidth={0.04} />)}
      {path && <polyline points={path.map((i) => `${(i % MAZE_N) + 0.5},${Math.floor(i / MAZE_N) + 0.5}`).join(" ")} fill="none" stroke="#b8403a" strokeWidth={0.2} strokeDasharray="0.35 0.3" strokeLinecap="round" />}
      <circle cx={(MAZE_START % MAZE_N) + 0.5} cy={Math.floor(MAZE_START / MAZE_N) + 0.5} r={0.4} fill="#e6b13a" stroke="#7a5a1a" strokeWidth={0.08} />
      <rect x={(gate.tile % MAZE_N) + 0.08} y={Math.floor(gate.tile / MAZE_N) + 0.08} width={0.84} height={0.84} rx={0.2} fill="#e0708a" stroke="#8a2f48" strokeWidth={0.08} />
    </svg>
  );
}

export function MazeView({ state, analysis, now, host, onDraw, onWalk, onThanks, flash, onHeard, onClose }: {
  state: GameState; analysis: Analysis; now: number; /** Another player's town we are standing in. */ host: string | null;
  onDraw: (plan: string) => boolean; /** Out of one: says whether it counted. */ onWalk: (kind: Walk["kind"], plan: string, ms: number) => boolean;
  onThanks: (n: number) => void; flash: (text: string, good?: boolean) => void; onHeard: (n: Noise) => void; onClose: () => void;
}) {
  const m = mazeOf(state), th = analysis.townhallLevel, mine = readMaze(m.plan), today = mazeOfDay(dayOf(now, state)), todays = readMaze(today)!;
  const [page, setPage] = useState<"home" | "draw">("home"), [walk, setWalk] = useState<Walk | null>(null), [run, setRun] = useState<MazeRun | null>(null), [left, setLeft] = useState({ left: "0:00", hint: "" });
  const [end, setEnd] = useState<{ ms: number; paid: number; place?: string } | null>(null);
  const [draft, setDraft] = useState<MazePlan | null>(null), [brush, setBrush] = useState(true), [way, setWay] = useState(false);
  const [theirs, setTheirs] = useState<Theirs[] | null>(null), [shown, setShown] = useState<{ open: string | null; times: Time[]; waiting: number }>({ open: null, times: [], waiting: 0 }), [busy, setBusy] = useState(false);

  const look = useCallback(async () => {
    const r = await call({ action: "mazes" });
    if (!r.ok) return setTheirs([]);
    setTheirs(r.mazes as Theirs[]);
    setShown({ open: r.open as string | null, times: r.times as Time[], waiting: r.waiting as number });
  }, []);
  useEffect(() => { const id = setTimeout(() => void look(), 0); return () => clearTimeout(id); }, [look]);
  useEffect(() => {
    if (walk) return;
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") { if (page === "draw") setPage("home"); else onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [walk, page, onClose]);

  const goIn = (w: Walk) => { setWalk(w); setEnd(null); setLeft({ left: "0:00", hint: "" }); setRun(new MazeRun(w.plan)); };
  const visit = async (owner: string) => {
    setBusy(true);
    const r = await call({ action: "maze", owner });
    setBusy(false);
    if (!r.ok) return flash(r.error);
    goIn({ kind: "friend", plan: r.plan as string, title: `${r.name as string}’s maze`, owner });
  };
  // Come from the owner's town: straight in.
  useEffect(() => { if (!host) return; const id = setTimeout(() => void visit(host), 0); return () => clearTimeout(id); /* once */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host]);
  const back = () => { setWalk(null); setRun(null); setEnd(null); if (host) onClose(); else void look(); };
  const finished = async () => {
    if (!walk || !run) return;
    if (!run.out) return setEnd({ ms: 0, paid: 0 });
    const p = readMaze(walk.plan)!, pays = walk.kind === "day" ? mazeLeft(state, time()) > 0 : walk.kind === "friend" && friendMazesLeft(state, time()) > 0;
    const ms = run.ms, ok = onWalk(walk.kind, walk.plan, ms);
    setEnd({ ms, paid: ok && pays && walk.kind !== "own" ? mazePay(walk.kind, th, ms <= parOf(p)) : 0 });
    if (walk.kind === "friend" && walk.owner) {
      const r = await call({ action: "mazeRun", owner: walk.owner, plan: walk.plan, ms });
      if (r.ok) setEnd((e) => e && { ...e, place: `Place ${r.place as number} of ${r.of as number} who found the way out` });
      else flash(r.error);
    }
  };
  const put = async (open: boolean) => {
    setBusy(true);
    const r = await call(open ? { action: "mazeOpen", plan: m.plan } : { action: "mazeShut" });
    setBusy(false);
    if (!r.ok) return flash(r.error);
    flash(open ? "Your maze is open to visitors" : "The maze is shut", open);
    void look();
  };
  /** What visitors left in the box by the gate. */
  const thanks = async () => {
    setBusy(true);
    const r = await call({ action: "mazeThanks" });
    setBusy(false);
    if (r.ok && (r.n as number) > 0) onThanks(Math.min(THANKED_AT_ONCE, r.n as number)); else flash(r.ok ? "The box by the gate is empty" : r.error);
    void look();
  };
  const paint = (tile: number, first: boolean) => {
    if (!draft) return;
    const x = tile % MAZE_N, y = Math.floor(tile / MAZE_N), edge = !x || !y || x === MAZE_N - 1 || y === MAZE_N - 1, hedge = [...draft.hedge];
    if (edge) {
      const gate = first ? gateAt(tile) : null;
      if (gate === null) return;
      hedge[gateTile(draft.gate).tile] = true;
      hedge[tile] = false;
      return setDraft({ gate, hedge });
    }
    if (tile === MAZE_START) return;
    const on = first ? !hedge[tile] : brush;
    if (first) setBrush(on);
    if (hedge[tile] === on) return;
    hedge[tile] = on;
    setDraft({ ...draft, hedge });
  };
  const unready = mazeUnready(m), isOpen = !!shown.open && shown.open === m.plan, steps = draft ? stepsOf(draft) : 0, out = draft ? !!wayOut(draft) : false;
  const small = "min-h-9 flex-1 rounded-lg btn-plain px-2 text-xs font-medium disabled:opacity-50", title = walk ? walk.title : page === "draw" ? "Draw your maze" : "Hedge maze";

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden frame text-stone-200 shadow-2xl">
        <div className="flex items-center gap-2 px-3 py-2">
          <h2 className="min-w-0 truncate font-display text-xl text-amber-100"><Rich>{`🌿 ${title}`}</Rich></h2>
          {walk && !end && <span className="ml-auto shrink-0 text-sm font-bold tabular-nums text-amber-200">{left.left}</span>}
          <button onClick={() => { if (walk && !host) back(); else if (page === "draw") setPage("home"); else onClose(); }} aria-label="Close" className={`h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10 ${walk && !end ? "" : "ml-auto"}`}>✕</button>
        </div>
        {walk ? (
          <div className="relative min-h-0">
            <PlayCanvas play={end ? null : run} still={end ? run : null} name={walk.title} onShown={(s) => setLeft({ left: s.left, hint: s.hint })} onHeard={onHeard} onOver={() => void finished()} onClose={back} />
            {!end && left.hint && <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center"><span className="rounded-full bg-slate-950/75 px-3 py-1.5 text-sm font-medium text-amber-50">{left.hint}</span></p>}
            {end && (
              <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-slate-950/70 p-4">
                <div className="w-full max-w-xs frame p-4 text-center text-sm" aria-live="polite">
                  <p className="font-display text-2xl text-amber-100">{end.ms ? mazeTime(end.ms) : "Lost"}</p>
                  <p className="text-stone-300">{end.ms ? (walk.kind === "own" ? "You can open it to visitors now" : end.ms <= parOf(readMaze(walk.plan)!) ? "Quick: twice the prize" : `A quick walk takes ${parOf(readMaze(walk.plan)!) / 1000} seconds`) : "The gardener came and led you out"}</p>
                  {end.place && <p className="text-stone-300">{end.place}</p>}
                  {end.paid > 0 ? <div className="mt-2 flex justify-center"><Goods bag={{ coins: end.paid }} /></div> : end.ms > 0 && walk.kind !== "own" && <p className="mt-1 text-xs text-stone-400">Walked for fun: more prizes {nextDayIn(now, state)}</p>}
                  <button onClick={() => goIn(walk)} className={DO}>Go in again</button>
                  <button onClick={back} className="mt-2 w-full rounded-lg btn-plain py-1.5 text-xs">Back</button>
                </div>
              </div>
            )}
          </div>
        ) : page === "draw" && draft ? (
          <div className="min-h-0 overflow-y-auto px-3 pb-3 text-sm">
            <Plan plan={draft} way={way} onPaint={paint} />
            <p className="mt-2 text-xs text-stone-300">Tap or drag to plant and clear hedges. Tap the outside hedge to move the way out (pink). Everybody sets out from the middle.</p>
            <p className={`mt-1 font-medium ${out && steps >= MAZE_LEAST ? "text-emerald-300" : "text-amber-200"}`}>{!out ? "There is no way out yet" : `The shortest way out: ${steps} steps${steps < MAZE_LEAST ? ` (visitors want ${MAZE_LEAST})` : ""}`}</p>
            <div className="mt-2 flex gap-1.5">
              <button onClick={() => setDraft(readMaze(growMaze(time() & 0xfffffff)))} className={small}>Grow one for me</button>
              <button onClick={() => { const hedge = Array.from({ length: MAZE_N * MAZE_N }, (_, i) => { const x = i % MAZE_N, y = Math.floor(i / MAZE_N); return !x || !y || x === MAZE_N - 1 || y === MAZE_N - 1; }); hedge[gateTile(draft.gate).tile] = false; setDraft({ ...draft, hedge }); }} className={small}>Clear it</button>
              <button onClick={() => setWay(!way)} aria-pressed={way} className={small}>{way ? "Hide the way" : "Show the way"}</button>
            </div>
            <button disabled={!out} onClick={() => { if (onDraw(writeMaze(draft))) setPage("home"); }} className={`${DO} disabled:opacity-50`}>Keep it</button>
          </div>
        ) : (
          <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-sm">
            <section className="rounded-xl tile p-3">
              <h3 className="font-semibold text-amber-100">Today’s maze</h3>
              <p className="text-xs text-stone-300">The gardener has grown a new one. Find the way out from the middle: inside {parOf(todays) / 1000} seconds the prize is doubled.</p>
              <button onClick={() => goIn({ kind: "day", plan: today, title: "Today’s maze" })} className={DO}>Go in{mazeLeft(state, now) ? "" : " for fun"}</button>
            </section>
            <section className="rounded-xl tile p-3">
              <h3 className="font-semibold text-amber-100">Your own</h3>
              <div className="mt-1 flex gap-3">
                <div className="w-24 shrink-0">{mine ? <Plan plan={mine} /> : <div className="grid aspect-square place-items-center rounded-lg border border-dashed border-veil/20 p-2 text-center text-xs text-stone-400">Nothing drawn</div>}</div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p className="text-xs text-stone-300">{!mine ? "Draw a maze, find your own way out of it, and let other players try." : isOpen ? `Open to visitors. ${m.visitors ? `${m.visitors} found the way out so far.` : ""}` : unready ? `${unready}.` : `Your best time: ${mazeTime(m.own)}. It can be opened.`}</p>
                  <div className="mt-auto flex gap-1.5">
                    <button onClick={() => { setDraft(mine ?? readMaze(growMaze(time() & 0xfffffff))); setWay(false); setPage("draw"); }} className={small}>Draw</button>
                    {mine && wayOut(mine) && <button onClick={() => goIn({ kind: "own", plan: m.plan, title: "Your maze" })} className={small}>Walk it</button>}
                  </div>
                  {mine && !unready && !isOpen && <button disabled={busy} onClick={() => void put(true)} className="min-h-9 rounded-lg btn-main px-2 text-xs font-semibold disabled:opacity-50">Open it to visitors</button>}
                  {shown.open && <div className="flex gap-1.5"><button disabled={busy || !shown.waiting} onClick={() => void thanks()} className={shown.waiting ? "min-h-9 flex-1 rounded-lg btn-main px-2 text-xs font-semibold" : small}>{shown.waiting ? `Collect from ${shown.waiting === 1 ? "a visitor" : `${shown.waiting} visitors`}` : "No new visitors"}</button><button disabled={busy} onClick={() => void put(false)} className={small}>Shut it</button></div>}
                </div>
              </div>
              {shown.times.length > 0 && <ol className="mt-2 grid grid-cols-2 gap-x-3 text-xs text-stone-300">{shown.times.map((t, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate">{i + 1}. {t.name}</span><span className="tabular-nums text-stone-100">{mazeTime(t.ms)}</span></li>)}</ol>}
            </section>
            <section className="rounded-xl tile p-3">
              <h3 className="font-semibold text-amber-100">Other players’ mazes</h3>
              <p className="text-xs text-stone-300">{friendMazesLeft(state, now) > 0 ? `The first ${FRIENDS_A_DAY} a day pay ${mazePay("friend", th, false)} coins, or twice that for a quick walk.` : `More prizes ${nextDayIn(now, state)}.`}</p>
              {theirs === null ? <p className="mt-2 text-xs text-stone-400">Asking about…</p> : !theirs.length ? <p className="mt-2 text-xs text-stone-400">Nobody has opened one yet. Yours could be the first.</p> : (
                <ul className="mt-2 space-y-1.5">{theirs.map((x) => (
                  <li key={x.owner} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1"><b className="block truncate text-stone-100">{x.name}</b><span className="text-xs text-stone-400">{x.runs ? `Best ${mazeTime(x.best)}${x.mine ? ` · you ${mazeTime(x.mine)}` : ""}` : "Nobody has found the way out yet"}</span></span>
                    <button disabled={busy} onClick={() => void visit(x.owner)} className="min-h-9 shrink-0 rounded-lg btn-gold px-3 text-xs font-semibold text-amber-100 disabled:opacity-50">Go in</button>
                  </li>
                ))}</ul>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
