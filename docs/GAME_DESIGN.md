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

- **Resources:** coins, wood, stone, grain, planks, bread. Storage is capped (Town Hall + Warehouses).
- **Population and workers:** houses provide residents; each workplace has a number of jobs (more per level) and the player assigns residents to it. Output scales with the share of jobs filled. A newly finished or upgraded workplace takes idle residents automatically; after that, moving people between jobs is the player's call. Idle residents earn their house's taxes but produce nothing, and wander the roads.
- **Orders board:** three slots of timed requests (4 hours) for one to three kinds of goods, sized to 0.5–1.5 hours of the town's own output of each, so they are always reachable and grow with the town. Delivering pays 1.4–1.9× the goods' value in coins plus one reputation per kind of good; each reputation point adds 2% to later orders (up to +100%). Declining or delivering empties the slot for 5 minutes. A new city opens with three small orders for starting goods, which teaches the loop on the first screen.
- **Visible work:** every assigned worker (up to four per building) is a figure on the map doing the job: woodcutters walk to a nearby tree, chop it down and carry the log home (the tree regrows from a stump); quarrymen hew rocks; farmers tend the field; bakery, sawmill and warehouse hands make deliveries. Workers go home at night. The figures show the economy; the numbers come from the simulation.
- **Roads:** a building only works if one of its edge tiles touches a road network connected to the Town Hall.
- **Terrain adjacency:** woodcutters gain output per forest tile nearby, quarries per rock tile, farms per water tile. Forest, rock and water tiles cannot be built on.
- **Harmony:** gardens and fountains radiate harmony; houses within range earn more coins.
- **Chains:** farms → grain → bakery → bread → houses. Unfed houses earn half. Woodcutter → wood → sawmill → planks, needed for higher-tier upgrades.

## Depth: candidate mechanics (owner to choose)

Ideas in the spirit of Township and Frostpunk, building on worker assignment. Not built; listed so the owner can pick.

| Idea | Inspired by | What it adds |
| --- | --- | --- |
| **Contentment and strikes** | Frostpunk's hope/discontent | A town mood from food, harmony, housing and idleness. Low mood slows work, then a workplace strikes until a demand is met. Gives the numbers a human face. |
| **Shifts** | Frostpunk's extended shifts | Per-building toggle for a night shift: more output, workers visible at night, mood cost. Uses the existing day/night cycle. |
| ~~Orders board~~ | Township's train and helicopter orders | **Built** (see Systems). |
| **Forestry and depletion** | Banished, Anno | Felled trees stop yielding until they regrow; a Forester replants. Quarries exhaust nearby rock over time. Makes placement a long-term decision. |
| **Skilled workers** | Frostpunk's engineers | A school turns residents into craftsmen; advanced buildings need them. A second population tier without a new resource. |
| **Commutes** | Banished, Pharaoh | Workers live in the nearest cottage with a free bed; long walks cost output. Rewards building homes near work. |
| **Seasons and needs** | Frostpunk's cold | Winter raises bread use and adds firewood demand; stockpile in autumn. |

Recommended next: Contentment and strikes, then Forestry. Orders could later unlock by reputation tier (bigger, rarer merchant contracts) or feed the Bridges trade routes.

## Later (not built yet)

- Accounts and server-side saves (server-authoritative: the same engine runs on the server and validates every command).
- **Bridges** — the namesake: link your city to neighbours' cities to open trade routes; guild projects built together.
- Quests and a guided early game; seasonal events; research tree; expansions of the buildable area.
- Sprite art pipeline; sound.
