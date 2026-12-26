"use client";

// The guild's wonder (game/guildwonders.ts), a page of Friends: pick one, send
// goods to the stage that is open, and see who gave what.

import { useCallback, useEffect, useState } from "react";
import {
  GUILD_WONDERS, GUILD_WONDER_IDS, RESOURCE_META, WONDER_STAGES, giveGoods, wonderDone, wonderNeeds, wonderStands,
  type GameState, type GuildWonder, type GuildWonderId, type Resource, type Result,
} from "@/game";
import { call } from "./call";
import { ResIcon } from "./goods";
import { SpriteThumb } from "./thumb";
import { fmt, fmtTime } from "./ui";

const clock = () => Date.now();
type Book = { wonders: GuildWonder[]; givers: { owner: string; name: string; value: number }[]; at: number };

export function WonderTab({ state, apply, flash, onGiven }: { state: GameState; apply: (f: (s: GameState) => Result) => boolean; flash: (m: string, good?: boolean) => void; onGiven: () => void }) {
  const [book, setBook] = useState<Book | null>(null);
  const [busy, setBusy] = useState(false);
  const read = useCallback(async () => {
    const r = await call({ action: "wonders" });
    if (r.ok) setBook({ wonders: r.wonders as GuildWonder[], givers: r.givers as Book["givers"], at: clock() });
  }, []);
  useEffect(() => { const first = setTimeout(read, 0), id = setInterval(read, 30_000); return () => { clearTimeout(first); clearInterval(id); }; }, [read]);

  if (!state.guild) return <p className="mt-3 text-sm text-stone-300">A guild can raise a wonder together that helps every member&apos;s town. Join or found a guild on the Guild page first.</p>;
  if (!book) return <p className="mt-3 text-xs text-stone-400">Loading…</p>;

  const now = Math.max(book.at, state.time), last = book.wonders.at(-1), open = last && !wonderDone(last, now) ? last : null;
  const left = GUILD_WONDER_IDS.filter((k) => !book.wonders.some((w) => w.kind === k)), done = book.wonders.filter((w) => wonderDone(w, now));
  const begin = async (kind: GuildWonderId) => {
    setBusy(true);
    const r = await call({ action: "beginWonder", kind });
    setBusy(false);
    if (!r.ok) flash(r.error); else flash(`🏛️ The site for ${GUILD_WONDERS[kind].name.replace(/^The/, "the")} is marked out beside the guild hall`, true);
    void read();
  };
  const give = async (good: Resource, amount: number) => {
    setBusy(true);
    const r = await call({ action: "giveWonder", good, amount });
    setBusy(false);
    if (!r.ok) { flash(r.error); return void read(); }
    const took = Number(r.took);
    apply((s) => giveGoods(s, good, took, "the guild's wonder", Date.now()));
    flash(r.closed ? "🏗️ The stage has all it needs: the masons set to work" : `🏛️ ${fmt(took)} ${RESOURCE_META[good].label.toLowerCase()} sent to the site`, true);
    void read();
    onGiven();
  };

  return (
    <div className="mt-3 space-y-2 text-xs">
      {open && (() => {
        const def = GUILD_WONDERS[open.kind], stands = wonderStands(open, now), working = open.readyAt > now, needs = wonderNeeds(open);
        return (
          <div className="rounded-xl tile p-3">
            <SpriteThumb id={stands ? `map_gw_${open.kind}_${stands}` : "map_gw_site"} w={200} h={112} className="mx-auto" />
            <div className="mt-1 text-center font-display text-base text-amber-100">{def.name}</div>
            <p className="text-center text-stone-400">{def.effect}, once it is finished.</p>
            <div className="mt-2 flex gap-1" aria-label={`${stands} of ${WONDER_STAGES} stages stand`}>
              {def.stages.map((s, i) => <span key={s.name} className={`h-1.5 flex-1 rounded-full ${i < stands ? "bg-amber-300" : i < open.stage ? "bg-amber-300/50" : "bg-veil/10"}`} />)}
            </div>
            {working ? (
              <p className="mt-2 text-stone-300">{def.stages[open.stage - 1].name}: the masons are at work, and will be done in {fmtTime((open.readyAt - now) / 1000)}.{open.stage < WONDER_STAGES && " Then the next stage can be supplied."}</p>
            ) : (
              <>
                <div className="sect mt-2 text-[11px]">{def.stages[open.stage].name}</div>
                {needs.map(([r, n], i) => {
                  const short = n - open.got[i], have = Math.floor(state.resources[r]), most = Math.min(short, have, 10_000), some = Math.min(most, Math.max(10, Math.round(have / 4)));
                  return (
                    <div key={r} className="mt-1.5">
                      <div className="flex items-center gap-2">
                        <ResIcon r={r} size={22} />
                        <span className="min-w-0 flex-1 leading-tight text-stone-200">{RESOURCE_META[r].label}<span className="block whitespace-nowrap text-[11px] tabular-nums text-stone-400">{fmt(open.got[i])} / {fmt(n)}</span></span>
                        {short <= 0 ? <span className="text-emerald-300">All in</span> : most < 1 ? <span className="text-stone-500">You have none</span> : (
                          <>
                            {some < most && <button disabled={busy} onClick={() => give(r, some)} className="rounded-lg btn-plain px-2 py-1 disabled:opacity-40">Give {fmt(some)}</button>}
                            <button disabled={busy} onClick={() => give(r, most)} className="rounded-lg btn-gold px-2 py-1 disabled:opacity-40">{most === short ? "The rest: " : "All: "}{fmt(most)}</button>
                          </>
                        )}
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-veil/10"><div className="h-full rounded-full bg-amber-300" style={{ width: `${Math.min(100, (open.got[i] / n) * 100)}%` }} /></div>
                    </div>
                  );
                })}
                <p className="mt-2 text-stone-500">Everything you send also counts for your guild in the guild war.</p>
              </>
            )}
          </div>
        );
      })()}
      {open && book.givers.length > 0 && (
        <div className="rounded-xl tile p-3">
          <div className="sect text-[11px]">Who has given</div>
          {book.givers.map((g) => <div key={g.owner} className="mt-1 flex justify-between text-stone-300"><span className="truncate">{g.name}</span><span className="tabular-nums">{fmt(g.value)}</span></div>)}
        </div>
      )}
      {done.map((w) => (
        <div key={w.kind} className="flex items-center gap-3 rounded-xl tile p-2">
          <SpriteThumb id={`map_gw_${w.kind}_${WONDER_STAGES}`} w={64} h={56} />
          <div><div className="text-sm text-amber-100">{GUILD_WONDERS[w.kind].name}</div><div className="text-emerald-300">{GUILD_WONDERS[w.kind].effect}</div></div>
        </div>
      ))}
      {!open && left.length > 0 && (
        <>
          <p className="text-stone-300">Pick a wonder for your guild to raise beside its hall on the map. Everybody can send goods, and it helps every member&apos;s town when it is done. It takes four stages, and asks for more the more members you have now.</p>
          {left.map((k) => (
            <div key={k} className="flex items-center gap-3 rounded-xl tile p-2">
              <SpriteThumb id={`map_gw_${k}_${WONDER_STAGES}`} w={84} h={76} />
              <div className="min-w-0 flex-1">
                <div className="text-sm text-amber-100">{GUILD_WONDERS[k].name}</div>
                <div className="text-stone-400">{GUILD_WONDERS[k].blurb}</div>
                <div className="text-emerald-300">{GUILD_WONDERS[k].effect}</div>
                <button disabled={busy} onClick={() => begin(k)} className="mt-1 rounded-lg btn-main px-3 py-1 font-semibold disabled:opacity-40">Begin</button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
