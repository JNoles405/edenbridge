"use client";

// The day at a glance: everything that starts afresh each day, what is left of
// it, and a button to each (game/day.ts).

import { dayLeft, dayList, nextDayIn, type Analysis, type DayItem, type DayShow, type GameState } from "@/game";
import { Mark } from "./glyph";
import { todayRecord } from "./scenarios";
import { SmallCard } from "./questlog";
import { dayOf } from "@/game";

/** The town of the day is one for everybody, and kept in the browser rather than in the town. */
const played = (now: number) => (todayRecord()?.day ?? -1) >= dayOf(now);
export const dayListOf = (state: GameState, analysis: Analysis, now: number): DayItem[] => dayList(state, analysis, now, played(now));

const Pips = ({ left, of }: { left: number; of: number }) => (
  <span role="img" aria-label={`${left} of ${of} left`} className="flex gap-1">{Array.from({ length: of }, (_, i) => <span key={i} className={`size-2 rounded-full border border-amber-300/60 ${i < left ? "bg-amber-300" : ""}`} />)}</span>
);

export function TodayList({ state, analysis, now, onGo }: { state: GameState; analysis: Analysis; now: number; onGo: (s: DayShow) => void }) {
  const list = dayListOf(state, analysis, now), n = dayLeft(list);
  if (!list.length) return <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">{state.challenge ? "Nothing here waits for a new day. The clock is running." : "Things to do each day come in as the town grows."}</p>;
  return (
    <>
      <p className="mt-3 text-xs text-stone-300">{n ? `${n} ${n === 1 ? "thing" : "things"} left. ` : "All done for today. "}A new day starts <span className="tabular-nums">{nextDayIn(now, state)}</span>.</p>
      <ul className="mt-2 space-y-1.5">
        {list.map((x) => (
          <li key={x.id} className={`flex items-center gap-2 rounded-xl tile p-2 ${x.left ? "" : "opacity-55"}`}>
            <span aria-hidden className="grid w-6 shrink-0 place-items-center"><Mark e={x.icon} size={20} /></span>
            <span className="min-w-0 flex-1"><b className="block truncate text-sm font-medium text-stone-100">{x.title}</b><span className="block text-xs leading-tight text-stone-400">{x.left ? x.note : "Done"}</span>{x.of > 1 && x.left > 0 && <span className="mt-1 block"><Pips left={x.left} of={x.of} /></span>}</span>
            {x.left > 0 && <button onClick={() => onGo(x.show)} className="min-h-9 shrink-0 rounded-lg btn-gold px-2.5 text-xs">{x.go}</button>}
          </li>
        ))}
      </ul>
    </>
  );
}

export function TodayCard({ state, analysis, now, onOpen }: { state: GameState; analysis: Analysis; now: number; onOpen: () => void }) {
  const left = dayListOf(state, analysis, now).filter((x) => x.left > 0);
  if (!left.length) return null;
  return (
    <SmallCard icon="📅" title={`Left to do today: ${left.length}`} foot={<button onClick={onOpen} className="min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">See the list</button>}>
      {left.slice(0, 3).map((x) => x.title).join(", ")}{left.length > 3 ? ` and ${left.length - 3} more` : ""}. A new day starts {nextDayIn(now, state)}.
    </SmallCard>
  );
}
