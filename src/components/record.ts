// The player's record (game/record.ts) in this browser: where each part is
// kept, and joining it with the copy the account has.

import { cleanRecord, joinRecords, type PlayRecord } from "@/game";
import { call } from "./call";

export const STARS_KEY = "edenbridge.scenario.stars", TODAY_KEY = "edenbridge.today", WEEK_KEY = "edenbridge.challenge.best", SHELF_KEY = "edenbridge.made";
const GONE_KEY = "edenbridge.made.gone", OWNER_KEY = "edenbridge.record.owner", CHANGED = "edenbridge:record";

const read = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; } };
export const readRecord = (): PlayRecord => cleanRecord({ stars: read(STARS_KEY), today: read(TODAY_KEY), week: read(WEEK_KEY), shelf: read(SHELF_KEY), gone: read(GONE_KEY) });

function put(r: PlayRecord) {
  for (const [key, v] of [[STARS_KEY, r.stars], [TODAY_KEY, r.today], [WEEK_KEY, r.week], [SHELF_KEY, r.shelf], [GONE_KEY, r.gone]] as const)
    if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v));
}

/** Keep one or more parts of it, and let the account know (watchRecord). */
export function keepRecord(part: Partial<PlayRecord>) {
  try { put({ ...readRecord(), ...part }); } catch { /* storage full: what was there is still there */ }
  window.dispatchEvent(new Event(CHANGED));
}

/** Join this browser's record with the account's. A record left here by another account is not mixed in. */
async function syncRecord(owner: string) {
  const last = localStorage.getItem(OWNER_KEY), foreign = last !== null && last !== owner;
  const r = await call({ action: "record", record: foreign ? null : readRecord() });
  if (!r.ok) return;
  // Something may have been won while the answer was on its way.
  put(foreign ? cleanRecord(r.record) : joinRecords(readRecord(), cleanRecord(r.record)));
  localStorage.setItem(OWNER_KEY, owner);
}

/** Sync now, and a moment after each change. Returns the way to stop. */
export function watchRecord(owner: string): () => void {
  let id = setTimeout(() => void syncRecord(owner), 0);
  const again = () => { clearTimeout(id); id = setTimeout(() => void syncRecord(owner), 1500); };
  window.addEventListener(CHANGED, again);
  return () => { clearTimeout(id); window.removeEventListener(CHANGED, again); };
}
