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
   [`db/schema.sql`](../db/schema.sql).

Check afterwards: the plan shows as Free, with no card needed.

## 2. Clerk application (free plan)

1. Sign up at clerk.com and create an application named Edenbridge. Choose
   sign-in methods; suggested: Google plus email code.
2. Under **API keys**, copy `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
   `CLERK_SECRET_KEY`.
3. Add both to the Vercel project's environment variables (Settings →
   Environment Variables), for Production, Preview and Development.

Keys are secrets: they go into Vercel's settings, never into chat or the
repository.

## 3. Local development

For the dev server to use them, the same variables go in `.env.local` at the
repository root, which git ignores. Either copy them from the Vercel settings,
or install the Vercel CLI and run `vercel env pull .env.local`.

## 4. Code (Claude, once 1 to 3 are done and the packages are approved)

- Install `@clerk/nextjs` and `@neondatabase/serverless` (downloads, so they
  wait for the owner's OK).
- `currentOwner()` in `src/server/setup.ts` returns the Clerk user id.
  `cityStore()` returns `sqlStore(neon(process.env.DATABASE_URL))`.
- Add Clerk's provider and sign-in button. In Next 16 the request hook file is
  `proxy.ts` (it was `middleware.ts`). Read the guide in
  `node_modules/next/dist/docs/` first.
- In the browser: on sign-in, act on `onSignIn()`. Each autosave also PUTs to
  `/api/city`, at most every ~30 s, with the version it was based on. A 409
  conflict loads the cloud city. Signed-out play stays local, as now.
- Check: sign in on two browsers; the second sees the first's city; a stale
  save is refused; the live site still works signed out.
