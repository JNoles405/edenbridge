"use client";

// The maker's desk (/desk): notes from players, how far new ones get, how many
// towns are played, and faults. The server answers only the account in OWNER_ID.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DAY_MS, MILESTONES } from "@/game";
import { funnel, type Desk } from "@/server/desk";

type Reply = { ok: true; desk: Desk } | { ok: false; error: string; you?: string | null };
const ask = async (body: object): Promise<Reply> => {
  try { return await (await fetch("/api/desk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json(); } catch { return { ok: false, error: "Could not reach the server" }; }
};
const KIND = { problem: "Problem", idea: "Idea", other: "Note" };
const Bar = ({ label, n, of, right }: { label: string; n: number; of: number; right: string }) => (
  <li className="grid grid-cols-[10rem_1fr_6rem] items-center gap-3 text-sm sm:grid-cols-[13rem_1fr_7rem]">
    <span className="text-stone-300">{label}</span>
    <span className="h-3 rounded bg-veil/10"><span className="block h-3 rounded bg-amber-300/80" style={{ width: `${of ? Math.min(100, (n / of) * 100) : 0}%` }} /></span>
    <span className="text-right tabular-nums text-stone-200">{right}</span>
  </li>
);
const Box = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => (
  <section className="mt-6 frame p-4"><h2 className="font-display text-xl text-amber-200">{title}</h2>{sub && <p className="text-xs text-stone-400">{sub}</p>}<div className="mt-3">{children}</div></section>
);

export function DeskPage() {
  const [r, setR] = useState<Reply | null>(null);
  const [days, setDays] = useState(30), [old, setOld] = useState(false), [today, setToday] = useState(0);
  const load = useCallback(async () => { setR(await ask({ action: "read" })); setToday(Math.floor(Date.now() / DAY_MS)); }, []);
  useEffect(() => { const id = setTimeout(load, 0); return () => clearTimeout(id); }, [load]);
  const finish = async (id: number, done: boolean) => { await ask({ action: "finish", id, done }); await load(); };
  if (!r) return <main className="min-h-full bg-[#0b0804] p-6 text-stone-300">Opening the desk...</main>;
  if (!r.ok) return (
    <main className="min-h-full bg-[#0b0804] p-6 text-stone-200">
      <h1 className="font-display text-2xl text-amber-200">The maker&apos;s desk</h1>
      <p className="mt-2 text-sm">{r.error}.</p>
      {r.you ? <p className="mt-2 text-sm text-stone-400">If that is you, set OWNER_ID in Vercel to your player id: <code className="select-all rounded bg-veil/10 px-1 text-stone-100">{r.you}</code></p>
        : <p className="mt-2 text-sm text-stone-400">Sign in on the game&apos;s own page first, then come back here.</p>}
      <Link href="/" className="mt-4 inline-block rounded-lg btn-plain px-3 py-2 text-sm">To the game</Link>
    </main>
  );
  const d = r.desk, steps = funnel(d.tallies, today - days + 1), began = steps[0].n, most = Math.max(1, ...d.halls.map((h) => h[1]));
  const daily = Array.from({ length: days }, (_, i) => today - days + 1 + i).map((day) => ({ day, n: d.tallies.find((t) => t.day === day && t.what === "day")?.n ?? 0 })), top = Math.max(1, ...daily.map((x) => x.n));
  const notes = d.notes.filter((n) => old || !n.done);
  return (
    <main className="h-full overflow-y-auto bg-[#0b0804] text-stone-200">
      <div className="mx-auto max-w-4xl p-4 pb-16 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl text-amber-200">The maker&apos;s desk</h1>
          <span className="ml-auto flex gap-1" role="group" aria-label="How far back">{[7, 30, 60].map((n) => <button key={n} onClick={() => setDays(n)} aria-pressed={days === n} className={`rounded-lg px-3 py-1 text-sm ${days === n ? "btn-main" : "btn-plain"}`}>{n} days</button>)}</span>
          <button onClick={load} className="rounded-lg btn-plain px-3 py-1 text-sm">Refresh</button>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([["Towns saved online", d.towns.all], ["Played today", d.towns.day], ["Played this week", d.towns.week], ["Played this month", d.towns.month]] as const).map(([k, v]) => (
            <div key={k} className="frame p-3"><dt className="text-xs text-stone-400">{k}</dt><dd className="font-display text-3xl text-amber-100">{v}</dd></div>
          ))}
        </dl>
        <Box title="Notes from players" sub={`${d.notes.filter((n) => !n.done).length} to read`}>
          {notes.length === 0 && <p className="text-sm text-stone-400">Nothing waiting. Players write from Menu, Tell us.</p>}
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n.id} className={`rounded-xl border border-veil/10 tile p-3 ${n.done ? "opacity-60" : ""}`}>
                <div className="flex items-start gap-2 text-xs text-stone-400"><b className="text-amber-200">{KIND[n.kind]}</b><span className="min-w-0 flex-1">{n.town ?? (n.owner ? "A signed-in player" : "Not signed in")} · {new Date(n.at).toLocaleString()}</span>
                  <button onClick={() => finish(n.id, !n.done)} className="shrink-0 rounded btn-plain px-2 py-0.5">{n.done ? "Bring back" : "Done"}</button></div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{n.words}</p>
                <p className="mt-1 text-[11px] text-stone-500">{n.about}</p>
              </li>
            ))}
          </ul>
          <button onClick={() => setOld(!old)} className="mt-2 text-xs text-stone-400 underline">{old ? "Hide the ones that are done" : "Show the ones that are done"}</button>
        </Box>
        <Box title="How far new players get" sub={`Browsers that began a town in the last ${days} days, and the share of them that reached each step`}>
          {began === 0 ? <p className="text-sm text-stone-400">Nobody new yet.</p> : <ul className="space-y-1.5">{steps.map((s) => <Bar key={s.step} label={MILESTONES[s.step]} n={s.n} of={began} right={`${s.n}${s.step === "open" ? "" : ` · ${Math.round((s.n / began) * 100)}%`}`} />)}</ul>}
        </Box>
        <Box title="Browsers playing each day" sub={`Busiest day: ${Math.max(...daily.map((x) => x.n))}`}>
          <div className="flex h-28 items-end gap-0.5">{daily.map((x) => <span key={x.day} title={`${new Date(x.day * DAY_MS).toLocaleDateString(undefined, { timeZone: "UTC" })}: ${x.n}`} className="flex h-full flex-1 items-end"><span className="w-full rounded-t bg-sky-300/80" style={{ height: `${(x.n / top) * 100}%`, minHeight: 1 }} /></span>)}</div>
        </Box>
        <Box title="How big the towns are">
          {d.halls.length === 0 ? <p className="text-sm text-stone-400">No towns saved online yet.</p> : <ul className="space-y-1.5">{d.halls.map(([h, n]) => <Bar key={h} label={`Town Hall ${h}`} n={n} of={most} right={String(n)} />)}</ul>}
        </Box>
        <Box title="Faults in players' browsers">
          {d.faults.length === 0 ? <p className="text-sm text-stone-400">None reported.</p> : <ul className="space-y-1 text-sm">{d.faults.map((f) => <li key={f.words} className="flex gap-3"><span className="w-12 shrink-0 text-right tabular-nums text-amber-200">{f.n}×</span><span className="min-w-0 break-words">{f.words}<span className="text-xs text-stone-500"> · {new Date(f.last).toLocaleString()}</span></span></li>)}</ul>}
        </Box>
      </div>
    </main>
  );
}
