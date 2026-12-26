"use client";

import { useState } from "react";
import { JOBS_PER_KEYSTONE, RESOURCES, jobMet, jobProgress, jobReward, jobText, type Analysis, type GameState, type GoalShow, type Resource } from "@/game";
import { boostPic } from "./boosts";
import { Mark, Rich } from "./glyph";
import { SpriteThumb } from "./thumb";
import { Cost, fmt } from "./ui";

const PLENTY = Object.fromEntries(RESOURCES.map((r) => [r, Infinity])) as Record<Resource, number>;

/** The steward's three open jobs (game/jobs.ts). One line each; a tap opens how to do it. */
export function JobsCard({ state, analysis, onClaim, onSwap, onShow }: {
  state: GameState; analysis: Analysis; onClaim: (slot: number) => void; onSwap: (slot: number) => void; onShow: (show: GoalShow) => void;
}) {
  const [folded, setFolded] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const jobs = state.jobs;
  if (!jobs) return null;
  const left = JOBS_PER_KEYSTONE - (jobs.done % JOBS_PER_KEYSTONE);
  return (
    <aside className="pointer-events-auto w-full max-w-full rounded-xl border border-amber-300/40 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <button onClick={() => setFolded((v) => !v)} aria-expanded={!folded} className="flex w-full items-center justify-between gap-2 text-left">
        <span className="text-sm font-semibold text-amber-100"><Mark e="📋" /> Things to do</span>
        <span className="shrink-0 text-[11px] tabular-nums text-stone-400" title={`Every ${JOBS_PER_KEYSTONE} jobs earn a keystone: 30% less material for one upgrade`}>{left} to a keystone {folded ? "▸" : "▾"}</span>
      </button>
      {!folded && (
        <ul className="mt-1 divide-y divide-veil/10">
          {jobs.open.map((j, i) => {
            if (!j) return null;
            const t = jobText(state, analysis, j), met = jobMet(state, analysis, j), [have, want] = jobProgress(state, analysis, j), on = open === i;
            return (
              <li key={i} className="py-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <button onClick={() => setOpen(on ? null : i)} aria-expanded={on} className="min-w-0 flex-1 text-left text-stone-100 hover:text-white"><Rich>{t.icon}</Rich> {t.title}</button>
                  {met ? <button onClick={() => { setOpen(null); onClaim(i); }} className="shrink-0 rounded-lg btn-main px-2.5 py-0.5 font-semibold">Claim</button>
                    : t.show ? <button onClick={() => onShow(t.show!)} className="shrink-0 rounded-lg btn-gold px-2 py-0.5 text-[11px] text-sky-100 ">Show me</button> : null}
                </div>
                {want > 1 && !met && (
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-veil/10"><div className="h-full rounded-full bg-amber-300" style={{ width: `${(have / want) * 100}%` }} /></div>
                    <span className="text-[10px] tabular-nums text-stone-400">{fmt(have)}/{fmt(want)}</span>
                  </div>
                )}
                {on && (
                  <div className="mt-1 space-y-1 text-stone-300">
                    <p>{t.hint}</p>
                    {t.cost && <div className="flex items-center gap-1.5 text-stone-400">Costs <Cost cost={t.cost} have={state.resources} /></div>}
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-stone-400">Reward <Cost cost={jobReward(i, analysis.townhallLevel)} have={PLENTY} />{!state.challenge && <span className="flex items-center gap-0.5" title="A small hourglass: 5 minutes off a building or a study"><SpriteThumb id={boostPic("small")} w={14} h={18} />+1</span>}</span>
                      {!met && <button onClick={() => onSwap(i)} className="shrink-0 rounded-lg px-1.5 py-0.5 text-[11px] text-stone-400 underline hover:text-white">Another job</button>}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
