"use client";

// The phone interface. The town is the screen: one thin strip of stores at the
// top, one row of tabs at the bottom, and everything else in a sheet that opens
// from a tab, one at a time. Tapping the map closes the sheet (Game.tsx).

import { useSyncExternalStore, type ReactNode } from "react";
import {
  BASIC_RESOURCES, BUILDINGS, buildersOf, studiesOf, RESOURCES, RESOURCE_META, SEASON_META, TECHS, WEATHER_META, contentmentOf, crestOf, currentGoal, favoursReady, goalMet, jobsReady, nextClaim, seasonAt, titleOf, upgradeCost, weatherAt,
  opened, type Feature,
  type Analysis, type BuildingType, type GameState, type Resource,
} from "@/game";
import { CrestBadge } from "./crest";
import { ResIcon } from "./goods";
import { Cost, PANEL, fmt, fmtTime, moodFace, ordersReady } from "./ui";

/** A narrow screen, or a phone on its side (wide, but too short for the desktop layout). */
const PHONE = "(max-width: 639px), (max-height: 500px) and (pointer: coarse)";
export const isPhone = () => window.matchMedia(PHONE).matches;
const watch = (f: () => void) => {
  const m = window.matchMedia(PHONE);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
export const usePhone = () => useSyncExternalStore(watch, isPhone, () => false);

export type MenuItem = { /** Shown once this part of the game is open (opening.ts). */ needs?: Feature; group: "town" | "world" | "game"; icon: string; label: string; /** A shorter label for the phone's grid. */ short?: string; /** What it is for, in the desktop menu. */ hint?: string; /** Already in the desktop side menu. */ rail?: boolean; tone: "sky" | "amber" | "emerald" | "rose"; run: () => void };
export type PhoneTab = "build" | "orders" | "notices" | "town" | "more";

/** Shorter than fmt: the strip has about 45 px for each number. */
const short = (n: number) => (n >= 999_500 ? `${(n / 1e6).toFixed(1)}M` : n >= 10_000 ? `${Math.round(n / 1e3)}k` : n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1)}k` : `${Math.floor(n)}`);

const shownResources = (state: GameState, rates: Record<Resource, number>) =>
  RESOURCES.filter((r) => BASIC_RESOURCES.includes(r) || state.resources[r] >= 1 || Math.abs(rates[r]) > 0.01);

/** The stores in one thin line. Tapping it opens the Town sheet, which has the names and the rates. */
export function PhoneStrip({ state, analysis, rates, onOpen }: { state: GameState; analysis: Analysis; rates: Record<Resource, number>; onOpen: () => void }) {
  return (
    <button onClick={onOpen} aria-label="Stores: open the town sheet"
      className="no-scrollbar pointer-events-auto flex h-7 w-full shrink-0 items-center justify-between gap-2 overflow-x-auto rounded-full bg-slate-950/65 px-2.5 shadow-lg backdrop-blur-md">
      {shownResources(state, rates).map((r) => {
        const capped = r !== "coins" && state.resources[r] >= analysis.storage - 0.5;
        return (
          <span key={r} className="flex shrink-0 items-center gap-1">
            <ResIcon r={r} size={17} />
            <span className={`text-xs font-semibold tabular-nums ${capped ? "text-amber-300" : "text-stone-100"}`}>{short(state.resources[r])}</span>
          </span>
        );
      })}
    </button>
  );
}

/** How many notices want an answer: advice, someone at the gate, a choice, a raid, a gift or a reward to collect. */
export const noticeCount = (state: GameState, analysis: Analysis, advice: number, now: number) =>
  advice + (state.visitor ? 1 : 0) + (state.dilemma ? 1 : 0) + (state.weds?.ask ? 1 : 0) + (state.vale?.ask || state.vale?.band ? 1 : 0) + (state.raid ? 1 : 0) + (state.lord && ["envoy", "spy", "march", "won"].includes(state.lord.stage) ? 1 : 0)
  + (nextClaim(state, now).available && opened(state, analysis.townhallLevel, "daily") ? 1 : 0) + (currentGoal(state) && goalMet(state, analysis) ? 1 : 0) + jobsReady(state, analysis) + favoursReady(state);

export function PhoneTabs({ state, analysis, advice, open, onTab, now }: {
  state: GameState; analysis: Analysis; advice: number; open: PhoneTab | null; onTab: (t: PhoneTab) => void; now: number;
}) {
  const trouble = state.buildings.filter((b) => b.strike || b.fire || b.flood).length;
  const tabs: { id: PhoneTab; icon: string; label: string; badge?: number; tone?: string }[] = [
    { id: "build", icon: "🔨", label: "Build" },
    ...(!opened(state, analysis.townhallLevel, "orders") ? [] : [{ id: "orders" as const, icon: state.fair?.order ? "🍂" : "📜", label: state.fair?.order ? "Fair" : "Orders", badge: ordersReady(state), tone: "bg-emerald-500" }]),
    { id: "notices", icon: "📋", label: "Notices", badge: noticeCount(state, analysis, advice, now), tone: "bg-amber-500" },
    { id: "town", icon: moodFace(contentmentOf(state)), label: "Town", badge: trouble, tone: "bg-rose-500" },
    { id: "more", icon: "☰", label: "More" },
  ];
  return (
    <nav aria-label="Main" className="pointer-events-auto flex h-12 w-full shrink-0 rounded-2xl bg-slate-950/75 shadow-2xl backdrop-blur-md">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onTab(t.id)} aria-pressed={open === t.id}
          className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl leading-none ${open === t.id ? "bg-amber-300/20 text-amber-100" : "text-stone-300"}`}>
          <span className="text-lg leading-none">{t.icon}</span>
          <span className="text-[10px]">{t.label}</span>
          {!!t.badge && <span className={`absolute left-1/2 top-0.5 ml-2 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-white ${t.tone}`}>{t.badge}</span>}
        </button>
      ))}
    </nav>
  );
}

function SheetHead({ title, note, onClose }: { title: ReactNode; note?: ReactNode; onClose: () => void }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="flex min-w-0 items-center gap-2 font-display text-lg text-amber-100">{title}</h2>
      {note && <span className="ml-auto shrink-0 text-xs text-stone-400">{note}</span>}
      <button onClick={onClose} aria-label="Close" className="-mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-stone-400">✕</button>
    </div>
  );
}

/** Everything the desktop top bar says, with names. */
export function TownSheet({ state, analysis, rates, now, onMood, onResearch, onClose }: {
  state: GameState; analysis: Analysis; rates: Record<Resource, number>; now: number; onMood: () => void; onResearch: () => void; onClose: () => void;
}) {
  const study = studiesOf(state).sort((a, b) => a.endsAt - b.endsAt)[0];
  const season = seasonAt(state, now), weather = WEATHER_META[weatherAt(state, now).kind];
  const vacancies = analysis.workersNeeded - Math.round(analysis.workforce * analysis.workersNeeded);
  const count = (k: "strike" | "fire" | "flood") => state.buildings.filter((b) => b[k]).length;
  const trouble = [count("strike") && `✊ ${count("strike")} on strike`, count("fire") && `🔥 ${count("fire")} on fire`, count("flood") && `🌊 ${count("flood")} flooded`].filter(Boolean).join(" · ");
  const row = "flex min-h-9 w-full items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-1.5 text-left text-sm";
  return (
    <aside className={PANEL}>
      <SheetHead onClose={onClose} note={titleOf(state).name} title={<><CrestBadge crest={crestOf(state)} size={24} /><span className="truncate">{state.name ?? "Edenbridge"}</span></>} />
      <div className="grid grid-cols-3 gap-1.5">
        {shownResources(state, rates).map((r) => {
          const capped = r !== "coins" && state.resources[r] >= analysis.storage - 0.5, rate = rates[r];
          return (
            <div key={r} className="flex items-center gap-1.5 rounded-xl bg-white/5 px-2 py-1.5 text-xs">
              <ResIcon r={r} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10px] leading-tight text-stone-400">{RESOURCE_META[r].label}{capped ? " · full" : ""}</span>
                <span className="flex justify-between gap-1 leading-tight tabular-nums">
                  <span className={`font-semibold ${capped ? "text-amber-300" : "text-stone-100"}`}>{short(state.resources[r])}</span>
                  <span className={rate > 0 ? "text-emerald-400" : rate < 0 ? "text-rose-400" : "text-stone-500"}>{rate > 0 ? "+" : ""}{fmt(rate)}</span>
                </span>
              </span>
            </div>
          );
        })}
      </div>
      <p className="mb-2 mt-1 text-[11px] text-stone-500">Coloured numbers are the change per hour. Storage holds {fmt(analysis.storage)} of each.</p>
      <div className="space-y-1">
        {trouble && <button onClick={onMood} className={`${row} bg-rose-500/20 text-rose-100`}>{trouble}<span>›</span></button>}
        <button onClick={onMood} className={row}><span>{moodFace(contentmentOf(state))} Contentment</span><span className="tabular-nums text-stone-300">{Math.round(contentmentOf(state))} / 100 ›</span></button>
        <button onClick={onResearch} className={row}><span>📚 Research</span><span className={`truncate text-right ${study ? "text-stone-300" : "text-sky-300"}`}>{study ? `${TECHS[study.id].name}, ${fmtTime((study.endsAt - now) / 1000)}` : "Pick a study"} ›</span></button>
        <div className={row}><span>👥 {analysis.residents} residents</span><span className="text-right text-stone-300">{[analysis.idle > 0 && `${analysis.idle} idle`, vacancies > 0 && `${vacancies} jobs empty`, analysis.sick > 0 && `${analysis.sick} ill`].filter(Boolean).join(" · ") || "all at work"}</span></div>
        <div className={row}><span>🔨 Builders</span><span className="tabular-nums text-stone-300">{analysis.buildersBusy} of {buildersOf(state)} busy</span></div>
        <div className={row}><span>{SEASON_META[season.season].icon} {SEASON_META[season.season].label}</span><span className="text-right text-stone-300">{weather.icon} {weather.name} · {fmtTime((season.endsAt - now) / 1000)} left</span></div>
      </div>
    </aside>
  );
}

const GROUPS: { id: MenuItem["group"]; label: string }[] = [{ id: "town", label: "Town hall" }, { id: "world", label: "Beyond the walls" }, { id: "game", label: "Game" }];

/** The menu as a grid of icons, in groups. */
export function MoreSheet({ items: all, show, onPick, account, onZoom, onClose }: { show: (f: Feature) => boolean; items: MenuItem[]; onPick: (i: MenuItem) => void; account: ReactNode; onZoom: (factor: number) => void; onClose: () => void }) {
  const items = all.filter((i) => !i.needs || show(i.needs));
  return (
    <aside className={PANEL}>
      <SheetHead title="More" onClose={onClose} />
      {GROUPS.filter((g) => items.some((i) => i.group === g.id)).map((g) => (
        <section key={g.id} className="mb-2">
          <h3 className="mb-1 text-[11px] text-stone-400">{g.label}</h3>
          <div className="grid grid-cols-5 gap-1.5">
            {items.filter((i) => i.group === g.id).map((i) => (
              <button key={i.label} onClick={() => onPick(i)} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1.5 text-center text-[11px] leading-tight ${i.tone === "rose" ? "bg-rose-500/15 text-rose-200" : "bg-white/5 text-stone-200"}`}>
                <span className="text-lg leading-none">{i.icon}</span>{i.short ?? i.label}
              </button>
            ))}
          </div>
        </section>
      ))}
      <div className="mb-3 flex items-center justify-between text-xs text-stone-400">
        <span>Zoom (or pinch the map)</span>
        <span className="flex gap-1.5">
          <button aria-label="Zoom out" onClick={() => onZoom(0.8)} className="h-9 w-11 rounded-xl bg-white/5 text-lg text-stone-100">−</button>
          <button aria-label="Zoom in" onClick={() => onZoom(1.25)} className="h-9 w-11 rounded-xl bg-white/5 text-lg text-stone-100">+</button>
        </span>
      </div>
      {account}
    </aside>
  );
}

/** While placing: what it is, what it costs and what it does, in the space of the tabs. "Details" opens the full card. */
export function PlacingBar({ plan, state, type, details, onDetails, onDone }: { /** The switch between building now and planning. */ plan?: React.ReactNode; state: GameState; type: BuildingType; details: boolean; onDetails: () => void; onDone: () => void }) {
  const def = BUILDINGS[type];
  return (
    <div className="pointer-events-auto w-full rounded-2xl bg-slate-950/80 px-3 py-2 text-stone-200 shadow-2xl backdrop-blur-md">
      <div className="flex items-center gap-2">
        <span className="truncate text-sm font-semibold text-amber-100">{def.name}</span>
        <Cost cost={upgradeCost(type, 1)} have={state.resources} />
        <button onClick={onDetails} aria-pressed={details} className="ml-auto h-8 shrink-0 rounded-lg bg-white/10 px-2.5 text-xs">{details ? "Less" : "Details"}</button>
        <button onClick={onDone} className="h-8 shrink-0 rounded-lg bg-amber-400 px-3 text-xs font-semibold text-slate-950">Done</button>
      </div>
      {plan ? <div className="mt-1.5 flex items-center gap-2">{plan}{!details && <p className="line-clamp-2 text-[11px] leading-snug text-stone-400">{def.blurb}</p>}</div>
        : !details && <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-stone-400">{def.blurb}</p>}
    </div>
  );
}
