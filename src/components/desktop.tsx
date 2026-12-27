"use client";

// The desktop interface around the map: one row at the top that never grows, a
// column of labelled buttons on the left, and the panels they open. The phone
// has its own (phone.tsx); the build bar and the inspector are in ui.tsx.

import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  BUILDINGS, DEFAULT_PINS, buildersOf, MAX_PINS, RESOURCE_META, SEASONS, SEASON_META, STORE_GROUPS, WEATHER_META, WORLD_EVENTS,
  classCounts, contentmentOf, crestOf, goodStatus, madeBy, seasonAt, titleOf, usedBy, weatherAt, worldEventAt,
  type Analysis, type BuildingType, type Feature, type GameState, type Resource,
} from "@/game";
import { CrestBadge } from "./crest";
import { Glyph, Rich } from "./glyph";
import { canFill } from "./ledger";
import { ResIcon } from "./goods";
import type { MenuItem } from "./phone";
import { PANEL, fmt, fmtTime, moodFace, moodTone } from "./ui";

/** A roomy tooltip, shown at once beside or under what it explains. Mouse only: a tap goes straight to the button. */
export function Tip({ tip, side = "bottom", className, children }: { tip: ReactNode; side?: "bottom" | "right"; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const show = () => {
    const r = ref.current!.getBoundingClientRect();
    // Kept clear of the window's edges (the box is at most 256 px wide).
    setAt(side === "right" ? { x: r.right + 8, y: r.top } : { x: Math.max(8, Math.min(r.left, window.innerWidth - 264)), y: r.bottom + 8 });
  };
  return (
    <span ref={ref} className={className ?? "inline-flex"} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(); }} onPointerLeave={() => setAt(null)} onPointerDown={() => setAt(null)}>
      {children}
      {at && createPortal(
        <span role="tooltip" className="pointer-events-none fixed z-50 block w-max max-w-64 rounded-xl border border-veil/15 bg-slate-950/95 px-3 py-2 text-xs leading-relaxed text-stone-300 shadow-2xl" style={{ left: at.x, top: at.y }}>{tip}</span>,
        document.body)}
    </span>
  );
}

const roughly = (h: number) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} days`);

/** What a store is doing, in words. */
function outlook(r: Resource, amount: number, rate: number, storage: number): { text: string; tone: string } {
  const s = goodStatus(r, amount, rate, storage);
  switch (s.kind) {
    case "full": return { text: "Full: any more is wasted", tone: "text-amber-300" };
    case "low": return amount < 1 ? { text: "None left", tone: "text-rose-300" } : { text: `Runs out in ${roughly(s.hours)}`, tone: "text-rose-300" };
    case "empties": return { text: `Lasts about ${roughly(s.hours)}`, tone: "text-stone-400" };
    case "fills": return { text: `Full in ${roughly(s.hours)}`, tone: "text-stone-400" };
    default: return { text: r === "coins" && rate > 0 ? "Taxes and trade" : "Steady", tone: "text-stone-500" };
  }
}

const Rate = ({ v, className = "" }: { v: number; className?: string }) => (
  <span className={`tabular-nums ${v > 0.01 ? "text-emerald-400" : v < -0.01 ? "text-rose-400" : "text-stone-500"} ${className}`}>{v > 0.01 ? "+" : ""}{fmt(Math.abs(v) < 0.01 ? 0 : v)}/h</span>
);

const names = (types: BuildingType[]) => types.map((t) => BUILDINGS[t].name).join(", ");
/** Has the town any of this good, or anything making or using it? */
const known = (state: GameState, rates: Record<Resource, number>, r: Resource) => state.resources[r] >= 1 || Math.abs(rates[r]) > 0.01;
const lowGoods = (state: GameState, analysis: Analysis, rates: Record<Resource, number>) =>
  STORE_GROUPS.flatMap((g) => g.goods).filter((r) => goodStatus(r, state.resources[r], rates[r], analysis.storage).kind === "low");

function Good({ r, state, analysis, rates }: { r: Resource; state: GameState; analysis: Analysis; rates: Record<Resource, number> }) {
  const v = state.resources[r], rate = rates[r], look = outlook(r, v, rate, analysis.storage), kind = goodStatus(r, v, rate, analysis.storage).kind;
  return (
    <Tip className="inline-flex h-10 shrink-0 items-center gap-1.5 px-1.5" tip={<>
      <b className="text-sm text-stone-100">{RESOURCE_META[r].label}</b><br />
      {fmt(v)}{r !== "coins" && ` of ${fmt(analysis.storage)}`} · <Rate v={rate} /><br />
      <span className={look.tone}>{look.text}</span>
      {r !== "coins" && <><br />Made by: {names(madeBy(r))}</>}
    </>}>
      <ResIcon r={r} size={26} />
      <span className="flex flex-col leading-none">
        <span className={`text-sm font-semibold tabular-nums ${kind === "full" ? "text-amber-300" : kind === "low" ? "text-rose-300" : "text-stone-100"}`}>{fmt(v)}</span>
        <Rate v={rate} className="mt-1 text-[10px]" />
      </span>
    </Tip>
  );
}

const CHIP = "flex h-10 items-center gap-2 rounded-xl px-2.5 text-left transition";
const chipTone = (open: boolean, tone = "tile text-stone-200 hover:bg-veil/10") => `${tone} ${open ? "ring-1 ring-amber-300/60" : ""}`;
const Two = ({ a, b }: { a: ReactNode; b: ReactNode }) => (
  <span className="flex flex-col whitespace-nowrap leading-none"><span className="text-sm font-semibold tabular-nums">{a}</span><span className="mt-1 text-[10px] tabular-nums opacity-70">{b}</span></span>
);

export type TopPanel = "stores" | "season" | "mood" | "people" | "honours";

export function TopBar({ state, analysis, rates, now, pins, open, onOpen }: {
  state: GameState; analysis: Analysis; rates: Record<Resource, number>; now: number; pins: Resource[]; open: string | null; onOpen: (p: TopPanel) => void;
}) {
  const mood = contentmentOf(state);
  const count = (k: "strike" | "fire" | "flood") => state.buildings.filter((b) => b[k]).length;
  const strikes = count("strike"), fires = count("fire"), floods = count("flood");
  const trouble = [strikes && `✊ ${strikes} on strike`, fires && `🔥 ${fires} on fire`, floods && `🌊 ${floods} flooded`].filter(Boolean).join(" · ");
  const vacancies = analysis.workersNeeded - Math.round(analysis.workforce * analysis.workersNeeded);
  const free = buildersOf(state) - analysis.buildersBusy;
  const season = seasonAt(state, now), wx = WEATHER_META[weatherAt(state, now).kind];
  const low = lowGoods(state, analysis, rates);
  return (
    <header className="pointer-events-auto flex h-14 items-center gap-1.5 frame px-2 shadow-2xl backdrop-blur-md">
      <Tip className="shrink-0" tip={<><b className="text-stone-100">{state.name ?? "Edenbridge"}</b>, a {titleOf(state).name.toLowerCase()}.<br />See its titles and honours.</>}>
        <button onClick={() => onOpen("honours")} aria-pressed={open === "honours"} className="flex h-10 items-center gap-2 rounded-xl px-1.5 text-left hover:bg-veil/10">
          <CrestBadge crest={crestOf(state)} size={30} />
          <span className="flex flex-col leading-none">
            <span className="max-w-[11rem] truncate font-display text-lg leading-tight tracking-wide text-amber-200">{state.name ?? "Edenbridge"}</span>
            <span className="text-[11px] text-amber-200/70">{titleOf(state).name}</span>
          </span>
        </button>
      </Tip>
      {/* One line high: goods that do not fit wrap out of sight, and the Stores button beside them is always there. */}
      <div className="ml-1 flex h-10 min-w-0 flex-1 flex-wrap items-center gap-x-1.5 overflow-hidden border-l border-veil/10 pl-1">
          {(["coins", ...pins] as Resource[]).map((r) => <Good key={r} r={r} state={state} analysis={analysis} rates={rates} />)}
      </div>
      <Tip className="shrink-0" tip={low.length ? <>Running low: <span className="text-rose-300">{low.map((r) => RESOURCE_META[r].label.toLowerCase()).join(", ")}</span>.<br />Open the stores for everything the town holds.</> : "Everything the town holds, who makes it, and how long it will last."}>
        <button onClick={() => onOpen("stores")} aria-pressed={open === "stores"} className={`${CHIP} ${chipTone(open === "stores", "btn-gold text-amber-100")}`}>
          <span className="text-base"><Rich>📦</Rich></span><Two a="All goods" b={low.length ? <span className="font-semibold text-rose-300">{low.length} running low</span> : `room for ${fmt(analysis.storage)} each`} />
        </button>
      </Tip>
      <div className="ml-1 flex shrink-0 items-center gap-1.5 border-l border-veil/10 pl-2">
        <Tip tip={<><b className="text-stone-100">{SEASON_META[season.season].label}, year {season.year}</b><br />{SEASON_META[season.season].blurb}<br /><Rich>{wx.icon}</Rich> {wx.name}: {wx.effect.toLowerCase()}</>}>
          <button onClick={() => onOpen("season")} aria-pressed={open === "season"} className={`${CHIP} ${chipTone(open === "season")}`}>
            <span className="text-base"><Rich>{SEASON_META[season.season].icon}</Rich></span><Two a={SEASON_META[season.season].label} b={`${fmtTime((season.endsAt - now) / 1000)} left`} />
          </button>
        </Tip>
        <Tip tip={<><b className="text-stone-100">Mood {Math.round(mood)} of 100</b><br />{trouble && <><Rich>{trouble}</Rich><br /></>}Happy towns work faster. Below 25 a crew may strike.</>}>
          <button onClick={() => onOpen("mood")} aria-pressed={open === "mood"} className={`${CHIP} ${chipTone(open === "mood", trouble ? "bg-rose-500/25 text-rose-100 hover:bg-rose-500/35" : moodTone(mood))}`}>
            <span className="text-base"><Rich>{moodFace(mood)}</Rich></span><Two a={Math.round(mood)} b={<Rich>{[strikes && `✊${strikes}`, fires && `🔥${fires}`, floods && `🌊${floods}`].filter(Boolean).join(" ") || "Mood"}</Rich>} />
          </button>
        </Tip>
        <Tip tip={<><b className="text-stone-100">{analysis.residents} people</b><br />{analysis.idle} without work · {vacancies} empty jobs · {analysis.sick} ill<br />{analysis.buildersBusy} of {buildersOf(state)} builders busy</>}>
          <button onClick={() => onOpen("people")} aria-pressed={open === "people"}
            className={`${CHIP} ${chipTone(open === "people", analysis.idle > 0 && vacancies > 0 ? "bg-amber-400/20 text-amber-100 hover:bg-amber-400/30" : undefined)}`}>
            <span className="text-base"><Rich>👥</Rich></span>
            <Two a={analysis.residents} b={analysis.idle > 0 ? `${analysis.idle} idle` : vacancies > 0 ? `${vacancies} jobs empty` : "all at work"} />
            <span className="mx-0.5 h-6 w-px bg-veil/10" />
            <span className="text-base"><Rich>🔨</Rich></span><Two a={`${free} free`} b="Builders" />
          </button>
        </Tip>
      </div>
    </header>
  );
}

// ------------------------------------------------------------------ side menu

export interface RailItem { /** Shown once this part of the game is open (opening.ts). */ needs?: Feature; id: string; icon: string; label: string; tip: string; badge?: number; tone?: string; on: boolean; run: () => void }

export function SideMenu({ items: all, show, onZoom }: { show: (f: Feature) => boolean; items: RailItem[]; onZoom: (factor: number) => void }) {
  const items = all.filter((i) => !i.needs || show(i.needs));
  return (
    <nav aria-label="Main" className="no-scrollbar pointer-events-auto flex max-h-full w-[4.5rem] shrink-0 flex-col gap-0.5 overflow-y-auto frame p-1 shadow-2xl backdrop-blur-md">
      {items.map((i) => (
        <Tip key={i.id} side="right" className="block" tip={<><b className="text-stone-100">{i.label}</b><br />{i.tip}</>}>
          <button onClick={i.run} aria-pressed={i.on}
            className={`relative flex h-[3.125rem] w-full flex-col items-center justify-center gap-1 rounded-xl [@media(max-height:54rem)]:h-10 [@media(max-height:54rem)]:gap-0.5 leading-none transition ${i.on ? "chosen" : "text-stone-300 hover:bg-veil/10 hover:text-stone-100"}`}>
            <span className="grid h-[1.375rem] place-items-center text-xl leading-none"><Glyph id={i.id} fallback={i.icon} /></span>
            <span className="font-display text-[10px] font-semibold tracking-wide">{i.label}</span>
            {!!i.badge && <span className={`absolute right-1.5 top-0.5 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full px-1 text-[10px] font-bold text-white ${i.tone ?? "bg-amber-500"}`}>{i.badge}</span>}
          </button>
        </Tip>
      ))}
      <Tip side="right" className="mt-0.5 flex shrink-0 border-t border-veil/10 pt-1" tip="Zoom. The mouse wheel does the same, and dragging moves the map.">
        <button aria-label="Zoom out" onClick={() => onZoom(0.8)} className="h-8 flex-1 rounded-lg text-lg leading-none text-stone-200 hover:bg-veil/10">−</button>
        <button aria-label="Zoom in" onClick={() => onZoom(1.25)} className="h-8 flex-1 rounded-lg text-lg leading-none text-stone-200 hover:bg-veil/10">+</button>
      </Tip>
    </nav>
  );
}

const GROUPS: { id: MenuItem["group"]; label: string }[] = [{ id: "town", label: "Town hall" }, { id: "world", label: "Beyond the walls" }, { id: "game", label: "Game" }];

/** Everything else, each with a line saying what it is for. */
export function MenuPanel({ items: all, show, account, saved, onPick, onClose }: { show: (f: Feature) => boolean; items: MenuItem[]; account: ReactNode; saved: string; onPick: (i: MenuItem) => void; onClose: () => void }) {
  const items = all.filter((i) => !i.needs || show(i.needs));
  return (
    <aside className={PANEL}>
      <Head title="Menu" onClose={onClose} />
      {GROUPS.filter((g) => items.some((i) => i.group === g.id)).map((g) => (
        <section key={g.id} className="mt-3">
          <h3 className="mb-1 text-xs sect">{g.label}</h3>
          {items.filter((i) => i.group === g.id && !i.rail).map((i) => (
            <button key={i.label} onClick={() => onPick(i)} className={`flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-veil/10 ${i.tone === "rose" ? "text-rose-200" : "text-stone-100"}`}>
              <span className="tile grid size-8 shrink-0 place-items-center rounded-md text-base leading-none"><Glyph id={i.glyph ?? ""} fallback={i.icon} size={20} /></span>
              <span className="min-w-0"><span className="block text-sm leading-tight">{i.label}</span>{i.hint && <span className="block text-[11px] leading-tight text-stone-400">{i.hint}</span>}</span>
            </button>
          ))}
        </section>
      ))}
      <div className="mt-3">{account}</div>
      <p className="text-xs text-stone-500">{saved}</p>
    </aside>
  );
}

function Head({ title, note, onClose }: { title: ReactNode; note?: ReactNode; onClose: () => void }) {
  return (
    <div className="flex flex-wrap items-start justify-between">
      <div className="min-w-0 flex-1"><h2 className="font-display text-2xl text-amber-200">{title}</h2>{note && <p className="text-xs text-stone-400">{note}</p>}</div>
      <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      <div className="rule mt-1 basis-full" />
    </div>
  );
}

// --------------------------------------------------------------------- panels

export function StoresPanel({ state, analysis, rates, pins, onPins, onBuilding, onClose }: {
  state: GameState; analysis: Analysis; rates: Record<Resource, number>; pins: Resource[]; onPins: (p: Resource[]) => void; onBuilding: (t: BuildingType) => void; onClose: () => void;
}) {
  const missing = STORE_GROUPS.flatMap((g) => g.goods).filter((r) => !known(state, rates, r));
  const pin = (r: Resource) => onPins(pins.includes(r) ? pins.filter((p) => p !== r) : [...pins, r]);
  const makers = (r: Resource) => madeBy(r).map((t) => (
    <button key={t} onClick={() => onBuilding(t)} className="text-amber-300 hover:underline">{BUILDINGS[t].name}</button>
  ));
  return (
    <aside className={`${PANEL} sm:w-[27rem]`}>
      <Head title="Stores" onClose={onClose} note={<>Room for {fmt(analysis.storage)} of each. Warehouses and the Town Hall add more.</>} />
      <div className="mt-3 flex items-center gap-3 rounded-xl tile px-3 py-2">
        <ResIcon r="coins" size={32} />
        <span className="flex-1 text-sm font-semibold text-stone-100">Coins</span>
        <span className="font-semibold tabular-nums">{fmt(state.resources.coins)}</span><Rate v={rates.coins} className="w-16 text-right text-xs" />
      </div>
      {STORE_GROUPS.map((g) => {
        const goods = g.goods.filter((r) => known(state, rates, r));
        return goods.length > 0 && (
          <section key={g.id} className="mt-3">
            <h3 className="mb-1 text-xs sect">{g.name}</h3>
            {goods.map((r) => {
              const v = state.resources[r], look = outlook(r, v, rates[r], analysis.storage), kind = goodStatus(r, v, rates[r], analysis.storage).kind;
              const pinned = pins.includes(r), users = usedBy(r);
              return (
                <div key={r} className="group flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-veil/5">
                  <ResIcon r={r} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-stone-100">{RESOURCE_META[r].label}</span>
                      <span className={`text-[11px] ${look.tone}`}>{look.text}</span>
                    </div>
                    <div className="my-1 h-1 overflow-hidden rounded-full bg-veil/10">
                      <div className={`h-full rounded-full ${kind === "full" ? "bg-amber-400" : kind === "low" ? "bg-rose-400" : "bg-emerald-400/80"}`} style={{ width: `${Math.min(100, (v / analysis.storage) * 100)}%` }} />
                    </div>
                    <p className="truncate text-[11px] text-stone-500" title={users.length ? `Used by: ${names(users)}` : undefined}>
                      from {makers(r)}{users.length > 0 && <> · for {names(users)}</>}
                    </p>
                  </div>
                  <span className="w-14 text-right leading-tight"><span className="block text-sm font-semibold tabular-nums">{fmt(v)}</span><Rate v={rates[r]} className="text-[11px]" /></span>
                  <button onClick={() => pin(r)} aria-pressed={pinned} disabled={!pinned && pins.length >= MAX_PINS}
                    title={pinned ? "Take off the top bar" : pins.length >= MAX_PINS ? `The top bar holds ${MAX_PINS}: take one off first` : "Show in the top bar"}
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-base leading-none hover:bg-veil/10 disabled:opacity-30 ${pinned ? "text-amber-300" : "text-stone-500"}`}>{pinned ? "★" : "☆"}</button>
                </div>
              );
            })}
          </section>
        );
      })}
      {missing.length > 0 && (
        <section className="mt-3">
          <h3 className="mb-1 text-xs sect">Not in your town yet</h3>
          {missing.map((r) => <p key={r} className="flex items-center gap-2 px-2 py-0.5 text-xs text-stone-400"><ResIcon r={r} size={20} />{RESOURCE_META[r].label}: comes from the {makers(r)}</p>)}
        </section>
      )}
      <p className="mt-3 flex items-center justify-between text-xs text-stone-500">
        <span>★ keeps a good in the top bar, {MAX_PINS} at most.</span>
        {pins.join() !== DEFAULT_PINS.join() && <button onClick={() => onPins(DEFAULT_PINS)} className="text-stone-300 hover:underline">Reset</button>}
      </p>
    </aside>
  );
}

export function PeoplePanel({ state, analysis, now, onFill, onLedger, onSelect, onClose }: { state: GameState; analysis: Analysis; now: number; onFill: () => void; onLedger: () => void; onSelect: (id: number) => void; onClose: () => void }) {
  const short = state.buildings.flatMap((b) => { const r = analysis.reports.get(b.id); return r && b.level > 0 && r.jobs > r.staffed ? [{ b, r }] : []; }).sort((a, z) => z.r.jobs - z.r.staffed - (a.r.jobs - a.r.staffed));
  const sites = state.buildings.filter((b) => b.construction);
  const row = "flex w-full items-center justify-between gap-2 rounded-xl tile px-3 py-2 text-left text-sm hover:bg-veil/10";
  return (
    <aside className={PANEL}>
      <Head title="People and work" onClose={onClose} note={classCounts(state, analysis).filter((c) => c.n > 0).map((c) => `${c.n} ${c.name.toLowerCase()}`).join(" · ") || "Nobody lives here yet"} />
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[[[...analysis.reports.values()].reduce((n, r) => n + r.staffed, 0), "at work"], [analysis.idle, "idle"], [analysis.sick, "ill"], ...(analysis.soldiers ? [[analysis.soldiers, "soldiers"] as [number, string]] : [])].map(([n, l]) => (
          <div key={l} className="rounded-xl tile py-2"><div className="text-lg font-semibold tabular-nums">{n}</div><div className="text-[11px] text-stone-400">{l}</div></div>
        ))}
      </div>
      <h3 className="mb-1 mt-4 text-xs sect">Short of workers</h3>
      <div className="space-y-1">
        {short.length ? short.map(({ b, r }) => (
          <button key={b.id} onClick={() => onSelect(b.id)} className={row}><span>{BUILDINGS[b.type].name}</span><span className="tabular-nums text-amber-200">{r.staffed} of {r.jobs} ›</span></button>
        )) : <p className="text-sm text-stone-400">Every workplace is fully staffed.</p>}
      </div>
      {short.length > 0 && <p className="mt-1 text-xs text-stone-500">{analysis.idle > 0 ? `${analysis.idle} people are free.` : "Nobody is free. Build more homes to bring in workers."}</p>}
      <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
        <button onClick={onFill} disabled={!canFill(state, analysis)} className="min-h-10 rounded-xl btn-main px-2 disabled:cursor-not-allowed">Fill empty jobs</button>
        <button onClick={onLedger} className="min-h-10 rounded-xl btn-plain px-2">Open the ledger</button>
      </div>
      <h3 className="mb-1 mt-4 text-xs sect">Builders: {analysis.buildersBusy} of {buildersOf(state)} busy</h3>
      <div className="space-y-1">
        {sites.length ? sites.map((b) => (
          <button key={b.id} onClick={() => onSelect(b.id)} className={row}><span>{BUILDINGS[b.type].name}{b.level > 0 && ` to level ${b.construction!.toLevel}`}</span><span className="tabular-nums text-stone-400">{fmtTime((b.construction!.endsAt - now) / 1000)} ›</span></button>
        )) : <p className="text-sm text-stone-400">All are free to build or upgrade.</p>}
      </div>
    </aside>
  );
}

export function SeasonPanel({ state, now, onClose }: { state: GameState; now: number; onClose: () => void }) {
  const season = seasonAt(state, now), wx = weatherAt(state, now), wm = WEATHER_META[wx.kind], we = worldEventAt(now), wd = we && WORLD_EVENTS[we.id];
  return (
    <aside className={PANEL}>
      <Head title={`${SEASON_META[season.season].icon} ${SEASON_META[season.season].label}`} note={`Year ${season.year} · ${fmtTime((season.endsAt - now) / 1000)} left`} onClose={onClose} />
      <p className="mt-2 text-sm text-stone-200">{SEASON_META[season.season].blurb}</p>
      <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300"><b className="text-stone-100"><Rich>{wm.icon}</Rich> {wm.name}</b> for {fmtTime((wx.endsAt - now) / 1000)}<br />{wm.effect}</p>
      {wd && we && <p className="mt-2 rounded-xl bg-amber-300/10 p-3 text-sm text-stone-300"><b className="text-amber-100"><Rich>{wd.icon}</Rich> {wd.name}</b> for {fmtTime((we.endsAt - now) / 1000)}<br />{wd.text}</p>}
      <h3 className="mb-1 mt-4 text-xs sect">Coming next</h3>
      {[1, 2, 3].map((k) => { const m = SEASON_META[SEASONS[(season.index + k) % 4]]; return <p key={k} className="mb-1.5 text-xs leading-snug text-stone-400"><b className="text-stone-200"><Rich>{m.icon}</Rich> {m.label}.</b> {m.blurb}</p>; })}
    </aside>
  );
}
