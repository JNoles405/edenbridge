// When the next alert is due, kept in the shared cache. The timer asks this
// every five minutes; asking the database instead would keep it awake all day
// and night for nothing.

import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { alertStore } from "./setup";

export async function nextAlert(): Promise<number | null> {
  "use cache: remote";
  cacheTag("alerts");
  cacheLife({ stale: 300, revalidate: 12 * 3600, expire: 7 * 24 * 3600 });
  return (await alertStore()?.nextAt()) ?? null;
}

/** The list has changed: look again next time. */
export const alertsChanged = () => revalidateTag("alerts", { expire: 0 });
