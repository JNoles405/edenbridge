"use client";

// Strays and pets (game/pets.ts): the notice, and the sheet where a stray is
// fed, named and given a home, or where you see what a pet has dug up.

import { useState } from "react";
import { BREEDS, BUILDINGS, DUG_UP, MEAL, NAME_MAX, PET_MOOD, findBag, householdOf, mealFor, nameProblem, petHome, petNews, takers, type GameState } from "@/game";
import { Mark } from "./glyph";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { DO, Goods } from "./ventures";

export function PetCard({ state, onOpen, onGo }: { state: GameState; onOpen: () => void; onGo: (building: number) => void }) {
  const news = petNews(state), x = state.pets?.stray, p = state.pets?.kept.find((k) => k.find !== undefined), at = x ? x.at : p && petHome(state, p)?.id;
  if (!news) return null;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e={news.icon} /> {news.title}</div>
      <p className="mt-1 text-xs text-stone-300">{x ? (x.fed ? "It has eaten, and will not leave you alone. It needs a name and a home." : `It ${BREEDS[x.breed].at}. Give it ${MEAL} ${mealFor(x.breed)} and it may trust you.`) : "It is sitting beside the hole, very pleased."}</p>
      <div className="mt-2 flex gap-1.5">
        <button onClick={onOpen} className="min-h-9 flex-1 rounded-lg btn-main px-2 py-1 text-xs font-semibold">{x ? (x.fed ? "Find it a home" : "Help it") : "See what it is"}</button>
        {at !== undefined && <button onClick={() => onGo(at)} className="min-h-9 rounded-lg btn-plain px-2 py-1 text-xs">Show me</button>}
      </div>
    </div>
  );
}

/** `which`: the pet that was tapped, when it was one of those with something to show. */
export function PetSheet({ state, now, which, onFeed, onAdopt, onFind, onClose }: {
  state: GameState; now: number; which?: number; onFeed: () => void; onAdopt: (home: number, name: string) => void; onFind: (i: number) => void; onClose: () => void;
}) {
  const tapped = which !== undefined && state.pets?.kept[which]?.find !== undefined, x = tapped ? undefined : state.pets?.stray, i = tapped ? which : state.pets?.kept.findIndex((k) => k.find !== undefined) ?? -1, p = i >= 0 ? state.pets!.kept[i] : null;
  const homes = x ? takers(state) : [], [name, setName] = useState<string>(x ? BREEDS[x.breed].names[(state.pets!.met + state.seed) % 3] : ""), [home, setHome] = useState(homes[0]?.id ?? 0);
  if (!x && !p) return null;
  const breed = x?.breed ?? p!.breed, b = BREEDS[breed], meal = mealFor(breed), short = state.resources[meal] < MEAL, bad = nameProblem(name);
  const place = x && state.buildings.find((o) => o.id === x.at);
  return (
    <Sheet label={x ? "A stray" : p!.name} onClose={onClose}>
      <div className="flex items-start gap-3">
        <span className="rounded-2xl bg-emerald-900/40 p-2"><SpriteThumb id={`pet_${breed}_s_xp`} w={72} h={64} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl text-amber-100">{x ? `A stray ${b.cat ? "cat" : "dog"}` : `${p!.name} has dug something up`}</h2>
          <p className="mt-1 text-sm text-stone-300">{!x ? `It is ${DUG_UP[p!.find!].text}.` : x.fed ? "It has eaten, and it follows you down the street." : `A ${b.name} is sitting by the ${place ? BUILDINGS[place.type].name.toLowerCase() : "road"}. It ${b.at}.`}</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      {!x && <div className="mt-3"><Goods bag={findBag(state, p!.find!)} /><button onClick={() => onFind(i)} className={DO}>Good {b.cat ? "cat" : "dog"}!</button></div>}
      {x && !x.fed && <>
        <button onClick={onFeed} disabled={short} className={DO}>{short ? `Not enough ${meal}: it wants ${MEAL}` : `Give it ${MEAL} ${meal}`}</button>
        <p className="mt-2 text-xs text-stone-400">If nobody helps it, it moves on when the season ends.</p>
      </>}
      {x?.fed && <>
        <label className="mt-3 block text-sm">What is it called?
          <input value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-veil/15 bg-veil/10 px-3 py-2 text-base text-white" />
        </label>
        <p className="mt-3 text-sm">Who takes it in?</p>
        <div className="mt-1 space-y-1.5" role="radiogroup" aria-label="Who takes it in">
          {homes.map((h) => {
            const f = householdOf(state, h, now), small = f.members.filter((m) => m.stage === "child").length;
            return <button key={h.id} role="radio" aria-checked={home === h.id} onClick={() => setHome(h.id)} className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-sm ${home === h.id ? "chosen" : "tile hover:bg-veil/10"}`}>
              <span>The {f.surname}s</span><span className="text-xs text-stone-400">{small ? `${small} ${small === 1 ? "child" : "children"}` : "no children"}, {BUILDINGS[h.type].name.toLowerCase()}</span></button>;
          })}
        </div>
        {bad && <p className="mt-2 text-xs text-rose-300">{bad}</p>}
        <button onClick={() => onAdopt(home, name)} disabled={!!bad || !home} className={DO}>Give it a home</button>
        <p className="mt-2 text-xs text-stone-400">It will go about with its family, and dig something up each season. Everybody likes it: +{PET_MOOD} mood.</p>
      </>}
    </Sheet>
  );
}
