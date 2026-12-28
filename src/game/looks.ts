// The town dressed to its owner's taste: roof colours, banners and doorsteps
// for one building, a street or every building of a kind; figures for statues
// and fountains; and ornaments, some of them won in the scenarios. Looks change
// nothing but the town's beauty, and that only a little. Pure.

import { advance, analyze, type Analysis, type Building, type GameState } from "./sim";
import { BUILDINGS, type BuildingType } from "./config";
import { streetOf } from "./streets";
import type { Result } from "./commands";
import type { ScenarioId } from "./scenarios";
import type { MarvelId } from "./journey";
import type { ContestId } from "./tour";
import type { FeastId } from "./calendar";

/** Colours for roofs and cloth: hue in degrees, saturation and brightness of a middling tile. */
export const HUES = {
  red: { name: "Brick red", hsv: [358, 0.72, 0.56] }, honey: { name: "Honey", hsv: [36, 0.7, 0.72] }, green: { name: "Moss green", hsv: [130, 0.5, 0.42] }, teal: { name: "Sea teal", hsv: [178, 0.55, 0.5] },
  blue: { name: "Slate blue", hsv: [205, 0.62, 0.5] }, violet: { name: "Plum", hsv: [282, 0.42, 0.48] }, rose: { name: "Rose", hsv: [342, 0.42, 0.74] }, chalk: { name: "Chalk", hsv: [38, 0.12, 0.82] },
  slate: { name: "Grey slate", hsv: [225, 0.2, 0.4] }, soot: { name: "Soot black", hsv: [232, 0.16, 0.24] },
} as const satisfies Record<string, { name: string; hsv: readonly [number, number, number] }>;
export type Hue = keyof typeof HUES;
export const HUE_IDS = Object.keys(HUES) as Hue[];

export const FLAGS = { pole: "A tall flag", cloth: "A long banner", bunting: "Bunting" } as const;
export type Flag = keyof typeof FLAGS;
export const STEPS = { pots: "Flower pots", lanterns: "Two lanterns", barrels: "Barrels and apples", topiary: "Clipped trees", bench: "A bench, with cat" } as const;
export type Step = keyof typeof STEPS;

/** What a building wears: left out, it is as it was built. */
export interface Dress { roof?: Hue; flag?: Flag; hue?: Hue; step?: Step }
export type Part = "roof" | "flag" | "step";
export const PARTS: Part[] = ["roof", "flag", "step"];

/** Buildings with a roof to paint, and those with a front to dress. */
const FRONTED = new Set<BuildingType>(["townhall", "house", "townhouse", "manor", "bakery", "sawmill", "warehouse", "herbalist", "weaver", "brewery", "smithy", "school", "jeweller", "tavern", "museum", "university", "chapel", "watchhouse", "fishery", "glassworks", "printer"]);
const ROOFED = new Set<BuildingType>([...[...FRONTED].filter((t) => t !== "glassworks" && t !== "printer"), "woodcutter", "dairy", "watchtower", "watermill", "barracks", "range", "theatre", "lodge", "tradepost", "well", "landing", "harbour", "shipyard"]);
export const wears = (type: BuildingType, part: Part) => (part === "roof" ? ROOFED : FRONTED).has(type);
export const canDress = (type: BuildingType) => ROOFED.has(type) || FRONTED.has(type);

/** Coins for one building, by its size. */
const PRICE: Record<Part, number> = { roof: 15, flag: 10, step: 8 };

export type Scope = "one" | "street" | "kind";
export const SCOPES: Scope[] = ["one", "street", "kind"];

/** The buildings along the longest street this one stands on. */
export function alongStreet(s: GameState, a: Pick<Analysis, "occupancy">, id: number): Building[] {
  const b = s.buildings.find((o) => o.id === id);
  if (!b) return [];
  const beside = (o: Building, p: Building) => {
    const n = BUILDINGS[o.type].size, inX = p.x >= o.x && p.x < o.x + n, inY = p.y >= o.y && p.y < o.y + n;
    return (inX && (p.y === o.y - 1 || p.y === o.y + n)) || (inY && (p.x === o.x - 1 || p.x === o.x + n));
  };
  let street: Building[] = [];
  for (const r of s.buildings) if (r.type === "road" && r.level >= 1 && beside(b, r)) {
    const run = streetOf(s, a, r.id);
    if (run.length > street.length) street = run;
  }
  return s.buildings.filter((o) => o.id === id || street.some((r) => o.type !== "road" && beside(o, r)));
}

/** What a change of look would cost, and whom it would touch. `want` holds only the part being changed; an empty one takes it off, for nothing. */
export function dressPlan(s: GameState, a: Pick<Analysis, "occupancy">, id: number, part: Part, want: Dress, scope: Scope) {
  const b = s.buildings.find((o) => o.id === id);
  if (!b) return { ids: [] as number[], coins: 0 };
  const pool = scope === "one" ? [b] : scope === "street" ? alongStreet(s, a, id) : s.buildings.filter((o) => o.type === b.type);
  const same = (d: Dress = {}) => d[part] === want[part] && (part !== "flag" || !want.flag || d.hue === want.hue);
  const ids = pool.filter((o) => o.level >= 1 && wears(o.type, part) && !same(o.dress));
  return { ids: ids.map((o) => o.id), coins: want[part] ? ids.reduce((n, o) => n + PRICE[part] * BUILDINGS[o.type].size, 0) : 0 };
}

/** Is this a look the game knows? (For commands from outside.) */
const known = (part: Part, want: Dress) => !want[part] || (part === "roof" ? Object.hasOwn(HUES, want.roof!) : part === "step" ? Object.hasOwn(STEPS, want.step!) : Object.hasOwn(FLAGS, want.flag!) && !!want.hue && Object.hasOwn(HUES, want.hue));

export function dressUp(state: GameState, id: number, part: Part, want: Dress, scope: Scope, now: number): Result {
  if (!known(part, want)) return { ok: false, error: "No such look" };
  const s = advance(state, now), plan = dressPlan(s, analyze(s), id, part, want, scope);
  if (!plan.ids.length) return { ok: false, error: "It looks like that already" };
  if (s.resources.coins < plan.coins) return { ok: false, error: "Not enough coins" };
  const next = structuredClone(s), ids = new Set(plan.ids);
  next.resources.coins -= plan.coins;
  for (const b of next.buildings) if (ids.has(b.id)) {
    const d: Dress = { ...b.dress };
    delete d[part];
    if (part === "flag") delete d.hue;
    if (want[part]) Object.assign(d, part === "flag" ? { flag: want.flag, hue: want.hue } : { [part]: want[part] });
    if (Object.keys(d).length) b.dress = d; else delete b.dress;
  }
  return { ok: true, state: next };
}

export interface Form { name: string; /** Its sprite; "season" follows the year. */ key: string; /** The scenario that must be won for it. */ prize?: ScenarioId; /** The saleroom's rarity it is. */ rare?: import("./saleroom").RarityId; /** The feast of the year that leaves it (calendar.ts). */ kept?: FeastId; /** The river journey that brings it home (journey.ts). */ find?: MarvelId; /** The weekend contest it is the cup of (tour.ts). */ cup?: ContestId }
/** What can stand on a plinth, in a basin, or on a tile of its own. The first of each is what a new one gets. */
export const FORMS: Partial<Record<BuildingType, Record<string, Form>>> = {
  statue: { founder: { name: "The founder", key: "statue" }, rider: { name: "The rider", key: "statue_rider" }, lion: { name: "The lion", key: "statue_lion" }, miller: { name: "The miller", key: "statue_miller" } },
  fountain: { plain: { name: "Stone basin", key: "fountain" }, dolphins: { name: "Dolphins", key: "fountain_dolphins" }, tiers: { name: "Three bowls", key: "fountain_tiers" }, lily: { name: "Lily pool", key: "fountain_lily" } },
  ornament: {
    bench: { name: "Bench and lamp", key: "orn_bench" }, birdbath: { name: "Bird bath", key: "orn_birdbath" }, sundial: { name: "Sundial", key: "orn_sundial" }, topiary: { name: "Clipped peacock", key: "orn_topiary" },
    arch: { name: "Rose arch", key: "orn_arch" }, lanterns: { name: "Lantern tree", key: "orn_lanterns" }, season: { name: "Changes with the season", key: "season" },
    ark: { name: "The ark", key: "won_ark", prize: "drowned" }, shield: { name: "Shields of the wall", key: "won_shield", prize: "siege" }, hearth: { name: "The kept fire", key: "won_hearth", prize: "hunger" },
    bell: { name: "The fire bell", key: "won_bell", prize: "fire" }, herbs: { name: "The mortar", key: "won_herbs", prize: "plague" }, cup: { name: "The crown's cup", key: "won_cup", prize: "rival" }, glass: { name: "The hourglass", key: "won_glass", prize: "daily" },
    oar: { name: "The Golden Oar", key: "tour_race", cup: "race" }, arrow: { name: "The Golden Arrow", key: "tour_arrow", cup: "arrow" }, ladle: { name: "The Golden Ladle", key: "tour_cook", cup: "cook" },
    swing: { name: "The May swing", key: "keep_blossom", kept: "blossom" }, sunstone: { name: "The sun that stayed up", key: "keep_midsummer", kept: "midsummer" }, hare: { name: "The hare in the moon", key: "keep_moon", kept: "moon" }, stonelight: { name: "The light that came home", key: "keep_lantern", kept: "lantern" },
    lily: { name: "Blue river lily", key: "cur_lily", find: "lily" }, heron: { name: "Tame herons", key: "cur_heron", find: "heron" }, pipes: { name: "Singing pipes", key: "cur_pipes", find: "pipes" }, otters: { name: "Three otters", key: "cur_otters", find: "otters" },
    pine: { name: "Cloud pine", key: "cur_pine", find: "pine" }, ram: { name: "Stone ram", key: "cur_ram", find: "ram" }, crystal: { name: "Falls crystal", key: "cur_crystal", find: "crystal" }, cascade: { name: "Little cascade", key: "cur_cascade", find: "cascade" },
    moonflower: { name: "Moonflowers", key: "cur_moonflower", find: "moonflower" }, tortoise: { name: "Garden tortoise", key: "cur_tortoise", find: "tortoise" }, moongate: { name: "Moon gate", key: "cur_moongate", find: "moongate" }, dragon: { name: "Dragon prow", key: "cur_dragon", find: "dragon" },
    // Won in the saleroom (saleroom.ts): there is one of each.
    rare_peacock: { name: "The enamel peacock", key: "rare_peacock", rare: "peacock" }, rare_sphere: { name: "The brass heavens", key: "rare_sphere", rare: "sphere" }, rare_elephant: { name: "The jade elephant", key: "rare_elephant", rare: "elephant" }, rare_clock: { name: "The moon clock", key: "rare_clock", rare: "clock" }, rare_tree: { name: "The silver tree", key: "rare_tree", rare: "tree" }, rare_whale: { name: "The bronze whale", key: "rare_whale", rare: "whale" },
    rare_swan: { name: "The silver swan", key: "rare_swan", rare: "swan" }, rare_egg: { name: "The jewelled egg", key: "rare_egg", rare: "egg" }, rare_harp: { name: "The golden harp", key: "rare_harp", rare: "harp" }, rare_chess: { name: "The giants' chess set", key: "rare_chess", rare: "chess" }, rare_pearl: { name: "The great pearl", key: "rare_pearl", rare: "pearl" }, rare_ship: { name: "The silver ship", key: "rare_ship", rare: "ship" },
    // Not sold: for the whole night sky (night.ts).
    rare_stargazer: { name: "The stargazer", key: "rare_stargazer", rare: "stargazer" },
  },
};
const CARVE = 60;
/** Ornaments are swapped for nothing; a new figure or basin has to be carved. */
export const formCost = (type: BuildingType) => (type === "ornament" ? 0 : CARVE);
/** What the next ornament built will be: the last thing won in the saleroom or brought by the river boat, while it waits for a place. */
export function nextOrnament(s: GameState): { id: string; form: Form } | null {
  const id = s.sale?.fresh ? `rare_${s.sale.fresh}` : s.upriver?.fresh;
  return id && FORMS.ornament?.[id] ? { id, form: FORMS.ornament[id] } : null;
}

export function formOf(b: Pick<Building, "type" | "form">): { id: string; form: Form } | null {
  const all = FORMS[b.type];
  if (!all) return null;
  const id = b.form && Object.hasOwn(all, b.form) ? b.form : Object.keys(all)[0];
  return { id, form: all[id] };
}

/** Prizes the player has won in the scenarios, brought home. They are kept outside the town's save, so the page hands them in. */
export const keepPrizes = (s: GameState, won: ScenarioId[]): GameState => (won.every((id) => s.prizes?.includes(id)) ? s : { ...s, prizes: [...new Set([...(s.prizes ?? []), ...won])] });

export function setForm(state: GameState, id: number, form: string, now: number): Result {
  const s = advance(state, now), b = s.buildings.find((o) => o.id === id), all = b && FORMS[b.type];
  if (!b || !all || !Object.hasOwn(all, form)) return { ok: false, error: "No such thing to put up" };
  if (b.level < 1) return { ok: false, error: "Wait until it is built" };
  if (formOf(b)!.id === form) return { ok: false, error: "It looks like that already" };
  const f = all[form], coins = formCost(b.type);
  if (f.prize && !s.prizes?.includes(f.prize)) return { ok: false, error: "Win a star in its scenario first" };
  if (f.find && !s.upriver?.found.includes(f.find)) return { ok: false, error: "The river boat has to bring it home first" };
  if (f.kept && !s.keepsakes?.[f.kept]) return { ok: false, error: "Hear the story of its feast first" };
  if (f.rare && !s.sale?.own.includes(f.rare)) return { ok: false, error: "It has to be won in the saleroom first" };
  if (f.rare && s.buildings.some((o) => o.type === b.type && o.form === form)) return { ok: false, error: "There is only one of it, and it stands somewhere else" };
  if (f.cup && !s.cups?.[f.cup]) return { ok: false, error: "Win its weekend contest first" };
  if (s.resources.coins < coins) return { ok: false, error: "Not enough coins" };
  const next = structuredClone(s);
  next.resources.coins -= coins;
  next.buildings.find((o) => o.id === id)!.form = form;
  return { ok: true, state: next };
}

const EACH = 0.05, MOST = 2;
/** A dressed town is a little lovelier: EACH for every banner or doorstep, up to MOST. Paint alone counts for nothing. */
export const dressBeauty = (s: GameState) => Math.min(MOST, s.buildings.reduce((n, b) => n + (b.dress ? (b.dress.flag ? EACH : 0) + (b.dress.step ? EACH : 0) : 0), 0));
