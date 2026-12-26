"use client";

// Who is signed in. Clerk says so on the live site. A test build made with
// NEXT_PUBLIC_LOCAL_PLAYERS=1 has two made-up players instead, one for each
// address of this computer (localhost and 127.0.0.1 keep separate saves), so
// two towns can meet without an account. Its towns live in the server's memory
// and it never works on Vercel (server/setup.ts).

import { useAuth } from "@clerk/nextjs";

export const LOCAL_PLAYERS = process.env.NEXT_PUBLIC_LOCAL_PLAYERS === "1";
/** Sign-in is set up for this build. */
export const CLOUD = LOCAL_PLAYERS || !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

type Account = { isLoaded: boolean; isSignedIn: boolean | undefined; userId: string | null | undefined };
const useLocal = (): Account => ({ isLoaded: true, isSignedIn: true, userId: typeof location !== "undefined" && location.hostname === "127.0.0.1" ? "local_bea" : "local_ann" });
export const useAccount: () => Account = LOCAL_PLAYERS ? useLocal : useAuth;
