"use client";

import { BOND_MAX, RESOURCE_META, TRADES, ageOfCouple, askOptions, askText, canAfford, familyRoom, kidAge, type Building, type GameState, type Resource, type ResourceBag } from "@/game";
import { Mark, Rich } from "./glyph";

const goods = (c: ResourceBag) => (Object.entries(c) as [Resource, number][]).map(([r, v]) => `${v.toLocaleString("en")} ${RESOURCE_META[r].label.toLowerCase()}`).join(", ");

/** Somebody wants an answer. The last option is free, and is what happens when none comes. */
export function AskCard({ state, now, until, icon, title, text, says, options, inRow, tone, onAnswer }: {
  state: GameState; now: number; until: number; icon: string; title: string; text: string; says?: string; options: { label: string; cost?: ResourceBag; hint?: string }[]; inRow?: boolean; tone: string; onAnswer: (i: number) => void;
}) {
  const hours = (until - now) / 3_600_000;
  return (
    <div className={`pointer-events-auto w-full rounded-xl border ${tone} px-3 py-2 shadow-xl backdrop-blur-md sm:w-72`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-stone-100"><Mark e={icon} /> {title}</span>
        <span className="shrink-0 text-[11px] text-stone-400">{hours >= 1 ? `${Math.floor(hours)} h` : `${Math.max(1, Math.ceil(hours * 60))} min`} left</span>
      </div>
      <p className="mt-1 text-xs text-stone-300">{text}</p>
      {says && <p className="mt-1 text-xs italic text-stone-200">&ldquo;{says}&rdquo;</p>}
      <div className={`mt-2 ${inRow ? "flex gap-1.5" : "space-y-1.5"}`}>
        {options.map((o, i) => (
          <button key={i} disabled={!!o.cost && !canAfford(state.resources, o.cost)} onClick={() => onAnswer(i)}
            className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition disabled:opacity-40 ${i === options.length - 1 ? "btn-plain" : "bg-rose-400/25 hover:bg-rose-400/35"}`}>
            <span className="font-semibold text-stone-100">{o.label}</span>
            {(o.cost || o.hint) && <span className="mt-0.5 block text-stone-400">{[o.cost && goods(o.cost), o.hint].filter(Boolean).join(" · ")}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/** An invitation from one of the families the town follows (game/weddings.ts). */
export function InvitationCard({ state, now, onAnswer }: { state: GameState; now: number; onAnswer: (i: number) => void }) {
  const ask = state.weds?.ask;
  if (!ask || now >= ask.until) return null;
  return <AskCard state={state} now={now} until={ask.until} {...askText(ask)} options={askOptions(ask)} inRow={ask.kind === "baby"} tone="border-rose-300/40 bg-rose-950/85" onAnswer={onAnswer} />;
}

/** The families the chapel follows, in its panel. */
export function ChapelView({ state, building, now }: { state: GameState; building: Building; now: number }) {
  const w = state.weds, day = w?.day && w.day.until > now ? w.day : null;
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold text-stone-100"><Rich>💒 The parish book</Rich></span>
        <span className="text-[11px] text-stone-400">room for {familyRoom(building.level)} young families</span>
      </div>
      {day && <p className="mt-1 text-xs text-rose-200">Today: the wedding of {day.a} and {day.b}.</p>}
      {!w?.couples.length && !day && <p className="mt-1 text-xs text-stone-300">No names yet. Invitations arrive among your notices.</p>}
      <ul className="mt-1.5 space-y-1.5 text-xs">
        {[...(w?.couples ?? [])].reverse().map((c) => (
          <li key={c.id}>
            <div className="flex justify-between gap-2">
              <span className="text-stone-100">{c.a} &amp; {c.b} {c.surname}</span>
              <span className="shrink-0 text-rose-300" title="How kindly they think of the town">{"♥".repeat(c.bond)}<span className="text-white/15">{"♥".repeat(BOND_MAX - c.bond)}</span></span>
            </div>
            <div className="text-stone-400">
              {TRADES[c.trade].name}{c.generation > 1 ? ` · generation ${c.generation}` : ""} · married {ageOfCouple(c, now) < 1 ? "this year" : `${ageOfCouple(c, now)} year${ageOfCouple(c, now) === 1 ? "" : "s"}`}
              {c.kids.map((k) => ` · ${k.name}, ${kidAge(k, now)}${k.trade ? ` (${TRADES[k.trade].name.toLowerCase()})` : ""}`).join("")}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
