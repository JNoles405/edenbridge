// The town's newspaper: one page for every season gone by, made from what the
// chronicle wrote down in it (chronicle.ts) and the counts at either end
// (history.ts). Nothing is stored but which paper was read last. The year's
// gazette in history.ts looks back over four of these. Pure.

import { BUILDINGS, SEASONS, SEASON_META, SEASON_MS, type BuildingType } from "./config";
import type { Result } from "./commands";
import { hash } from "./families";
import { seasonAt, seasonEpoch } from "./seasons";
import { advance, type GameState } from "./sim";

export interface PaperStory { head: string; text: string }
export interface Paper { town: string; when: string; lead: PaperStory; /** The building in the picture. */ pic?: BuildingType; stories: PaperStory[]; brief: string[]; ads: string[]; count: string }
export const PAPER_STORIES = 3, PAPER_BRIEF = 3, PAPER_ADS = 2, PAPERS_BACK = 6;

/** How a line of the chronicle is told: what it is about (one story of each kind a paper), how much it matters, and its headline, where $1 is what the line matched. */
type Rule = [RegExp, string, number, string, BuildingType?];
const RULES: Rule[] = [
  [/^Spring came, and with it/, "year", 0, ""],
  [/men overran \d+ defenders/, "war", 100, "The walls are overrun"],
  [/The siege is over/, "war", 99, "The siege is broken", "wall"],
  [/pitched camp in sight/, "war", 76, "An army at the gates", "wall"],
  [/under a black raven banner/, "war", 60, "A black banner on the road"],
  [/^The Magpie is caught: (.+)\.$/, "magpie", 97, "The Magpie is caught", "townhall"],
  [/named a (.+), and the crown/, "title", 95, "We are a $1", "townhall"],
  [/^Fire! The (.+) burned and fell/, "fire", 90, "The $1 burns"],
  [/bucket chain saved the (.+) from the fire/, "fire", 91, "Buckets save the $1"],
  [/Town Hall rose to level/, "hall", 86, "The hall grows again", "townhall"],
  [/^(?:Bandits, \d+ strong, overran)/, "raid", 85, "Bandits in the storehouse", "warehouse"],
  [/^Bandits came, \d+ strong, and were driven off/, "raid", 80, "Bandits driven off"],
  [/^Bandits were sighted/, "raid", 34, "Dust on the road"],
  [/^The river burst its banks/, "flood", 84, "The river comes to town"],
  [/^The case of (.+?): /, "mystery", 82, "Found: $1"],
  [/^Two honest people were blamed/, "mystery", 64, "Two wrong names"],
  [/^Nobody ever found out what became of (.+)\.$/, "mystery", 56, "Still missing: $1"],
  [/^Something is missing: (.+)\.$/, "mystery", 52, "Who has $1?"],
  [/^Settlers left with carts/, "colony", 81, "Settlers set out"],
  [/^The (.+) crew went on strike/, "strike", 78, "Tools down at the $1"],
  [/^The cathedral is finished|^At the .+, the masons finished|is finished\. /, "works", 75, "The masons are proud"],
  [/^(\S+) and (\S+) .+ were married/, "wedding", 72, "$1 weds $2", "chapel"],
  [/spy/i, "spy", 71, "Whispers of a spy"],
  [/^The town held a festival/, "festival", 68, "A day of dancing"],
  [/and called it (.+)\.$/, "pet", 66, "$1 finds a home", "house"],
  [/^The explorers came back from (.+?)\./, "wilds", 62, "Back from $1"],
  [/^The army drove|^The army came home/, "army", 61, "The army comes home"],
  [/beaten back/, "army", 63, "The army is beaten back"],
  [/[Ww]olves/, "wolves", 58, "Wolves about"],
  [/^(\S+) .+ was born to/, "born", 46, "Welcome, $1", "house"],
  [/^(.+?), the .+, dug up (.+)\.$/, "dig", 48, "$1 has been digging"],
  [/^The scholars completed (.+)\.$/, "study", 44, "The scholars have it"],
  [/^The curtain fell on|^The theatre put on|^Travelling players/, "play", 42, "At the theatre", "theatre"],
  [/^Honour earned: (.+)\.$/, "honour", 40, "Honour: $1"],
  [/^The scouts found/, "scouts", 38, "News from the scouts"],
  [/moored at the harbour/, "ship", 36, "A ship is in"],
  [/won the midsummer race! /, "race", 73, "First past the post", "stables"],
  [/won the midsummer race; /, "race", 54, "The midsummer race", "stables"],
  [/^Year \d+: a new mayor/, "mayor", 59, "A new mayor"],
  [/^A thief was caught/, "thief", 57, "Caught in the act"],
  [/^A thief broke into the (.+) and got/, "thief", 60, "Thief at the $1"],
  [/came of age this year/, "grown", 30, "All grown up", "house"],
];

const QUIET = [
  "Nothing burned, nobody robbed us, and the bread rose. The editor has walked round the town twice and has nothing to add.",
  "The editor waited at the gate every morning for something to happen, and is pleased to say that it did not.",
];
/** Small notices, for a paper with room at the foot of the page. */
const ADS = [
  "FOR SALE: one ladder. One rung missing. You will find out which.",
  "WANTED: somebody to sit with a goose. References will be asked of you, not of the goose.",
  "LOST: a left glove. The finder may as well have the right one.",
  "TO LET: half a bench by the river. The other half snores.",
  "LESSONS on the fiddle. LESSONS on patience, for the neighbours.",
  "SWAP: a rooster that is always early, for any clock.",
  "FOUND: a wooden leg. The owner cannot have got far.",
  "WARNING: the blue door by the well is only painted on. Please stop knocking.",
  "WANTED: the recipe the baker's aunt took with her. She is only next door, but will not say.",
  "FREE to a good home: opinions. Ask at the tavern.",
];

/** Seasons since the town began: 0 is its first spring. */
export const seasonNumber = (s: GameState, t: number) => Math.floor((t - seasonEpoch(s)) / SEASON_MS);
const between = (s: GameState, k: number) => { const from = seasonEpoch(s) + k * SEASON_MS; return (s.chronicle ?? []).filter((e) => e.t >= from && e.t < from + SEASON_MS); };
const upper = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** The building a story is about: the first one it names. */
function pictured(text: string): BuildingType | undefined {
  let best: BuildingType | undefined, at = Infinity;
  for (const [t, d] of Object.entries(BUILDINGS) as [BuildingType, (typeof BUILDINGS)[BuildingType]][]) {
    const i = text.toLowerCase().search(new RegExp(`\\b${d.name.toLowerCase().replace(/[^a-z ]/g, ".")}\\b`));
    if (i >= 0 && i < at && t !== "road") { at = i; best = t; }
  }
  return best;
}

/** The paper for season number `k`, or null while it is not over. */
export function paperFor(s: GameState, k: number): Paper | null {
  const from = seasonEpoch(s) + k * SEASON_MS;
  if (k < 0 || from + SEASON_MS > s.time) return null;
  const season = SEASONS[k % 4], roll = (n: number) => hash(s.seed, k, n, 91), label = SEASON_META[season].label.toLowerCase();
  const best = new Map<string, PaperStory & { weight: number; pic?: BuildingType }>(), brief: string[] = [];
  for (const e of between(s, k)) {
    const rule = RULES.find(([re]) => re.test(e.text)), m = rule && rule[0].exec(e.text)!;
    if (!rule || !m) { brief.push(e.text); continue; }
    const [, kind, weight, head, pic] = rule, was = best.get(kind);
    if (!weight) continue;
    // The headline says which case it was, so the story need not.
    if (!was || weight >= was.weight) best.set(kind, { head: upper(head.replace(/\$(\d)/g, (_, i: string) => m[Number(i)])), text: kind === "mystery" ? e.text.replace(/^The case of .+?: /, "") : e.text, weight, pic: pic ?? pictured(e.text) });
  }
  const list = [...best.values()].sort((a, b) => b.weight - a.weight), lead = list.shift();
  const h = s.history ?? [], start = h.find((x) => x.season === k), end = h.find((x) => x.season === k + 1);
  const more = start && end ? end.pop - start.pop : 0, mood = end?.mood ?? 60;
  const count = end ? `${end.pop} people live in the town${more ? `, ${Math.abs(more)} ${more > 0 ? "more" : "fewer"} than when ${label} began` : ""}. Asked how they are, most say “${mood >= 75 ? "very well, thank you" : mood >= 50 ? "well enough" : mood >= 30 ? "could be better" : "do not ask"}”.` : "";
  const first = Math.floor(roll(1) * ADS.length);
  return {
    town: s.name ?? "Edenbridge", when: `Year ${Math.floor(k / 4) + 1}, ${label}`,
    lead: lead ? { head: lead.head, text: lead.text } : { head: `A quiet ${label}`, text: QUIET[Math.floor(roll(2) * QUIET.length)] },
    ...((lead ? lead.pic : "townhall") ? { pic: lead ? lead.pic : "townhall" } : {}),
    stories: list.splice(0, PAPER_STORIES).map(({ head, text }) => ({ head, text })),
    brief: [...list.map((x) => x.text), ...brief.reverse()].slice(0, PAPER_BRIEF),
    ads: Array.from({ length: PAPER_ADS }, (_, i) => ADS[(first + i * 3) % ADS.length]), count,
  };
}

/** The seasons there is a paper for, newest first. The chronicle forgets, so only a few back. */
export function paperSeasons(s: GameState): number[] {
  const last = seasonNumber(s, s.time) - 1, oldest = s.chronicle?.[0]?.t ?? Infinity, out: number[] = [];
  for (let k = last; k >= Math.max(0, last - PAPERS_BACK + 1); k--) if (k === last || oldest < seasonEpoch(s) + (k + 1) * SEASON_MS) out.push(k);
  return out;
}
/** The newest paper, if it has not been read. */
export function freshPaper(s: GameState): Paper | null {
  const k = seasonNumber(s, s.time) - 1;
  return s.challenge || (s.paperRead ?? -1) >= k ? null : paperFor(s, k);
}
export function openPaper(state: GameState, now: number): Result {
  const s = structuredClone(advance(state, now)), k = seasonNumber(s, seasonAt(s, now).startsAt) - 1;
  if (k < 0) return { ok: false, error: "The first paper comes out when the season ends" };
  s.paperRead = k;
  return { ok: true, state: s };
}

/** A paper from a friend, or null: only plain words, and only as many as fit on the page. */
export function checkPaper(v: unknown): Paper | null {
  const p = v as Paper | null, word = (x: unknown, most = 400): x is string => typeof x === "string" && x.length <= most && !/:\/\/|www\.|[<>]/i.test(x);
  const story = (x: unknown): x is PaperStory => !!x && typeof x === "object" && word((x as PaperStory).head, 90) && word((x as PaperStory).text);
  const some = (x: unknown, most: number, ok: (y: unknown) => boolean) => Array.isArray(x) && x.length <= most && x.every(ok);
  if (!p || typeof p !== "object" || !word(p.town, 40) || !word(p.when, 40) || !word(p.count) || !story(p.lead)) return null;
  if (!some(p.stories, PAPER_STORIES, story) || !some(p.brief, PAPER_BRIEF, (x) => word(x)) || !some(p.ads, PAPER_ADS, (x) => word(x))) return null;
  return { town: p.town, when: p.when, count: p.count, lead: p.lead, stories: p.stories, brief: p.brief, ads: p.ads, ...(typeof p.pic === "string" && Object.hasOwn(BUILDINGS, p.pic) ? { pic: p.pic } : {}) };
}
