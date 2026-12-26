"use client";

// Invite links (game/invites.ts): remembering one until the player signs in,
// the card that introduces the two towns, and the page in Friends to send one.

import { useEffect, useRef, useState } from "react";
import {
  INVITE_HOST, INVITE_TOWNHALL, analyze, hearInvite, hostThanks, meetHost, readInvite, rootedDue, setGuild, takeRooted,
  type GameState, type GuildInfo, type Result,
} from "@/game";
import { LOCAL_PLAYERS } from "./account";
import { call } from "./call";
import { SignInButton } from "@clerk/nextjs";
import { SmallCard } from "./questlog";
import { ShareButton } from "./share";

type Apply = (f: (s: GameState) => Result) => boolean;
type Flash = (m: string, good?: boolean) => void;

const KEY = "edenbridge.invite.v2";
/** Kept in the browser until the server has taken it: a cloud town may replace this one on signing in. */
export const keepInvite = (from: { owner: string; name: string }) => localStorage.setItem(KEY, JSON.stringify(from));
const kept = (): { owner: string; name: string } | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v.owner === "string" ? { owner: v.owner, name: String(v.name ?? "A friend") } : null;
  } catch { return null; }
};
/** The first kind of link, ?invite=<town>, still works. */
export function catchInvite() {
  const id = new URLSearchParams(location.search).get("invite");
  if (id) { keepInvite({ owner: id.slice(0, 64), name: "A friend" }); history.replaceState(null, "", location.pathname); }
}

/** Puts a remembered invite on the notices, and settles it with the server once the player is signed in and saved. */
export function InviteWatch({ state, signedIn, apply, flash }: { state: GameState; signedIn: boolean; apply: Apply; flash: Flash }) {
  const busy = useRef(false), met = !!state.invited?.met, heard = state.invited?.owner;
  useEffect(() => {
    const from = kept();
    if (!from || met) return;
    if (heard !== from.owner) apply((s) => hearInvite(s, from, Date.now()));
  }, [met, heard, apply]);
  useEffect(() => {
    if (!signedIn) return;
    let gone = false;
    const settle = async () => {
      const from = kept();
      if (!from || busy.current || gone) return;
      busy.current = true;
      const r = await call({ action: "acceptInvite", inviter: from.owner });
      busy.current = false;
      if (gone || (!r.ok && r.error === "Could not reach the server")) return;
      localStorage.removeItem(KEY);
      if (!r.ok) { apply((s) => readInvite(s)); return; }
      const host = { owner: from.owner, name: String(r.name), guild: r.guild as { id: number; name: string; tag: string } | null, gift: !!r.gift };
      if (apply((s) => meetHost(s, host, Date.now())) && host.gift) flash(`💌 A welcome gift has come from ${host.name}`, true);
    };
    // The town goes up to the cloud first, so the server can tell a new one from an old one.
    const first = setTimeout(settle, 4000), id = setInterval(settle, 60_000);
    return () => { gone = true; clearTimeout(first); clearInterval(id); };
  }, [signedIn, apply, flash]);
  return null;
}

export function InvitedCard({ state, signedIn, apply, flash, onVisit }: { state: GameState; signedIn: boolean; apply: Apply; flash: Flash; onVisit: (owner: string) => void }) {
  const h = state.invited!, small = "rounded-lg btn-plain px-3 py-1 text-xs", main = "rounded-lg btn-main px-3 py-1 text-xs font-semibold";
  const away = <button onClick={() => apply((s) => readInvite(s))} className={small}>Close</button>;
  if (!h.met) return (
    <SmallCard icon="💌" title={`${h.name} invited you`} foot={signedIn || LOCAL_PLAYERS ? null : <>{away}<SignInButton mode="modal"><button className={main}>Sign in</button></SignInButton></>}>
      {signedIn || LOCAL_PLAYERS ? "Your welcome gift is on its way." : "Sign in to get your welcome gift, and to visit and trade with their town."}
    </SmallCard>
  );
  if (rootedDue(state, analyze(state).townhallLevel)) return (
    <SmallCard icon="🎁" title={`A cart from ${h.name}`} foot={<button className={main} onClick={() => { if (apply((s) => takeRooted(s, Date.now()))) flash("🎁 600 coins, planks and bread", true); }}>Unload it</button>}>
      They heard your Town Hall has grown, and sent something to celebrate.
    </SmallCard>
  );
  const join = async () => {
    const r = await call({ action: "joinGuild", id: h.guild!.id });
    if (!r.ok) return flash(r.error);
    apply((s) => setGuild(s, r.guild as GuildInfo, Date.now()));
    apply((s) => readInvite(s));
    flash(`🛡️ You are one of ${h.guild!.name} now`, true);
  };
  return (
    <SmallCard icon="💌" title={`You are welcome, says ${h.name}`} foot={<>{away}<button className={small} onClick={() => onVisit(h.owner)}>Visit them</button>{h.guild && !state.guild && <button className={main} onClick={join}>Join the guild</button>}</>}>
      {h.guild && !state.guild ? `They are of the guild ${h.guild.name} [${h.guild.tag}] and would be glad to have you: each member raises what every town of the guild collects in taxes.` : "Look round their town, or send them a gift from Friends."}
    </SmallCard>
  );
}

type Friend = { owner: string; name: string; townhall: number; thanked: boolean };
export function InviteTab({ owner, state, onVisit }: { owner: string; state: GameState; onVisit: (owner: string) => void }) {
  const [friends, setFriends] = useState<Friend[] | null>(null);
  useEffect(() => { void call({ action: "invites" }).then((r) => setFriends(r.ok ? (r.invites as Friend[]) : [])); }, []);
  const link = typeof location !== "undefined" ? `${location.origin}/i/${encodeURIComponent(owner)}` : "", each = INVITE_HOST.coins * analyze(state).townhallLevel;
  return (
    <div className="mt-3 space-y-2 text-xs">
      <p className="text-stone-300">Send a friend this link. It brings them to your town{state.guild ? " and your guild" : ""}, with a gift to start with. When their Town Hall reaches level {INVITE_TOWNHALL}, you get {each.toLocaleString("en")} coins and {INVITE_HOST.reputation} reputation, and they get more too.</p>
      <ShareButton text={`Come and build a town next to ${state.name ?? "mine"} in Edenbridge: ${link}`} label="Send the link" />
      <input readOnly value={link} aria-label="Your invite link" onFocus={(e) => e.target.select()} className="w-full select-text rounded bg-veil/10 px-2 py-1.5 text-stone-100" />
      <div className="sect pt-1 text-[11px]">Friends who came</div>
      {friends === null && <p className="text-stone-400">Loading…</p>}
      {friends?.length === 0 && <p className="text-stone-400">Nobody yet.</p>}
      {friends?.map((f) => (
        <div key={f.owner} className="flex items-center gap-2 rounded-xl tile px-3 py-2">
          <span className="min-w-0 flex-1"><span className="block truncate text-sm text-stone-100">{f.name}</span><span className="text-stone-400">Town Hall {f.townhall} · {f.thanked ? "thanked" : f.townhall >= INVITE_TOWNHALL ? "your reward is on its way" : `reward at Town Hall ${INVITE_TOWNHALL}`}</span></span>
          <button onClick={() => onVisit(f.owner)} className="rounded-lg btn-plain px-2 py-1">Visit</button>
        </div>
      ))}
    </div>
  );
}

/** Pay the host for friends whose towns have taken root (with the rest of the Friends panel's collecting). */
export function collectThanks(friends: string[], apply: Apply, flash: Flash) {
  if (friends.length && apply((s) => hostThanks(s, friends, Date.now()))) flash(`💌 ${friends.join(" and ")} ${friends.length === 1 ? "has" : "have"} taken root, on your word: coins and reputation`, true);
}
