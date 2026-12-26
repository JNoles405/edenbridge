"use client";

// Cloud saves in the browser (docs/SERVER_PLAN.md, phase 1). Rendered only
// when Clerk is set up (CLOUD below), so Clerk's hooks always have their
// provider. Signed out, nothing here runs and the game saves locally as before.

import { SignInButton, UserButton } from "@clerk/nextjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { advance, migrate, type GameState } from "@/game";
import type { StoredCity } from "@/server/cities";
import { onSignIn, type CloudLink } from "@/server/sync";
import { Rich } from "./glyph";
import { CLOUD, LOCAL_PLAYERS, useAccount } from "./account";
import { townHold } from "./onetab";
import { watchRecord } from "./record";

export { CLOUD };

const LINK_KEY = "edenbridge.cloud.v1";
/** How often a signed-in game is saved to the cloud. */
export const CLOUD_SAVE_MS = 30_000;

const readLink = (): CloudLink | null => {
  try {
    return JSON.parse(localStorage.getItem(LINK_KEY) ?? "null");
  } catch {
    return null;
  }
};
const writeLink = (l: CloudLink) => localStorage.setItem(LINK_KEY, JSON.stringify(l));

export interface CloudStatus {
  signedIn: boolean;
  savedAt: number | null;
  error: string | null;
}

/** Browsers refuse a request that must outlive its page above 64 KB, headers and all. */
const KEEPALIVE_MAX = 60_000;

async function put(state: GameState, baseVersion: number, leaving = false) {
  const body = JSON.stringify({ state: JSON.stringify(state), baseVersion, leaving });
  const res = await fetch("/api/city", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body,
    keepalive: leaving && new TextEncoder().encode(body).length < KEEPALIVE_MAX,
  });
  return (await res.json()) as { ok: true; version: number } | { ok: false; error: string; conflict?: StoredCity | null };
}

/**
 * Keeps the game and the cloud in step: on sign-in it decides which city wins
 * (onSignIn), then saves every CLOUD_SAVE_MS and when the tab is hidden. If
 * another device saved first, the cloud city is loaded: the server is right.
 */
export function CloudSync({ state, replace, flash, onStatus }: {
  state: GameState | null;
  replace: (s: GameState) => void;
  flash: (msg: string, good?: boolean) => void;
  onStatus: (s: CloudStatus) => void;
}) {
  const { isLoaded, isSignedIn, userId } = useAccount();
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  const [ask, setAsk] = useState<StoredCity | null>(null);
  const ready = useRef<string | null>(null); // the account this browser is synced with

  const saving = useRef(false); // one save at a time: two at once name the same version, and the second would look like another device

  const load = useCallback((owner: string, city: StoredCity) => {
    if (!townHold().owns()) return; // an answer that came after another tab took the town
    replace(advance(migrate(city.state), Date.now()));
    writeLink({ owner, version: city.version });
  }, [replace]);

  const save = useCallback(async (leaving = false) => {
    const owner = ready.current, s = latest.current, link = readLink();
    if (!owner || !s || link?.owner !== owner || saving.current) return;
    saving.current = true;
    try {
      const r = await put(s, link.version, leaving);
      if (r.ok) {
        writeLink({ owner, version: r.version });
        onStatus({ signedIn: true, savedAt: Date.now(), error: null });
      } else if (r.conflict) {
        load(owner, r.conflict);
        flash("☁️ Your city was saved on another device: loaded the latest", true);
      } else {
        onStatus({ signedIn: true, savedAt: null, error: r.error });
      }
    } catch {
      onStatus({ signedIn: true, savedAt: null, error: "Offline: saved in this browser" });
    } finally {
      saving.current = false;
    }
  }, [flash, load, onStatus]);

  // Signing in (or out).
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !userId) {
      ready.current = null;
      onStatus({ signedIn: false, savedAt: null, error: null });
      return;
    }
    if (ready.current === userId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/city");
        const body = await res.json();
        if (cancelled) return;
        if (!body.ok) return onStatus({ signedIn: true, savedAt: null, error: body.error });
        const remote: StoredCity | null = body.city;
        const action = onSignIn(userId, latest.current, readLink(), remote);
        if (action.kind === "ask") return setAsk(remote);
        ready.current = userId;
        if (action.kind === "take-remote" && remote) {
          load(userId, remote);
          flash("☁️ Loaded your city from the cloud", true);
        } else if (action.kind === "upload") {
          writeLink({ owner: userId, version: 0 });
          await save();
          flash("☁️ Your city is now saved in the cloud", true);
        }
        onStatus({ signedIn: true, savedAt: null, error: null });
      } catch {
        onStatus({ signedIn: true, savedAt: null, error: "Could not reach the cloud" });
      }
    })();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn, userId, flash, load, save, onStatus]);

  // Stars, prizes and made scenarios (record.ts) belong to the account too.
  useEffect(() => (isSignedIn && userId ? watchRecord(userId) : undefined), [isSignedIn, userId]);

  // Regular saves, and one more when the tab is hidden or closed.
  useEffect(() => {
    // Now and then a save counts as leaving, so that alerts (server/alerts.ts) are planned even if the computer just goes to sleep.
    let n = 0;
    const id = setInterval(() => void save(++n % 20 === 0), CLOUD_SAVE_MS);
    const hide = () => { if (document.visibilityState === "hidden") void save(true); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", hide); };
  }, [save]);

  if (!ask || !userId) return null;
  const choose = async (keepLocal: boolean) => {
    ready.current = userId;
    if (keepLocal) {
      writeLink({ owner: userId, version: ask.version });
      await save();
    } else {
      load(userId, ask);
    }
    setAsk(null);
  };
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-black/50 p-4">
      <div className="w-full max-w-sm frame p-5 text-stone-200 shadow-2xl">
        <h2 className="font-display text-2xl text-amber-100">Two cities</h2>
        <p className="mt-2 text-sm text-stone-300">Your account already has a city in the cloud, and this browser has a different one. Which do you want to keep playing? The other is replaced.</p>
        <p className="mt-2 text-xs text-stone-400">Cloud city: {ask.state.buildings.length} buildings, saved {new Date(ask.updatedAt).toLocaleString()}. This browser: {state?.buildings.length ?? 0} buildings.</p>
        <div className="mt-4 grid gap-2">
          <button onClick={() => choose(false)} className="rounded-xl btn-gold py-2 font-medium text-amber-100"><Rich>☁️ Load the cloud city</Rich></button>
          <button onClick={() => choose(true)} className="rounded-xl btn-plain py-2 text-stone-200"><Rich>💻 Keep this browser&apos;s city</Rich></button>
        </div>
      </div>
    </div>
  );
}

/** The sign-in line in the Edenbridge menu. */
export function CloudMenu({ status, now }: { status: CloudStatus | null; now: number }) {
  if (!status?.signedIn) {
    return LOCAL_PLAYERS ? null : (
      <SignInButton mode="modal">
        <button className="mb-2 w-full rounded-xl btn-gold py-2 text-sky-100 "><Rich>☁️ Sign in to save in the cloud</Rich></button>
      </SignInButton>
    );
  }
  const ago = status.savedAt ? Math.max(0, Math.round((now - status.savedAt) / 1000)) : null;
  return (
    <div className="mb-2 flex items-center justify-between gap-2 rounded-xl tile px-3 py-2">
      <span className={`text-xs ${status.error ? "text-rose-300" : "text-sky-200"}`}>
        <Rich>{status.error ?? (ago === null ? "☁️ Cloud save on" : `☁️ Saved ${ago < 5 ? "just now" : `${ago}s ago`}`)}</Rich>
      </span>
      {!LOCAL_PLAYERS && <UserButton />}
    </div>
  );
}
