"use client";

// Settings > Notifications, for a signed-in player: alerts that arrive while
// the game is closed. Each device has its own switch and choices; the server
// (src/server/alerts.ts) keeps them and does the sending.

import { useCallback, useEffect, useState } from "react";
import { ALERT_GROUPS, ALERT_GROUP_IDS, type AlertGroup } from "@/game";
import { CLOUD, useAccount } from "./account";
import { askToNotify } from "./notify";
import { Switch } from "./switch";

type Choice = { groups: AlertGroup[]; quiet: boolean };
const FIRST: Choice = { groups: [...ALERT_GROUP_IDS], quiet: true };

const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const ask = async (body: Record<string, unknown>): Promise<Record<string, unknown> & { ok: boolean; error?: string }> => {
  try {
    return await (await fetch("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json();
  } catch {
    return { ok: false, error: "Could not reach the server" };
  }
};
const current = async () => (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null;
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** This browser's address at its push service, made for our key. An address can die while the browser still holds it: `fresh` asks for a new one. */
async function subscribe(key: string, fresh: boolean): Promise<PushSubscription> {
  // Asked for here too: waiting for one that nobody registered would wait for ever.
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready, want = bytes(key), old = await reg.pushManager.getSubscription();
  if (old) {
    const has = new Uint8Array(old.options.applicationServerKey ?? new ArrayBuffer(0));
    if (!fresh && has.length === want.length && has.every((v, i) => v === want[i])) return old;
    await old.unsubscribe();
  }
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
}

/** True when the service worker says the test alert reached this browser and was handed to the system (public/sw.js). */
function arrival(ms: number): Promise<boolean> {
  return new Promise((done) => {
    const end = (yes: boolean) => { clearTimeout(id); navigator.serviceWorker.removeEventListener("message", hear); done(yes); };
    const hear = (e: MessageEvent) => { if (e.data?.alerted === "test") end(true); };
    const id = setTimeout(() => end(false), ms);
    navigator.serviceWorker.addEventListener("message", hear);
  });
}

/** Where this device keeps the switch that hides a browser's notifications. */
function whereHidden(): string {
  const ua = navigator.userAgent;
  if (/Windows/.test(ua)) return "Windows is hiding it: open Windows Settings, System, Notifications. Turn on notifications and your browser in the list, and turn off Do not disturb.";
  if (/Android/.test(ua)) return "the phone is hiding it: open the phone's Settings, Notifications, and allow your browser. Check that Do Not Disturb is off.";
  if (/iPhone|iPad/.test(ua)) return "the phone is hiding it: open Settings, Notifications, Edenbridge and allow them. Check that no Focus is on.";
  if (/Mac/.test(ua)) return "the Mac is hiding it: open System Settings, Notifications, allow your browser and turn off any Focus.";
  return "the computer is hiding it: allow your browser in its notification settings.";
}

export function AlertSettings() {
  return CLOUD ? <Alerts /> : null;
}

function Alerts() {
  const { isSignedIn } = useAccount();
  const [key, setKey] = useState<string | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!isSignedIn || !pushSupported()) return;
    const r = await ask({ action: "status", endpoint: (await current())?.endpoint ?? "" });
    if (!r.ok) return setNote(r.error ?? null);
    setKey(r.key as string);
    setChoice(r.device as Choice | null);
  }, [isSignedIn]);
  useEffect(() => { const id = setTimeout(load, 0); return () => clearTimeout(id); }, [load]);

  if (!pushSupported()) return null;
  if (!isSignedIn) return <p className="text-[11px] text-stone-400">Sign in to get alerts when Edenbridge is closed too.</p>;

  const save = async (c: Choice, fresh = false): Promise<unknown> => {
    if (!key) return;
    setBusy(true);
    setNote(null);
    try {
      if (!(await askToNotify())) return setNote("Notifications are blocked for this site. Allow them in the browser's site settings, then try again.");
      const r = await ask({ action: "set", subscription: (await subscribe(key, fresh)).toJSON(), ...c, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
      if (!r.ok) return setNote(r.error ?? null);
      setChoice(c);
      return true;
    } catch {
      setNote("This browser would not set up alerts. Some private windows and in-app browsers do not allow them.");
    } finally {
      setBusy(false);
    }
  };
  const off = async () => {
    setBusy(true);
    setNote(null);
    const sub = await current();
    const r = await ask({ action: "off", endpoint: sub?.endpoint ?? "" });
    if (r.ok) { await sub?.unsubscribe().catch(() => {}); setChoice(null); } else setNote(r.error ?? null);
    setBusy(false);
  };
  const test = async () => {
    setBusy(true);
    const send = async () => ask({ action: "test", endpoint: (await current())?.endpoint ?? "" });
    const heard = arrival(20_000);
    let r = await send();
    if (r.gone && choice) {
      // The old address was dead: get a new one, keep the choices, and try once more.
      if (!(await save(choice, true))) return;
      setBusy(true);
      r = await send();
      if (r.gone) setChoice(null);
    }
    if (r.ok) {
      setNote("Sent. Waiting for it to arrive...");
      setNote((await heard) ? `It reached this browser. If you cannot see it, ${whereHidden()}` : "It was sent, but has not reached this browser yet. Close the browser fully, open it again and try once more.");
    } else setNote(r.gone ? "This browser gave an address that does not work, twice. Close the browser fully, open it again and turn alerts on." : r.error ?? null);
    setBusy(false);
  };

  return (
    <div className={`space-y-2 ${busy ? "opacity-60" : ""}`}>
      <Switch label="🌙 Alerts when the game is closed" on={!!choice} onChange={(v) => { if (!busy) void (v ? save(FIRST, true) : off()); }} />
      {choice && (
        <div className="space-y-1 rounded-xl tile p-2">
          {ALERT_GROUP_IDS.map((g) => (
            <label key={g} className="flex cursor-pointer items-start gap-2 rounded-lg px-1 py-1 hover:bg-veil/10">
              <input type="checkbox" checked={choice.groups.includes(g)} disabled={busy} className="mt-0.5 h-4 w-4 accent-amber-400"
                onChange={(e) => save({ ...choice, groups: ALERT_GROUP_IDS.filter((x) => (x === g ? e.target.checked : choice.groups.includes(x))) })} />
              <span className="text-xs"><span className="text-stone-200">{ALERT_GROUPS[g].name}</span><span className="block text-[11px] text-stone-400">{ALERT_GROUPS[g].note}</span></span>
            </label>
          ))}
          <label className="flex cursor-pointer items-center gap-2 border-t border-veil/10 px-1 pt-2 text-xs text-stone-200">
            <input type="checkbox" checked={choice.quiet} disabled={busy} className="h-4 w-4 accent-amber-400" onChange={(e) => save({ ...choice, quiet: e.target.checked })} />
            Quiet from 10 at night to 8 in the morning
          </label>
          <button onClick={test} disabled={busy} className="mt-1 w-full rounded-lg btn-plain px-2 py-1 text-xs">Send a test alert</button>
        </div>
      )}
      {note && <p className="text-[11px] text-amber-200">{note}</p>}
      <p className="text-[11px] text-stone-400">At most a handful a day, and none while you are playing. This switch is for this device only.</p>
    </div>
  );
}
