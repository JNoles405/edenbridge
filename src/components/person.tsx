"use client";

import { BUILDINGS, contentmentOf, personOf, thoughtOf, type Analysis, type GameState, type Who } from "@/game";
import { PANEL } from "./ui";

/** Someone you tapped on the map: who they are, where they live and work, and what is on their mind. */
export function PersonCard({ state, analysis, who, now, following, onFollow, onAccuse, onShow, onClose }: {
  state: GameState; analysis: Analysis; who: Who; now: number; following: boolean;
  onFollow: (on: boolean) => void; onAccuse: (road: number) => void; onShow: (building: number) => void; onClose: () => void;
}) {
  const p = personOf(state, analysis, who, now);
  if (!p) return null;
  const mood = contentmentOf(state), face = p.work?.strike ? "😠" : mood >= 75 ? "😊" : mood >= 45 ? "🙂" : "😟";
  const link = "text-right text-amber-200 underline decoration-amber-200/40 underline-offset-2 hover:decoration-amber-200";
  return (
    <aside className={`${PANEL} ml-auto`} aria-label={`${p.name} ${p.surname}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-xl text-amber-100 sm:text-2xl">{face} {p.name}{p.lodger ? "" : ` ${p.surname}`}</h2>
          <p className="text-xs text-stone-400">{p.job}, {p.age}</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-white/10 hover:text-white">✕</button>
      </div>
      <p className="mt-2 rounded-xl bg-white/5 px-3 py-2 text-sm italic text-stone-100">“{thoughtOf(state, analysis, p, now)}”</p>
      <div className="mt-2 space-y-1 text-sm">
        <div className="flex justify-between gap-2"><span className="text-stone-400">Home</span>
          {p.home ? <button className={link} onClick={() => onShow(p.home!.id)}>{p.lodger ? `Lodges with the ${p.surname}s` : `The ${p.surname}s’ ${BUILDINGS[p.home.type].name.toLowerCase()}`}</button> : <span>None yet</span>}</div>
        {p.work && <div className="flex justify-between gap-2"><span className="text-stone-400">Work</span><button className={link} onClick={() => onShow(p.work!.id)}>{BUILDINGS[p.work.type].name}</button></div>}
      </div>
      <button onClick={() => onFollow(!following)} aria-pressed={following}
        className={`mt-3 w-full rounded-xl py-2 text-sm font-medium ${following ? "bg-amber-400 text-stone-900" : "bg-white/10 hover:bg-white/15"}`}>
        {following ? "👣 Following: tap to stop" : "👣 Follow"}
      </button>
      {state.lord?.stage === "spy" && "road" in who && (
        <button onClick={() => onAccuse(who.road)} className="mt-2 w-full rounded-xl bg-rose-500/20 py-2 text-sm font-medium text-rose-100 hover:bg-rose-500/30">🦅 “You are the spy!”</button>
      )}
    </aside>
  );
}
