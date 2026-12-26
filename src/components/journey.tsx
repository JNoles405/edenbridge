"use client";

// The river journey (game/journey.ts): choosing a river, what to do at each
// place along it, and what comes home.

import {
  MARVELS, MARVEL_IDS, FIND_CHANCE, HULL, RIVERS, RIVER_END, RIVER_IDS, STOP, STOPS, marvelsFound, endChance, journeyAsks, journeyBlocker, journeyChoices, journeyCost, journeyLoad, stillThere,
  type MarvelId, type GameState, type JourneyRun, type RiverId,
} from "@/game";
import { Mark, Rich } from "./glyph";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { Cost, fmtTime } from "./ui";
import { DO, Goods } from "./ventures";

const ASKS = {
  choice: ["The river boat waits for you", "Open it"], end: ["The boat is at the end of the river", "Go ashore"],
  load: ["The boat is ready to come home", "Open it"], home: ["The river boat is home", "Meet it at the quay"],
} as const;
const placeName = (r: JourneyRun) => (r.step >= STOPS ? RIVERS[r.river].end : STOP[r.stops[r.step]].name);

export function JourneyCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const asks = journeyAsks(state, now), r = state.upriver?.run;
  const text = !r ? "Send it up one of three rivers. It waits for you at every place on the way, and brings home things nobody can build."
    : asks === "choice" ? `It is tied up at “${placeName(r)}”, and the crew wants to know what to do.`
    : asks === "home" ? (r.got ? "There is something on deck under a sheet, and a crowd on the quay." : "The crew is on the quay, with a story to tell.")
    : `${RIVERS[r.river].there}`;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-sky-200/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="⛵" /> {asks ? ASKS[asks][0] : "The river boat is ready"}</div>
      <p className="mt-1 text-xs text-stone-300">{text}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{asks ? ASKS[asks][1] : "Choose a river"}</button>
    </div>
  );
}

const Pips = ({ label, n, of, icon }: { label: string; n: number; of: number; icon: string }) => (
  <span className="flex items-center gap-1.5 text-xs text-stone-300" aria-label={`${label}: ${n} of ${of}`}>
    {label}<span className="flex gap-0.5" aria-hidden>{Array.from({ length: of }, (_, i) => <span key={i} className={i < n ? "text-amber-200" : "opacity-25 grayscale"}><Rich>{icon}</Rich></span>)}</span>
  </span>
);
const Tile = ({ id, has, size = 46 }: { id: MarvelId; has: boolean; size?: number }) => (
  <span title={has ? MARVELS[id].name : "Not found yet"} className={has ? "" : "opacity-25 brightness-0 invert"}><SpriteThumb id={`cur_${id}`} w={size} h={size} /></span>
);

/** The way so far: four places and the far end. */
function Way({ r, now }: { r: JourneyRun; now: number }) {
  const back = !!r.home;
  return (
    <ol className="mt-2 flex items-center gap-1" aria-label={back ? "On the way home" : `Place ${Math.min(r.step + 1, STOPS + 1)} of ${STOPS + 1}`}>
      {Array.from({ length: STOPS + 1 }, (_, i) => {
        const done = back || i < r.step, here = !back && i === r.step && now >= r.at;
        return <li key={i} className={`h-2 flex-1 rounded-full ${done ? "bg-amber-300/80" : here ? "bg-sky-300" : "bg-veil/15"}`} />;
      })}
    </ol>
  );
}

export function JourneySheet({ state, now, onStart, onChoose, onSearch, onLoad, onHome, onClose }: {
  state: GameState; now: number; onStart: (river: RiverId) => void; onChoose: (pick: number) => void; onSearch: () => void; onLoad: (pick: MarvelId | null) => void; onHome: () => void; onClose: () => void;
}) {
  const r = state.upriver?.run, found = marvelsFound(state), asks = journeyAsks(state, now);
  const head = (title: string, sub?: string) => (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1"><h2 className="font-display text-xl text-amber-100">{title}</h2>{sub && <p className="text-xs text-stone-400">{sub}</p>}</div>
      <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg btn-plain">✕</button>
    </div>
  );
  if (!r) {
    const cost = journeyCost(state);
    return (
      <Sheet label="The river boat" onClose={onClose}>
        {head("The river boat", `${found.length} of ${MARVEL_IDS.length} marvels brought home`)}
        <p className="mt-2 text-sm text-stone-300">Four places on the way, and something at the end. The boat takes about four hours from one to the next, then ties up and waits until you say what to do. What it brings home can stand in town as an ornament.</p>
        <div className="mt-2 flex items-center gap-2 text-xs text-stone-300">Supplies<Cost cost={cost} have={state.resources} size={18} /></div>
        <ul className="mt-3 space-y-2">
          {RIVER_IDS.map((id) => {
            const v = RIVERS[id], why = journeyBlocker(state, id, now), left = stillThere(state, id).length;
            return (
              <li key={id} className="rounded-xl tile p-3">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1"><b className="block text-amber-100">{v.name}</b><span className="text-xs text-stone-300">{v.text}</span></div>
                  <button disabled={!!why} onClick={() => onStart(id)} className="min-h-10 shrink-0 rounded-lg btn-main px-3 text-sm font-semibold disabled:opacity-40">Set out</button>
                </div>
                <div className="mt-2 flex items-center gap-2">{v.marvels.map((c) => <Tile key={c} id={c} has={found.includes(c)} />)}</div>
                <p className="mt-1 text-[11px] text-stone-400">{why ?? (left ? `${left} of ${v.marvels.length} still to find` : "All found. It still pays well.")}</p>
              </li>
            );
          })}
        </ul>
      </Sheet>
    );
  }
  const v = RIVERS[r.river], under = now < r.at, stop = STOP[r.stops[Math.min(r.step, STOPS - 1)]];
  const picture = under ? "boat" : r.home ? "boat" : r.step >= STOPS ? RIVER_END[r.river] : r.stops[r.step];
  const chance = endChance(state), left = stillThere(state, r.river).length, load = journeyLoad(state);
  const pick = "flex w-full items-center gap-3 rounded-xl border border-veil/10 tile px-3 py-2 text-left hover:border-amber-300/60 hover:bg-veil/10 disabled:opacity-40";
  return (
    <Sheet label={v.name} onClose={onClose}>
      {head(v.name, r.home ? "On the way home" : r.step >= STOPS ? v.end : `Place ${r.step + 1} of ${STOPS}, then ${v.end.toLowerCase()}`)}
      <Way r={r} now={now} />
      <div className="mt-2 flex justify-center rounded-xl bg-sky-300/10 py-2"><SpriteThumb id={`jrn_${picture}`} w={240} h={150} /></div>
      {r.told && !r.offer && <p className={`mt-2 rounded-lg px-3 py-2 text-sm ${r.well ? "bg-emerald-400/10 text-emerald-100" : "bg-rose-400/10 text-rose-100"}`}>{r.told}</p>}
      {!r.home && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <Pips label="Boat" n={r.hull} of={HULL} icon="❤️" />
          <Pips label="Signs" n={Math.min(r.signs, FIND_CHANCE.length - 1)} of={FIND_CHANCE.length - 1} icon="⭐" />
        </div>
      )}
      {!r.home && !r.offer && <p className="mt-1 text-xs text-stone-400">{left ? <>{found.length ? <>With these signs there is a <b className="text-stone-200">{Math.round(chance * 100)}%</b> chance of a marvel at the end.</> : "A first journey always finds a marvel. After that, the more signs, the better the chance."} {r.hull === 1 ? "One more knock and the boat turns back." : `${r.hull} more knocks and the boat turns back.`}</> : "All the marvels of this river are yours. The crew is here for the money."}</p>}
      {under ? (
        <p className="mt-3 rounded-xl tile px-3 py-2 text-sm text-stone-300"><Rich>⛵ </Rich>{r.home ? "Home" : r.step >= STOPS ? "At the end of the river" : "At the next place"} in <b className="tabular-nums text-amber-100">{fmtTime((r.at - now) / 1000)}</b>. {r.home ? "" : "It will wait there for you."}</p>
      ) : asks === "choice" ? (
        <div className="mt-3 space-y-2">
          <h3 className="font-display text-lg text-amber-100">{stop.name}</h3>
          <p className="text-sm text-stone-300">{stop.text}</p>
          {journeyChoices(state, now).map((c, i) => (
            <button key={c.label} disabled={!!c.why} onClick={() => onChoose(i)} className={pick}>
              <span className="min-w-0 flex-1"><b className="block text-sm text-amber-100">{c.label}</b><span className={`block text-xs ${/^\d+ hours? longer$/.test(c.gains) ? "text-stone-400" : "text-emerald-200"}`}>{c.gains}</span>{c.risk > 0 && <span className="block text-xs text-rose-200">{Math.round(c.risk * 100)}% chance: {c.harm}</span>}</span>
              {Object.keys(c.cost).length > 0 && <span className="shrink-0"><Cost cost={c.cost} have={state.resources} size={18} /></span>}
            </button>
          ))}
        </div>
      ) : asks === "end" ? (
        <div className="mt-3"><p className="text-sm text-stone-300">{v.there}</p><button onClick={onSearch} className={DO}>Go ashore</button></div>
      ) : asks === "load" ? (
        r.offer!.length ? (
          <div className="mt-3">
            <p className="text-sm text-stone-300">{r.offer!.length > 1 ? "There is room on deck for one of these. The other will still be here next time." : "It just fits on deck."}</p>
            <div className={`mt-2 grid gap-2 ${r.offer!.length > 1 ? "grid-cols-2" : ""}`}>
              {r.offer!.map((c) => (
                <button key={c} onClick={() => onLoad(c)} className="flex flex-col items-center rounded-xl border border-veil/10 tile p-3 text-center hover:border-amber-300/60 hover:bg-veil/10">
                  <SpriteThumb id={`cur_${c}`} w={104} h={92} /><b className="mt-1 text-sm text-amber-100">{MARVELS[c].name}</b><span className="mt-0.5 text-xs text-stone-300">{MARVELS[c].text}</span><span className="mt-2 w-full rounded-lg btn-main py-1.5 text-xs font-semibold">Bring it home</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-3"><p className="text-sm text-stone-300">{left ? "Nothing this time but footprints, going the other way. The crew has marked the map: next time on this river starts one sign better." : "It is as lovely as ever. The crew fills the boat with things that sell."}</p><button onClick={() => onLoad(null)} className={DO}>Turn for home</button></div>
        )
      ) : (
        <div className="mt-3">
          {r.got && <div className="flex items-center gap-3"><SpriteThumb id={`cur_${r.got}`} w={92} h={84} /><div><b className="block text-amber-100">{MARVELS[r.got].name}</b><span className="text-sm text-stone-300">{MARVELS[r.got].text}</span></div></div>}
          {Object.values(load).some((n) => n > 0) && <div className="mt-2 flex items-center gap-2 text-sm text-stone-300">In the hold<Goods bag={load} /></div>}
          <button onClick={onHome} className={DO}>{r.got ? "Carry it up from the quay" : "Unload the boat"}</button>
        </div>
      )}
    </Sheet>
  );
}

/** What just came ashore, and where to put it. */
export function MarvelSheet({ id, onPlace, onClose }: { id: MarvelId; onPlace: () => void; onClose: () => void }) {
  return (
    <Sheet label={MARVELS[id].name} onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <SpriteThumb id={`cur_${id}`} w={190} h={170} />
        <h2 className="mt-1 font-display text-xl text-amber-100">{MARVELS[id].name}</h2>
        <p className="mt-1 text-sm text-stone-300">{MARVELS[id].text}</p>
        <p className="mt-2 text-xs text-stone-400">The next ornament you build will be this one. Any ornament can be changed to it later: tap it and choose.</p>
      </div>
      <button onClick={onPlace} className={DO}>Put it up in town</button>
      <button onClick={onClose} className="mt-2 w-full rounded-lg btn-plain py-2 text-xs">Later</button>
    </Sheet>
  );
}
