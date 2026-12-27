"use client";

// The town ledger (game/ledger.ts): every building on one page, with its
// people, what is wrong with it and a button to raise it. Above it stand the
// upgrades waiting their turn (game/raise.ts).

import { useState } from "react";
import {
  BUILDINGS, BUILD_GROUPS, analyze, ledgerOf, nextLevelCost, openJobs, queueBlocker, raisedTo, raisesOf, raisesWait, wrongWith,
  type Analysis, type Building, type GameState, type LedgerRow, type Resource,
} from "@/game";
import { Rich } from "./glyph";
import { ResIcon } from "./goods";
import { BuildingThumb } from "./thumb";
import { Cost, PANEL, fmt } from "./ui";

const small = "min-h-9 shrink-0 rounded-lg px-2 py-1 text-xs";
const named = (b: Building) => (b.type === "townhall" ? "Town Hall" : BUILDINGS[b.type].name);
export type LedgerView = "all" | "care" | "raise";

/** What the builders will raise next, and what they wait for. */
export function RaiseList({ state, onFirst, onDrop }: { state: GameState; onFirst: (at: number) => void; onDrop: (at: number) => void }) {
  const [all, setAll] = useState(false), list = raisesOf(state), wait = raisesWait(state), by = new Map(state.buildings.map((b) => [b.id, b]));
  if (!list.length) return null;
  const the = (id: number) => { const b = by.get(id); return b ? named(b).toLowerCase() : "building"; };
  const seen: Record<number, number> = {};
  const rows = list.map((id, i) => { const b = by.get(id), n = (seen[id] = (seen[id] ?? 0) + 1); return { i, name: b ? named(b) : "Gone", to: b ? (b.construction?.toLevel ?? b.level) + n : 0 }; });
  return (
    <section className="mt-3 rounded-xl bg-sky-400/10 p-2.5 text-xs">
      <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-sky-100"><Rich>🔨 Upgrades waiting: </Rich>{list.length}</h3><button onClick={() => onDrop(-1)} className={`${small} btn-plain text-rose-200`}>Clear all</button></div>
      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-stone-200">
        {wait?.for === "goods" ? <>The {the(wait.id)} still needs {(Object.entries(wait.missing) as [Resource, number][]).map(([r, v]) => <span key={r} className="inline-flex items-center gap-0.5 text-amber-200"><ResIcon r={r} size={15} />{fmt(v)}</span>)}</>
          : wait?.for === "builder" ? <>The {the(wait.id)} starts when a builder is free.</>
          : wait?.for === "held" ? <>The {the(wait.id)} has to wait: {wait.why}.</>
          : wait?.for === "plans" ? "Your planned buildings come first, and are waiting for goods." : null}
      </p>
      <ol className="mt-1.5 space-y-1">
        {rows.slice(0, all ? rows.length : 4).map((r) => (
          <li key={r.i} className="flex items-center gap-1.5">
            <span className="w-5 text-right tabular-nums text-stone-400">{r.i + 1}.</span><span className="min-w-0 flex-1 truncate text-stone-100">{r.name} <span className="text-stone-400">to level {r.to}</span></span>
            {r.i > 0 && <button onClick={() => onFirst(r.i)} className={`${small} btn-plain`}>First</button>}
            <button onClick={() => onDrop(r.i)} aria-label={`Take the ${r.name.toLowerCase()} off the list`} className={`${small} min-w-9 text-stone-400 hover:bg-veil/10 hover:text-white`}>✕</button>
          </li>
        ))}
      </ol>
      {rows.length > 4 && <button onClick={() => setAll(!all)} className="mt-1 text-sky-300 underline">{all ? "Show fewer" : `Show all ${rows.length}`}</button>}
    </section>
  );
}

export function LedgerPanel({ state, analysis, onFill, onRaise, onFirst, onDrop, onSelect, onClose }: {
  state: GameState; analysis: Analysis; onFill: () => void; onRaise: (ids: number[]) => void; onFirst: (at: number) => void; onDrop: (at: number) => void; onSelect: (id: number) => void; onClose: () => void;
}) {
  const [view, setView] = useState<LedgerView>("all"), [open, setOpen] = useState<string | null>(null);
  const rows = ledgerOf(state, analysis), empty = openJobs(state, analysis).reduce((n, x) => n + x.n, 0), go = Math.min(empty, analysis.idle);
  const care = rows.reduce((n, r) => n + r.trouble, 0);
  const wants = (b: Building) => (view === "care" ? !!wrongWith(state, analysis, b) : view === "raise" ? !queueBlocker(state, b.id) : true);
  const shown = rows.map((r) => ({ ...r, all: r.all.filter(wants) })).filter((r) => r.all.length);
  const groups = [{ id: "", name: "" }, ...BUILD_GROUPS].map((g) => ({ ...g, rows: shown.filter((r) => (r.type === "townhall" ? g.id === "" : r.group === g.id)) })).filter((g) => g.rows.length);
  return (
    <aside className={`${PANEL} sm:w-[27rem]`}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Town ledger</h2>
          <p className="text-xs text-stone-400">{rows.reduce((n, r) => n + r.all.length, 0)} buildings · {analysis.assigned} at work · {analysis.idle} idle</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      {go > 0 ? <button onClick={onFill} className="mt-3 min-h-10 w-full rounded-xl btn-main px-3 py-1.5 text-sm font-semibold">Fill empty jobs: {go} {go === 1 ? "person" : "people"}</button>
        : <p className="mt-2 text-xs text-stone-300">{empty ? `${empty} jobs are empty, and nobody is idle. More homes bring more people.` : "Every job is filled."}</p>}
      <RaiseList state={state} onFirst={onFirst} onDrop={onDrop} />
      <div role="tablist" className="mt-3 grid grid-cols-3 gap-1">
        {([["all", "All"], ["care", `Needs care${care ? ` (${care})` : ""}`], ["raise", "Can be raised"]] as [LedgerView, string][]).map(([v, l]) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`min-h-9 rounded-lg px-1 text-xs ${view === v ? "chosen" : "tile text-stone-300 hover:bg-veil/10"}`}>{l}</button>
        ))}
      </div>
      {!shown.length && <p className="mt-3 text-sm text-stone-300">{view === "care" ? "Nothing is wrong anywhere." : "Every building is as high as it can go for now."}</p>}
      {groups.map((g) => (
        <section key={g.id} className="mt-3">
          {g.name && <h3 className="mb-1 text-xs sect">{g.name}</h3>}
          <ul className="space-y-1">{g.rows.map((r) => <Kind key={r.type} row={r} state={state} analysis={analysis} open={open === r.type || r.all.length === 1} onOpen={() => setOpen(open === r.type ? null : r.type)} onRaise={onRaise} onSelect={onSelect} />)}</ul>
        </section>
      ))}
    </aside>
  );
}

function Kind({ row, state, analysis, open, onOpen, onRaise, onSelect }: { row: LedgerRow; state: GameState; analysis: Analysis; open: boolean; onOpen: () => void; onRaise: (ids: number[]) => void; onSelect: (id: number) => void }) {
  const levels = row.all.map((b) => b.level), low = Math.min(...levels), high = Math.max(...levels), many = row.all.length > 1;
  const able = row.all.filter((b) => !queueBlocker(state, b.id)).sort((p, q) => raisedTo(state, p) - raisedTo(state, q)).map((b) => b.id);
  return (
    <li className="rounded-xl tile p-2 text-xs">
      <div className="flex items-center gap-2">
        <BuildingThumb type={row.type} w={40} h={34} className="shrink-0" />
        <button onClick={many ? onOpen : () => onSelect(row.all[0].id)} aria-expanded={many ? open : undefined} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-sm text-stone-100">{named(row.all[0])}{many && <span className="text-stone-400"> ×{row.all.length}</span>} <span className="text-stone-500">{many ? (open ? "▾" : "▸") : "›"}</span></span>
          <span className="block text-stone-400">{high < 1 ? "Being built" : `Level ${low === high ? high : `${low} to ${high}`}`}{row.jobs > 0 && <> · <span className={row.staffed < row.jobs ? "text-amber-200" : ""}>{row.staffed} of {row.jobs} at work</span></>}</span>
          {many && row.trouble > 0 && <span className="block text-rose-300">{row.trouble === 1 ? "1 needs care" : `${row.trouble} need care`}</span>}
        </button>
        {many ? able.length > 1 && <button onClick={() => onRaise(able)} title="One level for each, the lowest first" className={`${small} btn-plain`}>Raise {able.length === row.all.length ? "all" : able.length}</button> : <One b={row.all[0]} state={state} onRaise={onRaise} />}
      </div>
      {!many && <Trouble b={row.all[0]} state={state} analysis={analysis} />}
      {many && open && (
        <ul className="mt-1.5 divide-y divide-veil/10 border-t border-veil/10">
          {row.all.map((b) => {
            const r = analysis.reports.get(b.id);
            return (
              <li key={b.id} className="flex items-center gap-2 py-1">
                <button onClick={() => onSelect(b.id)} className="min-w-0 flex-1 py-1 text-left text-stone-200 hover:text-white">
                  {b.level < 1 ? "Being built" : `Level ${b.level}`}{r && r.jobs > 0 && <span className="text-stone-400"> · {r.staffed} of {r.jobs} at work</span>} <span className="text-stone-500">›</span>
                  <Trouble b={b} state={state} analysis={analysis} />
                </button>
                <One b={b} state={state} onRaise={onRaise} />
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

function Trouble({ b, state, analysis }: { b: Building; state: GameState; analysis: Analysis }) {
  const why = wrongWith(state, analysis, b);
  return why && <span className="block text-rose-300">{why}</span>;
}

/** Raise this one: its price for the next level, on the button. */
function One({ b, state, onRaise }: { b: Building; state: GameState; onRaise: (ids: number[]) => void }) {
  if (queueBlocker(state, b.id)) return <span className="shrink-0 text-[11px] text-stone-500">{raisedTo(state, b) > b.level ? `To ${raisedTo(state, b)}` : "Top level"}</span>;
  const to = raisedTo(state, b) + 1;
  return (
    <button onClick={() => onRaise([b.id])} className={`${small} btn-plain text-left`}>
      Raise to {to}{to === b.level + 1 && <Cost cost={nextLevelCost(state, b)} have={state.resources} size={13} />}
    </button>
  );
}

/** Whether filling the empty jobs would do anything. */
export const canFill = (s: GameState, a = analyze(s)) => a.idle > 0 && openJobs(s, a).length > 0;
