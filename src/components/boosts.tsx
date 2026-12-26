"use client";

// Hourglasses and power-ups (game/boosts.ts): the row under a timer that
// spends one there and then, and the page that shows all five, what each does
// and how to earn it.

import { BELL_LABEL, BOOSTS, BOOST_MAX, BOOST_ORDER, BUILDINGS, GLASS_MS, GLASS_ORDER, TECHS, bestGlass, boostBlocker, boostCount, waitsOf, type BoostId, type GameState, type Glass, type GoalShow, type TechId } from "@/game";
import { Rich } from "./glyph";
import { SpriteThumb } from "./thumb";
import { PANEL, fmtTime } from "./ui";

export type Hurry = (glass: Glass, at: { building?: number; tech?: TechId }) => void;
export const boostPic = (id: BoostId) => `boost_${id}`;
const minutes = (g: Glass) => (GLASS_MS[g] >= 3_600_000 ? "1 hour" : `${GLASS_MS[g] / 60_000} min`);

/** The glasses a player can spend on the wait above it. */
export function HurryRow({ state, left, at, onHurry, onBoosts }: {
  state: GameState; /** What is left of it, in ms. */ left: number; at: { building?: number; tech?: TechId }; onHurry: Hurry; onBoosts: () => void;
}) {
  if (state.challenge || left <= 5000) return null;
  const own = GLASS_ORDER.filter((g) => boostCount(state, g) > 0), best = bestGlass(state, left);
  if (!own.length) return <button onClick={onBoosts} className="mt-2 w-full rounded-lg tile px-2 py-1.5 text-left text-xs text-stone-300 hover:bg-veil/10">No hourglasses left to speed this up. <span className="text-sky-300 underline">How to earn them</span></button>;
  return (
    <div className="mt-2">
      <div className="mb-1 flex items-center justify-between text-[11px] text-stone-400"><span>Speed it up</span><button onClick={onBoosts} className="text-sky-300 underline hover:text-white">All power-ups</button></div>
      <div className="grid grid-cols-3 gap-1.5">
        {own.map((g) => {
          const ends = GLASS_MS[g] >= left;
          return (
            <button key={g} onClick={() => onHurry(g, at)} title={`Use a ${BOOSTS[g].name}: ${BOOSTS[g].text}`}
              className={`flex min-h-11 items-center justify-center gap-1 rounded-lg px-1 py-1 text-xs leading-tight ${g === best ? "btn-main font-semibold" : "btn-plain"}`}>
              <SpriteThumb id={boostPic(g)} w={20} h={26} />
              <span className="text-left">{ends ? "Finish" : `−${minutes(g)}`}<span className="block text-[10px] font-normal opacity-80">{boostCount(state, g)} left</span></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const SHOW: Record<BoostId, { label: string; show: GoalShow }> = {
  small: { label: "Things to do", show: { panel: "notices" } },
  silver: { label: "Orders board", show: { panel: "orders" } },
  gold: { label: "Town Hall", show: { select: "townhall" } },
  horn: { label: "Town Hall", show: { select: "townhall" } },
  bell: { label: "Daily gift", show: { panel: "notices" } },
};

/** All five, how many there are, and what each is good for just now. */
export function BoostsPanel({ state, now, onHurry, onHorn, onBell, onShow, onClose }: {
  state: GameState; now: number; onHurry: Hurry; onHorn: () => void; onBell: () => void; onShow: (s: GoalShow) => void; onClose: () => void;
}) {
  const waits = waitsOf(state, now), ringing = state.modifiers?.find((m) => m.label === BELL_LABEL && m.until > now);
  const nameOf = (w: (typeof waits)[number]) => {
    if (w.tech) return TECHS[w.tech].name;
    const b = state.buildings.find((x) => x.id === w.building)!;
    return `${BUILDINGS[b.type].name}, to level ${b.construction!.toLevel}`;
  };
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Power-ups</h2>
          <p className="text-xs text-stone-400">Earned by playing. They keep until you use them.</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      <h3 className="mt-2 text-sm font-semibold text-amber-100"><Rich>⏳ Under way now</Rich></h3>
      {waits.length ? (
        <ul className="mt-1 space-y-1.5">
          {waits.slice(0, 6).map((w) => (
            <li key={w.tech ?? w.building} className="rounded-xl tile p-2 text-xs">
              <div className="flex justify-between gap-2 text-stone-100"><span className="truncate">{nameOf(w)}</span><span className="tabular-nums text-amber-200">{fmtTime(w.left / 1000)}</span></div>
              {w.left > 5000 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {GLASS_ORDER.filter((g) => boostCount(state, g) > 0).map((g) => (
                    <button key={g} onClick={() => onHurry(g, w)} className={`min-h-8 flex-1 rounded-lg px-2 py-1 ${g === bestGlass(state, w.left) ? "btn-main font-semibold" : "btn-plain"}`}>{GLASS_MS[g] >= w.left ? "Finish" : `−${minutes(g)}`}</button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-xs text-stone-400">Nothing is being built or studied. Start something, and you can hurry it here or from its own card.</p>}
      <h3 className="mt-3 text-sm font-semibold text-amber-100">What you have</h3>
      <ul className="mt-1 space-y-1.5">
        {BOOST_ORDER.map((id) => {
          const n = boostCount(state, id), why = boostBlocker(state, id, now);
          return (
            <li key={id} className="flex gap-2.5 rounded-xl tile p-2 text-xs">
              <span className={`shrink-0 ${n ? "" : "opacity-45 grayscale"}`}><SpriteThumb id={boostPic(id)} w={42} h={50} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><b className="text-sm text-stone-100 first-letter:uppercase">{BOOSTS[id].name}</b><span className="tabular-nums text-amber-200">{n >= BOOST_MAX ? `${n}, full` : `×${n}`}</span></div>
                <p className="text-stone-300">{BOOSTS[id].text}</p>
                {n > 0 && (id === "horn" || id === "bell") ? (
                  <button onClick={id === "horn" ? onHorn : onBell} disabled={!!why} className="mt-1.5 min-h-9 w-full rounded-lg btn-main px-2 py-1 font-semibold disabled:cursor-not-allowed">
                    {id === "bell" && ringing ? `Ringing: ${fmtTime((ringing.until - now) / 1000)} left` : why ?? (id === "horn" ? "Blow it" : "Ring it")}
                  </button>
                ) : null}
                <p className="mt-1 text-[11px] text-stone-400">{BOOSTS[id].earn} <button onClick={() => onShow(SHOW[id].show)} className="text-sky-300 underline hover:text-white">{SHOW[id].label}</button></p>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

/** What was just earned, with its picture. */
export function BoostGain({ got }: { got: [BoostId, number][] }) {
  return (
    <div role="status" className="pointer-events-none absolute left-1/2 top-24 z-40 flex w-max max-w-[94vw] -translate-x-1/2 gap-3 rounded-2xl card px-3 py-1.5 text-xs font-semibold text-amber-100 shadow-xl sm:top-32">
      {got.map(([id, n]) => <span key={id} className="flex items-center gap-1.5"><SpriteThumb id={boostPic(id)} w={22} h={28} />+{n} {n > 1 ? BOOSTS[id].many : BOOSTS[id].name}</span>)}
    </div>
  );
}
