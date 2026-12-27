// The quest log: everything the town has been asked to do, in one list, each
// with how hard it is, what it pays, its steps ticked off, and where to go for
// the next one. It keeps nothing of its own: it reads the goals, the story,
// the townsfolk, the favours, the neighbours, the jobs, the week and the wager,
// and says which command finishes each (components/questlog.tsx). Pure.

import { BUILDINGS, RESOURCE_META, type Resource, type ResourceBag } from "./config";
import { bountyBack } from "./bounties";
import { FAVOUR_SLOTS, favourCoins, favourMet, favourText } from "./favours";
import { STEWARD, currentGoal, goalMet, showFor, type GoalShow } from "./goals";
import { jobMet, jobProgress, jobReward, jobText, jobsOpen } from "./jobs";
import { questsOf } from "./quests";
import { analyze, type Analysis, type GameState } from "./sim";
import { makerOf, openChapter, storyOf } from "./story";
import { FOLK, folkBlocker, folkStep, folkWaiting, type FolkId } from "./townsfolk";
import { WAGER_REPUTATION, wagerEnds, wagerProgress, wagerText } from "./wager";
import { LORD, LORD_CHAPTERS } from "./warlord";
import { weekEndsAt, weeklyChallenges, weeklyReward, type Metric } from "./weekly";
import { perksToPick } from "./steward";
import { WISH_MOOD, wishCoins, wishGone, wishMet, wishText, wishesOf } from "./wishes";

export type Grade = "Simple" | "Steady" | "Perilous" | "Dire";
export type QuestGroup = "story" | "asked" | "rival" | "work" | "week";
export const QUEST_GROUPS: { id: QuestGroup; name: string }[] = [
  { id: "story", name: "The town's story" }, { id: "rival", name: "Rivals" }, { id: "asked", name: "Asked of you" }, { id: "work", name: "The steward's jobs" }, { id: "week", name: "This week" },
];
/** What finishing the quest does. */
export type QuestAct =
  | { do: "goal" } | { do: "stage" } | { do: "ending"; pick: number } | { do: "folk"; id: FolkId } | { do: "favour"; slot: number } | { do: "refuse"; slot: number } | { do: "wish"; key: number } | { do: "unwish"; key: number }
  | { do: "town"; id: number } | { do: "job"; slot: number } | { do: "swap"; slot: number } | { do: "week"; id: Metric } | { do: "wager"; take: boolean };
export interface QuestStep { text: string; done: boolean; /** How far along, for the ones that count. */ at?: [number, number]; show?: GoalShow; label?: string; /** How many more to build. */ left?: number; say?: string }
export interface LogEntry {
  /** The same for as long as it is the same quest. */
  id: string;
  group: QuestGroup;
  title: string;
  /** Who asks, or where it comes from. */
  from: string;
  /** The one line under the title. */
  line: string;
  grade: Grade;
  pays: ResourceBag;
  reputation?: number;
  /** Anything it pays that is not a good. */
  also?: string;
  steps: QuestStep[];
  /** Everything is done: `acts[0]` finishes it. */
  ready: boolean;
  /** The buttons at the foot. The first waits for `ready`, unless `open`. */
  acts: { label: string; act: QuestAct; note?: string }[];
  open?: boolean;
  /** Said quietly beside the button: turn it down, ask for another. */
  aside?: { label: string; act: QuestAct };
  until?: number;
}

/** A step for each good that is wanted, with where it comes from. */
const goodsSteps = (s: GameState, a: Analysis, bag: ResourceBag, verb = "Bring"): QuestStep[] =>
  (Object.entries(bag) as [Resource, number][]).map(([r, n]) => {
    const have = Math.floor(s.resources[r]), done = have >= n;
    return { text: `${verb} ${n.toLocaleString("en")} ${RESOURCE_META[r].label.toLowerCase()}`, done, at: [Math.min(have, n), n], ...(done ? {} : makerOf(s, a, r) ?? { show: { panel: "stores" } as GoalShow, label: "Stores" }) };
  });

export function questLog(s: GameState, a: Analysis = analyze(s), now = s.time): LogEntry[] {
  if (s.challenge) return [];
  const out: LogEntry[] = [], th = a.townhallLevel;

  const g = currentGoal(s);
  if (g) {
    const [have, want] = g.progress(s, a), met = goalMet(s, a), at = showFor(s, a, g);
    out.push({ id: `goal${s.goal ?? 0}`, group: "story", title: g.title, from: STEWARD.name, line: g.hint, grade: "Simple", pays: g.reward, ready: met, acts: [{ label: "Collect", act: { do: "goal" } }],
      steps: [{ text: g.title, done: met, at: want > 1 ? [have, want] : undefined, ...(at && !met ? { show: at.show, left: at.left, say: at.say } : {}) }] });
  }
  const c = openChapter(s, a);
  if (c) {
    const st = storyOf(s), stage = c.stages[st.stage], n = c.stages.length;
    const told: QuestStep[] = c.stages.slice(0, st.stage).map((x) => ({ text: x.task, done: true }));
    const steps = stage ? [...goodsSteps(s, a, stage.wants ?? {}), ...(stage.steps?.(s, a) ?? []).map((x) => ({ text: x.text, done: x.done, show: x.show, label: x.label }))] : [];
    out.push({
      id: `story${st.chapter}`, group: "story", title: c.title, from: stage ? `Part ${st.stage + 1} of ${n}` : "The ending is yours", line: stage?.text ?? "Choose how it ends. The choice lasts.",
      grade: c.townhall >= 8 ? "Dire" : c.townhall >= 5 ? "Perilous" : "Steady", pays: {}, also: "A lasting perk of your choice", steps: [...told, ...steps], ready: steps.every((x) => x.done), open: !stage,
      acts: stage ? [{ label: stage.task, act: { do: "stage" } }] : c.endings.map((e, i) => ({ label: e.label, note: e.perkText, act: { do: "ending", pick: i } })),
    });
  }
  const l = s.lord;
  if (l && l.stage !== "done") {
    const parts = ["envoy", "spy", "march", "won"] as const, at = l.stage === "quiet" ? 1 : l.stage === "eve" ? 2 : parts.indexOf(l.stage as (typeof parts)[number]);
    const text = ["Answer the envoy", "Find the spy", "Hold the town against the siege", "Decide what becomes of the lord"], waits = l.stage === "quiet" || l.stage === "eve";
    out.push({ id: "lord", group: "rival", title: LORD.name, from: LORD_CHAPTERS[l.stage], grade: "Dire", pays: {}, also: "A lasting perk of your choice", ready: false, acts: [], until: waits || l.stage === "won" ? undefined : l.until,
      line: waits ? "Nothing to do but get ready: towers, walls and soldiers." : `The next move is on the card “${LORD_CHAPTERS[l.stage]}” in the Notices.`,
      steps: text.map((t, i) => ({ text: t, done: i < at, ...(i === at ? { show: { panel: waits ? "army" : "notices" } as GoalShow, label: waits ? "Open Army" : "Open Notices" } : {}) })) });
  }
  const w = s.wager;
  if (w && w.state !== "refused" && !w.read) {
    const t = wagerText(s, w), [have, want] = wagerProgress(s, a, w), over = w.state === "won" || w.state === "lost";
    out.push({
      id: `wager${w.season}`, group: "rival", title: over ? (w.state === "won" ? "The wager is won" : "The wager is lost") : `A wager with ${t.lord}`, from: t.name, grade: "Perilous",
      line: w.state === "won" ? "The purse has come, with a letter of one line. It is not a polite line." : w.state === "lost" ? "The coins have gone, and there will be talk of it at every market until spring." : `“${t.taunt}”`,
      pays: w.state === "lost" ? {} : { coins: w.stake }, reputation: w.state === "lost" ? undefined : WAGER_REPUTATION, also: w.state === "offered" ? `If you lose, you pay ${w.stake.toLocaleString("en")} coins` : undefined,
      steps: [{ text: t.task, done: w.state === "won", at: [w.state === "won" ? want : have, want], ...(w.state === "on" && t.show ? { show: t.show } : {}) }],
      ready: over, open: w.state === "offered" || over, until: over ? undefined : wagerEnds(s, now),
      acts: w.state === "offered" ? [{ label: "Take the bet", act: { do: "wager", take: true } }] : over ? [{ label: w.state === "won" ? "Well played" : "Next time", act: { do: "wager", take: true } }] : [],
      aside: w.state === "offered" ? { label: "No, thank you", act: { do: "wager", take: false } } : undefined,
    });
  }
  for (const id of folkWaiting(s, now)) {
    const f = FOLK[id], step = folkStep(s, id)!, n = s.folk?.[id]?.step ?? 0;
    out.push({ id: `folk${id}${n}`, group: "asked", title: `${f.name}, ${f.role}`, from: `Part ${n + 1} of ${f.steps.length}`, line: `“${step.says}”`, grade: "Steady", pays: step.reward,
      also: n + 1 >= f.steps.length ? f.perk.text : undefined, ready: !folkBlocker(s, id, now), acts: [{ label: "Help", act: { do: "folk", id } }],
      steps: [...goodsSteps(s, a, step.wants ?? {}), ...(step.needs ? [{ text: step.needs[0], done: step.needs[1](s), show: step.needs[2] }] : [])] });
  }
  for (let i = 0; i < FAVOUR_SLOTS; i++) {
    const f = s.favours?.slots[i]?.favour;
    if (!f) continue;
    const x = favourText(s, a, f), met = favourMet(s, f);
    out.push({ id: `favour${f.n}`, group: "asked", title: `${f.name} ${f.surname}`, from: x.past ?? "A neighbour", line: `“${x.says}”`, grade: "Simple", pays: { coins: favourCoins(s, f, th) }, also: "They will remember it",
      steps: f.kind === "goods" ? goodsSteps(s, a, { [f.good!]: f.amount }, "Give") : [{ text: x.task, done: met, show: x.show, label: x.label }],
      ready: met, acts: [{ label: f.kind === "near" ? "Show them" : "Give it", act: { do: "favour", slot: i } }], aside: { label: "Not today", act: { do: "refuse", slot: i } } });
  }
  for (const w of wishesOf(s).held) {
    const x = wishText(s, w), met = wishMet(s, a, w) !== null, gone = wishGone(s, w);
    out.push({ id: `wish${w.key}`, group: "asked", title: `${w.name}'s wish`, from: "You promised", line: `“${x.says}”`, grade: "Simple", pays: { coins: wishCoins(a) }, also: `+${WISH_MOOD} mood`,
      steps: [{ text: gone ? "The place it was about is gone. Let this one go" : x.task, done: met, ...(met || gone ? {} : { show: x.show, label: x.label }) }],
      ready: met, acts: [{ label: "Tell them", act: { do: "wish", key: w.key } }], aside: { label: "Let it go", act: { do: "unwish", key: w.key } } });
  }
  // The three neighbours want something at all times; it is a quest once the trade panel is open to the town.
  if (th >= BUILDINGS.tradepost.unlockAt) for (const q of questsOf(s, th)) {
    out.push({ id: `town${q.town.id}.${q.n}`, group: "asked", title: `${q.town.name} asks for ${RESOURCE_META[q.good].label.toLowerCase()}`, from: q.town.name, line: `They will wait a day for it, and think the better of the town.`, grade: "Simple", pays: q.reward, reputation: 1,
      steps: goodsSteps(s, a, { [q.good]: q.amount }), ready: s.resources[q.good] >= q.amount, acts: [{ label: "Send it", act: { do: "town", id: q.town.id } }], until: q.until });
  }
  if (jobsOpen(s, th)) (s.jobs?.open ?? []).forEach((j, i) => {
    if (!j) return;
    const t = jobText(s, a, j), met = jobMet(s, a, j), [have, want] = jobProgress(s, a, j);
    out.push({ id: `job${i}.${j.kind}.${j.from}.${j.want}`, group: "work", title: t.title, from: STEWARD.name, line: t.hint, grade: (["Simple", "Steady", "Perilous"] as const)[i] ?? "Steady", pays: jobReward(i, th),
      steps: [{ text: t.title, done: met, at: want > 1 ? [have, want] : undefined, show: met ? undefined : t.show }], ready: met, acts: [{ label: "Collect", act: { do: "job", slot: i } }],
      aside: met ? undefined : { label: "Another job", act: { do: "swap", slot: i } } });
  });
  for (const x of weeklyChallenges(s, now)) {
    if (x.claimed) continue;
    const r = weeklyReward(s);
    out.push({ id: `week${x.id}`, group: "week", title: x.text, from: "Weekly challenge", line: "The same three all week. What you did before Monday does not count.", grade: "Steady", pays: { coins: r.coins }, reputation: r.reputation,
      steps: [{ text: x.text, done: x.done, at: [x.progress, x.target] }], ready: x.done, acts: [{ label: "Collect", act: { do: "week", id: x.id } }], until: weekEndsAt(now) });
  }
  return out;
}

/** What the badge on Quests counts: rewards to collect, a bet to answer, a party to hear, and perks to pick. */
export const questsWaiting = (s: GameState, log: LogEntry[], now: number) =>
  s.challenge ? 0 : log.filter((q) => q.ready || q.open).length + (bountyBack(s, now) ? 1 : 0) + (perksToPick(s) > 0 ? 1 : 0);

