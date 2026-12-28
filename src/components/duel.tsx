"use client";

// Dice against other players (game/duel.ts): the tables you sit at, and the one
// in front of you. Each has their turn when they are in the town.

import { useCallback, useEffect, useState } from "react";
import { DUEL_REST_MS, DUEL_TABLES, HABITS, duelPrize, type DuelRound, type DuelView, type GameState } from "@/game";
import type { DiceScene } from "@/render/dice";
import { SpritePic } from "./board";
import { call, type Reply } from "./call";
import { Bid, SayPanel, Table } from "./dice";
import { Rich } from "./glyph";
import { fmt, fmtTime } from "./ui";

interface Seated { id: number; other: string | null; name: string | null; at: number; view: DuelView | null; left: boolean }
interface Asked { id: number; name: string }
/** How often to look: at the table in front of us, and round the room. */
const AT_TABLE_MS = 4000, ROUND_MS = 12_000;
const keyOf = (o: string | null) => [...(o ?? "x")].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
const Yes = "min-h-9 shrink-0 rounded-lg btn-main px-3 text-xs font-semibold disabled:opacity-50", Plain = "min-h-9 shrink-0 rounded-lg btn-plain px-2.5 text-xs disabled:opacity-50";

export function DuelPane({ state, townhall, flash, onPrize, onNote }: { state: GameState; townhall: number; flash: (t: string, good?: boolean) => void; /** A finished game's prize. */ onPrize: (won: boolean) => void; onNote: (n: "bid" | "lift") => void }) {
  const [tables, setTables] = useState<Seated[] | null>(null), [asking, setAsking] = useState<Asked[]>([]), [open, setOpen] = useState<Asked[]>([]), [towns, setTowns] = useState<{ owner: string; name: string }[] | null>(null);
  const [at, setAt] = useState<number | null>(null), [seen, setSeen] = useState<Record<number, number>>({}), [busy, setBusy] = useState(false), [why, setWhy] = useState<string | null>(null), [habit, setHabit] = useState(-1), [clock, setClock] = useState(0);
  const take = useCallback((r: Reply) => {
    if (!r.ok) { setWhy(r.error); setTables((t) => t ?? []); return false; }
    setWhy(null); setTables(r.tables as Seated[]); setAsking(r.asking as Asked[]); setOpen(r.open as Asked[]); setClock(Date.now());
    return true;
  }, []);
  useEffect(() => {
    const look = () => { if (document.visibilityState === "visible") void call({ action: "duels" }).then(take); };
    const first = setTimeout(look, 0), id = setInterval(look, at === null ? ROUND_MS : AT_TABLE_MS);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [take, at]);
  const act = async (body: Record<string, unknown>) => {
    if (busy) return null;
    setBusy(true);
    const r = await call(body);
    setBusy(false);
    if (!r.ok) { flash(r.error); void call({ action: "duels" }).then(take); return null; }
    take(r);
    return r;
  };
  const table = tables?.find((t) => t.id === at), v = table?.view, them = table?.name ?? "They";
  // A round that ended is looked at before the next one.
  const shown: DuelRound | null = v?.last && (seen[table!.id] ?? 0) < v.round ? v.last : null;
  const scene: DiceScene | null = table && v ? {
    foes: [{ key: keyOf(table.other), name: them, surname: "" }],
    cups: shown ? shown.cups : [v.mine, Array<number>(v.theirs).fill(1)], said: shown ? shown.said : v.said, ...(shown ? { end: shown.end } : v.over ? { over: v.over.won ? "won" as const : "lost" as const } : {}),
  } : null;
  const prize = async (id: number) => { const r = await act({ action: "duelPrize", id }); if (r?.ok) { onPrize(r.won === true); setAt(null); } };

  if (table && v && scene) return (
    <div className="min-h-0 overflow-y-auto md:grid md:grid-cols-[1fr_20rem] md:gap-3 md:pr-3">
      <div className="px-3 pb-2"><Table game={scene} /></div>
      <div className="space-y-2 px-3 pb-3 text-sm md:px-0">
        <button onClick={() => setAt(null)} className={Plain}>‹ All tables</button>
        {!shown && v.over ? (
          <section className="rounded-xl tile p-3" aria-live="polite">
            <b className="font-display text-lg text-amber-100">{v.over.won ? "The last cup standing is yours" : "Your cup is empty"}</b>
            {v.over.left && <p className="text-xs text-stone-300">{v.over.won ? `${them} never came back.` : "You were away too long."}</p>}
            <button disabled={busy} onClick={() => void prize(table.id)} className="mt-3 min-h-11 w-full rounded-lg btn-main px-3 font-semibold disabled:opacity-50">Take <Rich>🪙</Rich> {fmt(duelPrize(townhall, v.over.won))}</button>
          </section>
        ) : (
          <>
            <section className="rounded-xl tile p-2.5 text-xs" aria-live="polite">
              {scene.said.length === 0 && <p className="text-stone-300">{v.myTurn ? "You begin." : `${them} begins.`} {v.mine.length + v.theirs} dice on the table.</p>}
              <ul className="space-y-1.5">{scene.said.slice(-4).map((b, i) => (
                <li key={`${v.round}-${i}`}><span className="text-stone-100">{b.who ? `${them} says` : "You say"} <Bid b={b} /></span>
                  {b.habit !== undefined && <span className="block text-stone-300">{b.who ? `${them} ${HABITS[b.habit]}.` : `(${HABITS[b.habit]})`}</span>}</li>
              ))}</ul>
            </section>
            {shown ? (
              <section className="rounded-xl border border-amber-300/40 bg-amber-300/10 p-3">
                <p>{shown.end.caller ? `${them} does not believe you.` : `You do not believe ${them}.`} There {shown.end.there === 1 ? "is" : "are"} <Bid b={{ count: shown.end.there, face: shown.end.bid.face }} />.</p>
                <p className="mt-1 font-semibold text-amber-100">{shown.end.loser ? `${them} loses a die.` : "You lose a die."}</p>
                <button onClick={() => setSeen((s) => ({ ...s, [table.id]: v.round }))} className="mt-2 min-h-11 w-full rounded-lg btn-main px-3 font-semibold">{v.over ? "Finish" : "Next round"}</button>
              </section>
            ) : v.myTurn ? (
              <SayPanel key={`${table.id}-${v.round}-${v.said.length}`} mine={v.mine} all={v.mine.length + v.theirs} was={v.said.at(-1)} doubt={them} busy={busy}
                onBid={(count, face) => { onNote("bid"); void act({ action: "duelBid", id: table.id, count, face, ...(habit >= 0 ? { habit } : {}) }); }}
                onCall={() => { onNote("lift"); void act({ action: "duelCall", id: table.id }); }}>
                <label className="flex items-center gap-2 text-xs text-stone-300">As you say it
                  <select value={habit} onChange={(e) => setHabit(Number(e.target.value))} className="min-h-9 min-w-0 flex-1 rounded-lg border border-veil/15 bg-stone-900 px-2 text-stone-100"><option value={-1}>keep a straight face</option>{HABITS.map((h, i) => <option key={h} value={i}>{h}</option>)}</select>
                </label>
              </SayPanel>
            ) : (
              <section className="rounded-xl tile p-3 text-stone-300">
                <p>{them} is thinking. You need not wait here: you will hear when it is your turn.</p>
                {table.left ? <button disabled={busy} onClick={() => void act({ action: "duelTake", id: table.id })} className="mt-2 min-h-11 w-full rounded-lg btn-main px-3 font-semibold">They are not coming: take the game</button>
                  : <p className="mt-1 text-xs text-stone-400">If they stay away, the game is yours in {fmtTime(Math.max(0, table.at + DUEL_REST_MS - clock) / 1000)}.</p>}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );

  const note = (t: Seated) => (!t.view ? (t.other ? "Asked: they have not sat down yet" : "An empty chair for anybody") : t.view.over ? (t.view.over.won ? "You won. Your prize waits" : "They won. Something for you too") : t.view.myTurn ? "Your turn" : t.left ? "They stayed away: the game is yours" : "Their turn");
  return (
    <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-sm">
      {why && <p className="rounded-xl tile p-3 text-stone-300">{why === "Sign in first" ? "Sign in to play against other players (Settings, Account)." : why}</p>}
      {tables === null && <p className="py-6 text-center text-stone-400">Looking round the room…</p>}
      {asking.map((a) => (
        <div key={a.id} className="flex items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-300/10 p-2.5"><p className="min-w-0 flex-1"><b className="text-amber-100">{a.name}</b> asks you to a game</p>
          <button disabled={busy} onClick={() => void act({ action: "duelDrop", id: a.id })} className={Plain}>No</button><button disabled={busy} onClick={() => void act({ action: "duelJoin", id: a.id }).then((r) => r && setAt(a.id))} className={Yes}>Sit down</button></div>
      ))}
      {tables?.map((t) => (
        <div key={t.id} className="flex items-center gap-2 rounded-xl tile p-2.5">
          <SpritePic name="dice_cup" size={34} />
          <span className="min-w-0 flex-1"><b className="block truncate text-stone-100">{t.name ?? "Anybody"}</b><span className={`text-xs ${t.view && (t.view.over || t.view.myTurn) ? "font-semibold text-amber-200" : "text-stone-400"}`}>{note(t)}</span></span>
          {t.view ? <button onClick={() => setAt(t.id)} className={t.view.myTurn || t.view.over || t.left ? Yes : Plain}>Open</button> : <button disabled={busy} onClick={() => void act({ action: "duelDrop", id: t.id })} className={Plain}>Clear</button>}
        </div>
      ))}
      {open.length > 0 && <h3 className="pt-1 font-semibold text-amber-100">An empty chair</h3>}
      {open.map((a) => (
        <div key={a.id} className="flex items-center gap-2 rounded-xl tile p-2.5"><p className="min-w-0 flex-1 truncate">{a.name} is waiting for somebody</p><button disabled={busy} onClick={() => void act({ action: "duelJoin", id: a.id }).then((r) => r && setAt(a.id))} className={Yes}>Sit down</button></div>
      ))}
      {tables && !why && tables.filter((t) => !t.view?.over).length < DUEL_TABLES && (
        <section className="rounded-xl tile p-3">
          <p className="text-xs text-stone-300">Two players, three dice each. Say something when it is your turn; it can be hours later. The winner takes <Rich>🪙</Rich> {fmt(duelPrize(townhall, true))}, the other {fmt(duelPrize(townhall, false))}.</p>
          {towns === null ? (
            <div className="mt-2 flex gap-2">
              <button disabled={busy} onClick={() => void act({ action: "duelAsk" }).then((r) => r && flash("A chair is free at your table", true))} className={`${Yes} min-h-11 flex-1`}>Play anybody</button>
              <button onClick={() => void call({ action: "towns" }).then((r) => setTowns(r.ok ? (r.towns as { owner: string; name: string }[]) : []))} className={`${Plain} min-h-11 flex-1`}>Ask a town…</button>
            </div>
          ) : (
            <div className="mt-2 max-h-52 space-y-1 overflow-y-auto">
              {towns.length === 0 && <p className="text-xs text-stone-400">No other towns yet.</p>}
              {towns.map((t) => <div key={t.owner} className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate">{t.name}</span><button disabled={busy} onClick={() => void act({ action: "duelAsk", owner: t.owner }).then((r) => { if (r) { setTowns(null); flash(`${t.name} has been asked`, true); } })} className={Plain}>Ask</button></div>)}
              <button onClick={() => setTowns(null)} className={Plain}>Back</button>
            </div>
          )}
        </section>
      )}
      {!!state.dice?.friends?.played && <p className="text-center text-xs text-stone-400">{state.dice.friends.played} played with others, {state.dice.friends.won} won</p>}
    </div>
  );
}
