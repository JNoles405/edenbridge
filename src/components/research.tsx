"use client";

import { SpriteThumb } from "./thumb";
import { HurryRow, boostPic, type Hurry } from "./boosts";
import { useContext, useState } from "react";
import { AskShort } from "./ask";
import {
  cartFrom, type ResourceBag, BUILDINGS, BRANCH_ORDER, TECH_BRANCHES, TECH_MOST, openStudies, studiesOf, studySlots, studyTime, type TechBranch,
  netRates, nextLevelCost, ACHIEVEMENTS, MARKETS, maxCaravans, caravanBlocker, caravanLoad, tripTime, guardCost, marketPrice, nextPriceChange, DAILY_GIFTS, giftFor, nextClaim, nextDayIn, BOOSTS, DAILY_BOOSTS, TITLES, defenceOf, militiaCost, militiaSize, towerDefence, MAX_VOLUME, RESOURCE_META, activeRoutes, neighbourTowns, routeRates, tradeOpen, INSPECTOR_MOOD, VISITOR_META, contentmentOf, GOALS, TECHS, TECH_ORDER, canAfford, currentGoal, firewoodNeed, goalIndex, STEWARD, type GoalShow, type Advice, type AdviceFix, FOLK, folkBlocker, folkStep, folkWaiting, type FolkId, EXPEDITIONS, EXPEDITION_TOWNHALL, FRAGMENTS_FOR_RUIN, expeditionBlocker, type ExpeditionKind, goalMet, hasTech, researchBlocker, seasonAdvice,
  RESOURCES, DILEMMA_META, FINE_VALUE, PATHS, PATH_TOWNHALL, type TownPath, questsOf, friendshipOf, MAX_FRIENDSHIP, FRIEND_ROUTE_BONUS, canChoose, type Option, type Resource, type Analysis, type GameState, type TechId,
  weeklyChallenges, weeklyReward, weekEndsAt, type Metric, LAWS, LAW_IDS, lawBlocker, lawsOf, nextLawAt, type LawId,
  BOUNTY, mostRobbers, readyForce, sendBlocker, sizeOf, type Force, type Tactic, armyDefence, raidFoe, campsAt, attackForce, CAMP_RAID, paperFor, paperSeasons, gazetteYears, gazetteFor, buildingTally, SEASON_META, SEASONS, type Sample,
  isAlly, rivalOf, rivalScore, allyCost, peaceCost, allyDefence, ALLY_AT, ALLY_DEFENCE, CONTEST_MS,
  SEATS, SEAT_IDS, COUNCIL_TOWNHALL, RANKS, rankOf, skillOf, servedHours, hoursToNextRank, COUNCIL_WAGE, eligible, councillorName, councillorIcon, councilWage, type Seat, type Councillor,
  wallDefence, ballistaDefence, isNight, nightLots, dealsTonight, catchChance, nightEdge, smuggleBlocker, SMUGGLER_TOWNHALL, CAUGHT_REPUTATION, factionFavour, frontRunner, FACTIONS, FACTION_IDS, backBlocker, backingCost, BACKING_FAVOUR, seasonAt, type Faction,
  MERCHANT_GOODS, merchantBlocker, merchantLot, type MerchantGood, isMidwinter, midwinterGift, feastOrder, midwinterDaysLeft, FEAST_REPUTATION, openChapter, storyOf, stageBlocker, shortOf, makerOf, CHALLENGE_GOALS, challengeProgress, challengeTime, challengeCurrent,
} from "@/game";
import { Mark, Rich } from "./glyph";
import { Planner } from "./army";
import { ResIcon } from "./goods";
import { PaperPage, masthead, paperMessage, paperName } from "./paper";
import { ShareButton } from "./share";
import { Cost, PANEL, Unfolded, fmt, fmtTime } from "./ui";

/** Shows a reward or gift without marking anything as unaffordable. */
const PLENTY = Object.fromEntries(RESOURCES.map((r) => [r, Infinity])) as Record<Resource, number>;

/** The tech tree, one branch at a time: a ladder of Town Hall levels with the studies on each rung. */
export function ResearchPanel({ state, analysis, now, onAsk, onStudy, onCancel, onHurry, onBoosts, onClose }: {
  onAsk: (need: ResourceBag) => void;
  state: GameState; analysis: Analysis; now: number;
  onStudy: (id: TechId) => void; onCancel: (id: TechId) => void; onHurry: Hurry; onBoosts: () => void; onClose: () => void;
}) {
  const under = studiesOf(state), slots = studySlots(state), th = analysis.townhallLevel;
  const open = openStudies(state, th);
  const [branch, setBranch] = useState<TechBranch>(() => TECHS[open.find((id) => canAfford(state.resources, TECHS[id].cost)) ?? open[0] ?? under[0]?.id ?? "crop_rotation"].branch);
  const mine = TECH_ORDER.filter((id) => TECHS[id].branch === branch);
  const tiers = [...new Set(mine.map((id) => TECHS[id].tier))].sort((a, b) => a - b);
  return (
    <aside className={`${PANEL} sm:w-[40rem]`}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Research</h2>
          <p className="text-xs text-stone-400">{state.research?.done.length ?? 0} of {TECH_MOST} studied · {slots === 2 ? "two studies at once" : "one study at a time"}
            {slots < 2 && th >= BUILDINGS.university.unlockAt && <span className="text-sky-300"> · a university allows a second</span>}</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />

      {under.map((c) => (
        <div key={c.id} className="mt-2 rounded-xl bg-sky-500/15 px-3 py-2 ring-1 ring-sky-300/40">
          <div className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate text-sky-100"><Rich>{TECHS[c.id].icon}</Rich> <b>{TECHS[c.id].name}</b></span>
            <span className="tabular-nums text-sky-200">{fmtTime((c.endsAt - now) / 1000)}</span>
            <button onClick={() => onCancel(c.id)} title="Half the cost comes back" className="rounded-md px-1.5 py-0.5 text-xs text-stone-400 hover:bg-veil/10 hover:text-rose-300">Stop</button>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-veil/10">
            <div className="h-full rounded-full bg-amber-300" style={{ width: `${Math.min(100, ((now - c.startedAt) / (c.endsAt - c.startedAt)) * 100)}%` }} />
          </div>
          <HurryRow state={state} left={c.endsAt - now} at={{ tech: c.id }} onHurry={onHurry} onBoosts={onBoosts} />
        </div>
      ))}

      <div role="tablist" className="mt-3 grid grid-cols-4 gap-1.5">
        {BRANCH_ORDER.map((b) => {
          const all = TECH_ORDER.filter((id) => TECHS[id].branch === b), most = all.length - all.filter((id) => TECHS[id].or).length / 2;
          const n = all.filter((id) => hasTech(state, id)).length, ready = open.some((id) => TECHS[id].branch === b);
          return (
            <button key={b} role="tab" aria-selected={b === branch} onClick={() => setBranch(b)}
              className={`relative rounded-xl px-1 py-1.5 text-center text-xs ring-1 transition ${b === branch ? "chosen" : "tile text-stone-300 ring-veil/10 hover:bg-veil/10"}`}>
              <span className="text-base leading-none"><Rich>{TECH_BRANCHES[b].icon}</Rich></span>
              <span className="block truncate leading-tight max-sm:text-[10px]"><span className="max-sm:hidden">{TECH_BRANCHES[b].name}</span><span className="sm:hidden">{TECH_BRANCHES[b].name.split(" ")[0]}</span></span>
              <span className="block text-[10px] tabular-nums leading-tight text-stone-400">{n} / {most}</span>
              {ready && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-300" title="Something here is ready to study" />}
            </button>
          );
        })}
      </div>

      <ol className="mt-3 space-y-2">
        {tiers.map((tier) => (
          <li key={tier} className="flex gap-2">
            <div className="flex w-9 shrink-0 flex-col items-center" title={`Needs Town Hall level ${tier}`}>
              <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold tabular-nums ring-1 ${th >= tier ? "chosen" : "tile text-stone-500 ring-veil/10"}`}>{tier}</span>
              <span className={`mt-1 w-px flex-1 ${th >= tier ? "bg-amber-300/40" : "bg-veil/10"}`} />
            </div>
            <div className="grid min-w-0 flex-1 gap-2 pb-1 sm:grid-cols-2">
              {mine.filter((id) => TECHS[id].tier === tier).map((id) => <StudyCard key={id} id={id} state={state} th={th} studying={under.some((x) => x.id === id)} busy={under.length >= slots} ready={open.includes(id)} onStudy={onStudy} onAsk={onAsk} />)}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-[11px] text-stone-500">The numbers are the Town Hall level each study needs.</p>
    </aside>
  );
}

function StudyCard({ id, state, th, studying, busy, ready, onStudy, onAsk }: { onAsk: (need: ResourceBag) => void; id: TechId; state: GameState; th: number; studying: boolean; busy: boolean; ready: boolean; onStudy: (id: TechId) => void }) {
  const t = TECHS[id], studied = hasTech(state, id), afford = canAfford(state.resources, t.cost);
  const why = studied || studying || ready ? null : researchBlocker({ ...state, research: { done: state.research?.done ?? [] } }, id, th) ?? `The town chose ${t.or ? TECHS[t.or].name : "another"} instead`;
  const gone = !!t.or && hasTech(state, t.or);
  if (studied) return (
    <div className="rounded-xl bg-emerald-500/10 px-2.5 py-1.5 text-sm ring-1 ring-emerald-400/40">
      <span className="font-medium text-stone-100"><Rich>{t.icon}</Rich> {t.name}</span> <span className="text-xs text-emerald-300">✓</span>
      <p className="text-xs text-stone-400">{t.blurb}</p>
    </div>
  );
  return (
    <div className={`rounded-xl p-2.5 ring-1 ${studying ? "bg-sky-500/10 ring-sky-300/50" : ready ? "tile ring-veil/15" : gone ? "bg-white/[0.02] opacity-40 ring-veil/5" : "bg-white/[0.02] opacity-70 ring-veil/5"}`}>
      <span className="font-medium text-stone-100"><Rich>{t.icon}</Rich> {t.name}</span>
      <p className="mt-0.5 text-xs text-stone-300">{t.blurb}</p>
      {t.or && !gone && <p className="mt-0.5 text-[11px] text-amber-200/90"><Rich>⚖ Choose this or </Rich>{TECHS[t.or].name}, for good.</p>}
      {!studying && !gone && (
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <div className="text-xs"><Cost cost={t.cost} have={state.resources} /></div>
          {ready && (
            <button disabled={busy || !afford} onClick={() => onStudy(id)} title={busy ? "The scholars are busy with another study" : afford ? "Begin this study" : "Not enough resources"}
              className="shrink-0 rounded-lg btn-main px-2.5 py-1 text-xs font-semibold transition disabled:cursor-not-allowed">
              Study · {fmtTime(studyTime(state, id) / 1000)}
            </button>
          )}
        </div>
      )}
      {ready && !studying && <AskShort state={state} townhall={th} cost={t.cost} onAsk={onAsk} />}
      {why && <p className="mt-1 text-[11px] text-amber-300/80">{why}</p>}
    </div>
  );
}

/**
 * The current guided goal, and a warning about the season to come. Sits in
 * the left column when no other panel is open; folds down to one line.
 */
/** Bandits on the road: their strength against the town's defence, and the militia. */
export function RaidCard({ state, analysis, now, onMilitia }: {
  state: GameState; analysis: Analysis; now: number; onMilitia: () => void;
}) {
  const r = state.raid;
  if (!r || r.at <= now) return null;
  const towers = towerDefence(state), def = defenceOf(state), size = militiaSize(analysis), cost = militiaCost(analysis), walls = wallDefence(state), army = armyDefence(state, raidFoe(state));
  const safe = def >= r.strength;
  return (
    <aside className={`pointer-events-auto w-full rounded-xl border card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72 ${safe ? "border-emerald-400/50" : "border-rose-400/60"}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-rose-100"><Mark e="🗡️" /> Bandits on the road</span>
        <span className="text-[11px] tabular-nums text-stone-400">here in {fmtTime((r.at - now) / 1000)}</span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs">
        <span className="text-rose-200">{r.strength} bandits</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-rose-500/30">
          <div className={`h-full rounded-full ${safe ? "bg-emerald-400" : "bg-amber-300"}`} style={{ width: `${Math.min(100, (def / r.strength) * 100)}%` }} />
        </div>
        <span className={safe ? "text-emerald-200" : "text-amber-200"}>{def} defence</span>
      </div>
      <p className="mt-1 text-[11px] text-stone-400">
        Watchtowers {towers}{walls ? ` · walls ${walls}` : ""}{ballistaDefence(state) ? ` · ballistas ${ballistaDefence(state)}` : ""}{r.militia ? ` · militia ${r.militia}` : ""}{army ? ` · army ${army}` : ""}. {safe ? "Enough to drive them off, for a bounty." : "Not enough: they will steal a share of your stored goods (never coins)."}
      </p>
      {!r.militia && size > 0 && (
        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1 text-stone-300">+{size} defenders for <Cost cost={cost} have={state.resources} /></span>
          <button onClick={onMilitia} disabled={!canAfford(state.resources, cost)}
            className="shrink-0 rounded-lg btn-main px-3 py-1 font-semibold disabled:opacity-40">Call the militia</button>
        </div>
      )}
    </aside>
  );
}

/** Bandit camps standing near the town, each with an Attack button (see game/camps.ts). */
export function CampsCard({ state, now, onAttack, onPlan }: { state: GameState; now: number; onAttack: (id: number) => void; /** Opens the army panel, once the town has soldiers. */ onPlan?: () => void }) {
  const camps = campsAt(state, now);
  const [open, setOpen] = useState(useContext(Unfolded));
  if (!camps.length) return null;
  const { force, bread } = attackForce(state);
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-amber-500/40 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between text-left">
        <span className="text-sm font-semibold text-amber-100"><Mark e="⛺" /> {camps.length === 1 ? "A bandit camp" : `${camps.length} bandit camps`}</span>
        <span className="text-[11px] text-stone-400">raids ×{(1 + CAMP_RAID * Math.min(3, camps.length)).toFixed(1)} {open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-1.5">
          {camps.map((c) => {
            const win = force >= c.strength;
            return (
              <div key={c.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-stone-300"><Rich>{c.den ? "🏴 Stronghold, " : ""}</Rich>{c.strength} bandits · leaves in {fmtTime((c.until - now) / 1000)}</span>
                <button onClick={() => onAttack(c.id)} disabled={state.resources.bread < bread} title={`Your force: ${force}. Costs ${bread} bread.`}
                  className={`shrink-0 rounded-lg px-2.5 py-1 font-semibold disabled:opacity-40 ${win ? "btn-main" : "btn-plain text-stone-200"}`}>
                  {win ? "Attack" : "Attack (too strong)"}
                </button>
              </div>
            );
          })}
          {onPlan && <button onClick={onPlan} className="w-full rounded-lg btn-gold px-2.5 py-1.5 text-xs font-semibold text-amber-100"><Rich>⚔️ Plan an attack with the army</Rich></button>}
          <p className="text-[11px] text-stone-400">{onPlan ? "Without the army, your" : "Your"} force is {force} (watchtowers, armouries, the marshal and the militia), for {bread} bread. Win for loot and reputation; lose and the bread is gone.</p>
        </div>
      )}
    </aside>
  );
}

/** Today's gift, while it is unclaimed: the seven-day strip and a claim button. */
export function DailyCard({ state, analysis, now, onClaim }: {
  state: GameState; analysis: Analysis; now: number; onClaim: () => void;
}) {
  const c = nextClaim(state, now);
  if (!c.available) return null;
  const g = giftFor(c.index, analysis.townhallLevel), extra = DAILY_BOOSTS[c.index];
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-amber-300/50 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-amber-100"><Mark e="🎁" /> Daily gift</span>
        <span className="text-[11px] text-stone-400">{c.streak > 1 ? `Day ${c.streak} in a row` : "Come back each day"}</span>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1">
        {DAILY_GIFTS.map((_, i) => (
          <span key={i} className={`rounded-md py-1 text-center text-[11px] tabular-nums ${i < c.index ? "bg-emerald-500/20 text-emerald-200" : i === c.index ? "chosen font-semibold" : "tile text-stone-500"}`}>
            <Rich>{i < c.index ? "✓" : i === 6 ? "👑" : i + 1}</Rich>
          </span>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <span className="flex flex-wrap items-center gap-1 text-stone-300"><Cost cost={g.bag} have={PLENTY} />{g.reputation ? <span>+{g.reputation}<Rich> ⭐</Rich></span> : null}{!state.challenge && <span className="flex items-center gap-0.5" title={`${BOOSTS[extra].name}: ${BOOSTS[extra].text}`}><SpriteThumb id={boostPic(extra)} w={16} h={20} />+1</span>}</span>
        <button onClick={onClaim} className="shrink-0 rounded-lg btn-main px-3 py-1 font-semibold">Claim</button>
      </div>
      <p className="mt-1 text-[11px] text-stone-500">Miss a day and the week starts over.</p>
    </aside>
  );
}

/** What a goal's upgrade still wants, and how long that takes at the present pace. */
function stillNeeds(state: GameState, analysis: Analysis, show?: GoalShow): string | null {
  if (!show || !("select" in show)) return null;
  const b = state.buildings.find((x) => x.type === show.select);
  if (!b) return null;
  if (b.construction) return "The builders are on it.";
  const rates = netRates(state, analysis), cost = nextLevelCost(state, b);
  const lacks = (Object.entries(cost) as [Resource, number][]).filter(([r, v]) => state.resources[r] < v).map(([r, v]) => ({ r, n: Math.ceil(v - state.resources[r]), wait: rates[r] > 0 ? (v - state.resources[r]) / rates[r] : Infinity }));
  if (!lacks.length) return "You have everything it costs.";
  const wait = Math.max(...lacks.map((l) => l.wait));
  return `Still needs ${lacks.map((l) => `${fmt(l.n)} ${RESOURCE_META[l.r].label.toLowerCase()}`).join(" and ")}${Number.isFinite(wait) ? `: about ${fmtTime(wait * 3600)} at this pace. Orders and more workers make it quicker.` : ": nothing in town makes it yet."}`;
}

export function GoalCard({ state, analysis, now, onClaim, onShow }: {
  state: GameState; analysis: Analysis; now: number; onClaim: () => void; onShow: (show: GoalShow) => void;
}) {
  const [folded, setFolded] = useState(false);
  const g = currentGoal(state);
  const advice = seasonAdvice(state, now, firewoodNeed(state, analysis, 3));
  if (!g && !advice) return null;
  const [have, want] = g ? g.progress(state, analysis) : [0, 1];
  const met = g ? goalMet(state, analysis) : false;
  const short = g && !met ? stillNeeds(state, analysis, g.show) : null;
  return (
    <aside className="pointer-events-auto w-full max-w-full space-y-2 sm:w-72">
      {advice && (
        <div className="rounded-xl border border-amber-300/30 bg-amber-950/80 card px-3 py-2 text-xs text-amber-100 shadow-xl backdrop-blur-md">{advice}</div>
      )}
      {g && (
        <div className={`rounded-xl border card px-3 py-2 shadow-xl backdrop-blur-md ${met ? "border-emerald-400/50" : "border-veil/10"}`}>
          <button onClick={() => setFolded((v) => !v)} className="flex w-full items-center justify-between gap-2 text-left">
            <span className="text-sm font-semibold text-amber-100"><Mark e="🎯" /> {g.title}</span>
            <span className="shrink-0 text-[11px] tabular-nums text-stone-400">{goalIndex(state) + 1}/{GOALS.length} {folded ? "▸" : "▾"}</span>
          </button>
          {!folded && (
            <>
              {goalIndex(state) === 0 && !state.buildings.some((b) => b.type === "house") && (
                <p className="mt-1 text-xs text-amber-100/90"><Rich>{STEWARD.icon}</Rich> <b>{STEWARD.name}:</b> Welcome to {state.name ?? "Edenbridge"}! The land is yours to shape. I&apos;ll walk you through the first season, one task at a time.</p>
              )}
              {goalIndex(state) === 0 && !state.buildings.some((b) => b.type === "house") && (
                <p className="mt-1 text-[11px] text-stone-400">Drag to look around · scroll or pinch to zoom · tap a building to see what it needs · <b className="text-sky-200">Show me</b> marks a good spot in gold.</p>
              )}
              <p className="mt-1 text-xs text-stone-300">{goalIndex(state) < 6 && <span className="text-amber-100/80"><Rich>{STEWARD.icon}</Rich> </span>}{g.hint}</p>
              {short && <p className="mt-1 text-xs text-amber-200">{short}</p>}
              {g.show && !met && (
                <button onClick={() => onShow(g.show!)} className="mt-1.5 rounded-lg btn-gold px-2 py-0.5 text-[11px] text-sky-100 ">Show me</button>
              )}
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-veil/10">
                  <div className={`h-full rounded-full ${met ? "bg-emerald-400" : "bg-amber-300"}`} style={{ width: `${(have / want) * 100}%` }} />
                </div>
                <span className="text-[11px] tabular-nums text-stone-400">{fmt(have)}/{fmt(want)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1 text-stone-400">Reward <Cost cost={g.reward} have={PLENTY} /></span>
                <button disabled={!met} onClick={onClaim}
                  className="rounded-lg btn-main px-2.5 py-1 font-semibold transition">
                  Claim
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </aside>
  );
}

/** Whoever is visiting: what they offer, and accept or send away. */
export function VisitorCard({ state, storage, now, onAccept, onDismiss }: {
  state: GameState; storage: number; now: number; onAccept: () => void; onDismiss: () => void;
}) {
  const v = state.visitor;
  if (!v || now >= v.leavesAt) return null;
  const meta = VISITOR_META[v.kind];
  const gloomy = v.kind === "inspector" && contentmentOf(state) < INSPECTOR_MOOD;
  const afford = !v.wants || canAfford(state.resources, v.wants);
  const full = v.kind === "merchant" && Object.keys(v.gives ?? {}).every((r) => state.resources[r as keyof typeof state.resources] >= storage - 0.5);
  const all = PLENTY;
  return (
    <div className={`pointer-events-auto w-full rounded-xl border px-3 py-2 shadow-xl backdrop-blur-md sm:w-72 ${v.kind === "wolves" ? "border-rose-400/50 bg-rose-950/80" : "border-violet-300/40 bg-violet-950/80"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-stone-100"><Mark e={meta.icon} /> {meta.name}</span>
        <span className="text-[11px] tabular-nums text-stone-400">leaves in {fmtTime((v.leavesAt - now) / 1000)}</span>
      </div>
      <p className="mt-1 text-xs text-stone-300">{meta.name} {meta.text}</p>
      {(v.gives || v.wants) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-400">
          {v.wants && <span className="flex items-center gap-1">Costs <Cost cost={v.wants} have={state.resources} /></span>}
          {v.gives && <span className="flex items-center gap-1">Gives <Cost cost={v.gives} have={all} /></span>}
        </div>
      )}
      {full && <p className="mt-1 text-[11px] text-amber-300">No room in storage for these goods.</p>}
      {gloomy && <p className="mt-1 text-[11px] text-amber-300">The town&apos;s mood is {Math.round(contentmentOf(state))}: cheer it up first.</p>}
      <div className="mt-2 flex justify-end gap-2 text-xs">
        {v.kind !== "wolves" && (
          <button onClick={onDismiss} className="rounded-lg px-2.5 py-1 text-stone-400 hover:bg-veil/10 hover:text-white">Send away</button>
        )}
        <button disabled={!afford || gloomy || full} onClick={onAccept}
          className="rounded-lg btn-main px-2.5 py-1 font-semibold transition">
          {meta.accept}
        </button>
      </div>
    </div>
  );
}

/** The once-only choice of path at Town Hall 5 (paths.ts). */
export function PathCard({ state, analysis, onChoose }: { state: GameState; analysis: Analysis; onChoose: (p: TownPath) => void }) {
  if (state.path || analysis.townhallLevel < PATH_TOWNHALL) return null;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-sky-300/40 bg-sky-950/85 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <span className="text-sm font-semibold text-stone-100"><Mark e="🛤️" /> Choose the town&apos;s path</span>
      <p className="mt-1 text-xs text-stone-300">Your town has grown into a real town. Which way will it go? This is for good.</p>
      <div className="mt-2 space-y-1.5">
        {(Object.keys(PATHS) as TownPath[]).map((p) => (
          <button key={p} onClick={() => { if (confirm(`Take the ${PATHS[p].name}? It cannot be changed.`)) onChoose(p); }}
            className="block w-full rounded-lg bg-sky-400/15 px-2.5 py-1.5 text-left text-xs hover:bg-sky-400/25">
            <span className="font-semibold text-stone-100"><Rich>{PATHS[p].icon}</Rich> {PATHS[p].name}</span>
            <span className="block text-stone-400">{PATHS[p].text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** An event waiting for a choice (dilemmas.ts). */
export function DilemmaCard({ state, now, onChoose }: { state: GameState; now: number; onChoose: (i: number) => void }) {
  const d = state.dilemma;
  if (!d || now >= d.until) return null;
  const meta = DILEMMA_META[d.kind];
  const hints = (e: Option["effect"]) => [
    e.mood ? `${e.mood > 0 ? "+" : ""}${e.mood} mood` : "",
    e.reputation ? `${e.reputation > 0 ? "+" : ""}${e.reputation} reputation` : "",
    e.cureSick ? "cures the sick" : "",
    e.modifier ? `${e.modifier.label}: ×${e.modifier.mult} ${e.modifier.mult > 1 ? "output" : "output"} for ${e.modifier.hours}h` : "",
    e.risk ? `${Math.round(e.risk.chance * 100)}% risk: ${e.risk.reputation} reputation` : "",
  ].filter(Boolean).join(" · ");
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 bg-amber-950/85 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-stone-100"><Mark e={meta.icon} /> {meta.title}</span>
        <span className="text-[11px] tabular-nums text-stone-400">{fmtTime((d.until - now) / 1000)} to decide</span>
      </div>
      <p className="mt-1 text-xs text-stone-300">{meta.text.startsWith("A") || meta.text.startsWith("T") || meta.text.startsWith("R") ? meta.text : `${meta.title} ${meta.text}`}</p>
      <div className="mt-2 space-y-1.5">
        {d.options.map((o, i) => {
          const afford = canChoose(state, o);
          const last = i === d.options.length - 1;
          return (
            <button key={i} disabled={!afford} onClick={() => onChoose(i)}
              className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition disabled:opacity-40 ${last ? "btn-plain" : "bg-amber-400/25 hover:bg-amber-400/35"}`}>
              <span className="font-semibold text-stone-100">{o.label}</span>
              {(o.effect.cost || o.effect.gives) && (
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-stone-400">
                  {o.effect.cost && <span className="flex items-center gap-1">Costs <Cost cost={o.effect.cost} have={state.resources} /></span>}
                  {o.effect.gives && <span className="flex items-center gap-1">Gives <Cost cost={o.effect.gives} have={PLENTY} /></span>}
                </span>
              )}
              {hints(o.effect) && <span className="mt-0.5 block text-stone-400">{hints(o.effect)}</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[10px] text-stone-500">No answer in time: the last choice.</p>
    </div>
  );
}

/** The town's history, newest first. */
const seasonLabel = (season: number) => `Year ${Math.floor(season / 4) + 1}, ${SEASON_META[SEASONS[season % 4]].label.toLowerCase()}`;

/** One measure over time: a thin line, the latest value labelled, a readout on hover. */
function HistoryChart({ samples, pick, label, format = (v) => fmt(v) }: {
  samples: Sample[]; pick: (x: Sample) => number; label: string; format?: (v: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 300, H = 64, pad = 4;
  const vals = samples.map(pick);
  const lo = Math.min(0, ...vals), hi = Math.max(1, ...vals);
  const x = (i: number) => pad + (samples.length < 2 ? (W - 2 * pad) / 2 : (i * (W - 2 * pad)) / (samples.length - 1));
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad);
  const path = vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const i = hover ?? vals.length - 1;
  return (
    <div className="rounded-xl tile p-2.5 ring-1 ring-veil/10">
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-stone-300">{label}</span>
        <span className="tabular-nums text-stone-100">{format(vals[i])} <span className="text-stone-500">· {seasonLabel(samples[i].season)}</span></span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-16 w-full touch-none" role="img" aria-label={`${label} over time`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const fx = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.max(0, Math.min(vals.length - 1, Math.round(((fx - pad) / (W - 2 * pad)) * (vals.length - 1)))));
        }}
        onPointerLeave={() => setHover(null)}>
        <line x1={pad} x2={W - pad} y1={y(lo)} y2={y(lo)} stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
        <path d={path} fill="none" stroke="#fcd34d" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {hover !== null && <line x1={x(i)} x2={x(i)} y1={pad} y2={H - pad} stroke="rgba(255,255,255,0.35)" strokeWidth={1} />}
        <circle cx={x(i)} cy={y(vals[i])} r={4} fill="#fcd34d" stroke="#181107" strokeWidth={2} />
      </svg>
    </div>
  );
}

function GazetteView({ state }: { state: GameState }) {
  const years = gazetteYears(state), papers = paperSeasons(state);
  const [pick, setPick] = useState<number | null>(null);
  const [season, setSeason] = useState<number | null>(papers[0] ?? null);
  const year = pick ?? years[0];
  const g = year ? gazetteFor(state, year) : null, page = season === null ? null : paperFor(state, season);
  const chip = (on: boolean) => `min-h-8 rounded-lg px-2 py-0.5 text-xs ${on ? "bg-amber-300/30 text-amber-100" : "tile text-stone-300 hover:bg-veil/10"}`;
  const shelf = papers.length > 0 && <div className="mt-3 flex flex-wrap gap-1">
    {papers.map((k) => <button key={k} onClick={() => setSeason(k)} aria-pressed={k === season} className={chip(k === season)}>{paperName(k)}</button>)}
    {g && <button onClick={() => setSeason(null)} aria-pressed={season === null} className={chip(season === null)}>The year in review</button>}
  </div>;
  if (page) return <>{shelf}<div className="mt-2"><PaperPage paper={page} /></div><ShareButton text={paperMessage(page)} label="Send it to a friend" /></>;
  if (!g) return <p className="mt-3 text-sm text-stone-400">The first paper is printed when the town&apos;s first season is over.</p>;
  return (
    <div className="mt-3">
      {shelf && <div className="mb-2">{shelf}</div>}
      {years.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {years.map((y) => (
            <button key={y} onClick={() => setPick(y)} aria-pressed={y === year}
              className={`rounded-lg px-2 py-0.5 text-xs ${y === year ? "bg-amber-300/30 text-amber-100" : "tile text-stone-300 hover:bg-veil/10"}`}>Year {y}</button>
          ))}
        </div>
      )}
      <article className="rounded-xl bg-[#efe6d2] p-4 text-stone-900 shadow-inner">
        <p className="border-b-2 border-stone-800 pb-1 text-center font-display text-xl tracking-wide">{masthead(state.name ?? "Edenbridge")}</p>
        <p className="mt-0.5 text-center text-[10px] uppercase tracking-[0.2em] text-stone-600">The year {g.year} in review</p>
        <h3 className="mt-3 font-display text-lg leading-tight">{g.headline}</h3>
        <ul className="mt-2 space-y-1 text-sm">{g.lines.map((l, k) => <li key={k}>{l}</li>)}</ul>
        {g.stories.length > 0 && (
          <>
            <p className="mt-3 border-t border-stone-400 pt-2 text-[10px] uppercase tracking-[0.2em] text-stone-600">Also this year</p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">{g.stories.map((t, k) => <li key={k}>{t}</li>)}</ul>
          </>
        )}
        <p className="mt-3 border-t border-stone-400 pt-2 text-[10px] uppercase tracking-[0.2em] text-stone-600">Standing today</p>
        <p className="mt-1 text-xs">{buildingTally(state).slice(0, 8).map(([n, c]) => `${n} ×${c}`).join(" · ")}</p>
      </article>
    </div>
  );
}

export function ChroniclePanel({ state, onClose }: { state: GameState; onClose: () => void }) {
  const entries = [...(state.chronicle ?? [])].reverse();
  const [tab, setTab] = useState<"story" | "graphs" | "gazette">("story");
  const h = state.history ?? [];
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Chronicle</h2>
          <p className="text-xs text-stone-400">The story of the town, as the scribes wrote it</p>
        </div>
        <button onClick={onClose} className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      <div className="mt-3 flex gap-1 rounded-xl tile p-1 text-sm">
        {([["story", "📖 Story"], ["graphs", "📈 Graphs"], ["gazette", "📰 Gazette"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k}
            className={`flex-1 rounded-lg py-1 ${tab === k ? "bg-amber-300/25 text-amber-100" : "text-stone-300 hover:bg-veil/10"}`}><Rich>{l}</Rich></button>
        ))}
      </div>
      {tab === "graphs" && (h.length < 2
        ? <p className="mt-3 text-sm text-stone-400">The scribes count the town once a season. The graphs fill in as the seasons turn{h.length ? ` (first count: ${seasonLabel(h[0].season)})` : ""}.</p>
        : <div className="mt-3 space-y-2">
            <HistoryChart samples={h} pick={(x) => x.pop} label="Population" />
            <HistoryChart samples={h} pick={(x) => x.coins} label="Coins" />
            <HistoryChart samples={h} pick={(x) => x.buildings} label="Buildings" />
            <HistoryChart samples={h} pick={(x) => x.rep} label="Reputation" />
            <HistoryChart samples={h} pick={(x) => x.mood} label="Mood" format={(v) => `${v}`} />
          </div>)}
      {tab === "gazette" && <GazetteView state={state} />}
      {tab === "story" && entries.length === 0 && <p className="mt-3 text-sm text-stone-400">Nothing worth writing down yet. Fires, floods, fairs, studies, strikes and visitors will all find their way in here.</p>}
      {tab === "story" && <ol className="mt-3 space-y-2">
        {entries.map((e, i) => (
          <li key={i} className="border-l-2 border-amber-300/30 pl-3">
            <p className="text-[11px] uppercase tracking-wider text-amber-200/70">{e.when}</p>
            <p className="text-sm text-stone-200">{e.text}</p>
          </li>
        ))}
      </ol>}
    </aside>
  );
}

/** Bridges: the three neighbouring towns, their bridges and trade routes. */
export function BridgesPanel({ state, analysis, now, onAsk, onBuild, onRoute, onSend, onClose, onQuest, onSellFine, onDiplo, onMaterials }: {
  state: GameState; analysis: Analysis; now: number; onMaterials: (good: MerchantGood) => void; onQuest: (townId: number) => void; onSellFine: () => void;
  onDiplo: (kind: "ally" | "rival" | "contest" | "peace", townId: number) => void;
  onAsk: () => void; onBuild: (id: number) => void; onRoute: (id: number, volume: number) => void;
  onSend: (market: number, good: Resource, amount: number, guarded: boolean, escort?: { force: Force; tactic: Tactic }) => void; onClose: () => void;
}) {
  const hasPost = state.buildings.some((b) => b.type === "tradepost" && b.level >= 1);
  const running = tradeOpen(state, analysis);
  const live = new Set(activeRoutes(state, analysis).map((r) => r.nb.id));
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Trade</h2>
          <p className="text-xs text-stone-400">Pay for a bridge to a town below, then send loads every hour and get paid in kind, 15% over the odds</p>
        </div>
        <button onClick={onClose} className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      {!hasPost && <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">Build a <b>Trading Post</b> (Production tab, Town Hall 3) to open the road to these towns.</p>}
      {hasPost && !running && <p className="mt-3 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">The Trading Post has nobody working there (or it is on fire, flooded or on strike): no route runs until it is staffed.</p>}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-amber-200/10 p-3 text-sm ring-1 ring-amber-200/20">
        <span className="text-stone-200"><span className="text-amber-200">✦</span> {fmt(Math.floor(state.resources.fine))} fine goods <span className="text-xs text-stone-400">· {FINE_VALUE} coins each</span></span>
        <button disabled={state.resources.fine < 1} onClick={onSellFine}
          className="rounded-lg bg-amber-400/25 px-3 py-1.5 text-xs font-semibold text-amber-50 hover:bg-amber-400/35 disabled:opacity-40">Sell to the city</button>
      </div>
      {hasPost && <Merchant state={state} analysis={analysis} now={now} onBuy={onMaterials} />}
      {!state.challenge && <button onClick={onAsk} className="mt-3 min-h-10 w-full rounded-xl btn-plain px-2 py-1.5 text-sm"><Rich>🛒 Ask a town for goods</Rich></button>}
      <ul className="mt-3 space-y-3">
        {neighbourTowns(state.seed).map((nb) => {
          const open = state.bridges?.open.includes(nb.id) ?? false;
          const v = state.bridges?.volume[nb.id] ?? 0;
          const { out, back } = routeRates(nb);
          const quest = questsOf(state, analysis.townhallLevel).find((q) => q.town.id === nb.id);
          const friends = friendshipOf(state, nb.id), cart = cartFrom(state, nb.id);
          return (
            <li key={nb.id} className="rounded-xl tile p-3 ring-1 ring-veil/10">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-lg text-amber-100">{nb.name}</span>
                {open && <span className={`text-xs ${live.has(nb.id) ? "text-emerald-300" : "text-stone-400"}`}>{live.has(nb.id) ? "trading" : v ? "waiting" : "route closed"}</span>}
              </div>
              <p className="text-xs text-stone-400">{nb.blurb}{friends > 0 && <> · <span className="text-rose-200">{"♥".repeat(Math.min(friends, MAX_FRIENDSHIP))}</span> friendship (+{Math.round(friends * FRIEND_ROUTE_BONUS * 100)}% on the route)</>}</p>
              <p className="mt-1 flex flex-wrap items-center gap-1 text-sm text-stone-200">
                Wants <ResIcon r={nb.wants} /> {RESOURCE_META[nb.wants].label}, pays in <ResIcon r={nb.sells} /> {RESOURCE_META[nb.sells].label}
              </p>
              {cart && <p className="mt-1 flex items-center gap-1 text-xs text-emerald-300"><ResIcon r={cart.good} size={16} />{fmt(cart.amount)} {RESOURCE_META[cart.good].label.toLowerCase()} on its way to you, here in {fmtTime((cart.due - now) / 1000)}</p>}
              {quest && (
                <div className="mt-2 rounded-lg bg-amber-300/10 px-2.5 py-2 text-xs ring-1 ring-amber-200/20">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-100"><Rich>📜 Request</Rich></span>
                    <span className="tabular-nums text-stone-400">{fmtTime(Math.max(0, quest.until - now) / 1000)} left</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-stone-300">
                    Send <Cost cost={{ [quest.good]: quest.amount }} have={state.resources} /> for <Cost cost={quest.reward} have={PLENTY} /> and +1 reputation
                  </div>
                  <button disabled={state.resources[quest.good] < quest.amount} onClick={() => onQuest(nb.id)}
                    className="mt-1.5 w-full rounded-lg bg-amber-400/25 py-1.5 font-semibold text-amber-50 hover:bg-amber-400/35 disabled:opacity-40">Deliver</button>
                </div>
              )}
              <Diplomacy state={state} analysis={analysis} now={now} id={nb.id} name={nb.name} friends={friends} onDiplo={onDiplo} />
              <p className="text-xs text-stone-400">Each load: {out} {RESOURCE_META[nb.wants].label.toLowerCase()} → {fmt(back)} {RESOURCE_META[nb.sells].label.toLowerCase()} an hour</p>
              {!open ? (
                <button disabled={!hasPost || !canAfford(state.resources, nb.cost)} onClick={() => onBuild(nb.id)}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl btn-gold py-2 text-sm font-medium text-amber-100 disabled:opacity-40">
                  <Rich>🌉 Build the bridge </Rich><Cost cost={nb.cost} have={state.resources} />
                </button>
              ) : (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <span className="text-stone-300">Loads an hour</span>
                  {Array.from({ length: MAX_VOLUME + 1 }, (_, i) => (
                    <button key={i} onClick={() => onRoute(nb.id, i)} aria-pressed={v === i}
                      className={`h-8 w-8 rounded-lg tabular-nums ${v === i ? "chosen" : "tile text-stone-300 hover:bg-veil/10"}`}>{i}</button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <CaravanMarkets state={state} analysis={analysis} now={now} onSend={onSend} />
      <p className="mt-3 text-xs text-stone-500">These three towns are run by the game. Other players&apos; towns are under Friends.</p>
    </aside>
  );
}

/** The builders' merchant: building goods for coins, dearer with each lot. */
function Merchant({ state, analysis, now, onBuy }: { state: GameState; analysis: Analysis; now: number; onBuy: (good: MerchantGood) => void }) {
  const goods = (Object.keys(MERCHANT_GOODS) as MerchantGood[]).filter((g) => analysis.townhallLevel >= MERCHANT_GOODS[g]);
  return (
    <section className="mt-3 rounded-xl tile p-3 ring-1 ring-veil/10">
      <h3 className="font-display text-lg text-amber-100">Builders&apos; merchant</h3>
      <p className="text-xs text-stone-400">Building goods for coins. Each lot of the same good costs more; prices settle in {fmtTime((nextPriceChange(state, now) - now) / 1000)}.</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {goods.map((g) => {
          const lot = merchantLot(state, analysis.townhallLevel, g, now), why = merchantBlocker(state, analysis, g, now);
          return (
            <button key={g} disabled={!!why} title={why ?? undefined} onClick={() => onBuy(g)} aria-label={`Buy ${lot.amount} ${RESOURCE_META[g].label.toLowerCase()} for ${lot.coins} coins`}
              className="rounded-lg bg-amber-400/20 px-2 py-2 text-xs tabular-nums text-amber-50 hover:bg-amber-400/30 disabled:bg-veil/5 disabled:text-stone-400">
              <span className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1"><ResIcon r={g} size={18} />{fmt(lot.amount)}</span>
                <span className="flex items-center gap-1"><ResIcon r="coins" size={16} />{fmt(lot.coins)}</span>
              </span>
              {why && <span className="mt-0.5 block text-left text-[11px]">{why}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Alliance or rivalry with one neighbour (game/diplomacy.ts). */
function Diplomacy({ state, analysis, now, id, name, friends, onDiplo }: {
  state: GameState; analysis: Analysis; now: number; id: number; name: string; friends: number;
  onDiplo: (kind: "ally" | "rival" | "contest" | "peace", townId: number) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const th = analysis.townhallLevel, r = rivalOf(state, id);
  const btn = "rounded-lg px-2.5 py-1 text-xs font-semibold disabled:opacity-40";
  if (isAlly(state, id)) return (
    <p className="mt-2 rounded-lg bg-emerald-400/10 px-2.5 py-1.5 text-xs text-emerald-200 ring-1 ring-emerald-300/20"><Rich>🤝 Allies · they send </Rich>{ALLY_DEFENCE * th} men against raids and camps (all allies: {allyDefence(state)}). Keep friendship at 4 or more.</p>
  );
  if (r) {
    const theirs = rivalScore(r, now), wait = r.contestAt ? r.contestAt + CONTEST_MS - now : 0;
    return (
      <div className="mt-2 rounded-lg bg-rose-500/10 px-2.5 py-2 text-xs ring-1 ring-rose-300/20">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-rose-100"><Rich>⚔️ Rivals </Rich>{r.wins || r.losses ? <span className="font-normal text-stone-400">· won {r.wins ?? 0}, lost {r.losses ?? 0}</span> : null}</span>
          <button onClick={() => onDiplo("peace", id)} disabled={state.resources.coins < peaceCost(state).coins} className={`${btn} btn-plain text-stone-200`}>Make peace ({peaceCost(state).coins}<Rich> 🪙)</Rich></button>
        </div>
        <p className="mt-1 text-stone-300">They claim {theirs} people; you have {analysis.residents}. No trade runs while you are rivals.</p>
        <button onClick={() => onDiplo("contest", id)} disabled={wait > 0}
          className={`${btn} mt-1.5 w-full ${analysis.residents > theirs ? "btn-main" : "bg-rose-400/80 text-slate-950 hover:bg-rose-300"}`}>
          {wait > 0 ? `Next contest in ${fmtTime(wait / 1000)}` : analysis.residents > theirs ? "Hold the day's contest (you would win)" : "Hold the day's contest (you would lose)"}
        </button>
      </div>
    );
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
      <button onClick={() => onDiplo("ally", id)} disabled={friends < ALLY_AT || state.resources.coins < allyCost(state).coins}
        title={friends < ALLY_AT ? `Needs ${ALLY_AT} friendship` : undefined}
        className={`${btn} bg-emerald-400/20 text-emerald-100 hover:bg-emerald-400/30`}><Rich>🤝 Alliance (</Rich>{allyCost(state).coins}<Rich> 🪙</Rich>{friends < ALLY_AT ? `, needs ♥${ALLY_AT}` : ""})</button>
      {confirm ? (
        <>
          <button onClick={() => { setConfirm(false); onDiplo("rival", id); }} className={`${btn} btn-main`}>Yes, stop trade with {name}</button>
          <button onClick={() => setConfirm(false)} className={`${btn} bg-veil/10 text-stone-200`}>No</button>
        </>
      ) : (
        <button onClick={() => setConfirm(true)} className={`${btn} bg-rose-400/15 text-rose-100 hover:bg-rose-400/25`}><Rich>⚔️ Declare rivalry</Rich></button>
      )}
    </div>
  );
}

/** Honours: the town's title and its achievements. */
export function HonoursPanel({ state, analysis, now, onClose, onClaimWeekly }: { state: GameState; analysis: Analysis; now: number; onClose: () => void; onClaimWeekly: (m: Metric) => void }) {
  const t = state.title ?? 0, next = TITLES[t + 1];
  const got = new Set(state.achievements ?? []);
  const weekly = weeklyChallenges(state, now), reward = weeklyReward(state);
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Honours</h2>
          <p className="text-xs text-stone-400">{got.size} of {ACHIEVEMENTS.length} achievements · each adds 1 reputation</p>
        </div>
        <button onClick={onClose} className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      <div className="mt-3 rounded-xl bg-amber-300/10 p-3 text-sm">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm" style={{ background: TITLES[t].flag }} />
          <span className="font-display text-lg text-amber-100">{TITLES[t].name}</span>
        </div>
        {next ? (
          <>
            <p className="mt-1 text-xs text-stone-300">Next: <b>{next.name}</b> at {next.residents} residents, with a purse of {next.purse.toLocaleString("en")} coins.</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-200" style={{ width: `${Math.min(100, (analysis.residents / next.residents) * 100)}%` }} />
            </div>
            <p className="mt-1 text-right text-xs tabular-nums text-stone-400">{analysis.residents} / {next.residents}</p>
          </>
        ) : <p className="mt-1 text-xs text-stone-300">The greatest title of all.</p>}
      </div>
      <div className="mt-3 rounded-xl bg-sky-400/10 p-3 text-sm">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-lg text-sky-100">This week</h3>
          <span className="text-xs tabular-nums text-stone-400">new ones in {(() => { const h = Math.max(0, weekEndsAt(now) - now) / 3_600_000; return h >= 24 ? `${Math.floor(h / 24)}d ${Math.floor(h % 24)}h` : fmtTime(h * 3600); })()}</span>
        </div>
        <p className="text-xs text-stone-400">Each pays {reward.coins.toLocaleString("en")} coins and {reward.reputation} reputation.</p>
        <ul className="mt-2 grid gap-1.5">
          {weekly.map((c) => (
            <li key={c.id} className="rounded-lg bg-black/20 p-2">
              <div className="flex items-center justify-between gap-2">
                <span><Rich>{c.icon}</Rich> {c.text}</span>
                {c.claimed ? <span className="text-xs text-emerald-300">✓ Claimed</span>
                  : c.done ? <button onClick={() => onClaimWeekly(c.id)} className="rounded-md bg-sky-400/30 px-2 py-0.5 text-xs font-semibold text-sky-50 hover:bg-sky-400/40">Claim</button>
                  : <span className="text-xs tabular-nums text-stone-400">{c.progress} / {c.target}</span>}
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
                <div className="h-full rounded-full bg-amber-300" style={{ width: `${(c.progress / c.target) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <ul className="mt-3 grid gap-1.5">
        {ACHIEVEMENTS.map((a) => (
          <li key={a.id} className={`flex items-center gap-3 rounded-xl p-2 text-sm ${got.has(a.id) ? "bg-emerald-500/10" : "tile opacity-60"}`}>
            <span className={`text-xl ${got.has(a.id) ? "" : "grayscale"}`}><Rich>{a.icon}</Rich></span>
            <span className="flex-1">
              <span className={got.has(a.id) ? "text-emerald-100" : "text-stone-200"}>{a.name}</span>
              <span className="block text-xs text-stone-400">{a.text}</span>
            </span>
            {got.has(a.id) && <span className="text-emerald-300">✓</span>}
          </li>
        ))}
      </ul>
    </aside>
  );
}

/** Distant markets: send a caravan of one good at today's price, and see the ones on the road. */
function CaravanMarkets({ state, analysis, now, onSend }: {
  state: GameState; analysis: Analysis; now: number;
  onSend: (market: number, good: Resource, amount: number, guarded: boolean, escort?: { force: Force; tactic: Tactic }) => void;
}) {
  const [pick, setPick] = useState<Record<number, Resource>>({});
  const [amount, setAmount] = useState<Record<number, number>>({});
  const [guard, setGuard] = useState<Record<number, "none" | "guards" | "army">>({});
  const load = caravanLoad(analysis);
  const out = state.caravans ?? [];
  return (
    <section className="mt-4 border-t border-veil/10 pt-3">
      <h3 className="font-display text-xl text-amber-100">Distant markets</h3>
      <p className="text-xs text-stone-400">
        Send a caravan of up to {load.toLocaleString("en")} goods. Prices change in {fmtTime((nextPriceChange(state, now) - now) / 1000)}; the price is fixed when it leaves. {out.length}/{maxCaravans(state)} on the road.
      </p>
      {out.length > 0 && (
        <ul className="mt-2 space-y-1">
          {out.map((c) => {
            const m = MARKETS.find((x) => x.id === c.market)!;
            return (
              <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg bg-amber-300/10 px-2 py-1 text-xs">
                <span className="flex items-center gap-1"><Rich>{m.icon}</Rich> {m.name}: {c.amount} <ResIcon r={c.good} /><Rich>{c.escort ? " ⚔️" : c.guarded ? " 🛡️" : ""}</Rich></span>
                <span className="tabular-nums text-amber-100">{fmt(c.coins)}<Rich> 🪙 in </Rich>{fmtTime(Math.max(0, c.returns - now) / 1000)}</span>
              </li>
            );
          })}
        </ul>
      )}
      <ul className="mt-2 space-y-3">
        {MARKETS.map((m) => {
          const locked = analysis.townhallLevel < m.unlockAt;
          const good = pick[m.id] ?? m.buys[0];
          const want = Math.min(amount[m.id] ?? load, load);
          const n = Math.max(0, Math.min(want, Math.floor(state.resources[good])));
          const coins = Math.round(marketPrice(state, m, good, now) * n);
          const soldiers = sizeOf(readyForce(state)) > 0, how = guard[m.id] === "army" && !soldiers ? "none" : guard[m.id] ?? "none", guarded = how === "guards";
          const why = caravanBlocker(state, analysis, m, good, n) ?? (guarded && state.resources.coins < guardCost(coins) ? "Not enough coins for guards" : null);
          return (
            <li key={m.id} className={`rounded-xl tile p-3 ring-1 ring-veil/10 ${locked ? "opacity-50" : ""}`}>
              <div className="flex items-baseline justify-between">
                <span className="font-display text-lg text-amber-100"><Rich>{m.icon}</Rich> {m.name}</span>
                <span className="text-xs text-stone-400">{fmtTime(tripTime(m, analysis.horses) / 1000)} there and back<Rich>{analysis.horses > 0 ? " 🐎" : ""}</Rich></span>
              </div>
              <p className="text-xs text-stone-400">{m.blurb}{m.risk ? ` · robbers ${Math.round(m.risk * 100)}%` : " · a safe road"}{m.reputation ? ` · +${m.reputation} reputation` : ""}</p>
              {locked ? <p className="mt-1 text-xs text-stone-300">Reached from Town Hall level {m.unlockAt}.</p> : (
                <>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.buys.map((g) => (
                      <button key={g} onClick={() => setPick({ ...pick, [m.id]: g })} aria-pressed={good === g}
                        title={`${RESOURCE_META[g].label}: ${marketPrice(state, m, g, now).toFixed(1)} coins each`}
                        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs tabular-nums ${good === g ? "chosen" : "tile text-stone-300 hover:bg-veil/10"}`}>
                        <ResIcon r={g} /> {marketPrice(state, m, g, now).toFixed(1)}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    <input type="range" min={0} max={load} step={10} value={want} aria-label="Goods to send"
                      onChange={(e) => setAmount({ ...amount, [m.id]: Number(e.target.value) })} className="flex-1 accent-amber-300" />
                    <span className="w-24 text-right tabular-nums text-stone-200">{n.toLocaleString("en")} <ResIcon r={good} /></span>
                  </div>
                  {m.risk > 0 && (
                    <div className="mt-2 space-y-1.5">
                      <div className={`grid gap-1.5 ${soldiers ? "grid-cols-3" : "grid-cols-2"}`}>
                        {(["none", "guards", ...(soldiers ? ["army"] as const : [])] as const).map((g) => (
                          <button key={g} onClick={() => setGuard({ ...guard, [m.id]: g })} aria-pressed={how === g} className={`rounded-lg px-1.5 py-1.5 text-xs font-medium ${how === g ? "chosen" : "btn-plain text-stone-200"}`}>
                            <Rich>{g === "none" ? "No guard" : g === "guards" ? "🛡️ Hire" : "⚔️ Soldiers"}</Rich>
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-stone-400">{how === "none" ? `Robbers take half, ${Math.round(m.risk * 100)}% of the time.` : how === "guards" ? `${fmt(guardCost(coins))} coins, and no robbers.` : `They go looking for robbers and find them half the time. A win pays ${BOUNTY} coins a robber; a loss costs half the takings.`}</p>
                      {how === "army" && <Planner state={state} foe={{ strength: mostRobbers(m.id), force: { spear: 1, bow: 1, horse: 1 }, tactic: "hold" }} known={false} most={mostRobbers(m.id)} go={`🐪 Send for ${fmt(coins)} coins`}
                        stop={(send) => why ?? (n < 1 ? "Nothing to load" : sendBlocker(state, send))} onGo={(force, tactic) => onSend(m.id, good, n, false, { force, tactic })} />}
                    </div>
                  )}
                  {how !== "army" && <button disabled={!!why || n < 1} onClick={() => onSend(m.id, good, n, guarded)} title={why ?? undefined}
                    className="mt-2 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100 disabled:opacity-40">
                    <Rich>🐪 Send for </Rich>{fmt(coins)} coins
                  </button>}
                  {how !== "army" && why && n >= 1 && <p className="mt-1 text-[11px] text-rose-200">{why}</p>}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The advisor (advisor.ts): the most pressing problem, with a button to the fix. */
export function AdvisorCard({ advice, onFix }: { advice: Advice[]; onFix: (f: AdviceFix) => void }) {
  const [open, setOpen] = useState(useContext(Unfolded));
  const top = advice.filter((a) => a.level >= 2);
  if (!advice.length) return null;
  const shown = open ? advice.slice(0, 6) : top.slice(0, 1);
  const tone = (l: number) => (l === 3 ? "text-rose-200" : l === 2 ? "text-amber-100" : "text-stone-300");
  return (
    <div className={`pointer-events-auto w-full rounded-xl border px-3 py-2 shadow-xl backdrop-blur-md sm:w-72 ${top[0]?.level === 3 ? "border-rose-400/50 bg-rose-950/85" : top.length ? "border-amber-300/40 bg-slate-950/85" : "border-veil/10 bg-slate-950/70"}`}>
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between text-left">
        <span className="text-xs font-semibold text-stone-100"><Mark e="🧭" /> Advisor</span>
        <span className="text-[11px] text-stone-400">{top.length ? (advice.length > 1 ? `${advice.length} things ${open ? "▾" : "▸"}` : "") : `${advice.length} ${advice.length === 1 ? "tip" : "tips"} ${open ? "▾" : "▸"}`}</span>
      </button>
      <ul className="mt-1 space-y-1">
        {shown.map((a, i) => (
          <li key={i} className="flex items-center justify-between gap-2 text-xs">
            <span className={tone(a.level)}><Mark e={a.icon} size={15} /> {a.text}</span>
            {a.fix && <button onClick={() => onFix(a.fix!)} className="shrink-0 rounded-lg btn-plain px-2 py-0.5 text-[11px] text-stone-100">{a.fixLabel ?? "Fix"}</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A villager with something to ask (townsfolk.ts). */
export function FolkCard({ state, now, onHelp, onShow }: { state: GameState; now: number; onHelp: (id: FolkId) => void; onShow: (show: GoalShow) => void }) {
  const id = folkWaiting(state, now)[0];
  if (!id) return null;
  const f = FOLK[id], step = folkStep(state, id)!, why = folkBlocker(state, id, now);
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-violet-300/40 bg-violet-950/85 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e={f.icon} /> {f.name} <span className="font-normal text-stone-400">· {f.role}</span></div>
      <p className="mt-1 text-xs italic text-stone-200">&ldquo;{step.says}&rdquo;</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-stone-300">
        {step.wants && <span className="flex items-center gap-1">Wants <Cost cost={step.wants} have={state.resources} /></span>}
        {step.needs && <span>Needs: {step.needs[0]}</span>}
        {step.needs && !step.needs[1](state) && <button onClick={() => onShow(step.needs![2])} className="rounded-lg btn-gold px-2 py-0.5 text-sky-100 ">Show me</button>}
        <span className="flex items-center gap-1 text-stone-400">Gives <Cost cost={step.reward} have={PLENTY} /></span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="text-[10px] text-stone-500">Step {(state.folk?.[id]?.step ?? 0) + 1} of {f.steps.length} · then: {f.perk.text.split(": ")[1]}</span>
        <button disabled={!!why} title={why ?? ""} onClick={() => onHelp(id)} className="shrink-0 rounded-lg btn-main px-2.5 py-1 text-xs font-semibold">Help</button>
      </div>
    </div>
  );
}

/** Expeditions (expeditions.ts): send a party out, then hear them out. */
export function ExpeditionCard({ state, analysis, now, always, onSend, onReturn }: {
  /** In a panel of its own: never folded. */
  always?: boolean;
  state: GameState; analysis: Analysis; now: number; onSend: (k: ExpeditionKind) => void; onReturn: () => void;
}) {
  const [unfolded, setOpen] = useState(useContext(Unfolded)), open = always || unfolded;
  if (analysis.townhallLevel < EXPEDITION_TOWNHALL) return always ? <p className="mt-3 rounded-xl tile p-3 text-sm text-stone-300">Parties set out from Town Hall level {EXPEDITION_TOWNHALL}.</p> : null;
  const e = state.expedition;
  const frag = state.fragments ?? 0;
  if (e && now >= e.back) {
    return (
      <div className="pointer-events-auto w-full rounded-xl border border-teal-300/50 bg-teal-950/85 px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
        <div className="text-sm font-semibold text-stone-100"><Mark e={EXPEDITIONS[e.kind].icon} /> The {EXPEDITIONS[e.kind].name.toLowerCase()} is back!</div>
        <button onClick={onReturn} className="mt-1.5 w-full rounded-lg btn-main py-1 text-xs font-semibold">Hear what they found</button>
      </div>
    );
  }
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <button hidden={always && !e} disabled={always} onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between text-left">
        <span className="text-xs font-semibold text-stone-100"><Mark e="🗺️" /> {always ? "The party" : "Expeditions"}</span>
        <span className="text-[11px] text-stone-400">{e ? `back in ${fmtTime((e.back - now) / 1000)}` : frag ? `ruin ${frag}/${FRAGMENTS_FOR_RUIN} ${open ? "▾" : "▸"}` : open ? "▾" : "▸"}</span>
      </button>
      {open && !e && (
        <div className="mt-1.5 space-y-1.5">
          {(Object.keys(EXPEDITIONS) as ExpeditionKind[]).map((k) => {
            const x = EXPEDITIONS[k], why = expeditionBlocker(state, k);
            return (
              <div key={k} className="rounded-lg tile px-2 py-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-stone-100"><Rich>{x.icon}</Rich> {x.name}</span>
                  <button disabled={!!why} title={why ?? ""} onClick={() => onSend(k)} className="rounded-md btn-main px-2 py-0.5 text-[11px] font-semibold">Send</button>
                </div>
                <p className="mt-0.5 text-[11px] text-stone-400">{x.blurb}</p>
                <div className="mt-0.5"><Cost cost={x.cost} have={state.resources} /></div>
              </div>
            );
          })}
          <p className="text-[10px] text-stone-500">Carved stones: {frag}/{FRAGMENTS_FOR_RUIN}. The last one leads to a lost ruin.{state.ruins ? ` Ruins found: ${state.ruins}.` : ""}</p>
        </div>
      )}
    </div>
  );
}

/** The book of laws: permanent choices, one every two hours (see game/laws.ts). */
export function LawsPanel({ state, now, onClose, onPass }: { state: GameState; now: number; onClose: () => void; onPass: (id: LawId) => void }) {
  const passed = lawsOf(state);
  const wait = nextLawAt(state) - now;
  const [asking, setAsking] = useState<LawId | null>(null);
  const effect = (id: LawId) => {
    const l = LAWS[id], bits: string[] = [];
    if (l.mood) bits.push(`${l.mood > 0 ? "+" : ""}${l.mood} mood`);
    return bits.join(" · ");
  };
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Laws</h2>
          <p className="text-xs text-stone-400">A law, once passed, stands for good. {wait > 0 ? `The council can pass another in ${fmtTime(wait / 1000)}.` : "The council is ready."}</p>
        </div>
        <button onClick={onClose} className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      <div className="mt-3 space-y-2">
        {LAW_IDS.map((id) => {
          const l = LAWS[id], on = passed.includes(id), why = on ? null : lawBlocker(state, id, now);
          const barred = !on && !!l.excludes && passed.includes(l.excludes);
          return (
            <div key={id} className={`rounded-xl p-3 text-sm ${on ? "bg-emerald-400/10 ring-1 ring-emerald-300/30" : barred ? "tile opacity-50" : "tile"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-stone-100"><Rich>{l.icon}</Rich> {l.name}</span>
                <span className={`text-xs tabular-nums ${l.mood > 0 ? "text-emerald-300" : "text-rose-300"}`}>{effect(id)}</span>
              </div>
              <p className="mt-1 text-xs text-stone-300">{l.text}</p>
              {l.excludes && !on && <p className="mt-1 text-[11px] text-stone-500">Cannot stand beside {LAWS[l.excludes].name.toLowerCase()}.</p>}
              {on ? <p className="mt-1 text-xs text-emerald-300">✓ The law of the town</p>
                : asking === id ? (
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => { onPass(id); setAsking(null); }} className="flex-1 rounded-lg bg-amber-400/30 py-1.5 text-xs font-semibold text-amber-50 hover:bg-amber-400/40">Pass it for good</button>
                    <button onClick={() => setAsking(null)} className="rounded-lg btn-plain px-3 py-1.5 text-xs">Not yet</button>
                  </div>
                ) : (
                  <button disabled={!!why} onClick={() => setAsking(id)} title={why ?? undefined}
                    className="mt-2 w-full rounded-lg btn-plain py-1.5 text-xs disabled:cursor-not-allowed disabled:text-stone-500">{why ?? "Put it to the council"}</button>
                )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

/** The council: three seats filled from the townsfolk (see game/council.ts). */
export function CouncilPanel({ state, analysis, now, onClose, onAppoint, onBack }: {
  state: GameState; analysis: Analysis; now: number; onClose: () => void; onAppoint: (seat: Seat, who: Councillor | null) => void; onBack: (f: Faction) => void;
}) {
  const th = state.buildings.find((b) => b.type === "townhall")?.level ?? 1;
  const who = eligible(state);
  const wage = councilWage(state);
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Council</h2>
          <p className="text-xs text-stone-400">
            {th < COUNCIL_TOWNHALL ? `The council sits from Town Hall ${COUNCIL_TOWNHALL}.`
              : `Each councillor is paid ${COUNCIL_WAGE * th} coins an hour.${wage ? ` The council costs ${wage} an hour.` : ""}`}
          </p>
        </div>
        <button onClick={onClose} className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      <div className="mt-3 space-y-2">
        {SEAT_IDS.map((seat) => {
          const sitting = state.council?.[seat];
          return (
            <div key={seat} className="rounded-xl tile p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-100"><Rich>{SEATS[seat].icon}</Rich> {SEATS[seat].name}</span>
                {sitting && <span className="text-xs text-emerald-300">{SEATS[seat].text(skillOf(state, sitting, seat), th)}</span>}
              </div>
              {sitting && (() => {
                const r = rankOf(state, sitting), left = hoursToNextRank(state, sitting);
                return (
                  <div className="mt-1 text-[11px] text-stone-400">
                    {r ? <span className="text-amber-200">{"★".repeat(r)} {RANKS[r].name}</span> : "New to the council"}
                    {" · "}{Math.floor(servedHours(state, sitting))} h served{left !== null ? ` · ${RANKS[r + 1].name} in ${Math.ceil(left)} h` : ""}
                  </div>
                );
              })()}
              <select disabled={th < COUNCIL_TOWNHALL} value={sitting ?? ""} aria-label={`${SEATS[seat].name} seat`}
                onChange={(e) => onAppoint(seat, (e.target.value || null) as Councillor | null)}
                className="mt-2 w-full rounded-lg bg-veil/10 px-2 py-1.5 text-sm text-stone-100 disabled:opacity-50">
                <option value="">— empty —</option>
                {who.map((c) => (
                  <option key={c} value={c}>
                    <Rich>{councillorIcon(c)}</Rich> {councillorName(c)}{rankOf(state, c) ? ` ${"★".repeat(rankOf(state, c))}` : ""} · {SEATS[seat].text(skillOf(state, c, seat), th)}{Object.entries(state.council ?? {}).some(([x, v]) => v === c && x !== seat) ? " (moves seats)" : ""}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] text-stone-400">Help the townsfolk and they will take a seat too: each is better at some work than others. Councillors grow with service: Seasoned after {RANKS[1].hours} hours in a seat, Veteran after {RANKS[2].hours}, Legendary after {RANKS[3].hours}, each +1 skill in every seat.</p>
      <FactionsView state={state} analysis={analysis} now={now} th={th} onBack={onBack} />
    </aside>
  );
}

/** The factions, their favour and wants, this year's mayor, and backing one for the next vote (factions.ts). */
function FactionsView({ state, analysis, now, th, onBack }: { state: GameState; analysis: Analysis; now: number; th: number; onBack: (f: Faction) => void }) {
  const fav = factionFavour(state, analysis, now);
  const lead = frontRunner(state, analysis, now);
  const season = seasonAt(state, now);
  const toVote = Math.max(0, season.startsAt + (4 - season.index) * (season.endsAt - season.startsAt) - now);
  const mayor = state.mayor;
  return (
    <div className="mt-4">
      <h3 className="text-sm sect"><Rich>🗳️ Factions and the mayor</Rich></h3>
      <p className="mt-0.5 text-[11px] text-stone-400">
        {th < COUNCIL_TOWNHALL ? `Elections start at Town Hall ${COUNCIL_TOWNHALL}.`
          : <>Next vote when the year turns, in {fmtTime(Math.ceil(toVote / 1000))}. {mayor ? <>Mayor: <b className="text-amber-100"><Rich>{FACTIONS[mayor.faction].icon}</Rich> {FACTIONS[mayor.faction].name}</b> ({FACTIONS[mayor.faction].mayor}).</> : "No mayor yet."}</>}
      </p>
      <div className="mt-2 space-y-2">
        {FACTION_IDS.map((f) => {
          const why = backBlocker(state, f, now);
          return (
            <div key={f} className="rounded-xl tile p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-stone-100"><Rich>{FACTIONS[f].icon}</Rich> {FACTIONS[f].name}{f === lead && th >= COUNCIL_TOWNHALL && <span className="ml-1 text-[10px] font-normal text-emerald-300">leading</span>}</span>
                <span className="tabular-nums text-stone-300">{fav[f].favour}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-veil/10"><div className="h-full rounded-full bg-amber-300" style={{ width: `${fav[f].favour}%` }} /></div>
              <p className="mt-1 text-stone-400">Wants: {fav[f].wants}. Their mayor: {FACTIONS[f].mayor}.</p>
              {th >= COUNCIL_TOWNHALL && (
                <button disabled={!!why} title={why ?? undefined} onClick={() => onBack(f)}
                  className="mt-1.5 rounded-lg btn-gold px-2 py-0.5 text-[11px] text-sky-100  disabled:bg-veil/5 disabled:text-stone-500">
                  {state.backing?.faction === f ? "✓ Backed this year" : `Back them: ${backingCost(th)} coins, +${BACKING_FAVOUR} favour`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The smuggler's night market (smugglers.ts): after dark, three cheap lots and the odds of the watch. Starts folded. */
export function NightMarketCard({ state, now, onBuy }: { state: GameState; now: number; onBuy: (i: number) => void }) {
  const [open, setOpen] = useState(useContext(Unfolded));
  const th = state.buildings.find((b) => b.type === "townhall")?.level ?? 1;
  if (th < SMUGGLER_TOWNHALL || !isNight(now)) return null;
  const lots = nightLots(state, now), done = dealsTonight(state, now), odds = Math.round(catchChance(state, now) * 100);
  const closes = nightEdge(now).at;
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-indigo-300/30 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-left">
        <span className="text-sm font-semibold text-indigo-100"><Mark e="🌙" /> The smuggler&apos;s night market</span>
        <span className="text-[11px] tabular-nums text-stone-400">{open ? "▾" : `${3 - done.length} lot${3 - done.length === 1 ? "" : "s"} ▸`}</span>
      </button>
      {open && (
        <>
          <p className="mt-1 text-[11px] text-stone-400">Cheap goods, no questions asked, until dawn ({fmtTime((closes - now) / 1000)}). If the watch catches a deal, the goods are seized and the town&apos;s name suffers (−{CAUGHT_REPUTATION} reputation). Chance of being caught on the next deal: <b className={odds > 25 ? "text-rose-300" : "text-amber-200"}>{odds}%</b>.</p>
          <div className="mt-2 space-y-1.5">
            {lots.map((l, i) => {
              const why = smuggleBlocker(state, i, now);
              return (
                <div key={i} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-stone-200"><ResIcon r={l.res} size={18} /> {l.amount} {RESOURCE_META[l.res].label.toLowerCase()}</span>
                  <button disabled={!!why} title={why ?? undefined} onClick={() => onBuy(i)}
                    className="shrink-0 rounded-lg btn-main px-2.5 py-0.5 font-semibold">
                    {done.includes(i) ? "Bought" : <>Buy · {l.price} coins</>}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </aside>
  );
}

/** The Midwinter festival (18 December to 2 January): a gift a day and a daily feast. Shown only while it runs. */
export function MidwinterCard({ state, now, onGift, onFeast }: { state: GameState; now: number; onGift: () => void; onFeast: () => void }) {
  const [open, setOpen] = useState(true);
  if (!isMidwinter(now)) return null;
  const gift = midwinterGift(state, now), feast = feastOrder(state, now);
  const days = midwinterDaysLeft(now);
  const ready = !!gift || !!feast;
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-emerald-300/40 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-left">
        <span className="text-sm font-semibold text-emerald-100"><Mark e="🎄" /> Midwinter festival</span>
        <span className="text-[11px] tabular-nums text-stone-400">{days} day{days === 1 ? "" : "s"} left <Rich>{open ? "▾" : ready ? "· ✨ ▸" : "▸"}</Rich></span>
      </button>
      {open && (
        <div className="mt-2 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-stone-300"><Rich>{gift ? <><Rich>🎁 Gift </Rich>{gift.n + 1}: <span className="inline-flex flex-wrap items-center gap-1 align-middle"><Cost cost={gift.bag} have={PLENTY} /></span><Rich>{gift.reputation ? ` +${gift.reputation} ⭐` : ""}</Rich></> : `🎁 This gift is open. Another ${nextDayIn(now, state)}.`}</Rich></span>
            {gift && <button onClick={onGift} className="shrink-0 rounded-lg btn-main px-2.5 py-0.5 font-semibold">Open</button>}
          </div>
          {feast ? (
            <div className="rounded-lg tile p-2">
              <div className="text-stone-200"><Rich>🍖 Send to the Midwinter feast</Rich></div>
              <div className="mt-1 flex flex-wrap items-center gap-1"><Cost cost={feast.wants} have={state.resources} /></div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-stone-400">{fmt(feast.coins)} coins, +{FEAST_REPUTATION}<Rich> ⭐ and an hour of festival</Rich></span>
                <button onClick={onFeast} disabled={!canAfford(state.resources, feast.wants)} className="shrink-0 rounded-lg btn-main px-2.5 py-0.5 font-semibold">Send</button>
              </div>
            </div>
          ) : <p className="text-stone-500"><Rich>{`🍖 The feast is sent. Another ${nextDayIn(now, state)}.`}</Rich></p>}
          <p className="text-[10px] text-stone-500">While the festival lasts, the Midwinter Tree can go up in any season.</p>
        </div>
      )}
    </aside>
  );
}

/** The town's story: the open chapter, its stage, and the two endings to choose from (story.ts). */
export function StoryCard({ state, analysis, onStage, onEnding, onShow }: { state: GameState; analysis: Analysis; onStage: () => void; onEnding: (pick: number) => void; onShow: (show: GoalShow) => void }) {
  const [open, setOpen] = useState(true);
  const c = openChapter(state, analysis);
  if (!c) return null;
  const st = storyOf(state), stage = c.stages[st.stage];
  const why = stage ? stageBlocker(state, analysis) : null;
  const steps = stage?.steps?.(state, analysis), next = steps?.find((x) => !x.done);
  const short = stage?.wants ? shortOf(state, stage.wants)[0] : undefined, maker = short && makerOf(state, analysis, short[0]);
  const go = "shrink-0 rounded-lg btn-gold px-2 py-0.5 text-[11px] text-sky-100 ";
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-violet-300/40 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-left">
        <span className="text-sm font-semibold text-violet-100"><Mark e={c.icon} /> {c.title}</span>
        <span className="text-[11px] tabular-nums text-stone-400">{stage ? `${st.stage + 1} of ${c.stages.length}` : "the ending"} <Rich>{open ? "▾" : !why ? "· ✨ ▸" : "▸"}</Rich></span>
      </button>
      {open && (
        <div className="mt-2 space-y-2 text-xs">
          {st.stage === 0 && <p className="italic text-stone-400">{c.intro}</p>}
          {stage ? (
            <>
              <p className="text-stone-300">{stage.text}</p>
              <div className="rounded-lg tile p-2">
                <div className="font-semibold text-stone-100">{stage.task}</div>
                {stage.wants && <div className="mt-1 flex flex-wrap items-center gap-1"><Cost cost={stage.wants} have={state.resources} /></div>}
                {steps && (
                  <ol className="mt-1.5 space-y-1.5">
                    {steps.map((x, i) => (
                      <li key={i} className="flex gap-1.5">
                        <span className={x.done ? "text-emerald-300" : "text-stone-400"}>{x.done ? "✓" : `${i + 1}.`}</span>
                        <div className="min-w-0 flex-1">
                          <span className={x.done ? "text-stone-500 line-through" : x === next ? "text-stone-100" : "text-stone-400"}>{x.text}</span>
                          {x === next && (x.cost || x.show) && (
                            <div className="mt-1 flex items-center justify-between gap-2">
                              {x.cost ? <Cost cost={x.cost} have={state.resources} /> : <span />}
                              {x.show && <button onClick={() => onShow(x.show!)} className={go}>{x.label ?? "Show me"}</button>}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
                {(stage.wants || !why) && (
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className={why ? "text-stone-400" : "text-emerald-300"}>{why ?? (stage.wants ? "Ready to send" : "All done!")}</span>
                    {why && maker ? <button onClick={() => onShow(maker.show)} className={go}>{maker.label}</button>
                      : <button onClick={onStage} disabled={!!why} className="shrink-0 rounded-lg btn-main px-2.5 py-0.5 font-semibold">{stage.wants ? "Send" : "Next part"}</button>}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-stone-300">How does the story end? The choice lasts.</p>
              {c.endings.map((e, i) => (
                <button key={i} onClick={() => onEnding(i)} className="w-full rounded-lg tile p-2 text-left hover:bg-violet-400/20">
                  <div className="font-semibold text-violet-100">{e.label}</div>
                  <div className="text-emerald-300">{e.perkText}</div>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </aside>
  );
}

/** The weekly challenge town's goal, clock and best time (challenge.ts). Shown only in a challenge town. */
export function ChallengeCard({ state, analysis, now, best, onLeave }: { state: GameState; analysis: Analysis; now: number; best: number | null; onLeave: () => void }) {
  const c = state.challenge;
  if (!c) return null;
  const g = CHALLENGE_GOALS[c.goal];
  const [have, want] = challengeProgress(state, analysis);
  const took = challengeTime(state);
  const over = !challengeCurrent(state, now);
  return (
    <aside className="pointer-events-auto w-full rounded-xl border border-sky-300/50 card px-3 py-2 shadow-xl backdrop-blur-md sm:w-72">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-sky-100"><Mark e="🏁" /> Weekly challenge</span>
        <span className="text-[11px] tabular-nums text-stone-400">{over ? "this week is over" : `ends in ${fmtTime((weekEndsAt(now) - now) / 1000)}`}</span>
      </div>
      <div className="mt-1.5 text-xs text-stone-200"><Rich>{g.icon}</Rich> {g.text}</div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-veil/10">
        <div className={`h-full rounded-full ${took !== null ? "bg-emerald-400" : "bg-sky-400"}`} style={{ width: `${Math.round((have / want) * 100)}%` }} />
      </div>
      <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums">
        <span className="text-stone-400">{have.toLocaleString("en")} / {want.toLocaleString("en")}</span>
        <span className={took !== null ? "font-semibold text-emerald-300" : "text-stone-300"}><Rich>{took !== null ? `✅ Done in ${fmtTime(took / 1000)}` : `⏱️ ${fmtTime((now - c.startedAt) / 1000)}`}</Rich></span>
      </div>
      {best !== null && <div className="mt-0.5 text-[11px] text-amber-200"><Rich>🏆 Your best this week: </Rich>{fmtTime(best / 1000)}</div>}
      <button onClick={onLeave} className="mt-2 w-full rounded-lg btn-plain py-1 text-xs text-stone-100"><Rich>🏠 Back to my town</Rich></button>
    </aside>
  );
}
