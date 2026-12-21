# Edenbridge — Game Design

Edenbridge is a persistent, browser-based **city builder**. You found a settlement
on a river valley and grow it over days and weeks of real time. It sits in the
genre of Elvenar and Imperia Online but is meant to beat them on three fronts:

| Front | What the genre usually does | What Edenbridge does instead |
| --- | --- | --- |
| **UI** | Dense menus, popups on popups, click-to-collect chores | One isometric city view; a single side panel; production flows into storage on its own (no collection clicks) |
| **Graphics** | Static sprites, flat tiles | A living island: day/night cycle with lit windows and lamps, cloud shadows, birds, fireflies, foam and waterfalls, residents on the roads, pop-in and sparkles when work finishes, floating output numbers. Art is code-drawn now and can be swapped for sprites later without touching the rules |
| **Gameplay** | Placement is cosmetic; growth is "wait for timer" | **Placement is the puzzle**: terrain, roads and neighbours change output. Production chains mean shortages ripple through the city. |

## Core loop

1. Spend resources to **place** or **upgrade** a building. Construction takes real time.
2. Finished buildings **produce continuously**, also while you are away (offline progress is simulated on return).
3. Output depends on **where** you built it, **whether it is connected** by road to the Town Hall, and **how many workers you assign** to it.
4. Growth of the Town Hall unlocks new buildings and higher levels.

## Systems (first playable slice)

- **Resources:** coins, wood, stone, grain, planks, bread, fish. Storage is capped (Town Hall + Warehouses).
- **Population and workers:** houses provide residents; each workplace has a number of jobs (more per level) and the player assigns residents to it. Output scales with the share of jobs filled. A newly finished or upgraded workplace takes idle residents automatically; after that, moving people between jobs is the player's call. Idle residents earn their house's taxes but produce nothing, and wander the roads.
- **Orders board:** three slots of timed requests (4 hours) for one to three kinds of goods, sized to 0.5–1.5 hours of the town's own output of each, so they are always reachable and grow with the town. Delivering pays 1.4–1.9× the goods' value in coins plus one reputation per kind of good; each reputation point adds 2% to later orders (up to +100%). Declining or delivering empties the slot for 5 minutes. A new city opens with three small orders for starting goods, which teaches the loop on the first screen.
- **Contentment and strikes:** the town has one mood, 0–100, that drifts toward a target (half-way in about 20 minutes). The target is 50, plus up to +10 when everyone is fed (down to −40 when bread runs out), plus up to +25 from harmony at homes, minus up to 20 for idle residents (the first two are not counted), minus 5 per strike, plus 20 during a festival. Mood sets work speed: ×1 between 40 and 60, up to ×1.2 at 100, down to ×0.7 at 0. After 15 minutes below 25, the biggest crew strikes: it makes nothing, its workers picket outside under a STRIKE sign, and it stays out until the mood is back to 45 or the player pays 30 coins per striker. A festival (100 coins + 5 per resident, 2 bread per resident) adds +20 for two hours. The mood chip in the top bar opens a panel showing every factor.
- **Visible work:** every assigned worker (up to four per building) is a figure on the map doing the job: woodcutters walk to a nearby tree, chop it down and carry the log home (the tree regrows from a stump); quarrymen hew rocks; farmers tend the field; bakery, sawmill and warehouse hands make deliveries. Workers go home at night. The figures show the economy; the numbers come from the simulation.
- **Roads:** a building only works if one of its edge tiles touches a road network connected to the Town Hall.
- **Terrain adjacency:** woodcutters gain output per forest tile nearby, quarries per rock tile, farms per water tile. Forest, rock and water tiles cannot be built on.
- **Harmony:** gardens and fountains radiate harmony; houses within range earn more coins.
- **Fish:** a Fishery on the riverbank catches fish (×1.2 in spring, ×0.6 in winter). Cottages eat half bread and half fish when the town has both, and either alone feeds them; eating both is a varied diet (+5 mood).
- **Chains:** farms → grain → bakery → bread → houses. Unfed houses earn half. Woodcutter → wood → sawmill → planks, needed for higher-tier upgrades.

## Depth: candidate mechanics (owner to choose)

Ideas in the spirit of Township and Frostpunk, building on worker assignment. Not built; listed so the owner can pick.

| Idea | Inspired by | What it adds |
| --- | --- | --- |
| ~~Contentment and strikes~~ | Frostpunk's hope/discontent | **Built** (see Systems). |
| **Shifts** | Frostpunk's extended shifts | Per-building toggle for a night shift: more output, workers visible at night, mood cost. Uses the existing day/night cycle. |
| ~~Orders board~~ | Township's train and helicopter orders | **Built** (see Systems). |
| **Forestry and depletion** | Banished, Anno | Felled trees stop yielding until they regrow; a Forester replants. Quarries exhaust nearby rock over time. Makes placement a long-term decision. |
| **Skilled workers** | Frostpunk's engineers | A school turns residents into craftsmen; advanced buildings need them. A second population tier without a new resource. |
| **Commutes** | Banished, Pharaoh | Workers live in the nearest cottage with a free bed; long walks cost output. Rewards building homes near work. |
| **Seasons** | Frostpunk's cold, Banished | **First part built** (see the proposal below). |

Recommended next: the rest of Seasons (fire, floods, sickness; proposal below), then Forestry. Orders could later unlock by reputation tier (bigger, rarer merchant contracts) or feed the Bridges trade routes.

## Proposal: seasons

A year of four seasons, each a fixed span of real time (suggested: 2 hours each, so a year takes 8 hours and a day of play sees every season). Like everything else it runs off the clock passed into the engine, so offline catch-up still matches online play; a season change is one more event that splits the simulation. The day/night cycle stays; seasons tint and dress the map on top of it.

| Season | Effects | Player counter-play |
| --- | --- | --- |
| **Spring** | Farms ×1.2 (planting). Rivers swell: shoreline tiles flood for a while, so a building on a flood tile pauses. Small mood bonus. | Build farms near, not on, the water. |
| **Summer** | Farms ×1.4 (harvest). **Heat**: a mood penalty for homes without shade (gardens and fountains cancel it). **Fire**: a building may catch fire, more likely when it is wooden, crowded and far from water. Fire spreads to neighbours unless a Well (new, 1×1, cheap) is within reach to put it out; a burnt building loses a level, or is destroyed. | Space buildings out, build wells, keep fountains near homes. |
| **Autumn** | Farms ×1.0, woodcutters ×1.2 (dry timber). A one-off **harvest fair**: an extra, well-paid order on the board. | Stockpile bread and firewood for winter. |
| **Winter** | Farms produce nothing. Cottages burn **firewood** (wood, or the product of a new Woodshed) or residents get cold: a large mood penalty and, after a while, **sickness** (some residents cannot work until it passes; a Herbalist shortens it). Bread need ×1.3. Rivers freeze. Snow on the map. | Warehouses for the stockpile, a firewood chain, a herbalist. |

Why it fits: the existing chains get a yearly rhythm (Frostpunk's pressure, but seasonal rather than endless), stockpiling and warehouses gain a purpose, and it plugs straight into contentment (cold, heat and hunger become mood factors) and the orders board (seasonal orders).

New pieces it needs: a season clock in the engine; firewood; Well, Herbalist and Woodshed buildings; fire and sickness rules; snow, autumn leaves and blossom on the map. Suggested order: the season clock with farm and winter effects first (small, testable), then firewood and cold, then fire, then sickness.

**Built (2026-12-20):** the season clock (2 hours a season, the owner's choice; every city starts in spring), farm and woodcutter multipliers, winter bread ×1.3 and firewood (4 wood an hour per level-1 cottage, taken before any sawmill) with a Cold factor of up to −40 (harsh, by the owner's choice: a winter without wood ends in strikes even in a fed town), summer heat of up to −10 (homes with 25+ harmony are shaded), spring air +5, and the seasonal look of the map. **Fire (2026-12-21):** the owner chose damage over destruction. In summer, every 10 minutes each wooden building may catch fire (0.6% a tick; bakeries ×2, sawmills ×1.5; up to ×2 more when crowded by neighbours within one tile). An unchecked fire burns 30 minutes, makes the building idle, may spread to each neighbour (25% a tick), and costs a level when it burns out (never below 1). A Well (1×1, 50 coins and 20 stone) puts out fires within 3 tiles in 5 minutes with no damage. **Sickness (2026-12-21):** every 10 minutes in winter, 4% of healthy residents in cold homes fall ill (scaled by the share left cold). The ill cannot work and cost up to −20 mood. 15% of them recover each tick on their own; a Herbalist (2×2, 2 workers) tends up to 6 per level, and 60% of those recover each tick. **Floods (2026-12-21):** each 10-minute tick in spring the river may rise (12%). Every riverside building (water within one tile) floods for 30 minutes: idle, −2 mood each, no damage. A flooded farm gets silt, ×1.3 grain until the end of summer. A Levee (1×1, 40 coins, 30 stone) holds the water back within 3 tiles, so a player trades silt against safety. **Harvest fair (2026-12-21):** when autumn begins, a fair order joins the board until autumn ends, once a year: 2–3 hours of the town's grain and bread, paid at 3× their value (ordinary orders pay 1.4–1.9×), +5 reputation and a free 2-hour festival. It cannot be declined, only missed. Not built: the woodshed.

All three owner questions are answered: 2-hour seasons, fire damages but never destroys, and winter is harsh enough to cause strikes.

## More ideas to raise the fun

- **Events and visitors** (built, `src/game/visitors.ts`): a travelling merchant with rare goods, a bard who throws a free festival, wolves at the forest edge, a royal inspector who pays a bonus when the town is content. Short, optional, readable at a glance.
- **Quests and a guided first hour** (built: 13 goals in `src/game/goals.ts`, plus season warnings): "Build 3 cottages", "Keep everyone fed for an hour", with rewards; teaches one system at a time.
- **Districts** (built: +5% per same-kind neighbour within 2 tiles, up to +15%): buildings of a kind near each other get a bonus (a craftsmen's quarter), so layout matters more.
- **Research at the Town Hall** (built): a tech tree of 14 studies in three tiers, see `src/game/research.ts`.
- **Shifts** (table above): a night shift for more output at a mood cost.
- **Decorations that matter** (built: flower bed, banner, statue, plus beauty in the mood): statues, banners and flower beds that add harmony and let players personalise the city.
- **A city chronicle and achievements** (chronicle built; achievements not yet): a log of the town's history ("Year 3, winter: the great fire of the bakery quarter").
- **Bridges** (built against three game-run neighbour towns: Trading Post, bridges, hourly trade routes; real players' cities wait for a server): trade with neighbours' cities, later shared projects.

## Later (not built yet)

- Accounts and server-side saves (server-authoritative: the same engine runs on the server and validates every command).
- **Bridges** — the namesake: link your city to neighbours' cities to open trade routes; guild projects built together.
- Quests and a guided early game; seasonal events; research tree; expansions of the buildable area.
- Sprite art pipeline; sound.
