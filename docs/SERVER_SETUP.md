# Setting up cloud saves (option A: Vercel + Neon + Clerk)

The plan is in [SERVER_PLAN.md](SERVER_PLAN.md). The code that does not need an
account is already in the repository and tested:

- `src/server/cities.ts`: checks an uploaded save and stores it with a version
  lock (a memory store for tests, a Postgres store for Neon);
- `src/server/commands.ts`: runs a command sent over the network, with every
  argument checked (for phase 2);
- `src/server/sync.ts`: what a browser does with its save when the player signs
  in;
- `src/app/api/city/route.ts`: answers 503 "Cloud saves are not set up yet"
  until the steps below are done.

Steps 1 to 3 need the owner, because they create accounts and accept terms.
Step 4 is code.

## 1. Neon database, through Vercel (free plan)

1. Vercel dashboard → project **edenbridge** → **Storage** → **Create
   Database** → **Neon** → choose the **Free** plan → connect it to the project
   for all environments.
2. This adds `DATABASE_URL` (and related variables) to the project's
   environment variables. Nothing needs copying by hand for the live site.
3. In the Neon console that Vercel links to, open the **SQL editor** and run
   [`db/schema.sql`](../db/schema.sql), then [`db/social.sql`](../db/social.sql) (neighbours, guilds, market, invites).

Check afterwards: the plan shows as Free, with no card needed.

## 2. Clerk application (free plan)

1. Sign up at clerk.com and create an application named Edenbridge. Choose
   sign-in methods; suggested: Google plus email code.
2. Under **API keys**, copy `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
   `CLERK_SECRET_KEY`.
3. Add both to the Vercel project's environment variables (Settings →
   Environment Variables), for Production, Preview and Development.

**Use the development keys** (`pk_test_…` and `sk_test_…`) for as long as the game
lives at a `vercel.app` address: Clerk's live keys (`pk_live_…`) need a domain
of your own. Development keys are fine for testing with friends. With a domain,
add it in Vercel, make a production instance in Clerk, and swap the two keys.

Keys are secrets: they go into Vercel's settings, never into chat or the
repository.

## 3. Local development

For the dev server to use them, the same variables go in `.env.local` at the
repository root, which git ignores. Either copy them from the Vercel settings,
or install the Vercel CLI and run `vercel env pull .env.local`. Only needed to
try sign-in on this computer: the live site does not use this file.

## 4. Code (done 2026-12-21)

Installed `@clerk/nextjs` 7.15.3 and `@neondatabase/serverless` 1.2.2. Each piece
switches itself on when its variables exist, so nothing else needs editing:

- `src/server/setup.ts`: `currentOwner()` is Clerk's `auth().userId`, and
  `cityStore()` is `sqlStore(neon(DATABASE_URL))`. Both need the two Clerk keys,
  and the store also needs `DATABASE_URL`.
- `src/proxy.ts` (Next 16's name for middleware) runs `clerkMiddleware()` with
  keys, and passes requests straight through without them. It covers `/api/` only,
  so the game itself opens even when Clerk cannot be reached.
- `src/app/layout.tsx` wraps the app in `<ClerkProvider>` only when
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is set.
- `next.config.ts` sets `NEXT_PUBLIC_CLERK_KEYLESS_DISABLED=1`, so Clerk never
  makes temporary development keys of its own.
- `src/components/cloud.tsx`: `CloudSync` (on sign-in, act on `onSignIn`; save
  every 30 s and when the tab is hidden; a 409 loads the cloud city) and
  `CloudMenu` (sign-in button and save status in the Edenbridge menu). Both are
  mounted only when the publishable key is set.

**After steps 1 to 3, redeploy** (push any commit, or Redeploy in Vercel):
`NEXT_PUBLIC_` values are baked in at build time.

Still to check with real keys: sign in on two browsers; the second sees the
first's city; a stale save is refused; signing out keeps playing locally.
