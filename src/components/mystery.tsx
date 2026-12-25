"use client";

// The mystery of the season (game/mystery.ts): the card that says what to do
// next, the clue lying in a room, and the notebook where it is all compared.

import { useState } from "react";
import { BUILDINGS, MYSTERY_MOOD, MYSTERY_TRIES, MYSTERY_WRONG_MOOD, THINGS, TRAITS, alibi, clueIn, known, mysteryCoins, mysteryStep, ruledOut, standsFor, type GameState, type MysteryStep } from "@/game";
import { Sheet } from "./scenarios";
import { fmt } from "./ui";

const GO = "min-h-10 rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-amber-300";
const goLabel = (s: GameState, step: MysteryStep) => step.do === "search" ? `👉 Go to the ${BUILDINGS[step.building.type].name.toLowerCase()}` : step.do === "ask" ? `💬 Talk to ${s.mystery!.cast[step.who].name}` : "📓 Open the notebook";

export function MysteryCard({ state, onGo, onBook }: { state: GameState; onGo: (step: MysteryStep) => void; onBook: () => void }) {
  const m = state.mystery;
  if (!m || m.over) return null;
  const step = mysteryStep(state, m);
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 bg-slate-950/85 px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="flex justify-between gap-2 text-sm font-semibold text-stone-100"><span>🔎 Missing: {THINGS[m.thing].name}</span></div>
      <p className="mt-1 text-xs text-stone-300">{m.found ? step.text : THINGS[m.thing].missed}</p>
      <div className="mt-2 flex gap-1.5">
        <button onClick={() => onGo(step)} className="min-h-9 flex-1 rounded-lg bg-amber-400 px-2 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300">{goLabel(state, step)}</button>
        {step.do !== "name" && <button onClick={onBook} className="min-h-9 rounded-lg bg-white/10 px-2 py-1 text-xs hover:bg-white/20">📓 Notebook</button>}
      </div>
    </div>
  );
}

/** Under the picture of a room: the clue to look for, or the one found here. */
export function RoomClue({ state, building, onSearch, onBook }: { state: GameState; building: number; onSearch: () => void; onBook: () => void }) {
  const m = state.mystery;
  if (!m || m.over) return null;
  if (clueIn(state, building)) return <button onClick={onSearch} className={`${GO} mb-2 w-full`}>🔎 Look for clues about {THINGS[m.thing].name}</button>;
  const here = m.rooms.slice(0, m.found).findLastIndex((id) => standsFor(state, id).id === building);
  if (here < 0) return null;
  const t = m.order[here], v = m.cast[m.thief].traits[t];
  return (
    <div className="mb-2 rounded-xl border border-amber-300/30 bg-amber-300/10 p-3 text-sm" aria-live="polite">
      <p>🔎 {TRAITS[t].clue[v]} <b className="text-amber-100">{TRAITS[t].tells[v]}</b></p>
      <button onClick={onBook} className="mt-2 min-h-9 w-full rounded-lg bg-white/10 text-sm hover:bg-white/20">📓 Write it down, and see what is next</button>
    </div>
  );
}

export function MysteryBook({ state, talking, onGo, onAsk, onName, onClose }: {
  state: GameState; /** Whose answer is on the page. */ talking: number | null;
  onGo: (step: MysteryStep) => void; onAsk: (i: number) => void; onName: (i: number) => void; onClose: () => void;
}) {
  const [sure, setSure] = useState<number | null>(null);
  const m = state.mystery;
  if (!m) return null;
  const thing = THINGS[m.thing], step = mysteryStep(state, m), clues = known(m), who = talking === null ? null : m.cast[talking], thief = m.cast[m.thief];
  if (m.over) return (
    <Sheet label="The notebook" onClose={onClose}>
      <h2 className="font-display text-2xl text-amber-100">{m.over === "solved" ? "Solved" : "The trail is cold"}</h2>
      <p className="mt-2 text-sm">{m.over === "solved" ? thing.ending.replace("{who}", thief.name) : `Two honest people were blamed, and nobody will talk about it any more. That night ${thing.name} was left on a doorstep, with no note.`}</p>
      {m.over === "solved" && <p className="mt-2 text-sm text-emerald-300">+{fmt(mysteryCoins(state, m))} coins, and people are happier: +{MYSTERY_MOOD} mood.</p>}
      <p className="mt-2 text-xs text-stone-400">Something else may go missing next season.</p>
      <button onClick={onClose} className={`${GO} mt-3 w-full`}>Close the notebook</button>
    </Sheet>
  );
  return (
    <Sheet label="The notebook" onClose={onClose}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display text-xl text-amber-100">Missing: {thing.name}</h2>
        <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-400 hover:bg-white/10 hover:text-white">✕</button>
      </div>
      {who && m.heard.includes(talking!) && (
        <div className="mt-1 rounded-xl bg-white/5 p-3 text-sm" aria-live="polite">
          <b className="text-amber-100">{who.name}</b> <span className="text-xs text-stone-400">{who.job}</span>
          <p className="italic">“{alibi(state, m, talking!)}”</p>
          <p className="mt-1 text-xs text-stone-300">You notice that this person {TRAITS[0].says[who.traits[0]]}, {TRAITS[1].says[who.traits[1]]} and {TRAITS[2].says[who.traits[2]]}.</p>
        </div>
      )}
      <table className="mt-3 w-full text-left text-xs">
        <thead><tr className="text-stone-400"><th className="pb-1 font-normal">Who</th>{TRAITS.map((t) => <th key={t.name} className="pb-1 font-normal">{t.name}</th>)}</tr></thead>
        <tbody>
          <tr className="border-y border-amber-300/30 text-amber-200"><th className="py-2 pr-1 font-semibold">The clues</th>{clues.map((v, t) => <td key={t} className="font-semibold">{v === null ? "?" : TRAITS[t].of[v]}</td>)}</tr>
          {m.cast.map((c, i) => {
            const out = ruledOut(m, i), heard = m.heard.includes(i);
            return (
              <tr key={i} className={`border-b border-white/5 ${out ? "text-stone-500" : ""}`}>
                <th className="py-1.5 pr-1 font-normal"><span className={out ? "line-through" : "text-stone-100"}>{c.name}</span><span className="block text-[11px] text-stone-500">{c.job}{out ? " · not them" : ""}</span></th>
                {heard ? TRAITS.map((t, k) => {
                  const v = clues[k], no = v !== null && v !== c.traits[k];
                  return <td key={k} className={v === null ? "" : no ? "text-rose-300" : "text-emerald-300"}>{v === null ? "" : no ? "✗ " : "✓ "}{t.of[c.traits[k]]}</td>;
                }) : <td colSpan={3}>{m.found > 0 && !out ? <button onClick={() => onAsk(i)} className="min-h-9 w-full rounded-lg bg-white/10 px-2 hover:bg-white/20">💬 Talk to them</button> : <span className="text-stone-500">Not asked yet</span>}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 text-sm"><b className="text-amber-100">Next:</b> {step.text}.</p>
      {step.do !== "name" && <button onClick={() => onGo(step)} className={`${GO} mt-2 w-full`}>{goLabel(state, step)}</button>}
      {m.heard.some((i) => !m.wrong.includes(i)) && (
        <div className="mt-3 border-t border-white/10 pt-2">
          <p className="text-xs text-stone-400">Sure who it was? A wrong name costs {MYSTERY_WRONG_MOOD} mood. {MYSTERY_TRIES - m.wrong.length === 1 ? "This is your last try." : `You have ${MYSTERY_TRIES} tries.`} Right wins {fmt(mysteryCoins(state, m))} coins.</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {m.cast.map((c, i) => m.heard.includes(i) && !ruledOut(m, i) && (
              <button key={i} onClick={() => { if (sure === i) { setSure(null); onName(i); } else setSure(i); }}
                className={`min-h-9 rounded-lg px-3 text-xs ${sure === i ? "bg-rose-500 font-semibold text-white" : "bg-white/10 hover:bg-white/20"}`}>{sure === i ? `Yes, it was ${c.name}` : `It was ${c.name}`}</button>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}
