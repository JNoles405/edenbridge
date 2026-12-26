// The tech tree: slow studies at the Town Hall that change the rules. Four
// branches run from the first village to Town Hall 10. Each study takes goods
// up front and real time to finish; the later ones cost books, glass and
// tools. One study at a time, or two with a working university. A few studies
// rule another one out for good. A study's effect starts the moment it
// finishes (an event in advance()).

import { BUILDINGS, type BuildingType, type ResourceBag, SEASONS } from "./config";
import { guildWonderPay } from "./guildwonders";
import { pathPayMult } from "./paths";
import { seasonOutput } from "./seasons";
import { stewardPay, stewardRoom } from "./steward";
import type { GameState } from "./sim";

export type TechBranch = "land" | "craft" | "trade" | "town";
export const TECH_BRANCHES: Record<TechBranch, { name: string; icon: string }> = {
  land: { name: "Land and food", icon: "🌾" },
  craft: { name: "Craft and industry", icon: "⚒️" },
  trade: { name: "Trade and sea", icon: "⛵" },
  town: { name: "Town and defence", icon: "🏰" },
};
export const BRANCH_ORDER = Object.keys(TECH_BRANCHES) as TechBranch[];

export type TechId =
  | "crop_rotation" | "fishing_nets" | "millstones" | "ice_fishing" | "irrigation" | "beekeeping" | "grafting" | "deep_ploughs" | "winter_wheat" | "fine_fleece" | "glasshouses"
  | "sharp_axes" | "stonecutting" | "wheelbarrows" | "spinning_wheels" | "blast_furnace" | "glassblowing" | "deep_mining" | "chimneys" | "printing_press" | "thrift" | "manufactories" | "gem_cutting"
  | "trade_charter" | "horse_collars" | "navigation" | "outpost_roads" | "banking" | "bigger_holds" | "free_port" | "toll_roads" | "caravanserai"
  | "bucket_chains" | "stone_levees" | "herb_lore" | "thick_walls" | "granaries" | "town_criers" | "masonry" | "medicine" | "crossbows" | "paved_streets" | "archaeology" | "builders_guild" | "town_guard" | "common_law" | "golden_age";

export interface Tech {
  id: TechId;
  branch: TechBranch;
  name: string;
  icon: string;
  /** What it does, in the player's words. */
  blurb: string;
  /** The Town Hall level it needs. */
  tier: number;
  cost: ResourceBag;
  minutes: number;
  /** Studies that must be finished first. */
  needs: TechId[];
  /** The study this one rules out: a town may have only one of the two. */
  or?: TechId;
}

/** Minutes a study takes, by the Town Hall level it needs. */
export const TECH_MINUTES = [0, 10, 30, 60, 75, 90, 120, 180, 240, 300, 420];

const T = (branch: TechBranch, id: TechId, name: string, icon: string, tier: number, needs: TechId[], cost: ResourceBag, blurb: string, or?: TechId): Tech =>
  ({ id, branch, name, icon, tier, needs, cost, blurb, minutes: TECH_MINUTES[tier], ...(or ? { or } : {}) });

const LIST: Tech[] = [
  T("land", "crop_rotation", "Crop Rotation", "🌾", 1, [], { coins: 150, grain: 50 }, "Farms grow 15% more."),
  T("land", "fishing_nets", "Fishing Nets", "🥅", 1, [], { coins: 120, wood: 60 }, "Fisheries catch 25% more."),
  T("land", "millstones", "Millstones", "🫓", 2, ["crop_rotation"], { coins: 300, stone: 80 }, "Bakeries work 20% faster."),
  T("land", "ice_fishing", "Ice Fishing", "🧊", 2, ["fishing_nets"], { coins: 250, planks: 40 }, "Fisheries catch as much in winter as in summer."),
  T("land", "irrigation", "Irrigation", "💧", 4, ["crop_rotation"], { coins: 900, planks: 120, stone: 150 }, "Ditches from the river: a drought costs the fields half as much, and nothing at all with wells enough."),
  T("land", "beekeeping", "Beekeeping", "🐝", 4, ["crop_rotation"], { coins: 800, planks: 100, honey: 30 }, "Bee Gardens make 25% more honey."),
  T("land", "grafting", "Grafting", "🍐", 5, ["beekeeping"], { coins: 1500, fruit: 120, tools: 10 }, "Orchards fruit twice: an early crop in spring as well as the autumn harvest."),
  T("land", "deep_ploughs", "Deep Ploughs", "🚜", 6, ["irrigation"], { coins: 2500, tools: 50, iron: 80 }, "Farms and hop gardens grow 25% more.", "winter_wheat"),
  T("land", "winter_wheat", "Winter Wheat", "🌨️", 6, ["irrigation"], { coins: 2500, grain: 400, tools: 20 }, "Farms no longer lie fallow: they grow half a crop all winter.", "deep_ploughs"),
  T("land", "fine_fleece", "Fine Fleece", "🐑", 7, ["beekeeping"], { coins: 3500, wool: 250, books: 15 }, "Sheep farms shear 30% more wool."),
  T("land", "glasshouses", "Glasshouses", "🪴", 9, ["grafting"], { coins: 9000, glass: 160, books: 40, tools: 60 }, "Orchards, hops and bees keep working under glass: a third of a summer's crop through the winter."),

  T("craft", "sharp_axes", "Sharpened Axes", "🪓", 1, [], { coins: 150, stone: 40 }, "Woodcutters cut 15% more."),
  T("craft", "stonecutting", "Stonecutting", "⛏️", 2, ["sharp_axes"], { coins: 300, wood: 100 }, "Quarries cut 20% more."),
  T("craft", "wheelbarrows", "Wheelbarrows", "🛒", 3, ["stonecutting"], { coins: 500, planks: 100 }, "Sawmills work 20% faster."),
  T("craft", "spinning_wheels", "Spinning Wheels", "🧵", 4, ["wheelbarrows"], { coins: 900, planks: 140, wool: 80 }, "Weavers work 25% faster."),
  T("craft", "blast_furnace", "Blast Furnace", "🔥", 5, ["wheelbarrows"], { coins: 1600, stone: 300, iron: 80 }, "Smithies work 25% faster."),
  T("craft", "glassblowing", "Glassblowing", "🏺", 5, ["wheelbarrows"], { coins: 1500, stone: 200, glass: 25 }, "Glassworks work 25% faster."),
  T("craft", "deep_mining", "Deep Mining", "⚒️", 6, ["blast_furnace"], { coins: 2600, planks: 200, tools: 45 }, "Iron mines dig 25% more."),
  T("craft", "chimneys", "Tall Chimneys", "🏭", 6, ["blast_furnace"], { coins: 2400, stone: 400, tools: 30 }, "Workshops foul the air near homes only half as much."),
  T("craft", "printing_press", "Printing Press", "🗞️", 7, ["glassblowing"], { coins: 3800, tools: 60, books: 20 }, "Printing houses work 30% faster."),
  T("craft", "thrift", "Master Craftsmen", "🧑‍🏭", 8, ["deep_mining", "printing_press"], { coins: 6500, tools: 90, books: 40 }, "Every workshop uses 20% less material for the same goods.", "manufactories"),
  T("craft", "manufactories", "Manufactories", "⚙️", 8, ["deep_mining", "printing_press"], { coins: 6500, tools: 120, glass: 60 }, "Every workshop turns out 20% more, and eats more material to do it.", "thrift"),
  T("craft", "gem_cutting", "Gem Cutting", "💎", 9, ["printing_press"], { coins: 9500, glass: 120, tools: 80, fine: 8 }, "Jewellers work 35% faster."),

  T("trade", "trade_charter", "Trade Charter", "📜", 3, ["millstones"], { coins: 500, bread: 100 }, "Orders and the harvest fair pay 20% more."),
  T("trade", "horse_collars", "Horse Collars", "🐎", 4, ["trade_charter"], { coins: 900, planks: 100, wool: 60 }, "Working stables help the carts more: another 6% raw goods."),
  T("trade", "navigation", "Navigation", "🧭", 6, ["horse_collars"], { coins: 2600, books: 12, glass: 30 }, "Your boats make every voyage a quarter faster."),
  T("trade", "outpost_roads", "Outpost Roads", "🛤️", 6, ["horse_collars"], { coins: 2400, stone: 400, tools: 30 }, "Wagons from your outposts carry 30% more."),
  T("trade", "banking", "Banking", "🏦", 7, ["outpost_roads"], { coins: 4000, books: 35, stone: 300 }, "The town's savings earn interest: 1% of its coins every hour, up to 200."),
  T("trade", "bigger_holds", "Bigger Holds", "📦", 7, ["navigation"], { coins: 3800, planks: 350, tools: 50 }, "Every boat carries half as much again."),
  T("trade", "free_port", "Free Trade", "🕊️", 8, ["banking"], { coins: 6500, books: 50, cloth: 80 }, "Caravans and ports trade on terms 20% better.", "toll_roads"),
  T("trade", "toll_roads", "Toll Roads", "🪙", 8, ["banking"], { coins: 6500, stone: 600, books: 30 }, "Every road tile earns 2 coins an hour from travellers, up to 300.", "free_port"),
  T("trade", "caravanserai", "Caravanserai", "🐪", 9, ["banking"], { coins: 9000, stone: 700, books: 45, cloth: 100 }, "A third caravan can be on the road at once."),

  T("town", "bucket_chains", "Bucket Chains", "🪣", 1, [], { coins: 120, stone: 40 }, "Wells reach 2 tiles further."),
  T("town", "stone_levees", "Stone Levees", "🧱", 2, ["bucket_chains"], { coins: 250, stone: 120 }, "Levees hold the river back 2 tiles further."),
  T("town", "herb_lore", "Herb Lore", "🌿", 2, ["crop_rotation"], { coins: 250, grain: 60 }, "Herbalists tend twice as many of the ill."),
  T("town", "thick_walls", "Thick Walls", "🏠", 2, ["sharp_axes"], { coins: 300, planks: 80 }, "Cottages burn 30% less firewood in winter."),
  T("town", "granaries", "Granaries", "🏛️", 3, ["thick_walls"], { coins: 600, planks: 150 }, "Every store holds 25% more."),
  T("town", "town_criers", "Town Criers", "📣", 3, ["herb_lore"], { coins: 500, fish: 60 }, "A town that hears the news is happier: +5 mood."),
  T("town", "masonry", "Masonry", "🧱", 4, ["granaries"], { coins: 1000, stone: 300, planks: 80 }, "Builders finish everything 20% sooner."),
  T("town", "medicine", "Medicine", "⚕️", 5, ["herb_lore"], { coins: 1500, honey: 40, glass: 15 }, "Half as many people fall ill."),
  T("town", "crossbows", "Crossbows", "🏹", 5, ["masonry"], { coins: 1600, planks: 160, tools: 15 }, "Watchtowers give 40% more defence."),
  T("town", "paved_streets", "Street Sweepers", "🧹", 6, ["masonry"], { coins: 2600, stone: 600, tools: 25 }, "Clean streets: every home has 10 more harmony."),
  T("town", "archaeology", "Archaeology", "🏺", 7, ["paved_streets"], { coins: 3500, books: 25, tools: 40 }, "Explorers are back a third sooner, and visitors pay twice as much for each piece in the museum."),
  T("town", "builders_guild", "Builders' Guild", "👷", 7, ["masonry"], { coins: 5000, stone: 500, planks: 300, tools: 70 }, "A third crew of builders."),
  T("town", "town_guard", "Town Guard", "💂", 8, ["crossbows"], { coins: 6500, tools: 100, cloth: 60 }, "Drilled guards on the walls day and night: +60 defence.", "common_law"),
  T("town", "common_law", "Common Law", "⚖️", 8, ["crossbows"], { coins: 6500, books: 60, cloth: 40 }, "Fair courts for all: +6 mood, and no crew ever goes on strike.", "town_guard"),
  T("town", "golden_age", "A Golden Age", "👑", 10, ["archaeology", "builders_guild"], { coins: 20_000, books: 120, glass: 150, tools: 150, fine: 20 }, "The town at its height: every workplace makes 8% more and homes pay 8% more taxes."),
];

export const TECHS = Object.fromEntries(LIST.map((t) => [t.id, t])) as Record<TechId, Tech>;
export const TECH_ORDER = LIST.map((t) => t.id);
/** The most studies one town can finish: only one of each either-or pair. */
export const TECH_MOST = TECH_ORDER.length - LIST.filter((t) => t.or).length / 2;

export interface Study { id: TechId; startedAt: number; endsAt: number }
export interface Research {
  done: TechId[];
  current?: Study;
  /** The university's study, beside the Town Hall's. Moves up to `current` when that one ends. */
  second?: Study;
}

export const hasTech = (s: GameState, id: TechId) => s.research?.done.includes(id) ?? false;
/** The studies under way, the oldest first. */
export const studiesOf = (s: GameState): Study[] => [s.research?.current, s.research?.second].filter((x): x is Study => !!x);

// ---------------------------------------------------------------- university
/** Each level of a working university makes studies this much faster. */
export const UNIVERSITY_SPEED = 0.04;
/** Level of the university, if it stands, has staff and is not burning, flooded or on strike. */
export const universityLevel = (s: GameState) =>
  s.buildings.reduce((n, b) => (b.type === "university" && (b.workers ?? 0) > 0 && !b.fire && !b.flood && !b.strike ? Math.max(n, b.level) : n), 0);
export const universityStudyMult = (s: GameState) => 1 - UNIVERSITY_SPEED * universityLevel(s);
/** How many studies can run at once. */
export const studySlots = (s: GameState) => (universityLevel(s) > 0 ? 2 : 1);

/** Why this study cannot start now, or null. Does not check the cost. */
export function researchBlocker(s: GameState, id: TechId, townhallLevel: number): string | null {
  const t = TECHS[id], under = studiesOf(s);
  if (hasTech(s, id)) return "Already studied";
  if (under.some((x) => x.id === id)) return "Being studied now";
  if (t.or && (hasTech(s, t.or) || under.some((x) => x.id === t.or))) return `The town chose ${TECHS[t.or].name} instead`;
  if (under.length >= studySlots(s)) return "The scholars are busy with another study";
  if (townhallLevel < t.tier) return `Needs Town Hall level ${t.tier}`;
  const missing = t.needs.filter((n) => !hasTech(s, n));
  if (missing.length) return `Study ${missing.map((n) => TECHS[n].name).join(" and ")} first`;
  return null;
}
/** Studies that could start now, were there scholars and goods for them. */
export const openStudies = (s: GameState, townhallLevel: number) => {
  const free = { ...s, research: { done: s.research?.done ?? [] } } as GameState, under = studiesOf(s);
  return TECH_ORDER.filter((id) => !under.some((x) => x.id === id || TECHS[x.id].or === id) && researchBlocker(free, id, townhallLevel) === null);
};

/** Scholars stand idle while there is something they could begin. */
export const scholarsFree = (s: GameState, townhallLevel: number) => studiesOf(s).length < studySlots(s) && openStudies(s, townhallLevel).length > 0;

// ------------------------------------------------------------------- effects
/** Workshops that turn materials into goods. */
export const WORKSHOPS: BuildingType[] = ["bakery", "sawmill", "weaver", "brewery", "smithy", "glassworks", "jeweller", "printer"];

const OUTPUT: Partial<Record<BuildingType, [TechId, number][]>> = {
  farm: [["crop_rotation", 1.15], ["deep_ploughs", 1.25]],
  hopfarm: [["deep_ploughs", 1.25]],
  woodcutter: [["sharp_axes", 1.15]],
  fishery: [["fishing_nets", 1.25]],
  quarry: [["stonecutting", 1.2]],
  bakery: [["millstones", 1.2]],
  sawmill: [["wheelbarrows", 1.2]],
  apiary: [["beekeeping", 1.25]],
  sheepfarm: [["fine_fleece", 1.3]],
  weaver: [["spinning_wheels", 1.25]],
  smithy: [["blast_furnace", 1.25]],
  glassworks: [["glassblowing", 1.25]],
  mine: [["deep_mining", 1.25]],
  printer: [["printing_press", 1.3]],
  jeweller: [["gem_cutting", 1.35]],
};
for (const w of WORKSHOPS) (OUTPUT[w] ??= []).push(["manufactories", 1.2]);

/** The studies that raise this kind of workplace's output, as [study, multiplier], whether or not they are done. */
export const techBoosts = (type: BuildingType): [TechId, number][] => [...(OUTPUT[type] ?? []), ...(BUILDINGS[type].workers ? [["golden_age", GOLDEN] as [TechId, number]] : [])];
const GOLDEN = 1.08;

/** What finished studies do to a workplace's output (season included). */
export function techOutput(s: GameState, type: BuildingType, seasonIndex: number) {
  let m = seasonFactor(s, type, seasonIndex);
  if (s.research?.done.length) for (const [id, k] of techBoosts(type)) if (hasTech(s, id)) m *= k;
  return m;
}

const UNDER_GLASS: BuildingType[] = ["orchard", "hopfarm", "apiary"];
/** The season's multiplier after studies: some fields no longer rest. */
export function seasonFactor(s: GameState, type: BuildingType, seasonIndex: number): number {
  const m = seasonOutput(type, seasonIndex), season = SEASONS[seasonIndex];
  if (season === "winter") {
    if (type === "fishery" && hasTech(s, "ice_fishing")) return 1;
    if (type === "farm" && hasTech(s, "winter_wheat")) return 0.5;
    if (UNDER_GLASS.includes(type) && hasTech(s, "glasshouses")) return 0.4;
  }
  return type === "orchard" && season === "spring" && hasTech(s, "grafting") ? 0.8 : m;
}

export const wellBonus = (s: GameState) => (hasTech(s, "bucket_chains") ? 2 : 0);
export const leveeBonus = (s: GameState) => (hasTech(s, "stone_levees") ? 2 : 0);
export const careMult = (s: GameState) => (hasTech(s, "herb_lore") ? 2 : 1);
export const firewoodMult = (s: GameState) => (hasTech(s, "thick_walls") ? 0.7 : 1);
export const storageMult = (s: GameState) => (hasTech(s, "granaries") ? 1.25 : 1) * stewardRoom(s);
export const payMult = (s: GameState) => (hasTech(s, "trade_charter") ? 1.2 : 1) * pathPayMult(s) * stewardPay(s) * guildWonderPay(s);
export const TOWN_CRIERS_MOOD = 5;
export const COMMON_LAW_MOOD = 6;
/** Materials a workshop uses for the same goods. */
export const materialMult = (s: GameState, type: BuildingType) => (WORKSHOPS.includes(type) && hasTech(s, "thrift") ? 0.8 : 1);
export const smokeTechMult = (s: GameState) => (hasTech(s, "chimneys") ? 0.5 : 1);
export const illnessMult = (s: GameState) => (hasTech(s, "medicine") ? 0.5 : 1);
export const buildTechMult = (s: GameState) => (hasTech(s, "masonry") ? 0.8 : 1);
export const streetHarmony = (s: GameState) => (hasTech(s, "paved_streets") ? 10 : 0);
export const towerMult = (s: GameState) => (hasTech(s, "crossbows") ? 1.4 : 1);
export const guardDefence = (s: GameState) => (hasTech(s, "town_guard") ? 60 : 0);
export const haulBonus = (s: GameState) => (hasTech(s, "horse_collars") ? 0.06 : 0);
export const sailMult = (s: GameState) => (hasTech(s, "navigation") ? 0.75 : 1);
export const cargoMult = (s: GameState) => (hasTech(s, "bigger_holds") ? 1.5 : 1);
export const wagonMult = (s: GameState) => (hasTech(s, "outpost_roads") ? 1.3 : 1);
export const termsMult = (s: GameState) => (hasTech(s, "free_port") ? 1.2 : 1);
export const relicPayMult = (s: GameState) => (hasTech(s, "archaeology") ? 2 : 1);
export const exploreMult = (s: GameState) => (hasTech(s, "archaeology") ? 2 / 3 : 1);
export const techTaxMult = (s: GameState) => (hasTech(s, "golden_age") ? GOLDEN : 1);
/** Drought output, unprepared or prepared, after irrigation. */
export const droughtMult = (s: GameState, m: number) => (hasTech(s, "irrigation") ? (m >= 0.9 ? 1 : 1 - (1 - m) / 2) : m);

export const INTEREST = 0.01, INTEREST_CAP = 200, TOLL = 2, TOLL_CAP = 300;
/** Coins an hour from interest on `coins` in the treasury and from tolls. */
export function techIncome(s: GameState, coins: number) {
  if (!s.research?.done.length) return 0;
  const interest = hasTech(s, "banking") ? Math.min(INTEREST_CAP, coins * INTEREST) : 0;
  const tolls = hasTech(s, "toll_roads") ? Math.min(TOLL_CAP, TOLL * s.buildings.reduce((n, b) => n + (b.type === "road" ? 1 : 0), 0)) : 0;
  return interest + tolls;
}

/** Finish the studies whose time has come. Mutates `s`; returns what was finished. */
export function resolveResearch(s: GameState, t: number): TechId[] {
  const over = studiesOf(s).filter((x) => x.endsAt <= t).sort((a, b) => a.endsAt - b.endsAt).map((x) => x.id);
  if (!over.length) return [];
  const [current, second] = studiesOf(s).filter((x) => x.endsAt > t);
  s.research = { done: [...s.research!.done, ...over], ...(current ? { current } : {}), ...(second ? { second } : {}) };
  return over;
}
