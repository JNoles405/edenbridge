# Edenbridge — Handover

How the work has been run, what was decided and why, and which mistakes have
already been paid for. The README says what the game is; the design is in
[docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).

## 1. What it is

- A persistent, browser-based **city builder** called **Edenbridge** (the owner set the name and the genre on 2026-12-20). Genre reference points: Elvenar, Imperia Online. Goal: better UI, graphics and gameplay than those.
- **Next.js 16.5** (App Router, Turbopack), **React 19.3**, **TypeScript**, **Tailwind v4**, **Vitest 5**. npm.
- Repo: https://github.com/JNoles405/edenbridge.git (`origin`; was empty when connected). Local folder `F:\Edenbridge`.
- Qoder project id: `2e8f958e-29d1-41c9-91ab-048ed09730d5`.
- Hosting plan: Vercel for the web app; AWS for persistent game state once accounts exist. **Nothing is deployed yet.**

## 2. Standing constraints

- **It is an original game.** Same genre as Elvenar / Imperia Online, but no names, art, characters or layouts copied from them.
- **The rules live in `src/game/` and are pure TypeScript** — no React, no DOM, no `Date.now()` inside. Time is always passed in as `now`. This is what lets the same code run on a server later to validate every player action (server-authoritative design). Do not break it.
- Every player action is a **command**: `(state, args, now) -> { ok, state } | { ok: false, error }`. Commands never mutate their input.
- Do not provision AWS resources or deploy to Vercel without the owner's go-ahead (cost and public exposure).

## 3. How the work is run

- `HANDOVER.md` and the Qoder entry are updated **in the same commit as the change they describe**.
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
- To test offline progress, rewind the save in the browser console (shift `time` and every `construction.startedAt/endsAt` back by the same amount), then reload.

## 5. Architecture worth knowing

```
src/game/      pure rules: config (all balance data), terrain (seeded map), sim (analysis + time), commands
src/render/    canvas 2D isometric renderer, all art drawn in code
src/components Game.tsx (state, clock, input, save) and ui.tsx (HUD panels)
```

- **State is small and serialisable**: seed, clock, resources, buildings. The terrain is *not* stored; it is regenerated from the seed (`generateTerrain`, cached). Same seed gives the same map on any machine.
- **`analyze(state)`** derives everything that depends on layout: occupancy grid, road network connected to the Town Hall (flood fill), harmony field, terrain bonuses, workforce, storage, per-building flows. It is recomputed only when the layout or a level changes, not per tick.
- **`advance(state, now)`** splits time at each construction completion, simulates each span with a fixed layout in steps of at least 60 s (max 500 steps per span), and caps catch-up at 7 days. Order inside a step: primary producers → converters (bakery, sawmill; scaled down by the scarcest input) → houses (share bread evenly; unfed fraction earns half).
- **Coins are not storage-capped**; every other resource is.
- A building works only if it is finished, touches a road connected to the Town Hall (unless `needsRoad: false`), and gets workers. A worker shortage scales every workplace by `residents / workersNeeded`.
- Builders: at most 2 constructions at once (`MAX_BUILDERS`); roads are instant and need no builder. A building cannot exceed the Town Hall's level. Upgrades to level 3+ also cost planks.
- Buildings keep producing while they upgrade (a deliberate choice: less punishing than the genre norm).
- **Renderer**: terrain is drawn once to an offscreen canvas per seed; each frame draws water shimmer, roads, then a depth-sorted object list (trees, rocks, buildings, walkers, ghost). Sort key for a building is `x + y + 2·size − 1`. The render loop reads React state through a ref updated in an effect (React 19's lint forbids writing refs during render).

## 6. What changed and why

- **2026-12-20 — first playable slice.** Scaffolded the app; wrote the design doc; built the engine (11 tests), the isometric renderer (code-drawn buildings, animated water, smoke, walkers on roads, construction scaffolding and progress bars), the HUD (resources with net rates, population vs workers, builders), build menu, inspector (output, terrain bonus, harmony, upgrade, move, demolish), road drag-painting, free moving of buildings, localStorage save and a "Welcome back" offline summary.

## 7. Traps already paid for

- **`create-next-app` refuses a folder named `Edenbridge`** (capital letters break npm naming). Scaffold into a lowercase subfolder and move the files up.
- **Vitest 5 and the scaffold's `@types/node@20` conflict** (peer dependency). Install `@types/node@^24` alongside it.
- **`Date.now()` in a `useState` initialiser is an error in Next 16** ("unstable value during prerender"). Initialise to `0` and set the clock in an effect.
- **Do not make placement depend on the hover state.** A tap on a touchscreen (or an automated click) has no preceding pointermove, so nothing was placed. The click handler now computes the ghost from the release point.
- **Road painting skipped tiles** when the pointer moved fast. The drag now walks a 4-connected path from the last painted tile.
- `next dev` rewrites `AGENTS.md`; commit it as is.
- No Python on this machine; use Node or shell for scripted edits.

## 8. How things are verified

- `npm test`: 11 engine tests — terrain determinism, construction timing to the millisecond, validation errors, builder limit, level cap, road connectivity, accrual matches the reported rate over an hour, storage cap, **offline catch-up equals minute-by-minute online play to 6 decimal places**, converter stall and the unfed-house half rate, worker shortage at exactly 4/12.
- In the browser (2026-12-20): placed a woodcutter and a cottage, painted roads, rewound the save 3 hours. The welcome-back screen showed +150 coins, +180 wood, −19 bread against rates of +50, +60 and −6 per hour — matching to the unit.
- Type check, lint and production build all clean.

## 9. Outstanding

- **Owner decisions needed:** go-ahead to deploy to Vercel; choice of accounts and storage for server-side saves (plan: same engine on the server validating commands; e.g. AWS DynamoDB for city state plus an auth provider). Nothing on AWS has been created.
- Progression balance: Town Hall upgrades and the bakery/sawmill tier have not been playtested past the first few minutes.
- Quests / guided first session; the early game needs a nudge ("build cottages first — you only have 4 workers").
- Mobile: pinch-zoom is not implemented; the inspector panel covers much of a phone screen.
- The "Bridges" multiplayer layer (trade routes between neighbouring cities), events, research — designed in outline only.
- Sprite art pipeline and sound.
- No tests for the renderer or UI yet.

## 10. Code conventions

- Balance numbers live only in `src/game/config.ts`.
- Engine functions take `now` as a parameter; never read the clock inside `src/game/`.
- UI text speaks to the player plainly ("Not connected to the Town Hall by road — this building is idle.").
