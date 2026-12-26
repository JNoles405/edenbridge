"use client";

// The player's towns (game/towns.ts): the ones put by, founding another, and choosing its land (game/lands.ts).

import { useState } from "react";
import {
  DIFFICULTY, FOUND_COINS, LANDS, LAND_IDS, LORE_HALL, NAME_MAX, TOWNS_MAX, analyze, foundBlocker, homeLand, loreOf, nameProblem, type Difficulty, type GameState, type LandId,
} from "@/game";
import { SpriteThumb } from "./thumb";
import { Mark, Rich } from "./glyph";
import { SmallCard } from "./questlog";
import { Sheet } from "./scenarios";
import { fmtTime } from "./ui";

/** What stands in the picture of each land. */
const LOOKS: Record<LandId, [string, string]> = { river: ["broad_7", "tree_a3"], shore: ["ll_shore", "lt_shore_0"], dale: ["ll_dale", "lt_dale_1"], deepwood: ["ll_deepwood", "lt_deepwood_1"], fen: ["ll_fen", "lt_fen_0"] };

export function LandPicker({ land, onPick, known = [] }: { land: LandId; onPick: (l: LandId) => void; known?: LandId[] }) {
  const d = LANDS[land];
  return (
    <>
      <div className="mt-1 grid grid-cols-3 gap-1.5 sm:grid-cols-5" role="radiogroup" aria-label="Kind of land">
        {LAND_IDS.map((k) => (
          <button key={k} role="radio" aria-checked={land === k} onClick={() => onPick(k)} className={`relative rounded-xl px-1 pb-1.5 pt-1 text-center ring-1 transition ${land === k ? "chosen" : "tile ring-veil/10 hover:bg-veil/10"}`}>
            <span className="flex h-14 items-end justify-center" aria-hidden><SpriteThumb id={LOOKS[k][0]} w={52} h={54} /><span className="-ml-4"><SpriteThumb id={LOOKS[k][1]} w={30} h={42} /></span></span>
            <span className="block text-xs font-medium leading-tight text-amber-100">{LANDS[k].name}</span>
            {known.includes(k) && <span className="absolute right-1 top-1 text-[10px] text-emerald-300" title="Your towns know this land's ways"><Rich>✅</Rich></span>}
          </button>
        ))}
      </div>
      <div className="mt-2 rounded-xl tile p-2.5 text-xs">
        <p className="text-stone-200">{d.blurb}</p>
        <p className="mt-1.5 text-emerald-300"><b>Good for:</b> {d.good}.</p>
        <p className="mt-0.5 text-rose-300"><b>Watch out:</b> {d.bad}.</p>
        <p className="mt-0.5 text-stone-300"><b>Teaches:</b> {d.lore.text}, in all your towns, once this one reaches Town Hall {LORE_HALL}{known.includes(land) ? ". You know this already" : ""}.</p>
      </div>
    </>
  );
}

const pick = (on: boolean) => `rounded-xl p-2 text-left ring-1 transition ${on ? "chosen" : "tile ring-veil/10 hover:bg-veil/10"}`;

function Found({ state, onFound, onBack }: { state: GameState; onFound: (land: LandId, difficulty: Difficulty, name: string) => void; onBack: () => void }) {
  const known = loreOf(state), [land, setLand] = useState<LandId>(() => LAND_IDS.find((l) => l !== "river" && !known.includes(l)) ?? "river");
  const [difficulty, setDifficulty] = useState<Difficulty>("normal"), [name, setName] = useState("");
  const problem = name.trim() ? nameProblem(name) : null, here = state.name ?? "Edenbridge";
  return (
    <>
      <h2 className="font-display text-2xl text-amber-100">Found another town</h2>
      <p className="mt-1 text-xs text-stone-300">{here} is put by exactly as it is. Nothing happens there while you are away, and you can go back whenever you like.</p>
      <h3 className="mt-3 text-sm sect">Land</h3>
      <LandPicker land={land} onPick={setLand} known={known} />
      <h3 className="mt-3 text-sm sect">Difficulty</h3>
      <div className="mt-1 grid grid-cols-3 gap-2">
        {(Object.keys(DIFFICULTY) as Difficulty[]).map((k) => (
          <button key={k} onClick={() => setDifficulty(k)} aria-pressed={difficulty === k} className={pick(difficulty === k)}>
            <span className="text-sm font-medium text-amber-100">{DIFFICULTY[k].name}</span>
            <span className="hidden text-[11px] text-stone-400 sm:block">{DIFFICULTY[k].blurb}</span>
          </button>
        ))}
      </div>
      <h3 className="mt-3 text-sm sect">Name</h3>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Newbridge" aria-label="The new town's name"
        className="mt-1 w-full rounded-xl bg-veil/10 px-3 py-2 text-stone-100 placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-amber-300/60" />
      {problem && <p className="mt-1 text-[11px] text-rose-300">{problem}</p>}
      {known.length > 0 && <p className="mt-2 text-xs text-emerald-300">The settlers bring {(FOUND_COINS * known.length).toLocaleString("en")} extra coins, and everything your towns have learned.</p>}
      <div className="mt-4 flex gap-2">
        <button onClick={onBack} className="flex-1 rounded-xl btn-plain py-2 text-stone-100">Not now</button>
        <button disabled={!name.trim() || !!problem} onClick={() => onFound(land, difficulty, name)} className="flex-1 rounded-xl btn-main py-2 font-semibold disabled:opacity-50">{name.trim() ? "Found it" : "Give it a name"}</button>
      </div>
    </>
  );
}

function Town({ name, land, line, children }: { name: string; land: LandId; line: string; children?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5 rounded-xl tile p-2">
      <span className="grid h-14 w-14 shrink-0 place-items-end justify-center" aria-hidden><SpriteThumb id={LOOKS[land][0]} w={54} h={54} /></span>
      <span className="min-w-0 flex-1"><b className="block truncate text-amber-100">{name}</b><span className="block text-xs text-stone-400">{LANDS[land].name} · {line}</span></span>
      {children}
    </li>
  );
}

/** Your towns: where you are, the ones put by, and what they have learned. */
export function TownsSheet({ state, now, founding, onFound, onGo, onGiveUp, onClose }: {
  state: GameState; now: number; founding: boolean; onFound: (land: LandId, difficulty: Difficulty, name: string) => void; onGo: (i: number) => void; onGiveUp: (i: number) => void; onClose: () => void;
}) {
  const [found, setFound] = useState(founding), [sure, setSure] = useState<number | null>(null);
  const a = analyze(state), others = state.others ?? [], known = loreOf(state), full = foundBlocker(state);
  if (found && !full) return <Sheet label="Found another town" onClose={onClose}><Found state={state} onFound={onFound} onBack={() => (founding ? onClose() : setFound(false))} /></Sheet>;
  return (
    <Sheet label="Your towns" onClose={onClose}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display text-2xl text-amber-100">Your towns</h2>
        <button onClick={onClose} aria-label="Close" className="rounded-lg btn-plain px-2.5 py-1">✕</button>
      </div>
      <p className="mt-1 text-xs text-stone-300">You can look after {TOWNS_MAX}. Only the one you are in moves on; the others wait as you left them.</p>
      <ul className="mt-3 space-y-2">
        <Town name={state.name ?? "Edenbridge"} land={homeLand(state)} line={`Town Hall ${a.townhallLevel}, ${a.residents} people`}><span className="shrink-0 pr-1 text-xs font-semibold text-emerald-300">You are here</span></Town>
        {others.map((o, i) => (
          <Town key={o.name} name={o.name} land={o.land} line={`Town Hall ${o.hall}, ${o.folk} people, left ${fmtTime(Math.max(60, (now - o.at) / 1000))} ago`}>
            <span className="flex shrink-0 flex-col gap-1">
              <button onClick={() => onGo(i)} className="rounded-lg btn-main px-3 py-1 text-xs font-semibold">Go there</button>
              <button onClick={() => setSure(sure === i ? null : i)} className="rounded-lg btn-plain px-3 py-1 text-xs">Give up</button>
            </span>
          </Town>
        ))}
      </ul>
      {sure !== null && others[sure] && (
        <div className="mt-2 rounded-xl border border-rose-300/40 bg-rose-400/10 p-2.5 text-xs">
          <p className="text-rose-200">Give up {others[sure].name} for good? The whole town is lost. What was learned there stays known.</p>
          <div className="mt-2 flex gap-2"><button onClick={() => setSure(null)} className="flex-1 rounded-lg btn-plain py-1.5">Keep it</button><button onClick={() => { onGiveUp(sure); setSure(null); }} className="flex-1 rounded-lg btn-main py-1.5 font-semibold">Give it up</button></div>
        </div>
      )}
      <button disabled={!!full} onClick={() => setFound(true)} className="mt-3 w-full rounded-xl btn-main py-2 font-semibold disabled:opacity-50">{full ?? "Found another town"}</button>
      <h3 className="mt-4 text-sm sect">What your towns have learned</h3>
      <p className="text-[11px] text-stone-400">A town at Town Hall {LORE_HALL} has learned its land. All your towns gain by it.</p>
      <ul className="mt-1.5 space-y-1 text-xs">
        {LAND_IDS.map((l) => (
          <li key={l} className={`flex items-baseline gap-2 ${known.includes(l) ? "text-emerald-300" : "text-stone-400"}`}>
            <Mark e={known.includes(l) ? "✅" : "🔒"} /><span><b>{LANDS[l].lore.name}</b> ({LANDS[l].name.toLowerCase().replace(/^the /, "")}): {LANDS[l].lore.text.toLowerCase()}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

export function LandsCard({ state, onSee, onLater }: { state: GameState; onSee: () => void; onLater: () => void }) {
  const l = LANDS[homeLand(state)];
  return (
    <SmallCard icon="🧭" title="Settlers ask about other lands" foot={<><button onClick={onLater} className="rounded-lg btn-plain px-3 py-1 text-xs">Not now</button><button onClick={onSee} className="rounded-lg btn-main px-3 py-1 text-xs font-semibold">See the lands</button></>}>
      Your town has learned its land: {l.lore.text.toLowerCase()}. A second town, by the sea or in the mountains, would learn other things, and both would gain. This one is kept as it is. It is always under Menu, Your towns.
    </SmallCard>
  );
}
