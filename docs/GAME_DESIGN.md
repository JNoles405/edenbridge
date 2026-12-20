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
3. Output depends on **where** you built it, **whether it is connected** by road to the Town Hall, and **whether you have workers**.
4. Growth of the Town Hall unlocks new buildings and higher levels.

## Systems (first playable slice)

- **Resources:** coins, wood, stone, grain, planks, bread. Storage is capped (Town Hall + Warehouses).
- **Population and workers:** houses provide residents; production buildings need workers. A worker shortage slows every workplace evenly.
- **Roads:** a building only works if one of its edge tiles touches a road network connected to the Town Hall.
- **Terrain adjacency:** woodcutters gain output per forest tile nearby, quarries per rock tile, farms per water tile. Forest, rock and water tiles cannot be built on.
- **Harmony:** gardens and fountains radiate harmony; houses within range earn more coins.
- **Chains:** farms → grain → bakery → bread → houses. Unfed houses earn half. Woodcutter → wood → sawmill → planks, needed for higher-tier upgrades.

## Later (not built yet)

- Accounts and server-side saves (server-authoritative: the same engine runs on the server and validates every command).
- **Bridges** — the namesake: link your city to neighbours' cities to open trade routes; guild projects built together.
- Quests and a guided early game; seasonal events; research tree; expansions of the buildable area.
- Sprite art pipeline; sound.
