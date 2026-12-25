"use client";

// The town's newspaper (game/paper.ts): the notice that it is out, the page
// itself, and a friend's paper opened from a link.

import { SEASON_META, SEASONS, type Paper } from "@/game";
import { paperLink } from "./codes";
import { Sheet } from "./scenarios";
import { ShareButton } from "./share";
import { BuildingThumb } from "./thumb";

const RULE = "mt-3 border-t border-stone-400 pt-2 text-[10px] uppercase tracking-[0.2em] text-stone-600";
/** "The Long Siege" already has its The. */
export const masthead = (town: string) => `The ${town.replace(/^the /i, "")} Gazette`;
export const paperName = (k: number) => `${SEASON_META[SEASONS[k % 4]].label}, year ${Math.floor(k / 4) + 1}`;

export function PaperCard({ paper, onOpen }: { paper: Paper; onOpen: () => void }) {
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 bg-slate-950/85 px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100">📰 {paper.lead.head}</div>
      <p className="mt-1 text-xs text-stone-300">{masthead(paper.town)} for {paper.when.toLowerCase()} is out.</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg bg-amber-400 px-2 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300">Read the paper</button>
    </div>
  );
}

export function PaperPage({ paper: p }: { paper: Paper }) {
  return (
    <article className="select-text rounded-xl bg-[#efe6d2] p-4 text-stone-900 shadow-inner">
      <p className="border-b-2 border-stone-800 pb-1 text-center font-display text-xl tracking-wide">{masthead(p.town)}</p>
      <p className="mt-0.5 text-center text-[10px] uppercase tracking-[0.2em] text-stone-600">{p.when}</p>
      <h3 className="mt-3 text-center font-display text-2xl leading-tight">{p.lead.head}</h3>
      {p.pic && <div className="mt-2 flex justify-center border-y border-stone-400 bg-[#e3d8bf] py-2"><BuildingThumb type={p.pic} w={150} h={104} className="contrast-125 grayscale sepia" /></div>}
      <p className="mt-2 text-sm">{p.lead.text}</p>
      {p.stories.length > 0 && <div className="mt-3 grid gap-3 border-t border-stone-400 pt-3 sm:grid-cols-2">
        {p.stories.map((s, i) => <section key={i}><h4 className="font-display text-base leading-tight">{s.head}</h4><p className="mt-0.5 text-xs">{s.text}</p></section>)}
      </div>}
      {p.brief.length > 0 && <><p className={RULE}>In brief</p><ul className="mt-1 list-disc space-y-1 pl-4 text-xs">{p.brief.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
      <p className={RULE}>Small notices</p>
      <ul className="mt-1 space-y-1 text-xs italic">{p.ads.map((t, i) => <li key={i}>{t}</li>)}</ul>
      {p.count && <p className="mt-3 border-t border-stone-400 pt-2 text-xs">{p.count}</p>}
    </article>
  );
}

/** What goes with the link, so the message says something by itself. */
export const paperMessage = (p: Paper) => `📰 ${masthead(p.town)}, ${p.when.toLowerCase()}: “${p.lead.head}”\n${paperLink(p)}`;

export function PaperSheet({ paper, from, onClose }: { paper: Paper; /** It came from a friend. */ from?: boolean; onClose: () => void }) {
  return (
    <Sheet label={masthead(paper.town)} onClose={onClose}>
      {from && <p className="mb-2 text-center text-xs text-stone-400">A friend sent you the paper from their town</p>}
      <PaperPage paper={paper} />
      <div className="mt-2 flex flex-col">
        {!from && <ShareButton text={paperMessage(paper)} label="Send it to a friend" />}
        <button onClick={onClose} className="mt-2 min-h-10 w-full rounded-lg bg-white/10 text-sm hover:bg-white/20">{from ? "Fold it up, and see your own town" : "Fold it up"}</button>
      </div>
    </Sheet>
  );
}
