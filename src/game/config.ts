// Static game data. Pure data, no logic: the client and (later) the server
// both read it, so balance changes happen in one place.

export const RESOURCES = ["coins", "wood", "stone", "grain", "planks", "bread", "fish", "wool", "cloth", "hops", "ale", "iron", "tools", "fine", "glass", "books", "fruit", "honey", "cheese"] as const;
export type Resource = (typeof RESOURCES)[number];
export type ResourceBag = Partial<Record<Resource, number>>;

export const RESOURCE_META: Record<Resource, { label: string; color: string; icon: string }> = {
  coins: { label: "Coins", color: "#f5c542", icon: "●" },
  wood: { label: "Wood", color: "#a7703f", icon: "▮" },
  stone: { label: "Stone", color: "#9aa3ad", icon: "◆" },
  grain: { label: "Grain", color: "#e6c86e", icon: "✱" },
  planks: { label: "Planks", color: "#d49a5c", icon: "▤" },
  bread: { label: "Bread", color: "#d9893b", icon: "◗" },
  fish: { label: "Fish", color: "#6fb3d9", icon: "≈" },
  wool: { label: "Wool", color: "#ece6d6", icon: "☁" },
  cloth: { label: "Cloth", color: "#d16b8f", icon: "▦" },
  hops: { label: "Hops", color: "#8cc152", icon: "♣" },
  ale: { label: "Ale", color: "#e0a63a", icon: "◒" },
  iron: { label: "Iron", color: "#8d99a8", icon: "⬣" },
  tools: { label: "Tools", color: "#c9d1db", icon: "⚒" },
  fine: { label: "Fine goods", color: "#f0d78c", icon: "✦" },
  glass: { label: "Glass", color: "#8fd3e8", icon: "◇" },
  books: { label: "Books", color: "#b07a52", icon: "▥" },
  fruit: { label: "Fruit", color: "#e8695a", icon: "❦" },
  honey: { label: "Honey", color: "#f2ab2e", icon: "⬡" },
  cheese: { label: "Cheese", color: "#f6cf62", icon: "◔" },
};
/** Goods every town has from the start; the top bar shows the rest only once the town makes or holds them. */
export const BASIC_RESOURCES: Resource[] = ["coins", "wood", "stone", "grain", "planks", "bread", "fish"];

export const MAP_SIZE = 72;
/** The map was this big at first. It grew to the south and east only, so the old squares and plots keep their places and their numbers (land.ts, terrain.ts). */
export const OLD_MAP = 48;

export type Terrain = "grass" | "forest" | "rock" | "water";

export type BuildingType =
  | "townhall"
  | "house"
  | "road"
  | "bridge"
  | "watermill"
  | "landing"
  | "woodcutter"
  | "quarry"
  | "farm"
  | "sawmill"
  | "bakery"
  | "warehouse"
  | "garden"
  | "fountain"
  | "well"
  | "herbalist"
  | "levee"
  | "fishery"
  | "flowerbed"
  | "wall"
  | "drain"
  | "aqueduct"
  | "bathhouse"
  | "chapel"
  | "lodge"
  | "banner"
  | "ornament"
  | "statue"
  | "tradepost"
  | "townhouse"
  | "manor"
  | "sheepfarm"
  | "dairy"
  | "weaver"
  | "hopfarm"
  | "bank"
  | "pottery"
  | "vineyard"
  | "brewery"
  | "mine"
  | "smithy"
  | "school"
  | "watchtower"
  | "watchhouse"
  | "theatre"
  | "siege"
  | "barracks"
  | "range"
  | "gardens"
  | "colossus"
  | "observatory"
  | "balloon"
  | "bandstand"
  | "maze"
  | "clock"
  | "glassworks"
  | "jeweller"
  | "printer"
  | "stables"
  | "tavern"
  | "harbour"
  | "shipyard"
  | "museum"
  | "trophyhall"
  | "university"
  | "orchard"
  | "apiary"
  | "midwinter"
  | "park"
  | "cathedral"
  | "palace"
  | "lighthouse"
  // The second settlement's own (holding.ts); never offered in the town.
  | "vcottage" | "vgarden" | "vgreen" | "vlookout" | "vjetty" | "vsalt" | "vkiln" | "vboats" | "vgoats" | "vadit" | "vinn" | "vmules"
  // The shared island's own (isle.ts).
  | "kcabin" | "korchard" | "ksmokery" | "khives" | "kloom" | "klight" | "kglade";

/** Per-hour rates at level 1; scaled by `levelScale(level)`. */
export interface BuildingDef {
  type: BuildingType;
  name: string;
  blurb: string;
  size: number; // square footprint
  maxLevel: number;
  /** Town Hall level needed to build level 1. */
  unlockAt: number;
  cost: ResourceBag; // level 1 cost; upgrade to L costs cost * costScale(L)
  buildSeconds: number; // level 1; scaled by timeScale(L)
  produces?: ResourceBag;
  consumes?: ResourceBag;
  workers?: number;
  residents?: number;
  storage?: number;
  /** Harmony radiated to tiles within `harmonyRadius` (Chebyshev distance). */
  harmony?: number;
  harmonyRadius?: number;
  /** A well puts out fires in buildings within this many tiles (Chebyshev). */
  douses?: number;
  /** Watchmen here keep an eye on everything within this many tiles (watch.ts). */
  watches?: number;
  /** Keeps spring floods out of buildings with fewer than this many empty tiles between (see floods.ts). */
  holds?: number;
  /** Sick residents a full crew tends at level 1 (scaled by level and staffing); they recover faster. */
  heals?: number;
  /** Terrain that boosts output when within radius 2 of the footprint. */
  likes?: Terrain;
  needsRoad: boolean;
  /** Decorations: mood points toward the town's beauty (see BEAUTY_CAP). */
  beauty?: number;
  /** Must be built with water within one tile of its footprint (on the riverbank). */
  onWater?: boolean;
  /** Free to place limit (e.g. one town hall). */
  limit?: number;
}

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  townhall: {
    type: "townhall", name: "Town Hall", blurb: "Heart of the town. Its level unlocks new buildings and raises storage.",
    size: 3, maxLevel: 10, unlockAt: 0, cost: { coins: 400, wood: 300, stone: 250 }, buildSeconds: 120,
    produces: { coins: 20 }, storage: 1000, residents: 4, needsRoad: false, limit: 1,
  },
  house: {
    type: "house", name: "Cottage", blurb: "Homes residents who work your buildings and pay taxes. Eats bread and fish; harmony nearby raises taxes.",
    size: 2, maxLevel: 10, unlockAt: 1, cost: { coins: 60, wood: 40 }, buildSeconds: 20,
    produces: { coins: 30 }, consumes: { bread: 6 }, residents: 6, needsRoad: true,
  },
  road: {
    type: "road", name: "Road", blurb: "Connects buildings to the Town Hall. Unconnected buildings stand idle. It can cut through forest (20 coins a square) and rock (40). Tap a finished road to pave its street.",
    size: 1, maxLevel: 1, unlockAt: 1, cost: { coins: 5 }, buildSeconds: 0, needsRoad: false,
  },
  bridge: {
    type: "bridge", name: "Bridge", blurb: "Carries a road over the water, so the town can grow on the far bank. Drag from the bank across to the other side: each tile is one span. It costs more than road, but joins up with it. Barges pass under it, and it never floods.",
    size: 1, maxLevel: 1, unlockAt: 2, cost: { coins: 60, stone: 15, planks: 10 }, buildSeconds: 0, needsRoad: false,
  },
  watermill: {
    type: "watermill", name: "Watermill", blurb: "Its wheel drives the machines in every bakery, sawmill, weaver, smithy and printer within 4 tiles: 15% more from each, and more as the mill grows. It makes nothing itself. Two mills do not add up. The river must run past its front left or right side, and the wheel stands still while the river is frozen in winter.",
    size: 2, maxLevel: 10, unlockAt: 3, cost: { coins: 260, stone: 90, planks: 60 }, buildSeconds: 90,
    workers: 2, onWater: true, needsRoad: true,
  },
  landing: {
    type: "landing", name: "Barge landing", blurb: "The trading barge calls here: fill its crates before it leaves, and it brings building materials home. With two landings, working barges run between them, and makers of raw goods within 5 tiles turn out 10% more. Nothing sails in winter. Must stand on the river.",
    size: 2, maxLevel: 5, unlockAt: 3, cost: { coins: 180, planks: 70, stone: 20 }, buildSeconds: 60,
    workers: 2, onWater: true, needsRoad: true,
  },
  woodcutter: {
    type: "woodcutter", name: "Woodcutter", blurb: "Fells timber. +15% per forest tile within 2 tiles.",
    size: 2, maxLevel: 10, unlockAt: 1, cost: { coins: 80 }, buildSeconds: 30,
    produces: { wood: 60 }, workers: 4, likes: "forest", needsRoad: true,
  },
  quarry: {
    type: "quarry", name: "Quarry", blurb: "Cuts stone. +15% per rock tile within 2 tiles.",
    size: 2, maxLevel: 10, unlockAt: 1, cost: { coins: 100, wood: 40 }, buildSeconds: 40,
    produces: { stone: 55 }, workers: 5, likes: "rock", needsRoad: true,
  },
  farm: {
    type: "farm", name: "Farm", blurb: "Grows grain. +15% per water tile within 2 tiles.",
    size: 3, maxLevel: 10, unlockAt: 1, cost: { coins: 90, wood: 50 }, buildSeconds: 40,
    produces: { grain: 70 }, workers: 4, likes: "water", needsRoad: true,
  },
  bakery: {
    type: "bakery", name: "Bakery", blurb: "Bakes grain into bread to feed cottages.",
    size: 2, maxLevel: 10, unlockAt: 2, cost: { coins: 150, wood: 80, stone: 40 }, buildSeconds: 60,
    produces: { bread: 40 }, consumes: { grain: 50 }, workers: 3, needsRoad: true,
  },
  sawmill: {
    type: "sawmill", name: "Sawmill", blurb: "Saws wood into planks for advanced construction.",
    size: 2, maxLevel: 10, unlockAt: 2, cost: { coins: 160, wood: 60, stone: 60 }, buildSeconds: 60,
    produces: { planks: 25 }, consumes: { wood: 50 }, workers: 4, needsRoad: true,
  },
  warehouse: {
    type: "warehouse", name: "Warehouse", blurb: "Raises the storage cap of every resource.",
    size: 2, maxLevel: 10, unlockAt: 2, cost: { coins: 120, wood: 100, stone: 60 }, buildSeconds: 50,
    storage: 1000, workers: 1, needsRoad: true,
  },
  tradepost: {
    type: "tradepost", name: "Trading Post", blurb: "Opens the road to neighbouring towns: build bridges and run trade routes. A builders' merchant sells wood, stone and planks here for coins.",
    size: 2, maxLevel: 1, unlockAt: 3, cost: { coins: 400, planks: 80, stone: 80 }, buildSeconds: 120,
    workers: 2, needsRoad: true,
  },
  garden: {
    type: "garden", name: "Garden", blurb: "Radiates +10 harmony within 2 tiles.",
    size: 1, maxLevel: 5, unlockAt: 1, cost: { coins: 40, wood: 10 }, buildSeconds: 10,
    harmony: 10, harmonyRadius: 2, needsRoad: false, beauty: 0.5,
  },
  fountain: {
    type: "fountain", name: "Fountain", blurb: "Radiates +25 harmony within 3 tiles.",
    size: 2, maxLevel: 5, unlockAt: 3, cost: { coins: 200, stone: 120, planks: 30 }, buildSeconds: 90,
    harmony: 25, harmonyRadius: 3, needsRoad: false, beauty: 2,
  },
  flowerbed: {
    type: "flowerbed", name: "Flower Bed", blurb: "A splash of colour: +5 harmony within 1 tile. Every decoration also adds to the town's beauty (mood).",
    size: 1, maxLevel: 3, unlockAt: 1, cost: { coins: 20, wood: 5 }, buildSeconds: 5,
    harmony: 5, harmonyRadius: 1, needsRoad: false, beauty: 0.5,
  },
  banner: {
    type: "banner", name: "Banner", blurb: "The town's colours: +8 harmony within 2 tiles, and beauty for the mood.",
    size: 1, maxLevel: 3, unlockAt: 2, cost: { coins: 60, wood: 20, planks: 10 }, buildSeconds: 15,
    harmony: 8, harmonyRadius: 2, needsRoad: false, beauty: 1,
  },
  ornament: {
    type: "ornament", name: "Ornament", blurb: "A bench, a sundial, a rose arch or whatever else you like: +8 harmony within 2 tiles. Tap it once it stands to choose what it is. Some can only be won, in the scenarios or the weekend contest or the saleroom, or brought home by the river boat.",
    size: 1, maxLevel: 1, unlockAt: 2, cost: { coins: 60, planks: 10 }, buildSeconds: 10,
    harmony: 8, harmonyRadius: 2, needsRoad: false, beauty: 1,
  },
  statue: {
    type: "statue", name: "Statue", blurb: "A founder in stone: +18 harmony within 3 tiles, and much beauty for the mood.",
    size: 1, maxLevel: 5, unlockAt: 2, cost: { coins: 180, stone: 120 }, buildSeconds: 60,
    harmony: 18, harmonyRadius: 3, needsRoad: false, beauty: 2,
  },
  well: {
    type: "well", name: "Well", blurb: "Puts out fires within 3 tiles before they do any harm. Summer is fire season.",
    size: 1, maxLevel: 1, unlockAt: 1, cost: { coins: 50, stone: 20 }, buildSeconds: 15,
    douses: 3, needsRoad: false,
  },
  herbalist: {
    type: "herbalist", name: "Herbalist", blurb: "Tends the sick: with a full crew, nurses up to 6 ill residents back to work four times as fast. Winter is sickness season.",
    size: 2, maxLevel: 10, unlockAt: 1, cost: { coins: 120, wood: 60, stone: 20 }, buildSeconds: 45,
    workers: 2, heals: 6, needsRoad: true,
  },
  fishery: {
    type: "fishery", name: "Fishery", blurb: "Catches fish from the river: food for cottages, who eat it alongside bread (a varied diet cheers them) or instead of it. Must stand on the riverbank. +15% per water tile within 2 tiles.",
    size: 2, maxLevel: 10, unlockAt: 1, cost: { coins: 100, wood: 60 }, buildSeconds: 40,
    produces: { fish: 30 }, workers: 2, likes: "water", onWater: true, needsRoad: true,
  },
  townhouse: {
    type: "townhouse", name: "Townhouse", blurb: "Homes burghers. They work like anyone and eat bread and fish, but pay far more taxes when the town can sell them cloth and ale: without either, less than half.",
    size: 2, maxLevel: 10, unlockAt: 4, cost: { coins: 300, stone: 100, planks: 60 }, buildSeconds: 90,
    produces: { coins: 110 }, consumes: { bread: 8, cloth: 3, ale: 3 }, residents: 8, needsRoad: true,
  },
  manor: {
    type: "manor", name: "Merchant's House", blurb: "Homes merchants, the town's richest class. They pay three times a townhouse's taxes, but only when the town can sell them ale, books, glass and fine goods: without them, less than half.",
    size: 2, maxLevel: 10, unlockAt: 7, cost: { coins: 900, stone: 250, planks: 120, glass: 40 }, buildSeconds: 150,
    produces: { coins: 330 }, consumes: { bread: 10, ale: 3, books: 2, glass: 2, fine: 0.5 }, residents: 10, needsRoad: true,
  },
  sheepfarm: {
    type: "sheepfarm", name: "Sheep Farm", blurb: "Grazes sheep for wool. Spring shearing gives the most. The sheep are real: lambs come in spring, and all winter they eat grain.",
    size: 3, maxLevel: 10, unlockAt: 4, cost: { coins: 200, wood: 120, planks: 30 }, buildSeconds: 60,
    produces: { wool: 40 }, workers: 3, needsRoad: true,
  },
  dairy: {
    type: "dairy", name: "Dairy", blurb: "Milks its cows and makes cheese, a treat every home enjoys and markets pay well for. It comes with 6 cows. Calves are born each spring while there is room; in winter the herd eats grain, and a hungry winter costs cows.",
    size: 3, maxLevel: 10, unlockAt: 3, cost: { coins: 260, wood: 100, planks: 30 }, buildSeconds: 70,
    produces: { cheese: 14 }, workers: 3, needsRoad: true,
  },
  weaver: {
    type: "weaver", name: "Weaver", blurb: "Weaves wool into cloth for the burghers' townhouses.",
    size: 2, maxLevel: 10, unlockAt: 4, cost: { coins: 250, wood: 80, planks: 60 }, buildSeconds: 75,
    produces: { cloth: 20 }, consumes: { wool: 40 }, workers: 3, needsRoad: true,
  },
  hopfarm: {
    type: "hopfarm", name: "Hop Garden", blurb: "Grows hops for ale, most at the autumn harvest and none in winter. +15% per water tile within 2 tiles.",
    size: 2, maxLevel: 10, unlockAt: 4, cost: { coins: 180, wood: 100 }, buildSeconds: 50,
    produces: { hops: 40 }, workers: 3, likes: "water", needsRoad: true,
  },
  brewery: {
    type: "brewery", name: "Brewery", blurb: "Brews hops and grain into ale for the burghers' townhouses.",
    size: 2, maxLevel: 10, unlockAt: 4, cost: { coins: 280, wood: 80, stone: 80, planks: 40 }, buildSeconds: 75,
    produces: { ale: 20 }, consumes: { hops: 30, grain: 20 }, workers: 3, needsRoad: true,
  },
  pottery: {
    type: "pottery", name: "Pottery", blurb: "Throws clay into plates, jugs and jars, fired with wood and stone. Homes within 7 tiles that eat off its plates pay 7% more tax, and 1% more for each level. It sells a few pots as well.",
    size: 2, maxLevel: 10, unlockAt: 4, cost: { coins: 420, wood: 120, stone: 120, planks: 40 }, buildSeconds: 90,
    produces: { coins: 30 }, consumes: { wood: 10, stone: 10 }, workers: 2, needsRoad: true,
  },
  vineyard: {
    type: "vineyard", name: "Vineyard", blurb: "Vines on the slope and a cellar under them. Fruit and glass go in, wine comes out: festivals last a quarter longer, and longer still as it grows. Travellers pay to visit the cellar. +15% coins per rock tile within 2 tiles. Only the best vineyard counts for festivals.",
    size: 3, maxLevel: 10, unlockAt: 5, cost: { coins: 900, wood: 150, stone: 120, planks: 80 }, buildSeconds: 150,
    produces: { coins: 55 }, consumes: { fruit: 8, glass: 2 }, workers: 3, likes: "rock", needsRoad: true, beauty: 1,
  },
  bank: {
    type: "bank", name: "Bank", blurb: "Borrow coins for something big and pay them back over four days, or put spare coins away and take more out later. A missed payment costs reputation. Bigger banks lend more; the grand loan needs level 4.",
    size: 2, maxLevel: 10, unlockAt: 4, cost: { coins: 800, stone: 250, planks: 80 }, buildSeconds: 150,
    produces: { coins: 25 }, workers: 2, needsRoad: true, limit: 1,
  },
  mine: {
    type: "mine", name: "Iron Mine", blurb: "Digs iron ore. +15% per rock tile within 2 tiles.",
    size: 2, maxLevel: 10, unlockAt: 5, cost: { coins: 350, wood: 150, planks: 60 }, buildSeconds: 90,
    produces: { iron: 25 }, workers: 5, likes: "rock", needsRoad: true,
  },
  smithy: {
    type: "smithy", name: "Smithy", blurb: "Forges iron into tools. Every upgrade to level 6 and above needs tools.",
    size: 2, maxLevel: 10, unlockAt: 5, cost: { coins: 400, stone: 150, planks: 80 }, buildSeconds: 90,
    produces: { tools: 14 }, consumes: { iron: 25, wood: 15 }, workers: 3, needsRoad: true,
  },
  glassworks: {
    type: "glassworks", name: "Glassworks", blurb: "Melts sand from the quarry with a hot wood fire into glass. Glass sells well and the printing house needs it.",
    size: 2, maxLevel: 10, unlockAt: 5, cost: { coins: 450, stone: 200, planks: 80 }, buildSeconds: 90,
    produces: { glass: 19 }, consumes: { wood: 20, stone: 30 }, workers: 3, needsRoad: true,
  },
  jeweller: {
    type: "jeweller", name: "Jeweller", blurb: "Sets iron and glass into rings and brooches: fine goods, the most valuable thing a town can sell.",
    size: 2, maxLevel: 10, unlockAt: 6, cost: { coins: 800, stone: 200, planks: 100, tools: 20 }, buildSeconds: 120,
    produces: { fine: 3 }, consumes: { iron: 10, glass: 10 }, workers: 2, needsRoad: true,
  },
  printer: {
    type: "printer", name: "Printing House", blurb: "Prints books on cloth paper. Books sell to the far cities, and every level of printing house makes studies 4% faster (up to 30%).",
    size: 2, maxLevel: 10, unlockAt: 6, cost: { coins: 600, stone: 150, planks: 120, glass: 20 }, buildSeconds: 120,
    produces: { books: 11 }, consumes: { planks: 15, cloth: 10 }, workers: 3, needsRoad: true,
  },
  harbour: {
    type: "harbour", name: "Harbour", blurb: "A stone quay for sea-going ships, safe above any flood. One calls every spring, summer and autumn: it sells rare goods, pays well for a large order, and may bring settlers who make their home by the quay. Must stand on the river, not the lake. Bigger harbours draw richer ships and house more settlers.",
    size: 3, maxLevel: 10, unlockAt: 5, cost: { coins: 1200, stone: 250, planks: 150 }, buildSeconds: 240,
    produces: { coins: 60 }, workers: 4, onWater: true, needsRoad: true, limit: 1,
  },
  shipyard: {
    type: "shipyard", name: "Shipyard", blurb: "Builds the town's own boats. Send them with goods to four far ports on the world map, and they come home with tools, glass, iron or fine goods. Each port gives a piece for the museum the first time. No boat can leave in winter, when the river freezes. Must stand on the river. Bigger yards keep up to three boats.",
    size: 3, maxLevel: 10, unlockAt: 5, cost: { coins: 1000, stone: 150, planks: 180 }, buildSeconds: 240,
    produces: { coins: 40 }, workers: 4, onWater: true, needsRoad: true, limit: 1,
  },
  museum: {
    type: "museum", name: "Museum", blurb: "A home for the relics found by explorers, boats, scouts and heroes. Visitors pay to see them, more for each piece, and every complete set gives the town a lasting bonus. It needs staff to open.",
    size: 3, maxLevel: 10, unlockAt: 3, cost: { coins: 600, stone: 180, planks: 60 }, buildSeconds: 150,
    produces: { coins: 25 }, workers: 2, needsRoad: true, limit: 1, beauty: 2,
  },
  trophyhall: {
    type: "trophyhall", name: "Trophy Hall", blurb: "Where the town hangs what it has won: bounties, wagers, races and marches. Each trophy on the wall lifts the mood by half a point for good. Tap it and look inside.",
    size: 2, maxLevel: 1, unlockAt: 3, cost: { coins: 500, stone: 80, planks: 80 }, buildSeconds: 120,
    needsRoad: true, limit: 1, beauty: 2,
  },
  university: {
    type: "university", name: "University", blurb: "Lecture halls and a library for the town's scholars. While it has staff, a second study can run beside the Town Hall's, and every level makes all studies 4% faster. Students pay for their lessons.",
    size: 3, maxLevel: 10, unlockAt: 5, cost: { coins: 1500, stone: 300, planks: 160 }, buildSeconds: 240,
    produces: { coins: 35 }, workers: 4, needsRoad: true, limit: 1, beauty: 1,
  },
  tavern: {
    type: "tavern", name: "Tavern", blurb: "Ale turned into coins and good company: +2 town mood while it has ale. Travelling heroes stop here, and will serve the town for a day or three: a knight, a scholar, a ranger, a giant or a guide. Bigger taverns have room for more.",
    size: 2, maxLevel: 10, unlockAt: 4, cost: { coins: 500, wood: 150, planks: 60 }, buildSeconds: 120,
    produces: { coins: 45 }, consumes: { ale: 5 }, workers: 2, needsRoad: true,
  },
  stables: {
    type: "stables", name: "Stables", blurb: "Horses for the town. While they have grain and grooms, carts carry raw goods faster (up to 15% more from farms, woods, mines and the river) and caravans come home up to 37% sooner. Every midsummer the town's horse runs against the neighbours'. Only the best stables count.",
    size: 3, maxLevel: 10, unlockAt: 4, cost: { coins: 700, wood: 200, planks: 90 }, buildSeconds: 150,
    consumes: { grain: 10 }, workers: 2, needsRoad: true,
  },
  orchard: {
    type: "orchard", name: "Fruit Orchard", blurb: "Apple and pear trees: blossom in spring, a little early fruit in summer, a great harvest in autumn, nothing in winter. Homes enjoy fruit as a treat: it raises their taxes and the town's mood. A Bee Garden within 3 tiles gives 20% more fruit.",
    size: 3, maxLevel: 10, unlockAt: 3, cost: { coins: 220, wood: 80, planks: 20 }, buildSeconds: 60,
    produces: { fruit: 30 }, workers: 3, needsRoad: true, beauty: 2,
  },
  apiary: {
    type: "apiary", name: "Bee Garden", blurb: "Hives among the flowers. Honey is a treat for burghers and merchants, and sells well. Bees work spring to autumn, hardest in summer. +10% for each orchard, garden, flowerbed, farm or hop garden within 3 tiles (up to 5).",
    size: 2, maxLevel: 10, unlockAt: 3, cost: { coins: 180, wood: 60, planks: 30 }, buildSeconds: 50,
    produces: { honey: 8 }, workers: 1, needsRoad: true, beauty: 1,
  },
  midwinter: {
    type: "midwinter", name: "Midwinter Tree", blurb: "A great fir hung with lanterns. It can only be raised in winter, when the snow comes, but it stays all year: +12 harmony within 3 tiles, and beauty for the mood.",
    size: 1, maxLevel: 1, unlockAt: 1, cost: { coins: 250, wood: 80 }, buildSeconds: 30,
    harmony: 12, harmonyRadius: 3, needsRoad: false, beauty: 3,
  },
  school: {
    type: "school", name: "School", blurb: "Runs timed courses that turn residents into skilled workers of one trade. A skilled crew works up to 25% faster. A bigger school teaches more at once.",
    size: 2, maxLevel: 10, unlockAt: 3, cost: { coins: 300, stone: 150, planks: 60 }, buildSeconds: 90,
    workers: 2, needsRoad: true,
  },
  barracks: {
    type: "barracks", name: "Barracks", blurb: "Trains people without work as spearmen, and as riders once the town has working stables and tools. Beds for 6 soldiers, more as it grows. Soldiers hold no job and eat bread, but they march on bandit camps and defend the town. It needs somebody at work in it to train anyone.",
    size: 3, maxLevel: 10, unlockAt: 3, cost: { coins: 450, wood: 150, stone: 150, planks: 60 }, buildSeconds: 120,
    workers: 2, needsRoad: true, limit: 2,
  },
  range: {
    type: "range", name: "Archery Range", blurb: "Trains people without work as archers, who beat spearmen but not riders. Beds for 4 soldiers, more as it grows. It needs somebody at work in it to train anyone.",
    size: 2, maxLevel: 10, unlockAt: 4, cost: { coins: 350, wood: 200, planks: 60 }, buildSeconds: 90,
    workers: 1, needsRoad: true, limit: 2,
  },
  watchtower: {
    type: "watchtower", name: "Watchtower", blurb: "Guards keep watch for bandits. A fully staffed tower adds 20 defence (more at higher levels). Bandits who meet enough defence are driven off for a bounty; otherwise they steal a share of your stored goods.",
    size: 1, maxLevel: 10, unlockAt: 3, cost: { coins: 250, stone: 120, planks: 40 }, buildSeconds: 60,
    workers: 2, needsRoad: true,
  },
  theatre: {
    type: "theatre", name: "Theatre", blurb: "Put on plays: each lifts the town's mood for 2 hours and brings coins at the door. A play seen within the year is worth half. Travelling players stop here some seasons with plays of their own.",
    size: 3, maxLevel: 10, unlockAt: 5, cost: { coins: 900, wood: 200, planks: 160, stone: 120, cloth: 40 }, buildSeconds: 150,
    workers: 3, needsRoad: true, limit: 1, beauty: 2,
  },
  siege: {
    type: "siege", name: "Siege Workshop", blurb: "Builds catapults, which go with the army and break down the foe's walls, and ballistas, which stand on the town's own. Room for 3 engines, more as it grows.",
    size: 3, maxLevel: 10, unlockAt: 6, cost: { coins: 1200, wood: 250, planks: 180, stone: 150, iron: 60 }, buildSeconds: 180,
    workers: 4, needsRoad: true, limit: 1,
  },
  watchhouse: {
    type: "watchhouse", name: "Watch House", blurb: "Watchmen patrol the streets within 7 tiles, with lanterns after dark. Thieves come to rich and unhappy towns: most who try where the watch can see are caught and fined. Watched homes are happier too.",
    size: 2, maxLevel: 10, unlockAt: 3, cost: { coins: 280, wood: 80, stone: 90, planks: 30 }, buildSeconds: 60,
    workers: 3, needsRoad: true, watches: 7,
  },
  wall: {
    type: "wall", name: "Wall", blurb: "Stone wall: drag to build a run of it. Bandits come in from the edge of the map; homes they cannot reach without crossing a wall or a gate are inside the ring. Homes inside add defence and lose half as much when a band breaks in. Put gates on roads where the wall crosses them. From Town Hall 5 the wall can be made stronger.",
    size: 1, maxLevel: 1, unlockAt: 3, cost: { coins: 10, stone: 12 }, buildSeconds: 0,
    needsRoad: false,
  },
  gardens: {
    type: "gardens", name: "Hanging Gardens", blurb: "A wonder: terraces of flowers and fountains. Each level adds +3 to the whole town's mood. One per town.",
    size: 3, maxLevel: 5, unlockAt: 4, cost: { coins: 2500, wood: 800, stone: 800, planks: 300 }, buildSeconds: 600,
    needsRoad: false, limit: 1, beauty: 2,
  },
  colossus: {
    type: "colossus", name: "Sun Colossus", blurb: "A wonder: a golden citadel that draws merchants and settlers. Each level adds +8% to every home's taxes. One per town.",
    size: 3, maxLevel: 5, unlockAt: 5, cost: { coins: 3000, stone: 1000, planks: 300, iron: 200 }, buildSeconds: 600,
    needsRoad: false, limit: 1, beauty: 2,
  },
  balloon: {
    type: "balloon", name: "Balloon Field", blurb: "A striped balloon that drifts over the town by day. Go up in it every few hours, spot what is hidden among the houses, and be paid for it. Sharp eyes see new land too. Each level has it ready sooner.",
    size: 2, maxLevel: 3, unlockAt: 8, cost: { coins: 9000, planks: 400, cloth: 150 }, buildSeconds: 900,
    needsRoad: false, limit: 1, beauty: 3,
  },
  clock: {
    type: "clock", name: "Clock Tower", blurb: "A tall tower with a dial on every side. Its works come in a crate: fit the wheels together until the hands go round, and it shows the town the time and strikes the hours.",
    size: 2, maxLevel: 1, unlockAt: 4, cost: { coins: 1100, wood: 120, stone: 260 }, buildSeconds: 240,
    needsRoad: false, limit: 1, beauty: 5,
  },
  bandstand: {
    type: "bandstand", name: "Bandstand", blurb: "A painted shell on the green for a band of your own villagers. Buy instruments, find players, and give a concert every day: each new player adds a part to the music.",
    size: 2, maxLevel: 1, unlockAt: 4, cost: { coins: 900, planks: 160, stone: 100 }, buildSeconds: 240,
    needsRoad: false, limit: 1, beauty: 4,
  },
  maze: {
    type: "maze", name: "Hedge Maze", blurb: "A square of clipped hedges with one way out. The gardener grows a new one to walk every day, and you can draw your own for other players to get lost in.",
    size: 3, maxLevel: 1, unlockAt: 5, cost: { coins: 1400, wood: 220, stone: 160 }, buildSeconds: 300,
    needsRoad: false, limit: 1, beauty: 5,
  },
  observatory: {
    type: "observatory", name: "Star Observatory", blurb: "A wonder: a tower for the town's scholars. Each level makes studies 8% faster. One per town.",
    size: 3, maxLevel: 5, unlockAt: 5, cost: { coins: 3000, stone: 800, planks: 400, tools: 100 }, buildSeconds: 600,
    needsRoad: false, limit: 1, beauty: 2,
  },
  aqueduct: {
    type: "aqueduct", name: "Aqueduct", blurb: "Arches that carry water across the town: start beside the river or a pond and drag. They step over one road or wall tile by themselves. End them beside a fountain, which then serves homes as well and drain, or beside a bathhouse.",
    size: 1, maxLevel: 1, unlockAt: 5, cost: { coins: 15, stone: 14 }, buildSeconds: 0,
    needsRoad: false,
  },
  lodge: {
    type: "lodge", name: "Hunting Lodge", blurb: "Hunters bring in deer and boar from the valley's woods: smoked meat, stored with the fish, and hides sold for coins. You say how much they take. Hunt too hard and the game is gone; fell too much forest and wolves come for the sheep.",
    size: 2, maxLevel: 10, unlockAt: 2, cost: { coins: 160, wood: 90, planks: 20 }, buildSeconds: 45,
    produces: { fish: 28, coins: 20 }, workers: 3, needsRoad: true,
  },
  chapel: {
    type: "chapel", name: "Chapel", blurb: "Where the town marries. You follow a few families from here: invitations to weddings, children to name, favours to grant, and trades handed down, which make a trade better for good. A bigger chapel follows more families.",
    size: 2, maxLevel: 10, unlockAt: 3, cost: { coins: 450, stone: 180, planks: 60 }, buildSeconds: 90,
    workers: 1, needsRoad: true, harmony: 8, harmonyRadius: 4, limit: 1,
  },
  park: {
    type: "park", name: "Animal Park", blurb: "A home for the animals your expeditions rescue: each kind gets a place of its own, and people pay to come and see them. Every kind living here lifts the town's mood. A bigger park has more pens.",
    size: 4, maxLevel: 10, unlockAt: 4, cost: { coins: 600, wood: 200, planks: 80, stone: 80 }, buildSeconds: 120,
    produces: { coins: 14 }, consumes: { grain: 3 }, workers: 2, needsRoad: true, harmony: 8, harmonyRadius: 4, limit: 1,
  },
  cathedral: {
    type: "cathedral", name: "Cathedral", blurb: "A great work, raised in four stages over days. Hand over what each stage wants as you have it, and the masons do the rest. Each finished stage adds +2 to the whole town's mood. One per town.",
    size: 4, maxLevel: 5, unlockAt: 10, cost: { coins: 8000, stone: 2000, planks: 500 }, buildSeconds: 1800,
    needsRoad: false, limit: 1, beauty: 2,
  },
  palace: {
    type: "palace", name: "Crown Palace", blurb: "A great work, raised in four stages over days. Hand over what each stage wants as you have it, and the masons do the rest. Each finished stage adds +4% to every home's taxes. One per town.",
    size: 4, maxLevel: 5, unlockAt: 10, cost: { coins: 8000, stone: 2000, planks: 500 }, buildSeconds: 1800,
    needsRoad: false, limit: 1, beauty: 2,
  },
  lighthouse: {
    type: "lighthouse", name: "Great Lighthouse", blurb: "A great work, raised in four stages over days, on the riverbank. Hand over what each stage wants as you have it, and the masons do the rest. Each finished stage lets every boat carry 8% more. One per town.",
    size: 3, maxLevel: 5, unlockAt: 10, cost: { coins: 8000, stone: 2000, planks: 500 }, buildSeconds: 1800,
    needsRoad: false, limit: 1, beauty: 2, onWater: true,
  },
  bathhouse: {
    type: "bathhouse", name: "Bathhouse", blurb: "Hot baths for the town. Needs an aqueduct at its side, wood for the furnace and attendants. Homes within 8 tiles fall ill much less often and pay to bathe, and it is a pleasure to live near.",
    size: 2, maxLevel: 10, unlockAt: 5, cost: { coins: 700, stone: 220, planks: 80 }, buildSeconds: 120,
    produces: { coins: 45 }, consumes: { wood: 8 }, workers: 3, needsRoad: true, harmony: 12, harmonyRadius: 4,
  },
  drain: {
    type: "drain", name: "Drain", blurb: "Carries the foul water away from homes within 3 tiles. A crowded street (a home with four or more others close by) need a well and a drain nearby, or their people fall ill in any season.",
    size: 1, maxLevel: 1, unlockAt: 2, cost: { coins: 40, stone: 25 }, buildSeconds: 10,
    needsRoad: false,
  },
  levee: {
    type: "levee", name: "Levee", blurb: "Holds back spring floods from buildings within 3 tiles. (Farms it protects get no flood silt either.)",
    size: 1, maxLevel: 1, unlockAt: 1, cost: { coins: 40, stone: 30 }, buildSeconds: 15,
    holds: 3, needsRoad: false,
  },
  // The second settlement's own buildings: what they cost and do is in holding.ts. `unlockAt` keeps them out of the town.
  vcottage: { type: "vcottage", name: "Settler's cottage", blurb: "Homes for a dozen settlers. A few more squeeze in when the village green is near.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, residents: 6 },
  vgarden: { type: "vgarden", name: "Kitchen garden", blurb: "Beans, leeks and bread ovens: every meal takes less from what you send.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 2 },
  vgreen: { type: "vgreen", name: "Village green", blurb: "A maypole and benches under the trees. They think better of the town, and bear heavy taxes a little longer.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true },
  vlookout: { type: "vlookout", name: "Watch-post", blurb: "A bell and a ladder. More of the settlers take up arms when bandits come.", size: 1, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 1 },
  vjetty: { type: "vjetty", name: "Fishing jetty", blurb: "Boats go out every morning. Jetties crowded together share the same fish.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, onWater: true, workers: 2 },
  vsalt: { type: "vsalt", name: "Salt pans", blurb: "The sun dries the sea to salt, and salt sells anywhere.", size: 3, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 2 },
  vkiln: { type: "vkiln", name: "Sand kiln", blurb: "Clean beach sand and driftwood ash make good clear glass.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 2 },
  vboats: { type: "vboats", name: "Boat shed", blurb: "Goods go home by water, a tenth more on every load.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, onWater: true, workers: 1 },
  vgoats: { type: "vgoats", name: "Goat shed", blurb: "Goats climb where cows will not. More open grass around them means more cheese.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 2 },
  vadit: { type: "vadit", name: "Iron adit", blurb: "A level driven straight into the hill. The closer the rock, the more iron.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 2 },
  vinn: { type: "vinn", name: "Pass inn", blurb: "The last warm bed before the pass. Travellers pay in coins.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 2 },
  vmules: { type: "vmules", name: "Mule yard", blurb: "Sure-footed mules carry a tenth more on every load.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 1 },
  // The shared island's own buildings: what they cost and do is in isle.ts.
  kcabin: { type: "kcabin", name: "Guest lodge", blurb: "Two painted cabins and a fire between them. Guests pay in coins.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, residents: 4 },
  korchard: { type: "korchard", name: "Island orchard", blurb: "Old trees out of the wind. Fruit for both towns.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 2 },
  ksmokery: { type: "ksmokery", name: "Smokery", blurb: "Fish hung over apple wood until they are gold. Stands on the shore.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, onWater: true, workers: 2 },
  khives: { type: "khives", name: "Bee garden", blurb: "Straw hives in the lavender. Honey for both towns.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 1 },
  kloom: { type: "kloom", name: "Weaver's house", blurb: "Cloth dyed in vats and dried in the sea wind.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 2 },
  klight: { type: "klight", name: "Little lighthouse", blurb: "It shows both boats the way, so each of them carries more.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true, workers: 1 },
  kglade: { type: "kglade", name: "Picnic glade", blurb: "A cloth on the grass and a swing. Everything near it makes more.", size: 2, maxLevel: 3, unlockAt: 99, cost: {}, buildSeconds: 0, needsRoad: true },
};

export const BUILD_ORDER: BuildingType[] = [
  "road", "bridge", "house", "woodcutter", "quarry", "farm", "bakery", "sawmill", "warehouse", "garden", "fountain", "well", "herbalist", "levee", "fishery", "flowerbed", "banner", "ornament", "statue", "tradepost",
  "townhouse", "lodge", "sheepfarm", "weaver", "hopfarm", "brewery", "pottery", "vineyard", "bank", "mine", "smithy", "school", "watchtower", "watchhouse", "chapel", "theatre", "barracks", "range", "siege", "wall", "drain", "aqueduct", "bathhouse", "gardens", "colossus", "observatory",
  "glassworks", "jeweller", "printer", "midwinter", "manor", "orchard", "apiary", "stables", "tavern", "harbour", "shipyard", "museum", "trophyhall", "university", "watermill", "landing", "dairy", "balloon", "bandstand", "maze", "clock",
  "park", "cathedral", "palace", "lighthouse",
];

/** Tiles that carry traffic: roads, and the bridges that take them over water. */
export const isWay = (type: BuildingType) => type === "road" || type === "bridge";

/** The build bar's tabs. Every type in BUILD_ORDER belongs to exactly one (a test checks). */
export const BUILD_GROUPS: { id: string; icon: string; name: string; types: BuildingType[] }[] = [
  { id: "homes", icon: "🏠", name: "Homes & roads", types: ["road", "bridge", "house", "townhouse", "manor"] },
  { id: "production", icon: "🪓", name: "Production", types: ["woodcutter", "quarry", "sawmill", "warehouse", "tradepost", "bank", "stables", "watermill", "landing", "harbour", "shipyard"] },
  { id: "food", icon: "🌾", name: "Food", types: ["farm", "bakery", "fishery", "lodge", "dairy", "orchard", "apiary", "tavern"] },
  { id: "crafts", icon: "🧶", name: "Crafts", types: ["sheepfarm", "weaver", "hopfarm", "brewery", "pottery", "vineyard"] },
  { id: "iron", icon: "⚒️", name: "Iron & fine crafts", types: ["mine", "smithy", "glassworks", "jeweller", "printer"] },
  { id: "safety", icon: "🏥", name: "Care & school", types: ["well", "drain", "aqueduct", "bathhouse", "herbalist", "levee", "chapel", "school", "university", "museum", "trophyhall", "theatre"] },
  { id: "army", icon: "🛡️", name: "Defence", types: ["watchtower", "watchhouse", "wall", "barracks", "range", "siege"] },
  { id: "decor", icon: "🌷", name: "Decor", types: ["flowerbed", "garden", "banner", "ornament", "fountain", "statue", "midwinter", "park", "clock", "bandstand", "maze", "balloon"] },
  { id: "wonders", icon: "🏛️", name: "Wonders", types: ["gardens", "colossus", "observatory", "cathedral", "palace", "lighthouse"] },
];


/** Output/consumption/residents/storage multiplier at a level. */
export const levelScale = (level: number) => 1 + (level - 1) * 0.6;
/** Cost multiplier to reach `level`. */
/** It climbs steeply to level COST_KNEE, then more gently: at 1.75 all the way, a level 10 hall asked for 46,000 stone, seven times what it could store. */
export const COST_KNEE = 5;
export const costScale = (level: number) => Math.pow(1.75, Math.min(level, COST_KNEE) - 1) * Math.pow(1.5, Math.max(0, level - COST_KNEE));
/** Build time multiplier to reach `level`. */
export const timeScale = (level: number) => Math.pow(1.6, level - 1);

/** Buildings people live in. */
export const HOME_TYPES: BuildingType[] = ["house", "townhouse", "manor"];
/** The social classes, one per kind of home: cottagers, burghers, merchants. */
export const CLASSES: { home: BuildingType; name: string; icon: string }[] = [
  { home: "house", name: "Cottagers", icon: "🧑‍🌾" },
  { home: "townhouse", name: "Burghers", icon: "🧑‍💼" },
  { home: "manor", name: "Merchants", icon: "🎩" },
];
export const isHome = (type: BuildingType) => HOME_TYPES.includes(type);
/**
 * Luxuries: goods only the upper classes want (townhouses cloth and ale;
 * merchants' houses ale, books, glass and fine goods). A home pays LUX_BASE of
 * its taxes with none of the luxuries it wants, rising evenly to all of them
 * with every one fully supplied (`luxTax`). Each good's share is shared by
 * every home that wants it.
 */
export const LUXURIES: Resource[] = ["cloth", "ale", "books", "glass", "fine"];
export const LUX_BASE = 0.4;
/**
 * Treats: fruit, honey and cheese, per hour at level 1. Homes take them when the town
 * has them and never miss them when it has not: each one fully supplied adds
 * TREAT_TAX to the home's taxes and TREAT_MOOD to the town's mood.
 */
export const TREAT_GOODS = ["fruit", "honey", "cheese"] as const;
export type Treat = (typeof TREAT_GOODS)[number];
export const TREATS: Partial<Record<BuildingType, Partial<Record<Treat, number>>>> = {
  house: { fruit: 0.5, cheese: 0.3 }, townhouse: { fruit: 1, honey: 0.4, cheese: 0.6 }, manor: { fruit: 1.2, honey: 0.6, cheese: 0.8 },
};
export const TREAT_TAX = 0.08;
export const TREAT_MOOD = 3;
/** What bees feed on within BLOOM_RADIUS of a hive, and what a hive does for an orchard in turn. */
export const BLOOM_TYPES: BuildingType[] = ["orchard", "garden", "flowerbed", "farm", "hopfarm", "gardens"];
export const BLOOM_RADIUS = 3;
export const BLOOM_BONUS = 0.1;
export const BLOOM_CAP = 5;
export const POLLINATION = 0.2;
/** Growing things: rain waters them, drought withers them, drained marsh and meadows suit them. */
export const FIELD_TYPES: BuildingType[] = ["farm", "hopfarm", "sheepfarm", "dairy", "orchard"];
/** The luxuries a home wants, from its consumption report or definition. */
export const luxuriesOf = (consumes: Partial<Record<Resource, number>> | undefined) => LUXURIES.filter((g) => (consumes?.[g] ?? 0) > 0);
export function luxTax(consumes: Partial<Record<Resource, number>> | undefined, shares: Partial<Record<Resource, number>> | undefined) {
  const wants = luxuriesOf(consumes);
  if (!wants.length) return 1;
  return LUX_BASE + (1 - LUX_BASE) * wants.reduce((s, g) => s + (shares?.[g] ?? 0), 0) / wants.length;
}
/** Upgrades to this level and above need tools (smithy chain). */
export const TOOLS_FROM_LEVEL = 6;

/** Upgrades from level 3 upward also need planks (sawmill chain), and from level 6 tools. */
export function upgradeCost(type: BuildingType, toLevel: number): ResourceBag {
  const def = BUILDINGS[type];
  const out: ResourceBag = {};
  for (const [r, v] of Object.entries(def.cost) as [Resource, number][]) {
    out[r] = Math.round(v * costScale(toLevel));
  }
  if (toLevel >= 3 && type !== "road") {
    out.planks = (out.planks ?? 0) + Math.round(15 * costScale(toLevel - 2));
  }
  if (toLevel >= TOOLS_FROM_LEVEL && type !== "road") {
    out.tools = (out.tools ?? 0) + Math.round(8 * costScale(toLevel - TOOLS_FROM_LEVEL + 1));
  }
  return out;
}

export function buildSeconds(type: BuildingType, toLevel: number): number {
  return Math.round(BUILDINGS[type].buildSeconds * timeScale(toLevel));
}

export const BASE_STORAGE = 500;
export const START_RESOURCES: Record<Resource, number> = {
  coins: 600, wood: 300, stone: 150, grain: 50, planks: 0, bread: 60, fish: 0,
  wool: 0, cloth: 0, hops: 0, ale: 0, iron: 0, tools: 0, fine: 0, glass: 0, books: 0, fruit: 0, honey: 0, cheese: 0,
};
/**
 * Districts: each other working building of the same kind within 2 empty tiles
 * adds this much output, up to DISTRICT_CAP (a woodcutters' quarter, a row of farms).
 */
export const DISTRICT_TYPES: BuildingType[] = ["woodcutter", "quarry", "farm", "bakery", "sawmill", "fishery", "sheepfarm", "dairy", "weaver", "hopfarm", "brewery", "mine", "smithy", "glassworks", "jeweller", "printer", "orchard"];
export const DISTRICT_BONUS = 0.05;
/**
 * Smoke: workshops with chimneys and furnaces foul the air within SMOKE_RADIUS
 * tiles. Homes in smoke pay smoke% less tax (at most SMOKE_TAX_CAP) and their
 * residents are less content, so heavy industry belongs in a quarter of its own.
 */
export const SMOKE: Partial<Record<BuildingType, number>> = { smithy: 15, glassworks: 15, mine: 10, brewery: 8, bakery: 5, sawmill: 5 };
export const SMOKE_RADIUS = 2;
export const SMOKE_TAX_CAP = 0.3;
/** Mood when every resident lives in smoke (scaled by the share who do). */
export const SMOKE_MOOD = -8;
export const DISTRICT_CAP = 3;
export const ADJACENCY_BONUS = 0.15;
export const ADJACENCY_CAP = 1.5; // at most +150%
export const UNFED_HOUSE_FACTOR = 0.5;

// ---------------------------------------------------------------------------
// Orders board: timed requests for bundles of goods, paid in coins and
// reputation. Sized from what the town produces, so they are always within reach.
// ---------------------------------------------------------------------------

export const ORDER_SLOTS = 3;
/** An order left on the board this long is withdrawn and replaced. */
export const ORDER_LIFETIME_MS = 4 * 3_600_000;
/** A slot stays empty this long after an order is delivered or declined. */
export const ORDER_REFILL_MS = 5 * 60_000;
/** Each good asks for this many hours of the town's current output of it (min..max). */
export const ORDER_HOURS: [number, number] = [0.5, 1.5];
/** Coins per unit when sold through an order, before the premium. */
export const ORDER_VALUE: Partial<Record<Resource, number>> = {
  wood: 1, stone: 1.3, grain: 1, planks: 3, bread: 2.5, fish: 2, wool: 1.5, cloth: 4.5, hops: 1.2, ale: 4, iron: 2.5, tools: 8, fine: 40, glass: 5, books: 12, fruit: 2.5, honey: 7, cheese: 4,
};
/** Orders pay this multiple of the goods' value (min..max). */
export const ORDER_PREMIUM: [number, number] = [1.2, 1.6];
/** Each reputation point raises order payouts by 1%, up to +50%. (2% and +100% doubled every order after 50 of them, and coins had nowhere to go.) */
export const REPUTATION_BONUS = 0.01;
export const REPUTATION_BONUS_CAP = 0.5;
/** Until the town produces any goods, the board asks for a little of a starting good. */
export const ORDER_STARTER_GOODS: Resource[] = ["wood", "stone", "grain"];
export const ORDER_STARTER_AMOUNT: [number, number] = [15, 30];

// ---------------------------------------------------------------------------
// Contentment and strikes. The town has one mood, 0..100, that drifts toward a
// target set by food, harmony at home, work and festivals. Work speed follows
// it; long misery makes the biggest workplace strike.
// ---------------------------------------------------------------------------

/** Mood of a new city (and of a save from before contentment). */
export const CONTENTMENT_START = 60;
/** Every target starts here before the factors below. */
export const CONTENTMENT_BASE = 50;
/** Minutes for the mood to close 63% of the gap to its target. */
export const CONTENTMENT_TAU_MS = 30 * 60_000;
/** Everyone fed: +10. Bread runs out: up to -40 (scaled by the unfed share). */
export const CONTENT_FED = 10;
export const CONTENT_HUNGER = -40;
/** Average harmony at homes, weighted by residents: +1 per 4 harmony, up to +25. */
export const CONTENT_HARMONY_PER = 0.25;
export const CONTENT_HARMONY_CAP = 25;
/** Residents with no work: up to -20 when everyone is idle. The first few idle are not counted. */
export const CONTENT_IDLE = -20;
export const IDLE_GRACE = 2;
/** Each striking workplace unsettles the rest of the town. */
export const CONTENT_PER_STRIKE = -5;
/** Work speed: x1 between these moods, rising to x1.2 at 100 and falling to x0.7 at 0. */
export const MOOD_STEADY: [number, number] = [40, 60];
export const MOOD_BEST = 1.2;
export const MOOD_WORST = 0.7;
/** Below this mood, grievance builds; after STRIKE_AFTER_MS of it, a workplace strikes. */
export const STRIKE_BELOW = 25;
export const STRIKE_AFTER_MS = 15 * 60_000;
/** A strike ends by itself once the mood is back to this. */
export const STRIKE_ENDS_AT = 45;
/** Coins per striking worker to settle a strike at once. */
export const STRIKE_PAY_PER_WORKER = 30;
/** A festival nobody planned: +20 to the target for two hours. Planned ones: festival.ts. */
export const FESTIVAL_BONUS = 20;
export const FESTIVAL_MS = 2 * 3_600_000;
export const FESTIVAL_COINS = 100;



// ---------------------------------------------------------------------------
// Seasons. A year is four seasons of SEASON_MS each, counted from the city's
// seasonEpoch, so every city starts in spring. Season changes split the
// simulation like construction does, so offline catch-up matches online play.
// ---------------------------------------------------------------------------

export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];
export const SEASON_MS = 2 * 60 * 60 * 1000;
export const SEASON_META: Record<Season, { label: string; icon: string; blurb: string }> = {
  spring: { label: "Spring", icon: "🌱", blurb: "Farms ×1.2. Fresh air lifts the mood." },
  summer: { label: "Summer", icon: "☀️", blurb: "Farms ×1.4. Heat troubles homes without gardens or fountains nearby, and wooden buildings can catch fire: build wells." },
  autumn: { label: "Autumn", icon: "🍂", blurb: "Woodcutters ×1.2. The harvest fair comes to town. Stock up bread and wood for winter." },
  winter: { label: "Winter", icon: "❄️", blurb: "Farms lie fallow. Cottages burn wood and eat 30% more bread, or residents go cold and fall ill." },
};
/** Output multiplier per season (spring, summer, autumn, winter) for the buildings seasons touch. */
export const SEASON_OUTPUT: Partial<Record<BuildingType, readonly [number, number, number, number]>> = {
  farm: [1.2, 1.4, 1, 0],
  woodcutter: [1, 1, 1.2, 1],
  // Fish run in spring; the river ices over in winter.
  fishery: [1.2, 1, 1, 0.6],
  // Shearing is in spring; hops are picked in late summer and autumn.
  sheepfarm: [1.3, 1, 1, 0.8],
  hopfarm: [1, 1.2, 1.3, 0],
  // The richest milk comes with the new grass.
  dairy: [1.2, 1.1, 1, 0.5],
  // Blossom in spring, the harvest in autumn; bees sleep through the winter.
  orchard: [0, 0.6, 2, 0],
  apiary: [0.8, 1.5, 0.7, 0],
};
export const WINTER_BREAD = 1.3;
/** Wood a level-1 cottage burns per hour in winter; scaled by levelScale. */
export const FIREWOOD_PER_HOUSE = 4;
/**
 * Mood when no home is warm; scales with the share left cold. Harsh by the
 * owner's choice: a fed town with nothing else wrong settles at 20, below
 * STRIKE_BELOW, so a winter without wood ends in strikes.
 */
export const CONTENT_COLD = -40;
/** Mood in summer when no home is shaded; harmony at home of HEAT_SHADE or more cancels it. */
export const CONTENT_HEAT = -10;
export const HEAT_SHADE = 25;
export const CONTENT_SPRING = 5;
/** The most mood that decorations together can add. */
export const BEAUTY_CAP = 8;

// Visitors (see visitors.ts): a roll every half hour; a visitor stays 20 minutes.
export const VISIT_TICK_MS = 30 * 60 * 1000;
export const VISIT_CHANCE = 0.3;
export const VISIT_MS = 20 * 60 * 1000;
/** A bard's free festival. */
export const BARD_MS = 60 * 60 * 1000;
/** Mood when cottages ate both bread and fish in the last step. */
export const CONTENT_VARIED = 5;

// Night shifts: a workplace that works through the night turns out more, but
// tired crews sour the town's mood. Toggled per workplace (see setShift).
/** Output multiplier for a workplace on the night shift. */
export const NIGHT_SHIFT_MULT = 1.35;
/** Mood per workplace on the night shift, down to NIGHT_SHIFT_MOOD_CAP. */
export const CONTENT_PER_SHIFT = -3;
export const NIGHT_SHIFT_MOOD_CAP = -15;

// ---------------------------------------------------------------------------
// Fire. Every FIRE_TICK_MS (counted from seasonEpoch) in summer, each wooden
// building may catch fire; burning buildings may spread it to neighbours at
// each tick. Fire never destroys: a building that burns out loses one level
// (never below 1). A well in reach puts the fire out quickly, with no damage
// and no spread. Rolls come from a hash of the seed, building and tick, so the
// same city burns the same way online and offline.
// ---------------------------------------------------------------------------

export const FIRE_TICK_MS = 10 * 60 * 1000;
/** Chance per tick that a risk-1 building catches fire in summer, before crowding. */
export const FIRE_CHANCE = 0.006;
/** Relative fire risk by building type; types not listed never burn. */
export const FIRE_RISK: Partial<Record<BuildingType, number>> = {
  house: 1, woodcutter: 1, farm: 1, warehouse: 1, herbalist: 1, fishery: 1, sawmill: 1.5, bakery: 2,
  townhouse: 1, manor: 1, school: 1, sheepfarm: 1, dairy: 1, hopfarm: 1, weaver: 1, brewery: 1.5, pottery: 1.5, vineyard: 1, smithy: 2, glassworks: 2, printer: 1.5,
};
/** Each neighbouring building within one tile adds this much risk, up to FIRE_CROWD_CAP extra. */
export const FIRE_CROWD = 0.2;
export const FIRE_CROWD_CAP = 1;
/** Chance per tick that an unchecked fire spreads to each flammable neighbour within one tile. */
export const FIRE_SPREAD = 0.25;
/** An unchecked fire burns this long, then the building loses a level. */
export const FIRE_BURN_MS = 30 * 60 * 1000;
/** A fire within reach of a well is out after this long, with no damage. */
export const FIRE_DOUSE_MS = 5 * 60 * 1000;
export const CONTENT_PER_FIRE = -4;

// ---------------------------------------------------------------------------
// Winter sickness. On each town tick (FIRE_TICK_MS, from seasonEpoch) in
// winter, a share of the healthy residents falls ill in proportion to how cold
// the homes are (1 - warm). The sick cannot work. Each tick a share of the
// sick recover, more of them when a staffed herbalist tends them. Counts are
// whole residents, rounded with a seeded roll so offline equals online.
// ---------------------------------------------------------------------------

/** Share of healthy residents who fall ill per tick when no home is warm. */
export const SICK_CATCH = 0.04;
/** Share of untended sick who recover per tick (about an hour ill on average). */
export const SICK_RECOVER = 0.15;
/** Share of tended sick (within the herbalists' care) who recover per tick. */
export const SICK_RECOVER_TENDED = 0.6;
/** Mood when the whole town is ill; scales with the share ill. */
export const CONTENT_SICK = -20;

// ---------------------------------------------------------------------------
// Spring floods. On each town tick in spring the river may rise (one roll for
// the whole town). When it does, every finished building with water within one
// tile of its footprint floods, unless a levee holds it: it stands idle for
// FLOOD_MS but loses nothing. A flooded farm gets fertile silt until the end of
// summer.
// ---------------------------------------------------------------------------

/** Chance per spring tick that the river rises (12 ticks a spring: about 1.4 floods). */
export const FLOOD_CHANCE = 0.12;
/** How long the water stands in a flooded building. */
export const FLOOD_MS = 30 * 60_000;
/** Output multiplier for a farm silted by a flood, until the end of summer. */
export const SILT_MULT = 1.3;
/** Mood per flooded building. */
export const CONTENT_PER_FLOOD = -2;

// ---------------------------------------------------------------------------
// The autumn harvest fair: once a year, when autumn begins, an extra order
// for food appears beside the usual three. It lasts until autumn ends, pays
// far more than an ordinary order, and delivering it throws a free festival.
// ---------------------------------------------------------------------------

/** The fair asks for this many hours of the town's food output (min..max). */
export const FAIR_HOURS: [number, number] = [2, 3];
/** The fair pays this multiple of the goods' value (ordinary orders: 1.4 to 1.9). */
export const FAIR_PREMIUM = 3;
/** Reputation for delivering the fair. */
export const FAIR_REPUTATION = 5;
/** What a town that grows no food yet is asked for. */
export const FAIR_STARTER: ResourceBag = { grain: 40 };
