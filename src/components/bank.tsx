"use client";

// The bank's counter (game/bank.ts): what the town owes, what is put away, and
// what it may do today. One thing at a time, so one thing on the page.

import { useState } from "react";
import {
  LOANS, LOAN_IDS, LOAN_PARTS, MISSED, NESTS, NEST_IDS, bankOf, bankOpen, clearFor, loanBlocker, loanOffer, nestBlocker, nestMost,
  type Analysis, type GameState, type LoanId, type NestId,
} from "@/game";
import { Mark } from "./glyph";
import { ResIcon } from "./goods";
import { PanelHead } from "./places";
import { PANEL, fmt, fmtTime } from "./ui";
import { DO } from "./ventures";

const Coins = ({ n }: { n: number }) => <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-stone-100"><ResIcon r="coins" size={18} />{fmt(n)}</span>;
const Row = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="flex items-center justify-between gap-2 text-sm"><span className="text-stone-400">{label}</span><span className="text-stone-100">{children}</span></div>;
const neat = (n: number) => { const p = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(10, n))) - 1); return Math.floor(n / p) * p; };

export function BankPanel({ state, analysis, now, onLoan, onClear, onSave, onOut, onClose }: {
  state: GameState; analysis: Analysis; now: number;
  onLoan: (id: LoanId) => void; onClear: () => void; onSave: (id: NestId, coins: number) => void; onOut: () => void; onClose: () => void;
}) {
  const { loan, nest } = bankOf(state), open = !!bankOpen(state, analysis), have = Math.floor(state.resources.coins);
  const [tab, setTab] = useState<"borrow" | "save">("borrow"), [share, setShare] = useState(0.5), [term, setTerm] = useState<NestId>("three");
  const most = Math.min(nestMost(state, analysis), have), put = Math.max(0, share === 1 ? most : neat(most * share));
  const why = nestBlocker(state, analysis, put);
  return (
    <aside className={PANEL}>
      <PanelHead title="Bank" onClose={onClose} />
      {!open && <p className="mt-2 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The counter is shut: the bank needs a road to the Town Hall and a clerk. What is owed and what is saved stays as it is.</p>}
      {loan ? (
        <div className="mt-3 space-y-1.5 rounded-xl tile p-3">
          <div className="font-semibold text-amber-100">{LOANS[loan.id].name}</div>
          <div className="flex gap-1" aria-label={`${LOAN_PARTS - loan.left} of ${LOAN_PARTS} paid`}>{Array.from({ length: LOAN_PARTS }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < LOAN_PARTS - loan.left ? "bg-emerald-400" : "bg-veil/15"}`} />)}</div>
          <Row label="Next payment"><Coins n={loan.part + loan.fee} /></Row>
          <Row label="Taken in">{fmtTime(Math.max(0, loan.due - now) / 1000)}</Row>
          <Row label="Payments left">{loan.left} of {LOAN_PARTS}</Row>
          {have < loan.part + loan.fee && <p className="text-xs text-amber-200">Not enough in the treasury yet. A missed payment costs {MISSED.reputation} reputation and {Math.round(MISSED.charge * 100)}% more.</p>}
          <button onClick={onClear} disabled={have < clearFor(loan)} className={DO}>Clear it now: {fmt(clearFor(loan))} coins</button>
          <p className="text-xs text-stone-400">The coins are taken from the treasury by themselves, once a day. Clearing it early saves the interest of the days to come.</p>
        </div>
      ) : nest ? (
        <div className="mt-3 space-y-1.5 rounded-xl tile p-3">
          <div className="font-semibold text-amber-100">In the vault</div>
          <Row label="Put away"><Coins n={nest.coins} /></Row>
          <Row label="Pays out"><Coins n={nest.pays} /></Row>
          <Row label="Ready">{now >= nest.at ? "Now" : `in ${fmtTime((nest.at - now) / 1000)}`}</Row>
          <button onClick={onOut} className={now >= nest.at ? DO : "mt-2 w-full rounded-lg btn-plain py-1.5 text-sm"}>{now >= nest.at ? `Take out ${fmt(nest.pays)} coins` : "Take it out now, without interest"}</button>
        </div>
      ) : (
        <>
          <div role="tablist" className="mt-3 grid grid-cols-2 gap-1 rounded-xl tile p-1 text-sm">
            {([["borrow", "Borrow"], ["save", "Save"]] as const).map(([id, name]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-9 rounded-lg ${tab === id ? "bg-amber-300/25 text-amber-50" : "text-stone-300 hover:bg-veil/10"}`}>{name}</button>)}
          </div>
          {tab === "borrow" ? (
            <ul className="mt-2 space-y-2">
              {LOAN_IDS.map((id) => {
                const o = loanOffer(state, analysis, id), no = loanBlocker(state, analysis, id);
                return (
                  <li key={id} className="rounded-xl tile p-3">
                    <div className="flex items-center justify-between"><span className="font-semibold text-stone-100">{LOANS[id].name}</span><Coins n={o.coins} /></div>
                    <p className="mt-0.5 text-xs text-stone-400">Pay back {fmt(o.part)} a day for {LOAN_PARTS} days, {fmt(o.part * LOAN_PARTS)} in all</p>
                    <button onClick={() => onLoan(id)} disabled={!!no} className={DO}>{no ?? "Borrow"}</button>
                  </li>
                );
              })}
              <li className="text-xs text-stone-400">A bigger bank lends more. Miss a payment and the town loses {MISSED.reputation} reputation.</li>
            </ul>
          ) : (
            <div className="mt-2 rounded-xl tile p-3">
              <div className="flex items-center justify-between"><span className="text-sm text-stone-300">Put away</span><Coins n={put} /></div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">{[0.25, 0.5, 0.75, 1].map((x) => <button key={x} onClick={() => setShare(x)} aria-pressed={share === x} className={`min-h-9 rounded-lg text-sm ${share === x ? "bg-amber-300/25 text-amber-50" : "btn-plain"}`}>{x === 1 ? "Most" : `${x * 100}%`}</button>)}</div>
              <div className="mt-2 grid grid-cols-3 gap-1.5">{NEST_IDS.map((id) => <button key={id} onClick={() => setTerm(id)} aria-pressed={term === id} className={`rounded-lg py-1.5 text-sm ${term === id ? "bg-amber-300/25 text-amber-50" : "btn-plain"}`}>{NESTS[id].name}<span className="block text-xs text-emerald-300">+{Math.round(NESTS[id].rate * 100)}%</span></button>)}</div>
              <button onClick={() => onSave(term, put)} disabled={!!why} className={DO}>{why ?? `Put away for ${fmt(Math.floor(put * (1 + NESTS[term].rate)))}`}</button>
              <p className="mt-1.5 text-xs text-stone-400">Bandits cannot reach the vault. You may take the coins out early, without the interest.</p>
            </div>
          )}
        </>
      )}
    </aside>
  );
}

export function BankCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const { loan, nest } = bankOf(state), ready = nest && now >= nest.at;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🏦" /> {ready ? "Your savings are ready" : "The bank will call soon"}</div>
      <p className="mt-1 text-xs text-stone-300">{ready ? `${fmt(nest.pays)} coins are waiting in the vault.` : loan ? `${fmt(loan.part + loan.fee)} coins are due in ${fmtTime(Math.max(0, loan.due - now) / 1000)}, and the treasury is short.` : ""}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">Go to the bank</button>
    </div>
  );
}
