"use client";

// Things done together with other players: phrases in the guild, requests for
// goods, and guest fairs (game/asks.ts, game/fairs.ts). Tabs of the Neighbours
// panel, and the watch that keeps an eye on the server while the game is open.

import { useCallback, useEffect, useState } from "react";
import {
  ASK_MAX, ASKS_PER_DAY, FAIRS, FAIR_MAX_STALLS, FAIR_PURSE, FAIR_STARTS, FAIR_TOWNHALL, PHRASES, RESOURCES, RESOURCE_META, STALLS, STALL_IDS, analyze, announceFair, askLeft, askThanks, fairCost, fairProblem,
  neighbourStalls, sendStall, sendToAsk, stallCost, stallTakings, syncFair, walkFair,
  type FairTheme, type GameState, type GoodsAsk, type GuestFair, type GuildNote, type PhraseId, type Resource, type Result, type StallId,
} from "@/game";
import { useAccount } from "./account";
import { call } from "./call";
import { Glyph } from "./glyph";
import { ResIcon } from "./goods";
import { fmt, fmtTime } from "./ui";

type Apply = (f: (s: GameState) => Result) => boolean;
type Flash = (m: string, good?: boolean) => void;
interface Props { state: GameState; apply: Apply; flash: Flash }
const clock = () => Date.now();
const field = "rounded bg-veil/10 px-1.5 py-1 text-xs text-stone-100";
const goods = RESOURCES.filter((r) => r !== "coins");
const lower = (r: Resource) => RESOURCE_META[r].label.toLowerCase();

const ago = (ms: number) => (ms < 60_000 ? "just now" : ms < 3_600_000 ? `${Math.floor(ms / 60_000)} min ago` : ms < 86_400_000 ? `${Math.floor(ms / 3_600_000)} h ago` : `${Math.floor(ms / 86_400_000)} d ago`);

// ------------------------------------------------------------------- phrases

export function GuildTalk({ now, names, flash }: { now: number; names: Map<string, string>; flash: Flash }) {
  const me = useAccount().userId;
  const [notes, setNotes] = useState<GuildNote[] | null>(null);
  const [open, setOpen] = useState(false);
  const load = useCallback(() => void call({ action: "notes" }).then((r) => { if (r.ok) setNotes(r.notes as GuildNote[]); }), []);
  useEffect(() => { load(); const id = setInterval(load, 20_000); return () => clearInterval(id); }, [load]);
  const say = async (phrase: PhraseId) => {
    setOpen(false);
    const r = await call({ action: "say", phrase });
    if (r.ok) load(); else flash(r.error);
  };
  return (
    <section className="rounded-xl tile p-2 text-xs">
      <div className="mb-1 sect text-[11px]">Guild talk</div>
      <div className="flex max-h-40 flex-col-reverse gap-1 overflow-y-auto">
        {notes?.map((n) => (
          <div key={n.id} className={`rounded-lg px-2 py-1 ${n.owner === me ? "self-end bg-amber-300/15" : "self-start bg-veil/10"}`}>
            <span className="text-stone-100">{PHRASES[n.phrase]}</span>
            <span className="block text-[10px] text-stone-400">{n.owner === me ? "You" : names.get(n.owner) ?? "A member"} · {ago(now - n.at)}</span>
          </div>
        ))}
      </div>
      {notes?.length === 0 && <p className="text-stone-400">Nobody has said anything yet.</p>}
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="mt-2 w-full rounded-lg btn-plain py-1.5">Say something</button>
      {open && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {(Object.keys(PHRASES) as PhraseId[]).map((p) => <button key={p} onClick={() => say(p)} className="rounded-lg tile px-2 py-1.5 text-left text-stone-200 hover:bg-veil/10">{PHRASES[p]}</button>)}
        </div>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ requests

let wanted: { good: Resource; amount: number } | null = null;
/** Fill in the request form with this the next time it is shown. */
export const askPlayersFor = (good: Resource, amount: number) => { wanted = { good, amount: Math.min(ASK_MAX, Math.max(1, amount || 50)) }; };

type OtherAsk = GoodsAsk & { name: string; friend: boolean };

export function RequestsTab({ state, apply, flash }: Props) {
  const [mine, setMine] = useState<GoodsAsk | null>(null);
  const [asks, setAsks] = useState<OtherAsk[] | null>(null);
  const [form, setForm] = useState(() => wanted ?? { good: "planks" as Resource, amount: 50 });
  const [give, setGive] = useState<Record<number, number>>({});
  const load = useCallback(() => void call({ action: "asks" }).then((r) => { if (r.ok) { setMine(r.mine as GoodsAsk | null); setAsks(r.asks as OtherAsk[]); } }), []);
  useEffect(() => { load(); }, [load]);
  const ask = async () => {
    const r = await call({ action: "ask", ...form });
    if (!r.ok) return flash(r.error);
    flash(`📣 Every town can see that you need ${lower(form.good)}`, true);
    load();
  };
  const send = async (a: OtherAsk, amount: number) => {
    const check = sendToAsk(state, a.good, amount, a.name, false, clock());
    if (!check.ok) return flash(check.error);
    const r = await call({ action: "fillAsk", id: a.id, amount });
    if (!r.ok) { flash(r.error); return load(); }
    const took = Number(r.took);
    if (apply((s) => sendToAsk(s, a.good, took, a.name, !!r.last, Date.now()))) flash(`📦 ${fmt(took)} ${lower(a.good)} sent to ${a.name}: +${fmt(askThanks(a.good, took))} coins${r.last ? ", +1 ⭐" : ""}`, true);
    load();
  };
  return (
    <div className="mt-3 space-y-2 text-xs">
      {mine ? (
        <div className="rounded-xl bg-amber-300/10 p-2">
          <div className="flex items-center gap-2"><ResIcon r={mine.good} size={24} /><span className="flex-1 text-amber-100">You asked for {fmt(mine.amount)} {lower(mine.good)}</span>
            <button onClick={() => void call({ action: "closeAsk" }).then(load)} className="rounded-lg btn-plain px-2 py-1">Withdraw</button></div>
          <div className="mt-1.5 h-1.5 rounded-full bg-veil/10"><div className="h-full rounded-full bg-amber-300" style={{ width: `${(mine.filled / mine.amount) * 100}%` }} /></div>
          <p className="mt-1 text-[11px] text-stone-400">{fmt(mine.filled)} sent so far · open for {fmtTime((mine.until - state.time) / 1000)}. What is sent waits for you here.</p>
        </div>
      ) : (
        <div className="rounded-xl tile p-2">
          <p className="mb-1.5 text-stone-300">Short of something? Ask, and any town may send you some. It costs you nothing.</p>
          <div className="flex items-center gap-1">
            <input type="number" aria-label="How much" min={1} max={ASK_MAX} value={form.amount} onChange={(e) => setForm({ ...form, amount: Math.floor(+e.target.value) })} className={`${field} w-20`} />
            <select aria-label="Which goods" value={form.good} onChange={(e) => setForm({ ...form, good: e.target.value as Resource })} className={`${field} min-w-0 flex-1`}>{goods.map((r) => <option key={r} value={r}>{RESOURCE_META[r].label}</option>)}</select>
            <button onClick={ask} className="rounded-lg btn-main px-3 py-1 font-semibold">Ask</button>
          </div>
          <p className="mt-1 text-[11px] text-stone-500">Up to {fmt(ASK_MAX)}, open for a day, {ASKS_PER_DAY} requests a day.</p>
        </div>
      )}
      <div className="sect pt-1 text-[11px]">Other towns need</div>
      {asks === null && <p className="text-stone-400">Loading…</p>}
      {asks?.length === 0 && <p className="text-stone-400">Nobody is short of anything right now.</p>}
      {asks?.map((a) => {
        const left = askLeft(a), have = Math.floor(state.resources[a.good]), n = Math.min(left, give[a.id] ?? Math.min(left, have));
        return (
          <div key={a.id} className="rounded-xl tile p-2">
            <div className="flex items-center gap-2">
              <ResIcon r={a.good} size={24} />
              <span className="min-w-0 flex-1"><span className="block truncate text-stone-100">{a.name}{a.friend && <span className="ml-1 text-amber-300">· your guild</span>}</span><span className="block text-stone-400">{fmt(left)} {lower(a.good)} still wanted · you have {fmt(have)}</span></span>
            </div>
            <div className="mt-1.5 flex items-center gap-1">
              <input type="number" aria-label="How much to send" min={1} max={left} value={n} onChange={(e) => setGive({ ...give, [a.id]: Math.max(0, Math.floor(+e.target.value)) })} className={`${field} w-20`} />
              <span className="flex-1 text-stone-400">{n > 0 && `+${fmt(askThanks(a.good, n))} coins`}{n > 0 && n >= left && ", +1 reputation"}</span>
              <button disabled={n < 1 || n > have} onClick={() => send(a, n)} className="rounded-lg btn-gold px-3 py-1 font-semibold disabled:opacity-40">Send</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// --------------------------------------------------------------------- fairs

interface ListedFair { fair: GuestFair; hostName: string; stalls: { sender: string; kind: StallId; from: string }[] }
const START_NAMES: Record<number, string> = { 15: "15 min", 60: "1 hour", 180: "3 hours", 480: "8 hours", 1440: "1 day" };
/** When it opens or closes, with the clock time, since a fair is something to come back for. */
const when = (f: GuestFair, now: number) => {
  const at = (t: number) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return now < f.opensAt ? `Opens in ${fmtTime((f.opensAt - now) / 1000)}, at ${at(f.opensAt)}` : now < f.endsAt ? `Open until ${at(f.endsAt)}` : "Over";
};

export function FairsTab({ state, apply, flash }: Props) {
  const me = useAccount().userId;
  const [fairs, setFairs] = useState<ListedFair[] | null>(null);
  const [theme, setTheme] = useState<FairTheme>("food");
  const [minutes, setMinutes] = useState(60);
  const [picking, setPicking] = useState<number | null>(null);
  const load = useCallback(() => void call({ action: "fairs" }).then((r) => {
    if (!r.ok) return;
    const list = r.fairs as ListedFair[], own = list.find((f) => f.fair.host === me);
    setFairs(list);
    if (own) apply((s) => syncFair(s, own.fair, own.stalls, Date.now()));
  }), [apply, me]);
  // Once, when the tab opens.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setTimeout(load, 0); return () => clearTimeout(id); }, []);
  // Stalls come in while it is open.
  useEffect(() => { const id = setInterval(() => void call({ action: "fairs" }).then((r) => { if (r.ok) setFairs(r.fairs as ListedFair[]); }), 30_000); return () => clearInterval(id); }, []);
  const th = analyze(state).townhallLevel, now = state.time;
  const mine = fairs?.find((f) => f.fair.host === me), others = fairs?.filter((f) => f.fair.host !== me) ?? [];
  const hold = async () => {
    const why = fairProblem(state, theme, minutes);
    if (why) return flash(why);
    const r = await call({ action: "holdFair", theme, minutes });
    if (!r.ok) return flash(r.error);
    if (apply((s) => announceFair(s, r.fair as GuestFair, Date.now()))) flash(`🎪 The ${FAIRS[theme].name.toLowerCase()} is cried on every road`, true);
    load();
  };
  const send = async (f: ListedFair, kind: StallId) => {
    const check = sendStall(state, kind, f.hostName, clock());
    if (!check.ok) return flash(check.error);
    const r = await call({ action: "sendStall", id: f.fair.id, kind, size: th });
    if (!r.ok) return flash(r.error);
    if (apply((s) => sendStall(s, kind, f.hostName, Date.now()))) flash(`🎪 Your ${STALLS[kind].name.toLowerCase()} is on its way to ${f.hostName}`, true);
    setPicking(null);
    load();
  };
  const walk = (f: GuestFair) => { if (apply((s) => walkFair(s, f, Date.now()))) flash(`🎀 A ribbon from the fair, and ${fmt(FAIR_PURSE * th)} coins`, true); };
  const walkButton = (f: GuestFair) => now >= f.opensAt && now < f.endsAt && (
    <button disabled={state.fairWalks?.last.includes(f.id)} onClick={() => walk(f)} className="rounded-lg btn-gold px-3 py-1.5 font-semibold disabled:opacity-40">{state.fairWalks?.last.includes(f.id) ? "Ribbon won" : "Walk round it"}</button>
  );
  const row = (stalls: { from: string; kind: StallId }[]) => (
    <ul className="mt-1.5 space-y-0.5 text-stone-300">{stalls.map((x, i) => <li key={i} className="flex justify-between"><span>{STALLS[x.kind].name}</span><span className="truncate pl-2 text-stone-400">{x.from}</span></li>)}</ul>
  );
  return (
    <div className="mt-3 space-y-2 text-xs">
      {fairs === null ? <p className="text-stone-400">Loading…</p> : mine ? (
        <div className="rounded-xl bg-amber-300/10 p-2">
          <div className="flex items-center gap-2"><Glyph id="tent" fallback="🎪" size={20} /><span className="flex-1"><span className="block text-sm text-amber-100">Your {FAIRS[mine.fair.theme].name.toLowerCase()}</span><span className="text-stone-400">{when(mine.fair, now)}</span></span>{walkButton(mine.fair)}</div>
          {row([...neighbourStalls(state.seed, mine.fair.id), ...mine.stalls])}
          <p className="mt-1.5 text-[11px] text-stone-400">{mine.stalls.length} of {FAIR_MAX_STALLS} places taken by other players. Every stall pays you for its pitch when the fair ends, and people are happier while it is on.</p>
        </div>
      ) : (
        <div className="rounded-xl tile p-2">
          <div className="text-sm text-stone-100">Hold a guest fair</div>
          <p className="mt-0.5 text-stone-400">Other towns send stalls to your green for two hours. Two neighbours always come.</p>
          <div className="mt-2 grid grid-cols-3 gap-1" role="radiogroup" aria-label="Kind of fair">
            {(Object.keys(FAIRS) as FairTheme[]).map((k) => <button key={k} role="radio" aria-checked={theme === k} onClick={() => setTheme(k)} className={`rounded-lg px-1 py-1.5 ${theme === k ? "chosen" : "tile text-stone-300"}`}>{FAIRS[k].name}</button>)}
          </div>
          <p className="mt-1 text-[11px] text-stone-400">{FAIRS[theme].note}</p>
          <div className="mt-1.5 text-stone-300">Opens in</div>
          <div className="mt-1 grid grid-cols-5 gap-1" role="radiogroup" aria-label="Opens in">
            {FAIR_STARTS.map((m) => <button key={m} role="radio" aria-checked={minutes === m} onClick={() => setMinutes(m)} className={`rounded-lg px-0.5 py-1.5 text-[11px] ${minutes === m ? "chosen" : "tile text-stone-300"}`}>{START_NAMES[m]}</button>)}
          </div>
          <button disabled={!!fairProblem(state, theme, minutes)} onClick={hold} className="mt-2 w-full rounded-lg btn-main py-2 font-semibold disabled:opacity-40">{th < FAIR_TOWNHALL ? `Needs Town Hall ${FAIR_TOWNHALL}` : `Hold the fair · ${fmt(fairCost(state))} coins`}</button>
        </div>
      )}
      <div className="sect pt-1 text-[11px]">Fairs in other towns</div>
      {fairs !== null && !others.length && <p className="text-stone-400">No fairs announced. Hold one, and tell your guild.</p>}
      {others.map((f) => {
        const ours = f.stalls.find((x) => x.sender === me), full = f.stalls.length >= FAIR_MAX_STALLS;
        return (
          <div key={f.fair.id} className="rounded-xl tile p-2">
            <div className="flex items-center gap-2"><Glyph id="tent" fallback="🎪" size={20} /><span className="min-w-0 flex-1"><span className="block truncate text-sm text-stone-100">{FAIRS[f.fair.theme].name} at {f.hostName}</span><span className="text-stone-400">{when(f.fair, now)}</span></span>{walkButton(f.fair)}</div>
            <p className="mt-1 text-stone-400">{f.stalls.length} of {FAIR_MAX_STALLS} places taken. {FAIRS[f.fair.theme].note}</p>
            {ours ? <p className="mt-1 text-amber-200">Your {STALLS[ours.kind].name.toLowerCase()} is there. It comes home with its takings when the fair ends.</p>
              : full ? <p className="mt-1 text-stone-400">There is no room for another stall.</p>
              : picking !== f.fair.id ? <button onClick={() => setPicking(f.fair.id)} className="mt-1.5 w-full rounded-lg btn-plain py-1.5">Send a stall</button>
              : (
                <div className="mt-1.5 space-y-1">
                  {STALL_IDS.map((k) => {
                    const c = stallCost(k, th), can = state.resources[c.good] >= c.amount, liked = FAIRS[f.fair.theme].likes.includes(k);
                    return (
                      <button key={k} disabled={!can} onClick={() => send(f, k)} className="flex w-full items-center gap-2 rounded-lg bg-veil/5 px-2 py-1.5 text-left hover:bg-veil/10 disabled:opacity-40">
                        <span className="min-w-0 flex-1 text-stone-100">{STALLS[k].name}{liked && <span className="ml-1 text-amber-300">· sells best</span>}</span>
                        <span className="flex items-center gap-1 text-stone-300"><ResIcon r={c.good} size={16} />{fmt(c.amount)}</span>
                        <span className="w-24 text-right text-emerald-300">about {fmt(stallTakings(f.fair.theme, k, th, f.stalls.length + 1))} coins</span>
                      </button>
                    );
                  })}
                </div>
              )}
          </div>
        );
      })}
    </div>
  );
}

// --------------------------------------------------------------------- watch

const SEEN_KEY = "edenbridge.friends.v1";
const WATCH_MS = 120_000;
/** The panel was opened: phrases and requests up to now have been seen. */
export const markSeen = () => localStorage.setItem(SEEN_KEY, String(Date.now()));

/** Asks the server now and then what waits, for the number on the menu, and brings the town's own fair up to date. */
export function SocialWatch({ apply, flash, open, onCount, onDice }: { apply: Apply; flash: Flash; open: boolean; onCount: (n: number) => void; /** Dice tables that wait for us. */ onDice: (n: number) => void }) {
  useEffect(() => {
    let last = 0, lastDice = 0, told = "", gone = false;
    const look = async () => {
      if (document.visibilityState !== "visible") return;
      const r = await call({ action: "waiting", since: Number(localStorage.getItem(SEEN_KEY)) || 0 });
      if (!r.ok || gone) return;
      const things = Number(r.parcels) + Number(r.sales), n = things + Number(r.asks) + Number(r.notes);
      onCount(open ? 0 : n + (Number(r.dice) || 0));
      if (!open && things > last) flash(`📬 ${things === 1 ? "Something has" : `${things} things have`} come in from other towns: open Friends`, true);
      last = things;
      const dice = Number(r.dice) || 0;
      onDice(dice);
      if (dice > lastDice) flash("🎲 Another player waits for you at the dice table: open Things to do, then Dice", true);
      lastDice = dice;
      const f = r.fair as { fair: GuestFair; stalls: { from: string; kind: StallId }[] } | null;
      // Only news is applied: applying anything also ends the chance to undo.
      if (f && JSON.stringify(f) !== told) apply((s) => syncFair(s, f.fair, f.stalls, Date.now()));
      told = JSON.stringify(f);
    };
    const first = setTimeout(look, open ? 3000 : 4000), id = setInterval(look, WATCH_MS);
    return () => { gone = true; clearTimeout(first); clearInterval(id); };
  }, [apply, flash, open, onCount, onDice]);
  return null;
}
