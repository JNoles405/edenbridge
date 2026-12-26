// For the tests only: one player's alerts from switching on to switching off,
// told to the store in memory (alerts.test.ts) and to Postgres (sql.test.ts).

import { FAIR_NOTICE_MS, newGame } from "../game";
import { AWAY_MS, alertAction, planFor, sendDue, type AlertStore } from "./alerts";
import { memoryStore, type CityStore } from "./cities";
import { memorySocialStore, socialAction, updateProfile, type SocialStore } from "./social";
import { makeKeys } from "./webpush";

const T0 = Date.UTC(2026, 0, 5, 12), H = 3_600_000;
export const sub = (n: number) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, keys: { p256dh: makeKeys().publicKey, auth: "BTBZMqHH6r4Tts7J_aSIgg" } });

/** Everything a device can go through; also told to Postgres in sql.test.ts. */
export async function alertStory(store: AlertStore, cities: CityStore = memoryStore(), social: SocialStore = memorySocialStore()) {
  const log: unknown[] = [], sent: string[] = [];
  const s = newGame(1, T0);
  const seen = (await cities.get("ann"))?.version ?? 0;
  await cities.put("ann", s, seen, T0);
  await updateProfile(social, "ann", s, "Annford", T0);
  await socialAction(social, cities, "ann", { action: "holdFair", theme: "food", minutes: 60 }, T0);
  const a = sub(1), b = sub(2);
  log.push((await alertAction(store, "ann", { action: "set", subscription: a, tz: "UTC" })).ok);
  log.push((await alertAction(store, "ann", { action: "set", subscription: b, groups: ["friends", "junk"], quiet: false, tz: "UTC" })).ok);
  log.push((await alertAction(store, "ann", { action: "set", subscription: { endpoint: "https://evil.test/" } })).ok);
  for (const x of [a, b, sub(3)]) { const r = await alertAction(store, "ann", { action: "status", endpoint: x.endpoint }); log.push(r.ok && r.device); }
  const r = await alertAction(store, "bea", { action: "status", endpoint: a.endpoint });
  log.push(r.ok && r.device, (await alertAction(store, "bea", { action: "off", endpoint: a.endpoint })).ok, (await store.devices("ann")).length);
  log.push(await planFor(store, social, "bea", s, T0), await planFor(store, social, "ann", s, T0), await planFor(store, social, "ann", s, T0));
  await store.queue("ann", { at: T0 + 30 * 60_000, group: "friends", title: "A caravan", body: "x", tag: "caravan-1" });
  log.push((await store.nextAt())! <= T0 + 30 * 60_000);
  const send = (gone = false) => async (to: { endpoint: string }, x: { title: string }) => { sent.push(`${to.endpoint.slice(-1)} ${x.title}`); return gone ? "gone" as const : "sent" as const; };
  // Still playing at the time: nothing goes out, and nothing is lost.
  const t1 = T0 + 30 * 60_000;
  await cities.put("ann", s, seen + 1, t1 - 5000);
  log.push(await sendDue(store, t1, send()), sent.length);
  await sendDue(store, t1 + AWAY_MS, send());
  log.push(sent.filter((x) => /caravan/i.test(x)).sort());
  // The fair, to the device that asked for fairs, once.
  for (const t of [T0 + H - FAIR_NOTICE_MS + 1000, T0 + H - FAIR_NOTICE_MS + 6 * 60_000]) await sendDue(store, t, send());
  log.push(sent.filter((x) => /fair opens/.test(x)));
  // A browser that no longer wants them is forgotten.
  await store.queue("ann", { at: T0 + 2 * H, group: "friends", title: "Another", body: "x", tag: "caravan-2" });
  await sendDue(store, T0 + 2 * H, send(true));
  log.push((await store.devices("ann")).length);
  // At night the quiet device hears nothing, and very late news is dropped.
  await alertAction(store, "ann", { action: "set", subscription: a, tz: "UTC" });
  await store.queue("ann", { at: T0 + 11 * H, group: "friends", title: "Night", body: "x", tag: "n" });
  await sendDue(store, T0 + 11 * H, send());
  log.push(sent.filter((x) => /Night/.test(x)).length);
  await store.setPlan("ann", []);
  log.push(await store.nextAt());
  return log;
}
