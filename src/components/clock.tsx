"use client";

// The town clock (game/clock.ts): what it still wants, and the bench its wheels are fitted at.

import { useEffect, useState } from "react";
import { CLOCK_DAY_PAY, CLOCK_MOOD, CLOCK_WORKS, CLOCK_WORK_PAY, clockGoing, clockLeft, clockOfTown, dayBoard, dayOf, nextDayIn, workBoard, writeFitted, type Analysis, type GameState } from "@/game";
import { ClockWork } from "@/render/clock";
import type { Noise } from "@/render/play";
import { SpritePic } from "./board";
import { Rich } from "./glyph";
import { PlayCanvas } from "./pastimes";
import { DO, Goods } from "./ventures";

export function ClockView({ state, analysis, now, onFit, onHush, onHeard, onClose }: {
  state: GameState; analysis: Analysis; now: number; /** The hand goes round with these. Says whether it counted. */ onFit: (kind: "work" | "day", fitted: string) => boolean;
  onHush: (hush: boolean) => void; onHeard: (n: Noise) => void; onClose: () => void;
}) {
  const c = clockOfTown(state), going = clockGoing(state), left = clockLeft(state, now), th = analysis.townhallLevel;
  const [run, setRun] = useState<{ work: ClockWork; kind: "work" | "day"; title: string } | null>(null), [hint, setHint] = useState(""), [end, setEnd] = useState<{ paid: number; goes: boolean } | null>(null);
  useEffect(() => {
    if (run && !end) return;
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") { if (run) { setRun(null); setEnd(null); } else onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [run, end, onClose]);
  const begin = () => {
    const kind = going ? "day" : "work";
    setEnd(null);
    setHint("");
    setRun({ kind, title: going ? "Today’s repair" : CLOCK_WORKS[c.works], work: new ClockWork(going ? dayBoard(dayOf(now, state)) : workBoard(c.works)) });
  };
  const done = () => {
    if (!run) return;
    const paid = run.kind === "work" ? CLOCK_WORK_PAY * th : left ? CLOCK_DAY_PAY * th : 0, goes = run.kind === "work" && c.works === CLOCK_WORKS.length - 1;
    if (onFit(run.kind, writeFitted(run.work.on))) setEnd({ paid, goes }); else setRun(null);
  };
  const title = run?.title ?? "The town clock", small = "min-h-9 flex-1 rounded-lg btn-plain px-2 text-xs font-medium";
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden frame text-stone-200 shadow-2xl">
        <div className="flex items-center gap-2 px-3 py-2">
          <h2 className="min-w-0 truncate font-display text-xl text-amber-100">{title}</h2>
          <button onClick={() => { if (run) { setRun(null); setEnd(null); } else onClose(); }} aria-label="Close" className="ml-auto h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
        </div>
        {run ? (
          <>
            <p className="flex min-h-10 items-center justify-center px-3 pb-1 text-center text-sm leading-tight text-amber-50" aria-live="polite">{end ? "" : hint}</p>
            <div className="relative min-h-0">
              <PlayCanvas play={end ? null : run.work} still={end ? run.work : null} name={run.title} onShown={(s) => setHint(s.hint)} onHeard={onHeard} onOver={done} onClose={() => setRun(null)} />
              {end && (
                <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-slate-950/70 p-4">
                  <div className="w-full max-w-xs frame p-4 text-center text-sm" aria-live="polite">
                    <p className="font-display text-2xl text-amber-100">{end.goes ? "The clock is going" : run.kind === "work" ? "That one works" : "Right to the minute"}</p>
                    <p className="text-stone-300">{end.goes ? "Its hands show the town’s own time, and it strikes every third hour by day." : run.kind === "work" ? "On to the next." : ""}</p>
                    {end.paid > 0 ? <div className="mt-2 flex justify-center"><Goods bag={{ coins: end.paid }} /></div> : <p className="mt-1 text-xs text-stone-400">Mended for fun: the next prize {nextDayIn(now, state)}</p>}
                    {!going && <button onClick={begin} className={DO}>{CLOCK_WORKS[c.works]}</button>}
                    <button onClick={() => { setRun(null); setEnd(null); }} className={going ? DO : "mt-2 w-full rounded-lg btn-plain py-1.5 text-xs"}>{going ? "Done" : "Back"}</button>
                  </div>
                </div>
              )}
            </div>
            {!end && <div className="flex gap-1.5 p-2"><button onClick={() => run.work.clear()} className={small}>Take all off</button><button onClick={() => run.work.help()} className={small}>Show me one</button></div>}
          </>
        ) : (
          <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-sm">
            <section className="flex gap-3 rounded-xl tile p-3">
              <SpritePic name="clock" size={84} />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-amber-100">{going ? "Today’s repair" : c.works ? "Not going yet" : "It came in a crate"}</h3>
                <p className="text-xs text-stone-300">{going ? (left ? "A wheel or two has slipped off. The clock runs on meanwhile." : `All is well. More to mend ${nextDayIn(now, state)}.`) : "Fit the wheels so that the key turns the hand. Three works set the clock going for good."}</p>
                {!going && <ol className="mt-2 space-y-1 text-xs">{CLOCK_WORKS.map((w, i) => <li key={w} className={i < c.works ? "text-emerald-300" : i === c.works ? "font-semibold text-amber-100" : "text-stone-500"}>{i < c.works ? "✓" : `${i + 1}.`} {w}</li>)}</ol>}
                <button onClick={begin} className={DO}>{going ? (left ? "Mend it" : "Mend one for fun") : CLOCK_WORKS[c.works]}</button>
                {(!going || left > 0) && <p className="mt-1 text-center text-xs text-stone-400"><Rich>🪙</Rich> {going ? CLOCK_DAY_PAY * th : CLOCK_WORK_PAY * th}</p>}
              </div>
            </section>
            {going && (
              <section className="flex items-center gap-2 rounded-xl tile p-3">
                <p className="min-w-0 flex-1 text-xs text-stone-300">It strikes every third hour by day. Everybody likes knowing the time: +{CLOCK_MOOD} mood.</p>
                <button onClick={() => onHush(!c.hush)} aria-pressed={!c.hush} className="min-h-9 shrink-0 rounded-lg btn-plain px-3 text-xs">{c.hush ? "Let it strike" : "Hold the bell"}</button>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
