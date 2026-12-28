"use client";

// The mayor's court (game/court.ts): hear both, look into three things, and say
// who you believe.

import { useEffect, useRef, useState } from "react";
import {
  CASES_A_DAY, COURT_LOOKS, COURT_RUN, LOOKS_OPEN, MATTERS, caseNow, casesLeft, courtCall, courtMood, courtOf, factsOf, lookName, lookText, named, nextDayIn, tellOf,
  type Analysis, type GameState, type Ruled, type Side, type Verdict,
} from "@/game";
import { drawCourt, type CourtScene } from "@/render/court";
import { ROOM_H, ROOM_W } from "@/render/inside";
import { SpritePic } from "./board";
import { Mark, Rich } from "./glyph";
import { fmt } from "./ui";

function Room({ scene }: { scene: CourtScene }) {
  const ref = useRef<HTMLCanvasElement>(null), now = useRef(scene), [ready, setReady] = useState(false);
  useEffect(() => { now.current = scene; });
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0, shown = false;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 33) return;
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / ROOM_W, w = Math.round(ROOM_W * k), h = Math.round(ROOM_H * k);
      if (!w) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, ROOM_W, ROOM_H);
      ctx.imageSmoothingQuality = "high";
      if (drawCourt(ctx, now.current, still ? 0 : t, Date.now()) && !shown) { shown = true; setReady(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="relative">
      <canvas ref={ref} role="img" aria-label="The two of them before the mayor" className="mx-auto block w-full max-w-[calc(24dvh*1.29)] md:max-w-[calc(46dvh*1.29)]" style={{ aspectRatio: `${ROOM_W} / ${ROOM_H}` }} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Calling them in…</p>}
    </div>
  );
}

const SIDES: Side[] = ["a", "b"];

export function CourtView({ state, now, onLook, onRule, onClose }: { state: GameState; now: number; onLook: (i: number) => void; onRule: (v: Verdict) => Ruled | null; onClose: () => void }) {
  const [over, setOver] = useState<Ruled | null>(null), [says, setSays] = useState<Side | null>("a");
  useEffect(() => {
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  const k = courtOf(state), c = over?.c ?? caseNow(state, now), left = casesLeft(state, now), looks = c ? COURT_LOOKS - c.looked.length : 0, m = c && MATTERS[c.matter];
  const rule = (v: Verdict) => { const r = onRule(v); if (r) { setOver(r); setSays(null); } };
  const who = c && { a: c.a.name, b: c.b.name };

  return (
    <div role="dialog" aria-modal="true" aria-label="The mayor's court" className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div className="relative flex max-h-full w-full max-w-5xl flex-col overflow-hidden frame text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="min-w-0 flex-1"><h2 className="truncate font-display text-xl leading-tight text-amber-100">The mayor’s court</h2>
            <p className="text-xs text-stone-300">{left} of {CASES_A_DAY} cases left today{k.heard > 0 && <> · right {k.right} of {k.heard}</>}{courtMood(state) > 0 && <> · +{courtMood(state)} mood</>}</p></div>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
        </div>
        {!c || !m || !who ? (
          <div className="px-4 pb-5 pt-2 text-center text-sm">
            <div className="mb-2 flex justify-center"><SpritePic name="court_table" size={110} /></div>
            <p>{left <= 0 ? <>Everybody has gone home friends, or nearly. The court sits again {nextDayIn(now, state)}.</> : "The town is too small to quarrel. Four grown-ups with homes would be enough."}</p>
          </div>
        ) : (
          <div className="min-h-0 overflow-y-auto md:grid md:grid-cols-[1fr_25rem] md:gap-3 md:pr-3">
            <div className="px-1"><Room scene={{ thing: m.thing, a: who.a, b: who.b, says, look: [(c.a.key * 0.618) % 1, (c.b.key * 0.414) % 1] }} />
              <p className="px-3 pb-2 text-center font-display text-lg text-amber-100">{m.name}</p></div>
            <div className="space-y-2 px-3 pb-3 md:px-0">
              <div className="grid grid-cols-2 gap-1.5">
                {SIDES.map((s) => (
                  <button key={s} onClick={() => setSays(s)} aria-pressed={says === s} className={`flex flex-col rounded-xl p-2.5 text-left text-xs ${says === s ? "chosen" : "tile hover:bg-veil/10"}`}>
                    <b className="text-sm text-amber-100">{c[s].name} {c[s].surname}</b>
                    <span className="mt-0.5 italic text-stone-300">“{named(s === "a" ? m.opens : m.answers, c)}”</span>
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-3.5 marker:text-amber-300/70">{tellOf(c, s).slice(1).map((x) => <li key={x}>{x}</li>)}</ul>
                  </button>
                ))}
              </div>
              {over ? <Over r={over} state={state} left={left} next={() => { setOver(null); setSays("a"); }} onClose={onClose} /> : (
                <>
                  <section className="rounded-xl tile p-2.5">
                    <h3 className="flex justify-between text-xs"><span className="sect flex-1 whitespace-nowrap">Look into it</span><span className="pl-2 text-stone-400">{looks ? `${looks} of ${COURT_LOOKS} left` : "Time to decide"}</span></h3>
                    <ul className="mt-1.5 space-y-1">
                      {Array.from({ length: LOOKS_OPEN }, (_, i) => (
                        <li key={i}>{c.looked.includes(i) ? <p className="rounded-lg border border-amber-300/30 bg-amber-300/10 px-2.5 py-1.5 text-xs"><b className="block text-stone-100">{lookName(c, i)}</b><span className="italic text-stone-200">“{lookText(c, i)}”</span></p>
                          : <button disabled={!looks} onClick={() => onLook(i)} className="min-h-9 w-full rounded-lg btn-plain px-2.5 py-1.5 text-left text-xs disabled:opacity-45">{lookName(c, i)}</button>}</li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-xs sect">Who told the truth?</h3>
                    <div className="mt-1 grid grid-cols-3 gap-1.5">
                      <button onClick={() => rule("a")} className="min-h-11 rounded-lg btn-main px-1.5 text-sm font-semibold">{who.a}</button>
                      <button onClick={() => rule("b")} className="min-h-11 rounded-lg btn-main px-1.5 text-sm font-semibold">{who.b}</button>
                      <button onClick={() => rule("both")} className="min-h-11 rounded-lg btn-plain px-1.5 text-sm font-semibold">Neither</button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-stone-400">Whoever tells the truth has every point right. Look where the two stories part. Friends say what they are told.</p>
                  </section>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Over({ r, state, left, next, onClose }: { r: Ruled; state: GameState; left: number; next: () => void; onClose: () => void }) {
  const c = r.c, run = courtOf(state).run;
  return (
    <section aria-live="polite" className={`rounded-xl border p-3 text-sm ${r.right ? "border-emerald-400/50 bg-emerald-400/10" : "border-rose-400/50 bg-rose-400/10"}`}>
      <b className="font-display text-lg text-amber-100">{r.right ? "A true verdict" : "It was not so"}</b>
      <p>{r.truth === "both" ? "Both of them bent the truth." : `${c[r.truth].name} told the truth, every word.`} What really happened:</p>
      <ul className="mt-1.5 space-y-1 text-xs">
        {factsOf(c).map((f, i) => { const out = (["a", "b"] as const).filter((s) => (s === "a" ? c.saysA : c.saysB)[i] !== c.so[i]).map((s) => c[s].name); return <li key={i}><span className="text-stone-100">{named(f.ways[c.so[i]][0], c)}</span> <span className="text-stone-400">{lookText(c, i)}</span>{out.length > 0 && <span className="text-rose-300"> {out.join(" and ")} said otherwise.</span>}</li>; })}
      </ul>
      <p className="mt-2 text-xs">{r.right ? <><Rich>🪙</Rich> +{fmt(r.coins)} court fee, +1 mood.{r.boost ? <> <Mark e="⏳" /> {COURT_RUN} true verdicts running: the guilds send a silver hourglass.</> : run > 0 && ` ${COURT_RUN - (run % COURT_RUN)} more in a row for a silver hourglass.`}</> : "−1 mood. They will remember it, and so will the street."}</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <button onClick={onClose} className="min-h-10 rounded-lg btn-plain px-2">Close</button>
        <button onClick={next} className="min-h-10 rounded-lg btn-main px-2 font-semibold">{left > 0 ? "Call the next two" : "Clear the court"}</button>
      </div>
    </section>
  );
}

export function CourtCard({ state, analysis, now, onOpen }: { state: GameState; analysis: Analysis; now: number; onOpen: () => void }) {
  const c = courtCall(state, analysis.townhallLevel, now);
  if (!c) return null;
  const m = MATTERS[c.matter];
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="⚖️" /> At court: {m.name.replace(/^The/, "the")}</div>
      <div className="mt-1 flex items-center gap-2"><SpritePic name={m.thing} size={48} /><p className="text-xs text-stone-300">{c.a.name} and {c.b.name} tell two different stories. Hear them, and say who you believe.</p></div>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">Hear them</button>
    </div>
  );
}
