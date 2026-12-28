"use client";

// Dice at the tavern (game/dice.ts): say how many, or say you do not believe it.

import { useEffect, useRef, useState } from "react";
import { DICE_A_DAY, HABITS, diceLeft, diceOf, dicePrize, higher, lastBid, nextDayIn, noted, type Analysis, type DiceBid, type GameState } from "@/game";
import { DICE_H, DICE_W, drawDice, type DiceScene } from "@/render/dice";
import { SpritePic } from "./board";
import { DuelPane } from "./duel";
import { Mark, Rich } from "./glyph";
import { fmt } from "./ui";

export function Table({ game }: { game: DiceScene }) {
  const ref = useRef<HTMLCanvasElement>(null), now = useRef(game), [ready, setReady] = useState(false);
  useEffect(() => { now.current = game; });
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0, shown = false, up = 0;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 33) return;
      const dt = Math.min(100, t - last);
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / DICE_W, w = Math.round(DICE_W * k), h = Math.round(DICE_H * k);
      if (!w) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      up = now.current.end ? (still ? 1 : Math.min(1, up + dt / 450)) : 0;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, DICE_W, DICE_H);
      ctx.imageSmoothingQuality = "high";
      if (drawDice(ctx, now.current, up, still ? 0 : t) && !shown) { shown = true; setReady(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="relative">
      <canvas ref={ref} role="img" aria-label="The dice table" className="mx-auto block w-full max-w-[calc(32dvh*1.59)] rounded-xl md:max-w-none" style={{ aspectRatio: `${DICE_W} / ${DICE_H}` }} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Finding the dice…</p>}
    </div>
  );
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
export const Bid = ({ b }: { b: Pick<DiceBid, "count" | "face"> }) => <span className="inline-flex items-center gap-1 whitespace-nowrap align-middle"><b className="text-amber-100">{WORDS[b.count]}</b><span className="sr-only"> of face {b.face}</span><SpritePic name={`die_${b.face}`} size={20} /></span>;

/** Your turn: how many of what, or that you do not believe it. The least that can be said on the face you hold most of, until you choose. */
export function SayPanel({ mine, all, was, doubt, busy = false, onBid, onCall, children }: { mine: number[]; all: number; was?: Pick<DiceBid, "count" | "face">; /** Whose word it is. */ doubt: string; busy?: boolean; onBid: (count: number, face: number) => void; onCall: () => void; children?: React.ReactNode }) {
  const [pick, setPick] = useState<{ count: number; face: number } | null>(null);
  const first = () => { const own = (f: number) => mine.filter((d) => d === f).length, f = [6, 5, 4, 3, 2, 1].sort((a, b) => own(b) - own(a))[0]; return { face: f, count: Math.min(all, was ? (f > was.face ? was.count : was.count + 1) : Math.max(1, own(f))) }; };
  const say = pick ?? first(), can = higher(was, say.count, say.face);
  const set = (count: number, face: number) => { if (count >= 1 && count <= all) setPick({ count: higher(was, count, face) ? count : Math.min(all, was!.count + (face > was!.face ? 0 : 1)), face }); };
  return (
    <section className="space-y-2 rounded-xl tile p-2.5">
      <div className="flex items-center justify-center gap-3">
        <button aria-label="Fewer" disabled={!higher(was, say.count - 1, say.face) || say.count <= 1} onClick={() => set(say.count - 1, say.face)} className="h-10 w-10 rounded-lg btn-plain text-lg disabled:opacity-40">−</button>
        <span className="w-12 text-center font-display text-3xl tabular-nums text-amber-100">{say.count}</span>
        <button aria-label="More" disabled={say.count >= all} onClick={() => set(say.count + 1, say.face)} className="h-10 w-10 rounded-lg btn-plain text-lg disabled:opacity-40">+</button>
      </div>
      <div className="grid grid-cols-6 gap-1">{[1, 2, 3, 4, 5, 6].map((f) => <button key={f} aria-label={`Face ${f}`} aria-pressed={say.face === f} onClick={() => set(say.count, f)} className={`grid min-h-11 place-items-center rounded-lg ${say.face === f ? "chosen" : "tile hover:bg-veil/10"}`}><SpritePic name={`die_${f}`} size={30} /></button>)}</div>
      {children}
      <button disabled={!can || busy} onClick={() => onBid(say.count, say.face)} className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg btn-main px-3 font-semibold disabled:opacity-50">Say {WORDS[say.count]} <SpritePic name={`die_${say.face}`} size={22} /></button>
      {was && <button disabled={busy} onClick={onCall} className="min-h-11 w-full rounded-lg btn-plain px-3 font-semibold">I don’t believe {doubt}</button>}
      <p className="text-[11px] text-stone-400">{all} dice are left in all, and you hold {mine.length}. {was && "Say more dice, or as many of a higher face."}</p>
    </section>
  );
}

/** What the notebook says of a habit. */
function Note({ state, who, habit }: { state: GameState; who: number; habit: number | undefined }) {
  const n = noted(state, who, habit);
  if (!n) return <span className="text-stone-500">Not in your notes yet</span>;
  return <span className={n.none / n.seen > 0.6 ? "text-rose-300" : n.none / n.seen < 0.35 ? "text-emerald-300" : "text-stone-400"}>had none {n.none} of {n.seen} times</span>;
}

export function DiceView({ waiting, flash, onPrize, onNote, state, analysis, now, onSit, onBid, onCall, onShake, onClose }: { /** Tables where another player waits for us. */ waiting: number; flash: (t: string, good?: boolean) => void; onPrize: (won: boolean) => void; onNote: (n: "bid" | "lift") => void; state: GameState; analysis: Analysis; now: number; onSit: () => void; onBid: (count: number, face: number) => void; onCall: () => void; onShake: () => void; onClose: () => void }) {
  const k = diceOf(state), g = k.live, left = diceLeft(state, now), th = analysis.townhallLevel, [notes, setNotes] = useState(false), [others, setOthers] = useState(waiting > 0);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  const all = g ? g.cups.reduce((n, c) => n + c.length, 0) : 0, was = g && lastBid(g), name = (i: number) => (i ? g!.foes[i - 1].name : "You");

  return (
    <div role="dialog" aria-modal="true" aria-label="Dice at the tavern" className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div className="relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden frame text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="min-w-0 flex-1"><h2 className="truncate font-display text-xl leading-tight text-amber-100">Dice at the tavern</h2>
            <p className="text-xs text-stone-300">{others ? "Each has a turn when they look in" : left > 0 ? `${left} of ${DICE_A_DAY} games for money left today` : `For fun now: money again ${nextDayIn(now, state)}`}{!others && k.played > 0 && ` · won ${k.won}`}</p></div>
          {g && !others && <button onClick={() => setNotes((v) => !v)} aria-pressed={notes} className={`min-h-9 rounded-lg px-2.5 text-xs ${notes ? "btn-main" : "btn-plain"}`}>Notes</button>}
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
        </div>
        <div className="flex gap-1.5 px-3 pb-2 text-sm" role="tablist">{[false, true].map((o) => (
          <button key={String(o)} role="tab" aria-selected={others === o} onClick={() => setOthers(o)} className={`min-h-9 flex-1 rounded-lg px-2 font-semibold ${others === o ? "btn-main" : "btn-plain"}`}>{o ? `Other players${waiting && !others ? ` (${waiting})` : ""}` : "The regulars"}</button>
        ))}</div>
        {others ? <DuelPane state={state} townhall={th} flash={flash} onPrize={onPrize} onNote={onNote} /> : <div className="min-h-0 overflow-y-auto md:grid md:grid-cols-[1fr_20rem] md:gap-3 md:pr-3">
          <div className="px-3 pb-2">{g ? <Table game={g} /> : <div className="flex justify-center py-6"><SpritePic name="dice_cup" size={130} /></div>}</div>
          <div className="space-y-2 px-3 pb-3 text-sm md:px-0">
            {notes && g ? (
              g.foes.map((f) => (
                <section key={f.key} className="rounded-xl tile p-2.5 text-xs">
                  <b className="text-sm text-amber-100">{f.name} {f.surname}</b>
                  <ul className="mt-1 space-y-0.5">{Object.keys(k.notes[f.key] ?? {}).length === 0 && <li className="text-stone-400">Nothing yet. When the cups go up, what they did is written down here.</li>}
                    {Object.keys(k.notes[f.key] ?? {}).map(Number).map((h) => <li key={h} className="flex justify-between gap-2"><span className="first-letter:uppercase">{HABITS[h]}</span><Note state={state} who={f.key} habit={h} /></li>)}</ul>
                </section>
              ))
            ) : !g || g.over ? (
              <section className="rounded-xl tile p-3" aria-live="polite">
                {g?.over && <p className="mb-2"><b className="font-display text-lg text-amber-100">{g.over === "won" ? "The last cup standing is yours" : "Your cup is empty"}</b><br />{g.free ? "That one was for the pleasure of it." : <><Rich>🪙</Rich> +{fmt(dicePrize(th, g.over === "won"))}{g.over === "won" && ", +1 mood"}</>}</p>}
                {!g && <ul className="list-disc space-y-1 pl-4 text-xs text-stone-300 marker:text-amber-300/70">
                  <li>Three dice each, under cups. You see only yours.</li>
                  <li>Say how many of one face there are under all the cups together. The next one must say more dice, or as many of a higher face.</li>
                  <li>Or say you do not believe it. Up go the cups, and whoever was wrong loses a die.</li>
                  <li>Watch them as they speak. Everybody has a habit for when they have none of what they name. Your notes keep count.</li>
                </ul>}
                <button onClick={onSit} className="mt-3 min-h-11 w-full rounded-lg btn-main px-3 font-semibold">{g ? "Another game" : "Sit down"}</button>
                {left > 0 && <p className="mt-1 text-center text-xs text-stone-400">Win <Rich>🪙</Rich> {fmt(dicePrize(th, true))}. It costs nothing to lose.</p>}
              </section>
            ) : (
              <>
                <section className="rounded-xl tile p-2.5 text-xs" aria-live="polite">
                  {g.said.length === 0 && <p className="text-stone-300">You begin. {all} dice on the table.</p>}
                  <ul className="space-y-1.5">
                    {g.said.slice(-4).map((b, i) => (
                      <li key={`${g.round}-${g.said.length}-${i}`}><span className="text-stone-100">{name(b.who)} {b.who ? "says" : "say"} <Bid b={b} /></span>
                        {b.habit !== undefined && <span className="block text-stone-300">{g.foes[b.who - 1].name} {HABITS[b.habit]}. {!g.end && <Note state={state} who={g.foes[b.who - 1].key} habit={b.habit} />}</span>}</li>
                    ))}
                  </ul>
                </section>
                {g.end ? (
                  <section className="rounded-xl border border-amber-300/40 bg-amber-300/10 p-3">
                    <p>{g.end.caller ? `${name(g.end.caller)} does not believe ${g.end.bid.who ? name(g.end.bid.who) : "you"}.` : `You do not believe ${name(g.end.bid.who)}.`} There {g.end.there === 1 ? "is" : "are"} <Bid b={{ count: g.end.there, face: g.end.bid.face }} />.</p>
                    <p className="mt-1 font-semibold text-amber-100">{g.end.loser ? `${name(g.end.loser)} loses a die.` : "You lose a die."}</p>
                    <button onClick={onShake} className="mt-2 min-h-11 w-full rounded-lg btn-main px-3 font-semibold">{g.cups[g.end.loser].length === 1 && (!g.end.loser || g.cups.filter((c) => c.length).length === 2) ? "Finish" : "Shake again"}</button>
                  </section>
                ) : (
                  <SayPanel key={`${g.n}-${g.round}-${g.said.length}`} mine={g.cups[0]} all={all} was={was || undefined} doubt={was ? name(was.who) : ""} onBid={onBid} onCall={onCall} />
                )}
              </>
            )}
          </div>
        </div>}
      </div>
    </div>
  );
}

export function DiceCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const g = diceOf(state).live, on = g && !g.over;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🎲" /> Dice at the tavern</div>
      <div className="mt-1 flex items-center gap-2"><SpritePic name="dice_cup" size={44} /><p className="text-xs text-stone-300">{on ? `${g.foes[0].name} and ${g.foes[1].name} are waiting for you to say something.` : `The regulars have kept you a chair. ${diceLeft(state, now)} games for money left today.`}</p></div>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{on ? "Back to the table" : "Sit down"}</button>
    </div>
  );
}
