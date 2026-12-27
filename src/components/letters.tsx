"use client";

// Letters home (game/letters.ts): the page itself, on paper, with the replies
// under it, and the shelf of everybody who has written.

import { useState } from "react";
import {
  ARCS, ARC_IDS, BOOSTS, LETTER_MOOD, helpCost, isLast, letterText, lettersHere, replyBlocker,
  type ArcId, type LetterEnd, type GameState, type Penfriend, type Way,
} from "@/game";
import { boostPic } from "./boosts";
import { ResIcon } from "./goods";
import { SmallCard } from "./questlog";
import { PanelHead } from "./places";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { Cost, PANEL, fmt, fmtTime } from "./ui";
import { DO } from "./ventures";

const PAPER = { background: "linear-gradient(170deg,#f1e2b9,#e4cd96)", color: "#43290f", fontFamily: "Georgia, 'Times New Roman', serif" };

function Page({ p, town }: { p: Penfriend; town: string }) {
  const { opening, text } = letterText(p);
  return (
    <div className="rounded-md p-4 text-[15px] leading-relaxed shadow-inner sm:p-5" style={PAPER}>
      <p>To everyone in {town},</p>
      {opening && <p className="mt-2">{opening}</p>}
      <p className="mt-2">{text}</p>
      <p className="mt-3 text-right italic">{p.name} {p.surname}</p>
    </div>
  );
}

/** One letter. `onAnswer` returns how the story ended, if it did. */
export function LetterSheet({ state, now, arc, onAnswer, onClose }: { state: GameState; now: number; arc: ArcId; onAnswer: (arc: ArcId, way: Way) => LetterEnd | "sent" | null; onClose: () => void }) {
  const [p] = useState(() => lettersHere(state, now).find((x) => x.arc === arc)), [sent, setSent] = useState<LetterEnd | "sent" | null>(null);
  if (!p) return null;
  const last = isLast(p), a = ARCS[arc];
  return (
    <Sheet label={`A letter from ${p.name}`} onClose={onClose}>
      <div className="flex items-start justify-between gap-2">
        <div><h2 className="font-display text-xl text-amber-200">A letter from {p.name}</h2><p className="text-xs text-stone-400">{a.why}</p></div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="mt-3"><Page p={p} town={state.name ?? "Edenbridge"} /></div>
      {sent === "sent" ? (
        <div className="mt-3 text-center text-sm text-stone-300"><p>Your answer is on its way. {p.name} will write again before long.</p><button onClick={onClose} className={DO}>Close</button></div>
      ) : sent ? (
        <div className="mt-3 text-center text-sm text-stone-200">
          <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-semibold"><span className="inline-flex items-center gap-1"><ResIcon r="coins" size={20} />+{fmt(sent.coins)}</span><span className="inline-flex items-center gap-1"><SpriteThumb id={boostPic(sent.boost)} w={20} h={26} />{BOOSTS[sent.boost].name}</span></p>
          {sent.skill && <p className="mt-1.5 text-emerald-300">{a.skill.name}: {sent.skill.charAt(0).toLowerCase() + sent.skill.slice(1)}, for good.</p>}
          {sent.way === "help" && <p className="mt-1.5 text-emerald-300">A friend far away: +{LETTER_MOOD} mood for good.</p>}
          <button onClick={onClose} className={DO}>Put it with the others</button>
        </div>
      ) : last ? (
        <button onClick={() => setSent(onAnswer(arc, "on"))} className={DO}>See what came with it</button>
      ) : (
        <div className="mt-3 space-y-2">
          {a.letters[p.ways.length].replies.map((r) => {
            const no = replyBlocker(state, arc, r.way, now);
            return (
              <button key={r.way} disabled={!!no} onClick={() => setSent(onAnswer(arc, r.way))} className="block w-full rounded-xl btn-plain px-3 py-2.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60">
                <span className="font-semibold text-stone-100">“{r.say}”</span>
                {r.way === "help" && <span className="mt-1 block text-xs"><Cost cost={helpCost(state, p)} have={state.resources} /></span>}
              </button>
            );
          })}
          <p className="text-xs text-stone-400">Your answers decide how the story ends.</p>
        </div>
      )}
    </Sheet>
  );
}

export function LetterCard({ state, now, onOpen }: { state: GameState; now: number; onOpen: (arc: ArcId) => void }) {
  const p = lettersHere(state, now)[0];
  if (!p) return null;
  return (
    <SmallCard icon="💌" title={`A letter from ${p.name} ${p.surname}`} foot={<button onClick={() => onOpen(p.arc)} className="min-h-9 rounded-lg btn-main px-3 text-xs font-semibold">Read it</button>}>
      {isLast(p) ? "The last of the story, and something came with it." : p.ways.length ? "There is an answer to what you wrote." : `${ARCS[p.arc].why}, and has written home.`}
    </SmallCard>
  );
}

const ENDS: Record<Way, string> = { home: "Came home", on: "Did well far away", help: "A friend far away" };
export function LettersPanel({ state, now, onOpen, onClose }: { state: GameState; now: number; onOpen: (arc: ArcId) => void; onClose: () => void }) {
  const away = state.post?.away ?? [], done = state.post?.done ?? [];
  return (
    <aside className={PANEL}>
      <PanelHead title="Letters home" onClose={onClose} />
      <p className="mt-2 text-sm text-stone-300">People leave to see the world, and they write. What you answer decides whether they come home with a new skill, do well where they are, or stay a friend of the town.</p>
      {away.length > 0 && <h3 className="mb-1 mt-3 text-xs sect">Writing to you</h3>}
      <ul className="space-y-1.5">
        {away.map((p) => (
          <li key={p.arc} className="rounded-xl tile p-2.5 text-sm">
            <div className="font-semibold text-stone-100">{p.name} {p.surname}</div>
            <div className="text-xs text-stone-400">{ARCS[p.arc].why} · {p.ways.length} of {ARCS[p.arc].letters.length} answered</div>
            {p.at <= now ? <button onClick={() => onOpen(p.arc)} className={DO}>Read the letter</button> : <div className="mt-1 text-xs text-stone-300">The next letter comes in {fmtTime((p.at - now) / 1000)}</div>}
          </li>
        ))}
      </ul>
      {away.length === 0 && <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">Nobody is away just now. The next letter is not far off.</p>}
      {done.length > 0 && <h3 className="mb-1 mt-4 text-xs sect">Kept ({new Set(done.map((d) => d.arc)).size} of {ARC_IDS.length} stories)</h3>}
      <ul className="space-y-1.5">
        {[...done].reverse().map((d) => (
          <li key={`${d.arc}${d.at}`} className="rounded-xl tile p-2.5 text-sm">
            <details><summary className="cursor-pointer"><span className="font-semibold text-stone-100">{d.name} {d.surname}</span> <span className="text-xs text-stone-400">{ENDS[d.way]}</span></summary>
              <p className="mt-2 rounded-md p-3 text-sm" style={PAPER}>{ARCS[d.arc].ends[d.way]}</p>
              {d.way === "home" && <p className="mt-1 text-xs text-emerald-300">{ARCS[d.arc].skill.text}</p>}
            </details>
          </li>
        ))}
      </ul>
    </aside>
  );
}
