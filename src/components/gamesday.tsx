"use client";

// The games day: who goes in for what, who is at practice, and the three events
// themselves, played one after another or left to the team.

import { useEffect, useMemo, useState } from "react";
import {
  EVENTS, EVENT_IDS, GAMES_MOOD, PRACTICE_MS, PRACTICE_TOP, SKILL_TOP, athletes, bestTeam, bowMark, canAfford, eyePoints, gameSkill, gamesNow, gamesOf, gamesPrize, giftOf, outPractising, practiceCost, practised, rivalArrows, rivalSkill, teamProblem,
  teamSkill, type Analysis, type EventId, type GameState, type Team,
} from "@/game";
import { startEvent } from "@/render/gamesday";
import { startPlay, type Noise, type Play } from "@/render/pastimes";
import { SpritePic } from "./board";
import { Mark } from "./glyph";
import { PlayCanvas } from "./pastimes";
import { Cost, fmtTime } from "./ui";

const SHELL = "pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4";
const MARKS: Record<EventId, string> = { tug: "💪", row: "🛶", bow: "🏹" };
const time = () => Date.now();

function Stars({ gift, more }: { gift: number; more: number }) {
  return (
    <span className="flex shrink-0 gap-px" role="img" aria-label={`${gift + more} of ${SKILL_TOP}: ${gift} by nature, ${more} from practice`}>
      {Array.from({ length: SKILL_TOP }, (_, i) => <i key={i} className={`h-3 w-1.5 rounded-sm ${i < gift ? "bg-amber-300" : i < gift + more ? "bg-emerald-400" : "bg-veil/15"}`} />)}
    </span>
  );
}

export interface Held { marks: [number, number, number]; won: boolean; coins: number }

export function GamesView({ state, analysis, now, onPractise, onHold, onHeard, onClose }: {
  state: GameState; analysis: Analysis; now: number; onPractise: (who: string, e: EventId) => void; onHold: (team: Team, marks: (number | null)[]) => Held | null; onHeard: (n: Noise) => void; onClose: () => void;
}) {
  const g = gamesNow(state, now), th = analysis.townhallLevel, book = gamesOf(state);
  const [mine, setMine] = useState<Team | null>(null), [picking, setPicking] = useState<{ e: EventId; i: number } | null>(null);
  /** The day itself: the marks so far, the one being played, and how it all came out. */
  const [day, setDay] = useState<{ team: Team; year: number; town: string; marks: (number | null)[]; seed: number } | null>(null), [play, setPlay] = useState<Play | null>(null);
  const [shown, setShown] = useState({ score: 0, left: "", hint: "" }), [end, setEnd] = useState<(Held & { town: string }) | null>(null);
  const folk = useMemo(() => new Map(athletes(state, now).map((a) => [a.key, a])), [state, now]);
  const best = useMemo(() => bestTeam(state, now), [state, now]);
  // Your own pick stands as long as everybody in it still lives here.
  const team = mine && !teamProblem(state, mine, now) ? mine : best, why = teamProblem(state, team, now);

  useEffect(() => {
    if (day && !end) return;
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") { if (picking) setPicking(null); else onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [day, end, picking, onClose]);

  const on = day ? EVENT_IDS[day.marks.length] : undefined;
  const skills = (e: EventId) => { const t = day ?? { team, year: g.year }; return { us: teamSkill(state, t.team[e], e, now), them: rivalSkill(state, t.year, e) }; };
  const start = () => {
    if (!day || !on) return;
    const { us, them } = skills(on);
    setShown({ score: 0, left: "", hint: "" });
    setPlay(on === "bow" ? startPlay("shoot", time() & 0xffffff) : startEvent(on, time() & 0xffffff, us, them, day.town));
  };
  const mark = (m: number | null) => {
    if (!day) return;
    const marks = [...day.marks, m];
    setPlay(null);
    setDay({ ...day, marks });
    if (marks.length === 3) { const r = onHold(day.team, marks); if (r) setEnd({ ...r, town: day.town }); else setDay(null); }
  };
  const still = useMemo(() => {
    if (!day || !on) return null;
    return on === "bow" ? startPlay("shoot", day.seed) : startEvent(on, day.seed, 0.5, 0.5, day.town);
  }, [day, on]);

  const swap = (who: string) => {
    if (!picking) return;
    const next: Team = { tug: [...team.tug], row: [...team.row], bow: [...team.bow] }, out = next[picking.e][picking.i];
    // Somebody already in the team changes places.
    for (const e of EVENT_IDS) next[e] = next[e].map((k) => (k === who ? out : k));
    next[picking.e][picking.i] = who;
    setMine(next);
    setPicking(null);
  };
  const name = (k: string) => folk.get(k)?.name ?? "";
  const cost = practiceCost(th), prize = gamesPrize(th, 2);

  const title = end ? (end.won ? "We won the games!" : "They won, this time") : day ? `${EVENTS[on ?? "bow"].name}` : picking ? `Pick for the ${EVENTS[picking.e].name.toLowerCase()}` : "Games day";
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className={SHELL}>
      <div className={`flex max-h-full w-full flex-col overflow-hidden frame text-stone-200 shadow-2xl ${day && !end ? "max-w-md" : "max-w-xl"}`}>
        <div className="flex items-center gap-2 px-4 py-2">
          <h2 className="min-w-0 truncate font-display text-xl text-amber-100">{title}</h2>
          {play && <span className="ml-auto shrink-0 text-sm tabular-nums text-stone-300">{on === "bow" && <b className="text-amber-200">{shown.score} · </b>}{shown.left}</span>}
          {picking ? <button onClick={() => setPicking(null)} className="ml-auto min-h-9 rounded-lg btn-plain px-3 text-xs">Back</button>
            : <button onClick={onClose} aria-label={day && !end ? "Leave the games: nothing is settled until the last event" : "Close"} className={`h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10 ${play ? "" : "ml-auto"}`}>✕</button>}
        </div>

        {end ? (
          <div className="px-4 pb-4 text-center" aria-live="polite">
            <div className="flex justify-center"><SpritePic name="game_t_cup" size={96} dim={!end.won} /></div>
            <ul className="mx-auto mt-2 max-w-xs space-y-1 text-sm">
              {EVENT_IDS.map((e, i) => <li key={e} className="flex justify-between gap-3 rounded-lg tile px-3 py-1.5"><span><Mark e={MARKS[e]} /> {EVENTS[e].name}</span><b className={end.marks[i] > 50 ? "text-emerald-300" : "text-stone-300"}>{end.marks[i] > 50 ? "Won" : `To ${end.town}`}</b></li>)}
            </ul>
            <p className="mt-3 text-sm text-stone-300">{end.won ? `The cup is ours until next spring, and the town is proud: +${GAMES_MOOD} mood for a season.` : "Everybody who took part learned something. There is always next spring."} {end.coins > 0 && `The purse came to ${end.coins} coins.`}</p>
            <button onClick={onClose} className="mt-3 min-h-10 w-full max-w-xs rounded-lg btn-main px-3 text-sm font-semibold">Back to town</button>
          </div>
        ) : day && on ? (
          <div className="relative min-h-0">
            <PlayCanvas play={play} still={still} name={EVENTS[on].name} onShown={setShown} onHeard={onHeard} onClose={onClose}
              onOver={(score) => { const { us, them } = skills(on); mark(on === "bow" ? bowMark(score + eyePoints(us), rivalArrows(them)) : score); }} />
            {play && shown.hint && <p className="pointer-events-none absolute inset-x-0 bottom-16 text-center"><span className="rounded-full bg-slate-950/75 px-3 py-1.5 text-sm font-medium text-amber-50">{shown.hint}</span></p>}
            {!play && (
              <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-slate-950/55 p-4">
                <div className="w-full max-w-xs frame p-4 text-sm">
                  <div className="mb-2 flex justify-center gap-1.5">{EVENT_IDS.map((e, i) => { const m = day.marks[i]; return <span key={e} className={`rounded-full px-2.5 py-1 text-xs ${i === day.marks.length ? "chosen" : "tile"}`}><Mark e={MARKS[e]} /> {m === undefined ? "" : m === null ? "…" : m > 50 ? "Won" : "Lost"}</span>; })}</div>
                  <p className="text-center"><b className="text-amber-100">{day.team[on].map(name).join(", ")}</b></p>
                  <p className="mt-1 text-center text-xs text-stone-300">{EVENTS[on].skill} {Math.round(skills(on).us * 10)}, against {day.town}&rsquo;s {Math.round(skills(on).them * 10)}</p>
                  <p className="mt-2 text-stone-200">{EVENTS[on].how}{on === "bow" && ` ${day.town} shot ${rivalArrows(skills("bow").them)}, and ${name(day.team.bow[0])} adds ${eyePoints(skills("bow").us)} to yours.`}</p>
                  <button onClick={start} className="mt-3 min-h-10 w-full rounded-lg btn-main px-3 text-sm font-semibold">Begin</button>
                  <button onClick={() => mark(null)} className="mt-2 min-h-9 w-full rounded-lg btn-plain px-3 text-xs">Leave it to them</button>
                </div>
              </div>
            )}
          </div>
        ) : picking ? (
          <ul className="grid min-h-0 gap-1 overflow-y-auto px-3 pb-3 sm:grid-cols-2">
            {[...folk.values()].sort((p, q) => gameSkill(state, q.key, picking.e, now) - gameSkill(state, p.key, picking.e, now) || p.name.localeCompare(q.name)).slice(0, 60).map((a) => {
              const at = EVENT_IDS.find((e) => team[e].includes(a.key));
              return (
                <li key={a.key}><button disabled={team[picking.e].includes(a.key)} onClick={() => swap(a.key)} className="flex min-h-10 w-full items-center gap-2 rounded-lg tile px-3 text-left text-sm hover:bg-veil/10 disabled:opacity-50">
                  <span className="min-w-0 flex-1 truncate">{a.name} <span className="text-xs text-stone-400">{a.age}{at && ` · ${EVENTS[at].name}`}</span></span><Stars gift={giftOf(state.seed, a.key, picking.e)} more={practised(state, a.key, picking.e, now)} />
                </button></li>
              );
            })}
          </ul>
        ) : (
          <div className="min-h-0 overflow-y-auto px-3 pb-3">
            <p className="px-1 text-sm text-stone-300">{g.open ? <>Against <b className="text-amber-100">{g.town}</b>. The best of three events takes the cup: {prize.coins} coins, a small power-up and +{GAMES_MOOD} mood for a season. Spring ends in {fmtTime((g.endsAt - now) / 1000)}.</>
              : <>Next against <b className="text-amber-100">{g.town}</b>, in spring: {fmtTime((g.at - now) / 1000)} from now. There is time to practise.</>}{book.held > 0 && ` Won ${book.wins} of ${book.held} so far.`}</p>
            <div className="mt-2 space-y-2">
              {EVENT_IDS.map((e) => {
                const out = outPractising(state, e, now), us = teamSkill(state, team[e], e, now), them = rivalSkill(state, g.year, e);
                const next = team[e].filter((k) => practised(state, k, e, now) < PRACTICE_TOP).sort((p, q) => practised(state, p, e, now) - practised(state, q, e, now))[0], can = canAfford(state.resources, cost);
                return (
                  <section key={e} className="rounded-xl tile p-3">
                    <h3 className="flex items-baseline justify-between gap-2 text-sm"><b className="text-amber-100"><Mark e={MARKS[e]} /> {EVENTS[e].name}</b><span className="text-xs text-stone-300">{EVENTS[e].skill} <b className={us >= them ? "text-emerald-300" : "text-amber-300"}>{Math.round(us * 10)}</b> to their {Math.round(them * 10)}</span></h3>
                    <ul className="mt-1.5 space-y-1">
                      {team[e].map((k, i) => (
                        <li key={k}><button onClick={() => setPicking({ e, i })} className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-veil/10">
                          <span className="min-w-0 flex-1 truncate">{name(k)} <span className="text-xs text-stone-400">{out?.who === k ? "at practice" : "change"}</span></span><Stars gift={giftOf(state.seed, k, e)} more={practised(state, k, e, now)} />
                        </button></li>
                      ))}
                    </ul>
                    {out ? <p className="mt-1 px-2 text-xs text-sky-200">{name(out.who)} is practising: {fmtTime((out.until - now) / 1000)}</p>
                      : next ? <button disabled={!can} onClick={() => onPractise(next, e)} className="mt-1 flex min-h-9 w-full items-center justify-center gap-2 rounded-lg btn-plain px-3 text-xs disabled:opacity-60">Send {name(next).split(" ")[0]} to practise · {fmtTime(PRACTICE_MS / 1000)} <Cost cost={cost} have={state.resources} size={14} /></button>
                        : <p className="mt-1 px-2 text-xs text-stone-400">They know all that practice can teach.</p>}
                  </section>
                );
              })}
            </div>
            <p className="mt-2 px-1 text-xs text-stone-400"><i className="inline-block h-2.5 w-1.5 rounded-sm bg-amber-300" /> born with it <i className="ml-2 inline-block h-2.5 w-1.5 rounded-sm bg-emerald-400" /> learned at practice. One at a time at each event.</p>
            {g.open && <button disabled={!!why} onClick={() => setDay({ team, year: g.year, town: g.town, marks: [], seed: 5 })} className="sticky bottom-0 mt-2 min-h-11 w-full rounded-lg btn-main px-3 text-sm font-semibold disabled:opacity-60">{why ?? `Hold the games against ${g.town}`}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

export function GamesCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const g = gamesNow(state, now), team = bestTeam(state, now), y = g.year;
  const ahead = EVENT_IDS.filter((e) => teamSkill(state, team[e], e, now) >= rivalSkill(state, y, e)).length;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🏆" /> {g.open ? `Games day against ${g.town}` : "Get ready for the games"}</div>
      <p className="mt-1 text-xs text-stone-300">{g.open ? `Tug-of-war, a boat race and archery. Hold it any time this spring. ${ahead >= 2 ? "The town fancies its chances." : "They look strong: a little practice first would help."}` : `${g.town} comes in spring. Send somebody from the team out to practise while it is cold.`}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{g.open ? "Pick the team" : "Open the games"}</button>
    </div>
  );
}
