"use client";

// The weekend contest (game/tour.ts): who meets whom, a round to play, and the
// cups. With an account the scores are kept by the server and shared; without
// one the town plays the valley teams by itself.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CONTESTS, CONTEST_IDS, FORMS, ME, PASTIMES, ROUND_NAMES, TOUR_PRIZES, TOUR_TRIES, bracket, contestOf, cupsOf, freeSlot, groupOf, metIn, noteTour, ownEntries, ownResult, playTour,
  claimTour, roundAt, roundEndsAt, scoreIn, tourAsks, tourBlocker, tourPrize, tourStartsAt, valleyTeam, weekOf,
  type ContestId, type GameState, type Result, type Tour, type TourEntry, type TourScores,
} from "@/game";
import { startPlay, type Noise, type Play } from "@/render/pastimes";
import { call, callMany, type Reply } from "./call";
import { Mark, Rich } from "./glyph";
import { PlayCanvas } from "./pastimes";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { fmt, fmtTime } from "./ui";
import { DO } from "./ventures";

type Apply = (f: (s: GameState) => Result) => boolean;
const time = () => Date.now();
const PLACES = ["You won it!", "Second place", "Out in the semi-final", "Out in the first round"];
export interface TourBook { week: number; group: number; tour: Tour | null; entries: TourEntry[]; scores: TourScores; mates: { name: string; best: number; me: boolean }[] }
export interface TourNews { week: number; place: number }

/** Keeps the town's copy of the contest in step with the server, and brings home what was won. */
export function useTour(state: GameState | null, online: boolean, apply: Apply, onNews: (n: TourNews) => void) {
  const [book, setBook] = useState<TourBook | null>(null), week = state ? weekOf(state.time) : 0, round = state ? roundAt(state.time) : -1;
  const calls = useRef({ apply, onNews });
  useEffect(() => { calls.current = { apply, onNews }; });
  const take = useCallback((r: Reply) => {
    if (!r.ok) return false;
    const b = r as unknown as TourBook;
    setBook(b);
    calls.current.apply((s) => (JSON.stringify(b.tour && { ...b.tour, cloud: true }) === JSON.stringify(s.tour ?? null) || (!b.tour && !s.tour?.cloud) ? { ok: true, state: s } : { ok: true, state: noteTour(s, b.tour) }));
    return true;
  }, []);
  const refresh = useCallback(async () => take(await call({ action: "tour" })), [take]);
  const ready = !!state && !state.challenge && online;
  useEffect(() => {
    if (!ready) return;
    let on = true;
    const t = setTimeout(async () => {
      const [won, now] = await callMany(["claimTour", "tour"]);
      if (!on) return;
      if (won.ok) for (const x of won.results as TourNews[]) if (calls.current.apply((s) => tourPrize(s, x.week, x.place, time()))) calls.current.onNews(x);
      take(now);
    }, 2500);
    return () => { on = false; clearTimeout(t); };
  }, [ready, week, round, take]);
  const send = useCallback(async (score: number): Promise<string | null> => { const r = await call({ action: "tourPlay", score }); return take(r) ? null : r.ok ? null : r.error; }, [take]);
  return { book: online ? book : null, refresh, send };
}

export function TourCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: () => void }) {
  const over = tourAsks(state, now) === "result", id = contestOf(over ? state.tour!.week : weekOf(now)), c = CONTESTS[id], round = roundAt(now);
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-200/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e={c.icon} /> {over ? `${c.name} is over` : `${c.name}: ${ROUND_NAMES[round].toLowerCase()}`}</div>
      <p className="mt-1 text-xs text-stone-300">{over ? "The judges have made up their minds." : `${state.tour ? "You are through! " : ""}Three tries, and your best one counts. It closes in ${fmtTime((roundEndsAt(now) - now) / 1000)}.`}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{over ? "Hear the result" : "Go to the contest"}</button>
    </div>
  );
}

/** The bracket: eight, four, two and the cup. */
function Bracket({ week, group, entries, scores, done, slot, playing }: { week: number; group: number; entries: TourEntry[]; scores: TourScores; done: number; slot: number | null; playing: number }) {
  const rounds = bracket(week, group, entries, scores, done), name = (s: number) => entries.find((e) => e.slot === s)?.name ?? valleyTeam(week, s);
  return (
    <div className="mt-3 flex gap-1.5 text-[11px] leading-tight" aria-label="The bracket">
      {[8, 4, 2].map((n, r) => (
        <div key={n} className="flex min-w-0 flex-1 flex-col">
          <div className={`mb-1 text-center ${playing === r ? "font-semibold text-amber-200" : "text-stone-400"}`}>{ROUND_NAMES[r]}</div>
          <div className="flex flex-1 flex-col justify-around gap-1">
            {Array.from({ length: n / 2 }, (_, m) => (
              <div key={m} className="overflow-hidden rounded-lg tile">
                {[0, 1].map((k) => {
                  const s = rounds[r]?.[m * 2 + k], out = s !== undefined && r < done && !rounds[r + 1].includes(s), pts = s === undefined ? 0 : scoreIn(week, s, r, entries, scores);
                  return (
                    <div key={k} className={`flex items-center gap-1 px-1.5 py-1 ${k ? "border-t border-veil/10" : ""} ${s !== undefined && s === slot ? "bg-amber-300/20 text-amber-100" : s !== undefined && entries.some((e) => e.slot === s) ? "text-sky-100" : "text-stone-300"} ${out ? "opacity-50" : ""}`}>
                      <span className="min-w-0 flex-1 truncate" title={s === undefined ? undefined : name(s)}>{s === undefined ? "?" : name(s)}</span>
                      <span className="shrink-0 tabular-nums">{s === undefined || r > playing && r >= done ? "" : pts || "–"}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Prizes({ hall, id }: { hall: number; id: ContestId }) {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
      {["Champion", "Finalist", "Semi-final", "Taking part"].map((n, i) => (
        <li key={n} className="flex items-center gap-2 rounded-lg tile px-2 py-1.5">
          {i === 0 && <SpriteThumb id={`tour_${id}`} w={34} h={40} />}
          <span className="min-w-0"><b className="block text-stone-100">{n}</b><span className="text-stone-300"><Rich>{`🪙 ${fmt(TOUR_PRIZES[i].coins * hall)} · ⭐ ${TOUR_PRIZES[i].reputation}`}</Rich>{i === 0 && <span className="block text-amber-200">{CONTESTS[id].cup}</span>}</span></span>
        </li>
      ))}
    </ul>
  );
}

export function TourSheet({ state, now, online, book, onRefresh, onSend, apply, onHeard, onNews, onSignIn, onClose }: {
  state: GameState; now: number; online: boolean; book: TourBook | null; onRefresh: () => void; onSend: (score: number) => Promise<string | null>; apply: Apply; onHeard: (n: Noise) => void; onNews: (n: TourNews) => void; onSignIn?: () => void; onClose: () => void;
}) {
  const [play, setPlay] = useState<{ p: Play; real: boolean } | null>(null), [shown, setShown] = useState({ score: 0, left: "", hint: "" }), [end, setEnd] = useState<{ score: number; real: boolean; why?: string } | null>(null), [rules, setRules] = useState(false);
  const week = weekOf(now), round = roundAt(now), id = contestOf(week), c = CONTESTS[id], game = PASTIMES[c.game], kind = c.game, [still] = useState(() => startPlay(kind, 5));
  const hall = Math.max(1, state.buildings.find((b) => b.type === "townhall")?.level ?? 1), due = ownResult(state, now);
  const own = ownEntries(state), mine = state.tour?.week === week ? state.tour : null;
  const { entries, scores } = online ? { entries: book?.entries ?? [], scores: book?.scores ?? {} } : mine ? own : { entries: [], scores: {} };
  const slot = mine?.slot ?? null, group = online && book ? book.group : slot !== null ? groupOf(slot) : 0, done = Math.max(0, round);
  const why = tourBlocker(state, now), tries = mine?.tries[round] ?? 0, best = mine?.best[round] ?? 0;
  useEffect(() => { if (!online) return; onRefresh(); const t = setInterval(onRefresh, 30_000); return () => clearInterval(t); }, [online, onRefresh]);

  if (due !== null) {
    const was = state.tour!.week;
    return (
      <Sheet label="The result" onClose={onClose}>
        <Result week={was} place={due} hall={hall} />
        <button onClick={() => { if (apply((s) => claimTour(s, time()))) { onNews({ week: was, place: due }); } }} className={DO}>Take the prize</button>
      </Sheet>
    );
  }
  const start = (real: boolean) => { setEnd(null); setPlay({ p: startPlay(c.game, time() & 0xffffff), real }); };
  const over = async (score: number) => {
    const real = !!play?.real;
    setPlay(null);
    let no: string | undefined;
    if (real) no = online ? (await onSend(score)) ?? undefined : apply((s) => playTour(s, score, time())) ? undefined : "It could not be entered";
    setEnd({ score, real, why: no });
  };

  if (play || rules) {
    return (
      <div role="dialog" aria-modal="true" aria-label={c.name} className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
        <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden frame text-stone-200 shadow-2xl">
          <div className="flex items-center gap-2 px-3 py-2">
            <h2 className="min-w-0 truncate font-display text-xl text-amber-100"><Rich>{`${c.icon} ${c.name}`}</Rich></h2>
            {play && <span className="ml-auto shrink-0 text-sm tabular-nums"><b className="text-amber-200">{shown.score}</b> <span className="text-stone-300">· {shown.left}</span></span>}
            <button onClick={() => { setPlay(null); setRules(false); }} aria-label="Close" className={`h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10 ${play ? "" : "ml-auto"}`}>✕</button>
          </div>
          <div className="relative min-h-0">
            <PlayCanvas play={play?.p ?? null} still={still} name={c.name} onShown={setShown} onHeard={onHeard} onClose={() => { setPlay(null); setRules(false); }} onOver={(s) => { setRules(false); void over(s); }} />
            {play && shown.hint && <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center"><span className="rounded-full bg-slate-950/75 px-3 py-1.5 text-sm font-medium text-amber-50">{shown.hint}</span></p>}
            {!play && (
              <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-slate-950/70 p-4">
                <div className="w-full max-w-xs frame p-4 text-sm">
                  <ul className="space-y-1.5">{game.how.map((h) => <li key={h} className="flex gap-2"><span className="text-amber-300">•</span>{h}</li>)}</ul>
                  {!why && <button onClick={() => start(true)} className={DO}>Play for the team · try {tries + 1} of {TOUR_TRIES}</button>}
                  <button onClick={() => start(false)} className={why ? DO : "mt-2 w-full rounded-lg btn-plain py-2 text-sm"}>Practise</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Before a seat is taken, show the one the town would get.
  const seat = slot ?? (round >= 0 && !why ? freeSlot(week, round, entries, scores) : null);
  const foe = seat !== null && round >= 0 ? metIn(bracket(week, groupOf(seat), entries, scores, done), seat, round) : null;
  const ours = seat !== null && slot !== null ? scoreIn(week, seat, round, entries, scores) : 0, theirs = foe === null ? 0 : scoreIn(week, foe, round, entries, scores);
  const foeName = foe === null ? "" : entries.find((e) => e.slot === foe)?.name ?? valleyTeam(week, foe);
  return (
    <Sheet label={c.name} onClose={onClose}>
      <div className="flex items-start gap-3">
        <SpriteThumb id={`tour_${id}`} w={64} h={74} className="shrink-0" />
        <div className="min-w-0 flex-1"><h2 className="font-display text-xl text-amber-100">{c.name}</h2><p className="text-sm text-stone-300">{c.text}</p></div>
        <button onClick={onClose} aria-label="Close" className="-mr-1 -mt-1 h-9 w-9 shrink-0 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
      </div>
      {round < 0 ? <p className="mt-3 rounded-xl tile p-3 text-sm">It begins in <b className="text-amber-100">{fmtTime((tourStartsAt(now) - now) / 1000)}</b>. Eight teams, a round a day from Friday to Sunday, and the best try of each counts.</p> : (
        <div className="mt-3 rounded-xl tile p-3 text-sm" aria-live="polite">
          <div className="flex items-baseline justify-between"><b className="text-amber-100">{ROUND_NAMES[round]}</b><span className="text-xs text-stone-400">closes in {fmtTime((roundEndsAt(now) - now) / 1000)}</span></div>
          {end && <p className={`mt-1 ${end.why ? "text-rose-300" : "text-emerald-300"}`}>{end.why ?? (end.real ? `You scored ${end.score}.` : `${end.score} in practice. That one does not count.`)}</p>}
          {foe !== null && (
            <p className="mt-1">{slot !== null && ours > 0 ? <>Your side has <b className="tabular-nums text-amber-100">{ours}</b>, and {foeName} {theirs ? <>have <b className="tabular-nums">{theirs}</b></> : "have yet to play"}. {theirs >= ours ? (why ? "" : "Not enough yet!") : "You are ahead."}</>
              : <>You meet <b>{foeName}</b>{theirs ? <>, who have scored <b className="tabular-nums text-amber-100">{theirs}</b></> : ""}.</>}</p>
          )}
          {best > 0 && <p className="mt-0.5 text-xs text-stone-400">Your own best this round: {best} · {TOUR_TRIES - tries} {TOUR_TRIES - tries === 1 ? "try" : "tries"} left</p>}
          {why && <p className="mt-1 text-xs text-stone-300">{why}.</p>}
        </div>
      )}
      <button onClick={() => { setEnd(null); if (tries && !why) start(true); else setRules(true); }} className={DO}>{round < 0 || why ? "Practise" : `Play · try ${tries + 1} of ${TOUR_TRIES}`}</button>
      {round >= 0 && <Bracket week={week} group={group} entries={slot === null && seat !== null && !why ? [...entries, { slot: seat, team: ME, name: state.guild?.name ?? state.name ?? "Your town", from: round }] : entries} scores={scores} done={done} slot={seat} playing={round} />}
      {online && book && book.mates.length > 1 && <p className="mt-2 text-xs text-stone-300">Your side today: {book.mates.map((m) => `${m.me ? "you" : m.name} ${m.best}`).join(", ")}. The best counts in full, and a tenth of the next four is added.</p>}
      <Prizes hall={hall} id={id} />
      <div className="mt-3 flex items-center gap-3 rounded-xl tile p-2">
        {CONTEST_IDS.map((k) => { const n = cupsOf(state, k); return <span key={k} className="flex flex-1 flex-col items-center text-center text-[11px] text-stone-300"><span className={n ? "" : "opacity-25 brightness-0 invert"}><SpriteThumb id={`tour_${k}`} w={40} h={46} /></span>{n ? `${CONTESTS[k].cup}${n > 1 ? ` ×${n}` : ""}` : "Not won yet"}</span>; })}
      </div>
      <p className="mt-2 text-[11px] text-stone-400">{online ? (state.guild ? `Everybody in ${state.guild.name} plays for one team.` : "Join a guild and you play for it together.") : <>Without an account you play the teams of the valleys. {onSignIn && <button onClick={onSignIn} className="underline">Sign in</button>}{onSignIn ? " to meet other players." : ""}</>} A cup can stand in town: build an ornament and choose it.</p>
    </Sheet>
  );
}

function Result({ week, place, hall }: { week: number; place: number; hall: number }) {
  const id = contestOf(week), p = TOUR_PRIZES[place - 1];
  return (
    <div className="flex flex-col items-center text-center">
      {place === 1 ? <SpriteThumb id={`tour_${id}`} w={150} h={176} /> : <span className="text-5xl"><Rich>{["", "", "🥈", "🥉", "🎖️"][place]}</Rich></span>}
      <h2 className="mt-1 font-display text-2xl text-amber-100">{PLACES[place - 1]}</h2>
      <p className="text-sm text-stone-300">{CONTESTS[id].name}{place === 1 ? `. ${CONTESTS[id].cup} is yours to keep, and to stand in town.` : ""}</p>
      <p className="mt-2 text-sm"><Rich>{`🪙 ${fmt(p.coins * hall)} · ⭐ ${p.reputation}`}</Rich></p>
    </div>
  );
}
/** What came of a contest, once its prize is in. */
export function TourResult({ news, state, onPlace, onClose }: { news: TourNews; state: GameState; onPlace: () => void; onClose: () => void }) {
  return (
    <Sheet label="The result" onClose={onClose}>
      <Result week={news.week} place={news.place} hall={Math.max(1, state.buildings.find((b) => b.type === "townhall")?.level ?? 1)} />
      {news.place === 1 && FORMS.ornament && <button onClick={onPlace} className={DO}>Stand it in town</button>}
      <button onClick={onClose} className={news.place === 1 ? "mt-2 w-full rounded-lg btn-plain py-2 text-sm" : DO}>{news.place === 1 ? "Later" : "Well played"}</button>
    </Sheet>
  );
}
