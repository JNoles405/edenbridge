"use client";

// The shared island (isle.ts) as the player meets it: finding one and asking a
// friend over (a page in Friends), going there to build, and the boat that
// brings home what it makes. The server keeps the island; what is done is shown
// at once and put right if the server says no.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BESIDE, BUILDINGS, ISLE, ISLE_AGES, ISLE_LOAD_MS, ISLE_NAME, ISLE_REST_MS, ISLE_TOP, ISLE_TOWNHALL, ISLE_TYPES, analyze, canAfford, isIsle, isleAct, isleAge, isleAsks, isleBlocker, isleCost, isleFit, isleJoined, isleLoad, isleMs, isleNext, isleNow, isleRaiseBlocker,
  isleSpot, isleTerrain, isleView, landIsle, noteIsle, payIsle, seasonEpoch, type Analysis, type GameState, type Isle, type IsleAct, type IsleNote, type IsleSeat, type IsleType, type Resource, type ResourceBag, type Result,
} from "@/game";
import type { Profile } from "@/server/social";
import { useAccount } from "./account";
import { call, type Reply } from "./call";
import { Mark, Rich } from "./glyph";
import { useGround, type GroundEdge, type GroundTool } from "./ground";
import { CARD, GREY } from "./holding";
import { usePhone } from "./phone";
import { BuildingThumb, SpriteThumb } from "./thumb";
import { Cost, fmtTime } from "./ui";
import { DO, Goods, Line } from "./ventures";

export interface IsleBook { id: number; name: string; isle: Isle; seat: IsleSeat; last: number; friend: { owner: string; name: string; last: number } | null; asked: string | null }
interface Book { asking: { id: number; name: string; from: string }[]; isle: IsleBook | null }
type Apply = (f: (s: GameState) => Result) => boolean;
type Say = (text: string, good?: boolean) => void;
const time = () => Date.now();
const noteOf = (b: Book): IsleNote | null => {
  const i = b.isle;
  if (i) return { name: i.name, at: i.isle.at, last: i.last, busy: i.isle.buildings.some((x) => isIsle(x.type) && (x.level > 0 || !!x.construction)) };
  return b.asking.length ? { asked: b.asking[0].from } : null;
};

/** Keeps the island as the server has it, and does things there. `open`: we are looking at it, so what the friend does should show soon. */
export function useIsle(state: GameState | null, online: boolean, apply: Apply, say: Say, open: boolean) {
  const [book, setBook] = useState<Book | null>(null), latest = useRef<Book | null>(null), waiting = useRef(0), draft = useRef<{ tiles: [number, number][]; coins: number } | null>(null), calls = useRef({ apply, say });
  useEffect(() => { calls.current = { apply, say }; });
  const put = useCallback((b: Book) => { latest.current = b; setBook(b); }, []);
  const send = useCallback(async (body: Record<string, unknown>): Promise<Reply> => {
    const quiet = body.action === "isle";
    waiting.current++;
    const r = await call(body);
    waiting.current--;
    // A reply that others are still to follow, or that comes while a path is being drawn, would show the island as it was.
    if (r.ok && !waiting.current && !(quiet && draft.current)) {
      const b = { asking: r.asking, isle: r.isle } as Book, note = noteOf(b);
      put(b);
      calls.current.apply((s) => ({ ok: true, state: JSON.stringify(note) === JSON.stringify(s.isle ?? null) ? s : noteIsle(s, note) }));
    }
    return r;
  }, [put]);
  const refresh = useCallback(() => (waiting.current || draft.current ? Promise.resolve() : send({ action: "isle" }).then(() => {})), [send]);
  const ready = !!state && !state.challenge && online;
  useEffect(() => {
    if (!ready) return;
    const first = setTimeout(refresh, open ? 0 : 3500), id = setInterval(refresh, open ? 10_000 : 300_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [ready, open, refresh]);

  /** Shows an island as it will be, before the server has answered. */
  const show = useCallback((isle: Isle) => { const b = latest.current; if (b?.isle) put({ ...b, isle: { ...b.isle, isle } }); }, [put]);
  const settle = useCallback(async (act: IsleAct, cost: ResourceBag): Promise<boolean> => {
    const r = await send({ action: "isleAct", act });
    if (!r.ok) {
      calls.current.apply((s) => payIsle(s, {}, cost, time()));
      calls.current.say(r.error);
      void refresh();
      return false;
    }
    const back = r.back as ResourceBag;
    if (Object.keys(back).length) calls.current.apply((s) => payIsle(s, {}, back, time()));
    return true;
  }, [send, refresh]);
  /** True when it can be done and is paid for; the server hears of it meanwhile. */
  const act = useCallback((a: IsleAct): boolean => {
    const b = latest.current?.isle;
    if (!b) return false;
    const r = isleAct(b.isle, b.seat, a, time(), !b.friend);
    if ("error" in r) { calls.current.say(r.error); return false; }
    if (!calls.current.apply((s) => payIsle(s, r.cost, {}, time()))) return false;
    show(r.isle);
    void settle(a, r.cost);
    return true;
  }, [show, settle]);
  /** One more square of a path being drawn. */
  const path = useCallback((x: number, y: number, coins: number) => {
    const b = latest.current?.isle, d = draft.current ?? { tiles: [], coins: 0 };
    if (!b || d.tiles.length >= 80) return;
    const r = isleAct(b.isle, b.seat, { do: "path", tiles: [[x, y]] }, time(), !b.friend);
    if ("error" in r || d.coins + (r.cost.coins ?? 0) > coins) return;
    draft.current = { tiles: [...d.tiles, [x, y]], coins: d.coins + (r.cost.coins ?? 0) };
    show(r.isle);
  }, [show]);
  const pathEnd = useCallback(() => {
    const d = draft.current;
    draft.current = null;
    if (!d) return;
    if (calls.current.apply((s) => payIsle(s, { coins: d.coins }, {}, time()))) void settle({ do: "path", tiles: d.tiles }, { coins: d.coins });
    else void refresh();
  }, [settle, refresh]);
  const boat = useCallback(async (): Promise<boolean> => {
    const name = latest.current?.isle?.name ?? "the island", r = await send({ action: "isleBoat" });
    if (!r.ok) { calls.current.say(r.error); return false; }
    calls.current.apply((s) => landIsle(s, r.load as ResourceBag, name, time()));
    calls.current.say(`⛵ The boat is home from ${name}`, true);
    return true;
  }, [send]);
  /** Anything else: finding an island, asking, answering, leaving. */
  const ask = useCallback(async (body: Record<string, unknown>): Promise<boolean> => { const r = await send(body); if (!r.ok) calls.current.say(r.error); return r.ok; }, [send]);
  return { book: online ? book : null, refresh, act, path, pathEnd, boat, ask };
}
export type IsleHook = ReturnType<typeof useIsle>;

export function IsleCard({ state, now, onAnswer, onBoat }: { state: GameState; now: number; onAnswer: () => void; onBoat: () => void }) {
  const asked = isleAsks(state, now) === "asked";
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-200/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="⛵" /> {asked ? `${state.isle?.asked} has an island` : `The boat at ${state.isle?.name} is full`}</div>
      <p className="mt-1 text-xs text-stone-300">{asked ? "They ask you to build on it with them. What it makes goes to both towns." : "It holds no more, so nothing new is loaded until it has been home."}</p>
      <button onClick={asked ? onAnswer : onBoat} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{asked ? "See what they ask" : "Bring the boat home"}</button>
    </div>
  );
}

/** Towns to ask over, found by name. */
function AskList({ hook, onDone }: { hook: IsleHook; onDone?: () => void }) {
  const me = useAccount().userId;
  const [towns, setTowns] = useState<Profile[] | null>(null), [find, setFind] = useState("");
  useEffect(() => { void call({ action: "towns" }).then((r) => setTowns(r.ok ? (r.towns as Profile[]) : [])); }, []);
  const list = (towns ?? []).filter((t) => t.owner !== me && t.name.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <div className="mt-2">
      <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a town by name" aria-label="Find a town by name" className="w-full rounded-lg bg-veil/10 px-2 py-1.5 text-sm text-stone-100 placeholder:text-stone-400" />
      <div className="mt-1.5 max-h-52 space-y-1 overflow-y-auto">
        {towns === null && <p className="text-xs text-stone-400">Loading…</p>}
        {towns && !list.length && <p className="text-xs text-stone-300">{find ? "No town by that name." : "No other towns yet. Send a friend your link: Friends, Towns, Invite."}</p>}
        {list.slice(0, 30).map((t) => (
          <div key={t.owner} className="flex items-center justify-between gap-2 rounded-lg tile px-2 py-1.5">
            <span className="min-w-0 truncate text-sm text-stone-100">{t.name} <span className="text-xs text-stone-400">· Town Hall {t.townhall}</span></span>
            <button onClick={async () => { if (await hook.ask({ action: "isleAsk", owner: t.owner })) onDone?.(); }} className="shrink-0 rounded-lg btn-main px-3 py-1 text-xs font-semibold">Ask</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The page in Friends: find an island, ask somebody over, answer, leave. */
export function IsleTab({ hook, townhall, onGo }: { hook: IsleHook; townhall: number; onGo: () => void }) {
  const [name, setName] = useState(""), [asking, setAsking] = useState(false), [sure, setSure] = useState(false), { refresh, book } = hook, i = book?.isle;
  useEffect(() => { void refresh(); }, [refresh]);
  if (townhall < ISLE_TOWNHALL) return <p className="mt-3 text-sm text-stone-300">An island to share with a friend opens at Town Hall {ISLE_TOWNHALL}.</p>;
  if (!book) return <p className="mt-3 text-xs text-stone-400">Loading…</p>;
  return (
    <div className="mt-3 space-y-3 text-sm text-stone-200">
      {book.asking.map((a) => (
        <div key={a.id} className="rounded-xl bg-amber-300/15 p-3">
          <b className="text-amber-100">{a.from} asks you to build on {a.name}</b>
          <p className="mt-1 text-xs text-stone-300">You both put up buildings, and all it makes goes to both towns.{i ? ` You would have to leave ${i.name} first.` : ""}</p>
          <div className="mt-2 flex gap-2">
            <button disabled={!!i} onClick={async () => { if (await hook.ask({ action: "isleAnswer", id: a.id, yes: true })) onGo(); }} className="flex-1 rounded-lg btn-main py-1.5 text-xs font-semibold disabled:opacity-40">Join them</button>
            <button onClick={() => hook.ask({ action: "isleAnswer", id: a.id, yes: false })} className={GREY}>No, thanks</button>
          </div>
        </div>
      ))}
      <SpriteThumb id="map_isle" w={220} h={130} className="mx-auto" />
      {i ? (
        <>
          <div>
            <h3 className="font-display text-xl text-amber-100">{i.name}</h3>
            <Line label="Friend">{i.friend ? `${i.friend.name} builds here with you` : i.asked ? `Waiting for ${i.asked} to answer` : "Nobody yet"}</Line>
            <Line label="Boats">{i.isle.trips} have sailed</Line>
          </div>
          <button onClick={onGo} className={DO}>Go to the island</button>
          {!i.friend && <button onClick={() => setAsking(!asking)} aria-expanded={asking} className={`${GREY} w-full`}>{i.asked ? "Ask somebody else" : "Ask a friend over"}</button>}
          {!i.friend && asking && <AskList hook={hook} onDone={() => setAsking(false)} />}
          <button onClick={async () => { if (!sure) setSure(true); else if (await hook.ask({ action: "isleLeave" })) setSure(false); }} className={`${GREY} w-full`}>{sure ? (i.friend ? `Really leave? ${i.friend.name} keeps it all` : "Really leave? It is lost for good") : "Leave the island"}</button>
        </>
      ) : (
        <>
          <p>There is an empty island in the sea near your town. Build on it with one friend. All it makes goes to both your towns, and a building makes more beside one of your friend&apos;s.</p>
          <form onSubmit={async (e) => { e.preventDefault(); if (await hook.ask({ action: "isleBegin", name })) onGo(); }} className="flex gap-2">
            <input value={name} maxLength={ISLE_NAME} onChange={(e) => setName(e.target.value)} placeholder="Name the island" aria-label="Name the island" className="min-w-0 flex-1 rounded-lg bg-veil/10 px-2 py-1.5 text-sm text-stone-100 placeholder:text-stone-400" />
            <button disabled={name.trim().length < 3} className="shrink-0 rounded-lg btn-main px-3 text-xs font-semibold disabled:opacity-40">Sail there</button>
          </form>
        </>
      )}
    </div>
  );
}

/** What a building does at a level. */
function Does({ type, level, fit }: { type: IsleType; level: number; fit: number }) {
  const d = ISLE[type];
  return (
    <>
      {d.makes && <Line label="Each boat"><Goods bag={Object.fromEntries(Object.entries(d.makes).map(([r, v]) => [r, Math.round((v as number) * level * fit * 12)])) as ResourceBag} /><span className="text-stone-300">when full, for both towns</span></Line>}
      {d.haul && <Line label="Boats">{Math.round(d.haul * level * 100)}% more on every boat</Line>}
      {d.cheer && <Line label="Near it">Buildings within 4 squares make {Math.round(d.cheer * level * 100)}% more</Line>}
    </>
  );
}
const MINE = "#f0be45", THEIRS = "#7cc4ff";

export function IsleVisit({ hook, state, analysis, now, say, sound, onClose, weatherFx, villagers, colourBlind }: {
  hook: IsleHook; state: GameState; analysis: Analysis; now: number; say: Say; sound: (n: "place" | "hammer" | "coin" | "fanfare") => void; onClose: () => void; weatherFx?: boolean; villagers?: boolean; colourBlind?: boolean;
}) {
  const b = hook.book?.isle ?? null, phone = usePhone(), isle = useMemo(() => (b ? isleNow(b.isle, now) : null), [b, now]);
  const [tool, setTool] = useState<GroundTool<IsleType>>({ kind: "none" }), [picked, setPicked] = useState<number | null>(null), [mark, setMark] = useState<{ x: number; y: number; type: IsleType } | null>(null);
  const [ledger, setLedger] = useState(false), [asking, setAsking] = useState(false), [sure, setSure] = useState<number | null>(null);
  const minute = Math.floor(now / 60_000), epoch = seasonEpoch(state);
  const view = useMemo(() => (isle ? isleView(isle, minute * 60_000, epoch) : null), [isle, minute, epoch]);
  const layout = useMemo(() => (view ? analyze(view) : null), [view]);
  const seed = isle?.seed, land = useMemo(() => (seed === undefined ? null : isleTerrain({ seed })), [seed]);
  const seat = b?.seat ?? 0, holding = tool.kind !== "none" && !(tool.kind === "build" && tool.type === "road");
  // With a building in hand, whose each one is can be seen: it matters where it goes.
  const shared = !!b?.friend;
  const edges = useMemo((): GroundEdge[] => (!isle || !shared || !holding ? [] : isle.buildings.filter((x) => isIsle(x.type)).map((x) => ({ x: x.x, y: x.y, size: BUILDINGS[x.type].size, colour: x.by === seat ? MINE : THEIRS }))), [isle, shared, holding, seat]);
  const drop = () => { setTool({ kind: "none" }); setMark(null); };
  const { ground, ghost, held, look } = useGround<IsleType>({
    view, layout, land, tool, picked, mark, edges, fx: { weatherFx, villagers, colourBlind }, say,
    blocker: (type, x, y, id) => (isle ? isleBlocker(isle, type, x, y, id) : "Loading"),
    onRoad: (x, y) => hook.path(x, y, state.resources.coins), onRoadEnd: hook.pathEnd,
    onPut: (type, x, y) => { if (hook.act(tool.kind === "move" ? { do: "move", id: tool.id, x, y } : { do: "build", type, x, y })) { sound(tool.kind === "move" ? "place" : "hammer"); drop(); } },
    onPick: (id) => { setSure(null); setLedger(false); setPicked(id); },
    onDrop: drop,
    onEscape: () => { if (tool.kind !== "none") drop(); else if (asking) setAsking(false); else if (picked) setPicked(null); else if (ledger) setLedger(false); else onClose(); },
  });

  if (!b || !isle) return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/90 text-stone-200">
      <div className="text-center"><p>{hook.book ? "You have no island yet. Find one in Friends, under Towns." : "Sailing there…"}</p><button onClick={onClose} className="mt-3 h-10 rounded-xl btn-main px-4 text-sm font-semibold">Go home</button></div>
    </div>
  );
  const friend = b.friend?.name ?? null, age = isleAge(isle), room = ISLE_AGES[age - 1].room, up = isle.buildings.filter((x) => isIsle(x.type)), load = isleLoad(isle, b.last, now), next = isleNext(isle, b.seat, !b.friend, !!b.asked, b.last, now);
  const since = now - b.last, sails = since >= ISLE_REST_MS && Object.keys(load).length > 0, sel = picked === null ? undefined : isle.buildings.find((x) => x.id === picked);
  const over = (Object.entries(load) as [Resource, number][]).filter(([r, v]) => r !== "coins" && state.resources[r] + v > analysis.storage).length > 0;
  const mineWork = up.filter((x) => (x.construction as { by?: number } | undefined)?.by === b.seat)[0];
  const send = async () => { if (await hook.boat()) sound("coin"); };
  const take = (type: IsleType | "road") => { setPicked(null); setLedger(false); setMark(null); setTool(tool.kind === "build" && tool.type === type ? { kind: "none" } : { kind: "build", type }); };
  const follow = () => {
    if (next.do === "boat") void send();
    else if (next.do === "ask") setAsking(true);
    else if (next.do === "join" || next.do === "raise") { if (hook.act({ do: next.do, id: next.id })) sound(next.do === "join" ? "place" : "hammer"); }
    else if (next.do === "build") {
      const at = isleSpot(isle, next.type, b.seat), half = BUILDINGS[next.type].size / 2;
      setPicked(null);
      setLedger(false);
      setTool({ kind: "build", type: next.type });
      if (at) { setMark({ ...at, type: next.type }); look(at.x + half, at.y + half); }
    }
  };
  const label: Record<string, string> = { join: "Lay the path", raise: "Raise it", boat: "Send it home", ask: "Ask a friend", build: "Show me where" };
  const price = next.do === "raise" ? isleCost(next.type, (isle.buildings.find((x) => x.id === next.id)?.level ?? 0) + 1) : next.do === "build" ? isleCost(next.type, 1) : null;
  const fitText = (type: IsleType, f: ReturnType<typeof isleFit>) => (ISLE[type].makes && f.fit > 1 ? <Line label="Spot"><span className="text-emerald-200">+{Math.round((f.fit - 1) * 100)}%{f.beside ? `: ${f.beside} of ${friend ?? "your friend"}'s beside it` : ": the glade is near"}</span></Line> : null);

  return (
    <div className="absolute inset-0 z-20 bg-slate-950">
      {ground}
      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
        <button onClick={() => { setPicked(null); drop(); setLedger(!ledger); }} aria-expanded={ledger} className={`${CARD} min-w-0 px-3 py-1.5 text-left`}>
          <b className="block truncate text-sm text-amber-100">{b.name} <span className="font-normal text-stone-300">· {friend ? `with ${friend}` : ISLE_AGES[age - 1].name}</span></b>
          <span className="block text-xs tabular-nums text-stone-200"><Rich>🏠 </Rich>{up.length}/{room}<Rich> · ⛵ </Rich>{since >= ISLE_LOAD_MS ? "full" : `full in ${fmtTime((ISLE_LOAD_MS - since) / 1000)}`} <span className="text-amber-200">{ledger ? "▴" : "▾"}</span></span>
        </button>
        <button onClick={onClose} className="pointer-events-auto h-10 shrink-0 rounded-xl btn-main px-4 text-sm font-semibold shadow-2xl">Go home</button>
      </div>

      {ledger && (
        <div className={`${CARD} absolute left-2 top-16 max-h-[70%] w-[min(20rem,calc(100%-1rem))] overflow-y-auto p-3 sm:left-4 sm:top-20`}>
          <h3 className="font-display text-lg text-amber-100">Your boat</h3>
          <Line label="On board">{Object.keys(load).length ? <Goods bag={load} /> : <span className="text-stone-300">Nothing yet</span>}</Line>
          {over && <p className="mt-1 text-xs text-amber-200">Your stores at home cannot hold all of it.</p>}
          <button disabled={!sails} onClick={send} className={DO}>{sails ? "Send it home" : since < ISLE_REST_MS ? `Loads for ${fmtTime((ISLE_REST_MS - since) / 1000)} more` : "Nothing to load yet"}</button>
          <h3 className="mt-3 font-display text-lg text-amber-100">The island</h3>
          <Line label="Friend">{friend ? `${friend} has a boat of their own that fills just the same` : b.asked ? `Waiting for ${b.asked} to answer` : "Nobody yet"}</Line>
          <Line label="Boats">{isle.trips} sailed{age < ISLE_TOP ? `. At ${ISLE_AGES[age].boats} there is room for ${ISLE_AGES[age].room} buildings, and they can be raised to level ${age + 1}` : ""}</Line>
          <Line label="Tip">A building makes {Math.round(BESIDE * 100)}% more for each of your friend&apos;s within two squares, up to three</Line>
          {!friend && <button onClick={() => { setLedger(false); setAsking(true); }} className={`${GREY} mt-2 w-full`}>{b.asked ? "Ask somebody else" : "Ask a friend over"}</button>}
        </div>
      )}

      {asking && !friend && (
        <div className={`${CARD} absolute inset-x-2 top-16 mx-auto max-w-sm p-3 sm:top-24`}>
          <div className="flex items-center justify-between"><h3 className="font-display text-lg text-amber-100">Who shall build here with you?</h3><button onClick={() => setAsking(false)} aria-label="Close" className="h-8 w-8 rounded-lg text-stone-300 hover:bg-veil/10">✕</button></div>
          <AskList hook={hook} onDone={() => { setAsking(false); say("They have been asked: it waits for them in their town", true); }} />
        </div>
      )}

      {sel && (
        <div className={`${CARD} absolute inset-x-2 bottom-2 max-h-[60%] overflow-y-auto p-3 sm:inset-x-auto sm:right-4 sm:top-20 sm:bottom-auto sm:w-80`}>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-xl text-amber-100">{sel.id === 1 ? "Landing hall" : BUILDINGS[sel.type].name}</h3>
            <button onClick={() => setPicked(null)} aria-label="Close" className="h-8 w-8 rounded-lg text-stone-300 hover:bg-veil/10">✕</button>
          </div>
          {sel.id === 1 ? (
            <><p className="text-xs text-stone-300">Where both boats land. Every building needs a path that leads here.</p><Line label="On board">{Object.keys(load).length ? <Goods bag={load} /> : "Nothing yet"}</Line><button disabled={!sails} onClick={send} className={DO}>{sails ? "Send your boat home" : "The boat is loading"}</button></>
          ) : isIsle(sel.type) ? (() => {
            const type = sel.type, fit = isleFit(isle, type, sel.x, sel.y, sel.by, sel.id), why = isleRaiseBlocker(isle, sel, b.seat), cost = isleCost(type, Math.min(ISLE_TOP, sel.level + 1)), mine = sel.by === b.seat || !friend, afford = canAfford(state.resources, cost);
            return (
              <>
                <p className="text-xs text-stone-300">{BUILDINGS[type].blurb}</p>
                {friend && <Line label="Built by">{sel.by === b.seat ? "You" : friend}</Line>}
                {sel.construction ? <Line label={sel.level ? "Raising" : "Building"}><b className="tabular-nums">{fmtTime((sel.construction.endsAt - now) / 1000)}</b> left</Line> : <Line label="Level">{sel.level} of {ISLE_TOP}</Line>}
                {!isleJoined(isle).has(sel.id) && <><p className="mt-2 rounded-lg bg-rose-500/20 p-2 text-xs text-rose-100">No path leads to it, so it makes nothing.</p><button onClick={() => { if (hook.act({ do: "join", id: sel.id })) sound("place"); }} className={DO}>Lay the path</button></>}
                <Does type={type} level={Math.max(1, sel.level)} fit={fit.fit} />
                {fitText(type, fit)}
                {sel.level >= 1 && sel.level < ISLE_TOP && !sel.construction && (
                  <div className="mt-2 border-t border-veil/10 pt-1">
                    <Line label={`Level ${sel.level + 1}`}><Cost cost={cost} have={state.resources} size={18} /></Line>
                    <button disabled={!!why || !afford} onClick={() => { if (hook.act({ do: "raise", id: sel.id })) sound("hammer"); }} className={DO}>{why ?? (afford ? `Raise it · ${fmtTime(isleMs(type, sel.level + 1) / 1000)}` : "Not enough resources")}</button>
                  </div>
                )}
                {mine && (
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => { setTool({ kind: "move", id: sel.id }); setPicked(null); }} className={GREY}>Move</button>
                    <button onClick={() => { if (sure !== sel.id) { setSure(sel.id); return; } if (hook.act({ do: "clear", id: sel.id })) { setPicked(null); setSure(null); } }} className={GREY}>{sure === sel.id ? "Really? Half comes back" : "Take down"}</button>
                  </div>
                )}
              </>
            );
          })() : (
            <><p className="text-xs text-stone-300">A path to the landing hall.</p><button onClick={() => { if (hook.act({ do: "clear", id: sel.id })) setPicked(null); }} className={`${GREY} mt-2`}>Take it up</button></>
          )}
        </div>
      )}

      {!(sel && phone) && (
        <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-col items-center gap-2 sm:bottom-4">
          {held ? (
            <div className={`${CARD} w-full max-w-xl px-3 py-2`}>
              <div className="flex items-center gap-2">
                <b className="truncate text-sm text-amber-100">{tool.kind === "move" ? "Move the " : ""}{held === "road" ? "Path" : BUILDINGS[held].name}</b>
                {tool.kind === "build" && <Cost cost={held === "road" ? BUILDINGS.road.cost : isleCost(held as IsleType, 1)} have={state.resources} size={18} />}
                <button onClick={drop} className={`${GREY} ml-auto shrink-0`}>{held === "road" ? "Done" : "Cancel"}</button>
              </div>
              {held === "road" ? <p className="text-xs text-stone-300">Drag across the ground to lay it.</p> : (
                <>
                  <p className="text-xs text-stone-300">{BUILDINGS[held].blurb}</p>
                  {tool.kind === "build" && !phone && <Does type={held as IsleType} level={1} fit={ghost?.valid ? isleFit(isle, held as IsleType, ghost.x, ghost.y, b.seat).fit : 1} />}
                  {ghost?.valid && fitText(held as IsleType, isleFit(isle, held as IsleType, ghost.x, ghost.y, b.seat, tool.kind === "move" ? tool.id : 0))}
                  {friend && <p className="mt-1 text-xs text-stone-300"><b style={{ color: THEIRS }}>Blue</b> is {friend}&apos;s, <b style={{ color: MINE }}>gold</b> is yours. Beside theirs, yours makes more.</p>}
                  {ghost?.why && <p className="mt-1 text-xs text-rose-200">{ghost.why}</p>}
                </>
              )}
            </div>
          ) : (
            <div className={`${CARD} flex w-full max-w-xl items-center gap-3 px-3 py-2`}>
              <span className="min-w-0 flex-1 text-xs sm:text-sm">{next.do === "wait" && mineWork ? <>Your builders are on the {BUILDINGS[mineWork.type].name.toLowerCase()}: <b className="tabular-nums">{fmtTime((mineWork.construction!.endsAt - now) / 1000)}</b> left.</> : next.text}{price && <span className="mt-1 block"><Cost cost={price} have={state.resources} size={16} /></span>}</span>
              {label[next.do] && <button onClick={follow} disabled={next.do === "raise" && !!price && !canAfford(state.resources, price)} className="shrink-0 rounded-lg btn-main px-3 py-2 text-xs font-semibold disabled:opacity-40">{label[next.do]}</button>}
            </div>
          )}
          {!(held && phone) && <nav className={`${CARD} no-scrollbar flex max-w-full gap-1.5 overflow-x-auto p-1.5 sm:gap-2 sm:p-2`} aria-label="Build">
            {(["road", ...ISLE_TYPES] as (IsleType | "road")[]).map((t) => {
              const n = up.filter((x) => x.type === t).length, d = t === "road" ? null : ISLE[t], all = d?.limit !== undefined && n >= d.limit, full = !!d && (all || up.length >= room), on = tool.kind === "build" && tool.type === t;
              return (
                <button key={t} disabled={full} onClick={() => take(t)} aria-pressed={on} title={BUILDINGS[t].blurb}
                  className={`flex h-[5.4rem] w-[5.6rem] shrink-0 flex-col items-center rounded-xl border px-1 pb-1 text-center sm:h-[6.4rem] sm:w-28 ${on ? "border-amber-300 chosen" : "border-veil/5 tile hover:bg-veil/10"} disabled:opacity-40`}>
                  <BuildingThumb type={t} w={phone ? 70 : 96} h={phone ? 40 : 56} />
                  <span className="w-full truncate text-[11px] font-semibold text-stone-100 sm:text-xs">{t === "road" ? "Path" : BUILDINGS[t].name}</span>
                  <span className="flex w-full justify-center truncate text-[10px] text-stone-300 sm:text-[11px]">{full ? (all ? "All built" : "No room") : <Cost cost={t === "road" ? BUILDINGS.road.cost : { coins: d!.cost.coins }} have={state.resources} size={13} />}</span>
                </button>
              );
            })}
          </nav>}
        </div>
      )}
    </div>
  );
}
