"use client";

import { FINE_NAMES, FINE_TAX, FINEST, WANTS, WANT_IDS, fineOf, hasWant, wantShow, type AdviceFix, type Building, type GameState } from "@/game";
import { fmtTime } from "./ui";

const more = (k: number) => Math.round((FINE_TAX[k] - 1) * 100);

/** How fine a home has grown, and what its next step waits for (game/homes.ts). */
export function HomeView({ state, building, now, onShow }: { state: GameState; building: Building; now: number; onShow: (f: AdviceFix) => void }) {
  const fine = fineOf(building), { grow } = building;
  const step = Math.min(FINEST, fine + 1), rows = WANT_IDS.filter((w) => WANTS[w].step <= step).map((w) => ({ w, ok: hasWant(state, building, w) }));
  const missing = rows.filter((r) => !r.ok), met = rows.length - missing.length;
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-stone-100">{FINE_NAMES[fine]} home</span>
        <span className="flex gap-1" aria-label={`Step ${fine} of ${FINEST}`}>
          {[1, 2, 3].map((k) => <i key={k} className={`h-2 w-5 rounded-full ${k <= fine ? "bg-amber-300" : "bg-veil/15"}`} />)}
        </span>
      </div>
      <p className="mt-1 text-xs text-stone-300">
        {grow ? `${grow.to > fine ? `Growing ${FINE_NAMES[grow.to].toLowerCase()}` : `Slipping back to ${FINE_NAMES[grow.to].toLowerCase()}`}: ${fmtTime(Math.max(0, grow.at - now) / 1000)} left.`
          : fine === FINEST ? "As fine as a home can be." : `It grows ${FINE_NAMES[step].toLowerCase()} by itself when it has all of this nearby.`}
        {" "}{fine > 0 && `It pays ${more(fine)}% more tax than a plain one.`} {fine < FINEST && !(grow && grow.to < fine) && `${FINE_NAMES[step]} homes pay ${more(step)}% more.`}
      </p>
      {missing.length === 0 ? <p className="mt-2 text-xs text-emerald-300">It has everything it wants.</p> : (
        <ul className="mt-2 space-y-1.5">
          {met > 0 && <li className="text-xs text-emerald-300">Has {rows.filter((r) => r.ok).map((r) => WANTS[r.w].label.toLowerCase()).join(", ")}.</li>}
          {missing.map(({ w }) => {
            const show = wantShow(state, building, w);
            return (
              <li key={w} className="flex items-center justify-between gap-2 rounded-lg bg-veil/5 px-2 py-1.5">
                <span><b className="block text-xs font-semibold text-amber-200">Wants {WANTS[w].label.toLowerCase()}</b><span className="text-xs text-stone-300">{WANTS[w].fix}</span></span>
                {show && <button onClick={() => onShow(show)} className="shrink-0 rounded-lg btn-gold px-2.5 py-1.5 text-xs font-medium text-amber-100">Show me</button>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
