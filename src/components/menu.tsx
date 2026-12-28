"use client";

// The menu, the same on a desktop and a phone: what is worth doing now, the
// player's own favourites, and everything else behind four tabs, so that it
// never has to be scrolled. The hands-on things (game/things.ts) are not in it:
// they have a page of their own, which one button opens.

import { useState, type ReactNode } from "react";
import {
  DOINGS, DOING_IDS, knows, thingAt, thingOf, thingOpen, thingWhere,
  type Analysis, type DayItem, type DayShow, type Feature, type GameState, type DoingId,
} from "@/game";
import { Glyph, Mark } from "./glyph";
import { PanelHead } from "./places";
import { PANEL } from "./ui";

export type MenuGroup = "town" | "land" | "world" | "game" | "things";
export interface MenuItem {
  /** Kept among the favourites by this name: never change one. */
  id: string;
  /** Shown once this part of the game is open (opening.ts). */
  needs?: Feature;
  group: MenuGroup;
  icon: string;
  /** Its line drawing (glyph.tsx). */
  glyph?: string;
  label: string;
  /** A shorter label for the small tiles. */
  short?: string;
  /** How many things wait there. */
  badge?: number;
  /** What it is for. */
  hint?: string;
  /** Already in the desktop side menu. */
  rail?: boolean;
  /** Opens this hands-on thing; every other item has a `run`. */
  thing?: DoingId;
  run?: () => void;
}
/** Something worth doing this minute. */
export interface NowItem { id: string; icon: string; label: string; /** What it opens, when it is of the day's list; else the panel of its name. */ day?: DayShow }

/** The line drawing of each hands-on thing. */
export const DOING_GLYPH: Record<DoingId, string> = {
  walk: "boots", play: "target", treasure: "path", contest: "trophy", ofday: "star", challenge: "flag", court: "scales", mine: "pick", lantern: "lantern", games: "trophy", dice: "wager", boat: "ship", band: "lyre", maze: "leaf", clock: "clock", under: "door", sale: "medal", stars: "moon",
};

export const MAX_FAVS = 5;
const TABS: { id: MenuGroup; label: string }[] = [{ id: "town", label: "Town" }, { id: "land", label: "Land" }, { id: "world", label: "World" }, { id: "game", label: "Game" }];
const Tile = ({ i, on, onPick }: { i: MenuItem; on?: boolean; onPick: () => void }) => (
  <button onClick={onPick} aria-pressed={on} className={`relative flex min-h-[3.125rem] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 text-center text-[11px] leading-tight ${on ? "chosen" : "tile text-stone-200 hover:bg-veil/10"}`}>
    <Glyph id={i.glyph ?? ""} fallback={i.icon} size={20} />{i.short ?? i.label}
    {!!i.badge && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">{i.badge}</span>}
  </button>
);

export function Menu({ items: all, show, phone, now, onNow, left, favs, onFavs, onThings, onPick, account, onZoom, onClose }: {
  items: MenuItem[]; show: (f: Feature) => boolean; phone: boolean; /** What is worth doing now. */ now: NowItem[]; onNow: (n: NowItem) => void; /** Hands-on things with a go left today. */ left: number;
  favs: string[]; onFavs: (ids: string[]) => void; onThings: () => void; onPick: (i: MenuItem) => void; account: ReactNode; /** Phone only: the desktop has it in the side menu. */ onZoom?: (factor: number) => void; onClose: () => void;
}) {
  const [tab, setTab] = useState<MenuGroup>("town"), [picking, setPicking] = useState(false), [about, setAbout] = useState("");
  const items = all.filter((i) => !i.needs || show(i.needs)), mine = favs.flatMap((id) => items.find((i) => i.id === id) ?? []);
  const here = items.filter((i) => i.group === tab && (phone || picking || !i.rail)), full = favs.length >= MAX_FAVS;
  const flip = (i: MenuItem) => { if (favs.includes(i.id)) onFavs(favs.filter((f) => f !== i.id)); else if (!full) onFavs([...favs, i.id]); };
  return (
    <aside className={PANEL}>
      <div className="flex items-center gap-1">
        <h2 className="flex-1 font-display text-xl text-amber-200">{phone ? "More" : "Menu"}</h2>
        <button onClick={() => setPicking(!picking)} aria-pressed={picking} className={`min-h-8 rounded-lg px-2 text-xs ${picking ? "btn-main font-semibold" : "text-amber-200 hover:bg-veil/10"}`}>{picking ? "Done" : "☆ Choose favourites"}</button>
        <button onClick={onClose} aria-label="Close" className="min-h-8 rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      {now.length > 0 && (
        <section aria-label="Worth doing now" className="mt-1.5 flex gap-1.5">
          {now.slice(0, 3).map((n) => (
            <button key={n.id} onClick={() => onNow(n)} className="flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl btn-gold px-1.5 py-1 text-left text-[11px] leading-tight"><Mark e={n.icon} size={16} /><span className="min-w-0">{n.label}</span></button>
          ))}
        </section>
      )}
      {picking ? <p className="mt-2 text-xs text-stone-300">Tap what you open often, and it stays at the top of the menu. {favs.length} of {MAX_FAVS} chosen.</p>
        : mine.length > 0 && <section aria-label="Favourites" className="mt-1.5 grid grid-cols-5 gap-1.5">{mine.map((i) => <Tile key={i.id} i={i} onPick={() => onPick(i)} />)}</section>}
      <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-xl tile p-1">
        {TABS.map((t) => <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className={`rounded-lg py-1.5 text-xs ${tab === t.id ? "chosen font-medium" : "text-stone-300 hover:bg-veil/10"}`}>{t.label}</button>)}
      </div>
      {tab === "town" && !picking && (
        <button onClick={onThings} className="mt-1.5 flex min-h-10 w-full items-center gap-2 rounded-xl tile px-3 py-1.5 text-left text-sm text-amber-100 hover:bg-veil/10">
          <Glyph id="target" fallback="🎯" size={20} /><span className="flex-1">Things to do</span><span className="text-xs text-stone-300">{left > 0 ? `${left} left today` : "All done for today"} ›</span>
        </button>
      )}
      {phone || picking ? (
        <div className="mt-1.5 grid grid-cols-5 gap-1.5">
          {here.map((i) => <Tile key={i.id} i={i} on={picking ? favs.includes(i.id) : undefined} onPick={() => (picking ? flip(i) : onPick(i))} />)}
          {picking && tab === "town" && items.filter((i) => i.group === "things").map((i) => <Tile key={i.id} i={i} on={favs.includes(i.id)} onPick={() => flip(i)} />)}
        </div>
      ) : (
        <div onMouseLeave={() => setAbout("")}>
          <div className="mt-1.5 grid grid-cols-2 gap-x-1">
            {here.map((i) => (
              <button key={i.id} onClick={() => onPick(i)} onMouseEnter={() => setAbout(i.hint ?? "")} onFocus={() => setAbout(i.hint ?? "")} className="flex min-w-0 items-center gap-2 rounded-xl px-1.5 py-1 text-left text-[13px] leading-tight text-stone-100 hover:bg-veil/10">
                <span className="tile grid size-8 shrink-0 place-items-center rounded-md text-base leading-none"><Glyph id={i.glyph ?? ""} fallback={i.icon} size={20} /></span>{i.label}
              </button>
            ))}
          </div>
          {/* Always two lines high, so nothing moves under the mouse. */}
          <p className="mt-1.5 min-h-8 px-1.5 text-xs leading-4 text-stone-400">{about}</p>
        </div>
      )}
      {tab === "game" && !picking && (
        <div className="mt-2">
          {onZoom && (
            <div className="mb-2 flex items-center justify-between text-xs text-stone-400">
              <span>Zoom (or pinch the map)</span>
              <span className="flex gap-1.5">
                <button aria-label="Zoom out" onClick={() => onZoom(0.8)} className="h-9 w-11 rounded-xl tile text-lg text-stone-100">−</button>
                <button aria-label="Zoom in" onClick={() => onZoom(1.25)} className="h-9 w-11 rounded-xl tile text-lg text-stone-100">+</button>
              </span>
            </div>
          )}
          {account}
        </div>
      )}
    </aside>
  );
}

/** Every hands-on thing in the town: what it is, where it is, and what brings those still to come. */
export function ThingsPanel({ state, analysis, day, onToday, onOpen, onWhere, onClose }: { state: GameState; analysis: Analysis; day: DayItem[]; onToday: () => void; onOpen: (id: DoingId) => void; onWhere: (building: number) => void; onClose: () => void }) {
  const goes = (id: DoingId) => day.filter((d) => thingOf(d.id) === id).reduce((n, d) => n + d.left, 0);
  const daily = (id: DoingId) => day.some((d) => thingOf(d.id) === id);
  const open = DOING_IDS.filter((id) => thingOpen(state, analysis, id)).sort((a, b) => goes(b) - goes(a) ? (goes(b) > 0 ? 1 : 0) - (goes(a) > 0 ? 1 : 0) : 0), shut = DOING_IDS.filter((id) => !open.includes(id));
  return (
    <aside className={PANEL}>
      <PanelHead title="Things to do" onClose={onClose} />
      {state.challenge && <p className="mt-2 text-sm text-stone-300">These are in your own town. This one has a clock to beat.</p>}
      <button onClick={onToday} className="mt-2 flex min-h-9 w-full items-center gap-2 rounded-xl tile px-3 text-left text-sm text-amber-100 hover:bg-veil/10"><Glyph id="week" fallback="📅" size={18} /><span className="flex-1">Today’s list and the daily gift</span>›</button>
      <ul className="mt-2 space-y-1.5">
        {open.map((id) => {
          const t = DOINGS[id], at = thingAt(state, id), n = goes(id);
          return (
            <li key={id} className="flex items-center gap-2 rounded-xl tile p-2">
              <span aria-hidden className="grid w-6 shrink-0 place-items-center"><Mark e={t.icon} size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2 text-sm font-medium text-stone-100">{t.title}{!knows(state, id) && <span className="rounded bg-amber-500 px-1 text-[10px] font-bold leading-4 text-white">New</span>}</span>
                <span className="block text-xs leading-tight text-stone-300">{t.what}</span>
                <span className="mt-0.5 block text-[11px] leading-tight text-stone-400">
                  {at ? <button onClick={() => onWhere(at.id)} className="text-amber-200 underline decoration-amber-200/40 underline-offset-2">{thingWhere(state, id)}</button> : thingWhere(state, id)}{n > 0 ? ` · ${n} left today` : daily(id) ? " · done for today" : ""}
                </span>
              </span>
              <button onClick={() => onOpen(id)} className="min-h-9 shrink-0 rounded-lg btn-gold px-2.5 text-xs">Open</button>
            </li>
          );
        })}
      </ul>
      {shut.length > 0 && !state.challenge && (
        <section className="mt-3">
          <h3 className="text-xs sect">Still to come</h3>
          <ul className="mt-1">{shut.map((id) => <li key={id} className="flex items-center gap-2 py-1 text-xs text-stone-400"><Mark e={DOINGS[id].icon} size={16} /><span className="flex-1">{DOINGS[id].title}</span><span className="text-right">{DOINGS[id].needs}</span></li>)}</ul>
        </section>
      )}
    </aside>
  );
}
