# Edenbridge — Handover

How the work has been run, what was decided and why, and which mistakes have
already been paid for. The README says what the game is; the design is in
[docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).

## 1. What it is

- A persistent, browser-based **city builder** called **Edenbridge** (the owner set the name and the genre on 2026-12-20). Genre reference points: Elvenar, Imperia Online. Goal: better UI, graphics and gameplay than those.
- **Next.js 16.5** (App Router, Turbopack), **React 19.3**, **TypeScript**, **Tailwind v4**, **Vitest 5**. npm.
- Repo: https://github.com/JNoles405/edenbridge.git (`origin`; was empty when connected). Local folder `F:\Edenbridge`.
- **Live: https://edenbridge-xi.vercel.app**
- Qoder project id: `2e8f958e-29d1-41c9-91ab-048ed09730d5`.
- Hosting: **Vercel** project `edenbridge` (id `prj_ac0iVkE4gTsYpXEMq8IxcZi5sTcJ`, team `jnoles405s-projects`), linked to the GitHub repo: **every push to `main` deploys to production**; other branches get preview URLs. AWS is planned for persistent game state once accounts exist; nothing on AWS yet.

## 2. Standing constraints

- **It is an original game.** Same genre as Elvenar / Imperia Online, but no names, art, characters or layouts copied from them.
- **Third-party art must be CC0 or similarly free for commercial use**, and is credited in the README even when credit is optional. Raw downloaded packs live in `.assets/` (git-ignored); only the baked sprites in `public/sprites/` are committed, with the pack's licence beside them.
- **The rules live in `src/game/` and are pure TypeScript** — no React, no DOM, no `Date.now()` inside. Time is always passed in as `now`. This is what lets the same code run on a server later to validate every player action (server-authoritative design). Do not break it.
- Every player action is a **command**: `(state, args, now) -> { ok, state } | { ok: false, error }`. Commands never mutate their input.
- Do not provision AWS resources without the owner's go-ahead (cost). Pushing to `main` publishes to the live site, so push only what is verified.

## 3. How the work is run

- `HANDOVER.md` and the Qoder entry are updated **in the same commit as the change they describe**.
- **Push after each change** (owner's standing instruction, 2026-12-20): once a change passes tests, type check, lint and its browser check, commit and push to `main` without asking. Pushing deploys to the live site, so "verified first" still holds; check the Vercel deploy reaches READY afterwards.
- Measure rather than reason: balance and production claims are checked with tests or by reading numbers off the running game.

## 4. Building, running, testing

```
npm install
npm run dev        # http://localhost:3000
npm test           # vitest run — engine tests in src/game/game.test.ts
npx tsc --noEmit
npm run lint
npx next build
```

- `.claude/launch.json` has a `dev` entry for the desktop app's browser pane.
- **Saves** are in the browser's localStorage under `edenbridge.save.v1`. "Start a new city" is in the menu behind the Edenbridge logo.
- Deploys happen on push to `main` (Vercel Git integration). The Vercel CLI is not installed; use the Vercel connector (MCP) or install the CLI with `npm i -g vercel`.
- To test offline progress, rewind the save in the browser console (shift `time` and every `construction.startedAt/endsAt` back by the same amount), then reload.
- To preview a time of day, type `window.edenPhase = 0.84` in the console (0 dawn, 0.35 day, 0.69 dusk, 0.84 night); `delete window.edenPhase` returns to the real clock. Visual only; the simulation is untouched.
- **Rebaking building sprites:** `npm run bake` (or the `bake` entry in `.claude/launch.json`), then open http://localhost:4510 and wait for "Done". It needs three free KayKit packs (kaylousberg.itch.io) unpacked under `.assets/`: `kaykit-medieval-hexagon/` (buildings, conifers, rocks), `kaykit-forest/` (Forest Nature Pack: broadleaf trees, bushes) and `kaykit-resource-bits/` (log, plank, stone and cloth piles). Paths in `models.json` are relative to `.assets/`. A model can be sized by `height` (tiles tall), `tiles` × `fill` (ground footprint) or `k` (scale); packs use different units, so prefer `height` or `tiles` when mixing them. Which model becomes which sprite, its size and any extra props are in `scripts/bake/models.json`. `http://localhost:4510/?sheet=<folder under .assets>` shows a contact sheet of every model in a folder from the game's camera (the folder needs a `scripts/bake/sheet-*.json` list).
- **Rebuilding the Blender models** (every asset not from an itch.io pack; see section 6, 2026-12-21 "Blender models"): `& "C:\Program Files\Blender Foundation\Blender 4.5\blender.exe" --background --factory-startup --python scripts/blender/edenbridge_models.py` takes ~7 s and writes one `.glb` per model to `.assets/blender/` plus `edenbridge_models.blend` (to open and look at). Append `-- manor cow` to rebuild only some (a partial run does not overwrite the .blend). Then `npm run bake` as below; they are in models.json as `blender/<name>.glb` with `"k": 1`. The script is the source: edit it, not the .blend. The props (snowman, fences, carts, lamps and so on) are a second script, `scripts/props/edenbridge_props.py`, run the same way (~10 s); see "Blender props" in section 5.
- **Rebaking characters:** `http://localhost:4510/?chars` bakes the animated townsfolk and workers from `scripts/bake/characters.json` (needs `.assets/kaykit-adventurers/`, the free Adventurers pack). Each character becomes `public/sprites/char_<name>.png`, an atlas with a row per animation and facing, and `public/sprites/characters.json` describes the grid. `?clips=<character>` previews every animation clip in the pack (four frames each) to choose clips by eye.
- **Testing hooks for people:** `window.edenWorkers` (the worker figures, a Map) and `window.edenFelled` (felled trees). To catch a worker mid-job for a screenshot, set `until` far ahead on workers whose `phase` is `"work"`; to see a tree fall, set it to now.
- **A test town for visual checks:** write a temporary `src/game/*.test.ts` that builds a city with the real commands (`place`, `advance`) and writes the JSON to a file, paste it into `localStorage["edenbridge.save.v1"]` in the browser pane and reload. Delete the file afterwards; it is not part of the suite.
- To measure rendering cost, time each `requestAnimationFrame` callback (wrap `window.requestAnimationFrame` in the console). Do **not** judge by frames per second in the desktop app's browser pane: it caps at ~30 fps when shown and throttles to a few fps when hidden.

## 5. Architecture worth knowing

```
src/game/      pure rules: config (all balance data), terrain (seeded map), sim (analysis + time), commands
src/render/    canvas 2D isometric renderer: baked sprites (KayKit) and effects; no object is drawn in code
src/components Game.tsx (state, clock, input, save) and ui.tsx (HUD panels)
```

- **State is small and serialisable**: seed, clock, resources, buildings. The terrain is *not* stored; it is regenerated from the seed (`generateTerrain`, cached). Same seed gives the same map on any machine.
- **`analyze(state)`** derives everything that depends on layout: occupancy grid, road network connected to the Town Hall (flood fill), harmony field, terrain bonuses, jobs and staffing, storage, per-building flows. It is recomputed only when the layout or a level changes, not per tick.
- **`advance(state, now)`** splits time at each construction completion, simulates each span with a fixed layout in steps of at least 60 s (max 500 steps per span), and caps catch-up at 7 days. Order inside a step: primary producers → converters (bakery, sawmill; scaled down by the scarcest input) → houses (share bread evenly; unfed fraction earns half).
- **Coins are not storage-capped**; every other resource is.
- A building works only if it is finished, touches a road connected to the Town Hall (unless `needsRoad: false`), and has workers. **Workers are assigned per building** (`Building.workers`). Jobs at a level are `jobsAt(type, level)` = `round(def.workers × levelScale)`; a workplace's output (and a warehouse's extra storage) scales by `staffed / jobs`. `staffed` is the assignment capped by jobs and by residents, handed out in building order, so losing a cottage short-staffs the newest workplaces first. `idle = residents − all assignments`.
- **Orders board** (`src/game/orders.ts`, numbers in config.ts `ORDER_*`). State gains `orders` (three slots: an open order, or empty until `readyAt`), `orderSeq` and `reputation`, all optional so old saves load; `advance()` withdraws expired orders and fills due slots at the end of every call (`ordersDue` keeps it from re-analysing every tick). An order is decided by `rng(seed ^ orderSeq·golden)` and the layout at posting time only, never `Math.random`, so a server can re-derive it. Amounts come from **gross** output (`grossOutput`), not net: bread is net-negative in a fed town but still orderable. Capped at 60% of storage. Commands: `fulfilOrder`, `declineOrder`. Orders never change resources inside `advance()`, so offline catch-up still equals online play.
- **Contentment and strikes** (`src/game/mood.ts`, numbers in config.ts after the orders block). State gains `contentment`, `grievance`, `festivalUntil` and `fed`; buildings gain `strike`; all optional so old saves load (a missing mood reads as 60). `step()` reads `outputMult()` (0 on strike, `workMult(mood)` for workplaces, 1 otherwise) at the start of each step, then calls `stepMood()` after production. That eases the mood toward `moodTarget(moodFactors())` with an exact exponential (one long step equals many short ones while the target holds), starts a strike after 15 minutes below 25, and ends all strikes at 45. **Strikes start at step boundaries**: online every second, offline every 60 s for absences up to about 8 hours and every span/500 beyond, so after a long absence a strike can start up to that much later than it would have online. Reports (`analysis`) do not include mood; anything that shows live output (netRates, Inspector, popups) multiplies by `outputMult()`. Commands: `settleStrike`, `holdFestival`.
- Assignment rules: `assignWorkers(state, id, count, now)` is the only way to change it. `place()` gives a workplace `workers: 0`; when its construction (or an upgrade) finishes, `advance()` tops it up from the idle pool. Saves from before assignment have no `workers` field: `migrate()` (run on load in Game.tsx) staffs workplaces in building order, as the old rules effectively did.
- Builders: at most 2 constructions at once (`MAX_BUILDERS`); roads are instant and need no builder. A building cannot exceed the Town Hall's level. Upgrades to level 3+ also cost planks.
- Buildings keep producing while they upgrade (a deliberate choice: less punishing than the genre norm).
- **Renderer** (`src/render/`), Canvas 2D, all art drawn in code:
  - `draw.ts` primitives (iso projection `P`, lit boxes, gabled roofs with tile courses, windows that glow, cast shadows). Light comes from the upper left.
  - `terrainArt.ts` ground cached once per seed to an offscreen canvas (1.5× on high-DPI screens): textured grass, beaches and water depth *derived for looks only* from the terrain map, cliff strata. Animated each frame: water glints, shoreline foam, waterfalls off the island edge.
  - `buildings.ts` one function per building type; returns night light sources. Everything that is an object is a **baked sprite** (`spriteKey()` says which); until it has loaded the building shows as a bare plot. Only ground, roads and effects (smoke, flames, glows, sawdust) are drawn in code.
  - `sprites.ts` loads `public/sprites/manifest.json` and the PNGs in the background on the first frame. The manifest gives each sprite's size, the pixel where its footprint centre sits, and the model's height (used for its cast shadow). New buildings show the pack's three construction-stage models in turn.
  - Sprites are rendered by `scripts/bake/` with Three.js from an orthographic camera at 45° azimuth and **30° elevation**: that is the angle that gives the game's 2:1 tiles (64×32). At 2× resolution one tile unit is 90.5 px. Game tile x maps to three's +X, tile y to +Z; light comes from −X (the screen's upper left), matching the code-drawn shading.
  - `effects.ts` trees and rocks: the baked KayKit sprites: conifers `tree_a0..3`/`tree_b0..3`, broadleaf `broad_0..7` (grouped into groves of about 6×6 tiles, 80% broadleaf inside a grove and 15% outside), bushes `bush_0..3` under single-tree forest tiles, rocks `rock_a0..e1`; each picked per tile from its seed, cloud shadows and bodies, particles (dust, sparkles, completion ring), floating "+N" output, walkers.
  - `people.ts` the townsfolk and workers. Loads `characters.json` and the atlases; `drawCharacter()` picks the row from the walking direction (atlases hold facings toward tile +x and tile −y; the other two are mirrored). Workers are figures per assigned worker (max 4 per building) with a small state machine: home → out → work → back (carrying) → home. Woodcutters claim a forest tile within 4 tiles; when the job ends both trees on the tile fall (0.9 s), leave stumps, and regrow after 50 s (`treeFx()`, read by the renderer). Quarrymen hew rock tiles; farmers tend spots inside the farm (drawn just after the farm object, which would otherwise paint over them); shop hands walk a delivery loop. At night, jobs end and workers stay home. Effects are presentation only: the simulation decides output. Townsfolk (effects.ts walkers) are idle residents plus a few errand-runners, capped at 40.
  - `daylight.ts` a 24-minute day cycle (visual only): multiply tint over the frame, then additive warm light from windows, braziers and lamps.
  - `renderer.ts` layer order: sky → ground → water → roads/highlights → depth-sorted objects → particles → cloud shadows (clipped to the island) → night tint + lights → fireflies → cloud bodies → birds → popups → vignette → intro. Off-screen objects are culled. Sort key for a building is `x + y + 2·size − 1`.
  - **Touch input** (Game.tsx): pointer events only, no touch events. `pointers` holds every finger on the canvas; a second finger starts a pinch (`pinch` ref) that zooms about the midpoint by the change in finger distance and pans by the midpoint movement, and drops whatever the first finger started (tap, pan, road painting). When a finger lifts mid-pinch, the remaining one keeps panning but can no longer tap. Wheel, pinch and the on-screen + / − buttons all go through `zoomAt()` (limits `ZOOM_MIN`/`ZOOM_MAX`). The page itself cannot zoom (`viewport` in layout.tsx sets `user-scalable=no`), so a pinch on a panel does nothing rather than zooming the UI.
- **Seasons** (`src/game/seasons.ts`, numbers at the end of config.ts). Four seasons of `SEASON_MS` (2 h, the owner's choice) counted from `state.seasonEpoch`, which `newGame` sets to its `now` and `advance()` fills in (`??=` the save's own time) for old saves, so every city starts in spring. **A season change ends a simulation span like a finished construction does** (`nextSeasonChange` in `advance()`), so every step lies inside one season and offline equals online. `outputMult(s, b, t)` now takes the time and multiplies in `seasonOutput()` (farms 1.2/1.4/1/0, woodcutters ×1.2 in autumn); `step()` passes its own `t`, the HUD uses `state.time`. Winter: cottages eat `WINTER_BREAD` (×1.3) and burn `FIREWOOD_PER_HOUSE` wood an hour; **the hearths take wood after the primaries produce and before converters run**, so a sawmill cannot freeze the town. The share warmed goes into `stepMood(..., warm)` and `state.warm`, like `fed`. Mood factors: Spring air +5, Summer heat up to −10 (homes with harmony ≥ `HEAT_SHADE` are shaded), Cold up to −40. **Winter is harsh by the owner's choice (2026-12-21)**: a fed town whose only trouble is the cold settles at 20, below the strike line, so a winter without wood ends in strikes; harmony at home (up to +25) or a festival can hold it off.
- **Fire** (`src/game/fire.ts`, numbers at the end of config.ts). The owner ruled that **fire only damages, never destroys**: a building that burns out unchecked loses one level, never below 1. Fire ticks fall every `FIRE_TICK_MS` (10 min) counted from `seasonEpoch`; `advance()` treats the next tick as an event while it is summer or anything burns, and each fire's `endsAt` as an event too, then calls `resolveFires(s, t)` after every span. That function, in order: douses any burning building a finished well now covers (so a well built during a fire helps), ends fires that are due (applying the level loss), then on a tick spreads unchecked fires to neighbours (`FIRE_SPREAD` 0.25 each) and, in summer only, starts new ones (`FIRE_CHANCE` × type risk × crowding). **All rolls are `roll(seed, building id, tick, source)`, a hash, never `Math.random`**, so the same city burns the same way online and offline. Fire spreads after summer ends while anything burns. "Neighbour" means at most one empty tile between footprints (`gap() <= 1`); a well covers a building with fewer than `douses` (3) empty tiles between. A burning building makes nothing (`outputMult` 0, including cottage taxes), cannot be upgraded, and costs 4 mood. Wells: 1×1, 50 coins + 20 stone, KayKit's blue well (the red one is the fountain).
- **Winter sickness** (`src/game/sickness.ts`). `state.sick` is a whole number of residents. It moves only on town ticks (the same 10-minute ticks as fire, so `advance()` makes the next tick an event while it is winter or anyone is ill): first some of the sick recover (15% a tick untended, 60% within the herbalists' care), then, in winter only, `healthy × (1 − warm) × 4%` fall ill, rounded with a seeded `roll()` so offline equals online. `analyze()` takes the sick out of the people who can fill jobs (the last workplaces in building order go short, like any labour shortage) and reports `a.sick`. Mood: Sickness up to −20, scaled by the share ill. Herbalist: 2×2, 2 workers, tends `heals` 6 × level scale × staffing; it needs a road and can itself strike or burn. `resolveSickness` is called with a fresh `analyze(s)` after `resolveFires`.
- **Spring floods** (`src/game/floods.ts`). On each town tick in spring, one roll for the whole town (`roll(seed, tick, 17) < FLOOD_CHANCE` 0.12, about 1.4 floods a spring) decides whether the river rises; if it does, every finished building with a water tile within one tile of its footprint (`riverside`) floods for 30 minutes unless a finished levee is within reach (`gap < holds`, 3). Roads and levees never flood. A flooded building makes nothing (`outputMult` 0), cannot be upgraded, costs 2 mood, and loses nothing. A flooded farm gets `silt` = the end of the following summer, ×1.3 output until then; silt ends on a season change, which is already an event. A levee finished during a flood drains it at once (finishing is an event). Levee: 1×1, 40 coins + 30 stone, KayKit's `fence_stone_straight`; its reach ring is orange (sand-yellow and teal were invisible on spring grass).
- **The harvest fair** (`orders.ts`: `makeFair`, `refreshFair`; `commands.ts`: `deliverFair`). `state.fair = { year, order?, delivered? }`, apart from the three board slots. `refreshOrders` (run by `advance` only at `now`, when `ordersDue` says so) posts this year's fair whenever it is autumn and `fair.year` is not this year, and drops the order once autumn has ended. So a town that is away for the whole autumn misses it, by design; and like ordinary orders, its size comes from the town as it stands when it is posted. Wants: grain and bread, whichever the town makes, 2–3 hours of gross output each (capped at 60% of storage), or 40 grain for a town with no food yet. Pays `value × FAIR_PREMIUM` (3) × the reputation bonus, +5 reputation, and adds a 2-hour festival (extending one already on). It cannot be declined. Fair order ids are negative (`-year`) so they never collide with board ids.
- **Research** (`src/game/research.ts`): `GameState.research = { done, current?, second? }` (`second` only with a university; it moves up to `current` when that one ends, so read `studiesOf(s)`, never `current` alone). A study's `endsAt` is an event in `advance()` and `resolveResearch` runs first after each span, so rates change exactly when it finishes (offline equals online). Each effect is a small helper (`techOutput`, `seasonFactor`, `wellBonus`, `leveeBonus`, `careMult`, `firewoodMult`, `storageMult`, `payMult`) called where the rule lives; `techOutput` replaced `seasonOutput` in `outputMult`, so anything that reads `outputMult` (simulation, netRates, the inspector) gets research for free. The UI must use `seasonFactor`, not `seasonOutput`, or ice fishing will not show.
- Season art (`src/render/seasonArt.ts`): the renderer calls `setScene()` each frame; a ground wash clipped to the island (snow in winter) is drawn after water and before roads, a multiply grade before the night tint, and falling snow, leaves or petals in screen space after the popups. Trees, bushes and rocks pick a recoloured sprite (`drawSpriteAt(..., look)`, cached per sprite and look in sprites.ts). The look fades in over 3 minutes. `window.edenSeason = "winter"` pins the look for testing without touching the simulation.
- The left-hand panel is either the orders board or the contentment panel (`left` in Game.tsx); the inspector is on the right.
- **Phone layout** (`src/components/phone.tsx`; `usePhone()`: under 640 px wide, or under 500 px high with a touch pointer, so a phone on its side gets it too). Only a strip of stores and five tabs are always on screen. `left` in Game.tsx is the one open sheet; the tabs' own sheets (build, notices, town, more) are values of it that the desktop ignores. Game.tsx builds the shared pieces once (`cards`, `goalCard`, `panels`, `inspector`, `menuItems`) and each layout places them: a new panel, card or menu item goes in those, never in one layout only. While placing, `PlacingBar` replaces the tabs, with Details for the full card. Selecting a building low on the screen glides the camera (`glide`) so its sheet does not cover it.
- The render loop reads React state through a ref updated in an effect (React 19's lint forbids writing refs during render).
- **Server code** (`src/server/`, docs/SERVER_PLAN.md and SERVER_SETUP.md). `cities.ts` checks an uploaded save (`uploadProblem`: size under 256 KB, version 1, time no more than 5 minutes ahead of the server, known buildings, finite non-negative resources, `migrate` succeeds) and stores it through a `CityStore` with an optimistic version lock: a save names the version it was based on (0 for the first) and loses with 409 if another device saved since. `sqlStore(sql)` takes a tagged-template query function shaped like Neon's `neon(url)`, so the SQL is tested without the driver. `commands.ts` maps command names to the rules, with every argument type-checked (`Object.hasOwn`, so `__proto__` and `toString` are refused). `sync.ts` `onSignIn` decides upload, keep local, take remote, ask, or new. `setup.ts` is where Clerk and Neon plug in; it returns null until then, and `/api/city` answers 503.
- Floating "+N" popups are paced to real output (a 60/h woodcutter shows +1 a minute), so they never contradict the resource bar.

- **Sound** (`src/audio/sound.ts`): every sound is synthesised with the Web Audio API (oscillators and filtered noise), so there are no audio files to download or license. One `Engine` (`sound`) for the page. Browsers refuse audio before a user gesture, so Game.tsx calls `sound.unlock()` on the first pointerdown or keydown. The engine keeps four buses (music, sound effects, ambience, master) and an echo. Game.tsx calls `sound.setScene()` whenever the state changes (season, daylight from `daylight()`, fires, rain, staffed woodcutters, construction sites); continuous layers (wind, rain, fire, crickets) ease toward it, and a 120 ms timer schedules music a little ahead (a pentatonic scale and four-chord loop per season, slower and sparser at night and in winter) plus birds, axe chops, hammering, fire pops and thunder. One-shots: `place` (a new building), `complete` (a level finished), `chime` / `error` (every green / red toast through `flash`), `coin` (orders and the fair). Settings (music, sounds, volume) are in localStorage `edenbridge.audio.v1` and toggled in the Edenbridge menu. Not in `src/game`: sound is presentation only.

- **Night shifts** (`Building.nightShift`, `setShift` command, numbers `NIGHT_SHIFT_*` in config.ts). A workplace that produces something can run through the night: `outputMult` multiplies by 1.35, and `moodFactors` adds −3 per shift, capped at −15. Only finished buildings count toward the mood. On the map its workers keep working after dark (`Worker.ns` in people.ts) and the building stays lit. Tests live in `src/game/features.test.ts`, the new file for this round's features, which also exports `town()` and `ok()` helpers.

- **Honours** (`src/game/achievements.ts`). `state.title` (index into `TITLES`: Hamlet 0, Village 25, Town 75, Market Town 150, City 300, Great City 500 residents) and `state.achievements` (ids). `resolveHonours(s, analyze(s), now)` runs **once at the end of every `advance()`**, not per span: it only adds coins (a title's purse, paid for every title passed, so a jump pays them all) and reputation (+1 per achievement), and writes the chronicle. Titles are never taken back. Achievement checks are plain predicates over the state and the analysis; later features add their own entries to `ACHIEVEMENTS`. The title shows under the name in the top bar; the panel is 🏅 Honours in the menu; Game.tsx toasts (with a fanfare) new ones, but not those gained while loading a save.

- **Second citizen class and new goods.** Six goods (`wool`, `cloth`, `hops`, `ale`, `iron`, `tools`) join `RESOURCES`; `BASIC_RESOURCES` are the first seven, and the top bar shows the rest only once the town holds one or more or has a rate for it. Chains: Sheep Farm → wool → Weaver → cloth; Hop Garden → hops (+ grain) → Brewery → ale; Iron Mine → iron (+ wood) → Smithy → tools. The **Townhouse** (Town Hall 4) is a second kind of home: `HOME_TYPES` / `isHome()` replace every `type === "house"` check (food, firewood, harmony, mood, inspector). It eats bread and fish like a cottage and also wants `LUXURIES` (cloth, ale); in `step()` homes buy luxuries after food, shared evenly, and a home that wants them pays `LUX_BASE` (0.4) of its taxes plus `LUX_EACH` (0.3) per luxury, scaled by the share supplied (`state.luxury` keeps the last shares for the inspector). **Tools gate the late game:** every upgrade to level 6 and above (`TOOLS_FROM_LEVEL`) costs tools, the Town Hall's included; the smithy unlocks at Town Hall 5, so the Town Hall's own 5→6 upgrade can always be paid. Sprites: townhouses are the pack's blue-roofed homes (two designs), weaver, brewery (blue tavern with barrels), iron mine (blue mine with ore) and smithy (red blacksmith); the sheep farm and hop garden are code-drawn (sheep wander; the hop bines are bare in winter, from the new `Look.season`). Two new build tabs: 🧶 Crafts and ⚒️ Iron.

- **School and skilled workers** (`src/game/school.ts`). Courses work like Torn's education: one at a time for the whole town, paid up front (`COURSE_COST`), `COURSE_MS` (20 min) long, ending on their own as an `advance()` event (`resolveSchool`, written to the chronicle). A course teaches `courseSeats()` residents (4 × levelScale of the best school) one of six `TRADES`, never more than that trade has jobs. Skilled residents are a count per trade in `state.school.skilled`, not people on particular buildings: `skillMult(s, type)` = 1 + `SKILL_BONUS` (0.25) × skilled ÷ the trade's jobs (capped at 1), and it is one more factor in `outputMult`. School needs Town Hall 3; the panel is in the school's inspector, and every trained workplace shows a 🎓 row. New achievement "Master Craftsmen" (19 in all).

- **Fire art** (`src/render/fx.ts`). Burning buildings draw the painted flames of the Fire VFX Pack by Dolkyns: "Real Flame" on the roof line and "Ground Flame" at the base (a doused fire gets only small roof flames). `scripts/fire-sheets.mjs` (uses `sharp`, already in node_modules via Next) crops each 256 px frame to the box the flame fills across all frames and scales it to 80 px (flame) and 56 px (ground), giving `public/sprites/fx_flame.png`, `fx_ground.png` and `fx.json` (24 frames, 6 columns, 24 fps). `drawFx(ctx, key, x, y, height, t, offset)` picks the frame from the clock. The code-drawn flames remain the fallback until the sheets load; the smoke and steam are still code-drawn (the pack has none).

- **Daily gifts** (`src/game/daily.ts`). One gift per UTC calendar day (`dayOf(now)` = floor(now / 86,400,000)), so the day boundary is midnight UTC, not the player's midnight. `GameState.daily = {streak, last}`. `nextClaim(s, now)` says whether today's gift is open, the streak it would make (yesterday claimed → streak + 1, otherwise 1) and the cycle day `(streak − 1) % 7`. `DAILY_GIFTS` is a seven-day cycle that grows to day 7 (800 coins, 100 planks, +3 reputation); `giftFor` scales goods by +25% per Town Hall level above 1. `claimDaily` fills goods up to storage (coins uncapped), and calls `resolveHonours` itself so the "Faithful" achievement (7 in a row) lands on the claim, not the next tick. The `DailyCard` (research.tsx) sits above the goal card only while a gift is open.

- **Bandit raids** (`src/game/raids.ts`). Computer-only (no player can attack another). From Town Hall 3, on every `RAID_TICK_MS` (4 h, from the season epoch) a hashed roll (`RAID_CHANCE` 0.35, salt 41) may set `s.raid = {at: tick + 30 min, strength}`. Strength = (10 + 0.3·residents + 6·TH level) × 0.8–1.2. Both the tick and `raid.at` are `advance()` events. Defence = `towerDefence` (each Watchtower: 20 × levelScale × its share of staffed jobs) + `raid.militia`. `callMilitia` pays 2 bread per defender (one per 4 residents), once per raid. Held: bounty 4 × strength coins, +1 reputation, `raidsHeld++` (achievement "Stout Walls"). Not held: the share 0.1 + 0.25·(1 − defence/strength), capped at 0.35, of every stored good except coins. Buildings are never touched. `s.lastRaid` keeps the result for the toast. `RaidCard` (research.tsx) shows while bandits are on the road.

### Caravans (src/game/caravans.ts)

- Four fixed `MARKETS` (not seeded): Saltmere (TH3, 2h, safe), Highcairn (TH3, 4h, 5% robbers, +1 rep), Ambergate (TH4, 8h, 10%, +2), Sunreach (TH5, 12h, 15%, +3). Each `buys` four goods.
- Price = `ORDER_VALUE` × market `premium` × `priceSwing` (0.75–1.35, `roll(seed, slot, market*100+goodIndex, 53)` with a `PRICE_MS` 6h slot from the season epoch) × `reputationMult` × `payMult`. The coins are fixed in the `Caravan` when it leaves.
- `sendCaravan(state, market, good, amount, guarded, now)`; all refusals come from `caravanBlocker` (the UI shows the same text). Needs `tradeOpen` (a staffed Trading Post). `MAX_CARAVANS` 2, load `CARAVAN_LOAD` 100 × TH level. Guards cost `GUARD_SHARE` 12% of the takings in coins, up front.
- Robbery is `robbedOnRoad`: `roll(seed, caravan.id, 59) < risk`, never when guarded; robbed caravans bring half the coins and no reputation.
- `advance()` splits time at each `returns`; `resolveCaravans` pays, counts `caravansDone`, sets `farthest` (safe Sunreach) and `lastCaravan` (the UI toast watches its id). Achievements `merchant` (10 home) and `far_horizons`.
- The server command list has a new arg kind `resource` (any resource but coins).
- UI: a "Distant markets" section at the bottom of the Trade panel (was "Neighbours"; the menu button is now "🌉 Trade").

### Wonders (src/game/wonders.ts)

- Three building types with `limit: 1`, size 3, maxLevel 5, `needsRoad: false`, beauty 2: `gardens` (TH4), `colossus` and `observatory` (TH5). They live in their own "Wonders" build group.
- Effects read the finished level (`wonderLevel`; a burning wonder counts 0): `wonderMood` (+3/level, a mood factor "Hanging Gardens"), `wonderTaxMult` (+8%/level on homes' taxes, in `step()`), `wonderStudyMult` (−8%/level on study time, applied in `startResearch`, so a study already under way is unchanged).
- Sprites `gardens`, `colossus`, `observatory` in models.json (green well with trees, yellow castle, blue tower and church); 62 sprites baked.
- Achievement `wonder`: any wonder at level 5.

### Land (src/game/land.ts)

- The map is 72 × 72 squares (`MAP_SIZE`), 12 plots a side; it was 48 (`OLD_MAP`) until 2026-12-28. It grew to the **south and east only**, so every old square, plot, marsh, site and tree is where it was and no save was converted. `PLOT` is 6 tiles. A plot's number is `plotAt(px, py)`, never `py * PLOTS + px`: the first 8 × 8 keep their old numbers and the rest follow. A square that is **saved** (`shaped`, `ground.jobs`) goes by `squareKey(x, y)`; `y * MAP_SIZE + x` is only for arrays that live in memory. The town's middle is `CENTER`, not `MAP_SIZE / 2`. A new town owns plots 2..5 in both directions (tiles 12..35). `state.land` is missing in old saves and in new games: `landOf()` then derives the start plots plus every plot a building touches, so no existing building ends up outside. `buyLand` writes the full list.
- `checkPlacement` refuses tiles outside owned land after the terrain check (so water still says "Blocked by water"). `move` passes `land: landOf(s)` with the building removed, or a derived land would shrink.
- `landCost`: coins 600·1.3ⁿ, stone 150·1.22ⁿ, planks 80·1.22ⁿ (n = plots bought) up to n = 6, then ×1.07 and ×1.05 a plot. `landBlocker`: adjacency by edge, cap `PLOTS_PER_LEVEL` 6 × Town Hall level.
- UI: mode `{ kind: "land" }` from the menu's "🗺️ Buy land"; a tap buys the plot under it. The renderer shades unowned plots, outlines buyable ones in gold, and draws short price tags (coins only; the bar has the full price and how many plots are left) after the object layer (so trees do not cover them) at `12 / min(1, zoom)` px so they stay readable zoomed out.
- Achievement `landlord` (22 plots owned, i.e. 6 bought).

### Weather (src/game/weather.ts, src/render/weather.ts)

- `weatherAt(s, t)`: slot = `WEATHER_MS` (2 h) from the season epoch, `roll(seed, slot, 67)` against a per-season table (winter has snow, never storms; summer never snow). With 2-hour seasons a weather slot lines up with a season, so each season has one weather.
- Effects: `weatherMult` inside `outputMult` (rain ×1.15 for `RAIN_CROPS`, storm ×0.75 for `OUTDOOR`); `rainy` stops new summer fires in `resolveFires`; `lightningTarget` (only at the storm's `startsAt`, chance 0.4, salts 71/73) ignites one flammable building in `resolveFires` and records `s.lightning` for the toast. `advance()` splits time at `nextWeatherChange`.
- Render: `drawWeather` after `drawSeasonFall`, in screen space: grey overlay, slanted streaks, random flashes in storms plus one when `lightning.at` is under 400 ms old. Sound: `rain` in the scene is 0.6 for rain, 1 for storms (the audio already plays thunder above 0.8). The season chip shows the weather icon and its effect in the tooltip; the season card in the mood panel says it in words.

### Islands and difficulty (terrain.ts, difficulty.ts)

- `generateTerrain(seed, island = "river")`, cached per `seed:island`. Always go through `terrainOf(state)` in game code (analyze's default, checkPlacement, floods, Game.tsx), or a Highlands town would be checked against river-valley terrain. Islands change the forest and rock thresholds, where rock may lie, and the number of ponds (0–3); ponds never touch the town site.
- `DIFFICULTY`: `start` multiplies `START_RESOURCES` in `newGame(seed, now, { island, difficulty })`; `fire` multiplies `fireChance`; `raids` multiplies both `RAID_CHANCE` and raid strength. Defaults (`river`, `normal`) are not written into the state, so old saves are unchanged.
- terrainArt caches the ground canvas and shore info by the terrain array itself, not the seed.
- UI: `NewCityDialog` (ui.tsx) replaces the old confirm().

### Social features (src/game/social.ts, src/server/social.ts, /api/social)

- One POST route, `{ action, ... }`; every rule is in `socialAction(store, cities, owner, body, now)`, tested on `memorySocialStore()`. `sqlSocialStore` is the Postgres version; tables in `db/social.sql` (run after db/schema.sql).
- The server keeps the shared record and makes each thing happen once (a help per helper/town/day, an offer taken by one buyer via `update ... where taker is null`, an invite per invitee, settle/claim mark rows). The city change is applied by the client with the game's own commands: `postOffer`, `refundOffer`, `takeOffer`, `collectSales`, `receiveHelp`, `helpGiven`, `setGuild`, `inviteRewards`, `welcomeGift`.
- Order matters: for posting and taking, the client checks the game command first, then calls the server, then applies the command to the latest state (`applyWith` in Game.tsx, which reads a ref, not the render's state).
- Profiles (name, title, residents, Town Hall) are refreshed on each cloud save in `PUT /api/city`; a failure there is swallowed so it cannot lose the save.
- `GameState.guild` caches the guild for `guildTaxMult` (+2%/other member, cap 20%), applied with the wonder tax.
- Invites (`game/invites.ts`, `components/invite.tsx`): the link is `/i/<owner>` (`app/i/[town]`), kept in localStorage `edenbridge.invite.v2` until the server has taken it, since signing in may replace the town. The old `?invite=<owner>` still works.
- UI only appears when `CLOUD && cloud.signedIn`: menu button "🏘️ Neighbours", `NeighboursPanel` (tabs Towns/Guild/Market/Invite), `VisitModal` (a plan of the other town's buildings; `visitView` never sends stores).

### Pinned parts in baked sprites (windmill sails)

- A models.json part may set `hide: ["name"]` (that node is not drawn) and `pin: "name"` (its screen position is recorded). The baker projects the pinned node's centre and its own X/Y axes, scaled to its radius, and writes them to the manifest as `pin: { at, u, v }` in sprite pixels from the footprint centre.
- `spritePin(key, x, y, scale)` (sprites.ts) turns that into screen space; `sails()` in buildings.ts draws four sails in that plane, with a blade at angle a along u·cos a + v·sin a. They turn only while the bakery works (`L.active`).
- Hidden nodes still count in the model's bounding box, so the footprint anchor does not move; only the crop (`ax`) changes.

### Blender models (scripts/blender/edenbridge_models.py)

- Every picture that did not come from an itch.io pack is now a model made in Blender by this script and baked like the KayKit ones: Merchant's House, Glassworks, Jeweller, Printing House, Statue (stone, and `statue_gold` from level 4), the farm's `barn`, the sheep farm's `shed`, `sheep_a`/`sheep_b`, `cow`, `duck`, `boat`, `hopfarm` and `hopfarm_bare` (winter), `garden`, `flowerbed`: 17 models, one sprite each.
- Built from primitives (boxes, prisms, frustums, low-poly balls) with one flat colour per material, in the KayKit look: stone plinth, plaster walls, dark corner timbers, thick bevelled roofs. Only base colour matters: the baker sets metalness 0 and roughness 1.
- **Units and axes:** 1 Blender unit = 1 game tile, origin = footprint centre on the ground. Game x = Blender +X, game y = Blender **−Y**. The camera sees the −Y face (the game's front, lower left on screen) and +X (lower right); put doors and detail there. The sun comes from −X.
- The baker centres each model on its **bounding box**, so anything sticking out on one side shifts the whole sprite. Two variants meant to swap in place (`hopfarm`/`hopfarm_bare`) must have the same bounds; check their `ax`/`ay` in the manifest match.
- In the renderer: manor and the three fine-craft workshops go through `spriteKey` like other sprite buildings (level scale, pennants, lanterns). Barn, shed, sheep, hop garden, garden, flower bed and statue are drawn from inside their code-drawn cases with `drawSprite(...)`. Garden and flower bed take the `snowy` look in winter; barn and shed `roofsnow`.
- Still drawn in code, on purpose: roads, terrain, water, carts, smoke and steam, weather, people's carried goods, sparkles and other effects. Those are effects or shapes that change every frame, not objects.

### Settings (src/components/settings.tsx, src/audio/sound.ts)

- Audio settings live in the sound engine (`edenbridge.audio.v1`): `volume` (master), `musicVolume`, `soundVolume`, `ambience`, `music`, `sound`, `track`. Old saved settings merge over the new defaults.
- `TRACKS`: `castle` plays public/music/medieval-castle-loop.mp3, fetched and decoded only after the audio is unlocked, looped into the music bus; `composed` is the generated seasonal tune. While a recorded track is chosen, `playBeat` is skipped. A failed load falls back to `composed`.
- Display prefs (`edenbridge.prefs.v1`): `weatherFx`, `villagers`; passed to `drawFrame` as `weatherFx` / `villagers` (undefined means on).
- The menu's two audio toggles were replaced by one "⚙️ Settings" button.

### World map (src/game/world.ts, src/components/worldmap.tsx)

- `worldPlaces(state, townhall, others, me)`: home at (0,0); the seed's three neighbours 9–12 units out; markets at `tripMs` hours × `UNITS_PER_HOUR` (4); other players at `worldSpot(owner)` (an FNV hash into a 400-unit world that wraps), shown relative to `worldSpot(me)`.
- `caravanPositions`: out to the market over the first half of the trip, back over the second.
- The map is an SVG with a viewBox (drag to pan, wheel or +/− to zoom). Scenery is seeded and kept 5 units clear of places. Tapping a market or neighbour opens the Trade panel; a player opens `VisitModal`.
- Signed in, `WorldMapOnline` (social.tsx) fetches `towns` and the account id; otherwise the map shows the game's own places only.

### Workshop pace (src/game/pace.ts)

- `Building.pace`: `rush` | `careful` (missing = steady). `analyze` multiplies the report's `produces` by `PACE[p].out` and `consumes` by `PACE[p].inputs`, so rates, time away and input shortages follow without other changes.
- Rush: ×1.3 out and in, `fireChance` ×1.6, mood `RUSH_MOOD` (−1.5) per rushed building, capped at `RUSH_MOOD_CAP` (−8). Careful: ×0.8 out from ×0.6 in, offered only where the building has inputs (`paceChoices`).
- Command `setPace(state, id, pace | null, now)`; server spec `setPace` with arg kind `pace` (null, "rush" or "careful").

### Save files

`readSaveFile(text, now)` (server/cities.ts, pure) checks a file with the same `uploadProblem` rules as a cloud upload, then `migrate` + `advance` to now. Settings has Download (a Blob of the state, `edenbridge-YYYY-MM-DD.json`) and Load a file (asks before replacing the city).

Native `<select>` options get a dark background in globals.css (`color-scheme: dark`, `select option {…}`); without it the list was white text on white in Chrome/Windows.

### Events with choices (src/game/dilemmas.ts)

- `GameState.dilemma` (one at a time) and `modifiers` (timed output multipliers from past choices: `{label, types, mult, until}`). A dilemma may come on each `DILEMMA_TICK_MS` (3 h) tick from the season epoch, with chance `DILEMMA_CHANCE` (0.45) and at least 4 residents; the kinds on offer depend on the town (healer only with sick residents, drought only in summer with farms, smugglers from Town Hall 3, rush orders with a workshop).
- Each option's `effect`: cost, gives (capped at storage), reputation, mood, cureSick, a timed modifier, and a risk rolled from the seed. `applyOption` mutates; `answerDilemma(state, i, now)` is the command (server spec takes an int).
- Unanswered after `DILEMMA_MS` (4 h): `advance` applies the LAST option and the chronicle says no answer was given. So the last option is always the do-nothing one.
- Modifiers multiply output in mood.ts next to the weather multiplier; `advance` splits time at each modifier's end.

### Neighbour requests (src/game/quests.ts)

- `GameState.quests[id] = {n, since}` and `friendship[id]` (0..10). The request itself is not stored: `questOf` rebuilds it from seed, town id and `n`, choosing only goods some building in the town produces (so every request can be met) — half the time the neighbour's own `wants`.
- `resolveQuests` runs once at the end of `advance` (not an event split: nothing it changes affects rates except the route bonus, and that only after a delivery). It starts slots at Town Hall 2 and steps lapsed ones forward a day at a time, −1 friendship each.
- `routeFriendMult` (+3% per heart) multiplies what `activeRoutes` brings back. Command `fulfilQuest(state, townId, now)`.

### Fine goods (src/game/fine.ts)

- A 14th resource, `fine` (✦), stored and capped like the others and hidden from the top bar until held (it is not in `BASIC_RESOURCES`).
- `analyze` adds `produces.fine = (sum of the report's non-coin produces) × fineShare(b)` for any building with `consumes` and a non-coin product. `fineShare` = `FINE_RATE` 0.02 × pace (careful 2, rush 0.5) × (1 + 2 × skill bonus). Since it rides on the report, it follows staffing, mood, weather and input shortages without extra code.
- `ORDER_VALUE.fine` = 40; Ambergate and Sunreach buy it. `sellFine(state, now)` sells whole units for `FINE_VALUE` coins.
- Adding a resource needs `RESOURCES`, `RESOURCE_META`, `START_RESOURCES` (a full Record, so tsc catches it) and `ORDER_VALUE`.

### Town paths (src/game/paths.ts)

- `GameState.path`: trade | craft | faith, set once by `choosePath(state, path, now)` from Town Hall 5.
- Trade multiplies `payMult` (research.ts), so orders and caravan prices both follow. Craft goes through `pathCost(state, upgradeCost(...))` in `upgradeBlocker`, `upgrade` and the Inspector's next-level cost; it applies to upgrades only, not to placing a new building. Faith is a mood factor.
- Server spec arg kind `path`.

### Drawn animations on sprite buildings (render/buildings.ts)

Besides the windmill sails, `drawSpriteBuilding` draws: `sawBlade` (bench + upright blade at the front edge; spins and throws sawdust while active), `mineCart` (a track along the front edge and a cart that eases out full and back empty, 8 s round trip, while active), `gulls` (wings.ts; over an active fishery, harbour or shipyard), `bunting` (two flag strings at the Town Hall when `Look.festival`, set by the renderer from `festivalUntil`), `snowman` (every third home by id, in winter). They are placed from the footprint, not from baked pins.

### Villagers at night (render/effects.ts)

`updateWalkers(state, a, dt, night)`: at night the target drops to `NIGHT_WATCH` (2), who get `lantern` (drawn, plus a light the renderer adds). The rest get `home` — the nearest road tile beside a house or townhouse — and step greedily along roads toward it (30 steps at most), then vanish. By day surplus walkers are cut at once, as before. `window.edenPhase = 0.85` pins night for testing.

### World map, reworked (game/world.ts + components/worldmap.tsx)

- One shared world, `WORLD_SIZE` 4000, terrain from a fixed `WORLD_SEED` (never the player's): `worldHeight` (warped fractal value noise, sinking to sea at the edges) and `biomeAt` (deep/sea/sand/grass/meadow/forest/hills/mountain/snow; `octaves` lowers cost for placement checks). No wrap-around any more.
- Places are in absolute world coordinates. `worldSpot(owner)` picks a spot in the middle 80% and moves it to land with `landNear` (rings outward; checked at the rounded point it returns), cached. `homeSpot(state, me)` uses the account id signed in, else `seed:<seed>`. Neighbours and markets go round the home, also moved onto land, markets at about trip-hours × `UNITS_PER_HOUR`.
- The view is a canvas: an 800 px overview (5 units a pixel) built 40 rows a frame, then 64-unit detail tiles, two built a frame (their art and sharpness: see "World map art"). Both shade slope over a fixed 6 units, so they match. Places within 34 px merge into a numbered cluster; a tap on it zooms ×2.5, and clusters win taps over a town underneath. Search by name, pinch zoom, Whole world / Home buttons.
- The server's `towns` action now returns up to 500 recent towns for the map.

### Town names

`GameState.name` (missing = "Edenbridge"). `renameTown(state, name, now)` trims and collapses spaces, checks `nameProblem` (2–24 chars; Unicode letters/digits, spaces and ' - .; must start with a letter or digit) and writes the chronicle. The city PUT route passes `state.name` to `updateProfile`, so other players see it on the map and in visits; `profileOf` falls back to it too. Server spec arg kind `name` (string ≤ 64; the command does the real check).

Signed out with accounts not set up (`CLOUD` false), the menu shows an "Accounts are coming" note where the sign-in button will be.

### First-time hints (components/hints.tsx)

`<FirstHint id>` in Game.tsx gets the open panel's id (`left`, `world`, or `inspect` for a selected workplace). The first time an id with a `HINTS` entry arrives, it is recorded in `edenbridge.hints.v1` and shown until "Got it". Settings has "Show the first-time hints again" (`resetHints`). Browser-only; not part of the save.

### Phone install (PWA)

- `src/app/manifest.ts` (served at /manifest.webmanifest), icons in public/ (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-icon.png`), made from the Blender emblem by `scripts/props/icon.sh` with sharp (already a Next dependency) by a scratch script — the icons are committed, the script is not.
- `public/sw.js`: pages network-first with the last copy as a fallback; `/_next/static`, `/sprites`, `/music`, `/fx` cache-first; the sprite lists (`/sprites/*.json`) network-first; `/api/*` never cached. Cache name `edenbridge-v3` — bump it to drop old caches.
- Registered from Game.tsx only when `NODE_ENV === "production"`: in dev it would serve stale hot-reloaded files.

### Ranks, gifts, guild projects (server/social.ts, game/social.ts)

- Actions: `leaderboard` (top 50 by residents), `gift` (owner, good, amount ≤ `GIFT_MAX` 500, no coins; one per sender per day — unique index `gifts_one_a_day`), `claimGifts` (marks claimed, returns with sender names), `contribute` (good, amount ≤ `MAX_OFFER`; adds `projectValue` = amount × `ORDER_VALUE`, coins count 1).
- Guild level: `GUILD_PROJECT_GOAL` 20,000 per level, at most `GUILD_MAX_LEVEL` 10; the overflow carries over. The SQL update is one statement so two members giving at once both count. `GuildInfo.level` is synced into the save by the Neighbours panel; `guildTaxMult` adds `GUILD_LEVEL_TAX` 3% per level.
- Game commands: `giveGoods` (gift or contribution leaves the town; checked by `giveProblem`), `receiveGifts`.
- **db/social.sql must be re-run** (no longer by hand: the live site adds what is missing itself, `server/tables.ts`). This change added `guilds.level`, `guilds.progress`, the `gifts` table and an index (all `if not exists`).
- As with the market, the server trusts the client to have the goods; the client checks first with `giveProblem`.

### Daughter towns (game/legacy.ts)

- `foundDaughterTown(state, seed, name, now)`: needs Town Hall `LEGACY_TOWNHALL` 10 and a valid name different from the old town's. Returns `newGame(seed)` with the same island and difficulty, plus `legacy = { generation, ancestors[] }`, `name`, `foundedAt`, the old achievements and reputation, and `LEGACY_COINS` 2,000 × generation extra coins.
- `legacyMult` = 1 + min(0.5, 0.1 × generation), applied in `mood.ts outputMult` to every workplace.
- UI: a "Found a daughter town" menu entry at Town Hall 10 opens `DaughterTownDialog` (ui.tsx), which offers the old town's save file first (`downloadSave`, now exported from settings.tsx) and asks to confirm. The seed comes from Math.random in Game.tsx, never in src/game.
- Server command `foundDaughterTown` (args int, name).

### Guided first hour (goals.ts)

Each `Goal` may carry `show: GoalShow` — `{ build }` (enter build mode for that type; the build menu opens its group by itself), `{ select }` (select the first building of that type) or `{ panel }` (orders / research / mood). GoalCard shows "👉 Show me" until the goal is met. `STEWARD` (Steward Hale) speaks the first six hints and welcomes a town with no cottages.

### Advisor (game/advisor.ts)

`advise(state, analysis, netRates)` returns `Advice[]` worst first: level 3 fire / strike / food < 2 h / wood < 1 h; level 2 flood / food < 6 h / wood < 3 h / no road / mood < 40; level 1 idle residents (points at a workplace with room), empty jobs, sickness, a full store. Each has a `fix`: a `GoalShow` or `{ id }`. Game.tsx `showFix` handles both goals and advice. `AdvisorCard` shows the top urgent item, or a folded "N tips" header when nothing is urgent.

Food is judged by `netRates`, which assumes full input supply: a bakery keeping pace with a town at 0 bread counts as fed, and the advisor stays quiet. That matches `fed: 1` in the save.

### Townsfolk (game/townsfolk.ts)

`FOLK` (bram, ada, rook, mira, tobin), each with a Town Hall level, three steps (`wants` goods and/or `needs` [label, test]) and a perk (`building` + `mult`, or `mood`). State `GameState.folk[id] = { step, next }`; after each step the villager waits `FOLK_WAIT_MS` (4 h). `helpFolk` pays the want, gives the reward, writes the chronicle. Perks: `folkMult` in `outputMult`, `folkMood` as a mood factor. `FolkCard` shows the first villager waiting. Server command `helpFolk` with arg kind `folk`.

mood.ts imports townsfolk.ts and townsfolk.ts imports mood.ts: safe only because neither uses the other at module top level. Keep it that way.

### Expeditions (game/expeditions.ts)

`startExpedition(state, kind, now)` (Town Hall 2, one at a time, pays `cost`) sets `expedition = { kind, n, from, back }`. Nothing happens in `advance()`: `returnExpedition(state, now)` after `back` settles `expeditionFind(seed, e, fragments)`, a pure roll (`roll(seed, n, 4441/4442)`): scouts 50% goods / 25% rare / 15% map fragment / 10% tale; trek 30 / 35 / 25 / 10 with bigger amounts. The third fragment (`FRAGMENTS_FOR_RUIN`) is a ruin: `RUIN_REWARD` + 3 reputation, fragments reset, `ruins` + 1. Server commands `startExpedition` (arg kind `expedition`) and `returnExpedition`.

Game.tsx's `apply` takes a Result, not a function.

### Weather on screen and the soundscape

- render/weather.ts: `wetness(state, now)` (0..1: fills over 20 min of rain or storm, dries over the hour after, judged from `weatherAt` now and in the previous slot) drives road puddles in renderer.ts (roads with `hash(id, 11) < 0.4`). `fogAt(phase, season, kind)` gives dawn mist (phase < 0.14 or > 0.95), drawn as drifting radial banks plus a light wash. Rain also draws splash rings.
- sprites.ts: look `"roofsnow"` lays a white gradient over the top of a building sprite with `source-atop`; buildings.ts uses it all winter, like the ground's snow layer. Looks are cached per sprite in `variants`: a change to a look needs a full page reload to show.
- sound.ts `Scene` gains `workshops`, `festival`, `phase`: a dawn chorus (birds ×3.7 in phase 0.01–0.16), an owl at night, anvil clinks from staffed workshops, and a `crowd` noise loop with cheers during festivals.
- vitest.config.ts now exists only to map `@/` to `src/`, so render code can be tested.
- The left column of cards is capped at 38vh and scrolls on narrow screens: with the advisor, townsfolk and expeditions it covered most of a phone screen.

### Fine-craft chains

- Resources `glass` and `books` are appended to `RESOURCES`; `migrate` fills them in on old saves (tested).
- Glassworks (Town Hall 5): wood 20 + stone 30 → glass 15. Jeweller (Town Hall 6): iron 10 + glass 10 → fine 2 (`makesFine` excludes it, so no fine work on top of fine goods). Printing House (Town Hall 6, costs 20 glass): planks 15 + cloth 10 → books 8.
- wonders.ts `printStudyMult(s)`: each printing-house level (not burning) cuts study time 4%, at most 30%; it multiplies with `wonderStudyMult` when a study starts.
- They join the districts, the school's "Fine crafts" trade, fire risk, the "Iron & fine crafts" build tab, and the far caravans (Ambergate buys books; Sunreach buys glass and books).
- Art: each has its own Blender model since 2026-12-21 (glassworks with a brick cone kiln, jeweller with a purple roof and striped awning, a three-storey printing house with a hoist). Until then they borrowed the smithy, tradepost and school recoloured by `CRAFT_LOOK`; that and the `glassy`/`gilded`/`inked` looks are gone. Each still adds its own drawn detail: a furnace glow with a night light, glints over the roof, sheets of paper drying on a line.

### Smoke, and disasters with omens

- Smoke (config `SMOKE`, `SMOKE_RADIUS` 2): smithy and glassworks 15, mine 10, brewery 8, bakery and sawmill 5, summed into a field in `analyze` like harmony. A home's `report.smoke` is the most at its footprint (the Town Hall is exempt). Taxes are × `smokeMult` = 1 − min(0.3, smoke/100). The mood factor "Smoky homes" is `SMOKE_MOOD` (−8) × the share of residents in smoke. Grey rings show it when placing or selecting a smoky building.
- game/omens.ts: `disasterOf(s, t)` is pure. From Town Hall 3, a roll on (seed, season start, 61) < 0.5 gives summer a drought, autumn a plague, winter a siege (spring has its floods). The omen shows 15 min into the season, the disaster strikes 45 min later and lasts 45 min. `preparedness` compares, live: well levels against fields/2 (drought), herbalist levels against homes/8 (plague), `towerDefence` against 15 × Town Hall level (siege). `disasterMult` goes into `outputMult`: drought fields 0.4 / prepared 0.9; plague all workplaces 0.7 / 0.95; siege outdoor work 0.5 / 1. `nextOmenChange` splits `advance()` spans at strike and end.
- No new state and no new UI card: the advisor carries the omen (level 3 with a "Build a well/herbalist/watchtower" fix while unprepared; level 1 when ready).

### Weekly challenges and the midwinter tree

- game/weekly.ts: weeks run Monday to Monday UTC from `WEEK_EPOCH` (2026-01-05). `advance()` ends with `rollWeek`, which stores `state.weekly = {week, base: metrics(s), claimed}` on the first tick of a new week. `weeklyChallenges(s, now)` picks 3 of reputation / levels / buildings / folk / expeditions (expeditions only from Town Hall 2) by `roll(seed, week, 71, i)`, and measures progress as metrics now − base. `claimWeekly` pays `400 × Town Hall level` coins and 2 reputation, once each. Server command `claimWeekly` (arg kind `weekly`). UI: a "This week" block at the top of the Honours panel.
- Midwinter Tree (`midwinter`): a 1×1 decoration (+12 harmony within 3, beauty 3). `checkPlacement` refuses it outside winter; once built it stays. Drawn as the `tree_a2` sprite (snowy in winter) with twinkling lanterns, a star, and a night light.

### Photo mode and level looks

- Photo mode (menu → 📷): `photo` state in Game.tsx hides the whole overlay and clears hover and selection from the render frame. A slider sets `window.edenPhase` (the daylight.ts testing hook, now also a feature: deleted on exit or "Real time"). "Save picture" downloads `canvas.toDataURL("image/png")` (the canvas is not tainted: all sprites are same-origin). The coin bubbles over buildings are drawn on the canvas, so they stay in the picture.
- buildings.ts `frontage`: sprite buildings with maxLevel > 1 get lantern posts either side of the front from level 5 (lit, with night lights) and flower boxes from level 8, on top of `levelLook`'s scale and pennants.

### World events

- game/worldevents.ts: every `WORLD_EVENT_MS` (48 h) from `WORLD_EPOCH` (2026-12-01; none before, which keeps the tests' January calendar calm), `roll(k, 91) < 0.3` is a quiet spell, otherwise `roll(k, 92)` picks one of 5 events. No seed: every town lives through the same one, with no server. Effects: `worldOutputMult` in `outputMult` (bumper: farm and hop garden ×1.25; iron rush: mine and smithy ×1.2; shoals: fishery ×1.3; timber: woodcutter and sawmill ×1.15), and `worldMood` as a mood factor (wedding +6). `nextWorldEventChange` splits `advance()` spans.
- Shown as an icon on the season chip (details in its tooltip), a line in the Contentment panel, and a level-1 advisor note.

### Notifications

- game/notices.ts `notices(prev, next)` is pure: construction finished (one combined notice), fire, strike, study complete, expedition back (only on the tick its `back` time passes), bandits sighted, an omen shown or striking. Each has a `tag`, so a repeat replaces the earlier one.
- components/notify.ts sends them only when `document.hidden` and permission is granted, through the service worker's `showNotification` (phones need it) or `new Notification`. Game.tsx compares each new state with the last one (same seed only, so loading another town does not fire a burst). Settings → Notifications (`prefs.notify`, off by default) asks permission from the click.
- No push server: nothing arrives once the game is closed, and a phone may pause a background page. Real push (Web Push with VAPID keys, sent by a server cron) needs the server set up first, and is listed under Outstanding.

### Social classes: merchants (config.ts CLASSES, sim.ts classCounts)

- `CLASSES` names one class per home type: cottagers (house, and the Town Hall's own residents), burghers (townhouse), merchants (`manor`, "Merchant's House", Town Hall 7, 2×2, 330 coins and 10 residents at level 1, wants bread 10, ale 3, books 2, glass 2, fine 0.5).
- The luxury rule is now general: `luxTax(consumes, shares)` = `LUX_BASE` + (1 − `LUX_BASE`) × the mean share of the luxuries that home wants. For a townhouse (two luxuries) this is exactly the old 0.4 + 0.3 + 0.3, so its taxes did not change. `LUXURIES` lists every luxury good; each good's share is split across all the homes that want it (ale goes to burghers and merchants alike). `LUX_EACH` is gone.
- `classCounts(state, analysis)` counts only active homes, like `analysis.residents` (a test checks they sum to it). The population chip's tooltip lists them. The inspector's luxury line now lists each wanted good with its icon.
- Art: the `townhouse_b` sprite with the `gilded` look (the jeweller's look too).

### Town laws (game/laws.ts)

- `GameState.laws = [{id, at}]` in the order passed. `passLaw(state, id, now)` checks `lawBlocker`: unknown, already passed, excluded by a passed law (`excludes`, pairs longdays/rest and tithe/relief), Town Hall level (`unlockAt`), and `LAW_COOLDOWN_MS` (2 h) since the last law. Laws are permanent: there is no repeal.
- Effects are products over passed laws, each read where its rule lives: `lawWorkMult(s, converter)` in `outputMult` (workplaces only; `craft` applies only to types with `consumes`), `lawTaxMult` with the wonder and guild tax in `step()`, `lawBreadMult` on the homes' bread need in `step()`, `lawFireMult` in `fireChance`, `lawRaidMult` in raid strength. `lawMoods` adds one mood factor per law, labelled with the law's name.
- Like the wonder and guild taxes, the tax law is applied in `step()` only; the HUD's net coin rate does not show it.
- Server command `passLaw` (arg kind `law`). UI: menu → 📜 Laws (`LawsPanel` in research.tsx), with a confirm step because a law cannot be undone.

### Specialised buildings (game/specs.ts)

- `Building.spec` (a key of `SPECS[type]`), set once by `specialise(state, id, spec, now)` from `SPEC_LEVEL` 5 for `SPEC_COST` 500 coins. Six types, two paths each: farm granary/orchard, woodcutter forester/hunting, bakery bakehouse/pastry, brewery alehouse/inn, weaver clothier/dyer, smithy toolworks/armoury.
- Effects live in `analyze` like pace: `out` multiplies the report's `produces`, and `extra` goods (fish, fine) are added after the fine-goods share, scaled by the same staffing/terrain/district factor. `specBeauty` adds to the town's beauty in `moodFactors`; `specMood` (inns, +3 each, three at most) is its own mood factor "Inns"; armouries add `defence` × level scale × staffing to `towerDefence`.
- Art: `drawBuilding` now wraps `drawBuildingBody` and adds `specSign`, a hanging board with the path's icon at the front corner, for sprite and code-drawn buildings alike.
- Server command `specialise` (args int, `spec`: lower-case letters; the command checks the path exists for that type).

### The council (game/council.ts)

- `GameState.council: Partial<Record<Seat, Councillor>>`, seats `steward`, `marshal`, `treasurer`; a councillor is a `FolkId` or `hale` (Steward Hale, always eligible). `eligible(s)` = Hale plus every villager with `folkOf(s, id).step >= 1` (helped at least once; `folkOf` is now exported). From `COUNCIL_TOWNHALL` 3.
- `appoint(state, seat, who | null, now)`: seating someone already in another seat moves them; null empties the seat. No cooldown, no cost beyond wages.
- `SKILLS[who][seat]`: steward = % on workplace output (`councilWorkMult` in `outputMult`), treasurer = % on homes' taxes (`councilTaxMult` with the other tax multipliers in `step()`), marshal = defence `skill × 4 × Town Hall level` (`councilDefence` in `towerDefence`).
- Wages: `councilWage` = seats filled × `COUNCIL_WAGE` (15) × Town Hall level coins an hour, taken in `step()` (floored at 0 coins) and subtracted from `netRates().coins`, so the HUD shows it.
- Server command `appoint` (arg kinds `seat`, `councillor` which allows null). UI: menu → 🏛️ Council (`CouncilPanel`, research.tsx), one drop-down per seat showing each candidate's effect in that seat.

### Exploring (game/explore.ts)

- `siteAt(seed, plot)`: outside the 16 start plots, `roll(seed, plot, 81) < 0.4` hides one of `SITES` (seam: quarry and mine ×1.4; meadow: farm, hop garden, sheep farm ×1.3; grove: woodcutter ×1.3; spring: +4 mood once owned; ruin: 300 × Town Hall level coins and +2 reputation when scouted). From the seed only, nothing stored.
- A plot is *known* when in `state.explored` or owned (`knownPlots`); *seen* when known or edge-adjacent to a known plot (`seenPlots`); *scoutable* when seen but not known. Owned plots are known, so buying land also reveals its site, and an old save's bought plots show their sites at once (no ruin treasure that way).
- `scout(state, plot, now)`: one party at a time, `scoutCost` = 120 × (plots explored + 1) coins and 20 bread, `SCOUT_MS` 15 min. `resolveScouting` runs at the end of every `advance()` (not an event split: it changes no rates mid-span except a site bonus that starts with the next call).
- `siteMult(s, b)` in `outputMult` uses the plot of the building's corner tile `(b.x, b.y)`, and only once that plot is known. `springMood` is a mood factor "Hot springs".
- Render: unseen plots get a thicker fog (0.62 vs 0.34); in explore mode scoutable plots glow blue; the plot being scouted is outlined; known sites get an icon marker at the plot's centre (green disc when owned), sized to stay 11 px when zoomed out.
- UI: menu → 🧭 Explore land (`Mode` `explore`); the bar says the cost, or how long until the scouts return. Server command `scout` (int).

### Bandit camps (game/camps.ts)

- Camps are worked out from the seed and the clock, like weather: every `CAMP_TICK_MS` (12 h, counted from `seasonEpoch`) tick `k` pitches a camp with chance `CAMP_CHANCE` 0.4 on an outer plot (`roll(seed,k,96)`), strength `(20 + 10 × Town Hall) × (0.8..1.3)`, standing `CAMP_LIFE_MS` (3 days). Only Town Hall ≥ 3, never on owned land. The camp id is the tick `k`; only cleared ids are stored (`state.campsCleared`, last 20).
- Each standing camp multiplies the raid chance in `raidFor` by `1 + 0.5 × min(3, camps)` (`campRaidMult`).
- `attackCamp(state, id, now)`: force = `towerDefence` (towers, armouries, council marshal) + `militiaSize`; it costs the militia's bread win or lose. Win if force ≥ strength: 6 coins per bandit, +2 reputation, the camp is cleared. `state.lastCamp` records the outcome for the toast. Server command `attackCamp` (int).
- Notices: "A bandit camp" when a new camp id appears between two states, and "The scouts are back" (explore.ts) when `scouting` clears.
- Render: three tents round a flickering fire and a black flag at the plot's centre. `window.edenCamps` (testing hook, like `edenPhase`) lists the camps with their CSS-pixel screen position.
- UI: `CampsCard` in the left column, folded by default; Attack is green when the force would win, grey "(too strong)" otherwise.

### Diplomacy (game/diplomacy.ts)

- `state.allies: number[]` and `state.rivals: Rival[]` (`{id, since, base, contestAt?, wins?, losses?}`), keyed by neighbour id from `neighbourTowns(seed)`.
- Alliance: `signAlliance` needs friendship ≥ `ALLY_AT` 6 (quests.ts) and 400 × Town Hall coins. Each ally adds `ALLY_DEFENCE` 15 × Town Hall to `towerDefence` (so to raids and to camp attacks). `resolveDiplomacy` at the end of `advance()` drops an ally whose friendship is below `ALLY_KEEP` 4, with a chronicle line.
- Rivalry: `declareRivalry` (not with an ally) sets that route's volume to 0, and `activeRoutes` skips rivals even if a volume is set again. The rival's claimed size is `rivalScore = base × (1 + 0.04 × days since)`, `base = max(20, 0.95 × residents at declaration)`, so a town that stops growing starts losing. `holdContest` once per `CONTEST_MS` (24 h): more residents wins 150 × Town Hall coins and +3 reputation, a loss costs 1 reputation. `makePeace` costs 300 × Town Hall coins and sets friendship with them to 0. `state.lastContest` is for the toast.
- UI: a `Diplomacy` row per town in the Trade panel (the rivalry asks to confirm). Server commands `signAlliance`, `declareRivalry`, `holdContest`, `makePeace` (int).

### Life about the town (render/life.ts)

- Drawing only: worked out from `performance.now()`, the seed and the buildings, nothing stored, nothing in `src/game/`.
- `lifeDraws` returns depth-sorted objects: 2 boats ping-ponging along the river's middle line (`riverLine`: per row, the mean x of water tiles in x 2..22 when 2-6 of them; boats only if ≥ 10 rows have a river, so lake islands get none); 3 ducks circling at seeded river rows. All skipped in winter (the river freezes).
- Ducks and boats are Blender sprites (`duck`, `boat`) drawn by `mirrored()`: the sprite is flipped with `ctx.scale(face, 1)` for the other direction, as the old vector art was.
- `drawFireworks` runs after the objects while `festivalUntil > now`: a rocket every 900 ms over the Town Hall, 600 ms rise then a 28-spark ring with short trails and a drop. Additive blending only at night: additive sparks vanished on sunlit grass.

### History and the gazette (game/history.ts)

- `state.history: Sample[]` (`{t, season, pop, coins, rep, buildings, mood}`, last 160). `recordHistory` runs at the end of every `advance()` and adds a sample only when the current season number (`(year − 1) × 4 + index`, i.e. seasons since `seasonEpoch`) is past the last sample's, so `analyze` runs once a season, not every tick. Values are as at that advance, not exactly at the season boundary. `buildings` counts non-road buildings at level ≥ 1.
- `gazetteFor(s, year)` is computed on demand, nothing stored: the first sample in the year against the first sample after it, a headline picked from the changes (boom, loss, fires, bandits, building, quiet), and up to six chronicle lines whose `when` starts with `Year N,`. `gazetteYears` lists years ≥ 1 that are over. A town's first gazette comes after its first full year (four 2-hour seasons) of play with the page open or catching up.
- UI: the Chronicle panel has tabs Story / Graphs / Gazette. Graphs are small multiples, one series each (no legend), 2 px amber line, latest value labelled, a hover crosshair and readout.

### Undo, copy, shortcuts, accessibility (components/Game.tsx, settings.tsx)

- Undo is UI-only: after a successful `place`, `move` or `demolish` (and at the start of each road-painting stroke) Game.tsx keeps `{before, label, at}`. Undo, within `UNDO_MS` 30 s, sets the state to `advance(before, now)`: the town re-runs from before the action, so the cost comes back and time's production is kept. Any other successful command (`apply`, `applyWith`) clears it, so undo never throws away a later action. A demolition can be undone too (it refunds nothing otherwise).
- Copy: the inspector's Copy button (not on the Town Hall) and the C key enter build mode for the selected building's type.
- Shortcuts go through `keyRef` (refreshed in an effect, not during render: the React lint forbids writing a ref in render) and are ignored while typing in an input, textarea or select: Esc, Ctrl/Cmd+Z, C, R, L, E, ? (lists them).
- Prefs `textSize` (1, 1.15, 1.3) sets the root font size, which every rem-sized class follows; `colourBlind` makes the placement ghost blue (fits) / orange with a cross (does not). Both are in Settings → Display.

- **Balance bot (`src/sim/`).** `bot.ts` plays one hour at a time through the real commands (claims goals, settles strikes, staffs jobs, builds by priority, saves for the next Town Hall). `balance.run.test.ts` is skipped by `npm test` and runs only through `npm run balance` (which sets `BALANCE=1` via `scripts/balance.mjs`, so it works in Windows shells). It writes `docs/balance-runs.md`; `docs/BALANCE.md` holds the hand-written reading of the numbers. The bot lays roads only on grid lines every 4 tiles from `CENTER-1` (where the starter ring sits) and never places buildings on those lines.


- **The steward's "Show me" (`game/guide.ts`, `suggestSpot`).** Scores every valid spot with one `analyze`; calling `checkPlacement` per spot would analyse thousands of times. The score favours touching a connected road, then liked terrain nearby, then nearness to the Town Hall. It returns `{x, y, road}`, where `road` is false when the spot still needs a road laid. Game.tsx keeps the suggestion in `suggest` state. The renderer draws it via `FrameInput.suggest` as a pulsing gold diamond with an arrow. The camera moves there through `panTo`, a ref the draw loop reads; changing `camera.current` inside `showFix` trips the React compiler's immutability lint. A tap anywhere inside the mark places the building exactly on it (`ghostAt`). After a placement the mark moves to the next good spot.

- **Transfer codes (`components/transfer.ts`).** The save JSON is gzipped (`CompressionStream`, present in browsers and in Node 18+, so vitest can test it), base64url-encoded, and given the prefix `EDEN1.`. Decoding ignores whitespace, because messaging apps wrap long text. The decoded JSON goes through the same `readSaveFile` checks as an uploaded file. Settings → Save file has "📋 Copy as text" (clipboard, falling back to a read-only box to copy by hand) and "📥 Paste a code".

- **Families (`game/families.ts`) are derived, not stored.** A household comes from `hash(seed, home id, slot)`: surname, names, and whole-number starting ages (two adults, children, and sometimes a grandparent). Age = (base + whole game years) mod `LIFESPAN` (72), and the generation is the quotient, so a slot past old age becomes a newborn with a new name. A year is 4 seasons (`YEAR_MS`). Because ages are whole numbers at whole years, coming of age can only happen when a year turns. `resolveFamilies(s, state.time, now)` runs last in `advance` and does nothing unless a year boundary was crossed.

- **Factions (`game/factions.ts`).** Favour is read from the town, not stored: the faction's share of jobs (via `tradeJobs`), plus the larder for farmers, planks and skilled hands for the guilds, trade routes and reputation for merchants, plus +15 for a backing this year. Only `mayor` and `backing` are saved. `resolveElection(s, state.time, now)` runs last in `advance`, after `resolveFamilies`, when the season year turns (from Town Hall 3). The mayor's effects come in through `mayorWorkMult` in `outputMult` (mood.ts) and `mayorTaxMult` in the new `taxMult`.
- **`taxMult(state)` (sim.ts)** is the single product of the town-wide tax multipliers (wonders, the guild, laws, the council, the mayor). Both the hourly simulation and `netRates` use it.

- **Walls (`game/walls.ts`).** `reachable(s)` flood-fills 4-connected from every map-edge tile. Finished walls and roads with `gate: true` block it; everything else, water included, lets raiders through. A home is inside if none of its tiles is reached. `wallReport` is cached per state object in a WeakMap; states are immutable, so that is safe. Effects: `wallDefence` (15 × Town Hall × share of residents inside) is added in `defenceOf` (raids.ts) but not in `towerDefence`, so walls don't help when attacking camps. `wallTakeMult` (1 − 0.5 × share) scales what an overrunning band steals.
- **A gate is a flag on a road (`Building.gate`), not a building type.** Road connectivity, walkers and everything else that checks `type === "road"` keep working unchanged. Gates are drawn in the depth-sorted pass, turned to face the wall; a gated tile gets no lamp. Walls and roads share drag-painting through `PAINTED` in Game.tsx.


- **District health (`game/health.ts`).** `homeHealth`: crowd = other finished homes with at most 2 empty tiles between (`gap <= 2`). Crowded from 4. Risk = min(1, (crowd−3)/4) × (0.6 with no well + 0.4 with no drain); wells (anything with `douses`) and drains serve within `gap < 3`. `townHealth` weights risk by residents. sickness.ts uses it in two ways: a year-round catch rate of `risk × 0.25 × SICK_CATCH`, and the winter cold rate multiplied by (1 + risk). `sicknessSeason` is now also true while any home is at risk, so those ticks run outside winter. health.ts imports only types from sim, because sim → sickness → health would otherwise be circular.

- **The night market (`game/smugglers.ts`) reads the same 24-minute day as the sky.** It redefines the phase in the game layer (`NIGHT_DAY_MS`, offset 0.18) rather than importing render/daylight.ts, because game code may not import render code. If one changes, change both. Open from phase 0.72 (dusk) to 0.98 (before dawn), about 6 real minutes in every 24. `window.edenPhase` pins only the sky, not the market. Lots come from `roll(seed, nightIndex, …)`, so every town with a seed sees the same three lots on a given night. Saved: `smuggler {night, bought[]}` and `lastSmuggle` (the UI reads it for the toast).

- **Carts (`render/carts.ts`) are visual only.** For each active, connected producer (not homes) it finds the nearest active consumer of its first non-coin good, or else the warehouse or Town Hall. It routes a 4-connected road BFS between their road-door tiles and keeps the 14 shortest routes. Routes are cached on the `state.buildings` array reference, so they are recomputed only when the buildings change. Position is a pure function of `t` and the route (out laden, 2 s stop, back empty), so carts need no per-frame state. Drawn by day only, and hidden with the villagers setting.
- **Sounds `horn`, `firework`, `gazette` (audio/sound.ts)** are synthesised like the rest. The horn plays where the "Bandits sighted" toast fires (the existing raid effect in Game.tsx; a second `seenRaid` ref collided with it). Fireworks pop at random in the ambience loop while a festival runs and the sun is below 0.5. The gazette bell plays when `gazetteYears(state).length` grows, with a toast pointing to the Chronicle.

- **Guild wars, the auction house and disaster relief** (game: `game/rivalry.ts`; server: actions in `server/social.ts`; tables at the end of `db/social.sql`). All three follow the social rule: the server keeps the shared record and makes each thing happen once, and the player's own game applies the coins and goods.
  - War score is not a separate counter. Each guild-project gift also writes a `war_gifts` row (owner, guild, week, value), and standings are a sum by week. `claimWar` pays last week's top three only to players who gave to that guild that week, so joining a winning guild afterwards earns nothing. `war_claims` makes it once a week, and `state.warClaimed` guards the client too.
  - Auction escrow: a bid's coins leave the bidder at once (`placeBid`). The Postgres `bid` is one CTE statement: it locks the row, raises the bid only if it beats `nextBid` (5% and at least 1 coin over, or the starting bid), and writes the beaten bid into `refunds` in the same statement. `settleAuctions` marks the buyer and seller sides separately (`buyer_settled` / `seller_settled`), so each is paid once. Beaten bids are paid back on the next settle, even while the lot is still running.
  - Relief: a plea stands for `PLEA_MS` (one day) and is allowed only while `distress()` holds: a building burning, a building flooded, or a raid lost within the last day. Each sender may relieve each town once a day (unique index), at most `RELIEF_MAX` goods, and gets +1 reputation.


- **The Midwinter festival (`game/midwinter.ts`) follows the real calendar**, 18 December to 2 January UTC, whatever season the town is in. `midwinterYear(now)` is the year of the festival's December, or null outside it. `state.midwinter` stores that year, so a new festival starts the gift calendar over without any reset code. There is one gift a day (each 20% bigger than the last, +2 reputation every fourth) and one feast a day (bread and wood, plus fish or ale if the town makes them, scaled by Town Hall level, paid at 2.2× value, +2 reputation and half a festival). While it runs, the Midwinter Tree can be placed in any season (`midwinterTreeAllowed` in `checkPlacement`).
- **Lanterns are drawn in `drawBuilding`, not `drawBuildingBody`.** The body has several paths that return early. An overlay hooked into only one path disappears whenever the other is used (in tests, or before sprites load). The renderer passes `midwinter` to buildings and to `drawSeasonFall`, which adds a light snow outside winter.

- **Marsh (`game/marsh.ts`)**: about 18% of plots outside the first land are marsh, seeded per plot (`roll(seed, plot, 97)`), like the explore sites. A marsh plot can be bought, but `checkPlacement` refuses any footprint tile on it until it is drained (`drainMarsh`: 400 coins + 200 per marsh already drained, 120 stone, 80 planks, at once; `state.drained`). Farms, hop gardens and sheep on drained marsh get `MARSH_MULT` 1.25 inside `outputMult`, stacking with a fertile-meadow site. **A marsh plot that already has a building on it counts as drained.** Old saves bought land before marsh existed, and their buildings must keep working. In land mode, tapping an owned wet plot drains it, and the renderer draws a "💧 Drain" price tag on it. Wet plots are drawn as an olive tint with puddles and reeds, above the fog shade, so a player can see marsh before buying it.
- Most of the "special ground" idea already existed as the explore sites (rich seam, fertile meadow, old grove, hot spring, ruin). Marsh is the only new kind.

- **Councillor ranks (`council.ts` RANKS)** are the "named heroes" idea. The named characters with their own skills already existed (the council, filled from the townsfolk); what was missing was growth. `state.councilXp` keeps the hours served per councillor, not per seat, so changing seats keeps the experience. It is added in `resolveCouncilXp(s, state.time, now)` at the end of `advance()`, next to `resolveFamilies`. Ranks: Seasoned at 4 hours, Veteran at 12, Legendary at 30. Each rank adds +1 to the councillor's skill in every seat (`skillOf`), which feeds `councilWorkMult`, `councilTaxMult` and `councilDefence`. Rank-ups get a Chronicle line.

- **Story chapters (`game/story.ts`)**: three chapters in order: The Old Bridge (Town Hall 3), The Fever Year (4), The Iron Crown (5). Each has three stages: hand over goods (`wants`) or reach something in the town (`needs`, plus `progress` for the bar). The chapter ends with a choice between two endings, each a lasting `Perk`: output for some building types or for all, mood, or defence per Town Hall level. State is `state.story {chapter, stage, endings[]}`; `stage === stages.length` means the ending is waiting to be chosen. Perks are read from `endings` every time and never stored, so retuning a perk changes old saves too. They are wired into `outputMult` (`storyOutputMult`, workplaces only), `moodFactors` ("The town's story") and `defenceOf` (`storyDefence`). A chapter opens at its Town Hall level once the guided goals are done, or one Town Hall level later if the goals are not done, so new players are not given two quest lines at once. The type is named `StoryStage` because families.ts already exports `Stage`.

- **Heirlooms (`game/heirlooms.ts`)**: founding a daughter town (`foundDaughterTown(..., heirloom?)`) can carry one of six heirlooms. Each is a story-style `Perk` (output, mood or defence). They add up in `legacy.heirlooms` across generations, and the same heirloom cannot be taken twice. The perk maths is shared with story chapters through `perksOutputMult`, `perksMood` and `perksDefence` in story.ts, and is wired into `outputMult`, `moodFactors` ("Family heirlooms") and `defenceOf`. The heirloom argument is optional, so old callers and old saves are unchanged.

- **Weekly challenge town (`game/challenge.ts`)**: a separate town on a map shared by everyone for the week. The seed, island and goal come from `weekOf(now)` via `roll`. The goal is one of four (60 residents, Town Hall 3, hold 8,000 coins, 20 buildings), and the clock runs from `startedAt` to `doneAt`, which `resolveChallenge` sets at the end of `advance()`. The town starts with `CHALLENGE_PURSE`, `goal = 999` (no guided goals, so no story chapters either), and earns no achievements (`resolveHonours` returns early). **Its save key comes from the state itself**: Game.tsx writes `state.challenge ? CHALLENGE_KEY : SAVE_KEY`, so no ordering of React updates can write a challenge town over the player's own town. Entering reads `edenbridge.challenge.v1` (or starts a new town if the week has changed); leaving calls `load()` on the main key. The best time per week is kept in `edenbridge.challenge.best`. While in a challenge, the menu hides "Start a new city" (which deletes SAVE_KEY) and the daughter-town button, and CloudSync is given `null`.
- **Announcement effects reset on a town switch.** Game.tsx's "seen last" refs (raid, honours, caravan, gazette, fires, floods, visitor and so on) are declared together near the top. An effect declared before all of them resets them when `seed:challenge-week` changes. Effects run in declaration order, so the reset lands before any announcement compares. Before this fix, switching towns replayed the other town's last raid as if it were new.

- **Timelapse (`game/timelapse.ts`, photo mode)**: `townAtStep(s, n)` is the town with only its first `n` buildings by id (ids only ever grow, so id order is build order). Game.tsx keeps `lapse` (buildings shown, or null). A timeout steps it by `timelapseStep` (about 60 frames, 110 ms each), then holds the full town for 1.5 s. The partial state and its `analyze()` go only into `frame.current` for the renderer. They never reach `setState`, so the save is untouched. Buildings pop in through the renderer's existing new-building animation.

- **Town crest (`game/crest.ts`, `render/crest.ts`, `components/crest.tsx`)**: a crest is six base-36 digits (shape, field, second tincture, division, charge, charge tincture) in `state.crest`. `parseCrest` rejects anything else; `crestOf` falls back to `defaultCrest(seed)`, so every town has one. There is one canvas drawer (`drawCrest`) used by the top-bar badge, the designer preview (`CrestBadge` is a small canvas), guild member lists and the world map, so a crest looks the same everywhere. The charge is an emoji on a roundel of its tincture, so it reads on any field. **Server**: `profileOf` puts `crest` on the public profile only if `parseCrest` accepts it, and the SQL row mapper checks it again on read, so another player's bad code never reaches the page. `db/social.sql` adds the column with `alter table profiles add column if not exists crest text` (re-run it on Neon). `OtherTown.crest` goes into `worldPlaces`.
- On the world map, crests are drawn **after** the labels, at each town's upper right. Drawn above the town, before the labels, a neighbour's label covered the home crest completely.

- **Player caravans (`game/convoys.ts`, server actions `convoy`, `convoys`, `claimConvoys`)**: up to `CONVOY_MAX` (1,000) of one good to another player's town, `CONVOYS_PER_DAY` (3) per sender each UTC day. The journey takes `convoyHours(from, to)`: the world distance between the two `worldSpot`s at `UNITS_PER_HOUR`, rounded to quarter hours and clamped to 0.25–12 hours. Like gifts, the server only records the caravan; the sender's client takes the goods (`giveGoods(..., CONVOY_MAX)`), and the recipient's refresh claims arrived ones (`receiveGifts`). The SQL insert checks the daily cap in the same statement. `convoys` returns the player's own caravans (with names) plus every caravan on the road, for the map, which draws them with `convoyPositions`. Table: `convoys` in db/social.sql.
- **Guild halls (`guildHalls`)** are computed on the client from the `towns` (which carry `guildId`) and `guilds` actions, plus the player's own town. Each stands near the middle of its members' towns (`landNear`, a little north) as a new place kind, `hall`. There is no server state for them.

- **Hiding the notice cards (`Prefs.cardsHidden`, settings.tsx):** desktop only. The column of cards has a sticky "Hide ▴" button; hidden, it becomes one "📋 Notices ▾" pill. The choice is stored with the other preferences (`edenbridge.prefs`), not in the save. A phone has a Notices tab instead, closed until tapped, with a badge counting advice, a visitor, a dilemma, a raid, the daily gift and a finished goal.

### One tab plays the town (`src/components/onetab.ts`)

- `Game` mounts `Town` only while this tab holds the town; otherwise it shows "Your town is open in another tab" with **Play here**. A paused tab keeps no state and loads the save again when it plays.
- The hold is a Web Lock (`edenbridge.town`), freed by the browser when a tab closes or crashes. **Play here** steals it. The holder also writes its id to `edenbridge.tab.v1`, and `owns()` checks that before every save, so a tab frozen in the background cannot write an old town when it wakes.
- A paused tab on screen takes over once the lock has been free for 3 looks, one second apart. Fewer, and reloading the playing tab hands the town to the paused one (seen). A paused tab in the background never takes over.
- Web Locks need https or localhost. Without them (a phone on http://192.168.x.x) the newest tab plays and the older one pauses at its next save.
- The subscribe function for `useSyncExternalStore` must stay outside the component: a new one each render lets go of the town.

### Blender props (scripts/props/edenbridge_props.py, 2026-12-21)

- 58 models for everything that used to be drawn in code: snowman, Midwinter tree, lantern strings, walls and gate, drain, lamp, flower box, brazier, hanging sign, bunting, wheat rows, fences, stump, reeds, cart and its loads, mine track and cart, saw bench, furnace, paper line, scaffolding (1–3 tiles), bandit camp, pennants (3 colours, 6 frames). It loads the helpers from `scripts/blender/edenbridge_models.py` read-only; that folder belongs to the owner's own Blender session, so add props here, not there.
- `scripts/bake` options added for them in `models.json`: `origin` (keep the model's own origin instead of centring it), `only` + `spin` (bake one part, turned: the windmill's 16 sail frames). Each sprite gets a content hash `v` in `manifest.json`.
- `src/render/assets.ts` loads every list and picture, retrying a failure after 1, 3, 8, 20 and 60 s. `assets.test.ts` checks every sprite key the renderer asks for exists and that hashes match the files.
- **World map blending** (`ground()` in worldmap.tsx): colours ease from one biome to the next by height and wetness (`worldWet` in world.ts) instead of switching at a threshold; detail tiles are sampled at half resolution and scaled up smoothly. Sea fades to the backdrop colour over the last 220 units, so the world has no square edge. `biomeAt` still decides what may stand where.

### Smooth ground (src/render/ground.ts, plotShade.ts, 2026-12-22)

- The town's ground is one texture (16 px a tile, painted in tile space by `paintGround`, laid down with an isometric transform by `groundCanvas`). Each tile's terrain is a value at its centre, eased to its neighbours and nudged by noise. The bank is the 0.5 line of `wetAt`; `bankOf` cuts it into short bits that carry the foam. The rules still use square tiles, and a test checks both agree at every tile centre on every island.
- Roads are one joined path (`drawRoads`): rounded where they end or turn, a fillet inside each bend, one fill so no seams.
- Fog on unowned land and mud on marsh go through `drawPlotShade`, a small cached texture with soft edges. Plots for sale keep crisp outlines on purpose.
- With no tiles visible on the ground, a faint grid shows round the ghost while placing.

### Building tiers (scripts/props/edenbridge_tiers.py, 2026-12-22)

- `tierOf(level)` in `buildings.ts`: 1, then 2 from level 4, 3 from level 8. The 22 types in `TIERED` have a sprite `<key>_2` and `<key>_3` (the farm and sheep farm: `barn_N`, `shed_N`). `spriteKey` now needs the level.
- Rebuild with `bash scripts/props/tiers.sh` (four Blenders, about 7 s), then bake. Seventeen are whole models; quarry, mine, bakery, sawmill, warehouse, brewery and smithy are the pack model plus an `add_<type>_N.glb` set beside it in `models.json`.
- Move a chimney, and `CHIMNEYS` in `buildings.ts` must follow (the smoke starts there). Move the mill in `bakery_N`, and the offset in `sails()` must follow.

### Baked snow (2026-12-22)

Sprites named in `snowed` (`scripts/bake/models.json`; a base name covers its `_2` and `_3`) get a second picture, `<key>__snow.png`: white wherever the model faces up. `sprites.ts` lays it over the sprite for the `roofsnow` look and fetches it only when winter first needs it. Its hash is `snow` in the manifest.

- **Orchards, bees and treats:** `orchard` and `apiary` follow `SEASON_OUTPUT` (nothing in winter; fruit mostly in autumn). `analyze` gives each a `bloom` multiplier: a hive within `BLOOM_RADIUS` adds 20% to an orchard, and each flowering neighbour adds 10% to a hive (up to 5). Fruit and honey are `TREATS`, not luxuries: homes take them when the town has some (`state.treats` is the share supplied) and lose nothing when it has none, so old towns' taxes did not change. `FIELD_TYPES` in config.ts is the one list of growing things (rain, drought, marsh, meadow, school).
- **Place models:** `bash scripts/props/places.sh` exports orchards, hives, stables, tavern, harbour, ships, horses and riders in about 4 s; then bake as usual. Headings baked are xp and yn only; mirror for the other two.

- **Stables:** `stables.ts`. `analysis.horses` is the best working stables' level scaled by its crew (0 without grain); it feeds `report.haul` (raw goods, up to +15%) and `tripTime` (caravans). The race is an event in `advance()` one hour into each summer, for towns with working stables only; the seed decides the luck, so being away changes nothing. Drawing is in `render/horses.ts` (`drawHeading` mirrors the two baked headings into four).

- **Tavern and heroes:** `heroes.ts`. Who sits in the tavern comes from the seed and a 6-hour slot (`heroOffers`), so nothing is stored until a hero is hired: `state.heroes` is a list of `{id, until}`. `heroHere(s, id, t)` is the one test every effect uses: defence (raids.ts), study and building time (`buildTime` in commands.ts, which the UI must show instead of `buildSeconds`), output (`heroMult` in mood.ts), caravan price and guards.

- **Harbour and ships:** `ships.ts`. One ship per spring, summer and autumn, 15 minutes into the season, for 75 minutes (`resolveShips`, an event in `advance()`), only if the harbour is working at that moment. What it brings is settled on arrival and kept in `state.ship`; the ship stays in the state after it leaves so the renderer can show it sailing away. `state.settlers` adds residents in `analyze()`, up to 3 per harbour level, and only while a harbour stands. `onBank()` (floods.ts) decides where water buildings may stand: the harbour needs the river (x < `RIVER_EAST`), because ships cannot reach the lake, and it never floods. `render/ships.ts` works out where the ship is from the state and the clock; little boats steer round it (`lifeDraws`).

- **Desktop layout:** `components/desktop.tsx` holds the one-row `TopBar` (coins, the pinned goods, any others running low, then All goods, season, mood, people and builders), the labelled `SideMenu`, and the Menu, Stores, People and Season panels. Extra goods wrap onto a hidden second line, so the bar can never grow. A menu item with `rail: true` has a side button and is left out of the desktop Menu; the phone's More sheet still lists it. Pinned goods and the hidden build bar are in `Prefs` (`pins`, `buildHidden`), not in the save.
- **Goods:** `game/stores.ts` works out what is low, when it runs out or fills, and what makes and uses each good. The pictures are one sheet, `src/assets/goods.png` (64 px cells, 6 per row, in the order of `RESOURCES`), rendered by `scripts/props/edenbridge_goods.py` in headless Blender. **A new good needs a model there, at the same place in the order.** `ResIcon` (goods.tsx) and the +1 popups (effects.ts) both read it.
- **Build card pictures:** `components/thumb.tsx` draws each building with the game's own sprites, so a new building gets its picture without extra work.

- **World map art** (`render/worldart.ts`, `scripts/props/edenbridge_map.py`): everything standing on the map is a baked `map_*` sprite or one of the town's own trees and rocks. Mountains, hills, flowers, the desert city, lighthouse, quay and city wall are Blender models; the towns are put together in `scripts/bake/models.json` from the same building models the player builds with. Roofs tell them apart: red home (its hall follows the Town Hall's tier), green neighbours, blue players (four sizes by residents), a look of its own for each market. Only the ground, waves, roads and shadows are drawn.
- `sceneryIn` lays scenery out on world-wide jittered grids, so tiles agree at their edges; it looks `REACH` beyond the tile, so a bigger sprite needs a bigger `REACH`. Places under towns are kept clear (`clearings`), and the tiles are redrawn when towns change. `drawRising` fades the foot of a hill or mountain into the ground.
- Tiles come at 4, 8 or 16 px a world unit, whichever suits the zoom, kept to 26 million pixels in all. They are drawn from the middle of the view outward, two a frame, and the overview waits for them.
- `roomNear` (world.ts) keeps the home town, its neighbours and the markets at least 13 units apart; neighbours are now 14 to 18 units out and markets at least 20.
- **Baking only some sprites:** open `http://localhost:4510/?only=map_`. It renders the sprites whose names start so and keeps the rest of the manifest.

- **Beyond the town** (pure rules): `game/relics.ts` (museum pieces and sets), `game/wilds.ts` (lost places, outposts), `game/fleet.ts` (ports, boats, voyages), `game/ventures.ts` (the four commands). They resolve inside `advance()` like every other timed thing. Panels and the map card: `components/ventures.tsx`.
- **The living map** (`render/worldsky.ts`): season colours (`LAND`), ships, clouds, rain and snow, night, mist. All of it follows from the clock, nothing is stored. `turnTo` in worldmap.tsx repaints the overview and tiles when the season changes. `window.edenSeason` and `window.edenPhase` pin season and hour on the map too.
- **Ports**: `portPlaces(townhall, home)` deals the four beaches out by the length of the sea road from the player's town, so trip time and distance agree. Ports therefore stand in different places for different players; nothing about them is shared. `seaRoute` only uses sea reached from the corner of the world, never a lake.
- **Animals** (`render/critters.ts`): purely visual, worked out from the clock and the town; dogs go in at night. Trails follow the near edge of a wood, or the trees hide the animals. The villagers switch in Settings hides them too.
- **Models**: `bash scripts/props/wilds.sh` builds all 36 (about 2 s), then bake with `?only=map_`, `pet_`, `shipyard`, `museum`.

### The bigger tech tree and the university (2026-12-23)

- Every effect of a study is a small function in the "effects" part of `game/research.ts` (`smokeTechMult`, `haulBonus`, `sailMult`, `techIncome`…) and is called where the rule lives. Output bonuses are the `OUTPUT` table only. Read limits through `buildersOf(s)`, `maxCaravans(s)`, `holdOf(s, a)`, `voyageTime(s, p)`; the bare constants are the starting values.
- `Tech.or` marks an either-or pair. Nothing may need one half of a pair (a test checks), so the end of the tree is reachable either way: `TECH_MOST` (43) is the most one town can finish, and what the Sage honour asks for.
- `scripts/props/edenbridge_life.py` (`bash scripts/props/life.sh`) holds the university and the models that follow it.

- **Planned festivals** (`game/festival.ts`): `festivalUntil` still says whether any festival is on; `state.festival` is set only for a planned one and holds its fixed bonus and guests, so the mood target stays constant while it runs (stepMood needs that). It resolves as an event in `advance()`. A bard, ship's wine or the fair has no plan and gives `FESTIVAL_BONUS`. The stalls and crowd are drawn by `render/festival.ts` on three tiles of one open green, worked out from the buildings; nothing about them is stored.

- **The working river** (`game/river.ts`, `render/river.ts`): `bridge`, `watermill` and `landing` are ordinary buildings, so nothing new is stored. Use `isWay(type)` (road or bridge), never `=== "road"`, for anything about traffic or for leaving roads out of a count. `analyze()` puts `mill` and `barge` in each report and multiplies them into output; both are 1 in winter. Only water at the front-left or front-right corner counts for a watermill (`wheelSide`), because a wheel anywhere else is hidden behind the building. Barges and bridges are drawn with the ground, barges first, so the deck covers a barge passing under. Sailing boats keep to the longest reach between bridges; a merchant ship opens the span it sails through.

- **Who a figure is** (`src/game/people.ts`, pure, nothing stored): the renderer's figures are named by `{at: building, i}` (workers) or `{road: n}` (walkers; `Walker.n` is the lowest free number). `personOf` deals the grown-ups of `householdOf` out to the workplaces in id order by a fixed draw, so the same figure is always the same person and nobody is two people; when the families run out the rest are lodgers. `src/render/folk.ts` does the tap test and the follow marker.

- **The rival lord** (`src/game/warlord.ts`): `state.lord` walks envoy → quiet → spy → eve → march → won → done; every stage but the last two has an `until`, so the story moves on by itself, offline too. `lordPerks` is added inside `storyPerks`, `lordWorkMult` inside `outputMult`. The spy is walker number `lord.spy` (0..5); `personOf` marks them `spy` and only their talk (`spyThought`) gives them away. The camp (`src/render/siege.ts`) is only drawn: it stands on the nearest clearing and blocks nothing.

- **`costScale` has a knee** (`COST_KNEE` 5): ×1.75 a level up to 5, ×1.5 after. Output still grows by a flat 60% of level 1 per level.
- **`npm run balance`** plays six towns for 10 days, one process each, in about a minute (`BALANCE_DAYS` for longer). The bot also fills orders it can spare and studies; the table says what the next Town Hall waited for.

- **The army** (`src/game/army.ts` rules, `src/game/muster.ts` commands): `state.army` holds `ready`, `training`, `wounded`, a standing `tactic`, `fed` and `wins`. Soldiers are residents: `Analysis.soldiers` are neither idle nor staffed. No luck anywhere: `armyPower` against a `Foe` is exact, so the panel's forecast is what happens. A foe's strength is its number of bandits; one soldier is worth about five. `guardOf` is the town's defence without the army, `defenceOf`/`siegeDefence` add it. Camps, raids and the siege all go through `fight`, which stores the report in `state.lastBattle`. `src/render/battle.ts` only plays that report; it decides nothing. `src/render/drill.ts` shows soldiers in their yards. From Town Hall 5, 30% of camps are strongholds (`den`): 2.2 times as strong, better loot.
- **Soldiers' sprites** have their own cell (104×96), anchor and animations (`run`, `fall`, `cheer`), stored per character in `characters.json`. `?chars=soldier_,foe_` bakes only those and keeps the rest. Models: `scripts/props/army.sh`; the spear is ours, bodies, bows and shields are KayKit's.

- **Soldiers away from home** (`src/game/marches.ts` rules, `marchOnPlace` and `escortCaravan` in `muster.ts`): a march is `state.army.march` (one at a time: departs, meets, returns), an escort is `caravan.escort`. Both are out of `army.ready`, so they do not defend the town, but `soldiersOf` still counts them. `fight(..., away)` takes the fallen from the force that is away and heals the wounded from the moment it is home. `resolveMarches` runs just before the caravans are paid. The band in a place is `foeOf(seed, 8000 + id)`, robbers `9000 + caravan id`; both are fixed by the seed.

- **What flies** (`src/render/wings.ts`): swallows, gulls, bees and fireflies are Blender models (`scripts/props/edenbridge_wings.py`, built by `bash scripts/props/wings.sh`, sprites `fly_*`). They are baked at twice their drawn size and drawn at half, so they stay sharp zoomed in. A gull has five headings (rotate -45 to 135 in 45° steps) by three wing poses, mirrored for flight to the left; `heading()` picks one from its screen velocity. The others fly side-on, so one heading (rotate 45, which is screen right) is enough. Only a firefly's glow is still drawn in code, as light.

- **Draw order: an object's depth is x + y of the middle of its footprint** (`b.x + b.y + size` for a building). Anything standing before a square always sums to more than that and anything behind it to less, whatever its size. Things inside a building's own plot (field hands, drilling soldiers) use that depth plus a hair; a worker cutting across somebody else's plot is put just behind that building.
- **Grazing animals** (`src/render/herd.ts`, models `scripts/props/edenbridge_herd.py`, built by `bash scripts/props/herd.sh`, sprites `herd_*`): 2 cows per farm, 3 sheep per sheep farm, 2 horses per stables. Each animal claims a run of up to 5 open grass tiles beside its building that no other animal has, and goes up and down it, eating at each tile. With no open grass beside the building it stays indoors. `STRIDE` there must be 4 x `REACH` in the model script, or the feet slide. None in winter, or while a fair or the rival lord's camp is on their grass.

- **Ways round buildings (`src/render/routes.ts`, pure).** Woodcutters and quarrymen only take a tree or rock that `walkable()` reaches on foot from their doorstep, and `wayTo()` gives the walk as a few straight legs that cross no plot and no water. They come home by the same corners (`Worker.out`).

- **Livestock** (`src/game/livestock.ts`): `s.herds = {cow, sheep}` is town-wide, not per building. Room is `STOCK[k].room * levelScale(level)` summed over dairies or sheep farms; `stockMult` (herd / room) goes into `outputMult`. Old saves get full herds in `keepHerds`, so nothing they make changes. `feedHerds` takes winter hay (grain) before the converters run, `resolveStock` does births, winter losses and wolves, and must run before `resolveVisitors` clears the wolves.

- **Thieves** (`src/game/watch.ts`): a hashed roll every 3 hours from the season epoch, from Town Hall 3 and 300 coins. `theftChance` rises with coins and low mood and halves under the night watch law (`theft: 0.5` in laws.ts). `watchOver(s, b)` is the best manned watch house in reach, `gap() <= watchReach(level)`. The result is `s.lastTheft`; the panel, the message, the advisor and the picture all read that.

- **Theatre** (`src/game/theatre.ts`): `s.theatre = {show, last, seen, shows}`. `putOn` pays and opens a play, `resolveShow` counts the takings at `show.until` (an event in `advance`). Travelling players are not stored: `troupeAt(s, t)` works them out from the seed and the season. `src/render/stage.ts` draws players and audience at offsets that match the model in `scripts/props/edenbridge_trades.py`; change both together.

- **Siege engines (`game/engines.ts`).** `s.engines = {catapult, ballista, making?}`; catapults on the road are in `army.march.catapults` instead, so `engineCount` adds both. `soften(foe, n)` takes 10% off strength and force per catapult (4 at most) before `fight`; loot is still worked out from the full band. A march with any takes `HAUL` (1.25) as long; all come home after a win, half after a defeat. Each needs 3 soldiers. Ballistas add 25 each to `guardOf`, one per 8 finished wall pieces. `ballistaSpots` picks the wall pieces that carry them, sorted by direction from the Town Hall.
- **Wall grades (`game/walls.ts`).** The grade is the wall piece's own `level` (1 to 3), and `gateLevel` on a gated road. `maxLevel` of the wall stays 1 in config on purpose, so the ordinary Upgrade section never shows; `strengthenWalls` raises the weakest pieces one grade, as many as the stores can pay for. Defence is × (1 + 0.5 × (average grade − 1)), shelter 0.5 + 0.1 × (average − 1). Sprites `wall_pier/x/y_2/3`, `gate_x/y_2/3`.

- **Second settlement (`game/colony.ts`, card in `components/colony.tsx`).** `s.colony = {name, trade, tier, folk, larder, since, next}`. Every `COLONY_MS` (3 h) `resolveColony` sends the wagon home first (load by the people there, half if the larder cannot feed them), then the people eat (1 bread for 4), grow 12% up to the tier's cap (40, 90, 160), or leave by a tenth down to 10. Tiers open at Town Hall 6, 7 and 8, and only once the place is full. The larder holds 8 rounds, so a daily visit is enough. Not to be confused with `foundDaughterTown` (legacy), which starts a whole new game. Its spot is the last one in `wildSpots`, so adding it moved no other place.

- **Builders' merchant (`src/game/merchant.ts`)**: at a staffed Trading Post, wood, stone, planks (Town Hall 3) and tools (5) for coins. A lot is worth 120 coins per Town Hall level, sold at 3× that, ×1.35 for each lot of the same good already bought in the price slot (`PRICE_MS`, 6 h, shared with the caravans). `state.merchant = {slot, bought}` needs no `advance()` event: an old slot simply reads as nothing bought. It is the answer to coins piling up, so do not make it cheap: it must stay worse than a quarry.

- **Street surfaces (`src/game/streets.ts`)**: `Building.paved` on a road tile, 2 cobbles (Town Hall 3) or 3 flagstones (6); absent is packed earth. `pave(state, id, now)` does the straight run a tile lies on (`streetOf`), id 0 the whole town, nearest the Town Hall first and as far as the stores go. `analyze()` floods the roads **nearest first** and keeps `ways` (steps and paving passed), so `doorstep()` knows how paved each building's way home is: homes get harmony from the best paving at the door, workshops `report.paving` (up to ×1.10). The old study `paved_streets` now shows as Street Sweepers; its id is unchanged. Drawn by `drawPaving` (buildings.ts): one repeating canvas pattern pinned to the town's origin, so it costs one fill per surface however many stones show. Paved streets use the `streetlamp` sprite (`scripts/props/edenbridge_city.py`).

- **Running water (`src/game/waterworks.ts`)**: `waterworks(s)` floods aqueduct tiles from any tile beside river or pond water (`heads`), steps over ONE road or wall tile when the arches go on beyond it (`spans`, needs no command), and lists the fountains and bathhouses it reaches (`fed`). Nothing is stored; the result is cached by the buildings array, which commands always copy. A fed fountain or bath within `WATER_REACH` counts as well and drain in `homeHealth`, covers fires in `wellCovers` and halves the time to put them out. An open bathhouse cuts illness for homes within `BATH_REACH` (`townHealth().care`, used by sickness.ts). A dry bathhouse makes and burns nothing (work 0 in `analyze`). Sprites `aqueduct_*` (`_wet` with water) and `bathhouse*` come from `scripts/props/edenbridge_city.py`; build with `bash scripts/props/city.sh`.

- **Looking inside** (`src/game/inside.ts`, `src/render/inside.ts`, `src/components/inside.tsx`): the inspector's "Look inside" button opens a furnished room for the tavern, smithy, bakery, school, Town Hall and every home. `insideOf` lists who is in (workers and guests through `personOf`, the household, the council, up to 6 pupils from the town's own children); nothing is stored. Rooms are Blender models (`scripts/props/edenbridge_rooms.py`, `rooms.sh`), baked at `k` 2.85 as a shell plus `_front` (and `_front2`) layers; the places people stand are in the model's own axes. The large figures are the `in_*` characters. Rooms and `in_*` atlases load only when a door is opened (`wantSprite`, `wantCharacter`), never with the town.

- **Weddings and named households** (`src/game/weddings.ts`, `components/weddings.tsx`, `render/wedding.ts`): one `s.weds` record holds the couples followed, at most one open invitation (`ask`), the wedding being held (`day`) and family trades kept (`heirs`). Every turn of the story is an `Ask` with options from `askOptions`; **the last option is always free and is what happens when nobody answers**, so a town left alone for days never pays. All randomness is a hash of the seed and the running number `n`, so a long absence and many short visits give the same families. A chapel follows 2 to 5 young families by level.

- **The woods and the hunting lodge** (`src/game/hunting.ts`, `components/hunting.tsx`): `s.woods` holds deer, boar and the wolf pack as numbers, moved on every two hours by `resolveWoods`, aligned to the season clock so a long absence and short visits agree. Room for game comes from `forestLeft` (forest tiles with nothing built on them), cached by the `buildings` array. The lodge makes fish (smoked meat) and coins, so **no new good reached the top bar**. This pack is separate from the older wolves in `visitors.ts`, which are a passing visit in autumn and winter.

- **Trouble at the second settlement** (`src/game/vale.ts`, `components/vale.tsx`): `s.vale` sits beside `s.colony` and holds its mood (0 to 100, starts at 60), its tax, at most one question (`ask`), a band on the road (`band`), and our soldiers there (`guard`) or walking home (`coming`). `colonyLoad` reads mood and tax, so the map's card and the wagon always agree. Soldiers there count in `soldiersOf` and `awayOf` through `valeAway`: anywhere else soldiers can be must be added to both, or they vanish from beds and rations. As with weddings, the last answer is free and is the default.

- **The balance bot plays the late features too (`src/sim/bot.ts`, `abroad`).** Lodge, chapel, settlement and guard; `BALANCE_SKIP=lodge,chapel,colony,guard npm run balance` leaves some out to compare, and such a run only prints (it never overwrites `docs/balance-runs.md`). The report ends with a line a town on what the lodge, the families and the settlement did.

- **The river barge** (`src/game/packet.ts`, called `packet` in code because `barge` already means the working barges): it loads at the first working landing from the start of spring, summer and autumn, leaves 95 minutes in, full or not, and is home at 118. Three crates of goods the town makes bring stone, planks or tools at 1.35 times their worth; what the stores cannot hold is sold for coins. Every third full barge earns a keystone (3 at most), which takes 30% off the materials of one upgrade (`upgrade(..., keystone)`). It adds nothing to the top bar. Drawn by `packetAt`/`drawPacket` in `src/render/river.ts`; panel in `src/components/packet.tsx`, opened from the landing.

- **The steward’s jobs** (`src/game/jobs.ts`, card in `src/components/jobs.tsx`): three open jobs at all times, one small, one building, one bigger, from the end of the guided goals or Town Hall 4. `resolveJobs` fills empty slots at the end of `advance()`; each job counts from where the town stood when given; `claimJob` and `swapJob` pick the next at once. When nothing of a sort is left it falls back to goods in store, then the orders board, so it cannot run dry. Coins 40/60/120 × Town Hall level by slot; every tenth job gives a keystone. Not in weekly challenge towns.
- **Story stages have `steps`** (`story.ts`), a checklist where each open line can carry a button (`show`: a `GoalShow`) and a cost. There is no `needs`/`progress` any more. Goods stages name what is missing (`shortOf`) and link to its maker (`makerOf`). `FolkStep.needs` takes a `GoalShow` as its third item.

- **The five endgame systems** (`src/game/`): `finds.ts` (seasonal baskets), `favours.ts` (neighbours' requests), `animals.ts` (the park), `works.ts` (great works at Town Hall 10) and six more chapters in `story.ts`. The first two have a panel, `board.tsx`; the park and works show in the Inspector through `great.tsx`. `src/render/ages.ts` draws finds and park animals. A great work's level is its stage plus one, and each level has its own sprite (`cathedral_1..5`). Park pens are drawn just above the park's own depth; their offsets must match `scripts/props/edenbridge_ages.py`.

- **The balance bot's late game** (`src/sim/bot.ts`, `city()`): from Town Hall 5 it raises homes and workshops, takes up every trade, staffs its warehouses, drains marsh, and builds the great works. `BALANCE_KEEP=folder npm run balance` keeps the towns as they end and `BALANCE_FROM=folder` goes on from them, so late levels can be measured without playing the first ten days again.

- **The second settlement can be visited** (`src/game/holding.ts`, `src/components/holding.tsx`). `colony.town` holds a site (coast or mountain, chosen once), buildings and paths. `holdingView(state)` turns it into a small synthetic `GameState`, so the town's own renderer draws it (`drawFrame` with `settlers: true`: no fog, marsh, explorers' signs or coin pop-ups). The 12 `v*` building types are in `BUILDINGS` with `unlockAt: 99`, so the town's menu never offers them; their costs and effects are in `HOLDINGS`. `holdingNext` is the one line of advice on that screen and must always name something that can be done.
- While the visit is open the town's canvas does not draw (`elsewhere` in Game.tsx): the renderer keeps its walkers and clocks in module memory, so two canvases must never draw at once.

- **Hands-on games** (`src/game/pastimes.ts` prizes, `src/render/pastimes.ts` the three small worlds, `src/components/pastimes.tsx` the table). Each game is a class with `step(dt, thumb)` that knows nothing of the canvas, so the tests play them to the end with a scripted thumb. Three prizes a game a UTC day (`dayOf`), more plays for fun. The score comes from the browser: the server can only cap it at `top`, which is why prizes are small.
- **Roads cut through forest and rock** (`src/game/roadcost.ts`: 5 coins on grass, 20 through forest, 40 through rock). The terrain itself never changes: a way standing on a forest or rock tile means it was cleared, so the renderer skips its trees (`cutAt`) and `analyze` does not count it for woodcutters and quarries. Take the road up and the trees are back. The same rule holds in the settlement.
- **`roadLane` (`src/game/lanes.ts`)** finds the cheapest road from a cut-off building to the Town Hall's streets, bridges included, reusing roads that already lie there. The building's panel offers it as one button.

- **Scenarios** (`src/game/scenarios.ts` rules, `scenariostart.ts` how each town begins, `src/components/scenarios.tsx`). A scenario town is a challenge town with `challenge.scenario`, so every `!s.challenge` guard already keeps honours, favours, finds and the rival lord out. Each is saved at `edenbridge.scenario.<id>`, stars at `edenbridge.scenario.stars`; the save key is always worked out from the state itself, so the player's town cannot be overwritten. The ordinary raids and floods are off there: `nextScenario` / `resolveScenario` keep the timetable.
- **`wake()` stops a scenario's clock while the player is away** by moving every number above 1e12 in the save (only moments are that large) on by the time missed. Never store a non-moment that large in a save.

- **Photo mode** hands the renderer `photo: { season }` (`FrameInput`). `marks` in `render()` is false then: anything new drawn over the roofs (a badge, a bar, a bubble) must be guarded by it. A chosen season comes with a clear sky.

- **What a new town shows** (`src/game/opening.ts`): menu entries, side buttons, cards and building groups come in as the goals reach them (`opened(state, townhall, feature)`), and all of it from Town Hall 3 or in a challenge or scenario. Give a new `MenuItem` or `RailItem` a `needs` if a beginner has no use for it yet. The filtering is done inside the menus, not in `Game.tsx`: filtering an array of handlers there makes the React compiler's lint think they run during render.
- **The list of goals has a version** (`GOAL_SET`, `goalsNow` in `goals.ts`): a save counts its goal by index, so inserting one means a new version and a new `MOVED` table.

- **The old mine** (`src/game/delve.ts`, `src/render/delve.ts`, `src/components/delve.tsx`, models in `scripts/props/edenbridge_delve.py`): one trip is a `DelveRun` in the save, moved by `delveGo` (a tunnel), `delveDo` (a choice in a room) and `delveHome`. What is down there comes from the seed and the trip's number, so opening an old save changes nothing. The rooms are baked with the prefix `room_` so that they load only when first looked at.

- **Looks** (`src/game/looks.ts`, `src/components/looks.tsx`, models in `scripts/props/edenbridge_looks.py`): `Building.dress` holds a roof colour, a banner and a doorstep; `Building.form` says which statue, fountain or ornament stands there. Colours are not baked: `repaint` in `render/sprites.ts` finds the baked roof colour a sprite has most of and turns it, keeping its light and shade. Banners are modelled in the red of the roofs so that the same code dyes them. A new roof must use one of the `BAKED` colours to be paintable.

- **Town plans** (`src/game/plans.ts`, `src/components/plans.tsx`): `state.plans` is an ordered list of buildings drawn but not begun. `workPlans` starts them from inside `advance`, at every event and at its end, so they go on while the player is away; `nextPlan` adds a look every ten minutes of town time. `place` and the plans share `breakGround` and `placeCost`: change the price of a building there, not in one of them.

- **Scenario rules** come from `rulesOf(run)`, never `SCENARIOS[run.id]`: the town of the day (`src/game/today.ts`) makes its rules from the day number (UTC). `SCENARIOS.daily` is only a stub with a name and a length. `SCENARIO_IDS` leaves the daily town out, so it does not count towards the total of stars.
- **In the great fire and on a day of sparks** fires are quick (9 minutes) and a building at level 1 that burns out is lost. In the great fire alone, wells reach one tile less (`wellReach` in `fire.ts`).

- **Notices** are ordered by `inbox()` in `src/game/inbox.ts` (weight, and `ask` for what the badge counts). The first three stand open (two on a phone or a screen under 900 px high) and the rest are one line each (`src/components/inbox.tsx`). A new notice card needs an id, a rule in `inbox()` **identical to the card's own rule for showing**, and an entry in `cards` in `Game.tsx`.
- **Pictures ship in packs.** `scripts/pack.mjs` runs before every build (`prebuild`) and turns `public/sprites/*.png` into WebP joined into a few files in `public/packs` (not in git). `src/render/packs.ts` reads them and falls back to the PNG for anything missing or newer, so `npm run dev` works without packing.

- **Sharing**: `ShareButton` in `src/components/share.tsx` (phone share sheet, else clipboard, else a box to copy from) is the one way to hand text to a friend. `/?today` opens the scenario list with the town of the day on top.

- **Shaping the land** (`src/game/shape.ts`, `components/shape.tsx`, key G, Town Hall 3): a gang works through `ground.jobs` one square at a time; finished squares go into `shaped`, laid over the generated map by `terrainOf`. `terrainOf` must return the *same array* for the same content (it is remembered by object and by content), because the painted ground, herds, trails and barges are all cached by the array itself. `naturalOf(map)` is the land before anybody dug: the river's line, floods, harbours and waterwheels use it, so a pond never floods and never moves a boat. When a map differs from the last, `groundCanvas` paints only `changedBox` again.

- **Street designs** (`src/game/designs.ts`, `components/designs.tsx`, `components/codes.ts`): kinds and places counted from the design's corner, kept in `state.designs` (12 at most, carried to a daughter town). Drawing one makes town plans, roads first, leaving out what does not fit. Codes (`STREET1.…`) are found inside any pasted text; `/?street=CODE` opens the drawer with the design in it. Everything from outside goes through `checkDesign`.

- **Scenarios made by players** (`src/game/made.ts`, `components/maker.tsx`): scenario id `made`, its rules carried in `ScenarioRun.made`. Every part is a choice from a list or a number in bounds (`checkMade`), so a stranger's code can only be a town of this game. `troubleOf(run)` says which kind of trouble comes, and `resolveScenario` goes by that, not by the scenario's id. Kept on this device under `edenbridge.made` with the best stars; codes are `TOWN1.…`, links `/?scenario=CODE`.

- **The mystery of the season** (`src/game/mystery.ts`, `components/mystery.tsx`): ten minutes into a season, from Town Hall 3, something goes missing from one of the town's rooms. Three rooms hide one clue each; five people at work can be asked. Three of the innocent differ from the thief in one trait each and the fourth in two, so all three clues are needed and nobody has to guess. Names, jobs and places are stored in `state.mystery` when it begins, because `personOf` changes as people change jobs. `mysteryStep` is the only place that decides what comes next: the card, the notebook and the tests all use it.


- **The player who tries everything** (`src/sim/fuzz.ts`): random commands with real ids in small towns, scenario towns and grown ones (one of everything), burned, emptied, struck and left alone. `faults(s)` is what must never be true of a state, `stuck(s)` is what must always be possible. Add to those two when a new kind of bug turns up. `fuzz.test.ts` plays three towns on every test run; `node scripts/fuzz.mjs [seed] [towns] [steps]` plays as many as you like and prints which commands never worked.
- **What went wrong while away** (`away.ts`): `awayNews(before, after)` compares the save as it was left with the town now. Nothing is stored; a new kind of trouble that should be told of needs a line there.

- **Bucket chains and repairs** (`buckets.ts`, `render/buckets.ts`, `components/buckets.tsx`): `fightFire(id, score)` takes the game's score; 100 puts the fire out, less holds it back once and the chain rests 3 minutes. A fire that burns out sets `Building.burned` to the level lost, and while `repairing(b)` the next level is a repair: `nextLevelCost` × 0.4 and `nextLevelTime` × 0.5. Always use `nextLevelTime`, not `buildTime(level + 1)`, for a standing building.
- `PlayCanvas` (pastimes.tsx) is the canvas, thumb and keys shared by every hands-on game.

- **Town pets** (`game/pets.ts`, `render/pets.ts`, `components/pets.tsx`): `state.pets` holds a stray, if one is about, and the pets kept. A stray comes 25 minutes into a season and leaves when it ends; kept pets dig something up at 70 minutes and hold on to it until `takeFind`. A pet belongs to a home (`petHome` finds another if it is taken down). On the map it walks in the footsteps of somebody of its house (`heel`, which only ever uses places that person has been), and has a street by its home to stroll in when they are indoors.

- **The newspaper** (`game/paper.ts`, `components/paper.tsx`): `paperFor(s, k)` makes the paper of season number `k` from the chronicle lines dated in it. `RULES` turns a line into a headline, a weight and a kind; one story of each kind is told. Nothing is stored but `paperRead`. A link `?paper=PAPER1.…` carries the whole page, and `checkPaper` lets in plain short words only (no links).

- **Harder mysteries** (`mystery.ts`): a case is plain, a lie (`m.lie`: the thief is wrong about that trait of their own; `claim` is what somebody says, `remarkBy` the one true thing each says of another, and only the thief's is at odds) or a pair (`m.partner`: opposites in the first clue's trait, alike in the others; both must be named). `makeMystery` never gives the same kind twice running once a town is ready for more than one. Each solved case leaves a feather (`state.magpie`); three lead to the Magpie's own case, which happens once and ends in `judge`.

- The test player (`src/sim/fuzz.ts`) also does what the notices ask (`asked`): mysteries, pets, fires. A new notice with several steps to it needs a line there.

- **Tapping a building** (`src/render/pick.ts`): the building whose picture is under the pointer wins, front-most first, and the tile only decides when no picture is there. **"Show me" for a goal** goes through `showFor` (goals.ts): it deals with what already stands (no road, being built, nobody working there) before it offers another, and stops offering at the goal's `of`. A building put on the steward's gold mark gets its road laid with it.

- **The tavern's kitchen** (`src/game/kitchen.ts`, `src/components/kitchen.tsx`): two or three of eight foods in a pot (84 pots, 17 of them dishes); `cookSays` gives a true hint for a bad one, and a bad pot is never sold to the player twice. The dish on the menu works through `menuMult` and `menuMood` for 24 hours, and its end is an event (`nextMenu`).
- **`scripts/props/edenbridge_year.py`** (`year.sh`) holds every model of this round: dishes, masterpieces, the flower and produce show, snow walls, the balloon and what is seen from it, the time capsule.

- **Apprentices** (`src/game/apprentice.ts`, `src/components/apprentice.tsx`): one child at a time from a real household, four lessons half an hour apart, one finished master to each trade. The way most lessons went is their gift (`giftMult`, `giftMood`). Nothing is timed by events: the next lesson is only a time to wait for.
- **`src/render/year.ts`** finds where masterpieces stand (`openBeside`: the nearest open grass to the workshop, not hidden behind a building). It is worked out, not saved.

- **The flower and produce show** (`src/game/bloom.ts`, `src/components/bloom.tsx`): entered any time in spring, tended three times (20 minutes apart from the entry, so a late entry still has time), judged by an event one hour into summer against the three neighbour towns. Care decides it: over 300 seeds the best care always wins, fair care wins some, poor care never. Tables and the arch stand on `festivalSpots` in summer, unless a planned festival is on them.

- **The snowball fight** is the fourth hands-on game (`Snowballs` in `src/render/pastimes.ts`, `snow` in `src/game/pastimes.ts`), at the Town Hall and only in winter. `s.snowfight` keeps the last one for a year: townsfolk talk about it (`snowTalk` in people.ts), and the notice comes once a winter (`snowCalls`).

- **The balloon** (`src/game/balloon.ts`, `src/render/balloon.ts`, `src/components/balloon.tsx`): building `balloon` at Town Hall 8. It drifts by the wall clock along a figure of eight round the town's middle (`wayOver`) and comes home at dusk. A ride is client state only (`Ride`); the command `rideBalloon` takes the list of what was spotted, pays, and with four or more reveals a plot through `reveal` (explore.ts), which scouting uses too. `hideSpies` never hides a thing behind a building.

- **The time capsule** (`src/game/capsule.ts`, `src/components/capsule.tsx`): `s.capsule` holds the note, the keepsake and every building packed as one JSON string (about 4 KB for 190 pieces), so cloning the state stays cheap. `townThen` turns it back into a town. The two pictures are `drawFrame` with `still: true`: no pops, dust, clouds, fog or marsh, and the live town's per-frame memory is left alone. Both use today's terrain, so ground shaped since then looks as it does now.

- **Badges on the map** (`src/render/badges.ts`): `badgeOn` says which badge a building wears, `badgeSpot` and `siteSpot` where it floats, `badgeAt` which is under a tap. The renderer draws from the same functions, so a badge is tapped where it is seen. A new kind of badge goes there, with an answer in Game.tsx: no badge may be on the map without saying what it is when tapped. Special places open `SiteSheet` (components/badges.tsx).

- **The look lives in `src/app/globals.css`**: near-black, antique gold and crimson, after a picture the owner chose. The Tailwind palette itself is remapped there (slate, stone, amber, rose, emerald, sky), so ordinary classes come out in the right colour. Named styles: `frame` (panel with gold corners), `card` (notice), `bar` (thin phone bars), `tile`, `btn-main` (the one crimson button), `btn-gold`, `btn-plain`, `chosen` (what is picked), `sect` (section heading), `rule` (line under a title). Use these for anything new. Main menu icons are line drawings in `components/glyph.tsx`.


- **The quest log** (`src/game/questlog.ts`, panel `src/components/questlog.tsx`): one list of what there is to do. It holds no state: `questLog(s, a, now)` reads the goals, story, lord, folk, favours, neighbours, jobs, wager, bounty and weekly challenges and gives each a grade, steps, reward and what its button does (`QuestAct`). `Game.tsx` runs every one of them through `did.*` and `doQuest`, the same handlers the notice cards use. A new kind of quest needs an entry there, not a new panel. Story and folk cards come up in the notices only when they can be finished.
- **The steward** (`steward.ts`): the experience is worked out from the save (`stewardXp`), only the picked perks are kept (`s.steward`). So an old town opens with levels already earned, and changing `XP_FOR` changes everybody's level. Level 20 at most, 11 perks of 3 ranks, three offered at a time. The effects are small hooks (`stewardPay`, `stewardTax`, `stewardRoom`, …) called where the number is made.
- **The bounty board** (`bounties.ts`, from Town Hall 3): three jobs a day, Simple, Perilous and Dire (85, 55 and 30 in 100; 20, 45 and 90 minutes), one party at a time. Bread, planks or two soldiers raise the odds, never past `ODDS_MOST`. How it ends is fixed by the seed and the number of the job, so reloading does not change it.
- **The trophy hall** (`trophies.ts`, building `trophyhall`): twelve trophies worked out from what was won, half a point of mood each while the hall stands. The room is one shell sprite with no front layer (`LAYERS` 0 in `src/render/inside.ts`), and each trophy is a sprite of its own placed by `TROPHY_AT`, sorted by depth with the people. The places must match `scripts/props/edenbridge_trophies.py`.
- **The rival's challenge** (`wager.ts`): once a season a neighbouring lord offers a bet of 150 coins for each Town Hall level. `resolveWager` runs in `advance`. A bet always leaves 75 minutes, so one that comes late in a season runs into the next.

- **The notices' icons**: `Mark` in `src/components/glyph.tsx` turns the emoji a notice carries into its gold line drawing, in the list's rows, the cards' headings and the Advisor's lines. The game's data keeps the emoji, because the log, the newspaper and the flashes print them. A new notice, visitor, dilemma, story or omen needs its emoji in `DRAWN` (`glyph.test.ts` fails if it is missing); without one the emoji is shown.

- **Playing together** lives in one panel, Friends (`src/components/social.tsx`, `together.tsx`, `visit.tsx`), with five tabs: Towns, Guild, Help, Fairs, Trade. `<SocialWatch>` polls for news and shows the badge.
- **Guild phrases, not free chat**: guild notes are ready-made lines by number, so there is nothing to moderate. Requests for goods are `game/asks.ts`; fairs are `game/fairs.ts`; the server half of both is `server/together.ts`.
- **A visit draws the real town**: the server sends a `Postcard` (`game/postcard.ts`: land, buildings, people, districts, never the stores) and the visitor's browser draws it with the same `drawFrame`.
- **The live site makes its own missing tables** (`server/tables.ts`, from `tables.sql.ts`), additive only. After changing any `db/*.sql` run `node scripts/tables.mjs`. Nobody has to paste SQL into Neon any more.
- **Steward's chores** (`game/chores.ts`): seven jobs, the first at steward level 3 and one more every second level, run every 30 minutes inside `advance()` through the ordinary commands. They always leave the player's chosen share of each good and coins.
- **Town districts** (`game/quarters.ts`; "quarter" in code, because `report.district` already means neighbours of the same kind, which the panels now call "Side by side"): a box of 4 to 10 squares a side, +3% for every kind of matching building after the first, up to 15%. Roofs are coloured at drawing time (`inQuarterDress`), never written to the save, and a roof the player painted wins.
- **A living day** (`game/routine.ts`, `render/errands.ts`, `render/ways.ts`): a day plan follows from the person, the town and the date. `errands.ts` takes workers off the job and walks them along the streets; `crewOf` in `people.ts` gives everybody's home in one pass and is kept per state object.
- **Emoji in panels** are drawn as gold line icons by wrapping text in `<Rich>` (`glyph.tsx`); the game's data keeps its emoji. A new emoji needs a line in `DRAWN`, or it shows as it is.
- **`advance()` looks at the town only when something is due**: resolvers get `whenAsked(s)`, an `Analysis` worked out at the first property read. Give a new resolver that, not `analyze(s)`, and have it return before touching it when nothing is due.

- **Whoever opens `/i/<owner>` sees the town's name, title, residents, crest and guild** and nothing more; no sign-in needed. A page with its own `openGraph` replaces the parent's whole object, so it must name `SHARE_PICTURE` (`app/share.ts`) again or the picture is lost.

- **Guild wonders** (`game/guildwonders.ts`, `server/guildwonders.ts`, `components/guildwonder.tsx`): `stage` counts stages whose goods are in, and the last of them stands only from `readyAt`; always ask `wonderStands` / `wonderDone`. What a stage wants is the table times `scale`, fixed from the member count when it is begun. A gift is one SQL statement that caps itself, closes the stage and books the giver. The bonus comes from `state.guild.wonders`, refreshed when Friends is opened, so it ends when a player leaves the guild.

- **Alerts for a closed game** (`game/alerts.ts`, `server/alerts.ts`, `server/webpush.ts`, `server/bell.ts`, `/api/alerts`, `components/alerts.tsx`, `public/sw.js`): when a player leaves (a save with `leaving: true`), the server runs a copy of the town a day ahead after answering, and stores what it will have to say in `alerts`. Vercel's timer (`vercel.json`, every 5 minutes, Pro plan) calls `/api/alerts/tick`, which sends what is due to players with no save in the last 75 seconds. The tick asks `nextAlert()`, kept in the shared cache, so **an idle game never wakes the database**; whatever changes the list must call `alertsChanged()`.
- The push key pair is made by the server on first use and lives in `alert_keys`. Losing it only means each device must switch alerts on again. Only the four real push services may be called (`pushTarget`).

- **The player's record** (`game/record.ts`, `components/record.ts`, server action `record`, table `records`): scenario stars and prizes, the town of the day, the week's best challenge time and the shelf of made scenarios. `joinRecords` keeps the best of two copies; it does not mind order or repetition, so there is no conflict to ask about. Change any of it only through `keepRecord`, which also tells the account. A made scenario thrown away leaves a dated entry in `gone`, or another device would bring it back.

- **Homes grow by themselves** (`game/homes.ts`): `Building.fine` 1 to 3 (Tidy, Handsome, Grand) next to the level the player builds. `WANTS` lists what each step wants nearby. `watchHomes` sets `Building.grow = {to, at}` when `advance` starts and after every event, `resolveHomes` takes the step a town day later, and a home slips back the same way. Taxes x1.04, x1.1, x1.2 (`fineMult` in `analyze`), mood up to +6. Drawn by `spriteKey`: step 2 wears the next size up, step 3 has its own model (`<home>_grand`); the garden in front is `fine_1..3`, one sprite over the house. Models: `scripts/props/edenbridge_homes.py`.

### The river journey (src/game/journey.ts, src/components/journey.tsx)

From Town Hall 4 the town's old boat can go up one of three rivers (Reedwater at 4, Ram Gorge at 5, Mistwater at 6): four places on the way, drawn from seven by the seed and the journey's number, then the far end. Each leg is `LEG_MS` (4 hours), and the boat **waits at each place** until the player chooses. Every choice shows its cost, what it gives, its risk and what goes wrong; every place has at least one choice that is free and safe (tested). `signs` (0 to 3) set the chance of a marvel at the end (`FIND_CHANCE`: 25, 50, 75, 100%); the very first journey always finds one, and coming home with nothing starts the next journey on that river one sign better. Three knocks to the hull and it turns back with half its goods. At the end the player picks one of two marvels; the other stays for next time.

State is `GameState.upriver {n, found, fresh, knows, run}`. **Nothing happens in advance()**: like expeditions, each step is settled by the player's own command (`startJourney`, `chooseJourney`, `searchEnd`, `headHome`, `welcomeBoat`), so there is no `nextX`/`resolveX`. The twelve marvels are forms of the Ornament in looks.ts (`Form.find`); `upriver.fresh` makes the next ornament built that marvel (`breakGround`). looks.ts only imports the *type* from journey.ts, so names are written in both; a test keeps them the same. Models: scripts/props/edenbridge_journey.py, sprites `cur_*` (ornaments) and `jrn_*` (the page's pictures).

### The maker's desk (src/server/desk.ts, /desk)

Three kinds of thing reach `/api/desk` from any player, signed in or not: notes (Menu > Tell us), **bare step counts** (game/tally.ts: each browser reports each milestone once, the server adds one to a number for that day) and faults thrown in the game's own code, with addresses, ids and long numbers taken out. **No name, id or device is ever stored with a count or a fault**, and the route does not even look up who is asking for those two. Settings > Privacy switches it off, and Do Not Track / Global Privacy Control are obeyed. `/desk` shows it all to one account only: the Clerk user id in the Vercel variable `OWNER_ID` (`isMaker` in setup.ts). Steps are counted only for browsers that began with a new town, so percentages are of new players.

- **The weekend contest** (`src/game/tour.ts` rules, `src/server/tour.ts` store and actions, `src/components/tour.tsx` screens). Friday to Sunday UTC, a round a day, eight seats to a group; empty seats are teams of the valleys, whose scores come from the week and seat alone, so nothing is stored for them and every machine works out the same bracket. A guild shares one seat; a player keeps the seat they first played from even if they leave the guild. Actions: `tour`, `tourPlay`, `claimTour` (in one `callMany` on opening the game). Without an account `playTour`/`claimTour` play the same bracket alone. Tables: `tour_entries`, `tour_scores`.

- **The feasts of the year** (`src/game/calendar.ts`, `components/calendar.tsx`, drawn by `render/year.ts`): flower week 1-7 May, midsummer 20-26 June, harvest moon 22-28 September, lantern night 5-11 November (UTC). A story in four parts, one a real day, two answers to each; the end leaves a keepsake (`Form.kept`, `state.keepsakes`). Decorations stand on grass beside roads and are worked out from the town, never stored. Midwinter stays in `midwinter.ts` and is only listed in the calendar.

- **The shared island** (`src/game/isle.ts` rules, `src/server/isle.ts` store and actions, `components/isle.tsx`): one island a player, one or two players on it. The server owns the island and runs `isleAct`; the page runs the same `isleAct` first, pays, shows the result, and gives the money back if the server refuses. Writes are compare-and-set on `version` (five tries), so two friends building in the same moment lose nothing. `trips` is its own column: a write of the body never overwrites a boat counted meanwhile. The town only keeps a note (`state.isle`: name, place, last boat, who asks) for notices and the map.
- **`components/ground.tsx`** (`useGround`) is the canvas and the fingers for any land that is not the town: the settlement and the shared island both use it. Change moving, pinching or path drawing there, once.


- **Lands and towns.** `src/game/lands.ts` says what each land does (output, fire, flood, sickness, firewood, and the lore it teaches at Town Hall 5); `terrain.ts` `homeland()` makes the ground; `dilemmas.ts` `LAND_TROUBLES` holds each land's own events. `src/game/towns.ts` keeps the player's other towns whole, as text, in `state.others` (3 towns at most); their clocks stand still and `wake` moves every moment on when one is gone back to. What is the player's and not the town's (daily gift, guild, contest, cups, keepsakes, shared island) is listed in `PLAYERS` there and goes along: **a new player-owned field must be added to that list**, or it can be had once in every town. `src/render/lands.ts` picks the trees, rocks and landmarks (`lt_`, `lr_`, `ll_` sprites, `scripts/props/lands.sh`); `ground.ts` `SOILS` has the colours.

- **Walking the streets.** `src/game/walk.ts` holds the rules: what somebody asks (`askOfWalker`, the same for everyone that day until answered), the four favours (something lost, a message, spare goods, something pretty near their door), four a day, one at a time, kept in `state.walks`. `overheard` only ever says things that are really in `moodFactors`, with the real number. `src/components/walk.tsx` is the bar; `walk` in Game.tsx is the zoom to go back to, or null. The bar replaces the panels as photo mode does, and the renderer's `walking` hides the marks. `carryOver` takes the day's count between towns but leaves the favour in the town it was asked in.

**Hourglasses and power-ups** (`src/game/boosts.ts` what they are and how they are earned, `src/game/hurry.ts` spending them, `src/components/boosts.tsx`). Small 5 min, silver 15 min, gold 1 h off one building or study; the horn halves everything under way; the bell is a `modifiers` entry (x1.5 for 20 min on every workplace). `state.boosts` unset means the starter set, so old towns get one too without a migration: read it only through `boostsOf` / `boostCount`. They belong to the player (`PLAYERS` in towns.ts) and are off in every scenario (`s.challenge`). A hurried wait ends one second from now at the soonest, so that `advance` finishes it like any other.

**Asking a neighbour town for goods** (`src/game/aid.ts`, `src/components/ask.tsx`). `s.aid[townId]` is the last cart asked of that town; `got` unset means it is still on the road, and the rest between requests is counted from `at`, so nothing else is stored. `resolveAid` unloads it as an event in `advance`. A cart is worth `AID_VALUE` (60) coins of goods per Town Hall level, +10% per friendship, x1.5 for what the town makes; an hour on the road, 4 minutes less per friendship; one per town per 12 hours; costs 1 friendship (never below 0). Not to be confused with `asks.ts`, which is asking other players, or the towns' own requests to us in `quests.ts`. `AskShort` is the line to put under any price: it shows itself only when goods (not coins) are missing.

**The town ledger and the upgrade list** (`src/game/ledger.ts`, `src/game/raise.ts`, `src/components/ledger.tsx`). `s.raises` is a plain list of building ids, one level per entry, so an id may stand there several times. `workRaises` runs right after `workPlans` in `advance` and never starts while a planned building waits for goods; an upgrade that cannot be paid for holds up those behind it, one that is merely held (on fire, being built, Town Hall too low) is passed over. `fillJobs` puts idle people into empty jobs: food, raw goods, crafts, then the rest, with places that have run out of what they use last.

- **Treasure maps** (`src/game/treasure.ts`, `src/components/treasure.tsx`). `state.treasure` holds pieces (at most 6), the open map, its wrong holes and the treasures found. Pieces come from `findPiece(s, where, n)`, called when an expedition returns, a mine trip comes home lit from floor 2 or deeper, and a fishing score reaches the second mark. Three join into a map; the four kinds go round in order (painted, pacing, burnt, rhymer's). `resolveTreasure` runs in `advance` and draws the map again when its spot is built over or the start building moves or goes. The picture is the live town drawn by `drawFrame` with a sepia filter, so it always matches. A dig within 1.5 tiles counts, for thumbs.

- **The bank** (`src/game/bank.ts`, `src/components/bank.tsx`, building type `bank`). `state.bank` is a loan or savings, never both, or borrowed coins could be saved at a better rate than they cost. Loans are sized by hours of the town's net coins, paid in 4 daily parts by `resolveBank` inside `advance` (event time from `nextBank`). A missed part: -3 reputation, 10% charge, asked again in 8 hours.
- **Pottery and vineyard** (`src/game/crafts.ts`). Neither stores a good. `plates` in a home's `BuildingReport` is the tax gain from the best working pottery within 7 tiles; `festivalLength(s)` is what a planned festival lasts, longer with a working vineyard. Both need their goods in store to count.

- **Letters home** (`src/game/letters.ts`, words in `src/game/letterbook.ts`, `src/components/letters.tsx`). `state.post` holds up to two friends away and the stories that ended. Three letters each; every reply is `home`, `on` or `help`, its `then` line opens the next letter, and `endOf` picks the ending (most used way, the last one on a tie). `letterMult` and `letterMood` count each story once. A letter waits until it is answered. Town Hall 3 and up; not in scenarios.

- **The loading screen** (`src/components/loading.tsx`, its look in `loadingview.tsx`, the rule in `src/render/ready.ts`). Frames are drawn behind it, and each picture a frame lacks is noted by `lacks()`. The first frame that lacks nothing opens the town. `LoadingView` is also what the server sends before the program arrives. A new way of drawing pictures must call `lacks(key)` when one is missing, or the town opens with a hole.
- **Packs** (`src/render/packs.ts`): those the town lacks something from load first, and the others wait for them. The first pack, `start` (`groupOf` in `scripts/pack.mjs`), holds what a new town shows: if a new town starts to show something else, add it there, or the first visit waits for whole packs of buildings.

- **Villagers' wishes** (`src/game/wishes.ts`, `src/render/wishers.ts`, the card in `person.tsx`): one wish a named person, about the shape of the town only (goods belong to `favours.ts`). `wishOf` works it out from the town and stores nothing until it is promised; `wishMet` is the one place that says what makes it true, and `wishPlace` asks it about every free spot, so the gold mark can never point at a place that will not do. Three promises at once; a promise that has come true is always thanked for at once (there was a limit of six a day until 2026-12-28). A kept wish that has a place sends that person there most evenings (`dayPlan`).
- `suggestSpot` takes a last argument `fits(x, y)` for rules of your own.


- **The lantern market** (`src/game/lantern.ts`, `src/render/lantern.ts`, `src/components/lantern.tsx`; not to be confused with the smuggler's *night market* in `smugglers.ts`): every other evening of the 24-minute day, Town Hall 3 and up. `eveningOf(state, night, goods, prices)` works out all 24 guests from the seed and the night; prices are kept per bell and a bell never depends on a later one, so the view can show the evening as it goes and send one command (`holdLanterns`) at the end. The view keeps the town as it was at the first bell. Stalls stand on `fairSpots`, past the places a guest fair is using.

- **Living fields** (`src/game/fields.ts`, `src/render/fields.ts`, `src/components/fields.tsx`): `Building.field` exists only on farms the mayor has taken in hand (Town Hall 3 and up); a farm without one grows exactly what it always did, and its wheat only cycles for the eye. A field's crop, soil and crows all come together in `fieldMult`, used by `outputMult`; nothing grows in winter (`ripeAt`, `grownAt`). A ripe crop waits 45 minutes, then the farm hands cut it (`resolveFields`), so a town left alone never stalls. All crops pay in grain on purpose: no new goods for the top panel.

- **The Great Hall** (`src/game/hall.ts`, `src/render/hall.ts`, `src/components/hall.tsx`): one room of the Town Hall that the mayor furnishes, from Town Hall 3. `GameState.hall` is unset until something is bought or moved; `hallOf` gives the few things every hall starts with. The floor is 6 by 6 cells (`at` is [i, j] from the far corner), each wall has 4 bays (`at` is [wall, bay]); rugs lie under furniture. The whole layout is sent in one command (`arrangeHall`), and `misfit` is the only judge of what may stand where. Trophies are pieces called `t_<id>`: owned when `hasTrophy` says so, never bought. `Postcard.hall` carries the layout to visitors.
- Its pictures (`hall_*`) are a pack of their own, loaded when wanted: anything that shows one must call `wantSprite`, as `SpritePic` now does.

- **The games day** (`src/game/gamesday.ts`, `src/render/gamesday.ts`, `src/components/gamesday.tsx`): once a year, any time in spring, from Town Hall 3, against a different one of the three neighbour towns each year. Three events (tug-of-war 3 people, boat race 2, archery 1), best of three. People are the named adults of `householdOf`; a person's key is `home.slot.generation`, so a skill does not pass to the child who takes the place. A gift (1 to 5) is derived from the seed; practice (0 to 5) is stored in `s.games.skill`. Practice is lazy: `gameSkill` counts a finished one, and it is written down by the next command (`settle`). Each event ends in a mark of 0 to 100, over 50 won; `null` means it was left to the team (`leftToThem`). Archery reuses the range's `Archery` game with the archer's eye added on; the rope (`Tug`) and the river (`Rowing`) are new `Play`s.

- **Under the town** (`src/game/under.ts`, view `src/render/under.ts`, panel `src/components/under.tsx`): 6 by 4 places, numbered row by row; `state.under` is absent until the first command, and `underOf` gives the starting cellar (place 2). Old rooms and rock come from the seed, not the save. Only `sim.ts` hooks: a stair (+10%) in `analyze`'s output, a store (+4% each) in `storage`, and `eatFromLarder` in `step` after the shelves upstairs are bare.
- The cutaway is one sprite per place, drawn deepest row first and left to right, so each place hides the side and roof of its neighbour. The `under_` pictures are a pack of their own, fetched when the panel opens.

- **The saleroom** (`src/game/saleroom.ts`, view in `src/render/saleroom.ts` and `src/components/saleroom.tsx`): from Town Hall 7, three lots a season, fixed by the town's seed. Each has three bidders with hidden limits; `mindAt` turns a limit into the word on screen, so what a face says is always true. Nothing is paid until a lot is won, so an unfinished lot can simply be forgotten when the season turns (`saleOf`). The room is the Great Hall's (`drawHall`) with a different cast.
- **What the next ornament will be** is one question with one answer: `nextOrnament` in `looks.ts`. It covers saleroom rarities and river finds, and the build, the ghost, the info panel and the placing bar all read it. Setting one clears the other, so the last thing chosen goes up first.


- **The player's own day (`src/game/day.ts`)**: `state.zone.west` is `getTimezoneOffset()`, set by the client's clock through the `setZone` command. `dayOf(now, s)` and `nextDayIn(now, s)` give that town's day; without `s` they give the common UTC day, which only shared things use (town of the day, weekend contest, server). A new daily limit must use `dayOf(now, s)`, be added to the shift in `setZone`, and get a line in `dayList`.


- **The mayor's court (`src/game/court.ts`, `components/court.tsx`, `render/court.ts`)**: a quarrel is three facts, each one of three ways; `so` is what is true, `saysA`/`saysB` what each claims. Whoever tells the truth matches on all three; `truthOf` gives `a`, `b` or `both` (neither honest). Each way is `[claim, ...signs]`: the signs must point at the way without saying it. Two or three points differ, and three looks are allowed, so every case can be solved. Cases come from `heard`, so the next one is known before it is begun, and `live` freezes the people once something is looked into.
- **Dice at the tavern (`src/game/dice.ts`, `components/dice.tsx`, `render/dice.ts`)**: liar's dice for three, no wild face. `dice.live` holds the whole game, the others' cups included, so it survives a reload (and a determined player could read them from the save). `others()` plays the two regulars until it is your turn or the cups go up; `shakeDice` takes the die and deals again. Each regular has one habit for a face they have none of and one for a face they have (`habitsOf`), true 80% of the time (`TELL`); `notes` counts what was seen when the cups went up.

- **The night sky (`src/game/night.ts`, `components/stars.tsx`, `render/stars.ts`)**: `skyOf(s, k)` works out the whole sky of clock night `k` (`nightIndex`), so client and server agree; four figures of the season, each turned and placed by the night, among about 150 other stars never nearer than 27 units. `chartStars(id, pairs)` is sent every line drawn, right and wrong, and counts the slips itself. Weather lasts a whole season here (`WEATHER_MS` = `SEASON_MS`), so rain must not shut the sky outright: `clearNight` lets one wet night in two through.

- **The town band (`src/game/band.ts`, `components/band.tsx`, `render/band.ts`, `playTune` in `audio/sound.ts`)**: tunes are written as steps of a scale, eight bars each; `notesOf(tune, part, bar)` works out what each of the six instruments plays, so the same numbers are played, tested and drawn. The plan is one number per instrument, a bit per bar. `listeners()` draws a plan first and reads three wishes off it, so the three can always be met together. `playTune` asks for the plan afresh before each bar (it can be edited while it plays), keeps time with the sound off, and hushes the background music, which is in another key.

- **Winter on the ice** (`src/render/winter.ts`, prizes in `src/game/pastimes.ts`): two more hands-on games, `sled` (steer a sledge through gates, over ramps, round trees and rocks; three spills) and `skate` (skate past ice lanterns in order to cut a figure; thin ice costs 10 and 1.6 s). `WINTER_GAMES` (snow, sled, skate) are the ones that need winter: use it, not `id === "snow"`. Buttons: Town Hall, Fishery, the Games list, the Today page, and the children's snowball card. The same file draws up to six townsfolk skating on the wide ice of the town's river (`skaterDraws`: winter, by day, off bridges and away from the packet).
- **`src/render/play.ts`** holds what all the hands-on games share (`VIEW_W`, `Thumb`, `Play`, `dice`, `label`, `clamp`). A game in a file of its own imports from there, never from `pastimes.ts`.
- **The river freezes for real in winter** (`drawIce` in `terrainArt.ts`, painted by `paintIce` in `ground.ts` over the same bank line as the water): it fades in with the snow over the first three minutes, and ripples and foam stop once it is whole. Skaters come out at four fifths. `window.edenSeason = "winter"` shows it at any time.

- **The menu and Things to do** (`src/game/things.ts`, `src/components/menu.tsx`): one `Menu` for desktop and phone: up to three things worth doing now, up to five favourites the player picks (`prefs.favs`, item ids), and four tabs (Town, Land, World, Game). It must never need scrolling. The sixteen hands-on things (`DOINGS`) are not menu entries: they have one page with what each is, where it is (link to the building) and what brings those still to come. **A new hands-on feature goes into `DOINGS` + `thingOpen` + `DOING_GLYPH` + `openThing` in Game.tsx, not into `menuItems`.** `IN_THE_CARD` (ui.tsx) gives it a button on its building's card. A brand-new player's first town (`firstTown`, `state.met`) hears of them one at a time, five minutes apart at least (`newThing`, `meetThing`, the `new` notice); until then `dayList` and `inbox` leave them out. A town with no `met` knows them all, so old saves, daughter towns and tests are unchanged.

**Out of doors** (`render/outdoors.ts`, pieces in `scripts/props/edenbridge_outdoors.py`): four more hands-on games on the common table. `Kite` (Town Hall, spring), `Swimming` (fishery, summer), `Apples` (orchard, autumn) and `Trial`, the sheepdog trial (sheep farm, all year). `GAME_SEASON` in `game/pastimes.ts` says which season a game belongs to and what is missing in the others; `inSeason` replaces the old `WINTER_GAMES`. They are pastimes like the rest, so they came with no new menu entry: the building's card, Small games and Today's list pick them up from `PASTIME_IDS`. The trial's ground is the town's own projection (`toView`/`toGround`), so the herd's sheep and the collie are the same models baked at 2.6 (`trial_*`).

**The hedge maze** (`game/maze.ts`, `render/maze.ts`, `components/maze.tsx`, `server/maze.ts`, pieces in `scripts/props/edenbridge_maze.py`). A plan is `gate.hex`: one of 52 places on the outside, and 13 by 13 bits. `growMaze(seed)` carves one, `mazeOfDay(day)` is the gardener's, the same for everybody. A maze opens to other players only after its maker has walked out of it as it stands (`own`), so there is always a way out; `mazeUnready` says what is missing. Tables `mazes` and `maze_runs` (one best time a player); a changed plan clears the times. Coins are paid by the player's own command (`walkMaze`), the board is kept by the server, and both refuse a time under `fastest(plan)`. It is opened from its building, from Things to do, from Today's list and from a friend's town: no menu entry. `Thumb.keys` in `render/play.ts` holds all four arrow keys for games that walk.

**Dice between players** (`game/duel.ts`, `server/duel.ts`, `components/duel.tsx`): the tavern's rules for two, three dice each, a turn whenever each is in the town. The server throws the dice and `duelView(d, seat)` is all a player ever gets: their own cup, the number under the other's, and the last round with both cups up. In a view you are always 0. A doubt lifts the cups, takes a die and deals the next round in one move (`last` keeps the old one to look at), so nobody waits for the other to shake. Table `dice_duels`; a move is written only over the version it was made on; `duelPay` gives each seat its prize once. Three tables at a time and six games a day are limits on sitting down, never on collecting. After two days without a word the game can be taken. A turn is sent to the other's phone through `tell` in the social route, and `waiting` counts the tables for the Friends badge. `SayPanel` and `Table` in `components/dice.tsx` serve both games.

**The town clock** (`game/clock.ts`, `render/clock.ts`, `components/clock.tsx`, models `scripts/props/edenbridge_clock.py`): a board has a key wheel and a hand wheel of 20 teeth, pegs, and loose wheels of 12 to 28. A wheel's radius is 1.5 px a tooth, so two wheels turn each other when their pegs stand (a+b)*1.5 apart: `stand` says mesh, clash or clear, and `trainOf` follows the turning from the key. The hand must go the key's way, so a train is always an odd number of wheels; a ring of odd length jams. `makeBoard(seed, long)` lays a train out at random, adds wrong pegs and wheels, and searches all trains so that no shorter one works and only one does (or, seldom, takes the best it met). Three `workBoard`s start the clock for good, then a `dayBoard` a day. The server is sent the wheels (`peg:wheel,...`) and checks them itself. The hands are sprites, one for each twelfth (`clock_h0..11`, `clock_m0..11`), chosen by `hoursAt(dayPhase)`; a tower not yet working stands at ten past ten. `sound.strike(n)` tolls every third hour from six to nine at night: a town hour is about a minute, so every hour would be a din.

## 6. What changed and why

- **2026-12-20 — first playable slice.** Scaffolded the app; wrote the design doc; built the engine (11 tests), the isometric renderer (code-drawn buildings, animated water, smoke, walkers on roads, construction scaffolding and progress bars), the HUD (resources with net rates, population vs workers, builders), build menu, inspector (output, terrain bonus, harmony, upgrade, move, demolish), road drag-painting, free moving of buildings, localStorage save and a "Welcome back" offline summary.

- **2026-12-20 — graphics pass.** The owner asked for better graphics and pointed to two vosu.ai guides ("open-source repos for game developers" and "six animated Claude reels"). Assessment: the repos guide is about Godot 4 and 3D C++ libraries (Jolt, Terrain3D, voxel tools, Recast, meshoptimizer…), none of which run in a 2D browser canvas, so none were added; FastNoise was not needed because changing map generation would move water under existing buildings in saved cities. From the reels guide we took techniques, not code: directional sunlight shading, animated water with bobbing foam, drifting clouds, ambient particles, and its dot-matrix intro (recoloured gold). Built: day/night cycle with lit windows, lamps and fireflies; textured terrain with beaches, water depth, waterfalls; tree variety; cloud shadows; birds; dust, completion sparkles and pop-in; floating output numbers; vignette. WebGL/PixiJS was not needed: frame cost is 4–8 ms in Canvas 2D.

- **2026-12-20 — deployed.** Vercel project `edenbridge` created from the GitHub repo through the Vercel connector (the Vercel CLI is not installed on this machine). Production: https://edenbridge-xi.vercel.app; the first build (commit 4599cf7) was ready in ~19 s, returns 200 and logs no console errors.

- **2026-12-20 — real building models.** The owner pointed to Kay Lousberg's itch.io page. Its KayKit packs are 3D (glTF/FBX/OBJ), and the Medieval Hexagon Pack (free tier, CC0) fits a medieval city builder. Rather than move the game to a live 3D engine, the models are pre-rendered once into isometric sprites at the game's exact camera angle, so the renderer, rules and frame cost (still ~4 ms) are unchanged. Mapping: Town Hall → church on the stone plaza; cottage → two house designs chosen per building; woodcutter → small house, log pile and stumps; quarry → mine with cut stone; bakery → windmill with sacks; sawmill → lumber mill; warehouse → barrel tavern with crates; fountain → well; construction → the pack's three build stages. The farm (the pack's field is a hexagon) and garden stay code-drawn. Red roofs throughout, which also means level no longer changes roof colour on these buildings.

- **2026-12-20 — KayKit trees and rocks.** Forests and rock fields now use the pack's two conifers (each baked at four sizes) and five rocks (each at two sizes), so nature matches the buildings. Sway is kept as a shear on the sprite. Zoomed fully out the frame costs 8.1 ms (was 7.7 ms).
- **2026-12-20 — Forest and Resource Bits packs.** Downloaded both free packs (owner's go-ahead). Forests now mix broadleaf groves (four Forest Nature Pack species, two sizes each) with the conifers, with bushes as undergrowth. Production buildings show their goods: a log stack at the woodcutter, stone bricks and rubble at the quarry, planks at the sawmill, cloth bales and a covered pallet at the warehouse. Zoomed fully out: median 5.8 ms, worst 9.9 ms over 92 frames.

- **2026-12-20 — worker assignment and visible work.** The owner asked for more depth in the style of Township and Frostpunk: assign workers to labour buildings and see them do the job, using the Adventurers pack for walkers. The engine now assigns workers per building (new command `assignWorkers`, `migrate` for old saves, three new tests and one rewritten); the inspector has − / + / Fill with a pip per job; the HUD shows idle residents. Downloaded the free Adventurers pack (CC0) and taught the baker to render rigged, animated characters into atlases: seven characters (woodcutter with axe, quarryman, farmer, four villagers) × walk, idle, chop (the pack's Throw clip, which reads as an overhead swing) and tend (PickUp) × two facings. Trees fall and regrow; chips and grit fly on each swing. A list of further mechanics for the owner to choose from is in docs/GAME_DESIGN.md.

- **2026-12-20 — orders board.** The owner picked the orders board from the depth menu. Three timed orders sized to the town's own output, paid in coins and reputation (reputation raises later pay); deliver or decline from a panel behind the 📜 Orders button, whose badge counts orders that can be filled now. A new city opens with three small orders for starting goods. 8 new tests (22 in all).
- **2026-12-20 — playable on phones.** The owner could not zoom on their phone. Added two-finger pinch zoom (with two-finger pan), + / − zoom buttons, a Done button for build mode, and a phone layout: full-width scrolling panels, one at a time, and a slimmer top bar. Browser page zoom is turned off so pinching never zooms the UI instead of the map.
- **2026-12-20 — contentment and strikes.** The owner picked it from the depth menu. One town mood from food, harmony at home, idle residents, strikes and festivals; it speeds or slows every workplace; long misery makes the biggest crew strike (they picket outside under a sign) until the mood recovers or the player pays them. A festival is the quick fix. The owner also asked for more fun systems, with seasons as an example: a seasons proposal and an ideas list are in docs/GAME_DESIGN.md. 7 new tests (29 in all).

- **2026-12-20 — seasons, first part.** The owner chose 2 hours a season. Built: the season clock, farm and woodcutter multipliers, winter bread and firewood with a Cold mood factor, summer heat, spring air, a season chip in the top bar and a season card in the contentment panel, the inspector's season row, and the seasonal look of the map. Not built yet (they wait on the owner's other two answers): fire and wells, floods, sickness and the herbalist, the harvest fair order. 7 new tests (36 in all).

- **2026-12-21 — summer fires and wells.** The owner chose damage over destruction. Fires start in summer in wooden buildings (bakeries twice as likely, sawmills 1.5×, crowding up to 2×), spread to neighbours, and cost a level when they burn out; a Well within 3 tiles puts them out in 5 minutes with no harm, including fires already burning when it is finished. Flames and smoke on the map (steam when doused), a fire count in the top bar, a fire banner and a "well in reach" row in the inspector, a toast when a fire breaks out, and a blue reach ring for wells. The well sprite was baked from the pack (`npm run bake` rewrote only `well.png` and the manifest). 6 new tests (42 in all).

- **2026-12-21 — harsh winter.** The owner chose a winter harsh enough to cause strikes on its own: Cold went from −30 to −40. Measured: a fed town with no wood starts winter at mood 60, passes below 25 after about an hour, and its first crew strikes 77 minutes in (the second at 92). The test that said a cold, fed town does not strike now says it does, and that the same town with wood in store does not.

- **2026-12-21 — winter sickness and the herbalist.** Cold homes fall ill in winter; the ill cannot work and cost mood; a Herbalist (2×2, 120 coins, 60 wood, 20 stone, 2 workers) gets up to 6 of them back to work four times as fast. Sprite: KayKit's green-roofed home (`building_home_B_green`). 🤒 count in the top bar, a Sickness line in the mood panel, a care panel in the herbalist's inspector. 5 new tests (47 in all).

- **2026-12-21 — spring floods and levees; walkers no longer crab-walk.** Floods as above; flood water and ripples under flooded buildings, dark earth under silted farms, a 🌊 count in the top bar, a flood banner, "Floods" and "Flood silt" rows in the inspector, and a toast when the river rises. The owner reported villagers walking sideways: `drawWalker` passed `w.tx - w.fx || 1` as the facing, which turned every walker heading along tile y a quarter-turn. 6 new tests (53 in all).

- **2026-12-21 — sign-in and cloud saves wired (off until keys exist).** Owner approved the packages: `@clerk/nextjs` 7.15.3, `@neondatabase/serverless` 1.2.2 (npm reported 0 vulnerabilities). `setup.ts` now uses Clerk `auth()` and Neon; `src/proxy.ts`, the `ClerkProvider` in layout.tsx, and `CloudSync`/`CloudMenu` (src/components/cloud.tsx) all switch on only when the Clerk keys exist. Cloud saves every 30 s and when the tab is hidden. Signing in decides via `onSignIn`, with a "Two cities" chooser when this browser's city was never synced. A 409 loads the cloud city. Without keys the site is unchanged: checked in the dev browser (no Clerk script; save intact) and with `next build`. A build with placeholder keys also passed, with Clerk in the bundle and the page still prerendered under `cacheComponents`. **Not checked**: anything with real keys (they do not exist yet).

- **2026-12-21 — phase 1 groundwork for option A (owner chose Vercel + Neon + Clerk).** Wrote everything that needs no account and no download: `src/server/` (upload checks, version-locked store, network command runner for phase 2, sign-in decision), `/api/city` (GET and PUT, 503 until set up), `db/schema.sql`, and docs/SERVER_SETUP.md with the owner's steps. Not done: creating the Neon database and the Clerk app (owner: accounts and terms), installing `@clerk/nextjs` and `@neondatabase/serverless` (download, needs the OK), and the browser side. 9 new tests (90 in all).

- **2026-12-21 — server plan written (docs/SERVER_PLAN.md).** Nothing created or spent. The plan covers accounts, cloud saves, server-authoritative commands (`/api/command` running `src/game/` with the server's clock and an optimistic version lock), and real Bridges done as asynchronous shipments delivered when the receiving city next loads, so each city's simulation stays deterministic. Two options with the costs found that day: (A) Vercel + Neon Postgres + Clerk, where the free compute-hours may run out if the database never sleeps; (B) AWS DynamoDB + Cognito via Vercel OIDC, free while small, but a full-city write costs about 1 write unit per KB, against 25 free. Measured: the owner's save is 2,838 bytes for 36 buildings. The Vercel plan (Hobby is non-commercial only) could not be read through the API.

- **2026-12-21 — build bar keeps one size; info card while placing.** The owner asked that the bar not change size between tabs. Measured before: 519 to 690 px wide and 112 to 136 px tall depending on the tab. Now the card row is always as wide as the biggest group (`BAR_WIDTH` from `BUILD_GROUPS`, so it follows when a group grows) and every card is 86 px tall: 690 × 136 in every tab at 1280 px. Picking a building opens `BuildInfo` where the inspector sits: what it does, cost, build time, output and use per hour, homes, jobs, storage, harmony, best spot, district, fire risk and what it needs (Town Hall level, road, riverbank, limit). ✕ hides it until another building is picked. On a phone the goal and visitor cards step aside while it shows, as they do for the inspector (without that, the card was squeezed to half width).

- **2026-12-21 — Bridges, with neighbour towns run by the game.** New Trading Post (Town Hall 3, 2 workers, KayKit red market sprite). Three neighbour towns per map, decided by the seed (`neighbourTowns`, salts 41/43/47), each wanting one good and paying in another. A bridge costs 300/500/700 coins plus stone and planks; then a route carries 0 to 3 loads an hour, each load 20 of what they want for its value (ORDER_VALUE) +15% in what they sell. Routes run inside `step()` after the workshops, limited by what is in store, so they count in the rates and run offline; nothing runs unless a Trading Post is staffed and not burning, flooded or on strike. Panel: 🌉 Neighbours in the Edenbridge menu, or the button in the Trading Post inspector. Real players' towns are **not** linked: that needs a server, which needs the owner's go-ahead on spending. `neighbours` was already a name in fire.ts, so the town list is `neighbourTowns`. 4 new tests (81 in all).

- **2026-12-21 — districts, decorations and the town chronicle.** Districts: woodcutters, quarries, farms, bakeries, sawmills and fisheries gain 5% for each working building of the same kind within 2 empty tiles, up to 3 (`district` in each report, a District row in the inspector). Decorations: Flower Bed (20 coins), Banner (Town Hall 2; sprite: the pack's `flag_blue`), Statue (Town Hall 2, code-drawn; golden from level 4). Every decoration, gardens and fountains included, adds beauty to the mood: flower bed and garden 0.5, banner 1, statue and fountain 2, up to +8 ("Town beauty" / "A beautiful town"). Chronicle (`src/game/chronicle.ts`): the last 80 events with year and season, written by `advance()` (studies, Town Hall levels, a new year, fire damage, floods, strikes) and by commands (visitors, festivals, the fair); 📖 Town chronicle in the Edenbridge menu. One old test now divides by the district bonus (its two woodcutters are neighbours). 3 new tests (77 in all).

- **2026-12-21 — levels show on the map.** Sprite buildings grow 1.5% per level (×1.135 at level 10, scaled about the footprint centre, shadow included) and fly pennants: one blue from level 4, two purple from 7, one big gold from 10 (`levelLook` and `pennants` in buildings.ts). Buildings with one level (well, levee) never change. Checked in the browser on a copy of the save with cottages at 1, 4, 7 and 10; the first pennants floated above the roofs and were too small, so they were set lower and made bigger. A hot reload kept the old drawing code: reload the page after renderer changes.

- **2026-12-21 — build bar in tabs.** The owner asked for the buildings to be grouped. Five tabs (`BUILD_GROUPS` in config.ts): Homes & roads, Production, Food, Safety & care, Decor; a test checks every buildable type is in exactly one. Picking a building keeps its tab open; switching tabs while placing cancels placing. On a phone the tabs show icons, with the open tab labelled, so all five fit at 375 px (checked); on desktop every label shows (checked at 1280 px). 1 new test (74 in all).

- **2026-12-21 — visitors.** Every 30 minutes (from the season epoch) a hashed roll (salt 23, chance 0.3) may bring a visitor for 20 minutes: a merchant (goods at 0.9× their order value; refused when the store is full), a bard (an hour of free festival), the royal inspector (a purse and +2 reputation if mood is 60 or more), pilgrims (bread for +2 reputation), and in autumn and winter, if there are woodcutters, wolves (woodcutters ×0.5 until hunters are hired; they cannot be sent away). Visit ticks and the visitor's departure are events in `advance()`, so offline equals online. A card above the goal card, a message on arrival, a bubble over the Town Hall and 🐺 over woodcutters. 3 new tests (73 in all). The owner also asked, mid-way, for the build bar to be grouped; that comes next.

- **2026-12-21 — guided goals and season warnings.** 13 goals in a chain (`src/game/goals.ts`), each teaching one system: cottages, staffing, quarry, farm, an order, Town Hall 2, bread, a well, a study, winter wood, a fishery, 40 residents, mood 65. A goal is read from the state (nothing is counted as it happens), so old saves pick up wherever they stand; the player claims a small reward (`claimGoal`) and the next appears. A warning in the last 30 minutes of a season when something needs doing: no well before summer, under 2 h of winter wood in late autumn, riverside buildings without levees in late winter, and the fair before autumn. The card sits top-left when no panel is open and folds to one line. 3 new tests (70 in all).

- **2026-12-21 — research (the tech tree).** The owner asked for a tech tree. 14 studies in three tiers (Town Hall 1, 2, 3; 10, 30 and 60 minutes), each with prerequisites, one at a time, paid up front; stopping one returns half. Effects: farms, woodcutters, fisheries, quarries, bakeries and sawmills faster; wells and levees reach 2 tiles further; ice fishing lifts the winter catch; herbalists tend twice as many; cottages burn 30% less firewood; orders and the fair pay 20% more; town criers +5 mood; storage +25%. 📚 button in the top bar (shows the time left while studying; a blue dot when idle), a panel with one column per tier (one list on a phone), a message when a study finishes, a 📚 row in a boosted workplace's inspector, and longer reach rings. 5 new tests (67 in all).

- **2026-12-21 — fishery and fish.** The owner asked for a fishery that catches fish (food) from the river. Fish is a new resource. The Fishery (2×2, 100 coins, 60 wood, 2 workers, 30 fish/h, +15% per water tile nearby) must be built with water within one tile of its footprint (`onWater` in config, checked with floods' `riverside`), so it also floods in spring. Catch ×1.2 in spring, ×0.6 in winter (ice). Cottages eat half bread and half fish when the town has both, and either alone keeps them fed; eating both adds a "Varied food" mood factor (+5). Sprite: a small red-roofed home with a barrel, water bucket and open crate. Saves from before fish get 0 fish (in `migrate` and in `advance`). The owner then asked for the rest of the ideas list and a tech tree; those come next, one at a time. 4 new tests (62 in all).

- **2026-12-21 — the autumn harvest fair.** Every seasons feature from the proposal is now built. A fair card heads the orders board all autumn; the board button turns into "🍂 Fair"; a message announces it. 5 new tests (58 in all).

- **2026-12-21 — sound and music.** Owner asked to build the whole next list (sound, second citizen class, wonders, land, school, shifts, achievements, weather, new-game options, real neighbours, help, guilds). Sound first: made in code rather than downloaded, so nothing needed the owner's OK and nothing needs crediting. Checked in the dev browser with the save protected: the AudioContext starts on the first tap and runs (its clock advanced 12.0 s in 12 s); with music on, 14 notes were scheduled in 12 s at night; toggling Music off stopped them (0 in 4 s) and was saved. Not checked: how it sounds (I cannot listen), or on a phone.

- **2026-12-21 — night shifts.** Checked in the dev browser on a copy of the save: a level-1 quarry went from 72 to 97 stone an hour (×1.35) after Start it, the toast showed, and the save was restored afterwards with no night shift in it. 92 tests.

- **2026-12-21 — achievements and town titles.** 18 achievements, 6 titles. Checked in the dev browser on a copy of the save: the owner's town (47 residents) became a Village with 2 achievements (A Roof Overhead, Full Coffers), the Honours panel and the title under the name show, and the panel's progress bar read 47 / 75. 94 tests. Note: the owner's real save will gain these honours (and the Village purse of 300 coins) the next time it loads; that is the feature working, not a test leftover.

- **2026-12-21 — burghers and new goods.** Townhouse, Sheep Farm, Weaver, Hop Garden, Brewery, Iron Mine, Smithy; six goods; luxuries for townhouses; tools for upgrades to level 6+. Checked in the dev browser on a copy of the owner's save with the seven buildings added: the six goods appeared in the top bar, the weaver showed cloth +19/h from wool −40/h, the townhouse panel showed +110 coins, −8 bread, −3 cloth, −3 ale and "Cloth and ale 100% · 100%", the Crafts and Iron tabs list their buildings, all six sprites and both code-drawn farms draw on the map. The save was restored (36 buildings, no townhouse). 98 tests.

- **2026-12-21 — school with timed courses.** The owner agreed to all of the Torn / Kings of Chaos ideas; timed courses came first. Checked in the dev browser on a copy of the save with a school added: the six trades with skilled/jobs counts, Teach greyed out with 20 bread (a course costs 150 coins and 30 bread), and with bread added a masonry course started, took 30 bread, showed "4 learning" with 19m 59s left and greyed out the other buttons. The course finishing was not watched live (20 minutes); tests cover it. Save restored. 101 tests.

- **2026-12-21 — fire art from the Fire VFX Pack.** The owner asked for https://dolkyns.itch.io/fire-vfx-pack-animated-2d-effects and approved the 163 MB download. It is free ("name your own price"; taken with "No thanks, just take me to the downloads", nothing paid). Checked in the dev browser on the owner's own town, which had three cottages burning: the flames show on the roofs, both sheets load (200), and the frames change over time. Not seen: a doused fire with the new art.

- **2026-12-21 — daily gifts and streaks** (from the Torn list). Checked on a copy of the owner's save: the card showed day 1 (175 coins and 88 wood at Town Hall 4), Claim added 175 coins and set the streak to 1, the card went away and the toast showed. Save restored (36 buildings, no `daily`). A second-day claim was not seen live; the test covers 7 days, the reset after a missed day and the eighth day restarting the cycle.

- **2026-12-21 — bandit raids, Watchtower and militia** (from the Kings of Chaos list). Watchtower: TH3, 1×1, 2 guards, coins 250 / stone 120 / planks 40; sprite from KayKit `building_tower_A_red` with a red flag. Checked on a copy of the owner's save: the card counted down from 10 minutes; Call the militia was greyed out at 0 bread and, with 200 bread, paid 22 and added 11 defenders. Against 40 bandits the town lost 28% of wood (96.6k → 69.4k) and stone (98.0k → 70.4k), and coins were untouched. Against 5 the chronicle said they were driven off for a 20-coin bounty, and Stout Walls was awarded. Save restored (36 buildings, no raid). Not seen: a raid announced by the game's own roll, or the toasts themselves (they last 2.2 s and were missed behind the welcome-back dialog).

### Caravans to distant markets

Added from the Torn / Kings of Chaos list: a timed, risky trade with price swings that rewards checking back, alongside the steady neighbour routes. The price is locked at departure so the payout shown on the button is what comes home (or half of it if robbed).

### Wonders

Added as long-term coin and goods sinks with permanent rewards, one of each so they stay special. Bonuses are flat per level and kept modest because they stack with research and luxuries.

### Land expansion

Adds a reason to spend stone and planks late, and a choice of direction (towards rock, forest or the river).

### Weather and storms

Replaced the `rain: 0` placeholder with real weather. Effects are small and short so they colour a session rather than dominate it; lightning gives wells a second reason to exist outside summer.

### New-game options

Island type and difficulty, chosen when founding a city.

### Social features, built switched off

Visits, helping neighbours, guilds, player market, invite links.

### Windmill sails turn

The bakery's baked sails were removed and replaced with code-drawn sails that turn while it works.

### Settings panel and recorded music

Volumes for master, music, effects and ambience; a choice of track; weather and villagers on the map can be switched off. The owner's Pixabay track is the default music.

### World map

The player's town among its neighbours, markets and (later) other players' villages.

### Workshop pace

Rush / Steady / Careful per workshop, from the owner's question about tweaking production output.

### Save export and import; readable drop-downs

### Events with choices

Eight dilemmas with two choices each, shown as a card on the left.

### Neighbour requests and friendship

### Fine goods

### Town paths

### Sawmill blade, mine cart, fishery gulls, festival bunting, winter snowmen

### Villagers walk home at dusk

### World map rework

At the owner's request: a much bigger shared world for many players, painted terrain, drawn villages, clustering and search.

### Town names; sign-in note

At the owner's request (log in, save, name the town). The logging-in half is already built (Clerk + cloud saves) and waits on the owner's account setup.

### First-time hints

### Phone install (PWA)

### Ranks, gifts and guild projects (off until accounts)

### Daughter towns (prestige)

### Guided first hour

### Advisor

### Townsfolk

### Expeditions

### Weather you can see, a fuller soundscape, and a capped card column on phones

### Fine crafts: glassworks, jeweller, printing house

### Smoke from workshops; droughts, plagues and sieges with omens

### Weekly challenges and the midwinter tree

### Photo mode; lanterns and flower boxes as buildings level up

### World events (shared by every town, from the date)

### Notifications while the game is in the background

### Merchants: a third social class

### Town laws

### Specialised buildings

### The council

### Exploring: fog, scouts and sites

### Bandit camps

### Alliances and rivalries with the neighbours

### Animals, boats and fireworks

### Town history graphs and the yearly gazette

### Undo, copy, keyboard shortcuts, text size, colour-blind colours

- **Balance simulator.** `npm run balance` plays seeds 7 and 42 on normal, plus seed 7 on easy and hard, for 14 days and writes `docs/balance-runs.md`. First findings are in `docs/BALANCE.md`: coins pile up unspent; Town Hall 6 needs about 4,900 wood and 4,900 stone against about 5,500 storage, plus tools; at Town Hall 1 the only food is fish; easy is barely faster than normal after day 1. No game numbers changed yet.
- **blender-mcp set up (owner's request; no official Blender connector exists).** The add-on `addon.py` (v2.11, from github.com/ahujasid/blender-mcp) is installed and enabled in Blender 4.5 as `blender_mcp`. It was read first: telemetry is off by default, and it listens on localhost only. The MCP server is registered for this project (local scope) as `blender` → `uvx blender-mcp` with `DISABLE_TELEMETRY=true`. To use it: open Blender 4.5, press Connect in the sidebar's MCP tab, and start a new Claude Code session.


- **Guided first session.** Goal 2 is now "Feed the cottages" (a fishery). Before, the steward asked for a farm (grain, which cottages can't eat until a bakery at Town Hall 2) and left food to goal 11, so a new town went hungry. The farm hint now says grain is for later. The welcome card lists the controls. "Show me" now marks a good spot in gold, moves the camera to it, and says when the spot still needs a road. Reordering shifts saved goal numbers by one: a town between goals 2 and 11 sees one goal it has already met and can claim it again (one extra small reward; nothing is skipped).

- **Save export and import: transfer codes.** Download and load-from-file already existed. Added a text code for moving a town to a phone without files: about 45% of the file's size (2,066 characters against 4,567 for the owner's town). Bad codes give plain-words errors (not a code / damaged or cut short / empty).

- **Families and generations.** Tap a home to meet its household: names, ages, what each does (little one / helps at home / at school / works in a trade / retired), lodgers in bigger homes, and "Wants next" (road, food, firewood in winter, cleaner air, a school, something pleasant nearby). Each game year the young people who come of age are written in the Chronicle. With a school, each joins the trade with the most unskilled jobs as a skilled worker (same +25% as a course). Elders retiring is flavour only. The save holds nothing new.

- **Factions and yearly elections.** Farmers, Guilds and Merchants each show favour (0–100), what they want, and what their mayor would do, in the Council panel. When the year turns (from Town Hall 3) the most-favoured faction's mayor takes office: farmers give food +10% and workshops −5%; guilds give workshops and raw trades +10% and taxes −5%; merchants give taxes +10% and food −5%. Once a year the town can back a faction for 200×Town Hall coins (+15 favour until the vote).
- **Fix: `netRates` now includes the tax multipliers.** It had left out wonders, the guild, laws and the council, so the coins-per-hour in the top bar didn't match what the town earned whenever one of them applied. This bug predates this work.

- **Walls and gates.** A Wall (Safety tab, Town Hall 3, 10 coins + 12 stone, built at once) is dragged out like road and joins up with its neighbours. Tap a road for "Hang a gate here" (30 stone, 10 planks; taking it down is free). Bandits come in from the map's edge. Homes they can't reach without crossing a wall or gate are inside the ring: they add defence and lose half as much in a raid that breaks through. Tap a wall or road for the report ("N of M people live inside … +X defence", or "The ring is open"). The bandits card lists walls beside watchtowers and militia.


- **Wells, drains and district health.** New Drain (Safety tab, Town Hall 2, 40 coins + 25 stone). Each home now shows "Street health: Good/Fair/Poor" with how many homes are close by and a ✓/✗ for a well and a drain. A crowded home (four or more others close by) without both falls ill in any season. Its family's "Wants next" asks for the missing well or drain. Nothing changes for an uncrowded town. The owner's town (6 cottages, most crowded 3) has zero risk.

- **The smuggler's night market.** After dark, from Town Hall 2, a folded card offers three lots at 45% of their worth (about 150 coins' worth per Town Hall level). Each lot can be bought once a night. The chance the watch catches a deal is shown before buying: 12%, plus 8% for each deal already struck that night. A caught deal loses the price and the goods, and −3 reputation. A clean one delivers, capped at storage like the travelling merchant.

- **Carts on the roads and new sounds.** Little handcarts now run along the roads by day from each working producer to the building that uses its goods (farm to bakery, woodcutter to sawmill), or to storage. They go out loaded in the goods' colour and come back empty. New sounds: a camp horn when bandits are sighted, fireworks over a festival after dusk, and the crier's bell with a toast when a year's gazette is printed.

- **Guild wars, auction house, disaster relief (server; off until accounts).** Three new tabs in the Neighbours panel. ⚔️ War: weekly guild standings from project gifts, with prizes for the top three guilds' givers. 🔨 Auction: put up goods for 6 hours; bids must beat the last by 5%; beaten bids come back. 🆘 Relief: a town on fire, flooded or just raided can call for help, and others send goods for a point of reputation. Owed prizes, auction returns and relief are collected when the panel opens. The new tables are in `db/social.sql`, which is safe to re-run (`if not exists`).


- **Midwinter festival (18 Dec – 2 Jan, real dates).** A card with a daily gift calendar and a daily feast order. Lanterns on homes and the Town Hall, light snow, the Midwinter Tree in any season, a sleigh-bell sound, and the honour "Midwinter Feast" for 3 feasts.

- **Marsh land.** Some plots are boggy: buy them, then pay to drain them before building. Farms on drained marsh grow 25% more. Marsh shows as reedy, muddy ground, and is drained by tapping it in Buy land mode.

- **Councillors grow with service.** Hours in a council seat count towards Seasoned, Veteran and Legendary ranks, each +1 skill in every seat. The Council panel shows stars, hours served and hours to the next rank.

- **Story chapters.** Three town-wide stories (The Old Bridge, The Fever Year, The Iron Crown) open at Town Hall 3, 4 and 5. Each has three stages, then a choice between two endings with lasting perks. A violet card on the left shows the current stage.

- **Heirlooms.** Settlers founding a daughter town choose one family heirloom to carry (seed chest, millstone, founder's sword, town bell, merchants' ledger, weavers' loom), each a lasting perk. They add up over the generations.

- **Weekly challenge town.** A separate small town on this week's shared map, with one goal to reach as fast as you can, a fuller starting purse and a best time. Open it from the menu; "Back to my town" returns to your own town untouched.
- Fixed: switching to another town (challenge, daughter town, new city) no longer re-announces that town's old raid or other events.

- **Timelapse.** Photo mode has "▶ Timelapse", which replays the town being built, building by building in the order they went up.

- **Town crest designer.** Menu → 🛡️ Town crest: choose a shield shape, colours, a division and a charge. The crest shows by the town's name, on the world map and in guild lists, and every town starts with one from its seed.

- **Player caravans and guild halls (accounts only).** Send a caravan of up to 1,000 goods to another player's town, three a day; it travels for as long as the road is long and can be seen on the world map. Each guild's hall stands on the world map in the middle of its members' towns.

- **2026-12-21 — Blender models for everything not from itch.io.** The owner asked for every asset that was not downloaded from itch.io to be made in Blender. Inventory: the KayKit packs and the fire VFX pack came from itch.io; the rest of the objects were vector art drawn in code (farm barn, sheep farm shed and sheep, hop garden, garden, flower bed, statue, grazing cows, ducks, boats) or another building recoloured (Merchant's House, Glassworks, Jeweller, Printing House). All of those are now 17 models built by `scripts/blender/edenbridge_models.py`, baked into sprites by the existing baker, and drawn in the game, with the old art as the fallback until they load (section 5, "Blender models"). Why a script rather than hand-modelling in the open Blender: the models can be rebuilt and changed by anyone in seconds, and the script is reviewable in git. No KayKit sprite changed in the rebake. Left as code on purpose: roads, terrain, carts, smoke, weather and other effects. The Pixabay music is audio, which Blender does not make. Service worker cache bumped to `edenbridge-v2`.

- **Notice cards can be hidden** (owner, on a phone: the cards covered the town with no way to dismiss them). One tap folds them to a pill; it is remembered between visits.

- **2026-12-21: the phone interface is minimal** (owner: "the UI has to be absolutely minimal on mobile to be able to see the gameplay ... incredibly organized"). At 375×812 the top bar was 138 px, the build tray 136 px, with cards between them. Now a 28 px strip of stores and a 48 px row of five tabs (Build, Orders, Notices, Town, More) are all that stays on screen; everything else is a sheet, one at a time, at most half the screen high, closed by its tab, its ✕ or a tap on the map. The + / − buttons moved into More, because pinch does the job. The desktop layout did not change, except that Explore land has its own icon.

- **Only one tab plays a town at a time.** A second tab pauses instead of overwriting the save (section 5, `onetab.ts`). Covers the challenge town too, and a late cloud answer is ignored in a paused tab.

- **2026-12-21 — no more drawn objects, and a smooth world map.** The owner sent a screenshot of a drawn snowman and the old drawn garden, and one of stair-stepped borders on the world map. All vector stand-ins are gone (`box`, `gable`, `pyramid` and friends removed from draw.ts); see "Blender props" and "World map blending" in section 5. 157 sprites baked, 79 of them new; no existing picture changed.

- **2026-12-22 — smooth town ground.** First of six additions the owner approved together (then: buildings that change with level, a harbour, stables, a tavern, orchards and beehives). Banks, beaches, woods, rock, roads, fog, marsh and flood pools no longer have square edges.

- **2026-12-22 — buildings change with their level.** 48 Blender models: a second storey, dormers, a clock tower and so on at level 4; stone floors, turrets and towers at level 8. Tiered buildings grow 1.2% a level between models and fly only the gold pennant at level 10; one-model buildings keep the old pennants.

- **Orchards and beehives** (2026-12-22): Fruit Orchard and Bee Garden (Town Hall 3, Food group), fruit and honey as treats, orders, caravan prices, bees (Blender sprites since 2026-12-23, wings.ts), four baked orchard seasons. Art for the stables, tavern and harbour is baked too but not used yet.

- **Stables, horses and the midsummer race** (2026-12-22): Stables (Town Hall 4, Production group), horse-drawn carts, riders on the roads, horses grazing, race preparations, a replay in the panel and the field on the town's roads for 5 minutes after. New panels for places live in `components/places.tsx`; add one through `PLACES` in ui.tsx.

- **Tavern and travelling heroes** (2026-12-22): Tavern (Town Hall 4, Food group) turns ale into coins and +2 mood; five heroes for hire for one or three real days (knight, mage, ranger, barbarian, rogue), with room for 1, 2 or 3 at tavern levels 1, 4 and 8. They walk the town with a gold ring at their feet.

- **Harbour and ships** (2026-12-22): Harbour (Town Hall 5, one per town, Production group). A ship sails down the river, moors at the quay and sells two rare goods and a curiosity, wants a large order (each line pays when loaded, with a bonus for all of it), and may bring settlers. This finishes the owner's six: smooth ground, tiered buildings, harbour, stables, tavern, orchards.

- **Desktop interface** (2026-12-22, owner: the top panel got more crowded with every good, and things were not intuitive): one-row top bar with chosen goods, a Stores panel, labelled side buttons in place of a menu hidden behind the town's name, a picture on every build card with its details on hover, a build bar that can be hidden, and modelled goods icons in place of coloured dots. Also fixed: the southern wine gave four hours of festival where its text says two.

- **World map symbols** (2026-12-22, owner: the overworld map symbols need to be better and match the look of the other assets): the triangles, circles and little rectangles are gone. 29 new sprites; caravans are horse-drawn wagons that follow the bend of their road.

- **Six additions** (2026-12-22, owner: build them all): the living map, lost places, outposts, shipyard and sea trade, museum, pets and wildlife. Every new object is a Blender model; only mist, clouds, rain, snow and light are painted. On a phone the map's header fits one line and its footer is one sentence.

- **2026-12-23 — a bigger tech tree** (owner: "can we add more tech to research?"): 33 new studies, 47 in all, in four branches up to Town Hall 10. Costs from tier 6 need books, glass or tools, to give those goods a use. The University building allows a second study and makes each 4% faster a level. The panel shows one branch at a time, as a ladder of Town Hall levels.

- **2026-12-23 — festivals you plan**: 4 foods, 4 kinds of music and 4 games, one of each liked best in each season. The plain choice costs and gives what the old one-button festival did, except for the season's +3 a part. Twelve stall models in `edenbridge_life.py`. The server command `holdFestival` now takes the three choices.

- **2026-12-23 — the river at work**: bridges you drag across the water, watermills (+15% to five kinds of workshop within 4 tiles, +1.5% a level) and barge landings (+10% to raw goods within 5 tiles, +2% a level, two landings needed). Models in `edenbridge_life.py`; the wheel is its own sprite in 6 frames so it can hang on either side.

- **Townspeople you can follow**: tap a figure for a card (name, age, home, job, a thought that fits what is going on) and the camera goes with them; dragging the map or the button stops it. People are asked before buildings on a tap, unless a building hides them.

- **A rival lord**: Lord Varrick of Ravenhold comes once the Town Hall is level 4 with 40 residents. His envoy wants tribute; a spy slows all work by 5% until you pick them out of the crowd (or pay for a search); then his army camps in sight of the town and you ready the larders, the streets and your friends before the fight. Losing costs up to a quarter of stored goods, never coins or buildings, and he returns weaker; winning gives one of two lasting perks.

- **Balance pass.** Measured first, then changed: upper-level costs (hall 10 wanted 46,181 stone against a store of 6,300; now 17,805), hall stone 300 → 250, warehouses 800 → 1,000, order premium 1.4–1.9 → 1.2–1.6, reputation bonus 2% up to +100% → 1% up to +50%, and more out of the smithy (10 → 14 tools), glassworks (15 → 19), jeweller (2 → 3) and printing house (8 → 11).

- **An army, against computer foes only** (the owner's choice: "Army, computer foes"; no attacks on other players). Barracks (Town Hall 3) train spearmen and, with working stables, riders; the Archery Range (Town Hall 4) trains archers. Spears beat riders, riders beat archers, archers beat spears; Hold beats Charge, Charge beats Flank, Flank beats Hold. March on camps, set standing orders for raids and the siege, and watch the battle. Most of the fallen are wounded and come back; buildings are never destroyed.

- **Army, second stage: lost places and caravans.** Every lost place is held by a band (about 40, 95 and 200 strong by ring). Explorers can still slip past as before; the army can clear it, before or after them, for a hoard of 10 coins a bandit, plus the place's own goods and relic if nobody has been there. Where explorers have been, the band's plan is known. On roads with robbers a caravan can go unguarded, with hired guards, or with soldiers, who go looking for robbers and find them half the time: a win pays 5 coins a robber and 1 reputation, a loss costs half the takings. The map shows the band's tents, the army's march, the escort, and the town's banner over a cleared place (`map_band`, `map_won`, both Blender models). One `Planner` (army.tsx) serves camps, places and caravans.

- **Birds, gulls, bees and fireflies as Blender models** instead of lines and dots drawn in code (owner's rule: objects are assets, code draws only ground and effects).

- **Cows, sheep and horses no longer slide through buildings** (owner's report, with a picture of hay bales drawn over a cow). They went round the farm on a ring with one still picture and no check for what was in the way; now they walk with moving legs on tiles of their own. Everybody else beside a building of 2x2 or more was drawn under it too, for the same reason: fixed for all. Shop workers pick a way to deliver that no building or water blocks.

- **Workers walk round things.** Woodcutters and quarrymen used to walk in a straight line, through houses and over the river. Now they go round, and leave alone anything they cannot reach.

- **Livestock and dairy**: new building `dairy` (3 by 3, Town Hall 3) and one new good, `cheese` (a treat, like fruit and honey). Cows and sheep are counted, bought, sold, born in spring, fed grain in winter, and taken by wolves. The panel is `src/components/herds.tsx`. Herds on the grass and in the pens follow the counts; calves and lambs show for two seasons. The sheep inside a sheep farm no longer slide: they are the grazing models, standing. The Blender models for the four features still to come (watch house, theatre, siege workshop, stronger walls, colony map symbols) are baked and in `public/sprites` already.

- **Thieves and a night watch**: new building `watchhouse` (2 by 2, Town Hall 3, Defence). Most thieves who try inside its reach are caught and fined; watched homes are a little happier. Watchmen walk their rounds (`src/render/patrol.ts`), one by day and up to three after dark with lanterns; a thief who got away runs for the edge of town for 45 seconds, a caught one stands under guard for 10 minutes.

- **A theatre and travelling players**: new building `theatre` (3 by 3, Town Hall 5, one only). Six plays of the town's own, each with a season it suits; seen again within the year they are worth half. In about 3 seasons of 5 a company stops for 80 minutes with a play that gives 9 mood. Players move about the stage, the benches fill to match the audience, and the stage is lit at night.

- **2026-12-24 — siege weapons and stronger walls.** Siege Workshop (Town Hall 6, 3×3, 4 workers, one per town, room for 3 engines and more with level) builds catapults and ballistas one at a time. Walls and gates go from stone wall to battlements (Town Hall 5) to fortress wall (Town Hall 8), a grade at a time from any wall's panel. Ballistas and catapults are Blender models (`edenbridge_trades.py`: `engine_ballista`, `engine_catapult`). The server's command list also gained the livestock, theatre, gate, engine and wall commands; `marchOnCamp` and `marchOnPlace` there now take a catapult count last.

- **2026-12-24 — a second settlement on the world map.** From Town Hall 6 an empty valley can be settled, named and given a trade (farms, weavers, glass, smiths, bees). It is fed with bread from home, grows from camp to village to town (`map_colony_1..3`), and sends its goods and coins home by wagon. The advisor speaks up when its bread runs low.

- **2026-12-24 — balance check.** The owner asked for it before the next six ideas. 21 days × 6 towns showed 129,000 to 305,000 unspent coins and Town Halls waiting up to a week for stone or tools. Added the builders' merchant, quarry 45 → 55, the second settlement's loads and tax doubled (it took 5–6 days to pay back), and two steward tips about what the next Town Hall waits for. The bot now buys materials, builds wonders and luxuries. Numbers in docs/BALANCE.md.

- **2026-12-24 — paved streets.** First of the six ideas the owner picked with "Balance, then all six". Coins and stone now have a use all through the game.

- **2026-12-24 — aqueduct and bathhouse** (second of the six).

- **Look inside buildings**: six furnished rooms with the people who are really there; tap one to hear who they are.

- **Weddings (2026-12-24):** a chapel (three Blender models, limit one, Town Hall 3) brings invitations: weddings to give a feast or a gift for, babies to name, favours, and an eldest child choosing a trade at 10 years. Keeping the family trade makes that trade 3% better for good (up to 4 times). Weddings show in the churchyard under a flowered arch, and inside the chapel, which can be looked into. The families are listed in the chapel's panel; invitations arrive among the notices.
- The "Look inside" button moved out of the output block of the building panel, so buildings that make nothing (the chapel, the school) show it too.

- **Hunting lodge and wild animals (2026-12-24):** deer and boar breed in the woods and are hunted under one of four orders (spare, fair share, all they can, hunt the wolves). A kind hunted to under three is gone until a few wander in. With under 75% of the forest standing, or the woods hunted empty, wolves gather and take sheep and cows until the hunters are sent after them. The animals seen on the map follow the numbers. New Blender models: the lodge in three sizes, a boar and a wolf.

- **Trouble at the settlement (2026-12-24):** every 8 to 14 hours something happens there: a request for help, an argument about taxes, or bandits with five hours' warning. Taxes can be light, fair or heavy, and a cross settlement keeps back a fifth, or more than half, of what it makes. Soldiers can be posted as a guard and called home; without them a grown settlement is plundered. Notices, the advisor, the map (tents and a banner) and the battle replay all know about it. A notice opens the map on the settlement.

- **2026-12-24 — lodge, chapel and settlement balanced in simulated play.** Settlement bandits: bands 30/70/130 (were 60/140/260), militia 20% of the people (was 12%), at least a day's peace after the founding and between bands (`VALE_CALM_MS`), and a lost fight takes 35% of the larder and 10% of the people (was half and 15%). Taxes: light 0.75 of the coins (was half), heavy -3 mood a wagon (was -5). Family favours come about half as often (35%, was 60%). Lodge makes 28 fish and 20 coins an hour (was 26 and 14).

- **The river barge**, the idea taken from Township: a timetable, three crates, building materials home, and keystones. Five Blender models (`packet_0..3`, `packet_home` in `scripts/props/edenbridge_life.py`).

- **Clear quests and endless jobs.** The owner could not tell what “Build a bridge to a neighbouring town” wanted. It now says: build a Trading Post, then press “Build the bridge” in the Trade panel. The other story steps and the townsfolk’s requests got the same treatment. The steward’s jobs fill the gap after the 13 guided goals and three story chapters. Standing rule from the owner: there should always be something for the player to do.

- **Build all five (2026-12-24):** six story chapters for Town Hall 5 to 10; favours (three at a time, friends for good after three); four seasonal baskets of four things to pick up on the map; an animal park for six kinds met on expeditions; cathedral, palace and lighthouse, each in four stages of 6, 10, 14 and 18 hours that need no builders. 52 new Blender models (`scripts/props/ages.sh`). Goals with a `near` home mark a spot beside it.

- **The late game, played (2026-12-25):** land now gets dearer gently after the sixth plot (the thirtieth costs about 125,000 coins, not 28 million). `suggestSpot` no longer picks undrained marsh. `checkPlacement` no longer calls `analyze()`, which made looking for a spot 3 to 4 times faster.

- **A settlement to go to**: choose the coast or the mountains, then build it tile by tile. Six or seven kinds of building each (four shared), three levels, a path to the meeting house, better spots, one crew (two at town size). They add people, bread, mood, fighters and goods to the wagon that already came home every three hours; no new goods. Models in `scripts/props/edenbridge_holding.py` (`bash scripts/props/holding.sh`, then `npm run bake` with `?only=v`).

- **Buildings can no longer be cut off by trees and rock**: roads go through both, and a cut-off building's panel has "Lay a road to town" with its price. When marsh, water or land not owned shuts it in, the panel says so and what to do.
- **Three hands-on games**: cast a line at the fishery, five arrows at the range, steer a barge down the river. From the building's panel, or Menu > Games. Ten new props modelled in Blender (`scripts/props/edenbridge_games.py`).

- **Three scenarios** in the menu: the drowned valley (110 min), the long siege (75 min) and a winter without fields (150 min), up to three stars each. The drowned valley is a new kind of land (`island: "drowned"`).

- **Pets**: two more coats (grey cat, cream dog, `scripts/props/edenbridge_wilds.py`), up to ten in a town, and a tap on one gives its name and its home.
- **Photo mode** (it existed already) has a choice of season, hides the marks on the map as well as the panels, and has a bar that fits a phone.

- **The first hour rewritten.** Twenty goals instead of thirteen, each naming the button to press; the Town Hall goal says what is still short and for how long.

- **A mine to explore.** From Town Hall 3 with a quarry: pick who leads, read three tunnels at each fork, dig, rescue miners, climb down, and turn back before the lamps run out. Nine rooms, five creatures and a chest, all modelled in Blender. Three full trips a day. It is in the menu, on the quarry and the iron mine, and among the steward's jobs.

- **The town dressed to taste.** Roofs in ten colours, three kinds of banner and five doorsteps, for one building, its street or every building of a kind; three more statues and three more fountains; a new Ornament with ten forms, one that changes with the season and three won in the scenarios. 27 new models. It costs coins and gives no more than 2 beauty.

- **Town plans.** From Town Hall 2 the build bar has a switch, Now or Plan. Planned streets stand on the map see-through, the card in Notices shows the whole cost and what is still missing, and the builders raise them in order as goods and builders come free, also while the game is closed.

- **Three more scenarios and a town of the day.** The great fire (sparks on the wind, half-dry wells), the plague year (carts that bring fever; herbalists and clean water) and the race with Highmoor (a clerk counts heads five times, and whoever is ahead gets a purse). The town of the day lasts 15 minutes, with one of four goals and one of four twists, the same for everybody that day, and counts days in a row. Each has an ornament to win, modelled in Blender (`won_bell`, `won_herbs`, `won_cup`, `won_glass`).
- The steward no longer suggests a spot that no road can reach. Undo no longer carries over from one town to another.
- The drowned valley's second star asks for 75 people, not 80.

- **Notices tidied**: ranked, three open, the rest folded to a line; the badge counts only what wants an answer (a big town went from 37 to 8).
- **Faster start**: about 680 picture requests and 10 MB became 15 requests and 3.7 MB; pictures of rooms, indoor figures and roof snow come only when wanted.
- `docs/SERVER_SETUP.md`: Clerk's live keys need an own domain; use development keys on `vercel.app`.

- **The daily result can be shared**: score, stars, a square for every 3 minutes of the run (`ScenarioRun.marks`), days in a row and a link. Kept in `edenbridge.today` so it can be sent later from the list.

- **Shape the land**: plant trees, clear trees and rock, dig ponds and canals, fill dug water in. Paid when marked, done in 20 to 75 seconds a square, also while away; work not begun can be called off and is paid back. Farms, fisheries, quarries and woodcutters count the new ground.

- **Street designs**: drag a box round a street to copy it, name it, turn it, draw it elsewhere as a plan, or send it as a link. Two to begin with. Town menu, from Town Hall 2.

- **Make your own scenario**: land, season, length, starting town, stores, one trouble (floods, bandits, sparks, fever carts) with how often and how bad, what is not allowed, and three stars. Play it, change it, send it as a link.

- **Something goes missing each season**: look round the rooms for clues, talk to five named people, compare them in the notebook and say who it was. Every step names the building or person and has a button that goes there. Two wrong names and the trail is cold.


- **Workers left behind by a fire**: a burned building lost a level (and its jobs) but kept its workers, and `assignWorkers` then refused every lower number above the job count ("Only 4 jobs here"). `trimCrew` now sends the extra people home after a fire, `migrate` puts old saves right, and taking people off always works.

- **A bug hunt**: over 150 towns played at random by the test player found no new fault after the woodcutter one. With that bug put back, it is found within a few steps.
- **Welcome back says what went wrong**: fires, strikes, floods, burned levels, thefts, raids, lost mood and sickness, worst first, each with Show me.

- **Fight fires yourself**: a notice and a button in the burning building call out a bucket chain, a one-thumb game of handing buckets on in time. What burns anyway is repaired for less. New Blender models: buckets, a dug hole, and four new breeds of cat and dog for the pets to come.

- **Town pets**: a stray cat or dog turns up, you feed it, name it and choose who takes it in. It goes about with its family and digs something up each season. Tap one with a bubble over it to see what it wants.

- **A town newspaper** at the end of each season: what happened, the most important first, with a picture, small notices and a head count. It can be sent to a friend as a link. Old ones are in the Chronicle under Gazette.

- **More mysteries**: from Town Hall 4 somebody may lie to you, and from 5 two may have done it together. A black and white feather lies beside everything found, and the third leads to the Magpie: catch them, then let them off or fine them.

- **Accounts made ready to switch on** (the owner chose Neon and Clerk over AWS, 2026-12-25). The proxy runs on `/api/` only; one cloud save at a time; six missing town commands added to the server's list.

- **Accounts switched on, 2026-12-25.** The owner made the Neon database and the Clerk app and put the keys in Vercel; the live site was redeployed with them. Clerk runs on test keys (a `vercel.app` address cannot use live ones). Sign-in: email and password, or Discord, Facebook or Google.

- **Tapping a badge explains it** (the owner asked what the tree, the wolf and the house were, and nothing in the game said). A special place says what it does, whether a building there has the bonus, and offers only what fits, with the gold mark on a spot that gets it (`suggestSpot` takes a plot). Wolves and visitors open their card. New command `searchRuin`.

- **New interface style** across every panel, button, bar, notice and dialog, on desktop and phone. Sizes and layout did not change; the phone bars have no corner ornaments, to stay minimal.


- The quest log, steward levels, bounty board, trophy hall, rival's challenge, and gold line icons for the menu, the phone's More sheet and the build tabs. "Show me" now also moves the map to a building that is already there. A building with five prices keeps its name on its card in the build bar.

- The notices have gold line icons like the menus, 46 newly drawn. Their buttons lost the emoji too ("Show me", "Bucket chain").

- **Real multiplayer, tested with two players.** Guilds, projects, guild wars, gifts, visits, the market, auctions and relief were each played through by two signed-in test towns. Added: guild phrases, requests for goods, guest fairs, and a visit to the friend's real town. "Lend a hand" from the world map did nothing before; it does now.
- **Guest fairs**: announce one, friends send a stall, both towns earn. Stalls, post and district signs are Blender models (`scripts/props/edenbridge_fairs.py`, `fairs.sh`).
- **Steward's chores, town districts, villagers with a day of their own**, and the last colour emoji in the panels replaced with the menus' icons.
- **Large towns run lighter**: the once-a-second update of a 220-building, 985-person town went from 17.7 to 7.4 ms (town health counted once, analysis only when needed). Results are the same to the last digit: old and new code compared step by step on five saves over 4 to 12 days.

**A new icon (2026-12-25)**
- The app and browser-tab icons are now an emblem modelled in Blender: a stone arch bridge with a red-roofed gate tower, on the menus' black and gold. The tab icon had still been the Next.js default. `bash scripts/props/icon.sh` renders it twice (whole, and a bolder cut for small sizes) and `scripts/icons.mjs` cuts `icon-192`, `icon-512`, `icon-maskable-512`, `apple-icon` and `src/app/favicon.ico` (16, 32, 48).

**Invites that lead somewhere (2026-12-25 list, item 1)**
- A link opens a welcome page, then a new town; a card introduces the host, with buttons to visit them and join their guild. Gifts: 300 coins, 150 wood and 100 stone on signing in; 600 coins, planks and bread at Town Hall 2; the host gets 500 coins for each level of their hall and 2 reputation, once, at the same moment. A town already at Town Hall 2 is introduced without gifts.
- Before this, a host was paid only if they had themselves come by an invite, and as soon as the friend signed in.
- Shared links show a picture (`public/share.jpg`, a real town in photo mode with the name on it).

**Guild wonders (2026-12-25 list, item 2)**
- A guild raises the Golden Bazaar (orders, ships and caravans pay 8% more), the Lantern Oak (+5 mood) or the Titan Forge (+5% output), one at a time, in four stages. Each stage wants three goods; then the masons take 12, 16, 20 and 24 hours. Friends > Guild > Wonder. It stands beside the guild hall on the world map and shows its stages; tapping one's own opens that page.
- Gifts count for the guild war. When it is finished each giver gets 10 reputation and a tenth of what they gave in coins.
- Named apart from the great works (cathedral, palace, lighthouse), which are each town's own.

**Alerts when the game is closed (2026-12-25 list, item 3)**
- Settings > Notifications: a switch for this device, six kinds to choose from (danger, work finished, coming home, visitors, fairs, friends), quiet hours from 10 pm to 8 am by the device's own clock (on at first), and a test button. At most 6 a day from the town, 45 minutes apart. Signed-in players only.
- Fairs: ten minutes before one's own fair or one with a stall of ours, and when it ends. Friends: when a player's caravan arrives.
- A tap on any notification now brings the open game forward or opens it.

**Everything saved to the account (2026-12-25 list, item 4)**
- Stars, prizes, the run of days, the week's best time and made scenarios follow the player to any device they sign in on. Signing in with another account on the same browser does not mix the two.

**Homes that grow (2026-12-25 list, item 5)**
- Cottages, townhouses and merchants' houses grow finer without orders or cost when their street has water, greenery, a shop, cobbles, clean air, something to look at and somewhere to go. The home's panel lists what is missing, each with a button that goes there; the build card says how many homes would gain. A job (“See homes grow finer”) and two achievements.

- **The river journey** (the last of "Invites, then all"): send the old boat upriver, choose what to do at each of four places, and bring home one of twelve marvels to stand in town. New: Menu > River boat, a notice when the boat waits, phone alerts (group "trips"), two honours, and 23 Blender models. The bot sails too (skip it with `"boat"`).

- **Test alert repairs a dead address:** when the push service answers 404/410, the settings page makes a new subscription, keeps the choices and sends once more. Turning alerts on always makes a new subscription.

- **The test alert says where it got to:** public/sw.js posts `{ alerted: tag }` to open pages once a push has been handed to the system. The settings page waits 20 seconds for it, then says either that it reached the browser (and where this device hides notifications) or that it has not arrived.

- **Ready for real players:** "Tell us" in the menu, anonymous step counts, fault reports and the maker's desk at /desk. Three new tables (tallies, notes, faults), self-made.

- **Weekend contests**: boat race, archery match and cook-off in turn, three tries a round, a bracket, and a cup (Blender model) that can stand in town as an ornament. The cook-off is a new hands-on game (the tavern's), with eleven modelled things on the bench.

- **Short waits in the tutorial** (owner's request): until the first goals are done, and while the Town Hall is at level 1 or 2, new buildings and second levels take 5 seconds at most (`LESSON_SECONDS` in `commands.ts`). Weekly challenges and level 3 up keep their times.

- **Calendar** (Menu): four real-date feasts with stories, 12 town decorations and 4 keepsakes, all Blender models (`scripts/props/feasts.sh`), and the honour All the Year Round.

- **Build together** (Friends, Towns, Island; also Menu and the world map): find an island, ask a friend, seven buildings of its own, each town has a boat that fills with all of it over 12 hours, +10% beside each of the friend's buildings (up to three), room for 6, 10 and 14 buildings as 8 and 24 boats sail. From Town Hall 3, signed in. Tables `isles`, `isle_folk`. Nine Blender models (`scripts/props/isle.sh`).


- **Different lands to start in.** River valley, sea coast, mountain valley, deep forest and marsh, each with its own ground, trees, landmark, strengths, troubles and events. 'Start a new city' is now 'Your towns': founding another keeps the old one, and the player can go back and forth. Reaching Town Hall 5 in a land teaches something all their towns gain by, which is the reason for a second town. The older four islands stay as they were for saves, the weekly challenge and the maker.

- **Walk your streets.** From the menu, or 'Walk with them' on a person's card (it replaces 'Follow them'): close up along with one of the townsfolk, with one bar at the foot of the screen. Passers-by are overhead saying what really moves the town's mood, and people stop you for favours worth 40 coins a Town Hall level and 1 mood, with reputation for every fifth. An accepted favour is also a notice card, with a button that shows where. The six lost things are Blender models (`scripts/props/walk.sh`).

**Speed-ups for building and research.** Asked for by the owner: nothing shortened a wait already running, and late studies take 7 hours. Buttons sit under the timer itself (building card, Research) and all of it is on Menu, Power-ups. Earned only by playing: small from Things to do, street favours and gold scores in the games; silver from every fifth order and neighbours' requests; gold and a horn from each Town Hall level; one of the five with each daily gift. Not sold for coins, on purpose. Not usable on the school's courses, the settlement or the shared island. `docs/SERVER_SETUP.md` now has the steps for opening sign-ups to everybody.

**Ask a neighbour town for goods.** The owner asked whether goods could be requested from other cities. Players' requests existed (Friends, Help) but need somebody to answer, and were hard to find. Now the three game-run towns send a cart, from Town Hall 2, no Trading Post needed. "Short of stone and planks: Ask for some" appears on the building card, the next level and ready studies, and leads to a page with the good picked; signed-in players can pass the same request on to other players. Also on the Trade page. Off in scenarios.

**Town ledger** (Menu, or the People chip): every building by kind with level, workers and what is wrong, a button that fills all empty jobs, and Raise buttons for one building or a whole kind. **Upgrade list:** what cannot start now waits its turn and starts by itself, also while the player is away; a building's card offers it when the Upgrade button is blocked.

- **Treasure maps.** Torn pieces from expeditions, the old mine and fishing join into a map of a real spot on the town's own land; dig there for one of eight treasures (all eight: +3 mood for good), coins and a speed-up. The older 'scraps of an old map' that lead to a lost ruin are now called carved stones, so the two are not mixed up. Models: `scripts/props/edenbridge_treasure.py`.

- **The town bank**, **a pottery** and **a vineyard**: three new buildings, each with three Blender models (`scripts/props/edenbridge_guilds.py`). Borrow and pay back over four days, or save for up to a week; plates raise taxes near the pottery; wine makes festivals longer.

- **Letters from residents**: six people who left write home, and the answers decide whether they come back with a skill (+4% to three kinds of workplace), send coins and a silver hourglass, or stay a friend (+1 mood). The balance robot now answers letters, uses the bank and builds the three new buildings.

- **A loading screen** with progress and a tip, up from the first moment until the town can be drawn whole. It replaces the golden dot reveal, which ran over half-loaded towns. After 8 seconds it offers `Go in now`; if nothing arrives for 20 seconds it opens by itself.

- **Villagers' wishes:** a small thought cloud over somebody's head opens their card with a wish: a seat by the water, a shorter walk to work, no mud at the door, a bell or music within hearing, something pretty halfway, another room, no smoke. Promises sit in the Quests until kept.


- **The lantern market:** set out three goods, name a price for each, and watch people buy or say it is too dear, over four bells. People talk of three goods each evening and pay more for them. Fifteen happy customers lift the town's mood. Three evenings a day.

- **Living farmland:** crops grow from sprouts to harvest on every farm. From Town Hall 3 a farm's panel says what is sown and what follows it, up to three crops in turn: wheat tires the soil, beans and clover mend it, the same crop again wears it out. Crows come as a crop ripens, and a scarecrow or a farm dog keeps them off. Ripe fields can be brought in by hand, from the wheat sign over the farm or all at once from the notice.

- **Furnish the Great Hall:** 25 pieces of furniture (Blender models, `scripts/props/edenbridge_hall.py`), bought once for coins and goods, then dragged, turned and put away as often as you like, with the town's trophies among them. Different things on show lift the mood (up to +4). Once a season somebody comes to see the hall, hoping for something in particular: three pieces to their taste pay more and add reputation. Other players who visit the town can look in.

- Games day: a notice in spring and winter, a menu entry, a panel to pick and practise, three events played by hand or left to the team, a purse, a small power-up and +4 mood for a season. Rivals get better while the town keeps winning. 13 Blender models (`scripts/props/edenbridge_gamesday.py`).

- **Underground**: from Town Hall 4 the town digs cellars in a cutaway view (deeper at 5, 6 and 8). Dug places become larders, cool stores, mushroom beds, or stairs to a workplace. Five old rooms are hidden by the seed; the wall beside one sounds hollow. 21 Blender models (`scripts/props/edenbridge_under.py`, `bash scripts/props/under.sh`). Last of the six ideas.

- **The saleroom: things for a rich town to buy.** Twelve rarities (new Blender models, `scripts/props/edenbridge_rarities.py`), one of each, dearer with every one owned (about 111,000 coins for the set at Town Hall 10); then a painter, whose portraits give reputation. Two smaller lots each season: goods or power-ups. A plain bid goes up one step; a jump goes up four and lowers the other limits by 8%. Each rarity standing in the town is +0.5 mood. Placing a won or found piece now shows its own name and picture, and stops after one.


- **No more "Tomorrow" (2026-12-28):** the owner had a kept promise whose button said "Tomorrow" from one evening until well into the next day. The daily limit on wishes is gone, and every other daily limit now says how long is left ("in 9h 25m").

- **Today page**: first tab of the quest log (`components/today.tsx`), a menu entry and one notice. Lists everything that starts afresh each day, what is left, and a button to each. The day now turns at the player's own midnight.


- **The mayor's court**: from Town Hall 3, three quarrels a day between your own villagers. Eight matters, each with a Blender model on the court table. Right verdicts pay a fee and up to +4 lasting mood; five running earn a silver hourglass. Both villagers remember, and say so on their cards.
- **Dice at the tavern**: from Town Hall 3 with a tavern. Three games a day for money, then as many as you like for nothing. The six regulars are your own villagers.

- **The night sky**: with a Star Observatory, each clear night (6 of every 24 minutes) shows four of the season's figures. Sixteen in all in the star book; three paid charts a day. A season's four bring a gold hourglass and +1 mood for good; all sixteen bring the stargazer, a bronze ornament that cannot be bought. The observatory's level is the number of hints.

- **The town band**: a Bandstand (Town Hall 4, one per town), six instruments to buy, three villagers a day who would like to play, six tunes (four learnt by giving concerts). One concert a day: three listeners each want something of who plays when; it pays coins and up to +4 mood for two hours, and players get better every five concerts. While it lasts the band stands on the green by day and is heard now and then.

- **Winter on the ice.** A sledge run steered by thumb or arrow keys and figures skated on the frozen river, each with prizes three times a day in winter, and skaters on the town's river. The sledge with its rider (five headings and a spill), flags, ramp, finish arch, ice lanterns and warning sign were modelled in Blender: `scripts/props/edenbridge_ice.py`, `ice.sh`.
- The river and lakes used to stay open, rippling water under a pale wash all winter; now there is ice on them. On the phone the menu had two buttons both called "Games": they are "Matches" (games day) and "Play".

- **Tidy menu**: 41 entries in one list became tabs, favourites and a Things to do page; dice, court, cellars, lantern market, saleroom and river boat open from their building.

A hands-on game for every season (kite flying in spring, the river race in summer, apple picking in autumn, to go with winter's three) and a sheepdog trial at any time.

A hedge maze to build (Town Hall 5): a new one to walk every day, your own to draw, and other players' to get lost in, with a board of best times and coins from every visitor. The sheepdog can now be led with all four arrow keys. Hints no longer lie over a friend's town.

Dice against other players, at the tavern or from Friends: ask a town or leave a chair for anybody, say something when it is your turn, choose what to do with your hands as you say it, and win coins.

A clock tower (Town Hall 4): fit its wheels together until the hand goes round. Three works set it going, it then shows the town's own time, strikes, and gives +3 mood, with one repair a day for coins. In the day's list and on the tower's own card; no new menu entry.


A prize from a game of dice and the maze's box can be claimed 30 times a day at most, far above what an honest day brings.


The map is 72 x 72 squares instead of 48 x 48, because one of each of the 90 kinds of building needs 454 squares before any roads and a new town owns only about 240 to 465 of open grass. Six plots a Town Hall level may be bought instead of three, and land is cheaper. When nothing fits, the build bar says so and offers land. Pets that have found something each sit in a place of their own (`seats` in render/pets.ts), in plain view where they can, with the bubble over whatever stands in front; a tap opens that pet's find.

## 7. Traps already paid for
- **The live Blender connection (blender-mcp) hung partway through a long script.** One `execute_blender_code` call that built and exported all models stopped answering after two exports; Blender sat idle (0 CPU, "responding") but the add-on took no more commands, even `print`. Run the model script headless instead (`blender --background --factory-startup --python ...`, section 4): it does all 17 in ~7 s and never touches the owner's open Blender or its file. The owner asked for their .blend to be saved before big changes; it was saved first, to `.assets/blender/edenbridge_assets.blend`, and the headless runs never open it. If the add-on is needed again, press Connect in Blender's MCP sidebar tab.
- **The dev server will not run the page from `127.0.0.1:3000`** (it stays on the title; only `localhost` is an allowed dev origin). To test with an empty save without touching the owner's town, build and serve a second origin instead: `npm run build` then `npx next start -p 3005` and use `http://localhost:3005` (its localStorage is separate). Next 16 keeps dev output in `.next/dev`, so this runs alongside `next dev`.
- **Another session commits to `main` in this folder at the same time.** HEAD moved during this work. Before committing, check `git status`/`git diff` holds only your own changes, and commit only your files by name.
- **A new resource breaks old saves silently.** `res.fish` was `undefined` in saves from before fish, and `undefined - x` is `NaN`, which then spreads into every total. Any new resource needs `s.resources[r] ??= 0` (done for every resource in `advance` and `migrate`).
- **Clerk without keys makes its own.** In development, @clerk/nextjs "keyless" mode creates temporary keys and an unclaimed app. That is an account nobody asked for, so `NEXT_PUBLIC_CLERK_KEYLESS_DISABLED=1` is set in next.config.ts, and the provider, proxy and hooks mount only with real keys. Do not run `npx clerk init` for the same reason.
- **Clerk Core 3 (@clerk/nextjs 7) removed `<SignedIn>`/`<SignedOut>`**; rendering them throws. Use `<Show when="signed-in">` or `useAuth()`. In Next 16, middleware is `src/proxy.ts`.
- **Vitest has no `@/` path alias** (there is no vitest config): a test importing `@/game` fails with "Cannot find package". `src/game` and `src/server` use relative imports; Next resolves `@/` fine in app code.
- **Riverside buildings flood.** A test that measures a fishery's spring catch saw half of it, because the flood stopped the fishery for 30 minutes. Measure spring by the multiplier, or with a levee.

- **Downloading through Chrome lands files in whatever folder its last Save dialog used**, which here was the project root, under a temporary `.tmp` name until the download is accepted. itch.io download links also expire after a few minutes. Check the project root for stray zips before committing.

- **GLTFLoader strips dots from node names**: KayKit's hand bone `handslot.r` is `handslotr` after loading. `getObjectByName("handslot.r")` returns undefined.
- **Rigged models must be cloned with `SkeletonUtils.clone`**, not `scene.clone()`, or the skin stays bound to the original skeleton and animations do nothing. The animation clips live in separate files (`Rig_Medium_*.glb`) and play on any character that shares the rig.
- **A building drawn as one object hides anything inside its footprint**: the farm sorts at its far corner, so farmers standing in the field were painted over. Figures inside a footprint must sort just after the building.
- **A forest tile can hold two trees.** Felling only the first left the worker apparently chopping a tree that never fell; a felled tile now drops both.
- **Chrome saved the Adventurers zip straight into the project root again** (and a late second copy of the Forest zip appeared there). Move zips into `.assets/` before `git add`.
- **React keys from two id spaces collide**: the orders board keyed empty slots by index and orders by order id, so slot 1 and order #1 clashed. Prefix keys by kind.
- **`setPointerCapture` throws for synthetic pointers** (a `PointerEvent` dispatched from a script is not an active pointer), so the handler stops before recording the finger. To script a pinch in tests, stub `Element.prototype.setPointerCapture` first. Real touches are unaffected.
- **Hot reload leaves the render loop on the old modules**: after editing `src/render/*`, `window.edenWorkers` points at the new, empty worker map while the running loop still draws with the old one. Reload the page before trusting the testing hooks.
- **To edit a save in the browser, stop the page saving first**: the game writes localStorage every second, so a hand-edited save is overwritten before the reload. Stub `Storage.prototype.setItem` in the page, write with the original, then reload.
- **`dx || 1` as a default direction is wrong whenever dx is legitimately 0**: it made every walker on a y-running road face 90° off. Default only when both components are 0.
- **`window.edenPhase` and other window overrides vanish on reload**, so a check after a reload runs at the real time of day. At night everything is tinted dark blue, which made the levee ring look missing and broke a colour-based pixel check. Set the override again after every reload.
- **A probe town with a herbalist and nothing else to work in strikes the herbalist**: the biggest crew goes on strike, and with only the herbalist employing anyone, that was it, so the first probe showed the herbalist doing nothing at all. Give probe and test towns a bigger workplace (the sickness tests use a quarry with every resident) so the strike lands elsewhere.
- **A fire decided at ignition ignores wells built later**: the first version fixed `doused` when a fire started, so a well built beside a burning cottage did nothing for its remaining 19 minutes. `resolveFires` now re-checks cover at every event.
- **Shell-quoted `node -e` scripts break on apostrophes** in the text being written (twice this session). Put scripts in a scratchpad file with a quoted heredoc (`<<'EOF'`).
- **A test can pass for the wrong reason**: the first "hearths before the sawmill" test passed whether or not the order mattered, because the woodcutter made more wood than the mill used. The test now asserts the shortage first (`netRates(...).wood + 4 < 0`). When a test is about an ordering or a limit, check that the limit is actually reached.
- **Next's dev overlay keeps errors from half-finished multi-file edits** (e.g. "Export stump doesn't exist") and labels them "from an earlier page load". Check the label before chasing them; reload to clear.

- **Drawing ~600 trees as vector shapes every frame** cost ~4,700 fills and ~670 gradients per frame. Trees and rocks are now pre-rendered sprites, and all tree shadows and shoreline foam are batched into a few paths (319 fills per frame).
- **`shade()` and friends must accept `rgb()` strings**, because `mix()` returns them. Before that fix, forest, rock and beach ground rendered black.
- **Screenshots of a hidden browser pane can show a stale frame** (the intro looked stuck). Force two `requestAnimationFrame`s before a screenshot.
- The vosu.ai guide pages return HTTP 403 to automated fetchers; they open fine in Chrome.

- **`create-next-app` refuses a folder named `Edenbridge`** (capital letters break npm naming). Scaffold into a lowercase subfolder and move the files up.
- **Vitest 5 and the scaffold's `@types/node@20` conflict** (peer dependency). Install `@types/node@^24` alongside it.
- **`Date.now()` in a `useState` initialiser is an error in Next 16** ("unstable value during prerender"). Initialise to `0` and set the clock in an effect.
- **Do not make placement depend on the hover state.** A tap on a touchscreen (or an automated click) has no preceding pointermove, so nothing was placed. The click handler now computes the ghost from the release point.
- **Road painting skipped tiles** when the pointer moved fast. The drag now walks a 4-connected path from the last painted tile.
- `next dev` rewrites `AGENTS.md`; commit it as is.
- No Python on this machine; use Node or shell for scripted edits.

- **Adding a resource touches every literal `Record<Resource, number>`.** TypeScript catches them (two in research.tsx were full literals of Infinity; they now use a `PLENTY` built from `RESOURCES`). Saves without the new goods are fine: `advance()` and `migrate()` set any missing resource to 0.

- **The fire pack's licence is not CC0.** It allows use and modification in a game (credit optional; credited in the README anyway) but forbids passing the files on by themselves, as standalone files or as reusable sheets. So only the small derived sheets are committed, never the pack, and nobody should copy `fx_*.png` out as an asset. The pack's raw zip is in `.assets/fire-vfx/` (git-ignored); rerun `node scripts/fire-sheets.mjs` after unzipping the Real Flame and Ground Flame Orange spritesheets there. **Chrome left the download as a `.tmp` in Downloads** (complete, 171,647,766 bytes, waiting on a prompt the browser tools cannot see); it was copied out and checked with `unzip -t`.

- **Honours are resolved inside `advance()`, before a command changes anything.** A command that can complete an achievement (like `claimDaily`) must call `resolveHonours(next, analyze(next), now)` itself, or the achievement waits until the next tick (and a test that checks it straight after fails).

- **`fmtTime` takes seconds, not milliseconds.** Pass `(endsAt - now) / 1000`. The raid card first showed "here in 165h" for a 10-minute wait.
- **Testing in the dev pane:** patching `Storage.prototype.setItem` and then calling `location.reload()` in the same script undoes the patch (the new page has a fresh prototype). Write the test copy first, reload, then patch in a separate call, or accept that the page saves the copy and restore it from `eden.backup` afterwards.

### Caravan test coins are not exact

`advance()` steps time in slices, so coins across a caravan's return differ from the takings by a few hundred-thousandths. Compare with `toBeCloseTo(x, 0)`. Also an achievement may be written to the chronicle after the caravan line, so look for the line with `some`, not `at(-1)`.

### Text on the canvas shrinks with zoom

The world transform scales everything, so a 12 px label is unreadable zoomed out. Scale the font by `1 / min(1, camera.zoom)`. And anything drawn in the ground pass is covered by trees and buildings later: draw labels after `objs` are drawn.

### Season tests and weather

Output now depends on the weather, so tests that compare rates between seasons must divide by `weatherMult(s, type, t)` (done in the seasons and fishery tests). To look at a given weather in the browser, shift a save copy's `seasonEpoch` by whole years (8 h) so the season stays the same and the slot changes; find the offset with a throwaway vitest that throws its result (console.log from vitest was not shown through the grep).

### Testing "Start a new city" in the browser deletes the save

It calls `localStorage.removeItem(SAVE_KEY)`, which the usual `setItem` patch does not stop. Patch `removeItem` too (`Storage.prototype._rm = ...removeItem; ...removeItem = function(){}`) and restore with `_set`/`_rm`.

### `git add -A` picks up files the owner drops into the repo

The owner put a Pixabay mp3 and its licence certificate in the repo root during a session, and a windmill commit took them in. The certificate (it names the owner's Pixabay account) was moved to `.assets/music/` (git-ignored), and on the owner's say-so it was scrubbed from history with `git filter-branch --index-filter` and a force-push to main (2026-12-21); commits from the windmill one onward have new hashes. Before committing, check `git status` for files you did not make.

### The save-pause patch must be applied after the reload has happened

`localStorage.setItem(backup); setTimeout(() => location.reload(), 50)` and then a second call that patches `Storage.prototype.setItem` can run before the reload, so the patch is wiped and the test writes to the real save. This happened once (the sawmill was left on Rush); the backup restored it. Patch only after waiting for the new page (check `!!Storage.prototype._set` is false first, then patch, then check it is true), and confirm `patched` before clicking anything.

### Editing the save for a browser check: patch first, then write, then reload

Writing a changed save with the normal `setItem` and reloading 50 ms later lost the change: the page saved its own state over it before the reload. Order that works: patch `setItem`/`removeItem` on the old page, write with `_set`, `location.reload()`; on the new page check `_set` is undefined, patch again, then test; restore with `_set` + `_rm` and reload.

Also: the daily-gift test assumed nothing else changes reputation over a simulated week. With dilemmas, unanswered choices can; the test now measures only the seventh claim's own change.

### Service worker caches

The service worker serves sprites and music cache-first. Sprites carry `?v=<hash>` from `manifest.json` since 2026-12-21, so a re-baked one reaches everybody by itself. Music and `/fx` do not: replacing one of those under the same name still needs `CACHE` in public/sw.js bumped.

### World map tile seams

Detail tiles showed hard lines: scenery near an edge was cut off (the neighbour never drew the overflow), and drawing a scaled canvas with smoothing blends its edge pixels with transparency. Fixed by drawing each tile with a `PAD` (24 px) border of real ground, placing scenery on one world-wide jittered grid (so both tiles draw the same tree at the same spot), drawing only the inside (`drawImage(t, PAD, PAD, TILE_PX, TILE_PX, ...)`) and snapping both tile edges to whole pixels. Keep PAD even (the ground is drawn in 2x2 blocks) and at least as large as the biggest scenery sprite.

### The dev pane reloads itself twice after an edit

After a code change, the first `location.reload()` in the dev pane is often followed by a second, automatic reload (the dev server's full refresh), which cuts off a running browser script. The storage patch is lost with it. Before testing, re-apply the patch and check the save and the backup, rather than assuming the first page is still loaded. The backup in `eden.backup` is what makes this safe.

### A save that would not load was replaced by a new town (fixed; cost the owner's dev-pane save)

`load()` in Game.tsx caught any error from `migrate` / `advance` as "corrupt save" and started a new game, which the autosave effect then wrote over the real save. It happened for real: during an edit, the dev server hot-reloaded while sim.ts used `SMOKE` before its import line was added, `analyze` threw, and the owner's 36-building town was overwritten with a fresh one. It was recovered from a copy in the session log. The same would happen to every player after a deploy with a load-time bug.

Now: if a save exists but will not load, nothing is saved. The raw save is copied to `edenbridge.save.rescue.<time>` (once; React's dev double-run is de-duplicated), and `BrokenSave` offers Try again, Download the save, or Start a new town (the copy stays). **Never reintroduce a code path that writes `edenbridge.save.v1` after a failed load.** When editing several files that depend on each other while the dev pane has a save open, make the edits in one write (or protect the save first), because each intermediate state is served.

### Staffing goes in building order in tests too

A test town from `town()` has only the Town Hall's residents. A farm listed first took every worker and the smithy after it had none, so its output was 0 and a ratio of outputs was NaN. Give each workplace under test a town of its own, or check `staffed > 0` first.

A throwaway test file that imported `features.test.ts` hung vitest for two minutes (it re-runs that file's suites): do not import a test file from another.

### Finding something on the map in a browser check

Panning by eye to a plot at the island's edge took five drags and still missed. The renderer now publishes `window.edenCamps[i].screen` (CSS px, from `ctx.getTransform()`): read it, drag by the difference, zoom. The first tent size (11 px half-width) was invisible at the default zoom; 26 px reads.

### Hot reload does not reach the renderer

Edits to `src/render/*` were not picked up by the running page (no reload, old code kept drawing): reload the page after each render change before judging it. And a debug line inserted by matching the first `ctx.restore();\n}` landed in the wrong function and threw on every frame; match on something unique to the function.

### Synthetic pointer events do not drive the placement ghost

Dispatching `pointermove` at the canvas from a script did not show the ghost; a real hover from the browser tool did. Check the ghost's colour by sampling canvas pixels (`getImageData`) at the hover point, not by eye: the screenshot is too coarse.

- **The balance bot boxes itself in unless roads keep a grid.** Free-form road growth and buildings hugging the roads left no frontage: 95 road tiles and no spot for anything. Fixed with the 4-tile grid, aligned to the starter ring at `CENTER-1` (a grid anchored at `MAP_SIZE/2` misses the ring and never grows). Fisheries need their own path-to-river search (`roadToWater`), or a town at Town Hall 1 starves.
- **`console.log` from vitest tests doesn't reach the Bash tool's output here.** Write debug output to a file in the scratchpad instead.


- **The middle of a 2×2 footprint is a tile corner.** The ghost's origin comes from the tapped tile (`off = floor((size-1)/2)` is 0 for size 2), so tapping the visual middle of a 2×2 mark lands one tile off and reports "Tile occupied". `ghostAt` snaps to the suggestion when the tap falls inside it.

- **`netRates` and `advance` can drift apart.** A multiplier added to the hourly simulation but not to `netRates` won't show in the top bar's rates or the balance bot's decisions. Tax multipliers now share `taxMult`; per-building output shares `outputMult`. New town-wide effects should go through one of the two.

- **Browser pane clicks with the 1280×800 emulated viewport:** when the screenshot comes back 628×889 (pane taller than the scaled viewport), a click lands at about twice the screen y you aim for. Re-take the screenshot after resizing; if it isn't 628×393, either use refs from `find` or double y. Measured this round: aiming at y=226 selected the tile drawn at y≈113.


- **New sickness sources break old sickness tests.** The winter-sickness test town in game.test.ts is six cottages shoulder to shoulder. Under district health that is a crowded street, so sickness never cleared in spring. The fix was to give that test town wells and drains, so it still measures only the cold. Any test town of packed homes now needs the same, or it will see year-round illness.

- **To test anything tied to the clock in the dev pane,** move the page's clock (`const real = Date.now.bind(Date); Date.now = () => real() + ms`) only after blocking writes and taking the backup. The game advances by that much offline time, and saving it would age the owner's town. A reload restores the real clock.

- **`Lot` is already exported by `game/smugglers.ts`** (the night market's lots). The auction's type is `AuctionLot`; `export *` from `index.ts` fails tsc with TS2308 on a clash.


- **Pixel-counting a colour on the map fails in winter.** The season grade washes every colour, so an exact match (±18) found 0 lantern pixels even once they were drawn. Use ±40, or better, a unit test with a recording canvas (`render/midwinter.test.ts`). In this case the zero was also real: the lanterns were on the sprite path only (see section 5).

- **Switching the whole `state` replays old events.** The announcement effects compare against what they last saw, so a different town looks like a burst of new raids, honours and so on. In the first browser run, returning from a challenge town toasted "Bandits raided the stores and took 72,767 goods" from the owner's raid of two hours before. Fixed by resetting the refs on a town-key change (see Architecture). Any new "seen" ref must be added to that block.

- **World-map crest hidden by a neighbour's label.** Measured, not guessed: recording `fillText` showed the 🌾 charge drawn at (511, 319) and "Thornhill" at (489, 318), with the label painted later. Pixel counts around the charge went from 0 gold and 0 green to 73 and 41 once crests were drawn last, to one side. Also, an open world map keeps running its old code after a hot reload: reload the page and reopen the map before measuring.

- **Two pages open on the same town used to overwrite each other's save.** Each page writes its own state to localStorage every second, so the last writer won and the other page's changes were lost at the next reload. Found when a cottage placed in a test vanished: two pane tabs had localhost:3000 open. Fixed by `onetab.ts` (section 5): never write the save without asking `townHold().owns()`.

### A stand-in hides a loading bug

The garden had a Blender sprite, yet the owner saw the old drawn one. The likely cause (not confirmed on their machine): the service worker served `manifest.json` cache-first, so an old list never learned of new sprites, and a failed load was never tried again. The drawn fallback made it look like missing art instead of a missing file. Now the list is network-first, loads retry, URLs carry a hash, and there is no fallback art.

### The built-in browser cannot register service workers

`navigator.serviceWorker.register` fails there with "An unknown error occurred when fetching the script", also in the console on every load, though `/sw.js` returns 200. It is the browser pane, not the file. `src/render/sw.test.ts` runs the real sw.js against a stand-in cache and network instead.

### A Blender script that got slower with every model

Exporting each model with all earlier ones still in the scene made 48 models take over two minutes. Clearing each model after its export and splitting the list over four Blenders: 6.5 s.

### Snow by height

Whitening the top of each sprite looked right on small houses only: beside a tower, the lower roofs stayed bare and the tower went wholly white. Snow has to come from the model.

- New resources go at the END of `RESOURCES`: caravan price swings are seeded by the index.
- A test town containing a building type the game does not know shows "Your town would not load": that is the safe-loading screen working, not a bug.

- `advance()` copies the state every second, so an object from it is a new object each tick: an effect that depends on one restarts every second. Key by a time or id and keep the first copy (the race replay never finished until it did).
- The built-in browser can paint no frames at all between screenshots. Anything timed by `requestAnimationFrame` only moves when a picture is taken: take a few before deciding it is stuck. Its screenshot size can also change in the middle of a session, so take a new one before clicking.

- Townsfolk are baked from the same KayKit models as the heroes, so a hero in the crowd cannot be told apart: they are drawn 1.3 times as big on a bright ring.
- Looking at small figures: emulate a viewport about as wide as the browser pane (620 px), or screenshots come back shrunk.

- `checkPlacement` in a test needs the Town Hall level as well as land: without it every site is refused, which looks like a terrain bug.

- Cycles renders a sheet modelled with doubled faces as black. Model it with single faces.

- **The pack's mountains do not work as ranges.** KayKit's mountains are flat-topped pillars made for hexagon tiles; ours are faceted heightfields.
- **A hidden Browser pane delivers no animation frames**, so the map seems stuck on "Drawing the world…" there, and a script that awaits `requestAnimationFrame` hangs. To test, replace `window.requestAnimationFrame` with a `setTimeout` before opening the map.
- The picture-hash test in assets.test.ts can pass its 5 s limit while a build runs beside it. Alone it takes under a second.

- **Snow pictures were skipped for names ending in `_2` or `_3`** (`map_market_2` …): the baker cut the ending before looking in `snowed`. It now looks up both names.
- **Two tabs on one test address:** the game locks to one tab, and an old hidden test tab keeps the lock and saves over a test town. Close old localhost:3005 tabs first.
- A test town served from a file needs fresh times for trips and boats, or they are all home at once on loading.

- **`RiverView` and other notes for buildings that make nothing** must not go inside the "Produces" block of the building panel: that block only shows for buildings with output.

- **React's compiler lint counts a ref read in the draw loop as frozen if it is declared below it**: `drag` and `pinch` had to move above the render-loop effect in `Game.tsx`, or every later write to them was an error.

- **Rebuilding while `next start` runs breaks the open test page** ("This page couldn't load"): it serves files the build has just replaced. Stop it, build, start it again.

- **One bot town proves nothing.** Runs swing by a level or two on the same rules, because one missed build changes everything after it. A quarry boost (45 → 56) looked right and made the six towns worse in total (hall levels 35 → 32), so it was taken out: the bot stops adding quarries once a day's gathering would cover the hall. Compare the sum over all six.

- **Opening http://localhost:4510/ with no query starts a full rebake at once**, and `preview_start` opens exactly that page. Go straight to `?only=` or `?chars=`, and check `git status public` afterwards.
- **A test town that owns all its land never has bandit camps**: they pitch only on plots outside it.

- **Small map markers vanish under the name label.** Labels are drawn last, just below a place's foot, so anything meant to stand beside it must sit no lower than about 8 px (at full scale) below the foot, and inside the place's `clearingOf`, or trees cover it.

- **To photograph something that passes now and then** (the swallows cross every 15-40 s), patch `drawImage` in the page to note when its sprite is drawn, then copy that patch of the canvas at once; a normal screenshot comes too late.

- **A building's depth was its front corner (`x + y + 2 x size - 1`), which is only right for 1x1.** For a 3x3 it put people and animals standing beside it underneath it.

- **List `scripts/props` before naming a new model script.** `edenbridge_life.py` was overwritten once because the name was already taken; git brought it back. New ones from this round are in `edenbridge_trades.py`.
- A new good goes at the END of `RESOURCES` and of `GOODS` in `edenbridge_goods.py`: the icon sheet is read by position.

- **A new command must also be added to `src/server/commands.ts`.** Nothing fails if it is not, because the server is off: several older ones are still missing (see Outstanding).
- **Do not spread things along a wall by array order.** Buildings are in the order they were built, so nine ballistas all landed on the side built first. Sort by direction from the Town Hall.

- **A test that only fails when everything runs at once is probably the 5 s limit.** `guide.test.ts` plays two whole days and takes about 2 s alone, but passed 5 s with the shards, tsc and lint running together. It was timed against older commits first (1.5 to 2.0 s, no slowdown) and then given 20 s of its own.

- **A hoarding bot looks like a broken economy.** The bot had no way to spend, so its coin pile mixed two causes. Teach the bot to spend before tuning a price, or the change is made against the wrong number.

- The dotted grid just after loading was the old intro reveal; the loading screen has replaced it.

- **Curves built from stacked boxes bake with a ragged edge.** The first aqueduct arches did. Use `sheet()` strips along the curve instead.

- **`roomOf` is taken** (livestock: room for animals). The room behind a door is `interiorOf`.
- **A multiply tint over a transparent canvas leaves a dark halo** where nothing was drawn. After lighting a room, `destination-in` with the shell sprite trims it.
- **A new sprite prefix that is only for one screen must be left out of the load at start** (`room_`, `in_`): the six indoor atlases alone are 4 MB.

- The building panel's first block only appears for buildings that produce something. A button meant for every building must sit outside it ("Look inside" was missing on the chapel because of this).
- `newGame(seed, now)` takes the seed first. Swapped, it runs, but the town's clock starts at 7 ms and `advance` plays through half a century.
- A stray `cat` with no input at the start of a script waits for ever in this shell; give Blender `</dev/null` too.

- Bags that shrink in step with the herd can never empty the woods: the numbers settle at a level instead. The square root in `huntMult` is what makes over-hunting possible.
- A forest threshold must be measured on real towns: a 221-building town still had 81% of its forest, so the first guess (wolves under 45%) would never have happened.

- A soldier is worth about 7 strength, so bandits numbered like people (41 against 48 soldiers) are no threat at all: it came out 368 to 41. Bands are now 60, 140 and 260 by the settlement's size.

- **A tax that wears down mood must be measured over days, not one wagon.** Heavy at -5 looked rich (x1.6 coins) but earned about half of what fair did over 20 days, because low mood cuts the whole load, not only the coins.

- **A building's place button must sit outside the inspector's workplace block.** `PLACES` buttons were drawn only for buildings that produce something, so the landing had none. The button now stands on its own, and works for any building in `PLACES`.
- **One balance run cannot show a small effect.** With the barge the six towns' Town Hall levels sum to 43, without it 42, and with a more careful bot 40; single towns moved by a level either way. Treat a difference of 2 or 3 in the sum as chance.

- **“Bridge” means two things.** The build menu’s Bridge carries a road over water; the story and the achievement want a trade bridge from the Trade panel. Any text that asks for one must say which. More widely: a task must name the panel or button that completes it, and carry a button that goes there.

- **A neighbour asked for a fountain where nothing fits.** `favours.ts` now asks only for what `suggestSpot(s, type, home)` can place.
- **Small models need a plain outline.** The first eggshell, with a jagged rim and loose twigs, looked like a beetle on the map. Look at new finds at map size, not in Blender.

- **Do not call `analyze()` per tile.** `checkPlacement` did, and half of a balance run was spent there.
- **A timid bot hides the late game.** The old one left every building at level 1, so 'store too small' looked like a balance fault for weeks when it was the bot.
- **An allowance nobody can pay for is a wall.** Land allowed 30 plots, but 1.45ⁿ made more than about 15 impossible, and workshops and great works had nowhere to stand.

- Anything the renderer works out from the seed alone (marsh, explorers' sites) also appears on the synthetic settlement state. Guard new ones with `f.settlers`.
- `holdingNext` first advised raising a building already being raised once there were two crews: advice must skip whatever has `construction`.

- **A row of hazards must be further apart than the thing dodging them is long**, plus the time to cross. The barge's first spacing (2.35 tiles, against a barge that covers 2.5) could not be survived.

- **Pets jumped sideways at every corner and each time they turned back**: their side of the road was worked out from the way they faced. `petSpot` now joins the corners and keeps one side; `critters.test.ts` measures every step.
- The render loop in `Game.tsx` copies the frame's fields one by one: a new `FrameInput` field set only in `frame.current` never reaches the renderer, and TypeScript says nothing.

- **A player who followed the goals waited three hours at minute 4**: the second Town Hall needed 438 stone at 73 an hour and nothing filled the gap. Nobody saw it, because the balance bot builds what it likes. `src/sim/learner.ts` does only what the goals say.
- "Deliver an order" was met without an order: it counted reputation, which an honour gives. It counts `state.filled` now.
- A goal the balance bot cannot do stops every goal after it: teach `bot.ts` each new kind.

- **Running until the lamps died paid best** when a party in the dark kept 60% of its bag (560 coins against 517 for good play): it keeps 40% now, and 25% when carried out. Measure greedy play whenever a game asks when to stop.
- The people seen indoors (`in_*`) have no walking frames. Do not slide them about: a new room comes up from black instead.

- Red roofs are at hue 340 to 9 and timber at 16 to 24. Widen the red in `BAKED` and every beam in town is painted too.
- Scenario stars live in the browser, not in the town's save, so the page hands the prizes in (`keepPrizes`). The server's `setForm` therefore refuses prize ornaments until stars are kept there.

- **A list that skips what it cannot afford starves the dear things**, as cheap ones keep spending the coins. The plans wait for the first one, and the card says what for; a kind of building can be sent to the front.
- The dotted veil in screenshots of a freshly loaded town is `drawIntro`, held back because the hidden pane draws few frames. It is not a fault.

- **A start town full of houses can shut itself in**: `raise` puts every house on the ring road and no new street can get out. `layStreets` lays four streets first.
- The scratch save server on port 3006 moves the times in a save to now, so a scenario saved in the past comes back already over. Serve those files raw.
- Calling another state setter in `enterScenario` makes the React compiler's lint reject its `Date.now()`. Work such things out in render instead (see `undoFresh`).

- The browser's resource timing list stops at 250 entries, so it under-counted the old start (237 of about 680).

- Anything that reads the terrain and means *the river* must use `naturalOf(terrain)`, or a dug pond near the town will bend the boats' course.

- `Game.tsx` hands `drawFrame` its fields one by one, and the `frame` ref is typed by its first value: a new thing to draw must be added in all three places (ref, effect, call) or it silently does not show.

- `check.sh` and the test-site build both write `.next`: never run them at the same time, or the site on 3005 does not start.

- The desktop app's built-in browser will not register the service worker (`An unknown error occurred when fetching the script`) although `/sw.js` is served with 200: test offline play in a real browser.


- Anything that lowers a building's level must call `trimCrew`: `workers` over `jobsAt` hides idle people, since `analyze` counts them as assigned.

- A test player that finds nothing may simply be blind. Put a known bug back in a copy and see that it is caught, and read the list of commands that never worked: half the kinds of building were missing from the grown towns until they bought land first.

- With the Browser pane hidden, `requestAnimationFrame` does not run, so a game stands still. Replace it in the page with a timer that passes a made-up clock before pressing Start, and the game can be played by a script.
- Loading a test save clears the sound setting: set `edenbridge.audio.v1` to `{"music":false,"sound":false}` in the same script. The owner wants test copies silent.

- The test for whether something on the map is hidden behind a building is a rough one, and says yes to things that can be seen beside a chimney. Anything with a bubble over it should answer a tap anyway (`Pet.wants`).
- `DUG_UP` is what pets find; `FINDS` was already the flowers and fish of finds.ts.

- A new `chronicle()` line that matters needs a rule in `RULES` (paper.ts), or the paper only mentions it in brief. Changing the wording of an old line can lose its headline: `paper.test.ts` holds samples of what the game writes.

- In a case with a lie, the notebook must not strike anybody out by itself: by their own word nobody fits, the thief included.

- A command that only works after other steps is hardly ever reached by random tries. Look at the "Never worked" list that `scripts/fuzz.mjs` prints before believing that nothing was wrong.

- The guide could mark a spot with no road, and the building there never counted: pressing "Show me" again and again used up a new town's wood on fisheries that did nothing. Play the first hour by its own buttons after any change to it.
- The service worker takes over after the first visit's program files have loaded, so it never saw them: the page now tells it which to keep. The built-in browser pane refuses service workers; use Chrome to check offline play.
- Measuring a sprite's place by its left edge shows a jump each time it is mirrored. Measure its middle.

- Opening the bake page with no `?only=` starts baking all 769 sprites. Send it straight to `?only=name,name`.
- The test player called an ordinary two-person mystery unsolvable: until one of the pair is named, two people fit. Its rule now knows.

- The built-in browser pane lets service workers fetch nothing, so a page there comes from the worker's kept copy and is one build old. In the pane, unregister the worker and delete the caches before testing a new build. Chrome is not affected (checked by comparing the script names).

- A neighbour town can have the same name as the player's (the names come from one list). The show calls that one Little Ashford; anything new that lists towns side by side must do something of the kind.

- A scripted player reacts in a quarter of a second and scores 340 to 390 at snowballs. Set medals by hand play, not by the script: gold is 150.

- A new command argument type also needs a line in `value()` of `src/sim/fuzz.ts` (the random one) as well as in `check` of `src/server/commands.ts`, or the test player throws at `Object.keys`.

- Any second `drawFrame` of a town with the same seed must pass `still: true`, or `trackChanges` sets off a burst for every building that differs.
- A small object needs three clear tiles towards the viewer, not one, or a tall roof hides it (`openBeside` in year.ts).

- `clerkMiddleware` on the page itself answers every first visit with a 307 to Clerk's site and back: signed-out players would depend on Clerk to open the game. Keep the matcher at `/api/:path*`.
- Two cloud saves at once (the 30-second one and the one on hiding the tab) name the same version, so the second is refused as if from another device and the town is rolled back. `saving` in cloud.tsx allows one at a time.
- `fetch` with `keepalive` fails above 64 KB; a Town Hall 8 town is already 44 KB as sent. Larger ones are sent without it, so the very last save may be lost when the tab closes (the browser's copy is not).

- A cloud save also writes the public profile (db/social.sql), and a fault there does not fail the save. It was silent; it now logs `The public profile was not saved:`. Look for that line first if a town does not show up on others' maps.

- Land bought before scouts reached it never paid out its ruin: only `reveal` paid, and `buyLand` does not call it. The ruin now waits to be searched, on land bought long ago too, and loses its marker afterwards.

- The gold frame is a `border-image` whose width is separate from the border's: it takes no room, and does not scroll away as a `::before` would in a panel that scrolls. Its drawings sit in `src/app/ui/` and not in `public/`, so they are bundled under `/_next/static` and kept for offline play.
- `bg-white/10` looks grey on this background: use `bg-veil/10`.


- A name exported from one file of `src/game/` clashes with the same name in another through `index.ts` (`GRADES` in walls, `rivalOf` in diplomacy). Search before naming.

- **`React.useCallback` with a setter** fails the React compiler lint: use a plain arrow.
- **`syncFair` must return the very same state when nothing changed**, or every poll saves the town.
- **A cached roster is keyed on the state object** (`rosterOf`): a test that changes a state in place and asks again gets the old people. Clone first.
- **Frame rates from the hidden browser pane mean nothing**: it is throttled to one frame a second. Time the loop by calling the saved `requestAnimationFrame` callback by hand.
- **`<option>` text cannot hold `<Rich>`**: leave emoji out of it.

- **Editing a test save while the game is open does not stick**: the game saves again on leaving. And a signed-in town is loaded from the cloud, not the browser. From `/i/none` (no game running), PUT the edited town to `/api/city` with the current version.
- **Page props types (`PageProps<"/route">`) are made by the build**: before the first build of a new route `tsc` fails on them. New pages use plain types.

- `Game.tsx` has its own `openFriends`; the one that picks the page is `friendsPage(tab)` in social.tsx.
- `--only`/`?only=` in the baker matches name beginnings; `ebm` (edenbridge_map.py) can be imported for its yard and palette.

- `navigator.serviceWorker.ready` never settles if nothing was registered: register first. The browser pane refuses service workers and notifications, so alerts can only be tried there with stand-ins; use a real browser for the last hop.
- Running a big town a day ahead takes 2 to 3 seconds: never do it in the page.

- Postgres `jsonb` does not keep the order of keys: compare records only after `cleanRecord`.

- A garden in front of a house can be one sprite drawn over it only because everything in it stands in the outer strip of the plot; keep models of homes inside 0.8 of a tile from the middle.

- `CURIOS` / `Curio` belong to the trading ship (ships.ts), and "wonder" means the wonder buildings and guild wonders. The river boat's finds are `MARVELS` / "marvels" in code and on screen.
- A `snowed` sprite's `__snow` picture is a full white layer for roofs. It buries flowers and pools, so ornaments use the `"snowy"` tint instead and stay out of `snowed`.
- A long concave face in `eb._mesh` can fill in badly (a dark smear along an edge). Build such a shape as a strip of four-sided faces.
- `npm run balance` and the fuzz run together do not fit in two minutes; run them separately, the fuzz one seed at a time.

- **A browser can hold a push subscription its push service has already dropped** (FCM answers 410, "unsubscribed or expired"). `getSubscription()` still returns it, so re-using it registers a dead address. Pass `fresh` to `subscribe()` in components/alerts.tsx after a "gone" answer. "gone" used to be the only silent failure in webpush.ts; it now logs the service's name and status.

- **"Sent" is not "seen".** The owner's second test was accepted by FCM and still not shown: Windows had Chrome's notifications off (`HKCU\\...\\Notifications\\Settings\\Chrome`, Enabled 0). Check that before looking for a fault in the code. The first failure was confirmed in the log as a dead address: FCM 410.

- `STEPS` is taken by looks.ts (doorsteps): the counts are `MILESTONES`. A brand new town already has 17 buildings.

- `Sheet` content on phones: a list that must be read at a glance (the cook's trays) needed sprites 1.6 times the size that looked right on a desktop.
- To play a hands-on game through in the throttled browser pane, replace `requestAnimationFrame` in the page with a `setTimeout` that adds 33 ms to a made-up clock.

- A test that needs a real building time must use a town past its goals (`goal: GOALS.length`), or it gets the tutorial's 5 seconds.

- To look at another date in the browser, give the test save a `time` on that date before loading it, then shift `Date.now` in the page. Skipping months in a running town burns it down.

- A new family of buildings with its own `is…` test must be added to `baseKey` in `render/buildings.ts`: `spriteKey` returns null for unknown types, so nothing fails and the build bar just shows empty cards.


- The test player offered the shared island's buildings to the second settlement, because it chose by `unlockAt === 99`, which both use. Choose settlement buildings from `HOLDINGS`.

- **`hash()` in families.ts hardly stirs its last two arguments.** `hash(seed, n, 71)` for 60 values of n came out between 0.14 and 0.33 almost every time, so a list picked with it always gives the same entries. Put two constants after what varies (`mix` in walk.ts does). Do not repair `hash` itself: every family's name and looks come from it. Older callers that end in the varying number and one constant have not been looked through.
- In Game.tsx a helper that a pointer handler uses has to be declared above it, or the React compiler lint reports every `Date.now()` in the handler as called during render.
- A hidden Browser pane draws no frames, so nobody walks and the camera does not follow. Replace `requestAnimationFrame` with a 30 ms timer in the test page.

- 'Near their home' is measured one way only: `gap(a, b) < NEAR` (guide.ts), edge to edge. The walk first measured corner to corner, and for 9 homes in 22 the spot that the game itself suggested did not count.

A new argument type in `src/server/commands.ts` also needs a case in `arg` (inside `fuzz`) of `src/sim/fuzz.ts`, or the test player crashes on its first step with `Object.keys` of undefined.

`export *` in `src/game/index.ts` means a new exported name must be new across the whole of `src/game` (`shortOf` in story.ts and `lacks` in homes.ts were both taken).

- `clueOf` belongs to mystery.ts; the treasure one is `mapClue`. The `.sh` wrappers in `scripts/props/` exit 1 when the build is clean, because their last command is a grep that finds nothing: look for the `.glb` files instead.

- `edenbridge_trades.py` and `edenbridge_holding.py` each load their own copy of the model helpers (`eb`): a helper from one draws into nothing when the other is building.
- After new sprites the first load of the test site draws bare tiles for several seconds: wait before judging a screenshot.

- The first pace of the letters (3 to 7 hours) told all six stories in under a week and then repeated the words. A friend now leaves every 36 hours, a letter comes 6 to 12 hours after an answer, and once all six are told the next leaves after 5 days. A test plays ten days and checks that nothing repeats.

- The bare grid with dots seen in test screenshots was the old opening effect, stuck because the hidden test pane hardly draws, and not the way tiles look without pictures.
- The app's browser pane keeps no cache and runs no service worker, so every visit there is a first visit. Measure return visits in Chrome.


- **A handler that reads the clock, placed high up in `Game.tsx`, made the React lint call 59 other functions impure.** Moving it down beside the other handlers, after `apply` and `flash`, cleared all of them.
- **A new argument type for a server command must also be added to the fuzz player's `arg`** (`src/sim/fuzz.ts`), or `fuzz.test.ts` throws `Cannot convert undefined or null to object`.

- **`spriteBox` never asks for a picture; `wantSprite` does, and does nothing before the manifest is here.** Asking once when a panel opens can be too early, which left empty cards in the furniture shop. Ask in the loop that paints.
- **A new module in `src/game` shares one export list with all the others.** `PIECES` and `onShow` were taken; `tsc` names the clash in `index.ts`, but the first sign may be a test that reads `undefined`.

- `skillOf` was already exported by `council.ts`: with two `export *` of one name the bundle silently takes one of them. tsc says so (TS2308); vitest does not. The games' own is `gameSkill`.
- `console.log` in a passing test is hidden: run vitest with `--silent=false` to read a measurement.

- **A room modelled as a box hides its own back right corner** in this view: its right wall and roof cover about a third of it. The models are 0.36 deep, and `fit()` in `edenbridge_under.py` draws the furniture in towards the front left.
- A stair is offered only to buildings with `produces`: +10% of a school is nothing.
- `digBlocker` and `LARDER` were taken by other modules; here they are `cellBlocker` and `LARDER_ROOM`.

- `lotName` was taken by `ships.ts` (all of `src/game` shares one namespace): the saleroom's is `saleName`.
- Opening the baker at its root address starts baking every model. Go straight to `?only=<prefix>`.


- **The game's day turns at midnight UTC** (`dayOf`), which is seven in the evening in New York. A player there who uses up a daily limit at eight waits until seven the next evening, so the word "tomorrow" is false for most of their next day. Never write it in the game: use `nextDayIn(now)` from `daily.ts`. And do not put a daily limit on collecting something already earned.

- **Moving a clock must not refill anything.** `setZone` shifts every stored day by the change in day number and refuses a second change within 24 hours; `day.test.ts` plays a cheat who moves the clock whenever allowed for ten days.


- **`hash`-picked people must not share a first name** where a puzzle turns on who said what: `caseNow` takes four different first names.
- **`hash` is not random enough for anything dealt in a row.** Its answers for 1, 2 and 3 lie close together: nine dice from it had five or more alike in more than half of all throws (true dice: 1 in 20). Use `draw` (`families.ts`) for dice, cards and runs of picks; `hash` stays for one choice among many, and changing it would reshuffle every existing town.

- **`fmtTime` takes seconds**, not milliseconds.
- **A canvas loop in an effect without a dependency list restarts at every render**, and on a slow page never draws. Keep the props in a ref and let the loop run.
- **Rarities are not all for sale**: use `SALE_IDS` for the saleroom, `RARITY_IDS` for everything that exists.

- **Seeds that divide by 3, or leave 3 over 4, are not grown towns in the test player** (`fuzz.ts`), so late buildings are never there. Use seeds such as 9536 and 9538 to exercise a new building.
- **The test site keeps its own cloud copy of a town**: editing `localStorage` does nothing, build the thing instead.

- **A circular import only fails in the production build.** `winter.ts` took `VIEW_W` from `pastimes.ts`, which imports `winter.ts`: tsc, lint and vitest were all happy, and `next build` failed with "Export encountered an error on /page" because a top-level constant read `VIEW_W` before it was set. Hence `play.ts`.
- **After a ramp the next gate must be close to straight ahead.** You cannot steer in the air; with gates placed at random a perfect rider missed one in ten. `Sledging` keeps the gate after a ramp within 22 px.
- **One balance run apart is noise.** With the court in, single towns moved by up to 4.8 days at a level, three sooner and three later: any extra coins shift every later choice. Judge by the sums over all six towns, not by one seed.

- `THINGS` is already the mystery's list of stolen goods: the hands-on ones are `DOINGS`.
- A menu item made in a `.map` with a `run` that reaches `Date.now()` trips the React compiler for the whole of Game.tsx (dozens of far-off 'impure function' errors). Pass an id and one handler instead.
- To load a test save over the test server's cloud copy: set localStorage, stop `setItem` and `fetch` in that page, leave it, restart the server (its cloud is in memory), then come back.

A flat cloth that faces the viewer bakes dull: the light comes from above. Lean kites and bows back so that their faces look up a little. `drawCharacter` with a name the town does not load draws nothing and says nothing: use the villagers.

A sprite baked at k is drawn k times as big: the maze's first hedges, baked at 1.6 and drawn at the tile's own scale, hid the whole path. Divide the draw scale by k. Walking slantwise between hedges by trying one axis and then the other slides past every opening: `MazeRun.go` picks one way for each tile, and takes the turning.

The dice table's picture has a mug left and right of the middle: a lone opponent sits between them, not behind one. A name exported from `src/game` can clash with another module's (`Seat` was the council's): tsc says so only for `index.ts`, and strange errors elsewhere follow from it.

The baker's frame has little room below the ground line: a flat picture that hangs below it is cut without a word. Build it lifted (and smaller, if over about 256 px) and draw it lower. A test that calls a command hundreds of times is slow because `advance` runs the town each time (90 ms a call), not because of the rule being tested.


A command that only pays out (the server having settled what is owed) can be called for ever by a script: give each one a cap in the rules, well above honest play, since a refused prize is lost.


Anything that counts the whole map changes when the map grows: hunting counted every tree, so a bigger map would have left each lodge's woods looking half empty and brought wolves. It counts the old squares only (`forestLeft`). And when several things wait in a row, one that is taken must not make the others move up into its place: it looks as if nothing was taken.

## 8. How things are verified

- Server groundwork (2026-12-21). Tests: real saves accepted; bad JSON, an unknown version, a save an hour in the future, negative coins, an unknown building type and an oversized save refused; versions 1 then 2, a stale version-1 save refused with the current version returned, a second first-upload refused, accounts kept apart; the Postgres store issues an insert-if-absent for a first save, an update guarded by `version = expected` after, and reads the row on a conflict; a command over the network gives exactly the browser's result; unknown commands, `toString`, `__proto__`, fractional, missing and huge arguments refused without throwing; every building type passes the argument check; the five sign-in cases. On the dev server: GET and PUT /api/city both answer 503 "Cloud saves are not set up yet". **Not tested**: the SQL against a real Neon database.

- Contentment (2026-12-20). Tests: a starving town (cottage, woodcutter, farm, bread 0) fell from 59 to 40 in 15 minutes and to 21 by 45 minutes; the woodcutter struck at 60 minutes and the farm at 75; while struck, netRates and actual wood were both 0; restoring bread brought the mood back past 45 and ended both strikes. Browser (test town, save edited to mood 12 and grievance 14.9 minutes): the quarry struck within 5 s; the top bar showed 😠 12 · ✊1 and stone 0/h; four quarrymen walked out and stood under the STRIKE sign; the panel listed every factor and the strike; paying cost 150 coins (5 workers × 30), ended the strike and reset grievance; after a reload the quarrymen were working again. **Not checked in the browser**: holding a festival (unit test only) and the new panel on a phone.
- Phone (2026-12-20, browser pane emulating 375×812 with touch pointers, scripted two-finger gestures): spreading two fingers zoomed in, pinching zoomed out, the finger left down kept panning, and no building was selected by either gesture; + zoomed in; tapping a building opened the inspector at full width, opening Orders closed it; the orders panel measured 351 px wide, ended 102 px above the build menu and scrolled inside itself; the page had no sideways overflow (scroll width 375); Done left build mode. The desktop layout at 1024×768 still shows rates and the Orders label. **Not tried on a real phone**: real multi-touch, iOS Safari (which may ignore `user-scalable=no`) and the browser's own swipe gestures.
- Orders (2026-12-20, browser, test town): three orders posted on loading a save that had none; delivering order #2 took exactly 70 stone and paid exactly 140 coins and +1 reputation; the slot showed a 5-minute countdown and refilled with a two-good order; goods short of an order show red with Deliver disabled; Decline empties the slot for 5 minutes.
- `npm test`: 22 engine tests (8 for orders: full fillable board on a new city, determinism, goods and amounts follow the town's output, delivery pays and never mutates, refusals, expiry also while away, reputation raises pay, old saves get a board), plus the original 14 — terrain determinism, construction timing to the millisecond, validation errors, builder limit, level cap, road connectivity, accrual matches the reported rate over an hour, storage cap, **offline catch-up equals minute-by-minute online play to 6 decimal places**, converter stall and the unfed-house half rate, finished workplaces taking idle residents (4 of 8 jobs filled, the second woodcutter producing 0), assignment moving output and never mutating its input, over-assignment served in building order, and old-save migration.
- Workers in the browser (2026-12-20): an old save loaded through `migrate()` with the woodcutter staffed 4/4 and 6 idle. In a generated test town, taking the quarry from 5 to 3 workers showed 60% output and stone +105/h → +63/h (105 × 0.6), Fill put it back. Watched woodcutters walk out, chop (tree shaking), the tile's trees fall and become stumps, and the worker carry a log home; quarrymen hewing rock with grit; four farmers tending the wheat; at night all workers were home within 5 s. Frame cost in that town (45 residents, 12 worker figures, ~40 townsfolk) zoomed fully out: median 2.9 ms, p95 3.3 ms, worst 4.1 ms over 150 frames.
- In the browser (2026-12-20): placed a woodcutter and a cottage, painted roads, rewound the save 3 hours. The welcome-back screen showed +150 coins, +180 wood, −19 bread against rates of +50, +60 and −6 per hour — matching to the unit.
- Type check, lint and production build all clean.
- Rendering cost (graphics pass, 1024×768, DPR 1, timed per rAF callback): 4.2 ms median / 5.4 ms p95 at default zoom; 7.7 ms median fully zoomed out with the whole map visible. Budget for 60 fps is 16.7 ms. Fills per frame 319 (was ~4,700 before sprite caching).

- Seasons (2026-12-20). Tests: a city starts in spring and the calendar steps every 2 hours; farm grain rate in summer/spring = 1.4/1.2, autumn 1/1.2, winter 0; woodcutters ×1.2 in autumn; in winter one level-1 cottage costs 1.8 more bread and 4 wood an hour; a fed town through a winter with no wood ends at warm < 0.5, mood above 25 and no strike; a sawmill that wants more wood than is made still leaves the hearths warm; a fountain cancels summer heat; offline equals online over 150 minutes from autumn into winter. Browser (existing town, save edited into winter with no wood): top bar ❄️ Winter 1h 29m; panel showed Winter, year 1, Spring in 1h 29m, Cold (0% warm) −30, target 18; the farm inspector showed grain +0/h and "fields lie fallow"; with 500 wood the factor became Warm hearths and the target 48. Each look pinned and screenshotted in daylight: spring blossom and petals, summer warmth, autumn orange broadleaf and falling leaves (grass first came out lime; the summer and autumn washes were changed from soft-light to multiply), winter snow, frosted trees and snowfall. Phone (375 px): the chip shrinks to its icon and the top bar still fits. **Not checked**: a real season change in a running page (the 3-minute fade), and performance of the snowfall on a phone.

- Fire (2026-12-21). Probe before the tests: a packed town of 12 level-2 cottages and a bakery, 20 seeds, one summer each: 3.4 fires and 2.4 levels lost per summer without wells; 1.95 fires and 0.25 levels with six wells. Tests: no fire in spring, autumn or winter over 10 seeds; fires and level losses in summer, never a building lost, never below level 1; every fire on a covered building is doused and covered buildings keep their level; a burning cottage pays nothing and cannot be upgraded; a well finished during a fire douses it; online equals offline across a summer with fires. Browser (save edited into summer with two fires): flames and smoke on the map, steam on the doused one, 🔥2 in the top bar; the cottage inspector showed the banner, Coins +0/h, "no well in reach" and "Wait until the fire is out"; the Well in the build menu, its ghost and blue reach ring; after building it, the burning cottage was doused with under 5 minutes left (after a reload: hot reload kept the old rules). **Not seen in the browser**: the "Fire at the …" toast (no fire spread on the tick I set up) and a fire spreading live.

- Winter sickness (2026-12-21). Probe: six level-2 cottages (34 residents) and a quarry, a winter with no wood: ill residents peak at 7 (about 20%) untended and 4 with a level-1 herbalist; the town is clear a few ticks into spring. Tests: a cold winter makes people ill, the ill never fill a job, and the mood factor matches the share ill; warm homes and other seasons stay healthy; a herbalist cuts the total sick-time by more than a quarter; sickness clears in spring; online equals offline with people ill at the end. Browser (save edited into winter, 7 ill, a herbalist added): 🤒7 in the top bar; the herbalist with no road shows the idle warning, and once a road was laid its panel showed "Tends up to 6 ill · Ill in town now 7" with 2/2 working; the mood panel showed "Sickness (7 ill) −3". Found and fixed in the browser: an empty fire box on idle buildings, and a blurb that still said "twice as fast". **Not checked**: a phone layout of the care panel.

- Spring floods (2026-12-21). Probe over 20 maps (a riverside farm, a riverside cottage and an inland cottage on each, one spring): 1.4 floods per spring on average (0 to 2), the inland cottage never flooded, no level lost. Rough balance for a riverside farm: about 40 minutes idle in spring against ×1.3 for the rest of spring and all summer, about even; riverside cottages only lose, which is what levees are for. Tests: riverside floods together, inland never, no level lost (10 maps); none outside spring; a flooded building makes nothing, cannot be upgraded, "2 flooded −4" in the mood, dry after 30 minutes; silt gives ×1.3 and ends with summer; levees beside riverside buildings mean no floods and no silt; online equals offline with silt in play. Browser (save edited into spring with a flooded farm and cottage): water under both, 🌊2 in the top bar, the farm inspector showed the banner, Grain +0/h, "riverside, no levee" and "Flood silt ×1.3 until autumn"; a levee placed beside the farm drained it when it finished, kept its silt, and left the cottage out of reach flooded. **Not checked**: the bluer water colour after the last tweak, the flood toast (no tick fell while watching), and the walker fix by tracking one walker over time (only a still glance: all walkers in three-quarter view).

- Build bar and info card (2026-12-21). Browser: bar measured 690 × 136 px in all five tabs at 1280 px; the Woodcutter card at 1280 px and at 375 px. No save change (nothing was placed).

- Bridges (2026-12-21). Tests: three different neighbours, the same for one seed and different for another; a bridge needs a Trading Post, takes its cost, never mutates, is written in the chronicle, cannot be built twice; route volume limits; one route sends 40 and returns the value +15% in netRates; online in 10-minute steps equals one offline hour; an unstaffed post runs no route. Browser (copy of the save, saving paused, 1280 px): the Trading Post sprite on the map; the Neighbours panel from the menu with three towns; building a bridge took the cost, showed the message and set the route to 1 load and "trading". **Not checked**: the inspector button, the panel on a phone, goods actually arriving over an hour in the browser.

- Districts, decorations, chronicle (2026-12-21). Tests: district bonus matches the count of working neighbours within 2 tiles for five woodcutters round the ring; one statue gives "Town beauty +2", ten hit the +8 cap, none gives no factor; the chronicle stamps "Year 1, summer", keeps the last 80, and `advance()` writes a finished study. Browser (copy of the save, saving paused, 1280 px): the Decor tab with all five; a banner and a statue built and drawn; the third build was refused because both builders were busy (correct); "Town beauty" in the mood panel; the chronicle panel from the menu, newest first. **Not checked**: the District row in the inspector (that save has one farm and no woodcutters), and the flower bed's look.

- Visitors (2026-12-21). Tests: over 8 hours 3 to 11 visits, each on a tick and 20 minutes long; online equals offline over 8 hours (wood and the visitor); each kind's effect, refusals (gloomy town, full store, nobody visiting, wolves cannot be sent away); wolves only in autumn and winter (30 maps). Browser (copy of the save, saving paused): the merchant card with cost, goods and time left, the 🐪 bubble over the Town Hall; with planks full, "No room in storage" and Buy disabled (found here and fixed); the wolves card with no Send away; Hire hunters showed its message and cleared the card. **Not seen**: the 🐺 bubble over a woodcutter (that save has none), and a visitor arriving live.

- Goals and warnings (2026-12-21). Tests: a new town starts on "Build 2 cottages", unmet until two cottages work, then the claim pays 100 coins and the next goal appears; refusals; every goal reads on a new town; warnings only in the last 30 minutes and only when needed (no well: warned; with a well: none; 10 wood against 8/h in late autumn: "lasts 1.3 h"; 100 wood: none). Browser (copy of the save, saving paused): the card with 2/2 and Claim lit; claiming showed the message and the next goal at 0/2; with the season clock moved to 20 minutes before summer, the warning "Summer in 20 min: fires start in wooden buildings..." above the card. **Not checked**: the card on a 375 px phone (it was checked at 628 px).

- Research (2026-12-21). Tests: a study pays its cost, never mutates its input, is not done 1 ms early and is done exactly on time, then farms make ×1.15; refusals (Town Hall level, prerequisite, busy, already studied, cost); stopping returns half; offline equals online across a study finishing; every effect checked (storage ×1.25, +5 mood, a cottage 4 tiles from a well covered only with Bucket Chains, firewood ×0.7, care ×2, winter fishery ×1.25 instead of ×0.6). Browser (save copy, saving paused): the 📚 button and blue dot, the panel as one list at 628 px and three columns at 1280 px, starting Crop Rotation took 150 coins and 50 grain, showed the message, a progress bar with 9m 59s and disabled the other studies. **Not checked in the browser**: the finish message (10 minutes; unit-tested), and the longer well ring.

- Fishery (2026-12-21). Tests: refused inland ("Must be built on the riverbank"), allowed on the bank; on a map where a bank spot touches the starting roads, an hour's catch in autumn equals summer and winter is ×0.6 of it; cottages on fish alone are fully fed, on both eat equal amounts and get "Varied food +5", with a little bread eat it all and fish covers the rest; an old save with no fish runs (no NaN). Browser (your save with 200 fish added): the top bar showed fish 199 at −18/h and bread's rate went from +4/h to +22/h; the Fishery in the build menu, its ghost and placing it on the bank; a cottage's panel showed Bread −3/h and Fish −3/h. **Not checked**: the fishery's own inspector once finished, and fishers on the map (none yet: the fishery shows no worker figures, like the bakery).

- Harvest fair (2026-12-21). Probe (a level-2 farm and bakery making 112 grain and 64 bread an hour): the fair asked for 290 grain and 190 bread for 2,295 coins, against 190 to 330 coins for the three ordinary orders on the board at the same moment. Tests: no fair before autumn, then one posted at autumn's start for grain and bread; it pays more than 1.4× the best ordinary order per unit of value; delivering it pays the goods, coins, +5 reputation and a 2-hour festival, and it does not come back until next autumn; it needs the goods and is gone when autumn ends; a town away all autumn misses it. Browser (save set to turn autumn 20 s after load): the arrival message, the "🍂 Fair" button, the fair card at the top of the board (Deliver disabled with 11 of 115 bread); with bread added, Deliver gave +2,945 coins, reputation 1 → 6, a 120-minute festival, bread 500 → 385, and the card and button went back to normal. **Not checked**: the fair card on a phone.

### Caravans, verified

- 4 tests (send and return, every refusal, guards and robbery rate, price slots); 110 tests in total.
- Browser, on a copy of the owner's save with a Trading Post added: the panel listed the four markets (Sunreach locked at TH4), sending 400 wood to Saltmere showed 695 coins due in 2h and 1/2 on the road; a copy with a caravan due in 12 s showed the toast "The caravan is home from Saltmere with 695 coins". Save restored (36 buildings, backup cleared).
- Not seen: a robbed caravan's toast, the guards checkbox in use, or the locked-price display after a price change.

### Wonders, verified

- 3 tests (one per town and TH gate, each bonus incl. fire switching it off, taxes really rise); 113 in total.
- Browser, on a copy of the save with all three added: the sprites draw on the map and the Wonders tab lists them (Colossus and Observatory locked at TH4). Save restored.
- Not seen: the "Wonder" bonus line in the building panel (clicks kept landing on other buildings); building one through the normal place flow.

### Land, verified

- 2 tests (start land, refusal outside, buying, price rising, adjacency, old-save derivation, the Town Hall cap); 115 in total.
- Browser, on a copy of the save: land mode shades the outer ring and shows 16 gold plots tagged 600 / 150 / 80; tapping one paid 150 stone and 80 planks and showed the toast. Save restored (36 buildings, no `land` key).
- Not seen: a red ghost when placing outside the land (covered by the placement test).

### Weather, verified

- 2 tests (slots and season tables over 2000 slots, rain and storm multipliers, a lightning fire and `lightning.at`, no strike mid-storm); 117 in total.
- Browser, on a save copy shifted into a summer storm: grey sky and rain drawn, the chip tooltip read "Weather: Storm (Outdoor work 25% slower; lightning may strike), 1h 31m more". Save restored (epoch unchanged).
- Not seen: a real lightning strike's flash and toast, the rain sound, snow weather.

### New-game options, verified

- 2 tests (each island's terrain over 20 seeds: Wildwood >1.4× forest, Highlands >1.5× rock, Lakeland +40 water tiles; the town site clear on every island; difficulty start goods, fire ×1.5, raids fewer on Gentle and more on Harsh); 119 in total.
- Browser, with setItem and removeItem paused: the dialog shows four islands and three levels; founding Wildwood/Harsh gave 360 coins, 180 wood, 90 stone and a forest-heavy island. Save restored (seed 7, 36 buildings).
- Not seen: Highlands and Lakeland in the browser.

### Social features, verified

- 8 tests in src/server/social.test.ts (towns and visits hide stores; one help per town per day and the daily caps; guild create/join/duplicate/leave; one buyer per offer, settled once; one invite per player, rewarded once; the city-side commands; guild tax cap). 127 in total.
- Browser: the game loads unchanged; `POST /api/social` answers 503 "Neighbours are not set up yet".
- Not seen: the panel itself, which needs Clerk and Neon keys. The SQL store has not run against a real database.

### Windmill sails, verified

- Re-baked: only bakery.png and the manifest changed (62 sprites); the bakery pin is at (-32.3, -95.7) with u (44.9, 22.4) and v (0, -55).
- Browser on the user's save (nothing written): the sails sit on the cap's hub, and two zoomed frames a moment apart show the blades at different angles.

### Settings, verified

- Browser on the user's save: the panel shows four sliders, the track list (Medieval Castle Loop chosen), and two display switches; a real click turned villagers off (stored `villagers:false`) and the map showed none; the mp3 was fetched (200). The display setting was removed again afterwards.
- Not checked: hearing the track (no audio in the test browser), or that the loop is seamless.

### World map, verified

- 3 tests (places are the same each time, markets at trip-proportional distances and locked by Town Hall, players at fixed wrapped spots, caravan position at a quarter and half of the trip); 130 in total.
- Browser on the user's save: map opened from the menu; zoomed out it shows all four markets with Sunreach locked; tapping Saltmere then "Send a caravan" opened the Trade panel.
- Not seen: other players on the map (needs accounts), or a caravan marker on the road (the user's save has none out).

### Workshop pace, verified

- 2 tests (rush ×1.3 out and in, careful ×0.8 out with fewer inputs per item, rush fire ×1.6, mood −1.5 and the −8 cap, steady again, input untouched; careful refused without inputs, Town Hall refused, repeat refused); 132 in total.
- Browser on the user's sawmill: Steady +40 planks/h from −80 wood; Careful +32 from −48; Rush +52 from −104; the pace row and its explanations show. (The save was written during this check and then restored from the backup taken just before it: seed 7, 36 buildings, no pace, seasonEpoch unchanged.)

### Save files, verified

- 1 test (a downloaded save loads with the same buildings and is caught up to now; a broken file is refused); 133 in total.
- Browser: both buttons show in Settings; the select options measure rgb(15,23,42) behind rgb(231,229,228).
- Not clicked: the download and the file picker (the test browser cannot pick a file).

### Events with choices, verified

- 4 tests (same seed gives the same dilemma; answering pays and writes the chronicle once and leaves the input alone; unanswered runs out into the last option; a modifier applies only to its types and only until it ends); 137 in total.
- Browser on a copy of the user's save with a feast dilemma: the card shows both choices with costs and effects; "Hold the feast" is disabled at 25 bread (needs 120); "Not this year" closes the card and toasts its outcome. Save restored afterwards (36 buildings, no dilemma, backup cleared).

### Neighbour requests, verified

- 3 tests (requests are for goods the town makes and repeat for the same seed; delivering pays, +1 friendship, ×1.03 route, next request; a lapsed request costs a heart and writes the chronicle); 140 in total.
- Browser (user's save): the Trade panel shows a request under each of the three towns, e.g. Ashford: send 110 grain for 690 coins, 23h 59m left. Deliver not clicked.

### Fine goods, verified

- 1 test (2% of a sawmill's planks; ×2 careful, ×0.5 rush; none from a woodcutter; selling 5.7 gives 5 × 40 coins; selling none refused); 141 in total.
- Browser (user's save): the Trade panel shows the fine goods row; the save's `fine` rose from 0 after a reload. Selling not clicked; a caravan with fine goods not sent.

### Town paths, verified

- 1 test (refused below Town Hall 5; trade ×1.15 pay; can't choose twice; craft cost rounded to 5 and charged by `upgrade`; faith +6 mood factor and chronicle); 142 in total.
- Browser on a copy of the user's save raised to Town Hall 5: the card shows the three paths; Craft (with the confirm accepted) closes it and toasts. Save restored (Town Hall 4, no path).

### Map animations, verified

- Browser (user's save): the sawmill bench and blade draw at the front; two canvas grabs 120 ms apart over it differ in 800 bytes (spinning). On a copy set to winter with a festival on: bunting across the Town Hall square and snowmen by homes; the mine track and cart draw. Save restored afterwards.
- Not seen: the cart moving and the gulls — the test mine and fishery were not on rock or water, so they were idle.

### Villagers at night, verified

Browser with `edenPhase` 0.85: after 10 s the roads were empty except a lantern-carrier. Not measured: how many walked home versus timed out.

### World map rework, verified

- 4 tests (places on land and repeatable; markets within 40 units of their trip distance; sea at the corner and sea/grass/forest/hills/mountain all present; 60 players all on land, >55 distinct spots, spread over a third of the world; caravans halfway at a quarter trip); 143 in total.
- Browser: the overview finished in about 1.5 s; the home view shows forest, meadow, mountains and the seven places with labels; Whole world shows a continent with islands and a "7" cluster; tapping it zooms in. Snow line raised after the first look (too much white).
- Not seen: other players (needs accounts), pinch zoom on a phone, the search list with players.

### Town names, verified

- 1 test (name trimmed and collapsed; chronicle on naming and renaming; map label; same name refused; too short, too long and `<script>` refused; input untouched); 144 in total.
- Browser: the menu shows the accounts note; Settings shows the name field with Save disabled while empty. Not clicked: renaming the user's own town, or the new-city name field.

### First-time hints, verified

Browser: opening Research the first time showed its hint and stored `["research"]`; closing and opening again showed nothing. The test entry was removed afterwards so the owner still gets the hint.

### Phone install, verified

- Dev: /manifest.webmanifest returns name Edenbridge, 3 icons, standalone; the icons and /sw.js return 200. `npm run build` lists the manifest route.
- Not tested: installing on a real phone, and opening offline.

### Ranks, gifts, guild projects, verified

- 3 server tests: ranking; gift rules (self, coins, too big, one a day, next day allowed, claimed once, sender names) and the city side; guild project at trade value with overflow, level reported by myGuild, +3% taxes. 147 in total.
- Browser: the game still loads with the user's 36-building save. The Neighbours panel itself is not reachable without accounts, so the new tab, gift row and project bar have **not** been seen in a browser.

### Daughter towns, verified

- 1 test: blocked below Town Hall 10; same name and a 1-letter name refused; the new town has a fresh map, the new name, generation 1 with the ancestor, honours kept, extra coins, +10% on a farm's output; the cap at +50%; input untouched. 148 in total.
- Browser, on a protected copy of the owner's save set to Town Hall 10: the menu entry shows; the dialog lists what is kept and gained (+10%, 2,000 coins); Found is disabled until a name is typed; founding "Ashford" showed Ashford / Hamlet / 2,600 coins in the top bar with storage writes blocked. The save was restored afterwards (36 buildings, Town Hall 4, no backup, not patched).

### Tile seams, verified

Browser, world map zoomed so ~40 tiles show: the largest column-to-column colour jumps (16 vs a median of 2.8) all fall between x 276–293, the town labels in the middle; none repeat at the tile spacing.

### Guided first hour, verified

Browser, new city in memory with storage writes blocked: the steward's welcome shows; "Show me" on the first goal entered build mode for the cottage with the Homes & roads tab pressed and the placing toast. The owner's save was untouched (36 buildings, seed 7).

### Advisor, verified

- 1 test: food at 0 gives a level-3 "build a farm" (no grain); a fire goes first with `fix: { id }`; the list is sorted.
- Browser, protected copy of the owner's save with bread and fish at 0: the bakery kept pace, so no food warning (correct by netRates); the card showed "2 tips" — 26 idle residents, and stone full at ~98k — and "Build a warehouse" entered placing mode. Save restored (36 buildings, 28 bread, no backup, not patched).

### Townsfolk, verified

- 1 test: Bram's three steps (goods, the wait, a needs-two-farms condition), the farm perk measured at ×1.1 through `outputMult`, the chronicle, nothing after the end, Ada locked below Town Hall 2, Ada's +5 mood.
- Browser with storage writes blocked: the owner's Town Hall 4 town shows Old Bram's card; Help took 30 planks (9,949 → 9,919) and Sister Ada came up next. Nothing was stored; reloaded after.

### Expeditions, verified

- 1 test: Town Hall 2 needed; cost paid; one party at a time; not back early; the find matches `expeditionFind`; over 2,000 rolls every kind appears and treks find rare goods > 1.2× as often; the last fragment finds the ruin (fragments 0, ruins 1, fine + 20).
- Browser, protected copy of the owner's save with scouts due back: the teal "is back!" card showed; "Hear what they found" gave "a scrap of an old map (1 of 3)". Save restored (36 buildings, no expedition, no fragments, no backup, not patched).

### Weather and sound, verified

- 2 tests (render/weather.test.ts): wetness 0 → 0.5 at 10 min → 1, then 0.5 half an hour after the rain stops and 0 after an hour; fog only at dawn, thinner in summer. 153 in total.
- Browser: mist at dawn measured on the canvas (mean luminance 106 vs 97 and spread 31 vs 36 at phase 0.02 vs 0.16, despite dawn's darker tint); roof snow seen on a protected winter copy of the owner's save after a full reload; the card column measured at 338 px of 889 with 395 px of content, scrolling. Save restored.
- Not verified: puddles and splashes on screen (no rain at the time; the wetness maths is tested), and none of the new sounds were heard.

### Fine crafts, verified

- 3 tests: recipes and `makesFine`; `printStudyMult` at 0, 3 and 10+10 levels, and level 0; old saves get glass and books. 156 in total.
- Browser: all three placed on a protected copy of the owner's save. Seen in their colours, with the advisor's no-road warning. Save restored (36 buildings, no backup, not patched).
- Not seen: the furnace, glints and paper line while working (the test buildings had no road, so they stood idle).

### Save protection, verified

- Browser: a save with `buildings: null` showed "Your town would not load". 4 s later the save key still held the broken save (not replaced), and a rescue copy existed. The owner's town was then restored from the recovered copy: seed 7, Town Hall 4, 36 buildings, coins caught up from 1,003,384 to 1,003,457.

### Smoke and omens, verified

- 5 tests: omen → strike → end, and `nextOmenChange`; drought 0.4 unwatered and 0.9 with one well for two farms; none below Town Hall 3 or in spring; the advisor's siege warning with the watchtower fix; smoke 15 next to a smithy, 0 far off, 0 on the smithy itself. 161 in total.
- Browser: the owner's save (protected copy), shifted 25 minutes into a summer with a drought, showed: "A drought is coming. It strikes in 35 minutes. One level of well for every two fields keeps them watered. (0 of 1.)" Save restored.
- Not seen in the browser: the disaster while it strikes, the smoke line in a cottage's panel, or the grey smoke ring.
- Balance note: in the owner's town, the bakery and sawmill sit within two tiles of cottages, so those cottages now pay 5–10% less tax.

### Weekly and midwinter, verified

- 4 tests: the week snapshot and no expeditions below Town Hall 2; claim refused until met, paid once; a fresh snapshot when the week turns; the tree refused outside winter and allowed in it. 165 in total.
- Browser: the owner's save took its week-50 snapshot on load. The Honours panel listed buildings 0/4, levels 0/6 and townsfolk 0/2, each paying 1,600 coins and 2 reputation. Two trees on a protected winter copy, at night, drew with lanterns and a star. Save restored.
- Not done: claiming in the browser (nothing was met).

### Photo mode and level looks, verified

- Browser, on the owner's save: photo mode hid the interface (only Real time, Save picture and Done remained), the slider set `edenPhase` to 0.8, and `toDataURL` gave a 2.46 MB PNG; Done cleared the phase. Save picture itself was not clicked (it would download a file). On a protected copy with cottages at levels 5 and 8 at dusk: lit lantern posts on each, and flower boxes on the level-8 ones. Save restored.
- 165 tests; no new unit tests (rendering and UI only).

### World events, verified

- 2 tests: none before the epoch; the same event across each 48 h window, ending on the boundary; at least 4 kinds over 40 windows; outputs and mood as named. 167 in total.
- Browser: today (21 Dec) and the next window are quiet, so nothing shows; correct. With storage writes blocked and `Date.now` moved 4 days ahead, the season chip showed 🌾 with "Across the realm: A bumper year…" in its tooltip. After a reload, the owner's save was unchanged: real timestamp, 36 buildings, no strikes.
- First found: the open advisor lists only 6 items, so a level-1 world event was usually hidden. Hence the chip icon.

### Notifications, verified

- 1 test: built, fire, raid and expedition notices; nothing for an unchanged state; the expedition only once. 168 in total.
- Browser: Settings shows the Notifications section. The browser pane reports permission "denied", so clicking the switch exercised the blocked path: it stayed off and showed the help note; prefs saved `notify: false`.
- Not verified: a notification actually appearing (needs a browser where the owner grants permission), and on a phone.

### Merchants, verified

- 1 test: 40% of taxes with no luxuries, full taxes with all four, books used up, `luxTax` for a half-supplied townhouse is 0.7, class counts sum to the residents. The townhouse test is unchanged and still passes. 169 in total.
- Browser, on a protected copy: the build bar shows Merchant's House locked at Town Hall 7. A placed one without a road made the advisor say it had no road, and the inspector opened with its blurb. The first tooltip version counted it while the residents total did not (it had no road); fixed by counting from the analysis. Save restored.
- Not seen: a working merchant's house with the luxury line (needs Town Hall 7 and a road).

### Town laws, verified

- 2 tests: pass once, the excluded pair, the cooldown, Town Hall gating, guild charters only on converters, the chronicle; the tithe's mood factor and a cottage's taxes ×1.2 in the simulation (first written against the whole coin gain, which includes the Town Hall's own untaxed income, so it read 1.08). 171 in total.
- Browser, with storage writes blocked: the panel listed all eight with their mood effects; passing Long working days marked it the law, barred A day of rest, and started the 2 h wait. The save was unchanged and has no laws after reload.

### Specialised buildings, verified

- 2 tests: the level gate, the cost, ×1.25 grain, no second path, unknown path refused; an armoury raises defence and makes ×0.8 tools; a hunting lodge adds fish; an orchard adds exactly 3 beauty. 173 in total.
- Browser, on a protected copy with the farm raised to level 5: the inspector offered Granary farm and Orchard; choosing Granary took grain from +255/h to +318/h (×1.25), replaced the choice with the path's card, flashed the toast, and drew the sign board at the farm's corner. Save restored (farm back to level 2, no spec).
- Not seen: the other five types' paths on screen.

### The council, verified

- 2 tests: the Town Hall gate, an unhelped villager refused, Hale's +5%, Rook's marshal defence 10 × 4 × 3, moving Hale between seats, wages in `netRates`, emptying a seat; an hour's wage leaves the treasury and coins never go negative. 175 in total.
- Browser, storage writes blocked: the panel listed only Hale (the owner has not finished a villager's first step yet), seating him as steward took the top-bar coin rate from +231/h to +171/h (the 60/h wage at Town Hall 4). The save was unchanged; reloaded.

### Exploring, verified

- 2 tests: a seed with a ruin beside the start; scouting refused far away and while a party is out; nothing known before `SCOUT_MS`, the plot known after, the treasure paid, more land in sight; a grove boosts a woodcutter only once known and not a quarry. 177 in total (the ruin test first expected exactly +2 reputation, but an achievement added 1 more in the same advance).
- Browser, protected copy with 16 edge plots marked explored: thicker fog beyond the seen ring, site markers on the explored plots, the bar read "Tap a blue plot to scout it (2040 coins, 20 bread)". The blue scoutable plots were faint at 0.22 and are now 0.32 (not re-checked on screen). Save restored.
- Not seen: a scouting party returning on screen, and the treasure toast (there is none: it is written to the chronicle).

### Bandit camps, verified

- 2 tests: no camps below Town Hall 3; a camp found by stepping 12 h ticks stands until exactly `until`; raids ×>1 while it stands; a weak force loses its bread and the camp stays; four level-5 watchtowers win, pay ≥ 6 × strength, clear it, and a second attack is refused. 179 in total.
- Browser on the owner's town with writes blocked and the page clock 12 h ahead: the card "A bandit camp — raids ×1.5", 75 bandits against a force of 11, Attack greyed ("too strong", and the bread had run out in the simulated hours). Tents and fire seen on plot 41 after enlarging them. The black flag was not seen in the crop. Save unchanged.
- Not seen: a winning attack on screen and its toast; the two new notices.

### Diplomacy, verified

- 2 tests: alliance refused below 6 friendship, adds defence, refused twice, lapses after an advance with friendship 3; rivalry zeroes the route, base = max(20, 0.95 × residents) (the first test expected base < residents, but the 20 floor is larger than a small test town), the contest result follows the sizes, a second contest the same day is refused, the rival triples in 60 days, peace costs coins and clears it. 181 in total.
- Browser on the owner's town, writes blocked: every town shows "Alliance (1600 coins, needs ♥6)" and "Declare rivalry"; declaring Ashford (after the confirm) showed "They claim 45 people; you have 47"; the contest toast read "You beat Ashford, 47 to 45: +600 coins, +3 reputation", then "Next contest in 24h 0m"; Make peace removed the rivalry. Save unchanged after reload.
- Not seen: signing an alliance on screen (no town has 6 friendship in that save).

### Life about the town, verified

- No new tests (drawing only). 181 pass; tsc and lint clean.
- Browser on the owner's town (autumn): two spotted cows by the farm, a boat with a sail and a duck on the river. Fireworks with a festival set on a protected copy of the save: the first version drew a ring too faint to see by day; after thicker sparks with trails and plain blending by day, a ring of sparks showed over the river. Save restored (36 buildings, no festival, no backup).
- Not seen: sheep (no sheep farm in that save), fireworks at night, the winter skip.

### History, verified

- 1 test: one sample per season (a second advance in the same season adds none), six seasons give samples 0-5, year 1 has a gazette with a headline and a "Population a → b" line, year 2 not yet. 182 in total.
- Browser on a protected copy with nine made-up samples: five graphs drew, the load appended the real sample (Year 2, autumn); the gazette read "A year of building: 8 new works", population 29 → 42 (+45%), and chronicle lines from that year. Fixed after looking: the masthead said "The Town Gazette" (fallback now "Edenbridge", as the game uses) and the tally said "6 cottage" (now "Cottage ×6"); a "Year 0" button from my negative test seasons is now filtered. Those three fixes were not re-checked on screen. Save restored; it now has its own first sample.
- Not seen: a real gazette (the owner's town needs a full year of samples first).

### Undo and the rest, verified

- No new game tests (all UI). 182 pass; tsc and lint clean.
- Browser on the owner's town, writes blocked: R showed "Drag to paint roads", E the scouting bar, ? the shortcut list. A cottage placed from the build bar showed "↩ Undo Cottage" and builders 1/2; Ctrl+Z showed "↩ Undid Cottage", builders 0/2, chip gone. Settings: colour-blind toggle and "Large" text (root font 18.4 px, the whole interface grew). With the colour-blind pref written to a copy of the prefs, a real hover over open grass drew a blue ghost outline (pixels 49, 90, 157). Save and prefs restored (16 px, original prefs, no backups).
- Not seen: the orange cross on a bad spot; Copy pressed in the inspector; undo of a move, a demolition or a road stroke.

- Balance pass: about 1 minute for 4 towns × 14 days. Seed 42 on normal reaches Town Hall 6 on day 8.8. Seed 7 on normal stops at 5 (no reachable rock for a mine). `npm test`: 182 pass, 1 skipped (the balance run).


- Guided session in the dev pane, on a fresh town with the owner's save backed up and restored: "Show me" for a cottage marked a spot beside the Town Hall ring and moved the camera there; tapping the middle built it (600 to 540 coins). The mark then moved on, and a second cottage went there. After claiming, goal 2 read "Feed the cottages". "Show me" moved to the river, marked a bank spot, and said it needs a road; the fishery placed there. `src/sim/guide.test.ts`: the food goal comes second; `suggestSpot` passes `checkPlacement` for six starter types on three seeds; the bot following the steward is hungry at most 2 of its first 24 hours.

- Transfer codes in the dev pane (writes blocked, `window.confirm` replaced to record the question and answer No): Copy gave the toast "Transfer code copied (2,066 characters)". A code built from the stored save, pasted with line breaks every 70 characters, reached "Load this city (36 buildings)?". A cut-short code gave "damaged or cut short" and no question. The town was unchanged afterwards (36 buildings). `transfer.test.ts`: round trip, wrapped lines, smaller than the JSON, three error cases.

- Families on the owner's town in the dev pane: a cottage showed "The Elsworths, 6 living here" with two adults in masonry, three children, one retired elder, and "Wants next: A school". `families.test.ts` (7): same household every time, different between homes; lodgers in a level-3 home; ageing and a new generation after 72 years; every slot comes of age exactly once in 72 years, whether counted in one span or split in two; with a school the skilled count rises (capped by jobs), without one it doesn't; runs inside `advance` only when a year turns; wants and roles.

- Factions on the owner's town in the dev pane (Town Hall 4; writes blocked, backup restored afterwards): Council showed "Next vote when the year turns, in 2h 34m. No mayor yet." with Guilds 70 (leading), Farmers 45, Merchants 33. Backing the merchants gave the toast, Merchants went to 48, the button read "Backed this year", and the other two were disabled. Restored: 36 buildings, no backing saved. `factions.test.ts` (5): a farming town favours farmers; backing costs coins, adds 15, and can be done once a year; election only at a year turn and from Town Hall 3; a backing can swing the vote and is used up; mayor effects reach `outputMult` and `netRates` coins.

- Walls on the owner's town in the dev pane (writes blocked, backup restored): a dragged run of 8 walls drew as one joined wall with a corner. Tapping one showed "8 walls · 0 gates … The ring is open". Tapping the road in front of the Town Hall offered "Hang a gate here"; pressing it gave the toast, "1 gate" and "Take the gate down". Restored: 36 buildings, no walls or gates. `walls.test.ts` (5): no walls means no effect; a closed ring gives share 1, 15×TH defence and a 0.5 take multiplier; a gap opens the ring and a gated road closes it; a walled town loses half as much in an overrun raid; walls are placed instantly, a gate costs 30 stone and comes off again, and it needs a road at Town Hall 3.


- District health: the owner's layout run through `homeHealth` in a scratch test (deleted afterwards). Crowd counts were 3, 3, 3, 2, 1, 0; town risk 0. In the dev pane a cottage showed "Street health: Good · 1 home close by (not crowded) · ✗ well · ✗ drain". `health.test.ts` (4): a 2×2 block isn't crowded; in a crowded block, risk falls with a well and is 0 with a well and a drain; across 60 spring ticks an unserved 16-cottage block falls ill and a served one doesn't; Wants next asks for both.

- Night market on the owner's town in the dev pane. With writes blocked and `Date.now` moved 18 minutes on, the card showed "3 lots" and opened to wool, ale and cloth with "until dawn (5m 30s)" and 12%. Buying the ale gave "+150 ale from the smuggler, and nobody saw", the button read "Bought", and the odds rose to 20%. After restoring: 36 buildings, ale 0, no `smuggler` saved, clock back to real. `smugglers.test.ts` (5): night window and edges; three distinct, deterministic lots; closed by day and below Town Hall 2; each lot once a night, a caught deal costs reputation and goods, a clean one delivers, and the caught rate over 180 deals is between 10% and 32%; odds rise within a night and reset the next.

- Carts: the owner's layout run through `cartRoutes` in a scratch test (deleted afterwards) gave 4 routes: grain farm→bakery 12 tiles, planks sawmill→store 6, stone 3, bread 2. In the dev pane the page rendered with no console errors. At this pane's size I could not pick out the carts by eye; that check is still open. `render/carts.test.ts` (2): a wood route exists, is all road tiles, moves one tile per step, and is cached; a cart is both laden and empty over two minutes and stays within a tile of its path. The sounds were not heard: the pane has no audio check. tsc only proves the calls are wired.

- `server/rivalry.test.ts` (7 tests), against the memory store:
  - war standings rank 4 guilds by the week's gifts; last week's 1st and 3rd givers are paid once; 4th place and a member who joined afterwards get nothing;
  - the prize is coins by Town Hall level plus reputation, once;
  - auction: own-lot and under-start bids are refused; 100 then 105 accepted, 104 refused; the beaten 100 is refunded while the lot runs; after the end, the buyer gets the goods and the seller 105, each once; unbid lots come back; at most 3 open lots; no coin lots;
  - relief needs a plea, is once a day per sender, is collected once, and the plea lapses after a day;
  - the game commands move goods and coins as stated.
- **Not verified:** the Postgres SQL (no database yet; the CTE bid is untested against real Postgres) and the three tabs in a browser (the panel needs sign-in). Both wait on the owner's server setup.


- `game/midwinter.test.ts` (4): the calendar edges (17 Dec no, 18 Dec yes, 2 Jan yes, 3 Jan no; 13 days left on 21 Dec); one gift a day, growing, starting over the next year; feast refused without goods, otherwise +2 reputation, festival time, once a day; the tree refused in summer outside the festival and allowed during it. `render/midwinter.test.ts` (2): a home gets 5 or more lantern fills and extra light during the festival and none without; a quarry gets none.
- In the dev pane on 21 Dec 2026, on the owner's town: the card showed "13 days left" with a gift and a feast. 282 canvas pixels within ±40 of the lantern colours. Light snow is visible. Opening the gift (writes blocked) gave the toast "A Midwinter gift!" and "Today's gift is open"; the save was restored (36 buildings, no `midwinter` saved). The sleigh bells were not heard.
- **Edited an existing test:** `features.test.ts` "midwinter tree" used T0 = 1 January, which is now inside the festival. It now steps past the festival before checking winter-only placement.

- `game/marsh.test.ts` (3): over 20 seeds, about 1 in 6 plots are marsh and none are in the first land; placement on wet marsh is refused with "Marsh"; draining costs the stated coins and more each time, works once, then placement is allowed; a farm on drained marsh gets 1.25 and a quarry 1; draining unowned land is refused; an old save's farm on marsh counts as drained. All 230 earlier tests still pass with marsh blocking placement, so no existing test placed on marsh.
- Dev pane, owner's town (seed 7): marsh plots 0, 7, 17, 24, 46, 47; 46 and 47 are next to their land. With the camera on plot (6,5), the olive tint and reed tufts were visible; the puddles are faint. Not done in the browser: buying and draining (it would spend the owner's coins), and the land-mode drain tag.

- `game/council.test.ts` (2): after 4.5 hours Hale is Seasoned, his steward and treasurer skill are +1, `councilWorkMult` follows, and there is a Chronicle line; Legendary after 31 hours with no next rank; no hours without a seat; hours are kept across a seat change (5 h + 1 h = 6 h). In the dev pane the Council panel shows the new line. The owner's seats are empty, so no ranks show on their town.

- `game/story.test.ts` (4): chapters open at their Town Hall level only when the goals are done, or one level later otherwise; a goods stage takes exactly the goods; a needs stage refuses until it is met; an ending advances to the next chapter, writes the Chronicle, and gives bakeries ×1.1 in both `storyOutputMult` and `outputMult`; the mood and defence perks add up; nothing is open after the last chapter. In the dev pane the owner's town (Town Hall 4) shows "🌉 The Old Bridge, 1 of 3" with the stone and plank cost and Send enabled. Not pressed, to keep the owner's save.

- `game/heirlooms.test.ts` (2): the chosen heirloom is kept, farms get ×1.15 and quarries ×1; there is a Chronicle line; the same heirloom is refused a second time; a second generation has both heirlooms and `defenceOf` rises by exactly 15 at Town Hall 1; founding without one still works; the bell gives +3 mood. **The dialog's heirloom picker was not seen in a browser**: it opens only at Town Hall 10, and the owner's town is at 4.

- `game/challenge.test.ts` (4): the same seed, island and goal all week, a different seed each of six weeks, with more than one goal among them; the purse is added; no story chapter opens; the town is current this week and not next; a plain town is not a challenge; the goal time is recorded once (60,000 ms) and kept after the coins are spent; no achievements are earned.
- Dev pane, with the owner's save backed up and writes blocked: the menu showed "🏁 Weekly challenge town"; the challenge town opened ("Challenge, week 51", 3,100 coins, goal "Put up 20 buildings", 0 / 20, clock running, ends in 148h); after the fix, no achievement toast; "Back to my town" showed "Home again" with no raid toast. The save was then restored and checked: 36 buildings, Midwinter gift unopened, no challenge marker, no backup, not patched.

- `game/timelapse.test.ts` (1): the first buildings come out in id order even when the array is reversed; at least one is always shown; past the end, all are shown; the input is not changed. In the dev pane, on the owner's town: 13 of 36 showed only the Town Hall and starter roads, and 31 of 36 showed the cottages and farm. Photo mode was closed afterwards.

- `game/crest.test.ts` (4): codes round-trip; empty, short, long, out-of-range, non-string and HTML-ish codes are refused; seed crests for 49 seeds are valid, with the second colour and charge colour differing from the field and a charge always present; `setCrest` sets a crest without changing the input; a junk code falls back to the seed crest; `profileOf` keeps a valid code and nulls an invalid one; `worldPlaces` carries the home crest and a valid player crest, and drops an invalid one.
- Dev pane (1280×800), owner's town: the 30-pixel badge by the name has 140 gold and 112 red pixels; the designer shows the seed crest (gold and red per bend, 🌾 on green), and the preview changed to banner, quarterly and lion (then Cancel, not saved); the world map crest was measured as above. Not checked: guild member lists (need accounts) and the SQL column on Neon.

- `server/convoys.test.ts` (4), on the memory store: a caravan takes `convoyHours`, shows on the road halfway, cannot be claimed early, is claimed once on arrival and then leaves the road; sending to yourself, to an unknown town, coins, over 1,000, fractions and a fourth caravan in a day are refused, and the next day is allowed; positions move along the straight road and vanish outside the trip; halls are made only for guilds with members, with the right name and member count, near their towns' middle.
- The offline world map still draws every place and the home crest (fillText recorded in the dev pane). **Not checked**: the Neighbours caravan form, halls and moving wagons in a browser, and the SQL. All need accounts (SERVER_SETUP steps 1–3, then re-run db/social.sql).

### Blender models (2026-12-21)

- `npx tsc --noEmit`, `npm run lint` clean; `npm test` 254 passed, 1 skipped.
- Rebake: 17 new PNGs; `git status` showed no existing sprite PNG changed, only the manifest. `hopfarm` and `hopfarm_bare` both anchor at (110, 126.3) after moving the winter straw heaps inside the pole grid (they were 5 px apart before).
- Browser, production build on `localhost:3005` with a generated test town (separate origin; the owner's save on :3000 untouched): seen on the map by day and at dusk: Merchant's House, Glassworks, Jeweller, Printing House, stone and gold statues, barn on the farm, shed and sheep in the pen, grazing sheep and cows outside, hop garden, gardens and flower beds. All 17 sprite files load (200/304). No console errors apart from the service worker (below).
- **Not seen:** boats and ducks on the river (same drawing helper as the sheep and cows, and their files load), any winter look (`hopfarm_bare`, snowy garden, roof snow on barn and shed), a statue's level-4 swap happening live, and the vector fallbacks after the change. The service worker would not register in the browser pane at all ("unknown error when fetching the script"), though `/sw.js` returns 200 with the new cache name. It is unknown whether it registers there on `main` either; the handover never recorded a registration.

- Hide and show checked at 375×812 in the dev pane: hidden, only the pill sits under the top bar and the town is clear; the choice survives a reload; the pill brings the cards back. Not checked on a real phone.

- Phone interface (2026-12-21, dev pane, emulated touch): 375×812, 320×568 and 740×360. Strip 28 px and tabs 48 px. Each sheet measured at most 406 px of 812. Scripted: every town and world item in More opens its sheet or its placing bar (World map, Neighbours and the Game group were not opened); Done leaves a clear map; Show me closes the sheet and marks the spot. Seen: a tapped Town Hall slides clear of its sheet, a cottage was placed, a scripted pinch zoomed out. Desktop at 1280×800 looks as before. Not checked: a real phone, large text size, a town with many luxuries (the strip should scroll sideways).

- One tab at a time: 8 tests with a fake lock manager. In two pane tabs, saves in 5 s were 5 and 0, then 0 and 6 after **Play here** (before the fix: 5 and 5). A placed cottage survived a reload and moves between tabs; reloading the playing tab kept the town; leaving it opened the town in the other. Not checked: a real phone, Safari or Firefox, the page without Web Locks (test only), or cloud sync (accounts are off).

### Blender props and map blending (2026-12-21)

- Seen in a production build on a test town: winter by day and night and summer, with the snowman, Midwinter tree, lanterns, lamps, braziers, bunting, pennants, carts, mine cart, saw bench, furnace, paper line, scaffold, wall and gate, farm, hop garden, sheep farm, garden, bandit camp, reeds, boats. World map at home, at a coast and forest border, zoomed in, and whole: no steps, no square edge.
- Tests: 6 new (retries, sprite keys, hashes, service worker).
- **Not seen:** a real phone, Safari or Firefox; the service worker in a real browser; frame time (the pane was hidden, so the measurement never ran).

### Smooth ground (2026-12-22)

- Tests: wet and dry agree with the tiles at every tile centre (4 islands, 2 seeds); fewer than 5% of bank joints turn by more than 60 degrees; no jump between neighbouring texture pixels over 85 of 255 (a hard edge is about 110).
- Seen in a production build: whole island, river, forest, rock, marsh, waterfall, winter, and the grid while placing.

- Orchards: `src/game/orchard.test.ts` (seasons, bloom, treats, old saves, online equals offline); looked at in spring, autumn and winter on the test town.

- Stables: `src/game/stables.test.ts` (grain and crew needed, trip times, one race a year online or away, preparations, 200 seeded towns for fairness, replay order); the replay was watched to the finish.

- Tavern: `src/game/heroes.test.ts` (offers, hiring, leaving while away, rooms, every skill). Hired two in the browser, on a desktop and a phone width.

- Harbour: `src/game/ships.test.ts` (seasons, the same online or away, buying, loading, settlers, curiosities, river sites on three maps). In the browser: watched the ship arrive, moor and leave, made every trade, and saw the new buildings on a winter night.

- Desktop interface: `src/game/stores.test.ts`. In the browser with a test town at 1440×860 and 1024×680 (also at 130% text), and on a phone at 375×812: the bar stays one row, and the panels, shortcuts and Escape order work.

- World map art, production build with a test town at five spots (seeds 7, 825, 840, 43, 523): coast, hills, forest, mountains, snow, meadow; default zoom, close up, far out and whole world at 1280×860, and 375×812. Frames while the map fills: 5 to 26 ms, then about 5 ms; the first view is complete in about a second. A test checks 40 seeds for towns closer than 13 units. Not seen in a browser: other players' towns, guild halls and player caravans (they need accounts); a real phone.

- Production build with a test town at 1280×860, 1000×700 and 375×812: map in summer, autumn night and winter, whole world, a boat and a wagon on their way, exploring, sending a boat, museum panel, animals. Map frames on the phone size: 1.6 ms median, 2.9 ms at most, on this computer. 14 tests for the new rules. Storm and falling snow on the map seen at 900×640. Not seen in a browser: explorers, wagons and boats coming home (tested as rules only); the commands through the server; a real phone.

- Tech tree: `research.test.ts` checks the tree's shape, that it can be walked to the end, both study slots and every new effect. Looked at in the browser at 1280×860 and 375×812.

- Festivals: `festival.test.ts` (cost, bonus, the filling square, the takings, that no plan pays for itself in coins). In the browser: stalls, dancers and crowd on the green, the planner on desktop and phone, and holding one from the phone panel. The end-of-festival message was not seen on screen.

- River: `river.test.ts` (crossing joins the far bank, one missing span cuts it off; mill and barge bonuses by level, crew, reach and winter). Looked at in the browser by day and night. Not seen on screen: a merchant ship passing an open span.

- Townspeople: 4 tests (everyone has a name and home, nobody twice, the same after the town grows, urgent thoughts first). Tapped and followed in the browser at 1280×860 and 375×812; not tried on a real phone.

- Rival lord: 7 tests (start conditions, every chapter by itself, tribute, spy, preparations, a lost and a won siege). In the browser: the camp and trebuchets, the siege card, the spy hunt and accusation.

- Balance, day 10, six towns: Town Hall levels summed 31 before and 35 after; no hour without food in any. A swing of a level or two in one town is noise, so read the 31 to 35 as a small gain, not a precise one. The bot buys no wonders, festivals or heroes, so its pile of coins (40,000 to 130,000) overstates a player's.

- Army: 15 tests (both rings, training limits, rations, hunger, camp won and lost, casualties never exceed the force, raid and siege forecasts equal the result, strongholds). Measured with full beds: power about 57 at Town Hall 3 against a camp of ~53, 146 against ~74 at level 5, 227 against ~105 at level 8, which is why strongholds exist. In the browser, desktop and phone width: the panel, two marches, the battle to its end, the raid card. The siege battle view was not watched, only tested as rules.

- Marches: 10 tests (half-way fight, homecoming, relic, already explored, beaten, one long absence equals many short looks, defence without them, robber odds, bounty, half takings, server orders). Watched in the browser: the march card and the caravan choice at 375x812, a caravan really sent, the march and the escort on the map, both new battle views. Not watched: a real phone, and a lost fight's battle view.

- `wings.test.ts` (2 tests: right heading, never an unbaked one); the asset test covers the 21 `fly_*` sprites. Watched in the browser at 628x889: gulls over a shipyard, bees at the hives, a flock of seven swallows, fireflies at night. Not watched: a real phone.

- `herd.test.ts` (2 tests, on three islands with farms packed close): no animal is ever on a building, water, trees or another's tile over 400 s, and none jumps, slides or walks sideways. Watched in the browser at 628x889 with a farm, stables, houses and shipyards close together. Not watched: a real phone, the lord's camp, a fair.

- Paths: 2,752 positions of working people sampled over 27 s in a crowded test town, none inside another building. No walk in that town needed a corner; the detour itself is covered by `routes.test.ts`, not watched.

- Livestock: 8 tests in `livestock.test.ts` (old saves unchanged, half a herd gives half the output, hay 25 grain an hour for 6 cows and 10 sheep, births and losses, wolves). In the browser: buying 5 cows took the herd from 45 to 50 of 54 and cheese from 76 to 84 an hour.

- Watch: 6 tests in `watch.test.ts` (over 400 ticks fewer than 20% of thieves are caught unwatched and more than 75% watched), 2 in `patrol.test.ts` (rounds keep to the road, no jumps). Seen in the browser at night: lantern on the road, caught thief by the watch house, panel.

- Theatre: 4 tests in `theatre.test.ts`, 1 in `stage.test.ts` (players stay on the stage, never closer than 0.15 of a tile). In the browser: The Miller's Three Hats raised for 80 coins and 8 cloth, +7 mood in spring, 40 on the benches, 160 coins due; seen by day and night.

- Siege and walls: `engines.test.ts` (7) covers cost, room, softening, crews, the longer march, engines lost, camps, ballista defence and spread, and both wall grades. In the browser on a test town: 90 walls in three grades, ballistas on every side, 35 pieces strengthened for 720 stone and 144 planks, and the march planner with 3 catapults (45 bandits counted as 31).

- Settlement: `colony.test.ts` (7) covers founding, feeding, growing, hunger, building up, trades, the map spot, the server commands, and that one long absence gives the same result as many short steps. In the browser on a test town: valley found, town founded and fed from its card, and a grown town looked at on the map.

- Balance, 10 days × 6 towns: Town Hall levels on day 10 summed 37 with the merchant, 41 with the better quarry; coins 1,800 to 15,000; no hour without food, no strike. `game/merchant.test.ts` (3). Browser: Trade panel, prices, a purchase of tools.

- Streets: `game/streets.test.ts` (4): a street then the town, stores and Town Hall limits, home harmony +10 and workshop ×1.10 on flagstones. Browser at 628×889: both surfaces, lamps, panel, paving the town.

- Water: `game/waterworks.test.ts` (3): over one road but not two, a fed fountain as well and drain, a dry bathhouse idle. Browser at 628×889: arches over a road, water wheel, baths with steam, both panels.

- Rooms: all six opened in the browser (tavern, school, smithy, bakery by day; a home by night), at 628×889 and 1400×860; tapping a person and the name chips. `inside.test.ts`.

- Weddings: 8 tests (`weddings.test.ts`), among them one that plays until an eldest child takes the family trade, and one that compares one long absence with hourly visits. In the browser at 628x889: the invitation card, giving the feast, the churchyard scene, the chapel's panel and its inside.

- Hunting: 9 tests. Measured on two test towns over 10 days, before the bag was raised from 0.45 to 0.6 an animal a hunter: 7 hunters on a fair share left the woods 83% full; 14 taking all they can emptied them in 6 days and brought a pack of 6. In the browser at 628x889: the lodge, its panel, the orders, three wolves and three boar walking.

- Settlement: 7 tests, among them no soldier lost between guard, wounded and home, and six days in one step matching hourly visits. In the browser: the notice, the planner, the guard on its way, the tax argument at 628x889; the map card, banner and battle replay at 1400x860.

- Settlement probe (20 days, 4 maps, load value a day, village tier): fair and ignored 2,412; light and ignored 4,315; fair with help and 14 spearmen 5,007 (4,476 with no guard, measured under the old tax numbers, which do not change fair); heavy all the time 3,749; turning heavy and light by mood 6,030. The 14 spearmen held every band and lost 0.5 men in 20 days; 24 at the top tier held all and lost 5.3.
- Balance, 10 days x 6 towns: Town Hall levels summed 42 with the new features, 40 without any of them, 42 without the lodge; no hour without food, no strike. That is within noise: the features neither slow a town nor carry it. The bot built a chapel in one or two of the six towns and posted a guard in one, so the chapel rests on few samples. The forest stayed at 100% in every run, so wolves were not exercised by the bot.
- Browser (628x889): cards for a new baby, a child's trade, a family favour and a settlement fire read well; sending planks closed the card.

- The barge: 6 tests in `packet.test.ts`; seen in the browser loading, moored, coming home with a keystone, and lying in the ice in winter. Balance (6 towns, 10 days): with it Town Hall sum 43, people 416, net coins/h 2928; without it 42, 425, 3155.

- Quests and jobs: 5 tests in `jobs.test.ts` (sixty swaps at Town Hall 2, 5 and 10; a town with no land), more in `story.test.ts`; the bridge step played to the end of its chapter in the browser at phone size. Balance with jobs: Town Hall sum 41, people 420, coins 3115; without: 43, 416, 2928 (chance). The bot does not chase jobs (3 to 9 done in ten days), so pay for an eager player is untested.

- **Endgame systems:** 491 tests pass. Balance, six towns over ten days, with against without finds, favours and park: Town Hall sum 46 against 42, people 420 against 423, net coins/h 3299 against 3128. Finds paid about 30,000 coins a town over ten days, to a bot that looks every hour day and night. Seen in the browser: picking up a find, giving goods, the town board on desktop and phone, building a pen, the park with six kinds, finished cathedral and palace, giving a stage its materials, chapter 6's card and its Expeditions button.

- **Late game (six towns, bot playing every hour, 24 days):** Town Hall 10 on day 10 to 23; every town started great works, four finished at least one within 24 days, and one finished all three by day 20. People 323 to 367, land 38 to 43 plots. The slowest two waited longest for wood (21,360 for level 10).

- Settlement: 11 tests in `holding.test.ts` (a joined-up spot for every building on both sites over 12 seeds; one long step equals many short ones). Balance over 10 days with the bot following the advice: Town Hall sum 52 (was 51), people 1435 (1484), net coins/h 10590 (10580). A full settlement sends about 1,375 coins and 330 goods every three hours. Looked at in the browser on both sites, 1280 wide and phone size, autumn and winter.

- `lanes.test.ts`: in six towns with all land owned and dry, every sampled spot a house can stand on can be joined to the Town Hall. `pastimes.test.ts`: 30 runs of each game with a scripted thumb end in under 75 s and earn silver or better in the middle run; 300 barge runs all leave a way through.
- Balance run after both: TH sum 50, people 1496, net coins/h 11284 (before 52 / 1435 / 10590).

- `src/sim/hand.ts` plays the scenarios sensibly; `scenarios.test.ts` shows that three stars can be earned in each and that sitting still earns none. The marks were set from what that player reached (96 people in the valley, 148 in the winter, the last band beaten by a hair).

- `window.edenPets` lists the pets on screen with their pixel positions, for tapping one in a browser test.

- `learner.test.ts`: Town Hall 2 in under 22 minutes and no wait over two minutes in the first ten goals, on two seeds. Measured: 11 and 18 minutes. Balance sums after: TH 49, people 1483, coins/h 10115 (before 50, 1496, 11284).

- `delve.test.ts` plays 150 careful and 150 bold trips: the careful party always walks home. Trip at Town Hall 5: about 320 coins played safe, 520 played well. One trip a day adds 1,500 to 3,400 coins to a ten-day town. Balance sums after: TH 43, people 1430, coins/h 11026 (the jobs drawn have changed with the new kind).

- `looks.test.ts` (4 tests). Seen in a town of 23 dressed buildings by day and by night, on desktop and on a phone; a street of six painted from the panel for 225 coins.

- `plans.test.ts` (6 tests), among them a week away in one step. Seen on desktop and phone: a street of eight road tiles, seven cottages and a fountain, paid for tile by tile from 20 coins.

- `src/sim/scenarios.test.ts`: the sensible player wins three stars in each new scenario when it looks in every minute and fewer when it looks in every ten; sitting still earns none. The town of the day: 9 days in the tests, all 3 stars played and 0 idle (24 days measured by hand). Seen in the browser: the fire on desktop, the plague and the race on the phone, and the daily town through to its end screen.

- Shaping: 7 tests (time, long wait equals short steps, undoing leaves no trace, same map for a copy, no harbour or flood on a pond, refund, woodcutter faster). Seen in the browser: an eight-square pond dug, banks painted, labourers working; toolbar on desktop and phone.

- Street designs: 8 tests (starters sound, copy equals original, built as goods come, turning, bridges, broken codes refused). Seen in the browser: copied, named and drawn with a mouse; a friend's link opened and a street held over the map on a phone.

- Made scenarios: 4 tests (all 25 mixes of land and trouble run to their end, seasons and bans, worse trouble is worse, broken codes refused). Seen on a phone: made, played, left, carried on and ended.

- Mystery: 5 tests; in 40 towns, doing only what the card says always ends at one person, the right one. Played from start to end in the browser at phone size, and the notebook seen on desktop.


- `crew.test.ts` (3 tests), and an overfull woodcutter opened and emptied by one in the browser.

- `fuzz.test.ts` (4), `away.test.ts` (3); the report and its Show me button seen at phone size with one burned building and two on fire.

- `buckets.test.ts` (4): a steady hand wins in 12 to 32 s, over 34 of 40 fair players win, under 30 of 40 wild ones do, nobody tapping loses. Played to a win at phone size; the repair button seen. The test player went through 259 towns, then 86 fuller ones, with no fault.

- `pets.test.ts` in game (3) and render (1): the pet keeps to its person's path round a corner, within a tile of them, and sits when they stop. Seen at phone size: feeding, naming, the dog at its hole, the terrier in the field with its farmer. The test player's run on fuller towns ended with 217 towns and no fault.

- `paper.test.ts` (4). At phone size: the notice, the page, the link copied (1,226 letters) and opened again as a friend would, and the shelf in the Chronicle. The phone's own share sheet is not tested.

- `mystery.test.ts` (8): over 40 towns of each kind, following only what the card says always leaves the right one, or two; the liar is always given away, and nobody else is; the two together are the only two that fit, and every clue is needed. Played at phone size: a lie, a pair with the first of them owning up, and the Magpie judged.

- Balance run after all six pieces: Town Hall 43, 1,439 people, 10,500 coins an hour (before: 43, 1,430, 11,026). The test player found no fault in 15 more towns, now that it solves mysteries, takes in strays and fights fires. The new screens seen at 1366 wide too.

- The first hour played by its own buttons, steps 1 to 20, with the page clock moved on. A grown town (Town Hall 8, 415 buildings) looked over in Chrome, every panel. Offline: the page opened with the server stopped, and all 13 program files are in the worker's store after one visit. A lost bucket chain and a pet out walking seen in Chrome (largest step between frames 5.5 px over 562 frames).

- Kitchen: every one of the 84 pots tried by a test, hints checked against the recipes; cooked, served and seen on desktop and at phone size.

- Apprentices: a whole apprenticeship played on desktop with the page's clock moved on, to the unveiling and the lantern on the map; the choosing sheet at phone size.

- The show: entered, tended and won on desktop with the page's clock moved on, tables and arch seen on the map; the entry sheet at phone size.

- Snowballs: 30 seeds by the scripted player end inside 46 s; a round played with pointer events on desktop (three hits taken, bronze, paid 185 coins, notice gone).

- Balloon: 25 seeds have all six things on open grass within 8 tiles of the way; a swept ride on a 375 px phone found six of six. A full ride pays 240 coins for each Town Hall level.

- Capsule: buried, waited, dug up and buried again on desktop and at 375 px; live town undisturbed after the pictures; the old town comes back from a save building for building.

- Offline, in Chrome, with the server stopped: the town of Town Hall 8 opened with all its art, 56 files in the worker's store. Balance run after all six ideas: Town Halls 43, people 1,439, 10,500 coins an hour on the last day (sums over the towns).

- Built and opened with made-up Clerk keys on a host that does not exist (`clerk.edenbridge.invalid`): the page opens (200) and plays, More shows the sign-in button at 375 px, and GET and PUT `/api/city` answer 401 to anybody signed out. No real sign-in, and no query on a real database, has been tried.

- Live: the page answers 200, `/api/city` answers 401 to anybody signed out (503 before). The Clerk window opened over the game at 375 px on a local build with the public key.

- First real sign-in and cloud save, by the owner on the live site, 2026-12-25: the menu said Saved, which it does only once the `cities` row has come back from Neon with its version. No runtime errors in the two hours around it.

- Badges: 4 tests (found where drawn, near and far; the spot offered gets the bonus; a ruin pays once). In the browser at 375 px: wolves, grove, meadow, a hop garden built on the mark with its road. At 1280 px: a ruin searched (+2,400 coins), and a place outside the land leading to the land for sale.

- New look, seen at 375 px and 1280 px. On the phone, 14 panels opened by script: no button text overflows, none is within 5 px of a button's edge, and no page is wider than the screen. Contrast by calculation: body text 9 to 15, faint text 4.3 to 5, crimson button 8.6 or more.


- Quest log features: 18 tests in `questlog.test.ts` (the odds of each bounty measured over 600 runs). Three test-player towns of 150 steps, no faults, all four new commands worked. Balance over six towns of ten days, with the bot now sending bounties, picking perks and taking every bet it can cover (`skip: ["quests"]` leaves that out): 47 Town Hall levels in all against 43 without, bounties 13,000 to 32,000 coins a town (favours 34,000 to 67,000), about four bets in ten won by a bot that does not try to win them. Seen at 1280×800 and 375×812, muted.

- Every icon looked at on a contact sheet at 64 and 18 px; all rows of a town with 20 notices opened one by one, each card with its drawing; seen at 1280×800 and 375×812, muted.

- **Two players on one computer**: build with `NEXT_PUBLIC_LOCAL_PLAYERS=1` and open `localhost` and `127.0.0.1`: each is its own player, kept in memory. The switch is ignored on Vercel.
- **SQL against real Postgres**: `src/server/sql.test.ts` runs in PGlite when `PGLITE` names a folder with `@electric-sql/pglite` in it, and is skipped otherwise.
- Browser, 2026-12-25: fair opened on time in the host's town and on a visit, ribbon paid once; chores, a district (sign, roofs, +3%), the day card and following, at 1024 and 375 wide; 19 panels swept, no colour emoji left. The crest's charges are still emoji, on purpose: 16 distinct pictures.
- Frame work in the big town: 4 ms of script at normal zoom, 6 ms zoomed right out (about 1,100 images). Not measured on a real phone.
- Payoffs at Town Hall 8: a fair costs 800 and brings 720 to 900 from the two neighbours alone, plus 240 for walking round; a stall sells for 1.2 to 2.4 times its worth.

- Invites, two players on one computer: page, gift, card, guild joined in one tap, both sides paid once at Town Hall 2.

- Guild wonder: whole life played through in `server/guildwonders.test.ts` and, statement by statement, against real Postgres in `sql.test.ts`; begun and given to in the browser.

- Alerts: encryption checked against the example in RFC 8291 byte for byte; the signature checked with the public key; the whole life of a device in `alertstory.ts`, in memory and on Postgres; the settings, the leaving save and the tick in the browser with a stand-in subscription (Google's service answered that the made-up address is gone, and the device was forgotten).

- The record: joined both ways and twice in `record.test.ts`; on Postgres in `sql.test.ts`; in the browser, stars emptied from one browser came back from the account.

- Homes: one long wait equals thirty short ones; up, back down and interrupted in `homes.test.ts`; every step has a picture, snowy ones too, in `assets.test.ts`; seen in a town of 88 homes.

- River journey: 7 tests in journey.test.ts (every picture exists, a free safe choice everywhere, waiting, first find is certain, all twelve within 36 careful journeys, broken hull, one sign better after nothing). Sailed from start to the lily on the quay in the browser at 1024x768, one place at 375 wide (no overflow), and all twelve seen standing in Bigton. Test player: seeds 1 to 3, 150 steps each, no faults.

- Dead push address: with stand-in subscriptions in the browser and the real FCM answering 410, the settings page went test, gone, unsubscribe, subscribe, set, test. Delivery is verified: the owner saw a test alert in Chrome on Windows (2026-12-25).

- Test alert's answers: worker test in sw.test.ts (shows, then reports); both messages seen in the settings page with a stand-in service worker.

- The desk: 4 tests in desk.test.ts and the same story on real Postgres (sql.test.ts). In the browser: a note sent at 375 wide and read at /desk; the second player is refused.

- Contest: 6 rule tests, 1 server story (24 steps) that reads the same on memory and real Postgres; a scripted cook with 1.1 to 1.4 s an ingredient scores 125 to 184, so medals are 50/100/150. Seen in the browser at 375 and 1280 wide: sheet, game, a try sent to the server, the win card (with a made-up server reply), the cup in town.

- Calendar: 3 tests (no two feasts overlap over 800 days; every story told to its end; no part asks for more than 60% of what a town can store). Seen in the browser: flower week and lantern night on the map, one part answered; the harvest moon told to its end at 375 wide. The glow of the lanterns after dark was not seen.

- Island: 6 rule tests (25 seeds have room for every building; two players on the steward's advice fill it in 30 days and a full boat is worth 5,000 to 30,000 coins), one 23-step story played on both stores and on real Postgres, with two builds in the same moment. Seen with two players at 1024 and 375 wide: asking, joining, building, colours of whose is whose, the map marker. A finished island was seen through a faked reply.


- Lands: `lands.test.ts` (24 seeds of every land: clear centre, river in the west, wood within 12 tiles and stone within 18). `BALANCE_LANDS=1 BALANCE_DAYS=8 npm run balance` plays two towns in each: Town Hall 6 to 9 after 8 days, no hour without food, net coins 1,040 to 3,140 an hour; the river valley reaches 7 to 9 in 10 days. Test player: 4 towns, no faults. Seen on screen at 1024 and 375 wide.

- Walk: `walk.test.ts` (every kind of favour over 40 days can be done, lost things lie on open grass, four a day, the carry between towns). The test player takes, does and drops favours: 3 towns, no faults. Seen on screen at 1024 and 375: following, overhearing, being asked, a message delivered, the fiddle found, leaving the walk.

- Balance after the walk: 6 towns, 10 days, no hour without food, no strike; Town Hall 6 to 9. Test player: 3 more towns, no faults. On screen: giving goods from the notice card, 'Show a good spot', 'Look inside'.

Speed-ups: 10 tests; test player seeds 9401-9405 without a fault (the hourglass commands accepted in them); balance runs unchanged, since the balance player spends none. On screen at 1024 and 375 wide: an hourglass on a study and on the Town Hall, the horn (1h 39m to 49m), the bell, the daily gift's hourglass.

Requests to neighbours: 9 tests; test player seeds 9501, 9502, 9504, 9505 without a fault (requests accepted in three of them). On screen at 1280 and 375 wide: asked from a Townhouse's card, the cart on its way, 550 stone unloaded with its message, the warning when asking would end an alliance, and the players' form filled in.

Speed-ups and neighbour carts in the balance runs (6 towns, 10 days, sums on the last day): with both, Town Hall levels 54, people 1608, net coins 12533/h; without carts 53, 1545, 14122; without either 56, 1541, 13990. The towns differ from run to run by more than that, so neither changes ten-day growth measurably and nothing was retuned. The bot looks in once an hour, so this is the least they are worth. Leave them out with `BALANCE_SKIP=boosts,aid`. Ledger and upgrade list: 11 tests, test player seeds 9506 to 9508 without a fault, on screen at 1280 and 375 wide (51 jobs filled, 28 townhouses queued).

- Treasure maps: 6 tests (40 seeds of map placement), test player seeds 9509 to 9511 with no faults, painted map seen at 1280x800, pacing map followed and dug up at 375x812. The burnt and rhymer's maps were tested in code but not looked at on screen.

- Bank, pottery, vineyard: 7 tests, test player seeds 9512 to 9514 with no faults, loan taken and cleared and savings put away on screen at 1280x800 and 375x812. The balance robot does not build them yet.

- Letters: 6 tests, test player seeds 9515 to 9517 with no faults, read, answered and ended on screen at 1280x800 and 375x812. Balance over six 10-day runs with and without letters, bank, pottery and vineyard: Town Hall 7 on day 7.1 against 7.0, net coins an hour 2204 against 2089, no hours without food. That is within the noise between runs. The robot hardly ever used the bank, so loans are tested in code and by hand but not measured.

- Loading, through a stand-in for a 1.6 Mbit/s line: a new town opens after 7.3 s (15.3 s before the `start` pack), a town of 823 buildings after 20 s, a return visit in Chrome after 1.2 s. At 8 Mbit/s the big town opens after 5 s. The screen itself is up after 0.2 s (4.2 s before). With the pictures withheld the town still opens. Not tried on a real phone.

- Wishes: 7 tests; promised in the browser through the cloud, the card and the button to the home. The robot player does not grant wishes, so their coins (45 x (Town Hall + 1) each, with no daily limit since 2026-12-28) are not in the balance runs.


- Lantern market: 6 tests; a whole evening played in the browser at phone size (20 of 24 served, 1,968 coins at Town Hall 8).

- Fields: 7 tests. Of every one to three crop plan, the best is clover, turnips, wheat (+19%), wheat alone settles at −7%. Fuzz seeds 9520 and 9521: 0 faults. Balance, 6 towns over 10 days with and without the fields and the lantern market: Town Halls add up to 53 and 51, so neither feature hurries a town.

- Great Hall: 8 tests, fuzz seeds 9522 and 9523 with 0 faults; bought, dragged, turned, hung trophies and showed a guest round in the browser at 1280 and 390 wide. The visitor's view was not opened against a second town.

- Games day: played by a scripted hand 40 times each, a sure hand wins 40 of 40 at both the rope and the river; a middling one with an untrained team wins 2 and 6 of 40, and with a trained team 40. Left to themselves, untrained teams win 23 of 60 and trained ones 60 of 60. Seen in the browser at 1280 and 390 wide; archery inside the games was left to the archer, not played by hand.

- Under the town: tests dig out whole maps for three seeds (10.5 to 13.5 h of digging, 12,600 to 16,200 coins) and check all five rooms are found and heard first; 300 seeds checked for the layout. A saved town with bare shelves ate 107 of 400 from its larder in two hours and stayed fed. Seen in the browser at 1280 and 390 wide.

- Balance with the hall, the games and the underground, against the same six runs without them: Town Hall levels 56 against 53, people 1,567 against 1,429, net coins an hour 15,959 against 11,005, no hungry hours and no strikes in either. Coins left at the end came to about 306,000 against 84,000, so late towns have more than they can spend (the hall's guests pay each run 34,000 to 68,000).

- Saleroom, 150 seeds: plain bids pay 0.88 of a lot's worth on average, jumping while somebody looks keen 0.82. Balance over the same six runs, with the saleroom against without: coins left at the end 86,000 against 306,000, Town Hall levels 56 against 56, people 1,583 against 1,567, net coins an hour 15,031 against 15,959. Random play on seeds 9528 and 9529: no faults. Seen in the browser at 1280x800, 390x800 and 390x660: bidding, winning, placing, letting a lot go.


- The turn of the day: `daily.test.ts`. In a test town with the old limit of six used up, the card said "Tell them" and paid 405 coins at once; the pastimes list showed "more prizes in 9h 17m" at 390 x 800. Not looked at on screen: the same wording in the mine, the bounty board, the feasts, the lantern market and the weekend contest.

- Today page: seen muted at 1024x768 and 390x760; each row's button pressed on desktop and led to the right place, except the town of the day's, which was not reached.


- Court: `court.test.ts` solves 96 cases (six towns) by reading the signs alone. Seen muted at 1024x768 and 390x760: a wrong verdict, and the next case called. The first opening waits 4 to 6 s for the hall pictures on the local copy.
- Dice: `dice.test.ts` checks the throws are fair, and that notes pay: by the odds alone a player wins 31% of games (a third is even), reading the habits 59%. Played muted at 1024x768 and 390x760. Test player seeds 9530 and 9531 clean; only 9530 sat down to dice.

- Night sky: `night.test.ts` checks every figure is in one piece, stars are 27 units apart in 200 skies, more than 60% of nights are clear and none is over 5 hours away, and plays all sixteen to the end. By hand, muted: two figures charted, a wrong line and a hint, at 1024x768 and 390x760. Test player seeds 9532 and 9533 clean.

- Band: `band.test.ts` checks that every tune fills its bars and stays in range, that three different wishes can be met together for bands of every size (by searching for a plan), and that playing all the time meets all three on fewer than 5% of days. Test player seeds 9534, 9535, 9536 and 9538 clean; the last two played in the band. By hand, muted, at 1024x768 and 390x760: a bandstand built, all six players taken on, a tune heard, a concert that pleased all three (+1,060), and the band seen on the green.

- `pastimes.test.ts` plays both: a steady rider scores 435 (gold 290) and spills in none of 200 hills; a steady skater 535-560 (gold 280). Doing nothing, or only holding on, never earns gold. The skate marks assume a person is about half as good as the test skater: a guess, not measured with people. By hand, muted: the sledge run at 1024x768, the skating at 390x760. Test player seeds 9541 and 9542 clean. Balance, now that the bot builds a tavern and a bandstand early: with dice and band the six towns end at 1,556 people and 55 Town Hall levels, without them 1,511 and 54; dice bring 1,300-3,400 coins in ten days, concerts about 2,300.

- Menu measured at 390x760 and 1280x800 with a Town Hall 8 town: every tab's scroll height equals its height (was 812 px of rows in a 511 px panel). The New in town card and Have a look tried in the browser.

30 seeds a game played by a simple hand: kite middle score 596 of a gold at 350, race 264 of 200, apples 128 of 105, trial 120 of 125 (the hand in the test gets a sheep stuck now and then). A thumb that only holds on, or does nothing, never gets a gold. All four played in the browser at phone size.

200 days of mazes: every one has a way out of 16 steps or more. 40 grown mazes walked from the middle to the gate by thumb and by arrow keys, never through a hedge, always slower than `fastest` and quicker than par. Any direction held in 12 mazes ends at a hedge and at rest, never jittering. The two stores (memory and real Postgres) tell the same story. In the browser, two players: one opened a maze, the other walked it from the list and from the town, was paid and placed, and the maker collected.

400 games played by rules: every one ends, the loser of each round is the one who was wrong, no view holds the other's cup, and the seat that wins is not decided by who begins (at least 130 wins each). The story (ask, join, a third player shut out, a whole game, prizes once, a table for anybody, two days of silence, three tables at most) is the same in memory and on real Postgres. In the browser two players played a whole game through the screen and both took their coins.

60 boards: each has a way of the length asked for, and taking away any one wheel stops the hand. Making a board takes under 2 ms. In the browser, at phone and desktop size with the sound off: all three works fitted by dragging, the clock started, a day's repair paid 320 once, and the tower's hands show the hour in the town.


Balance over six towns after the maze, dice between players and the clock: 56 Town Hall levels and 1,524 people (55 and 1,556 before). The test mayor put up a clock in only one of the six, so this says little of the clock itself; its pay is about 40 coins for each Town Hall level a day against 1,100 to 5,000 an hour. Two runs of the test player: no faults, but neither town had a clock or a maze.


The old 48 x 48 ground is the same square for square for all 12 kinds of island and 5 seeds (fingerprints taken before the change; a test keeps some). Six balance towns: 303 buildings (254 before), 1,586 people (1,524), 17,873 coins an hour (16,912), 48 Town Hall levels in all (56): the test mayor spends on cheap land before the Town Hall, and one with 202,000 coins could have raised its hall at once. Painting the ground takes 0.37 s, from 0.17 s, on the desktop. Two test-player runs: no faults. In the browser: a town that filled the old map buys land beyond it; four pets show four bubbles.

## 9. Outstanding

- **Blender models, follow-ups:** The garden and flower bed no longer show more flowers per level (the sprite is the same at every level); a second, fuller sprite for higher levels would bring that back. Check the service worker registers on the live site (Application tab) with cache `edenbridge-v3`.

- **Owner, for cloud saves (option A chosen 2026-12-21):** steps 1 to 3 of docs/SERVER_SETUP.md (create the Neon database through Vercel on the Free plan and run db/schema.sql; create the Clerk app; put the keys in Vercel's environment variables), then redeploy (the public key is baked in at build time). The packages are installed and the code is wired. Also still open: confirm the Vercel plan (Hobby is non-commercial only) and whether the game will ever be commercial. Nothing in Neon or Clerk has been created.
- Progression balance: Town Hall upgrades and the bakery/sawmill tier have not been playtested past the first few minutes.
- ~~Guided first session~~: built (2026-12-21, commit 8283301).
- Mobile: pinch zoom and the phone layout are only tested in an emulated phone viewport (see section 8). Not done: long-press, haptics.
- Bridges between real players' towns: built against game-run neighbours only (2026-12-21); linking real players needs a server and the owner's go-ahead on AWS or Vercel storage spending.
- Sound: the horn, firework and gazette sounds (2026-12-21) were never heard. The browser pane can't play audio to me, so they are checked by ear only when the owner plays.
- Sprites seen in the running game: Town Hall, both cottages, woodcutter, quarry, bakery, sawmill, warehouse (in a generated test town), construction stages, night lighting. **The fountain was only checked in the baker.**
- **Seasons, the rest.** Settled: 2 h seasons; fire damages, never destroys (built). Winter is harsh (owner, 2026-12-21; built). Winter sickness, the herbalist, spring floods, levees and the harvest fair are built: every part of the seasons proposal is done. Fire balance is untested in real play (see the probe in section 8): a packed town without wells loses about two levels a summer. Season balance is untested in real play: with 2-hour seasons, winter comes 6 hours into a new city, and a town without a woodcutter turns cold at once.
- Contentment balance is untested in real play: a town whose bread runs out while the player is away comes back to strikes after about an hour, which may be too harsh for an idle game. The knobs are `CONTENTMENT_TAU_MS` and `STRIKE_AFTER_MS`. Strikers picket in daylight and at night alike.
- Orders balance is untested in real play: payouts (now 1.2–1.6× value) may be small next to taxes later on. Nothing in the world shows a delivery yet (a cart leaving the Town Hall would).
- Workers and woodcutters walk round buildings and water (`src/render/routes.ts`). Up to 4 figures per building are shown; more workers count but stay indoors.
- Quarrymen swing a two-handed axe; the Adventurers pack has no pickaxe or hoe (RPG Tools Bits probably does). The carried sack reads as a crate.
- Character atlases are 818 KB of the 1.4 MB of sprites; lossy PNG or WebP would roughly halve that.
- ~~The farm and garden are still code-drawn~~: their barn, shed, garden and hop garden are Blender models now (2026-12-21); the crop rows are sprites too, one per row.
- Other CC0 KayKit packs the owner listed, not downloaded yet, with the fit: Character Animations (more clips for the same rig, e.g. a proper chop or carry), RPG Tools Bits (pickaxe, hoe and other tools), Holiday and Halloween Bits (seasonal events, not built yet). Skeletons, Dungeon, Fantasy Weapons, Block Bits, RPG Tools and the Mixed Bags don't fit a peaceful city builder for now.
- Resource piles are fixed decoration; they could grow with the building's stored or produced amount. Resource Bits has no food, so the bakery and farm have none.
- The completion sparkle and construction dust were confirmed only in a throttled preview; worth a look in a normal browser tab.
- No tests for the renderer or UI yet.

- Balance of the new goods (townhouse taxes, luxury use, tools prices) is untested in play. Orders already ask for the new goods once the town makes them (they are priced in `ORDER_VALUE`), but no trade route or study uses them yet.

- Social features need the owner's server setup (docs/SERVER_SETUP.md steps 1–3) plus running db/social.sql in Neon, then a real two-account test.

- Re-run `db/social.sql` when setting up Neon (it now has the gifts table and guild levels), then check the Ranks tab, gifts and the guild project in the Neighbours panel with two accounts.

### Guild halls, rivalries and visible player caravans: need accounts

Planned with world events, but they need other players' towns, which means the server (docs/SERVER_SETUP.md steps 1–3, then db/schema.sql and db/social.sql). Guild wars (weekly guild standings with prizes) were built on 2026-12-21, along with the auction house and disaster relief (section 5). They are untested against real Postgres and in a browser. Re-run `db/social.sql` for their tables, then test with two accounts. Guild halls on the world map and player caravans were built on 2026-12-21 (commit fd22859; section 5): re-run `db/social.sql` for the `convoys` table and the `profiles.crest` column, then test sending a caravan between two accounts and seeing the wagon and both towns' guild hall on the map. Halls are drawn only, with no building or upkeep of their own. Not started: one-to-one town rivalries.

### Midwinter round: untested in play (2026-12-21)

- **Marsh land:** buying and draining a marsh plot was never done in a browser (the owner's save must not be changed); the tint and reeds were seen. Drain cost and the 1.25× farm bonus are untuned.
- **Heirlooms:** the picker in the daughter-town dialog needs Town Hall 10, so it was never seen.
- **Story chapters:** only the first card was seen; no stage was completed in the browser, and the endings' perks are untuned.
- **Councillor ranks, weekly challenge town, timelapse, crest:** seen working on the owner's town (challenge round trip with the save protected and restored). Challenge goals and purse are untuned.
- **Holiday Bits** (KayKit, CC0) could dress Midwinter with real models; not downloaded, needs the owner's OK.
- `scripts/blender/` is committed now (2026-12-21): it is the source of the Blender models (section 5).

### This round's features: balance untested in play (2026-12-21)

- **Families:** a school turns each coming-of-age into one skilled worker.
- **Factions:** backing a faction costs 200 × Town Hall level; the mayor's bonuses.
- **Walls:** 15 × Town Hall level defence, and raiders take half as much from a fully walled town.
- **Health:** crowding counts from 4 homes; risk adds to sickness year-round.
- **Night market:** goods at 45% of their price; the catch chance is 12% plus 8% for each deal that night.
- **Balance bot:** builds no drains or walls, so its pace numbers leave them out.
- **Carts:** on the owner's town, the routing gives 4 routes, but I did not pick out the carts by eye in the small pane.
- **Not built:** a "lay a road to the fishery" helper.

### Push notifications when the game is closed

The current notifications come from the open page. For "your building finished" with the game closed, the server needs Web Push: VAPID keys in Vercel env vars, a `push_subscriptions` table, and a cron that works out due events from each saved town. This needs the owner's server setup first, plus a decision on the cron schedule (Vercel Cron limits on the plan).

- **Balance of the 2026-12-22 round is untested in real play:** fruit and honey, haulage bonus, race odds (about 55% with a new stables and no preparation), hero wages and skills, ship prices (1.6 times value) and orders (2.2 times value), settlers. The stables panel was only seen at desktop width, the harbour panel only at phone and tablet width.

- Balance: the bot plays to Town Hall 10 and through the great works, but not the story chapters, festivals, ships or the army's marches.

- `src/server/commands.ts` has every town command; the online trade, gift, guild and auction ones are not in it (they go through the social routes, whose use of them was not checked).

- The settlement is a card and a picture on the map: it cannot be visited or built in tile by tile, and bandits leave it alone. Balance of its loads against the outposts has not been play-tested.

- The steward’s job pay is untuned for a player who chases jobs all day; the balance bot does not.

- **Endgame systems, not seen in play:** the new chapters' endings, a basket filled, an animal arriving from an expedition, a great work finishing by itself. (The lighthouse and cathedral lit at night, and the park and works in snow, were seen after the push.) The great works' costs have since been played by the bot (section 8). In the balance runs all 12 animals were found within ten days of constant play.

- Scenario stars are kept only in the browser: the server needs them before prize ornaments can work with accounts on.

- Scenario stars, the prizes and the run of daily towns are kept only in the browser (`edenbridge.scenario.stars`, `edenbridge.today`); they should go into the account once there is a server.
- No person has played the new scenarios from start to finish yet: the balance is the test player's.

- Made scenarios are kept on the device only, like the scenario stars: move both to the account once accounts are on.



- Not tried by hand: the phone's own share sheet for the newspaper.

- The snowball medals (50, 100, 150) and the balloon's pay (240 coins for each Town Hall level, every three hours) were set by one scripted hand: tune them once people have played.

- Accounts: still to be seen are a second browser loading the cloud town, a stale save being refused, and the neighbours, market and guild actions with two accounts.
- `CLERK_SECRET_KEY` is set for Production only, so a preview deployment shows the sign-in button but cannot save to the cloud.


- Quest log, bounties and wagers: no person has played them for days yet. The wagers a player tries to win are untuned, and the bot cannot tell.

- Done 2026-12-25: the owner tried the live site with a second account and reported that it works (no list of which features were tried).
- How a very large town runs on a real phone has not been measured, only the work per frame on a desktop.
- A fair ending (settlement) was checked by tests, not watched on screen.

- A finished guild wonder has been seen only in tests and in the baked pictures, not reached by play (it takes three days).

- An alert has not yet been seen arriving on a real phone: switch it on under Settings > Notifications on the live site and press "Send a test alert". On an iPhone the game must first be added to the home screen.

- Still kept in one browser only: a scenario town that is half played, first-time hints already read, and settings (sound, text size), which belong to a device.

- **Owner:** set `OWNER_ID` in Vercel (open /desk while signed in: it shows the id to use), then redeploy. Until then nobody can read the desk.
- **Clerk is still a development instance** (the live log says so). It needs a domain the owner owns before many players are invited.

- The weekend contest has not been played by two real accounts on the live site, nor won for real over a whole weekend.

- Shared island: not seen on the live site with two real accounts, and no boat has been waited for in real time there.


- The test player never goes back and forth between towns (only the unit tests do). The lands' winter look and lantern glow were not looked at on screen.

- Older uses of `hash` that end in one constant may choose from too few entries.

**Owner:** opening sign-ups (docs/SERVER_SETUP.md, last section): buy an address, make Clerk's production instance, live keys, then `OWNER_ID`.



- Under the town: not tried on a real phone; costs and the 10% and 4% gains are guesses until people play it.

- The saleroom: not tried on a real phone, and the prices are guesses until people play it.

- The band's sound has been checked as numbers and with the sound off, never listened to: the owner should hear a tune and say whether the mix is right.
- Once, in the browser pane, the game's audio clock ran at two thirds of real time (tunes slow, a fresh AudioContext beside it at full speed). It did not happen again on three fresh pages, measured for up to 200 seconds, one with a tune playing. If somebody reports crackling or slow music, start there.

- Nobody but the author has played the sledge run and the skating: the medal marks (110/200/290 and 90/180/280) may need moving after real play on a phone.
- The night sky is not in the balance: no test town reaches an observatory in ten days.

The four new outdoor games have not been tried by a person on a real phone: the race's timing ring above all.

The maze has not been walked on a real phone, and its server side has not been tried by two accounts on the live site.

Dice between players has not been tried by two accounts on the live site, nor the alert for a turn on a real phone.

How the clock's bell sounds has not been heard by anybody: the test copies are muted.


The test player and the balance towns seldom build the maze or the clock tower: both are covered by their own tests and the browser only.


The bigger map has not been tried on a real phone: the ground is one picture of 16 million pixels there, just under what phones allow, and slightly less sharp than before. The balance bot should save for its Town Hall before buying cheap land.

## 10. Code conventions

- Balance numbers live only in `src/game/config.ts`.
- Engine functions take `now` as a parameter; never read the clock inside `src/game/`.
- UI text speaks to the player plainly ("Not connected to the Town Hall by road — this building is idle.").
