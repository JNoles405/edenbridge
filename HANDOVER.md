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
- **Rebaking characters:** `http://localhost:4510/?chars` bakes the animated townsfolk and workers from `scripts/bake/characters.json` (needs `.assets/kaykit-adventurers/`, the free Adventurers pack). Each character becomes `public/sprites/char_<name>.png`, an atlas with a row per animation and facing, and `public/sprites/characters.json` describes the grid. `?clips=<character>` previews every animation clip in the pack (four frames each) to choose clips by eye.
- **Testing hooks for people:** `window.edenWorkers` (the worker figures, a Map) and `window.edenFelled` (felled trees). To catch a worker mid-job for a screenshot, set `until` far ahead on workers whose `phase` is `"work"`; to see a tree fall, set it to now.
- **A test town for visual checks:** write a temporary `src/game/*.test.ts` that builds a city with the real commands (`place`, `advance`) and writes the JSON to a file, paste it into `localStorage["edenbridge.save.v1"]` in the browser pane and reload. Delete the file afterwards; it is not part of the suite.
- To measure rendering cost, time each `requestAnimationFrame` callback (wrap `window.requestAnimationFrame` in the console). Do **not** judge by frames per second in the desktop app's browser pane: it caps at ~30 fps when shown and throttles to a few fps when hidden.

## 5. Architecture worth knowing

```
src/game/      pure rules: config (all balance data), terrain (seeded map), sim (analysis + time), commands
src/render/    canvas 2D isometric renderer: baked sprites (KayKit) with code-drawn fallbacks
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
  - `buildings.ts` one function per building type; returns night light sources. Most types now draw a **baked sprite** instead (`spriteKey()` says which); the code-drawn art is the fallback until the sprite has loaded, and stays the art for farm, garden and roads.
  - `sprites.ts` loads `public/sprites/manifest.json` and the PNGs in the background on the first frame. The manifest gives each sprite's size, the pixel where its footprint centre sits, and the model's height (used for its cast shadow). New buildings show the pack's three construction-stage models in turn.
  - Sprites are rendered by `scripts/bake/` with Three.js from an orthographic camera at 45° azimuth and **30° elevation**: that is the angle that gives the game's 2:1 tiles (64×32). At 2× resolution one tile unit is 90.5 px. Game tile x maps to three's +X, tile y to +Z; light comes from −X (the screen's upper left), matching the code-drawn shading.
  - `effects.ts` trees and rocks: the baked KayKit sprites once loaded: conifers `tree_a0..3`/`tree_b0..3`, broadleaf `broad_0..7` (grouped into groves of about 6×6 tiles, 80% broadleaf inside a grove and 15% outside), bushes `bush_0..3` under single-tree forest tiles, rocks `rock_a0..e1`; each picked per tile from its seed, else the code-drawn **cached sprites** (16 tree variants, 8 rocks; sway is a shear transform), cloud shadows and bodies, birds, fireflies, particles (dust, sparkles, completion ring), floating "+N" output, walkers, the golden dot-matrix intro.
  - `people.ts` the townsfolk and workers. Loads `characters.json` and the atlases; `drawCharacter()` picks the row from the walking direction (atlases hold facings toward tile +x and tile −y; the other two are mirrored). Workers are figures per assigned worker (max 4 per building) with a small state machine: home → out → work → back (carrying) → home. Woodcutters claim a forest tile within 4 tiles; when the job ends both trees on the tile fall (0.9 s), leave stumps, and regrow after 50 s (`treeFx()`, read by the renderer). Quarrymen hew rock tiles; farmers tend spots inside the farm (drawn just after the farm object, which would otherwise paint over them); shop hands walk a delivery loop. At night, jobs end and workers stay home. Effects are presentation only: the simulation decides output. Townsfolk (effects.ts walkers) are idle residents plus a few errand-runners, capped at 40.
  - `daylight.ts` a 24-minute day cycle (visual only): multiply tint over the frame, then additive warm light from windows, braziers and lamps.
  - `renderer.ts` layer order: sky → ground → water → roads/highlights → depth-sorted objects → particles → cloud shadows (clipped to the island) → night tint + lights → fireflies → cloud bodies → birds → popups → vignette → intro. Off-screen objects are culled. Sort key for a building is `x + y + 2·size − 1`.
  - **Touch input** (Game.tsx): pointer events only, no touch events. `pointers` holds every finger on the canvas; a second finger starts a pinch (`pinch` ref) that zooms about the midpoint by the change in finger distance and pans by the midpoint movement, and drops whatever the first finger started (tap, pan, road painting). When a finger lifts mid-pinch, the remaining one keeps panning but can no longer tap. Wheel, pinch and the on-screen + / − buttons all go through `zoomAt()` (limits `ZOOM_MIN`/`ZOOM_MAX`). The page itself cannot zoom (`viewport` in layout.tsx sets `user-scalable=no`), so a pinch on a panel does nothing rather than zooming the UI.
- The left-hand panel is either the orders board or the contentment panel (`left` in Game.tsx); the inspector is on the right.
- **Phone layout** (below Tailwind `sm`, 640 px): side panels are full width and scroll inside the middle row (`min-h-0` on the row is what lets them), only one side panel at a time (`narrow()` in Game.tsx closes the other), top-bar rates and the Orders label are hidden, and build mode has a Done button because there is no Esc or right-click.
- The render loop reads React state through a ref updated in an effect (React 19's lint forbids writing refs during render).
- Floating "+N" popups are paced to real output (a 60/h woodcutter shows +1 a minute), so they never contradict the resource bar.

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

## 7. Traps already paid for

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

## 8. How things are verified

- Contentment (2026-12-20). Tests: a starving town (cottage, woodcutter, farm, bread 0) fell from 59 to 40 in 15 minutes and to 21 by 45 minutes; the woodcutter struck at 60 minutes and the farm at 75; while struck, netRates and actual wood were both 0; restoring bread brought the mood back past 45 and ended both strikes. Browser (test town, save edited to mood 12 and grievance 14.9 minutes): the quarry struck within 5 s; the top bar showed 😠 12 · ✊1 and stone 0/h; four quarrymen walked out and stood under the STRIKE sign; the panel listed every factor and the strike; paying cost 150 coins (5 workers × 30), ended the strike and reset grievance; after a reload the quarrymen were working again. **Not checked in the browser**: holding a festival (unit test only) and the new panel on a phone.
- Phone (2026-12-20, browser pane emulating 375×812 with touch pointers, scripted two-finger gestures): spreading two fingers zoomed in, pinching zoomed out, the finger left down kept panning, and no building was selected by either gesture; + zoomed in; tapping a building opened the inspector at full width, opening Orders closed it; the orders panel measured 351 px wide, ended 102 px above the build menu and scrolled inside itself; the page had no sideways overflow (scroll width 375); Done left build mode. The desktop layout at 1024×768 still shows rates and the Orders label. **Not tried on a real phone**: real multi-touch, iOS Safari (which may ignore `user-scalable=no`) and the browser's own swipe gestures.
- Orders (2026-12-20, browser, test town): three orders posted on loading a save that had none; delivering order #2 took exactly 70 stone and paid exactly 140 coins and +1 reputation; the slot showed a 5-minute countdown and refilled with a two-good order; goods short of an order show red with Deliver disabled; Decline empties the slot for 5 minutes.
- `npm test`: 22 engine tests (8 for orders: full fillable board on a new city, determinism, goods and amounts follow the town's output, delivery pays and never mutates, refusals, expiry also while away, reputation raises pay, old saves get a board), plus the original 14 — terrain determinism, construction timing to the millisecond, validation errors, builder limit, level cap, road connectivity, accrual matches the reported rate over an hour, storage cap, **offline catch-up equals minute-by-minute online play to 6 decimal places**, converter stall and the unfed-house half rate, finished workplaces taking idle residents (4 of 8 jobs filled, the second woodcutter producing 0), assignment moving output and never mutating its input, over-assignment served in building order, and old-save migration.
- Workers in the browser (2026-12-20): an old save loaded through `migrate()` with the woodcutter staffed 4/4 and 6 idle. In a generated test town, taking the quarry from 5 to 3 workers showed 60% output and stone +105/h → +63/h (105 × 0.6), Fill put it back. Watched woodcutters walk out, chop (tree shaking), the tile's trees fall and become stumps, and the worker carry a log home; quarrymen hewing rock with grit; four farmers tending the wheat; at night all workers were home within 5 s. Frame cost in that town (45 residents, 12 worker figures, ~40 townsfolk) zoomed fully out: median 2.9 ms, p95 3.3 ms, worst 4.1 ms over 150 frames.
- In the browser (2026-12-20): placed a woodcutter and a cottage, painted roads, rewound the save 3 hours. The welcome-back screen showed +150 coins, +180 wood, −19 bread against rates of +50, +60 and −6 per hour — matching to the unit.
- Type check, lint and production build all clean.
- Rendering cost (graphics pass, 1024×768, DPR 1, timed per rAF callback): 4.2 ms median / 5.4 ms p95 at default zoom; 7.7 ms median fully zoomed out with the whole map visible. Budget for 60 fps is 16.7 ms. Fills per frame 319 (was ~4,700 before sprite caching).

## 9. Outstanding

- **Owner decisions needed:** choice of accounts and storage for server-side saves (plan: same engine on the server validating commands; e.g. AWS DynamoDB for city state plus an auth provider). Nothing on AWS has been created.
- Progression balance: Town Hall upgrades and the bakery/sawmill tier have not been playtested past the first few minutes.
- Quests / guided first session; the early game needs a nudge ("build cottages first — you only have 4 workers").
- Mobile: pinch zoom and the phone layout are built but only tested in an emulated phone viewport (see section 8). Not done: no long-press or haptics; landscape phones get the desktop layout once they pass 640 px wide, which is short on height.
- The "Bridges" multiplayer layer (trade routes between neighbouring cities), events, research — designed in outline only.
- Sound.
- Sprites seen in the running game: Town Hall, both cottages, woodcutter, quarry, bakery, sawmill, warehouse (in a generated test town), construction stages, night lighting. **The fountain was only checked in the baker.**
- **Next depth mechanics: owner to choose** from the table in docs/GAME_DESIGN.md (orders board and contentment done). Seasons are proposed there, with three open questions for the owner: season length, whether fire can destroy buildings, and how harsh winter should be.
- Contentment balance is untested in real play: a town whose bread runs out while the player is away comes back to strikes after about an hour, which may be too harsh for an idle game. The knobs are `CONTENTMENT_TAU_MS` and `STRIKE_AFTER_MS`. Strikers picket in daylight and at night alike.
- Orders balance is untested in real play: payouts (1.4–1.9× value) may be small next to taxes later on. Nothing in the world shows a delivery yet (a cart leaving the Town Hall would).
- Workers walk in straight lines (no pathfinding), so they can cross buildings or water on the way to a tree. Up to 4 figures per building are shown; more workers count but stay indoors.
- Quarrymen swing a two-handed axe; the Adventurers pack has no pickaxe or hoe (RPG Tools Bits probably does). The carried sack reads as a crate.
- Character atlases are 818 KB of the 1.4 MB of sprites; lossy PNG or WebP would roughly halve that.
- Levels: sprite buildings look the same at every level. Options: the pack's other roof colours (blue/green/yellow) per level band, or the paid EXTRA tier's alternative textures (owner's call, $9.99).
- The farm and garden are still code-drawn.
- Other CC0 KayKit packs the owner listed, not downloaded yet, with the fit: Character Animations (more clips for the same rig, e.g. a proper chop or carry), RPG Tools Bits (pickaxe, hoe and other tools), Holiday and Halloween Bits (seasonal events, not built yet). Skeletons, Dungeon, Fantasy Weapons, Block Bits, RPG Tools and the Mixed Bags don't fit a peaceful city builder for now.
- Resource piles are fixed decoration; they could grow with the building's stored or produced amount. Resource Bits has no food, so the bakery and farm have none.
- The completion sparkle and construction dust were confirmed only in a throttled preview; worth a look in a normal browser tab.
- No tests for the renderer or UI yet.

## 10. Code conventions

- Balance numbers live only in `src/game/config.ts`.
- Engine functions take `now` as a parameter; never read the clock inside `src/game/`.
- UI text speaks to the player plainly ("Not connected to the Town Hall by road — this building is idle.").
