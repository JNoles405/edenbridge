// Scenarios: separate towns, each with one set trouble, an ending and up to
// three stars. A scenario town is a challenge town (challenge.ts) that carries
// `challenge.scenario`, so everything kept out of a challenge town (honours,
// favours, finds, the rival lord) is kept out of it too, and it is saved under
// its own key: the player's own town is never touched. How each town starts is
// in scenariostart.ts. Pure.

import type { BuildingType } from "./config";
import { chronicle } from "./chronicle";
import { townHealth } from "./health";
import { floodRisk } from "./floods";
import { flammable, ignite, roll } from "./fire";
import { careCapacity } from "./sickness";
import { madeBand, madeFever, madeRules, madeSparks, madeTide, type Made, type MadeTrouble } from "./made";
import { MARK_MINUTES, TODAY_MINUTES, todayRules } from "./today";
import type { Analysis, Building, GameState } from "./sim";

export type ScenarioId = "drowned" | "siege" | "hunger" | "fire" | "plague" | "rival" | "daily" | "made";
/** The ones to pick from. The town of the day (today.ts) stands apart: it is another one every day. */
export const SCENARIO_IDS: ScenarioId[] = ["fire", "plague", "rival", "drowned", "siege", "hunger"];
const MIN = 60_000;

export interface ScenarioRun {
  id: ScenarioId;
  /** The town of the day: which day. */
  day?: number;
  /** One that a player made: its rules (made.ts). */
  made?: Made;
  /** The last thing that happened, for the card. */
  news?: string;
  /** The town of the day: the stars it had at each of MARK_MINUTES. */
  marks?: number[];
  /** Troubles that have come so far (floods or bands). */
  come: number;
  /** Buildings flooded or burned out, bands that broke in, people ill with nobody to nurse them, or counts the rival won. */
  lost: number;
  /** The rival was behind at the last count. */
  ahead?: boolean;
  /** How long the town has gone hungry, in ms. */
  hungry: number;
  /** Set when it ends: when, the stars, and one line on how it went. */
  over?: { at: number; stars: number; how: string };
}

export interface Scenario {
  name: string;
  icon: string;
  /** What has gone wrong, and what is asked. */
  story: string;
  task: string;
  minutes: number;
  /** What cannot be built here, and why. */
  ban: BuildingType[];
  why?: string;
  /** Good to know before starting. */
  tips: string[];
  stars: { text: string; met: (r: ScenarioRun, a: Analysis, s: GameState) => boolean }[];
  /** How it stands, for the card. */
  tally?: (r: ScenarioRun, a: Analysis, s: GameState) => string;
  /** When the next trouble comes, in minutes from the start, and what to call it. */
  trouble?: { at: number[]; name: string };
}

/** Minutes the water stands in this valley: it is quick to rise and quick to fall. */
export const TIDE_MINUTES = 8;
/** The strength of each band of the siege. */
export const SIEGE_BANDS = [30, 50, 75, 105, 140, 160];
/** The town falls when this many have broken in. */
export const SIEGE_FALLS = 3;

/** Buildings the sparks set alight each time the wind gets up. */
export const SPARKS = [2, 3, 4, 5, 7];
/** A fire here is over sooner than at home, and takes the building down a level: at level 1, down altogether. */
export const BLAZE_MINUTES = 9;
/** Share of the healthy who fall ill each time a cart comes from the city, in a clean town and in a filthy one. */
export const PLAGUE_SHARE = [0.22, 0.45];
/** The purse the crown gives to whichever town is ahead at a count. */
export const COUNT_PURSE = 350;
/** People in the rival town, `m` minutes in; each count it wins draws more of them. */
export const rivalPeople = (m: number, won: number) => Math.round((26 + 1.5 * m) * (1 + 0.05 * won));

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  drowned: {
    name: "The drowned valley", icon: "🌊", minutes: 110, ban: [],
    story: "The dam upriver is gone. What is left of the valley is islands, and the water has not finished rising.",
    task: "House as many people as you can before the waters settle.",
    tips: ["Whatever stands beside the water floods, unless a levee is within 3 tiles.", "Bridges reach the other islands, from Town Hall level 2."],
    trouble: { at: [15, 35, 55, 75, 95], name: "The water rises" },
    tally: (r) => `${r.lost} flooded`,
    stars: [
      { text: "40 people housed at the end", met: (_, a) => a.residents >= 40 },
      { text: "75 people housed at the end", met: (_, a) => a.residents >= 75 },
      { text: "40 people, and no more than 3 buildings flooded", met: (r, a) => a.residents >= 40 && r.lost <= 3 },
    ],
  },
  siege: {
    name: "The long siege", icon: "🛡️", minutes: 75, ban: [],
    story: "The king's army is a week away and every bandit in the hills knows it. Six bands are coming, each stronger than the last.",
    task: `Hold the town through six bands. If ${SIEGE_FALLS} break in, it falls.`,
    tips: ["Towers with a full crew defend the town, and higher ones defend it better.", "Walls and a militia help too. The raid notice shows both sides' strength."],
    trouble: { at: [15, 27, 39, 51, 63, 75], name: "The next band" },
    tally: (r) => `${r.lost} broke in`,
    stars: [
      { text: "The town still stands at the end", met: (r) => r.lost < SIEGE_FALLS },
      { text: "No more than one band broke in", met: (r) => r.lost <= 1 },
      { text: "Nobody broke in", met: (r) => r.lost === 0 },
    ],
  },
  fire: {
    name: "The great fire", icon: "🔥", minutes: 55, ban: [],
    story: "The heath is burning. The town is dry timber, wall to wall, and every time the wind gets up it throws more sparks over the roofs.",
    task: "Keep the town standing until the wind drops.",
    tips: ["A well puts fires out, but the wells are half dry: each one reaches only 2 tiles.", "A fire nobody puts out takes a building down a level. At level 1 it takes it down altogether.", "Leave gaps: fire jumps to whatever stands within one tile."],
    trouble: { at: [6, 16, 26, 36, 46], name: "The wind gets up" },
    tally: (r) => `${r.lost} burned out`,
    stars: [
      { text: "60 people still housed at the end", met: (_, a) => a.residents >= 60 },
      { text: "60 people, and no more than 4 buildings burned out", met: (r, a) => a.residents >= 60 && r.lost <= 4 },
      { text: "110 people still housed at the end", met: (_, a) => a.residents >= 110 },
    ],
  },
  plague: {
    name: "The plague year", icon: "⚕️", minutes: 72, ban: [],
    story: "The city has shut its gates and sent its people out on carts. Every cart that stops here leaves the fever behind it.",
    task: "Nurse the town through five carts. Herbalists tend the sick, and clean water keeps the fever down.",
    tips: ["Each herbalist with a full crew nurses 6 people, more at a higher level. The sick cannot work, so keep the herbalists manned.", "Homes packed together need a well and a drain nearby, or far more of them fall ill."],
    trouble: { at: [8, 20, 32, 44, 56], name: "The next cart" },
    tally: (r, a) => `${a.sick} ill, ${r.lost} left without a nurse`,
    stars: [
      { text: "60 people in town, and fewer than one in six of them ill, at the end", met: (_, a) => a.residents >= 60 && a.sick * 6 < a.residents },
      { text: "The same, with no more than 10 ever left without a nurse", met: (r, a) => a.residents >= 60 && a.sick * 6 < a.residents && r.lost <= 10 },
      { text: "90 people in town, and fewer than one in six of them ill, at the end", met: (_, a) => a.residents >= 90 && a.sick * 6 < a.residents },
    ],
  },
  rival: {
    name: "The race with Highmoor", icon: "🏇", minutes: 60, ban: [],
    story: "The crown will give one town in this valley a charter, and Highmoor, across the river, means to have it.",
    task: "House more people than Highmoor each time the crown's clerk comes to count.",
    tips: [`Whoever is ahead at a count is given ${COUNT_PURSE} coins, and people hear of it.`, "Highmoor never stops growing. A home raised a level needs no new ground."],
    trouble: { at: [12, 24, 36, 48, 60], name: "The clerk's count" },
    tally: (r, _, s) => `Highmoor ${rivalPeople(((r.over?.at ?? s.time) - s.challenge!.startedAt) / MIN, r.lost)}`,
    stars: [
      { text: "Ahead of Highmoor at the last count", met: (r) => r.come >= 5 && !!r.ahead },
      { text: "Ahead at four of the five counts", met: (r) => r.come - r.lost >= 4 },
      { text: "Ahead at every count", met: (r) => r.come >= 5 && r.lost === 0 },
    ],
  },
  made: { name: "A scenario of your own", icon: "✏️", minutes: 30, ban: [], story: "", task: "", tips: [], stars: [] },
  daily: { name: "The town of the day", icon: "⏳", minutes: TODAY_MINUTES, ban: [], story: "", task: "", tips: [], stars: [] },
  hunger: {
    name: "A winter without fields", icon: "❄️", minutes: 150, ban: ["farm", "orchard", "dairy", "hopfarm", "apiary"], why: "Nothing grows in this rock",
    story: "Snow is half an hour off, there is no soil in these hills, and the last of the bread is in the store.",
    task: "Bring the town through to spring: fish, hunt and trade, for no field will feed you.",
    tally: (r) => `hungry for ${Math.floor(r.hungry / MIN)} min`,
    tips: ["Fisheries catch less once the river freezes. The Hunting Lodge does not mind the snow.", "Homes burn wood all winter. Cold ones lose heart."],
    stars: [
      { text: "70 people see the spring", met: (_, a) => a.residents >= 70 },
      { text: "140 people see the spring", met: (_, a) => a.residents >= 140 },
      { text: "70 people, hungry for no more than 10 minutes in all", met: (r, a) => a.residents >= 70 && r.hungry <= 10 * MIN },
    ],
  },
};

export const scenarioOf = (s: Pick<GameState, "challenge">) => s.challenge?.scenario;
/** The rules of the town: for the town of the day, that day's; for one a player made, theirs. */
export const rulesOf = (r: ScenarioRun): Scenario => (r.id === "daily" ? todayRules(r.day ?? 0) : r.made ? rulesMade(r.made) : SCENARIOS[r.id]);
// Asked for on every frame, so made once for each.
const made = new WeakMap<Made, Scenario>();
const rulesMade = (m: Made) => { let c = made.get(m); if (!c) made.set(m, (c = madeRules(m))); return c; };
const TROUBLE: Partial<Record<ScenarioId, MadeTrouble>> = { drowned: "water", siege: "bands", fire: "sparks", daily: "sparks", plague: "carts" };
/** The kind of trouble that comes here. */
export const troubleOf = (r: ScenarioRun): MadeTrouble => r.made?.trouble ?? TROUBLE[r.id] ?? "none";
const started = (s: GameState) => s.challenge!.startedAt;
export const scenarioEnds = (s: GameState) => started(s) + rulesOf(scenarioOf(s)!).minutes * MIN;
/** When the next flood or band comes, or null when no more will. */
export function nextTrouble(s: GameState): number | null {
  const r = scenarioOf(s), m = r && !r.over ? rulesOf(r).trouble?.at[r.come] : undefined;
  return m === undefined ? null : started(s) + m * MIN;
}
/** The town of the day: when its stars are next noted. */
const nextMark = (s: GameState, r: ScenarioRun) => (r.id === "daily" && (r.marks?.length ?? 0) < MARK_MINUTES.length ? started(s) + MARK_MINUTES[r.marks?.length ?? 0] * MIN : Infinity);
/** The first moment after `t` that this scenario cares about. */
export function nextScenario(s: GameState, t: number): number {
  const r = scenarioOf(s);
  if (!r || r.over) return Infinity;
  const next = Math.min(scenarioEnds(s), nextTrouble(s) ?? Infinity, nextMark(s, r));
  return next > t ? next : Infinity;
}
/** Why it cannot be built in this scenario, or null. */
export function scenarioBan(s: GameState, type: BuildingType): string | null {
  const r = scenarioOf(s);
  return r && rulesOf(r).ban.includes(type) ? rulesOf(r).why! : null;
}
/** Which stars the town would have if it ended now. */
export const starsNow = (s: GameState, a: Analysis) => { const r = scenarioOf(s)!; return rulesOf(r).stars.map((x) => x.met(r, a, s)); };
/** The strength of band `n`, and when it comes: the one on the road is always known. */
export const bandAt = (s: GameState, n: number) => { const r = scenarioOf(s)!; return { at: started(s) + rulesOf(r).trouble!.at[n] * MIN, strength: r.made ? madeBand(r.made, n) : SIEGE_BANDS[n] }; };

const tell = (s: GameState, r: ScenarioRun, t: number, text: string) => { r.news = text; chronicle(s, t, text); };

/** Sparks come down on `n` roofs, or on as many as there are. */
function sparks(s: GameState, t: number, n: number) {
  const r = scenarioOf(s)!, dry = s.buildings.filter(flammable).map((b): [number, Building] => [roll(s.seed, b.id, r.come, 77), b]).sort((p, q) => p[0] - q[0]).slice(0, n).map(([, b]) => b);
  for (const b of dry) ignite(s, b, t);
  const safe = dry.filter((b) => b.fire!.doused).length;
  tell(s, r, t, !dry.length ? "The wind threw sparks, and they fell on bare ground." : `The wind threw sparks on ${dry.length} ${dry.length === 1 ? "roof" : "roofs"}. ${safe === dry.length ? "The wells were near enough for all of them." : safe ? `The wells reach ${safe} of them.` : "No well is near enough."}`);
}

/**
 * The flood or the end of a scenario at `t`, an event boundary in advance().
 * `held` is what became of a band that arrived at `t`, if one did. Mutates `s`.
 */
export function resolveScenario(s: GameState, a: Analysis, t: number, held?: boolean) {
  const r = scenarioOf(s);
  if (!r || r.over) return;
  const kind = troubleOf(r), rules = rulesOf(r);
  if (kind === "bands" && held !== undefined) {
    r.come++;
    if (!held) r.lost++;
    if (r.come < rules.trouble!.at.length && r.lost < SIEGE_FALLS) s.raid = bandAt(s, r.come);
  }
  if (kind === "water") while ((nextTrouble(s) ?? Infinity) <= t) {
    r.come++;
    const under = s.buildings.filter((b) => b.level >= 1 && !b.flood && floodRisk(s, b));
    for (const b of under) b.flood = { since: t, endsAt: t + (r.made ? madeTide(r.made) : TIDE_MINUTES) * MIN };
    r.lost += under.length;
    chronicle(s, t, under.length ? `The water rose over ${under.length === 1 ? "one building" : `${under.length} buildings`}.` : "The water rose, and the levees held.");
  }
  if (kind === "sparks") while ((nextTrouble(s) ?? Infinity) <= t) { const n = r.come++; sparks(s, t, r.made ? madeSparks(r.made, n) : r.id === "daily" ? 2 : SPARKS[n] ?? 0); }
  while (nextMark(s, r) <= t) r.marks = [...(r.marks ?? []), starsNow(s, a).filter(Boolean).length];
  if (kind === "carts") while ((nextTrouble(s) ?? Infinity) <= t) {
    // The cart finds the last lot's sick: those no herbalist could tend are counted.
    const risk = townHealth(s).risk, [clean, foul] = PLAGUE_SHARE, sick = Math.min(a.residents, s.sick ?? 0);
    const fresh = Math.ceil((a.residents - sick) * (clean + (foul - clean) * risk) * (r.made ? madeFever(r.made) : 1)), care = Math.floor(careCapacity(s, a)), left = Math.max(0, sick + fresh - care);
    r.come++;
    r.lost += left;
    s.sick = sick + fresh;
    tell(s, r, t, `A cart came from the city. ${fresh} fell ill${left ? `, and ${left} have nobody to nurse them.` : ", and every one of them has a nurse."}`);
  }
  if (r.id === "rival") while ((nextTrouble(s) ?? Infinity) <= t) {
    const theirs = rivalPeople((nextTrouble(s)! - started(s)) / MIN, r.lost);
    r.come++;
    r.ahead = a.residents > theirs;
    if (r.ahead) s.resources.coins = Math.max(s.resources.coins, Math.min(a.storage, s.resources.coins + COUNT_PURSE));
    else r.lost++;
    tell(s, r, t, r.ahead ? `The clerk counted ${a.residents} here and ${theirs} in Highmoor. The purse is ours.` : `The clerk counted ${a.residents} here and ${theirs} in Highmoor. They took the purse.`);
  }
  const fallen = kind === "bands" && r.lost >= SIEGE_FALLS;
  if (!fallen && t < scenarioEnds(s)) return;
  const met = starsNow(s, a), stars = met.filter(Boolean).length;
  r.over = { at: t, stars, how: fallen ? "The third band broke the gates, and the town fell." : stars === 3 ? "They will tell this one for years." : stars ? "It is over, and the town is still here." : "It is over, but not the way anyone hoped." };
  delete s.raid;
  chronicle(s, t, r.over.how);
}

/** The town's clock stops while the player is away: every moment in the save moves on by the time missed. */
export function wake(saved: GameState, now: number): GameState {
  const by = now - saved.time;
  // Moments are the only numbers this large in a save (ms since 1970 have thirteen digits).
  const move = (v: unknown): unknown => typeof v === "number" ? (v > 1e12 && Number.isFinite(v) ? v + by : v) : Array.isArray(v) ? v.map(move) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, move(x)])) : v;
  return by > 0 ? (move(saved) as GameState) : saved;
}
