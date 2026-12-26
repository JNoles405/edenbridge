"use client";

// Walking the streets with somebody (game/walk.ts): one small bar at the foot of the screen, and nothing else in the way.
// It says who you are with and what they are about, what you overhear, and now and then what somebody asks of you.

import { useEffect, useRef, useState } from "react";
import {
  answerWalker, askOfWalker, clockOf, dayIndex, dayPhase, dayPlan, dayfolkOf, interiorOf, overheard, personOf, stopAt, thoughtOf, walkAskOf, walkBlocker, walkGone, walkPay, walkTodo, walkWords,
  type Analysis, type GameState, type Overheard, type WalkAsk, type Who,
} from "@/game";
import { besideDoor, neighbourOf, placeOf } from "@/render/folk";
import { Mark } from "./glyph";
import { SmallCard } from "./questlog";
import { SpriteThumb } from "./thumb";

/** Time together before anybody asks for anything, and between one thing overheard and the next. */
const ASK_AFTER = 8000, HEAR_EVERY = 8000, SAID_FOR = 6000;
export interface Said { who: Who; text: string }
const signed = (v: number) => `${v > 0 ? "+" : "−"}${Math.abs(v) < 1 ? Math.abs(v).toFixed(1) : Math.round(Math.abs(v))}`;

export interface WalkDo {
  /** Show where it is. */ show: (k: WalkAsk) => void;
  /** It is done here and now. */ done: () => void;
  drop: () => void;
}

/** What is left to do for somebody, with the one button that helps. */
function TodoButtons({ state, ask, act }: { state: GameState; ask: WalkAsk; act: WalkDo }) {
  const main = "shrink-0 rounded-lg btn-main px-3 py-1.5 text-xs font-semibold", plain = "shrink-0 rounded-lg btn-plain px-3 py-1.5 text-xs";
  if (walkGone(state)) return <button onClick={act.drop} className={plain}>No longer needed</button>;
  const here = (ask.kind === "spare" || ask.kind === "pretty") && !walkBlocker(state);
  return (
    <>
      <button onClick={act.drop} className={plain}>Let it go</button>
      {here ? <button onClick={act.done} className={main}>{ask.kind === "spare" ? "Give it" : "It is done"}</button>
        : ask.kind === "spare" ? null : <button onClick={() => act.show(ask)} className={main}>{ask.kind === "pretty" ? "Show a good spot" : "Show me where"}</button>}
    </>
  );
}

export function WalkBar({ state, analysis, who, now, following, onBack, onNext, onInside, onSaid, onAnswer, act, onClose }: {
  state: GameState; analysis: Analysis; who: Who | null; now: number; following: boolean;
  onBack: () => void; onNext: () => void; onInside: (id: number) => void; onSaid: (s: Said | null) => void; onAnswer: (yes: boolean, r: ReturnType<typeof answerWalker>) => void; act: WalkDo; onClose: () => void;
}) {
  const [heard, setHeard] = useState<Overheard | null>(null), [met, setMet] = useState(false), [away, setAway] = useState(false), [there, setThere] = useState(false);
  const p = who ? personOf(state, analysis, who, now) : null, folk = who ? dayfolkOf(state, analysis, who, now) : null;
  const stop = folk && p && !p.spy ? stopAt(dayPlan(state, folk, dayIndex(now)), dayPhase(now)) : null;
  const live = useRef({ state, analysis, who, onSaid, stop });
  useEffect(() => { live.current = { state, analysis, who, onSaid, stop }; });
  const key = who ? JSON.stringify(who) : "";
  // With somebody new it all starts afresh (the bar is keyed by who it is).
  useEffect(() => {
    let n = Math.floor(Date.now() / HEAR_EVERY), hush: ReturnType<typeof setTimeout> | undefined;
    const ask = setTimeout(() => setMet(true), ASK_AFTER);
    const near = setInterval(() => {
      const l = live.current;
      setAway(!l.who || !placeOf(l.who));
      setThere(!!l.who && !!l.stop && besideDoor(l.who, l.stop.to));
    }, 700);
    const hear = setInterval(() => {
      const l = live.current, by = l.who && neighbourOf(l.who), got = by ? overheard(l.state, l.analysis, Date.now(), n++) : null;
      setHeard(got);
      l.onSaid(by && got ? { who: by, text: got.text } : null);
      hush = setTimeout(() => live.current.onSaid(null), SAID_FOR);
    }, HEAR_EVERY);
    return () => { clearTimeout(ask); clearTimeout(hush); clearInterval(near); clearInterval(hear); live.current.onSaid(null); };
  }, [key]);

  // With nobody in sight, keep looking: they come out by themselves, or the town was still loading.
  const look = useRef(onNext);
  useEffect(() => { look.current = onNext; });
  useEffect(() => {
    if (key) return;
    const i = setInterval(() => look.current(), 1000);
    return () => clearInterval(i);
  }, [key]);

  const about = !stop ? "Out for a walk" : away || there ? stop.text : stop.kind === "home" ? "Taking the air" : `On the way: ${stop.text.charAt(0).toLowerCase()}${stop.text.slice(1)}`;
  const doing = walkAskOf(state), asks = met && following && !away && who ? askOfWalker(state, analysis, who, now) : null;
  const room = (away || there) && stop && interiorOf(stop.to) ? stop.to : null;
  const btn = "shrink-0 rounded-lg btn-plain px-3 py-1.5 text-xs";
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-3">
      <section aria-label="Walking your streets" className="pointer-events-auto w-full max-w-lg rounded-2xl card px-3 py-2.5 text-stone-200 shadow-xl backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <b className="block truncate font-display text-amber-100">{p ? `${p.name}${p.lodger ? "" : ` ${p.surname}`}` : "Nobody about"}</b>
            <span className="block truncate text-xs text-stone-400">{p ? `${p.job} · ${clockOf(dayPhase(now))} · ${about}` : "Looking for somebody out of doors…"}</span>
          </div>
          {who && !following && !away && <button onClick={onBack} className={btn}>Back<span className="hidden sm:inline"> to them</span></button>}
          <button onClick={onNext} aria-label="Walk with someone else" className={btn}><span className="sm:hidden">Next</span><span className="hidden sm:inline">Someone else</span></button>
          <button onClick={onClose} aria-label="Stop walking" className="shrink-0 rounded-lg btn-plain px-2.5 py-1.5 text-xs">✕</button>
        </div>
        {asks ? (
          <div className="mt-2 rounded-xl border border-amber-300/50 bg-amber-300/10 p-2.5" role="status">
            <p className="text-sm text-stone-100">“Excuse me. {walkWords(state, asks)}”</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="min-w-0 flex-1 text-xs text-stone-400">Worth {walkPay(analysis)} coins and +1 mood</span>
              {([false, true] as const).map((yes) => <button key={String(yes)} onClick={() => onAnswer(yes, answerWalker(state, "at" in who! ? who.at : -1, "at" in who! ? who.i : who!.road, yes, Date.now()))} className={yes ? "shrink-0 rounded-lg btn-main px-3 py-1.5 text-xs font-semibold" : btn}>{yes ? "I will help" : "Not today"}</button>)}
            </div>
          </div>
        ) : (
          <div className="mt-1.5 flex min-h-10 items-center gap-2">
            {away ? (
              <><p className="min-w-0 flex-1 text-sm italic text-stone-300">{who ? "They have gone in." : ""}</p></>
            ) : heard ? (
              <p className="min-w-0 flex-1 text-sm text-stone-100"><i>“{heard.text}”</i> <span className={`whitespace-nowrap text-xs ${heard.value > 0 ? "text-emerald-300" : "text-rose-300"}`}>{heard.label} {signed(heard.value)} mood</span></p>
            ) : p ? <p className="min-w-0 flex-1 text-sm italic text-stone-100">“{thoughtOf(state, analysis, p, now)}”</p> : null}
            {room && <button onClick={() => onInside(room.id)} className={btn}>Look inside</button>}
          </div>
        )}
        {doing && !asks && (
          <div className="mt-1.5 flex items-center gap-2 border-t border-veil/10 pt-2">
            {doing.kind === "lost" && <SpriteThumb id={`lost_${doing.id}`} w={30} h={30} />}
            <p className="min-w-0 flex-1 text-xs text-amber-100">For {doing.name}: {walkTodo(state, doing)}</p>
            <TodoButtons state={state} ask={doing} act={act} />
          </div>
        )}
      </section>
    </div>
  );
}

export function WalkCard({ state, analysis, act }: { state: GameState; analysis: Analysis; act: WalkDo }) {
  const k = walkAskOf(state)!;
  return (
    <SmallCard icon="🚶" title={`${k.name} is counting on you`} foot={<TodoButtons state={state} ask={k} act={act} />}>
      <span className="flex items-center gap-2">
        {k.kind === "lost" && <SpriteThumb id={`lost_${k.id}`} w={36} h={36} />}
        <span><Mark e="🎯" /> {walkTodo(state, k)}. Worth {walkPay(analysis)} coins and +1 mood.</span>
      </span>
    </SmallCard>
  );
}
