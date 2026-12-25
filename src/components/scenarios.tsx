"use client";

// Scenarios (game/scenarios.ts): the list to pick from, the card shown in a
// scenario town, and how it ended.

import { useEffect, useState } from "react";
import { madeRules, sameMade, TROUBLES, type Made, ALL_STARS, DAY_MS, FORMS, SCENARIOS, SCENARIO_IDS, dayOf, rulesOf, todayRules, type Scenario, nextTrouble, scenarioEnds, scenarioOf, starsNow, todayShare, type Analysis, type GameState, type ScenarioId } from "@/game";
import { fmtTime } from "./ui";
import { ShareButton } from "./share";
import { madeLink, readMade } from "./codes";
import { Maker, putOnShelf, shelf, takeOffShelf } from "./maker";
import { SpriteThumb } from "./thumb";
import { DO } from "./ventures";

/** Each scenario town is saved here, by its id, never in the player's own save. */
export const scenarioKey = (id: ScenarioId) => `edenbridge.scenario.${id}`;
const STARS_KEY = "edenbridge.scenario.stars";
type Won = Partial<Record<ScenarioId, number>>;
export const starsWon = (): Won => { try { return (JSON.parse(localStorage.getItem(STARS_KEY) ?? "{}") as Won | null) ?? {}; } catch { return {}; } };
/** Scenarios with a star at least: their prizes may stand in the town (looks.ts). */
export const prizesWon = () => ([...SCENARIO_IDS, "daily"] as ScenarioId[]).filter((id) => (starsWon()[id] ?? 0) > 0);
/** How the town of the day went: the day, the best that day, and how many days in a row have had a star. */
export interface TodayRecord { day: number; stars: number; run: number; /** The best try, to send to a friend. */ share?: string }
const TODAY_KEY = "edenbridge.today";
export const todayRecord = (): TodayRecord | null => { try { return JSON.parse(localStorage.getItem(TODAY_KEY) ?? "null") as TodayRecord | null; } catch { return null; } };
/** The run as it stands on `day`: a day missed ends it. */
export const runOn = (r: TodayRecord | null, day: number) => (r && r.day >= day - 1 ? r.run : 0);
function keepToday(day: number, stars: number, share?: (run: number) => string): boolean {
  const old = todayRecord();
  if (old && (old.day > day || (old.day === day && stars <= old.stars))) return false;
  const before = old?.day === day ? old.run - (old.stars > 0 ? 1 : 0) : runOn(old, day);
  const run = stars > 0 ? before + 1 : before;
  localStorage.setItem(TODAY_KEY, JSON.stringify({ day, stars, run, share: share?.(run) }));
  return stars > 0;
}
/** Keeps the best; says whether this one beat it. The town of the day is only measured against the same day. */
export function keepStars(id: ScenarioId, stars: number, day?: number, share?: (run: number) => string): boolean {
  if (day !== undefined) { const best = keepToday(day, stars, share); keepStars(id, stars); return best; }
  const won = starsWon();
  if (stars <= (won[id] ?? 0)) return false;
  localStorage.setItem(STARS_KEY, JSON.stringify({ ...won, [id]: stars }));
  return true;
}
/** The address that opens the town of the day (Game.tsx reads it). */
export const todayLink = () => `${location.origin}/?today`;
const underWay = (id: ScenarioId, day?: number) => { try { const s = JSON.parse(localStorage.getItem(scenarioKey(id)) ?? "null") as GameState | null; return !!s && !scenarioOf(s)?.over && scenarioOf(s)?.day === day; } catch { return false; } };
const lasts = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`);

function Stars({ n, size = "text-lg" }: { n: number; size?: string }) {
  return <span className={size} role="img" aria-label={`${n} of 3 stars`}>{[0, 1, 2].map((i) => <span key={i} className={i < n ? "text-amber-300" : "text-white/20"}>★</span>)}</span>;
}
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/95 p-4 text-stone-200 shadow-2xl">{children}</div>
    </div>
  );
}

/** One of them, to start or to go back to. */
function Choice({ id, c, stars, sub, on, here, onStart, onResume, lit, share, shareLabel, extra }: { shareLabel?: string; extra?: React.ReactNode; id: ScenarioId; c: Scenario; stars: number; sub: string; on: boolean; here: boolean; onStart: (id: ScenarioId) => void; onResume: (id: ScenarioId) => void; lit?: boolean; share?: string }) {
  const prize = Object.values(FORMS.ornament!).find((f) => f.prize === id);
  return (
            <li className={`rounded-xl border p-3 ${lit ? "border-amber-300/50 bg-amber-300/10" : "border-white/10 bg-white/5"}`}>
              <div className="flex items-start gap-2">
                <span className="text-2xl" aria-hidden>{c.icon}</span>
                <div className="min-w-0 flex-1"><b className="block text-amber-100">{c.name}</b><span className="text-xs text-stone-400">{sub}</span></div>
                <Stars n={stars} />
                {prize && <span className={`-my-1 shrink-0 ${stars ? "" : "opacity-45 grayscale"}`} title={`One star wins an ornament for your town: ${prize.name.toLowerCase()}`}><SpriteThumb id={prize.key} w={38} h={42} /></span>}
              </div>
              <p className="mt-2 text-sm">{c.story}</p>
              <p className="mt-1 text-sm font-medium text-amber-50">{c.task}</p>
              <details className="mt-2 text-xs text-stone-300"><summary className="cursor-pointer text-stone-200">Stars and advice</summary>
                <ul className="mt-1 space-y-1">{c.stars.map((x) => <li key={x.text}><span className="text-amber-300">★</span> {x.text}</li>)}{c.tips.map((x) => <li key={x}>• {x}</li>)}</ul>
              </details>
              <div className="flex gap-2">
                {on && <button onClick={() => onResume(id)} className={DO}>Carry on</button>}
                <button onClick={() => onStart(id)} className={on ? "mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20" : DO}>{on || here ? "Start over" : stars && lit ? "Play it again" : "Start"}</button>
              </div>
              {share && <ShareButton text={share} label={shareLabel ?? "📣 Share today's result"} quiet />}
              {extra}
            </li>
  );
}

export function ScenarioPicker({ here, hereMade, sent, onStart, onResume, onClose }: { here: ScenarioId | null; /** The made one being played. */ hereMade?: Made; /** One a friend's link opened, or "bad" if it could not be read. */ sent?: Made | "bad" | null; onStart: (id: ScenarioId, made?: Made) => void; onResume: (id: ScenarioId) => void; onClose: () => void }) {
  const [opened] = useState(() => Date.now()), today = dayOf(opened), rec = todayRecord(), run = runOn(rec, today);
  const [view, setView] = useState<"list" | "make">("list"), [change, setChange] = useState<Made | null>(null);
  const won = starsWon(), total = SCENARIO_IDS.reduce((n, id) => n + (won[id] ?? 0), 0);
  const shelfHere = <Shelf here={hereMade} sent={sent} onStart={(m) => onStart("made", m)} onResume={() => onResume("made")} onMake={(m) => { setChange(m); setView("make"); }} />;
  if (view === "make") return (
    <Sheet label="Make a scenario" onClose={onClose}>
      <h2 className="mb-3 font-display text-2xl text-amber-100">Make a scenario</h2>
      <Maker from={change} onBack={() => setView("list")} onDone={(m, play) => { putOnShelf(m, true, change ?? undefined); setView("list"); if (play) onStart("made", m); }} />
    </Sheet>
  );
  return (
    <Sheet label="Scenarios" onClose={onClose}>
      <div className="flex items-center gap-3">
        <h2 className="font-display text-2xl text-amber-100">Scenarios</h2>
        <span className="text-sm text-amber-200">★ {total} of {ALL_STARS}</span>
        <button onClick={onClose} aria-label="Close" className="ml-auto h-9 w-9 rounded-lg text-stone-300 hover:bg-white/10">✕</button>
      </div>
      <p className="mt-1 text-sm text-stone-300">Another town, one great trouble, and an ending. Your own town is left as it is. The clock stops when you leave.</p>
      {sent ? shelfHere : <button onClick={() => { setChange(null); setView("make"); }} className="mt-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20">✏️ Make your own</button>}
      <ul className="mt-3 space-y-3">
        <Choice id="daily" c={{ ...todayRules(today), name: "The town of the day" }} stars={rec?.day === today ? rec.stars : 0} lit
          sub={`Lasts 15 min. A new one in ${fmtTime(((today + 1) * DAY_MS - opened) / 1000)}${run > 1 ? `. ${run} days in a row` : ""}`} on={here !== "daily" && underWay("daily", today)} here={here === "daily"} share={rec?.day === today ? rec.share : undefined} onStart={onStart} onResume={onResume} />
        {SCENARIO_IDS.map((id) => {
          const c = SCENARIOS[id], on = id !== here && underWay(id);
          return (
            <Choice key={id} id={id} c={c} stars={won[id] ?? 0} sub={`Lasts ${lasts(c.minutes)}`} on={on} here={id === here} onStart={onStart} onResume={onResume} />
          );
        })}
      </ul>
      {!sent && shelfHere}
    </Sheet>
  );
}

/** The ones players made: yours, and what friends sent. */
function Shelf({ here, sent, onStart, onResume, onMake }: { here?: Made; sent?: Made | "bad" | null; onStart: (m: Made) => void; onResume: () => void; onMake: (m: Made | null) => void }) {
  const [all, setAll] = useState(shelf), [paste, setPaste] = useState(""), [bad, setBad] = useState(sent === "bad");
  const [playing] = useState(() => { try { const r = scenarioOf(JSON.parse(localStorage.getItem(scenarioKey("made")) ?? "{}") as GameState); return r && !r.over ? r.made : undefined; } catch { return undefined; } });
  const take = () => { const m = readMade(paste); if (!m) return setBad(true); putOnShelf(m, false); setAll(shelf()); setPaste(""); setBad(false); };
  return (
    <section className="mt-4">
      <h3 className="text-sm font-semibold text-amber-100">Made by you and your friends</h3>
      <button onClick={() => onMake(null)} className={DO}>✏️ Make a scenario</button>
      <div className="mt-2 flex gap-2">
        <input value={paste} onChange={(e) => { setPaste(e.target.value); setBad(false); }} placeholder="Or paste what a friend sent" aria-label="Paste a scenario a friend sent" className="min-w-0 flex-1 rounded-lg bg-black/40 px-2 py-1.5 text-sm text-stone-100" />
        <button disabled={!paste.trim()} onClick={take} className="rounded-lg bg-white/10 px-3 text-sm hover:bg-white/20 disabled:opacity-40">Add</button>
      </div>
      {bad && <p role="alert" className="mt-1 text-xs text-rose-200">There is no scenario in that. Ask for the whole message again.</p>}
      <ul className="mt-3 space-y-3">
        {all.map(({ m, stars, mine }) => (
          <Choice key={JSON.stringify(m)} id="made" c={madeRules(m)} stars={stars} lit={!!sent && sent !== "bad" && sameMade(sent, m)} here={!!here && sameMade(here, m)} on={!!playing && !here && sameMade(playing, m)}
            sub={`Lasts ${lasts(m.minutes)}. ${m.trouble === "none" ? "No trouble" : TROUBLES[m.trouble].name}. ${mine ? "Yours" : "From a friend"}`} onStart={() => onStart(m)} onResume={onResume}
            share={`I made a town for you in Edenbridge: ${m.name}${stars ? `\nI won ${"⭐".repeat(stars)}. Can you?` : ""}\n${madeLink(m)}`} shareLabel="📣 Send it to a friend"
            extra={<div className="flex gap-2 text-xs">{mine && <button onClick={() => onMake(m)} className="mt-2 rounded-lg px-2 py-1.5 text-stone-300 hover:bg-white/10">✏️ Change it</button>}<button onClick={() => { takeOffShelf(m); setAll(shelf()); }} className="mt-2 rounded-lg px-2 py-1.5 text-stone-300 hover:bg-white/10">✕ Throw it away</button></div>} />
        ))}
      </ul>
    </section>
  );
}

/** In the town: what is asked, what comes next, and which stars would be earned now. */
export function ScenarioCard({ state, analysis, now, onLeave }: { state: GameState; analysis: Analysis; now: number; onLeave: () => void }) {
  const r = scenarioOf(state);
  if (!r) return null;
  const c = rulesOf(r), next = nextTrouble(state), met = starsNow(state, analysis), tally = c.tally?.(r, analysis, state);
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-amber-300/50 bg-slate-950/85 px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-amber-100">{c.icon} {c.name}</span>
        <span className="shrink-0 text-[11px] tabular-nums text-stone-300">{r.over ? "over" : `${fmtTime(Math.max(0, scenarioEnds(state) - now) / 1000)} left`}</span>
      </div>
      <p className="mt-1 text-xs text-stone-200">{c.task}</p>
      {next !== null && c.trouble && <p className="mt-1 text-xs font-medium text-rose-200">{c.trouble.name} in {fmtTime(Math.max(0, next - now) / 1000)} ({r.come + 1} of {c.trouble.at.length})</p>}
      <ul className="mt-1.5 space-y-0.5 text-xs">
        {c.stars.map((x, i) => <li key={x.text} className={met[i] ? "text-stone-100" : "text-stone-400"}><span className={met[i] ? "text-amber-300" : "text-white/25"}>★</span> {x.text}</li>)}
      </ul>
      {r.news && !r.over && <p className="mt-1.5 rounded-lg bg-white/5 px-2 py-1 text-[11px] text-amber-100">{r.news}</p>}
      <p className="mt-1 text-[11px] text-stone-400">Now: {r.id === "daily" ? tally : `${analysis.residents} people${tally ? `, ${tally}` : ""}`}</p>
      <button onClick={onLeave} className="mt-2 w-full rounded-lg bg-white/10 py-1 text-xs text-stone-100 hover:bg-white/20">🏠 Back to my town</button>
    </aside>
  );
}

export function ScenarioEnd({ state, analysis, best, onAgain, onLeave, onClose }: { state: GameState; analysis: Analysis; best: boolean; onAgain: () => void; onLeave: () => void; onClose: () => void }) {
  const r = scenarioOf(state);
  // Written once: the town lives on behind this sheet.
  const [share] = useState(() => (r?.over && r.id === "daily" ? todayShare(state, analysis, runOn(todayRecord(), r.day ?? 0), todayLink()) : r?.over && r.made ? `Edenbridge: ${r.made.name}\n${r.over.stars ? `I won ${"⭐".repeat(r.over.stars)}` : "It beat me"}. Can you do better?\n${madeLink(r.made)}` : null));
  if (!r?.over) return null;
  const c = rulesOf(r), met = starsNow(state, analysis);
  return (
    <Sheet label={`${c.name}: the end`} onClose={onClose}>
      <div className="text-center">
        <Stars n={r.over.stars} size="text-5xl" />
        <h2 className="font-display text-2xl text-amber-100">{c.name}</h2>
        <p className="mt-1 text-sm">{r.over.how}{best ? " Your best yet!" : ""}</p>
      </div>
      <ul className="mx-auto mt-3 max-w-xs space-y-1 text-sm">{c.stars.map((x, i) => <li key={x.text} className={met[i] ? "" : "text-stone-400"}>{met[i] ? "✅" : "▫️"} {x.text}</li>)}</ul>
      {share && <><p className="mt-3 whitespace-pre-line rounded-lg bg-white/5 px-3 py-2 text-center text-sm">{share.split("\n").slice(0, -1).join("\n")}</p><ShareButton text={share} label="📣 Share this result" /></>}
      <button onClick={onLeave} className={share ? "mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20" : DO}>Back to my town</button>
      <div className="flex gap-2">
        <button onClick={onAgain} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20">Try again</button>
        <button onClick={onClose} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-sm hover:bg-white/20">Look around</button>
      </div>
    </Sheet>
  );
}
