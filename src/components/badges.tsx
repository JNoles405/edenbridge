"use client";

// What a marker on the map means, and what to do about it: a special place the
// town knows of (game/explore.ts). Opened by tapping the marker.

import { BUILDINGS, SITES, analyze, buyablePlots, plotOf, ruinPay, suggestSpot, type BuildingType, type GameState, type SiteKind } from "@/game";
import { Rich } from "./glyph";
import { Sheet } from "./scenarios";
import { DO } from "./ventures";

export function SiteSheet({ state, plot, kind, owned, onBuild, onLand, onSearch, onClose }: {
  state: GameState; plot: number; kind: SiteKind; owned: boolean;
  onBuild: (t: BuildingType) => void; onLand: () => void; onSearch: () => void; onClose: () => void;
}) {
  const site = SITES[kind], th = analyze(state).townhallLevel, types = site.types ?? [];
  const here = state.buildings.filter((b) => types.includes(b.type) && plotOf(b.x, b.y) === plot);
  const open = types.filter((t) => BUILDINGS[t].unlockAt <= th), next = types.filter((t) => BUILDINGS[t].unlockAt > th && BUILDINGS[t].unlockAt < 99).sort((a, b) => BUILDINGS[a].unlockAt - BUILDINGS[b].unlockAt)[0];
  const room = owned ? open.filter((t) => suggestSpot(state, t, undefined, plot)) : [];
  const buyable = !owned && buyablePlots(state).includes(plot);
  return (
    <Sheet label={site.name} onClose={onClose}>
      <div className="flex items-start gap-3">
        <span aria-hidden className={`grid size-12 shrink-0 place-items-center rounded-full text-2xl ${owned ? "bg-emerald-900/80" : "bg-slate-800"}`}><Rich>{site.icon}</Rich></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl text-amber-100">{site.name}</h2>
          <p className="text-xs text-stone-400">{owned ? "A special place on your land" : "A special place outside your land"}</p>
          <p className="mt-1 text-sm text-stone-300">{kind === "ruin" ? "Nobody has searched these old walls yet. There is treasure in them." : site.text}</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      {!owned && <>
        <p className="mt-3 text-sm">{buyable ? "Buy this land to use it." : "It is too far from your land to buy yet. Buy the land in between first."}</p>
        <button onClick={onLand} className={DO}><Rich>🗺️ </Rich>{buyable ? "Buy this land" : "See the land for sale"}</button>
      </>}
      {owned && kind === "ruin" && <button onClick={onSearch} className={DO}><Rich>🏚️ Search the ruin: </Rich>{ruinPay(state)} coins</button>}
      {owned && kind === "spring" && <p className="mt-3 text-sm text-emerald-200">✓ It is yours, and the town already has its +{site.mood} mood.</p>}
      {owned && types.length > 0 && <>
        <p className="mt-3 text-sm">{here.length
          ? <span className="text-emerald-200">✓ The {here.map((b) => BUILDINGS[b.type].name.toLowerCase()).join(" and the ")} here already {here.length === 1 ? "has" : "have"} the bonus.</span>
          : room.length ? "Nothing here uses it yet. Pick one, and a gold mark shows where it gets the bonus:" : open.length ? "Nothing here uses it yet, and there is no free ground. Make room by felling trees or moving a building." : "Nothing you can build yet uses it."}</p>
        {here.length > 0 && room.length > 0 && <p className="mt-2 text-xs text-stone-400">There is room for more:</p>}
        <div className="mt-1 grid grid-cols-2 gap-x-2">{room.map((t) => <button key={t} onClick={() => onBuild(t)} className={here.length || room.length > 2 ? "mt-2 min-h-10 w-full rounded-lg btn-plain px-2 py-1.5 text-sm font-medium text-stone-100" : DO}>Build a {BUILDINGS[t].name.toLowerCase()}</button>)}</div>
        {!open.length && next && <p className="mt-2 text-xs text-stone-400">The {BUILDINGS[next].name.toLowerCase()} comes with Town Hall {BUILDINGS[next].unlockAt}.</p>}
      </>}
    </Sheet>
  );
}
