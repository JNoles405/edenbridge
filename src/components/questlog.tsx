"use client";

// The quest log, the bounty board and the steward's rank: one panel, three
// tabs. The log lists what the town is asked to do (game/questlog.ts); a tap
// opens a quest with its steps, and a button that goes to the next one.

import { useState, type ReactNode } from "react";
import {
  CHORES, CHORE_IDS, CHORE_LEVELS, KEEP_COINS, KEEP_GOODS, choreRoom, choresOf, nextChoreLevel, setChore, setChoreRules, type Result,
  BOUNTY_GRADES, BOUNTY_TERMS, BOUNTY_TOWNHALL, KITS, KIT_META, PERK_RANKS, QUEST_GROUPS, RESOURCES, STEWARD, STEWARD_MAX, STEWARD_PERKS, STEWARD_PERK_IDS, XP_FOR,
  bountiesOpen, bountyBack, bountyBlocker, bountyOdds, bountyOn, bountyPay, bountyTaken, canAfford, dayOf, hasTrophy, kitBlocker, kitCost, nextDayIn, perkOffers, perkRank, perksToPick, questLog, stewardLevel, trophiesOf, TROPHY_IDS, trophyHall,
  type Analysis, type DayShow, type GameState, type GoalShow, type Grade, type Kit, type LogEntry, type QuestAct, type QuestStep, type Resource, type StewardPerk,
} from "@/game";
import { Glyph, Mark } from "./glyph";
import { ResIcon } from "./goods";
import { TodayList } from "./today";
import { GO, PanelHead } from "./places";
import { Cost, PANEL, fmt, fmtTime } from "./ui";

export type QuestTab = "today" | "quests" | "bounties" | "steward";
const PLENTY = Object.fromEntries(RESOURCES.map((r) => [r, Infinity])) as Record<Resource, number>;
const GRADE_TONE: Record<Grade, string> = { Simple: "text-emerald-300 border-emerald-400/40", Steady: "text-amber-200 border-amber-300/40", Perilous: "text-orange-300 border-orange-400/50", Dire: "text-rose-300 border-rose-400/50" };
const GradeTag = ({ grade }: { grade: Grade }) => <span className={`shrink-0 rounded border px-1.5 text-[10px] leading-4 ${GRADE_TONE[grade]}`}>{grade}</span>;
const GROUP_GLYPH = { story: "book", rival: "rival", asked: "hands", work: "flag", week: "week" } as const;

/** What a quest pays, in one line. */
function Pays({ q, size = 16 }: { q: Pick<LogEntry, "pays" | "reputation" | "also">; size?: number }) {
  const any = Object.keys(q.pays).length > 0;
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-200">
      {any && <Cost cost={q.pays} have={PLENTY} size={size} />}
      {!!q.reputation && <span>+{q.reputation} reputation</span>}
      {q.also && <span className="text-stone-300">{q.also}</span>}
    </span>
  );
}

function Step({ s, onShow }: { s: QuestStep; onShow: (s: QuestStep) => void }) {
  return (
    <li className="flex items-start gap-2 py-1.5 text-sm">
      <span aria-label={s.done ? "Done" : "To do"} className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-sm border text-[11px] leading-none ${s.done ? "border-amber-300/60 text-amber-200" : "border-stone-500"}`}>{s.done ? "✓" : ""}</span>
      <span className={`min-w-0 flex-1 ${s.done ? "text-stone-500" : "text-stone-100"}`}>
        {s.text}
        {s.at && !s.done && (
          <span className="mt-1 flex items-center gap-2">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-veil/10"><span className="block h-full rounded-full bg-amber-300" style={{ width: `${(s.at[0] / s.at[1]) * 100}%` }} /></span>
            <span className="text-[11px] tabular-nums text-stone-400">{fmt(s.at[0])}/{fmt(s.at[1])}</span>
          </span>
        )}
      </span>
      {!s.done && s.show && <button onClick={() => onShow(s)} className="shrink-0 rounded-lg btn-gold px-2.5 py-1 text-xs">{s.label ?? "Show me"}</button>}
    </li>
  );
}

function Detail({ q, now, onAct, onShow, onBack }: { q: LogEntry; now: number; onAct: (a: QuestAct) => void; onShow: (s: QuestStep) => void; onBack: () => void }) {
  return (
    <div className="mt-2">
      <button onClick={onBack} className="-ml-1 rounded-lg px-1 py-1 text-xs text-stone-400 hover:text-white">‹ All quests</button>
      <h3 className="mt-1 font-display text-lg leading-tight text-amber-100">{q.title}</h3>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-400"><GradeTag grade={q.grade} />{q.from}{q.until && <span className="tabular-nums">· {fmtTime(Math.max(0, q.until - now) / 1000)} left</span>}</div>
      <p className="mt-2 text-sm text-stone-300">{q.line}</p>
      {q.steps.length > 0 && <><h4 className="mt-3 text-xs sect">What to do</h4><ul className="divide-y divide-veil/10">{q.steps.map((s, i) => <Step key={i} s={s} onShow={onShow} />)}</ul></>}
      {(Object.keys(q.pays).length > 0 || q.also || !!q.reputation) && <><h4 className="mt-3 text-xs sect">Reward</h4><div className="mt-1"><Pays q={q} size={18} /></div></>}
      <div className="mt-3 space-y-1.5">
        {q.acts.map((a) => (
          <button key={a.label} disabled={!q.ready && !q.open} onClick={() => onAct(a.act)} className="w-full rounded-xl btn-main px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40">
            {a.label}{a.note && <span className="block text-xs font-normal opacity-90">{a.note}</span>}
          </button>
        ))}
        {q.aside && <button onClick={() => onAct(q.aside!.act)} className="w-full rounded-lg py-1 text-xs text-stone-400 underline hover:text-white">{q.aside.label}</button>}
      </div>
    </div>
  );
}

function Log({ state, analysis, now, onAct, onShow }: { state: GameState; analysis: Analysis; now: number; onAct: (a: QuestAct) => void; onShow: (s: QuestStep) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const log = questLog(state, analysis, now), q = log.find((x) => x.id === open);
  if (q) return <Detail key={q.id} q={q} now={now} onAct={onAct} onShow={onShow} onBack={() => setOpen(null)} />;
  return (
    <>
      {QUEST_GROUPS.map((g) => {
        const mine = log.filter((x) => x.group === g.id);
        return mine.length > 0 && (
          <section key={g.id} className="mt-3">
            <h3 className="flex items-center gap-1.5 text-xs sect"><Glyph id={GROUP_GLYPH[g.id]} fallback="" size={15} />{g.name}</h3>
            <ul className="mt-1 space-y-1.5">
              {mine.map((x) => {
                const done = x.steps.filter((s) => s.done).length, hot = x.ready || x.open;
                return (
                  <li key={x.id}>
                    <button onClick={() => setOpen(x.id)} className={`w-full rounded-xl p-2.5 text-left tile hover:bg-veil/10 ${hot ? "!border-amber-300/70" : ""}`}>
                      <span className="flex items-start justify-between gap-2"><span className="min-w-0 text-sm font-medium leading-tight text-stone-100">{x.title}</span><GradeTag grade={x.grade} /></span>
                      <span className="mt-1.5 flex items-center justify-between gap-2">
                        <Pays q={x} size={15} />
                        <span className={`shrink-0 text-xs tabular-nums ${hot ? "font-semibold text-emerald-300" : "text-stone-400"}`}>{x.ready ? "Ready ›" : x.open ? "Answer ›" : x.steps.length > 1 ? `${done} of ${x.steps.length} ›` : x.steps[0]?.at ? `${fmt(x.steps[0].at[0])}/${fmt(x.steps[0].at[1])} ›` : "›"}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {log.length === 0 && <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">{state.challenge ? "There are no quests in a challenge town. The clock is the quest." : "Nobody is asking for anything. Enjoy it."}</p>}
    </>
  );
}

function Bounties({ state, analysis, now, onTake, onHear, onShow }: { state: GameState; analysis: Analysis; now: number; onTake: (grade: number, kits: Kit[]) => void; onHear: () => void; onShow: (s: GoalShow) => void }) {
  const [kits, setKits] = useState<Kit[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const th = analysis.townhallLevel, day = dayOf(now, state), out = state.bounties?.out;
  if (!bountiesOpen(state, th)) return <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">{state.challenge ? "There is no bounty board in this town." : `The bounty board goes up at Town Hall level ${BOUNTY_TOWNHALL}: three jobs a day, and the hard ones pay best.`}</p>;
  const bill = Object.assign({}, ...kits.map((k) => kitCost(k, th))) as Partial<Record<Resource, number>>, won = trophiesOf(state).length;
  return (
    <>
      {out ? (
        <div className={`mt-3 rounded-xl p-3 tile ${bountyBack(state, now) ? "!border-amber-300/70" : ""}`}>
          <div className="text-xs text-stone-400">{bountyBack(state, now) ? "The party is back" : "A party is out"}</div>
          <div className="mt-0.5 text-sm font-medium text-stone-100">{bountyOn(state, out.day, out.grade).title}</div>
          {bountyBack(state, now) ? <button onClick={onHear} className="mt-2 w-full rounded-xl btn-main px-3 py-2 text-sm font-semibold">Hear how it went</button> : (
            <>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-veil/10"><div className="h-full rounded-full bg-amber-300" style={{ width: `${Math.min(100, ((now - out.from) / (out.back - out.from)) * 100)}%` }} /></div>
              <p className="mt-1 text-xs tabular-nums text-stone-300">Home in {fmtTime(Math.max(0, out.back - now) / 1000)}, with {Math.round(out.odds * 100)}% odds</p>
            </>
          )}
        </div>
      ) : <p className="mt-3 text-xs text-stone-300">Pick a job and send a party. If it goes wrong they come home with nothing but the story.</p>}
      <ul className="mt-2 space-y-2">
        {BOUNTY_GRADES.map((g, i) => {
          const b = bountyOn(state, day, i), pay = bountyPay(i, th), gone = bountyTaken(state, now, i), on = open === i && !gone && !out, why = bountyBlocker(state, i, kits, now), prize = b.trophy && !hasTrophy(state, b.trophy);
          return (
            <li key={g} className={`rounded-xl tile ${gone ? "opacity-60" : ""}`}>
              <button disabled={gone || !!out} onClick={() => { setOpen(on ? null : i); setKits([]); }} aria-expanded={on} className="w-full p-3 text-left disabled:cursor-default">
                <span className="flex items-start justify-between gap-2"><span className="text-sm font-medium leading-tight text-stone-100">{b.title}</span><GradeTag grade={g} /></span>
                <span className="mt-1 block text-xs text-stone-300">{b.text}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-stone-200">
                  <span className="flex items-center gap-1"><ResIcon r="coins" size={15} />{fmt(pay.coins)}</span>
                  {pay.reputation > 0 && <span>+{pay.reputation} reputation</span>}
                  {prize && <span className="flex items-center gap-1 text-amber-200"><Glyph id="trophy" fallback="" size={14} />a trophy</span>}
                  <span className="ml-auto text-stone-400">{gone ? `New job ${nextDayIn(now, state)}` : `${BOUNTY_TERMS[i].minutes} min${out ? "" : on ? " ▾" : " ▸"}`}</span>
                </span>
              </button>
              {on && (
                <div className="border-t border-veil/10 px-3 pb-3 pt-2">
                  <div className="text-xs text-stone-400">What they take with them</div>
                  {KITS.map((k) => {
                    const held = kits.includes(k), no = kitBlocker(state, k), cost = kitCost(k, th);
                    return (
                      <label key={k} className={`mt-1 flex min-h-8 items-center gap-2 text-xs ${no ? "text-stone-500" : "text-stone-100"}`}>
                        <input type="checkbox" checked={held} disabled={!!no} onChange={() => setKits(held ? kits.filter((x) => x !== k) : [...kits, k])} className="size-4 accent-amber-400" />
                        <span className="min-w-0 flex-1">{KIT_META[k].name}{no ? ` (${no.toLowerCase()})` : ""}</span>
                        {Object.keys(cost).length > 0 && <Cost cost={cost} have={state.resources} size={15} />}
                        <span className="tabular-nums text-emerald-300">+{Math.round(KIT_META[k].odds * 100)}%</span>
                      </label>
                    );
                  })}
                  <button disabled={!!why} onClick={() => { onTake(i, kits); setOpen(null); setKits([]); }} className="mt-2 w-full rounded-xl btn-main px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40">Send them: {Math.round(bountyOdds(state, i, kits) * 100)}% odds</button>
                  {why && canAfford(state.resources, bill) && <p className="mt-1 text-xs text-rose-300">{why}</p>}
                  {why && !canAfford(state.resources, bill) && <p className="mt-1 text-xs text-rose-300">There is not enough in the stores for that</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-stone-400">New jobs every day in {fmtTime(((day + 1) * 86_400_000 - now) / 1000)}. One party at a time.</p>
      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl tile px-3 py-2 text-sm">
        <span className="flex items-center gap-2 text-stone-100"><Glyph id="trophy" fallback="" size={18} />Trophies <span className="tabular-nums text-stone-400">{won} of {TROPHY_IDS.length}</span></span>
        {trophyHall(state) ? <button onClick={() => onShow({ select: "trophyhall" })} className={`${GO} !px-2.5 !py-1 text-xs`}>See the hall</button> : <button onClick={() => onShow(state.buildings.some((b) => b.type === "trophyhall") ? { select: "trophyhall" } : { build: "trophyhall" })} className={`${GO} !px-2.5 !py-1 text-xs`}>Build a hall</button>}
      </div>
    </>
  );
}

const clock = () => Date.now();
/** What the steward sees to unasked (game/chores.ts). */
function Chores({ state, now, apply }: { state: GameState; now: number; apply: (r: Result) => boolean }) {
  const c = choresOf(state), room = choreRoom(state), next = nextChoreLevel(state);
  const rule = <T extends number>(label: string, list: T[], value: T, name: (v: T) => string, pick: (v: T) => void) => (
    <div className="mt-1.5 flex items-center gap-1 text-xs"><span className="w-14 shrink-0 text-stone-300">{label}</span>{list.map((v) => <button key={v} aria-pressed={v === value} onClick={() => pick(v)} className={`min-h-8 flex-1 rounded-lg px-1 ${v === value ? "chosen" : "tile text-stone-300 hover:bg-veil/10"}`}>{name(v)}</button>)}</div>
  );
  return (
    <section className="mt-3">
      <h3 className="text-xs sect">Chores</h3>
      <p className="mt-1 text-xs text-stone-300">{room ? `Your steward sees to these every half hour, even while you are away. ${c.on.length} of ${room} given out${next ? `, one more at level ${next}` : ""}.` : `From level ${CHORE_LEVELS[0]} your steward can take a chore off your hands, even while you are away.`}</p>
      <ul className="mt-1.5 space-y-1">
        {CHORE_IDS.map((id) => {
          const on = c.on.includes(id), full = !on && c.on.length >= room;
          return (
            <li key={id}>
              <button role="switch" aria-checked={on} disabled={full} onClick={() => apply(setChore(state, id, !on, clock()))} className={`flex w-full items-center gap-3 rounded-xl p-2 text-left disabled:opacity-50 ${on ? "tile !border-amber-300/70" : "tile hover:bg-veil/10"}`}>
                <Glyph id={CHORES[id].icon} fallback="" size={20} />
                <span className="min-w-0 flex-1"><span className="block text-sm text-stone-100">{CHORES[id].name}</span><span className="block text-[11px] leading-tight text-stone-400">{CHORES[id].text}</span></span>
                <span aria-hidden className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 ${on ? "justify-end bg-amber-400" : "bg-veil/15"}`}><span className="size-4 rounded-full bg-stone-50" /></span>
              </button>
            </li>
          );
        })}
      </ul>
      {room > 0 && (
        <>
          <p className="mt-2 text-xs text-stone-300">Always leave in the stores:</p>
          {rule("Goods", KEEP_GOODS, c.goods, (v) => `${v * 100}% full`, (v) => apply(setChoreRules(state, v, c.coins, clock())))}
          {rule("Coins", KEEP_COINS, c.coins, (v) => fmt(v), (v) => apply(setChoreRules(state, c.goods, v, clock())))}
        </>
      )}
      {c.done.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-stone-300">{c.done.slice(0, 5).map((d, i) => <li key={i} className="flex justify-between gap-2"><span>{d.text}</span><span className="shrink-0 text-stone-500">{now - d.at < 60_000 ? "just now" : `${fmtTime((now - d.at) / 1000)} ago`}</span></li>)}</ul>}
    </section>
  );
}

function Steward({ state, now, apply, onPick }: { state: GameState; now: number; apply: (r: Result) => boolean; onPick: (p: StewardPerk) => void }) {
  const { level, into, need } = stewardLevel(state), offers = perkOffers(state), more = perksToPick(state), held = STEWARD_PERK_IDS.filter((p) => perkRank(state, p) > 0);
  if (state.challenge) return <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">{STEWARD.name} stayed at home to mind your own town.</p>;
  return (
    <>
      <div className="mt-3 flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full border border-amber-300/50 font-display text-xl tabular-nums text-amber-100">{level}</span>
        <div className="min-w-0 flex-1">
          <div className="font-medium text-stone-100">{STEWARD.name}</div>
          {need ? <><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-veil/10"><div className="h-full rounded-full bg-amber-300" style={{ width: `${(into / need) * 100}%` }} /></div><div className="mt-0.5 text-xs tabular-nums text-stone-400">{fmt(into)} of {fmt(need)} to level {level + 1}</div></>
            : <div className="text-xs text-stone-400">As good as stewards get: level {STEWARD_MAX}</div>}
        </div>
      </div>
      {more > 0 && (
        <section className="mt-3">
          <h3 className="text-xs sect">Pick a perk{more > 1 ? ` (${more} to pick)` : ""}</h3>
          <div className="mt-1.5 space-y-1.5">
            {offers.map((p) => {
              const r = perkRank(state, p) + 1;
              return (
                <button key={p} onClick={() => onPick(p)} className="flex w-full items-center gap-3 rounded-xl tile !border-amber-300/70 p-2.5 text-left hover:bg-veil/10">
                  <Glyph id={STEWARD_PERKS[p].icon} fallback="" size={24} />
                  <span className="min-w-0"><span className="block text-sm font-medium text-stone-100">{STEWARD_PERKS[p].name}{r > 1 ? ` ${"I".repeat(r)}` : ""}</span><span className="block text-xs text-stone-300">{STEWARD_PERKS[p].text(r)}{r > 1 ? ` (now ${STEWARD_PERKS[p].text(r - 1).match(/[+]?\d+%?/)?.[0]})` : ""}</span></span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      <Chores state={state} now={now} apply={apply} />
      <section className="mt-3">
        <h3 className="text-xs sect">Perks so far</h3>
        {held.length ? <ul className="mt-1 divide-y divide-veil/10">{held.map((p) => (
          <li key={p} className="flex items-center gap-3 py-1.5 text-xs"><Glyph id={STEWARD_PERKS[p].icon} fallback="" size={20} /><span className="min-w-0 flex-1"><span className="text-sm text-stone-100">{STEWARD_PERKS[p].name}</span><span className="block text-stone-300">{STEWARD_PERKS[p].text(perkRank(state, p))}</span></span><span className="tabular-nums text-stone-400">{perkRank(state, p)} of {PERK_RANKS}</span></li>
        ))}</ul> : <p className="mt-1 text-xs text-stone-400">None yet. Each level brings a choice of three, and they last for good.</p>}
      </section>
      <section className="mt-3">
        <h3 className="text-xs sect">What teaches a steward</h3>
        <p className="mt-1 text-xs leading-relaxed text-stone-300">A goal {XP_FOR.goal}, an order {XP_FOR.order}, a job {XP_FOR.job}, a favour {XP_FOR.favour}, a townsperson helped {XP_FOR.folk}, a part of the story {XP_FOR.stage}, a building level {XP_FOR.level}, a bounty {XP_FOR.bounty.join(", ")}, a wager won {XP_FOR.wager}.</p>
      </section>
    </>
  );
}

export function QuestPanel({ state, analysis, now, tab, badges, apply, onDay, onTab, onAct, onStep, onShow, onTake, onHear, onPick, onClose }: {
  /** For the steward's chores. */
  apply: (r: Result) => boolean; onDay: (s: DayShow) => void;
  state: GameState; analysis: Analysis; now: number; tab: QuestTab; badges: Record<QuestTab, number>; onTab: (t: QuestTab) => void; onAct: (a: QuestAct) => void; onStep: (s: QuestStep) => void; onShow: (s: GoalShow) => void;
  onTake: (grade: number, kits: Kit[]) => void; onHear: () => void; onPick: (p: StewardPerk) => void; onClose: () => void;
}) {
  const tabs: [QuestTab, string, string][] = [["today", "week", "Today"], ["quests", "quests", "Quests"], ["bounties", "bounty", "Bounties"], ["steward", "steward", "Steward"]];
  return (
    <aside className={PANEL}>
      <PanelHead title={tab === "today" ? "Today" : tab === "quests" ? "Quest log" : tab === "bounties" ? "Bounty board" : "Your steward"} onClose={onClose} />
      <div className="mt-2 grid grid-cols-4 gap-1 rounded-xl tile p-1">
        {tabs.map(([id, glyph, label]) => (
          <button key={id} onClick={() => tab !== id && onTab(id)} aria-pressed={tab === id} className={`relative flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] ${tab === id ? "chosen font-medium" : "text-stone-300 hover:bg-veil/10"}`}>
            <Glyph id={glyph} fallback="" size={15} />{label}{badges[id] > 0 && <span aria-label={`${badges[id]} waiting`} className="size-1.5 rounded-full bg-emerald-400" />}
          </button>
        ))}
      </div>
      {tab === "today" ? <TodayList state={state} analysis={analysis} now={now} onGo={onDay} /> : tab === "quests" ? <Log state={state} analysis={analysis} now={now} onAct={onAct} onShow={onStep} />
        : tab === "bounties" ? <Bounties state={state} analysis={analysis} now={now} onTake={onTake} onHear={onHear} onShow={onShow} /> : <Steward state={state} now={now} apply={apply} onPick={onPick} />}
    </aside>
  );
}

/** A notice with one line and one or two buttons. */
export function SmallCard({ icon, title, children, foot }: { icon: string; title: string; children: ReactNode; foot: ReactNode }) {
  return (
    <aside className="pointer-events-auto w-full rounded-xl card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-amber-100"><Mark e={icon} /> {title}</div>
      <div className="mt-1 text-xs text-stone-300">{children}</div>
      <div className="mt-2 flex justify-end gap-2">{foot}</div>
    </aside>
  );
}
