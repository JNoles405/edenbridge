"use client";

// Reports a new player's steps (game/tally.ts) and faults in the page, with
// nothing that says who it is. Settings can switch it off, and a browser that
// asks not to be tracked is never counted.

import { useEffect, useRef } from "react";
import { DAY_MS, countSteps, newTrail, type GameState, type Trail } from "@/game";
import { CLOUD } from "./account";

const KEY = "edenbridge.trail.v1";
const quiet = () => (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true || navigator.doNotTrack === "1";
const post = (body: object) => fetch("/api/desk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true });

export function useTally(state: GameState | null, on: boolean, signedIn: boolean) {
  const last = useRef<{ s: GameState | null; signedIn: boolean }>({ s: null, signedIn: false });
  useEffect(() => { last.current = { s: state && !state.challenge ? state : null, signedIn }; }, [state, signedIn]);
  useEffect(() => {
    if (!CLOUD || !on || quiet()) return;
    let busy = false;
    const look = async (minutes: number) => {
      const { s, signedIn } = last.current;
      if (!s || document.hidden || busy) return;
      try {
        const today = Math.floor(Date.now() / DAY_MS), had = localStorage.getItem(KEY), t: Trail = had ? JSON.parse(had) : newTrail(s, today);
        const { counts, trail } = countSteps({ ...t, minutes: t.minutes + minutes }, s, today, signedIn);
        busy = true;
        // Remembered only once the server has it.
        const ok = !counts.length || (await post({ action: "count", what: counts })).ok;
        localStorage.setItem(KEY, JSON.stringify(ok ? trail : { ...t, minutes: t.minutes + minutes }));
      } catch {
        // Offline or storage blocked: try again in a minute.
      } finally {
        busy = false;
      }
    };
    const first = setTimeout(look, 5000, 0), each = setInterval(look, 60_000, 1);
    const seen = new Set<string>();
    const fault = (words: string) => {
      if (!words || seen.has(words) || seen.size >= 3) return;
      seen.add(words);
      void post({ action: "fault", words }).catch(() => {});
    };
    // Only faults in the game's own code: browser add-ons throw in every page they touch.
    const ours = (e: unknown) => (e instanceof Error && (e.stack ?? "").includes("/_next/") ? `${e.name}: ${e.message}` : "");
    const onError = (e: ErrorEvent) => fault(ours(e.error)), onReject = (e: PromiseRejectionEvent) => fault(ours(e.reason));
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onReject);
    return () => { clearTimeout(first); clearInterval(each); window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onReject); };
  }, [on]);
}
