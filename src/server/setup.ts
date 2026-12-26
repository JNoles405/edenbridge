// The two things a cloud save needs that this repository cannot make on its
// own: who the player is (Clerk) and where cities live (Neon). Each is off
// until its environment variables exist (docs/SERVER_SETUP.md); then every
// cloud route answers 503 and the game saves in the browser only.

import { auth } from "@clerk/nextjs/server";
import { neon } from "@neondatabase/serverless";
import { headers } from "next/headers";
import { memoryStore, sqlStore, type CityStore, type Sql } from "./cities";
import { memorySocialStore, sqlSocialStore, type SocialStore } from "./social";
import { memoryAlertStore, sqlAlertStore, type AlertStore } from "./alerts";
import { memoryDeskStore, sqlDeskStore, type DeskStore } from "./desk";
import { selfMaking } from "./tables";

/** A test build with two made-up players and towns kept in memory (components/account.tsx). Never on Vercel. */
const LOCAL = process.env.NEXT_PUBLIC_LOCAL_PLAYERS === "1" && !process.env.VERCEL;
const memory = globalThis as { edenbridgeLocal?: { cities: CityStore; social: SocialStore; alerts: AlertStore; desk: DeskStore } };
function local() {
  if (!memory.edenbridgeLocal) { const cities = memoryStore(); memory.edenbridgeLocal = { cities, social: memorySocialStore(), alerts: memoryAlertStore(cities), desk: memoryDeskStore() }; }
  return memory.edenbridgeLocal;
}

/** This site's own address: push services want to know who is sending. */
export const siteAddress = () => `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "edenbridge-xi.vercel.app"}`;

/** Sign-in is set up (both Clerk keys exist). */
export const signInReady = () => !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;

/** The signed-in player's Clerk user id, or null. */
export async function currentOwner(): Promise<string | null> {
  if (LOCAL) return (await headers()).get("host")?.startsWith("127.0.0.1") ? "local_bea" : "local_ann";
  if (!signInReady()) return null;
  const { userId } = await auth();
  return userId;
}

let store: CityStore | null = null;
/** The city store, or null until both the database and sign-in are configured. */
export function cityStore(): CityStore | null {
  if (LOCAL) return local().cities;
  const url = process.env.DATABASE_URL;
  if (!url || !signInReady()) return null;
  store ??= sqlStore(selfMaking(neon(url) as unknown as Sql));
  return store;
}

let social: SocialStore | null = null;
/** The social store (db/social.sql), or null until the database and sign-in are configured. */
export function socialStore(): SocialStore | null {
  if (LOCAL) return local().social;
  const url = process.env.DATABASE_URL;
  if (!url || !signInReady()) return null;
  social ??= sqlSocialStore(selfMaking(neon(url) as unknown as Sql));
  return social;
}

let alerts: AlertStore | null = null;
/** Alerts for closed games (src/server/alerts.ts), or null until the database and sign-in are configured. */
export function alertStore(): AlertStore | null {
  if (LOCAL) return local().alerts;
  const url = process.env.DATABASE_URL;
  if (!url || !signInReady()) return null;
  alerts ??= sqlAlertStore(selfMaking(neon(url) as unknown as Sql));
  return alerts;
}

let desk: DeskStore | null = null;
/** Notes, counts and faults (src/server/desk.ts), or null until the database and sign-in are configured. */
export function deskStore(): DeskStore | null {
  if (LOCAL) return local().desk;
  const url = process.env.DATABASE_URL;
  if (!url || !signInReady()) return null;
  desk ??= sqlDeskStore(selfMaking(neon(url) as unknown as Sql));
  return desk;
}
/** The desk is for one account only: the one named in OWNER_ID (a Clerk user id, set in Vercel). */
export const isMaker = (owner: string | null) => !!owner && owner === (LOCAL ? "local_ann" : process.env.OWNER_ID);
