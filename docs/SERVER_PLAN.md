# Server plan: accounts, cloud saves and real Bridges

Status: **proposal, nothing created, nothing spent.** Written 2026-12-21. Every
price below was looked up that day and must be checked against the provider's
own pricing page before anything is turned on; several sources disagreed.

## What the server is for

1. **Accounts and cloud saves.** Today a city lives in one browser's
   `localStorage`: clearing the browser loses it, it cannot move to a phone, and
   anyone can edit it.
2. **Server-authoritative play.** The server runs the same rules (`src/game/`)
   and is the only place a city changes. This is what makes trading with other
   players fair: nobody can hand-edit 1M coins and trade them away.
3. **Real Bridges.** Replace the three game-run neighbours with real players'
   towns.

## Why the code is already most of the way there

- `src/game/` is pure: no clock, no DOM, and commands return
  `{ ok, state } | { ok: false, error }` without mutating. A server can run
  `placeBuilding(state, …, now)` with **its own** `now` and get the same answer
  the browser got.
- `advance()` is deterministic and offline catch-up equals online play (tested),
  so the server never has to "tick" cities: it advances a city only when that
  city is touched.
- Random events (fires, floods, visitors, orders, neighbours) are hashed from the
  seed, never `Math.random`, so the server can re-derive them.

## Measured sizes

- The owner's live save: **2,838 bytes** of JSON for 36 buildings, with the
  chronicle (capped at 80 entries). A late-game city of a few hundred buildings
  should stay under about 40 KB (estimate, not measured).

## How it would work

```
browser ──POST /api/command {cityId, version, name, args}──▶ Vercel route handler
                                                              │ check the session (who is this?)
                                                              │ load city row (state, version)
                                                              │ result = commands[name](state, ...args, Date.now())
                                                              │ save if ok and version unchanged (optimistic lock)
browser ◀── { ok, state, version } or { ok:false, error } ───┘
```

- The browser keeps playing locally for instant feedback (as now) and sends each
  command. If the server says no, or the version moved (another device), the
  browser takes the server's state. The server is always right.
- The client clock is never trusted. The server stamps `now`.
- Rate limit per account (a few commands a second is plenty for a city builder).
- **First sign-in uploads the local save once**, marked as imported. After that
  `localStorage` is only a cache.

### Tables

| Table | Holds |
|---|---|
| `users` | id from the sign-in provider, display name, created |
| `cities` | id, owner, `state` (JSON), `version`, updated, region (for matching neighbours) |
| `bridges` | city A, city B, built at, status (proposed / open / closed) |
| `shipments` | from city, to city, resource, amount, sent at, claimed at |

### Real Bridges without breaking determinism

Each city keeps simulating on its own, exactly as now. A trade route between
two real towns does not reach into the other city's state. Instead:

1. When your city advances, its route posts **shipments** (what was sent, and
   when) instead of conjuring the neighbour's goods.
2. When the neighbour's city is next loaded, the server delivers waiting
   shipments into its store (storage caps apply; any overflow is returned or
   lost, to be decided).
3. Payment comes back the same way.

So trade is asynchronous, like letters: a neighbour who is away for a week gets
a week of shipments when they return. Neighbours are matched by Town Hall level
and region; the three game-run towns stay as a fallback until real ones fill
the slots.

**Not in this plan:** chat between players. It brings moderation and safety
work and should be its own decision.

## The two options

### A. Stay on Vercel: Neon Postgres + Clerk (recommended to start)

- **Database:** Neon Postgres through the Vercel Marketplace (one dashboard,
  billed through Vercel). Free plan, as found: 1 GB storage per project, 100
  compute-hours a month, scale to zero after 5 minutes idle.
  - 1 GB holds roughly 25,000 cities at 40 KB each.
  - **The catch:** compute-hours count while the database is awake. If somebody
    is playing at every hour of the day, the database never sleeps, and a month
    of always-awake at the smallest size likely uses more than 100 hours (to be
    measured once it runs). Then the free plan stops serving until the next
    month, or it moves to Neon's usage-based paid plan. One user reported being
    billed a few dollars of overage on the free plan through Vercel.
- **Accounts:** Clerk, free for 50,000 monthly retained users per app (raised in
  February 2026). Google and email sign-in out of the box, with drop-in Next.js
  components.
- **Good:** least new code, JSON in a `jsonb` column, joins for bridges and
  shipments, everything inside the existing Vercel project.

### B. AWS: DynamoDB + Cognito, called from Vercel

- **Database:** DynamoDB's always-free allowance, as found: 25 GB, 25 write and
  25 read capacity units, **provisioned mode only** (on-demand has no free
  allowance, per one source). No idle cost: nothing is billed for being awake.
  - **The catch:** one write unit is 1 KB a second, so saving a whole 30 KB
    city costs 30 units. At 25 provisioned units the table manages less than
    one full save a second before throttling. That is fine for a handful of
    players. Beyond that it needs compressed saves, a command log with
    occasional snapshots, or paid capacity.
  - AWS changed its free tier for new accounts in 2025. Whether the always-free
    DynamoDB allowance applies depends on the account's plan: check this in
    the console before relying on it.
- **Accounts:** Cognito Lite or Essentials, 10,000 monthly active users free,
  with no end date.
- **Access from Vercel:** Vercel's OIDC federation into an AWS IAM role, so no
  long-lived AWS keys sit in environment variables. The role can only reach
  the one table.
- **Good:** truly $0 while small, no compute-hour cliff, and it is where the
  original brief said the backend would go.
- **Bad:** more moving parts (two consoles, IAM, a table design built around
  the write-unit cost).

### Either way: the Vercel plan

The Vercel team's plan could not be read through the API. **If it is Hobby,
Vercel limits it to non-commercial personal use.** A game that will sell
anything (ads, a premium currency, a supporter pack) needs the paid Pro plan.
Hobby includes about 1,000,000 function calls a month. At a command every few
seconds of active play, that is somewhere around 10,000 to 20,000 player-hours a
month (an estimate).

## Phases

| Phase | What | Needs from the owner |
|---|---|---|
| 0 | Choose A or B; confirm the Vercel plan; say whether the game will ever be commercial | a decision |
| 1 | Sign-in, plus cloud save of the whole state on each autosave (no validation yet). Import the local save on first sign-in. | creating the database and sign-in accounts (free tiers), and adding their keys to Vercel |
| 2 | Server-authoritative commands: `/api/command` runs `src/game/` and the browser defers to it | nothing new |
| 3 | Real neighbours and shipments; game-run towns fill empty slots | nothing new |
| 4 | Later: shared guild projects, leaderboards, maybe chat (a separate safety decision) | decisions |

Each phase ships on its own and keeps the game playable signed-out (local-only)
until phase 2 makes signing in required for trading with real players.

## Risks

- **Two sources of truth during phase 1.** Last write wins per device. This is
  acceptable only because phase 2 follows.
- **Rules changes become migrations.** Once cities live on the server, a balance
  change changes everyone's city at their next load. `migrate()` already exists;
  give the server a rules version, and test every migration against real saves.
- **Bad trading partners.** A neighbour who quits leaves a route that sends
  goods into the void. Routes to cities idle for more than about 14 days should
  close themselves (a number to tune).

## Sources (looked up 2026-12-21)

- Neon free plan: https://neon.com/faqs/free-plan-limits-and-quotas, https://neon.com/docs/introduction/free-plan
- Neon on the Vercel Marketplace: https://vercel.com/marketplace/neon, https://neon.com/docs/guides/vercel-native-integration
- Overage report: https://community.vercel.com/t/billing-dispute-with-marketplace-account-neon/50111
- Vercel Hobby plan: https://vercel.com/docs/plans/hobby, https://vercel.com/docs/limits/fair-use-guidelines
- DynamoDB pricing: https://aws.amazon.com/dynamodb/pricing/, https://builder.aws.com/content/3KlSd7COLOAukLb2mPBFp3zN2dI/design-dynamodb-to-stay-in-the-always-free-tier
- Cognito pricing: https://aws.amazon.com/cognito/pricing/
- Clerk pricing: https://clerk.com/pricing, https://clerk.com/changelog/2026-02-05-new-plans-more-value
