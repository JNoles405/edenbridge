"use client";

import { onTheWay } from "@/render/errands";
import { clockOf, dayIndex, dayPhase, dayPlan, dayfolkOf, stopAt, BUILDINGS, contentmentOf, personOf, thoughtOf, THANKS, courtWord, WISH_MOOD, thankful, wishCoins, wishMet, wishOf, wishText, wishesOf, type GoalShow, type Analysis, type GameState, type Who } from "@/game";
import { Mark, Rich } from "./glyph";
import { PANEL } from "./ui";

/** Someone you tapped on the map: who they are, where they live and work, and what is on their mind. */
export function PersonCard({ state, analysis, who, now, onPromise, onKeep, onGo, onWalk, onAccuse, onShow, onClose }: {
  state: GameState; analysis: Analysis; who: Who; now: number;
  onPromise: () => void; onKeep: (key: number) => void; onGo: (f: GoalShow) => void; onWalk: () => void; onAccuse: (road: number) => void; onShow: (building: number) => void; onClose: () => void;
}) {
  const p = personOf(state, analysis, who, now);
  if (!p) return null;
  const folk = dayfolkOf(state, analysis, who, now), plan = folk && !p.spy ? dayPlan(state, folk, dayIndex(now)) : [], on = stopAt(plan, dayPhase(now));
  const wish = p.spy ? null : wishOf(state, analysis, who, now), glad = folk && !p.spy ? thankful(state, folk.key) : null;
  const word = folk && !p.spy && !p.lodger ? courtWord(state, folk.key, `${p.name} ${p.surname}`) : null;
  const held = !!wish && wishesOf(state).held.some((x) => x.key === wish.key), met = held && wishMet(state, analysis, wish) !== null, words = wish && wishText(state, wish);
  const awayNow = "at" in who && onTheWay(who.at, who.i);
  const mood = contentmentOf(state), face = p.work?.strike ? "😠" : mood >= 75 ? "😊" : mood >= 45 ? "🙂" : "😟";
  const link = "text-right text-amber-200 underline decoration-amber-200/40 underline-offset-2 hover:decoration-amber-200";
  return (
    <aside className={`${PANEL} ml-auto`} aria-label={`${p.name} ${p.surname}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-xl text-amber-100 sm:text-2xl"><Rich>{face}</Rich> {p.name}{p.lodger ? "" : ` ${p.surname}`}</h2>
          <p className="text-xs text-stone-400">{p.job}, {p.age}</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <p className="mt-2 rounded-xl tile px-3 py-2 text-sm italic text-stone-100">“{thoughtOf(state, analysis, p, now)}”</p>
      {glad && <p className="mt-2 flex gap-2 rounded-xl border border-amber-300/40 bg-amber-300/10 px-3 py-2 text-sm text-stone-100"><Mark e="💛" /> <span>“{THANKS[glad.kind]}”</span></p>}
      {word && <p className={`mt-2 flex gap-2 rounded-xl border px-3 py-2 text-sm text-stone-100 ${word.sour ? "border-rose-400/40 bg-rose-400/10" : "border-amber-300/40 bg-amber-300/10"}`}><Mark e="⚖️" /> <span>“{word.text}”</span></p>}
      {wish && words && (
        <section className="mt-2 rounded-xl border border-amber-300/40 bg-amber-300/10 px-3 py-2">
          <h3 className="flex items-center gap-1.5 text-xs sect"><Mark e="💛" /> {held ? "You promised" : "A small wish"}</h3>
          <p className="mt-1 text-sm text-stone-100">“{words.says}”</p>
          <p className="mt-1 text-xs text-stone-300">{met ? "It has come true!" : `${words.task}.`}</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="min-w-0 flex-1 text-xs text-stone-400">{wishCoins(analysis)} coins, +{WISH_MOOD} mood</span>
            {!held ? <button onClick={onPromise} className="shrink-0 rounded-lg btn-main px-3 py-1.5 text-xs font-semibold">Promise it</button>
              : met ? <button onClick={() => onKeep(wish.key)} className="shrink-0 rounded-lg btn-main px-3 py-1.5 text-xs font-semibold">Tell them</button>
                : words.show && <button onClick={() => onGo(words.show!)} className="shrink-0 rounded-lg btn-main px-3 py-1.5 text-xs font-semibold">{words.label}</button>}
          </div>
        </section>
      )}
      <div className="mt-2 space-y-1 text-sm">
        <div className="flex justify-between gap-2"><span className="text-stone-400">Home</span>
          {p.home ? <button className={link} onClick={() => onShow(p.home!.id)}>{p.lodger ? `Lodges with the ${p.surname}s` : `The ${p.surname}s’ ${BUILDINGS[p.home.type].name.toLowerCase()}`}</button> : <span>None yet</span>}</div>
        {p.work && <div className="flex justify-between gap-2"><span className="text-stone-400">Work</span><button className={link} onClick={() => onShow(p.work!.id)}>{BUILDINGS[p.work.type].name}</button></div>}
      </div>
      {plan.length > 1 && (
        <section className="mt-3">
          <h3 className="text-xs sect">Today</h3>
          <ul className="mt-1 text-xs">
            {plan.map((x) => (
              <li key={x.at} aria-current={x === on || undefined} className={`flex gap-2 rounded px-1.5 py-1 ${x === on ? "bg-amber-400/15 text-amber-100" : "text-stone-300"}`}>
                <span className="w-10 shrink-0 text-right tabular-nums text-stone-400">{clockOf(x.at)}</span>
                <button className="min-w-0 flex-1 text-left hover:underline" onClick={() => onShow(x.to.id)}>{x.text}{x === on && awayNow ? " (on the way)" : ""}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <button onClick={onWalk} className="mt-3 w-full rounded-xl btn-main py-2 text-sm font-semibold">Walk with them</button>
      {state.lord?.stage === "spy" && "road" in who && (
        <button onClick={() => onAccuse(who.road)} className="mt-2 w-full rounded-xl bg-rose-500/20 py-2 text-sm font-medium text-rose-100 hover:bg-rose-500/30"><Rich>🦅 “You are the spy!”</Rich></button>
      )}
    </aside>
  );
}
