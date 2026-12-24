"use client";

// The landing's panel: the packet barge, its timetable, its crates and the keystones it has earned.

import { KEYSTONE_BARGES, KEYSTONE_MAX, KEYSTONE_OFF, RESOURCE_META, nextPacketIn, packetIn, packetLanding, type Analysis, type GameState, type Resource } from "@/game";
import { ResIcon } from "./goods";
import { GO, PanelHead, ROW } from "./places";
import { PANEL, fmt, fmtTime } from "./ui";

export function PacketPanel({ state, analysis, now, onLoad, onClose }: {
  state: GameState; analysis: Analysis; now: number; onLoad: (i: number) => void; onClose: () => void;
}) {
  const p = packetIn(state, now), last = state.packet, away = last && now >= last.leavesAt && now < last.backAt;
  const open = !!packetLanding(state, analysis), stones = state.keystones ?? 0, home = last?.home, got = Object.entries(home?.goods ?? {}) as [Resource, number][];
  return (
    <aside className={PANEL}>
      <PanelHead title="The river barge" onClose={onClose} />
      {!open && <p className="mt-2 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The landing is closed, so no barge will call: it needs workers and a road to the Town Hall.</p>}
      {p ? (
        <>
          <p className="mt-2 text-sm text-stone-300">Leaves in <b className="tabular-nums text-amber-100">{fmtTime((p.leavesAt - now) / 1000)}</b>, full or not, and is home {fmtTime((p.backAt - p.leavesAt) / 1000)} later.</p>
          <ul className="mt-2 space-y-1.5">
            {p.crates.map((c, i) => {
              const have = Math.floor(state.resources[c.good]);
              return (
                <li key={c.good} className={ROW}>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-stone-100"><ResIcon r={c.good} />{fmt(c.amount)} {RESOURCE_META[c.good].label.toLowerCase()}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-300">brings <ResIcon r={c.gives} />{fmt(c.brings)} {RESOURCE_META[c.gives].label.toLowerCase()}</span>
                    {!c.full && have < c.amount && <span className="block text-[11px] tabular-nums text-rose-300">you have {fmt(have)}</span>}
                  </span>
                  <button disabled={c.full || have < c.amount} onClick={() => onLoad(i)} className={`${GO} shrink-0 !px-2.5 text-xs`}>{c.full ? "✓ Aboard" : "Load"}</button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="mt-2 rounded-xl bg-white/5 p-3 text-sm text-stone-300">
          {away ? <>The barge is away, and home in <b className="tabular-nums text-amber-100">{fmtTime((last.backAt - now) / 1000)}</b>. </> : null}
          The next one loads in <b className="tabular-nums text-amber-100">{fmtTime((nextPacketIn(state, now) - now) / 1000)}</b>. It runs in spring, summer and autumn.
        </p>
      )}
      {home && !p && (got.length > 0 || home.coins > 0) && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-emerald-400/10 p-3 text-sm text-emerald-100">
          It brought {got.map(([r, n]) => <span key={r} className="inline-flex items-center gap-1"><ResIcon r={r} />{fmt(n)}</span>)}{home.coins > 0 && <span>and {fmt(home.coins)} coins for what the stores could not hold</span>}
        </p>
      )}
      <div className="mt-3 rounded-xl bg-amber-300/10 p-3 text-sm">
        <div className="flex justify-between gap-2"><span className="font-semibold text-amber-100">Keystones</span><span className="tabular-nums text-stone-100">{stones} of {KEYSTONE_MAX}</span></div>
        <p className="mt-1 text-xs text-stone-300">{stones >= KEYSTONE_MAX ? "The yard is full. Use one on an upgrade to earn another." : `Full barges towards the next: ${state.fullBarges ?? 0} of ${KEYSTONE_BARGES}.`} One takes {Math.round(KEYSTONE_OFF * 100)}% off the materials of any upgrade.</p>
      </div>
    </aside>
  );
}
