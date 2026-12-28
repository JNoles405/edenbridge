"use client";

// Neighbours (docs/SERVER_PLAN.md, phase 3): other players' towns, helping
// them, guilds, the player market and invite links. Shown only when signed in
// (cloud saves on). The server keeps the shared record (src/server/social.ts);
// what a city gains or pays is applied here with the game's own commands.

import { CrestBadge } from "./crest";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CONVOY_MAX, CONVOYS_PER_DAY, convoyHours, guildHalls, wonderThanks, type GuildWonder, type GuildWonderId, type Convoy, GIFT_MAX, GUILD_PROJECT_GOAL, giveGoods, giveProblem, guildTaxMult, projectValue, receiveGifts, type PlayerGift,
  HELPS_PER_DAY, RESOURCES, RESOURCE_META, collectSales, helpGiven, postOffer, receiveHelp, refundOffer, setGuild, takeOffer,
  AUCTION_HOURS, RELIEF_MAX, WAR_PRIZES, auctionReturns, distress, nextBid, fairReturns, placeBid, putUpLot, receiveRelief, sendRelief, warPrize,
  type AuctionReturns, type FairReturns, type Relief, type GameState, type GuildInfo, type MarketOffer, type OtherTown, type Resource, type Result,
} from "@/game";
import type { Plea, Profile, Standing, StoredLot, StoredOffer } from "@/server/social";
import { useAccount } from "./account";
import { call, callMany, type Reply } from "./call";
import { Glyph, Rich } from "./glyph";
import { IsleTab, type IsleHook } from "./isle";
import { InviteTab, collectThanks } from "./invite";
import { WonderTab } from "./guildwonder";
import { FairsTab, GuildTalk, RequestsTab, markSeen } from "./together";
import { PANEL, fmt, fmtTime } from "./ui";
import { WorldMap } from "./worldmap";

/** The time, outside render. */
const clock = () => Date.now();

type Tab = "isle" | "towns" | "ranks" | "guild" | "wonder" | "war" | "market" | "auction" | "requests" | "relief" | "invite" | "fairs";
/** Five things to do with other towns, each with its own pages. */
const GROUPS: { id: string; glyph: string; label: string; pages: [Tab, string][] }[] = [
  { id: "towns", glyph: "houses", label: "Towns", pages: [["towns", "All towns"], ["isle", "Island"], ["ranks", "Ranks"], ["invite", "Invite"]] },
  { id: "guild", glyph: "shield", label: "Guild", pages: [["guild", "Guild"], ["wonder", "Wonder"], ["war", "War"]] },
  { id: "help", glyph: "hands", label: "Help", pages: [["requests", "Requests"], ["relief", "Relief"]] },
  { id: "fairs", glyph: "tent", label: "Fairs", pages: [["fairs", "Fairs"]] },
  { id: "trade", glyph: "scales", label: "Trade", pages: [["market", "Market"], ["auction", "Auction"]] },
];
type WonderThanks = { kind: GuildWonderId; value: number }[];
type Rank = { rank: number; owner: string; name: string; title: string; residents: number; townhall: number };
let opensOn: Tab = "towns";
/** Open Friends on this page the next time it is shown. */
export const friendsPage = (tab: Tab) => { opensOn = tab; };
type MyGuild = GuildInfo & { progress?: number; goal?: number };

export function NeighboursPanel({ dice, onDice, state, townhall, isle, onIsle, apply, flash, onVisit, onClose }: {
  state: GameState;
  townhall: number;
  isle: IsleHook;
  /** Goes to the shared island. */
  onIsle: () => void;
  apply: (f: (s: GameState) => Result) => boolean;
  flash: (m: string, good?: boolean) => void;
  onVisit: (owner: string) => void;
  /** Dice tables where somebody waits for us, and the way to them. */
  dice: number; onDice: () => void;
  onClose: () => void;
}) {
  const owner = useAccount().userId ?? "";
  const [tab, setTab] = useState<Tab>(opensOn);
  const [towns, setTowns] = useState<Profile[] | null>(null);
  const [guilds, setGuilds] = useState<(GuildInfo & { members: number })[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [offers, setOffers] = useState<StoredOffer[]>([]);
  const [mine, setMine] = useState<StoredOffer[]>([]);
  const [helped, setHelped] = useState<Set<string>>(new Set());
  const [ranks, setRanks] = useState<Rank[] | null>(null);
  const [project, setProject] = useState<{ progress: number; goal: number } | null>(null);
  const [giftTo, setGiftTo] = useState<string | null>(null);
  const [caravanTo, setCaravanTo] = useState<string | null>(null);
  const me = useAccount().userId ?? null;
  const [road, setRoad] = useState<(Convoy & { senderName?: string; recipientName?: string })[]>([]);
  const [war, setWar] = useState<{ standings: Standing[]; last: Standing[] } | null>(null);
  const [lots, setLots] = useState<StoredLot[]>([]);
  const [myLots, setMyLots] = useState<StoredLot[]>([]);
  const [bids, setBids] = useState<Record<number, number>>({});
  const [pleas, setPleas] = useState<(Plea & { name: string })[]>([]);
  const [lotForm, setLotForm] = useState({ good: "planks" as Resource, amount: 100, minBid: 100 });
  const [relief, setRelief] = useState({ good: "wood" as Resource, amount: 100 });
  const [form, setForm] = useState({ give: "wood" as Resource, giveAmount: 100, want: "stone" as Resource, wantAmount: 100, gname: "", gtag: "", gift: "bread" as Resource, giftAmount: 50, cgood: "planks" as Resource, camount: 300, pgood: "wood" as Resource, pamount: 200 });
  const fail = useCallback((r: Reply) => { if (!r.ok) flash(r.error); return r.ok; }, [flash]);

  const refresh = useCallback(async () => {
    const [t, g, m, o, lb] = await callMany(["towns", "guilds", "myGuild", "offers", "leaderboard"]);
    if (lb.ok) setRanks(lb.top as Rank[]);
    if (t.ok) { setTowns(t.towns as Profile[]); setHelped(new Set(t.helped as string[])); }
    if (g.ok) setGuilds(g.guilds as (GuildInfo & { members: number })[]);
    if (m.ok) {
      setMembers((m.members as Profile[]) ?? []);
      const full = (m.guild as MyGuild | null) ?? null;
      setProject(full ? { progress: full.progress ?? 0, goal: full.goal ?? GUILD_PROJECT_GOAL } : null);
      const info: GuildInfo | null = full && { id: full.id, name: full.name, tag: full.tag, members: full.members, level: full.level ?? 0, wonders: full.wonders ?? [] };
      if ((info?.id ?? null) !== (state.guild?.id ?? null) || (info && (info.members !== state.guild?.members || info.level !== (state.guild?.level ?? 0) || String(info.wonders) !== String(state.guild?.wonders ?? [])))) apply((s) => setGuild(s, info, Date.now()));
    }
    if (o.ok) { setOffers(o.offers as StoredOffer[]); setMine(o.mine as StoredOffer[]); }
    // Collect what came in while away: help from neighbours, and payment for sales.
    const [h, sold, gifts, arrived, loads, fairs, thanks, raised] = await callMany(["claimHelps", "settle", "claimGifts", "claimConvoys", "claimAsks", "settleFairs", "claimInvites", "claimWonders"]);
    if (raised.ok && (raised.thanks as WonderThanks).length && apply((s) => wonderThanks(s, raised.thanks as WonderThanks, Date.now()))) flash("🏛️ Your guild's wonder is finished: coins and reputation for your part in it", true);
    if (thanks.ok) collectThanks(thanks.friends as string[], apply, flash);
    if (loads.ok && (loads.gifts as PlayerGift[]).length) {
      const list = loads.gifts as PlayerGift[];
      if (apply((s) => receiveGifts(s, list, Date.now()))) flash(`📦 ${list[0].senderName} ${list.length > 1 ? `and ${list.length - 1} more ` : ""}sent what you asked for`, true);
    }
    if (fairs.ok) {
      const r = fairs as unknown as FairReturns;
      if ((r.hosted.length || r.sent.length) && apply((s) => fairReturns(s, r, Date.now()))) flash(r.hosted.length ? "🎪 Your fair is over, and the stalls have paid" : "🎪 Your stall is home from the fair with its takings", true);
    }
    if (arrived.ok && (arrived.convoys as PlayerGift[]).length) {
      const list = arrived.convoys as PlayerGift[];
      if (apply((s) => receiveGifts(s, list, Date.now()))) flash(`🐪 ${list.length} ${list.length === 1 ? "caravan" : "caravans"} arrived from friends`, true);
    }
    if (gifts.ok && (gifts.gifts as PlayerGift[]).length) {
      const list = gifts.gifts as PlayerGift[];
      if (apply((s) => receiveGifts(s, list, Date.now()))) flash(`🎁 ${list.length} ${list.length === 1 ? "gift" : "gifts"} from friends`, true);
    }
    if (h.ok && Number(h.helpers) > 0 && apply((s) => receiveHelp(s, Number(h.helpers), Date.now()))) flash(`🤝 ${h.helpers} neighbours lent a hand`, true);
    if (sold.ok && (sold.sold as MarketOffer[]).length) {
      const list = sold.sold as MarketOffer[];
      if (apply((s) => collectSales(s, list, Date.now()))) flash(`💰 ${list.length} market ${list.length === 1 ? "sale" : "sales"} paid`, true);
    }
    // Guild wars, the auction house and relief: collect what is owed, then list what is on.
    const [prize, auction, rel] = await callMany(["claimWar", "settleAuctions", "claimRelief"]);
    if (prize.ok && Number(prize.place) > 0 && apply((s) => warPrize(s, Number(prize.place), Number(prize.week), Date.now()))) flash(`⚔️ Your guild placed ${prize.place} in last week's guild war!`, true);
    if (auction.ok) {
      const r = auction as unknown as AuctionReturns;
      if ((r.won.length || r.sold.length || r.unsold.length || r.refunds) && apply((s) => auctionReturns(s, r, Date.now()))) flash("🔨 The auction house settled up with you", true);
    }
    if (rel.ok && (rel.relief as Relief[]).length) {
      const list = rel.relief as Relief[];
      if (apply((s) => receiveRelief(s, list, Date.now()))) flash(`🆘 Relief arrived from ${list.length} ${list.length === 1 ? "town" : "towns"}`, true);
    }
    const [w, l, p, onRoad] = await callMany(["war", "lots", "pleas", "convoys"]);
    if (onRoad.ok) setRoad(onRoad.mine as typeof road);
    markSeen();
    if (w.ok) setWar({ standings: w.standings as Standing[], last: w.last as Standing[] });
    if (l.ok) { setLots(l.lots as StoredLot[]); setMyLots(l.mine as StoredLot[]); }
    if (p.ok) setPleas(p.pleas as (Plea & { name: string })[]);
  }, [apply, flash, state.guild]);
  // Refresh once when the panel opens.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { opensOn = "towns"; const id = setTimeout(() => void refresh(), 0); return () => clearTimeout(id); }, []);

  const help = useCallback(async (target: string) => {
    if (fail(await call({ action: "help", owner: target }))) {
      setHelped((h) => new Set(h).add(target));
      apply((s) => helpGiven(s, Date.now()));
      flash("🤝 You lent a hand", true);
    }
  }, [apply, fail, flash]);
  const post = async () => {
    const o = { give: form.give, giveAmount: form.giveAmount, want: form.want, wantAmount: form.wantAmount };
    const check = postOffer(state, o, clock());
    if (!check.ok) return flash(check.error);
    const r = await call({ action: "postOffer", ...o });
    if (fail(r) && apply((s) => postOffer(s, o, Date.now()))) { flash("📜 Offer posted", true); void refresh(); }
  };
  const take = async (o: StoredOffer) => {
    const check = takeOffer(state, o, clock());
    if (!check.ok) return flash(check.error);
    if (fail(await call({ action: "takeOffer", id: o.id }))) { apply((s) => takeOffer(s, o, Date.now())); void refresh(); }
  };
  const cancel = async (o: StoredOffer) => {
    if (fail(await call({ action: "cancelOffer", id: o.id }))) { apply((s) => refundOffer(s, o, Date.now())); void refresh(); }
  };
  const sendGift = async (to: Profile) => {
    const why = giveProblem(state, form.gift, form.giftAmount, GIFT_MAX);
    if (why) return flash(why);
    if (fail(await call({ action: "gift", owner: to.owner, good: form.gift, amount: form.giftAmount }))) {
      apply((s) => giveGoods(s, form.gift, form.giftAmount, to.name, Date.now(), GIFT_MAX));
      flash(`🎁 Sent to ${to.name}`, true);
      setGiftTo(null);
    }
  };
  const sendConvoy = async (to: Profile) => {
    const why = giveProblem(state, form.cgood, form.camount, CONVOY_MAX);
    if (why) return flash(why);
    const r = await call({ action: "convoy", owner: to.owner, good: form.cgood, amount: form.camount });
    if (fail(r)) {
      apply((s) => giveGoods(s, form.cgood, form.camount, to.name, Date.now(), CONVOY_MAX));
      flash(`🐪 The caravan sets out for ${to.name}: ${r.ok ? Number(r.hours) : "?"} hours on the road`, true);
      setCaravanTo(null);
      void refresh();
    }
  };
  const contribute = async () => {
    const why = giveProblem(state, form.pgood, form.pamount);
    if (why) return flash(why);
    const r = await call({ action: "contribute", good: form.pgood, amount: form.pamount });
    if (fail(r) && r.ok) {
      const g = r.guild as { level: number; progress: number };
      apply((s) => giveGoods(s, form.pgood, form.pamount, "the guild project", Date.now()));
      const before = state.guild?.level ?? 0;
      flash(g.level > before ? `🛡️ The guild reached level ${g.level}!` : `🛡️ +${projectValue(form.pgood, form.pamount).toLocaleString("en")} to the guild project`, true);
      void refresh();
    }
  };
  const postLot = async () => {
    const check = putUpLot(state, lotForm, clock());
    if (!check.ok) return flash(check.error);
    if (fail(await call({ action: "postLot", ...lotForm })) && apply((s) => putUpLot(s, lotForm, Date.now()))) { flash(`🔨 Up for auction for ${AUCTION_HOURS} hours`, true); void refresh(); }
  };
  const bid = async (l: StoredLot) => {
    const amount = bids[l.id] ?? nextBid(l);
    const check = placeBid(state, l, amount, clock());
    if (!check.ok) return flash(check.error);
    if (fail(await call({ action: "bid", id: l.id, amount })) && apply((s) => placeBid(s, l, amount, Date.now()))) { flash(`🔨 You bid ${amount.toLocaleString("en")} coins`, true); void refresh(); }
  };
  const trouble = distress(state, clock());
  const plead = async () => {
    if (trouble && fail(await call({ action: "plea", kind: trouble.kind }))) { flash("🆘 Your call for help has gone out", true); void refresh(); }
  };
  const relieve = async (p: Plea & { name: string }) => {
    const check = sendRelief(state, relief.good, relief.amount, p.name, clock());
    if (!check.ok) return flash(check.error);
    if (fail(await call({ action: "relieve", owner: p.owner, ...relief })) && apply((s) => sendRelief(s, relief.good, relief.amount, p.name, Date.now()))) flash(`🆘 Relief is on its way to ${p.name}`, true);
  };
  const guildDo = async (body: Record<string, unknown>) => {
    const r = await call(body);
    if (fail(r)) { apply((s) => setGuild(s, (r.ok && (r.guild as GuildInfo)) || null, Date.now())); void refresh(); }
  };

  const goods = RESOURCES.filter((r) => r !== "coins");
  const group = GROUPS.find((g) => g.pages.some(([t]) => t === tab))!;
  const sel = "rounded bg-veil/10 px-1 py-0.5 text-xs text-stone-100";

  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <h2 className="font-display text-2xl text-amber-200">Friends</h2>
        <button onClick={onClose} className="text-stone-400 hover:text-stone-100" aria-label="Close">✕</button>
      </div>
      <div className="rule mt-1" />
      <div className="mt-2 grid grid-cols-5 gap-1" role="tablist">
        {GROUPS.map((g) => (
          <button key={g.id} role="tab" aria-selected={g === group} onClick={() => setTab(g.pages[0][0])} className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] ${g === group ? "chosen" : "tile text-stone-300 hover:bg-veil/10"}`}><Glyph id={g.glyph} fallback="" size={18} />{g.label}</button>
        ))}
      </div>
      {group.pages.length > 1 && (
        <div className="mt-1.5 flex gap-1">
          {group.pages.map(([t, label]) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className={`flex-1 rounded-lg px-2 py-1 text-xs ${tab === t ? "bg-amber-300/25 text-amber-100" : "text-stone-400 hover:bg-veil/10"}`}>{label}</button>)}
        </div>
      )}
      {tab === "requests" && <RequestsTab state={state} apply={apply} flash={flash} />}
      {tab === "fairs" && <FairsTab state={state} apply={apply} flash={flash} />}

      {tab === "towns" && (
        <div className="mt-3 space-y-2">
          <button onClick={onDice} className={`flex min-h-10 w-full items-center justify-center gap-2 rounded-lg px-3 text-sm ${dice ? "btn-main font-semibold" : "btn-plain"}`}><Glyph id="wager" fallback="" size={18} /> {dice ? `Dice: ${dice === 1 ? "somebody waits" : `${dice} wait`} for you` : "Dice with other players"}</button>
          <p className="text-[11px] text-stone-400">Visit other towns and lend a hand: up to {HELPS_PER_DAY} towns a day. Each help earns you a little, and them more.</p>
          {towns === null && <p className="text-xs text-stone-400">Loading…</p>}
          {towns?.length === 0 && <p className="text-xs text-stone-400">No other towns yet. Send a friend your invite link.</p>}
          {road.length > 0 && (
            <div className="rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
              {road.map((c) => (
                <div key={c.id}>{c.amount} {RESOURCE_META[c.good].label.toLowerCase()} {c.sender === me ? `to ${c.recipientName}` : `from ${c.senderName}`} · {c.arriveAt > state.time ? `arrives in ${fmtTime((c.arriveAt - state.time) / 1000)}` : "arrived"}</div>
              ))}
            </div>
          )}
          {towns?.map((t) => (
            <div key={t.owner} className="flex flex-wrap items-center justify-between gap-2 rounded-xl tile px-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-sm text-amber-100">{t.name}</div>
                <div className="text-[11px] text-stone-400">{t.title} · {fmt(t.residents)} residents · Town Hall {t.townhall}</div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button onClick={() => onVisit(t.owner)} className="rounded-lg btn-plain px-2 py-1 text-xs">Visit</button>
                <button disabled={helped.has(t.owner)} onClick={() => help(t.owner)} className="rounded-lg btn-gold px-2 py-1 text-xs disabled:opacity-40">Help</button>
                <button onClick={() => setGiftTo(giftTo === t.owner ? null : t.owner)} aria-label="Send a gift" title="Send a gift" className="rounded-lg btn-plain px-2 py-1"><Glyph id="gift" fallback="" size={16} /></button>
                <button onClick={() => setCaravanTo(caravanTo === t.owner ? null : t.owner)} aria-label="Send a caravan" title="Send a caravan" className="rounded-lg btn-plain px-2 py-1"><Glyph id="cart" fallback="" size={16} /></button>
              </div>
              {caravanTo === t.owner && (
                <div className="flex w-full flex-wrap items-center gap-1 text-xs">
                  <input type="number" min={1} max={CONVOY_MAX} value={form.camount} onChange={(e) => setForm({ ...form, camount: Math.floor(+e.target.value) })} className={`${sel} w-16`} />
                  <select value={form.cgood} onChange={(e) => setForm({ ...form, cgood: e.target.value as Resource })} className={sel}>{goods.map((r) => <option key={r} value={r}>{RESOURCE_META[r].label}</option>)}</select>
                  <button onClick={() => sendConvoy(t)} className="rounded-lg btn-main px-2 py-0.5 font-semibold">Send</button>
                  <span className="text-[10px] text-stone-500">{CONVOYS_PER_DAY} a day, up to {CONVOY_MAX}{me ? ` · ${convoyHours(me, t.owner)} h on the road` : ""}</span>
                </div>
              )}
              {giftTo === t.owner && (
                <div className="flex w-full flex-wrap items-center gap-1 text-xs">
                  <input type="number" min={1} max={GIFT_MAX} value={form.giftAmount} onChange={(e) => setForm({ ...form, giftAmount: Math.floor(+e.target.value) })} className={`${sel} w-16`} />
                  <select value={form.gift} onChange={(e) => setForm({ ...form, gift: e.target.value as Resource })} className={sel}>{goods.map((r) => <option key={r} value={r}>{RESOURCE_META[r].label}</option>)}</select>
                  <button onClick={() => sendGift(t)} className="rounded-lg btn-main px-2 py-0.5 font-semibold">Send</button>
                  <span className="text-[10px] text-stone-500">one gift a day, up to {GIFT_MAX}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "ranks" && (
        <div className="mt-3 space-y-1">
          <p className="text-[11px] text-stone-400">The largest towns by residents.</p>
          {ranks === null && <p className="text-xs text-stone-400">Loading…</p>}
          {ranks?.map((r) => (
            <button key={r.owner} onClick={() => r.owner !== owner && onVisit(r.owner)}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs ${r.owner === owner ? "bg-amber-300/20 text-amber-100" : "tile hover:bg-veil/10"}`}>
              <span className="w-6 text-right tabular-nums text-stone-400"><Rich>{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</Rich></span>
              <span className="min-w-0 flex-1 truncate">{r.name} <span className="text-stone-500">· {r.title}</span></span>
              <span className="tabular-nums">{fmt(r.residents)}</span>
            </button>
          ))}
        </div>
      )}

      {tab === "guild" && (
        <div className="mt-3 space-y-2 text-sm">
          {state.guild ? (
            <>
              <div className="rounded-xl bg-amber-300/10 px-3 py-2">
                <div className="text-amber-100">[{state.guild.tag}] {state.guild.name}</div>
                <div className="text-[11px] text-stone-400">Level {state.guild.level ?? 0} · {state.guild.members} {state.guild.members === 1 ? "member" : "members"} · taxes +{Math.round((guildTaxMult(state) - 1) * 100)}%</div>
              </div>
              {project && (
                <div className="rounded-xl tile p-2 text-xs">
                  <div className="flex justify-between text-stone-300"><span>Guild project</span><span className="tabular-nums">{fmt(project.progress)} / {fmt(project.goal)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-veil/10"><div className="h-full rounded-full bg-amber-300" style={{ width: `${Math.min(100, (project.progress / project.goal) * 100)}%` }} /></div>
                  <p className="mt-1 text-[10px] text-stone-500">Goods count at their trade value. Each finished project raises the guild a level: +3% taxes for every member.</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <input type="number" min={1} value={form.pamount} onChange={(e) => setForm({ ...form, pamount: Math.floor(+e.target.value) })} className={`${sel} w-16`} />
                    <select value={form.pgood} onChange={(e) => setForm({ ...form, pgood: e.target.value as Resource })} className={sel}>{RESOURCES.map((r) => <option key={r} value={r}>{RESOURCE_META[r].label}</option>)}</select>
                    <span className="text-stone-400">= {fmt(projectValue(form.pgood, form.pamount || 0))}</span>
                    <button onClick={contribute} className="ml-auto rounded-lg btn-main px-2 py-0.5 font-semibold">Give</button>
                  </div>
                </div>
              )}
              <GuildTalk now={state.time} names={new Map(members.map((m) => [m.owner, m.name]))} flash={flash} />
              {members.map((m) => <div key={m.owner} className="flex items-center gap-1.5 text-xs text-stone-300"><CrestBadge crest={m.crest} size={18} />{m.name} · {m.title}</div>)}
              <button onClick={() => guildDo({ action: "leaveGuild" })} className="w-full rounded-xl bg-rose-500/20 py-1.5 text-xs text-rose-200 hover:bg-rose-500/30">Leave the guild</button>
            </>
          ) : (
            <>
              <p className="text-[11px] text-stone-400">A guild raises every member&apos;s taxes by 2% for each other member, up to 20%.</p>
              {guilds.map((g) => (
                <div key={g.id} className="flex items-center justify-between rounded-xl tile px-3 py-2">
                  <span className="text-xs">[{g.tag}] {g.name} · {g.members}</span>
                  <button onClick={() => guildDo({ action: "joinGuild", id: g.id })} className="rounded-lg btn-plain px-2 py-1 text-xs">Join</button>
                </div>
              ))}
              <div className="flex gap-1">
                <input value={form.gname} onChange={(e) => setForm({ ...form, gname: e.target.value })} placeholder="Guild name" maxLength={24} className="min-w-0 flex-1 rounded bg-veil/10 px-2 py-1 text-xs" />
                <input value={form.gtag} onChange={(e) => setForm({ ...form, gtag: e.target.value })} placeholder="TAG" maxLength={4} className="w-14 rounded bg-veil/10 px-2 py-1 text-xs uppercase" />
              </div>
              <button onClick={() => guildDo({ action: "createGuild", name: form.gname, tag: form.gtag })} className="w-full rounded-xl btn-main py-1.5 text-xs font-semibold">Found a guild</button>
            </>
          )}
        </div>
      )}

      {tab === "market" && (
        <div className="mt-3 space-y-2">
          <div className="rounded-xl tile p-2 text-xs">
            <div className="mb-1 text-stone-300">Offer goods for others to take (they leave your store until taken or withdrawn).</div>
            <div className="flex flex-wrap items-center gap-1">
              Give <input type="number" min={1} value={form.giveAmount} onChange={(e) => setForm({ ...form, giveAmount: Math.floor(+e.target.value) })} className={`${sel} w-16`} />
              <select value={form.give} onChange={(e) => setForm({ ...form, give: e.target.value as Resource })} className={sel}>{goods.map((r) => <option key={r} value={r}>{RESOURCE_META[r].label}</option>)}</select>
              for <input type="number" min={1} value={form.wantAmount} onChange={(e) => setForm({ ...form, wantAmount: Math.floor(+e.target.value) })} className={`${sel} w-16`} />
              <select value={form.want} onChange={(e) => setForm({ ...form, want: e.target.value as Resource })} className={sel}>{RESOURCES.map((r) => <option key={r} value={r}>{RESOURCE_META[r].label}</option>)}</select>
            </div>
            <button onClick={post} className="mt-2 w-full rounded-lg btn-main py-1 font-semibold">Post the offer</button>
          </div>
          {mine.filter((o) => !o.taker).map((o) => (
            <div key={o.id} className="flex items-center justify-between rounded-xl bg-amber-300/10 px-3 py-1.5 text-xs">
              <span>Yours: {o.giveAmount} {RESOURCE_META[o.give].label} for {o.wantAmount} {RESOURCE_META[o.want].label}</span>
              <button onClick={() => cancel(o)} className="text-rose-200 hover:text-rose-100">Withdraw</button>
            </div>
          ))}
          {offers.length === 0 && <p className="text-xs text-stone-400">No offers from others right now.</p>}
          {offers.map((o) => (
            <div key={o.id} className="flex items-center justify-between rounded-xl tile px-3 py-1.5 text-xs">
              <span>{o.giveAmount} {RESOURCE_META[o.give].label} for {o.wantAmount} {RESOURCE_META[o.want].label}</span>
              <button onClick={() => take(o)} className="rounded-lg btn-gold px-2 py-0.5 text-emerald-100 ">Take</button>
            </div>
          ))}
        </div>
      )}

      {tab === "wonder" && <WonderTab state={state} apply={apply} flash={flash} onGiven={() => void refresh()} />}

      {tab === "war" && (
        <div className="mt-3 space-y-2 text-xs">
          <p className="text-stone-400">Each week, goods given to guild projects count as the guild&apos;s war score. Everyone who gave to a top-three guild claims a purse the next week: {WAR_PRIZES.map((p) => fmt(p.coins)).join(" / ")} coins per Town Hall level, and {WAR_PRIZES.map((p) => p.reputation).join(" / ")} reputation.</p>
          {!state.guild && <p className="text-amber-200">Join or found a guild to fight in the war.</p>}
          <div className="text-stone-300">This week</div>
          {war?.standings.length ? war.standings.map((g, i) => (
            <div key={g.guildId} className={`flex justify-between rounded-xl px-3 py-1.5 ${g.guildId === state.guild?.id ? "bg-amber-300/15 text-amber-100" : "tile"}`}>
              <span><Rich>{["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`}</Rich> [{g.tag}] {g.name}</span><span className="tabular-nums">{fmt(g.score)}</span>
            </div>
          )) : <p className="text-stone-500">No guild has given anything yet this week.</p>}
          {!!war?.last.length && <div className="text-stone-500">Last week: <Rich>{war.last.map((g, i) => `${["🥇", "🥈", "🥉"][i]} ${g.name}`).join("  ")}</Rich></div>}
        </div>
      )}

      {tab === "auction" && (
        <div className="mt-3 space-y-2 text-xs">
          <div className="rounded-xl tile p-2">
            <div className="mb-1 text-stone-300">Put goods up for {AUCTION_HOURS} hours. The highest bid wins; with no bids, they come back.</div>
            <div className="flex flex-wrap items-center gap-1">
              <input type="number" min={1} value={lotForm.amount} onChange={(e) => setLotForm({ ...lotForm, amount: Math.floor(+e.target.value) })} className={`${sel} w-16`} />
              <select value={lotForm.good} onChange={(e) => setLotForm({ ...lotForm, good: e.target.value as Resource })} className={sel}>{goods.map((r) => <option key={r} value={r}>{RESOURCE_META[r].label}</option>)}</select>
              from <input type="number" min={1} value={lotForm.minBid} onChange={(e) => setLotForm({ ...lotForm, minBid: Math.floor(+e.target.value) })} className={`${sel} w-20`} /> coins
            </div>
            <button onClick={postLot} className="mt-2 w-full rounded-lg btn-main py-1 font-semibold">Put it up</button>
          </div>
          {myLots.filter((l) => l.endsAt > clock()).map((l) => (
            <div key={l.id} className="rounded-xl bg-amber-300/10 px-3 py-1.5">Yours: {l.amount} {RESOURCE_META[l.good].label} · {l.highBid ? `high bid ${fmt(l.highBid)}` : "no bids yet"} · ends in {fmtTime((l.endsAt - clock()) / 1000)}</div>
          ))}
          {lots.filter((l) => l.seller !== owner).length === 0 && <p className="text-stone-400">No other lots right now.</p>}
          {lots.filter((l) => l.seller !== owner).map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-1 rounded-xl tile px-3 py-1.5">
              <span>{l.amount} {RESOURCE_META[l.good].label} · {l.highBidder === owner ? "you lead at" : l.highBid ? "high bid" : "from"} {fmt(l.highBid || l.minBid)} · {fmtTime((l.endsAt - clock()) / 1000)}</span>
              <span className="flex items-center gap-1">
                <input type="number" min={nextBid(l)} value={bids[l.id] ?? nextBid(l)} onChange={(e) => setBids({ ...bids, [l.id]: Math.floor(+e.target.value) })} className={`${sel} w-20`} />
                <button onClick={() => bid(l)} disabled={l.highBidder === owner} className="rounded-lg btn-gold px-2 py-0.5 text-emerald-100  disabled:opacity-40">Bid</button>
              </span>
            </div>
          ))}
          <p className="text-[10px] text-stone-500">A bid&apos;s coins are held at once. If someone bids higher, they come back the next time you open this panel.</p>
        </div>
      )}

      {tab === "relief" && (
        <div className="mt-3 space-y-2 text-xs">
          {trouble ? (
            <div className="rounded-xl bg-rose-500/15 p-2">
              <div className="text-rose-100">{trouble.text}.</div>
              <button onClick={plead} className="mt-1 w-full rounded-lg btn-main py-1 font-semibold">Call on the neighbours for help</button>
            </div>
          ) : <p className="text-stone-400">When fire, flood or bandits strike, you can call on other towns for help here. Sending relief earns a point of reputation.</p>}
          <div className="flex flex-wrap items-center gap-1">
            Send <input type="number" min={1} max={RELIEF_MAX} value={relief.amount} onChange={(e) => setRelief({ ...relief, amount: Math.floor(+e.target.value) })} className={`${sel} w-16`} />
            <select value={relief.good} onChange={(e) => setRelief({ ...relief, good: e.target.value as Resource })} className={sel}>{goods.map((r) => <option key={r} value={r}>{RESOURCE_META[r].label}</option>)}</select>
          </div>
          {pleas.length === 0 && <p className="text-stone-500">No town is calling for help right now.</p>}
          {pleas.map((p) => (
            <div key={p.owner} className="flex items-center justify-between rounded-xl tile px-3 py-1.5">
              <span><Rich>{{ fire: "🔥", flood: "🌊", raid: "🗡️" }[p.kind]}</Rich> {p.name}</span>
              <button onClick={() => relieve(p)} className="rounded-lg btn-gold px-2 py-0.5 text-emerald-100 ">Send relief</button>
            </div>
          ))}
        </div>
      )}

      {tab === "isle" && <IsleTab hook={isle} townhall={townhall} onGo={onIsle} />}
      {tab === "invite" && <InviteTab owner={owner} state={state} onVisit={onVisit} />}
    </aside>
  );
}

/** The world map with other players' villages (signed in). */
export function WorldMapOnline(props: Omit<Parameters<typeof WorldMap>[0], "others" | "me">) {
  const me = useAccount().userId ?? null;
  const [others, setOthers] = useState<(OtherTown & { guildId?: number | null })[]>([]);
  const [guilds, setGuilds] = useState<{ id: number; name: string; tag: string; level?: number }[]>([]);
  const [wonders, setWonders] = useState<{ list: (GuildWonder & { guildId: number })[]; at: number }>({ list: [], at: 0 });
  const [road, setRoad] = useState<Pick<Convoy, "id" | "sender" | "recipient" | "sentAt" | "arriveAt" | "good">[]>([]);
  useEffect(() => {
    void callMany(["towns", "guilds", "convoys"]).then(([t, g, c]) => {
      if (t.ok) setOthers(t.towns as OtherTown[]);
      if (g.ok) { setGuilds(g.guilds as typeof guilds); setWonders({ list: g.wonders as (GuildWonder & { guildId: number })[], at: Date.now() }); }
      if (c.ok) setRoad(c.road as typeof road);
    });
  }, []);
  // The player's own town counts towards its guild's hall too.
  const halls = useMemo(() => guildHalls([...others, ...(me ? [{ owner: me, guildId: props.state.guild?.id ?? null }] : [])], guilds, wonders.list, wonders.at), [others, guilds, wonders, me, props.state.guild?.id]);
  return <WorldMap {...props} others={others} me={me} halls={halls} convoys={road} />;
}
