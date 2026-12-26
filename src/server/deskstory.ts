// For the tests only: a few days at the maker's desk, told to the store in
// memory (desk.test.ts) and to Postgres (sql.test.ts).

import { DAY_MS } from "../game";
import { deskAction, type Desk, type DeskStore } from "./desk";

const T0 = Date.UTC(2026, 0, 5, 12);

export async function deskStory(store: DeskStore) {
  const act = (body: Record<string, unknown>, owner: string | null, now: number) => deskAction(store, owner, owner === "me", body, now);
  const log: unknown[] = [];
  await act({ action: "count", what: ["day", "open"] }, null, T0);
  await act({ action: "count", what: ["day", "open", "act"] }, null, T0 + 1);
  await act({ action: "count", what: ["day", "back1"] }, null, T0 + DAY_MS);
  log.push(await act({ action: "tell", kind: "problem", words: "The bridge\nis gone", about: "Town Hall 3" }, "ann", T0));
  log.push(await act({ action: "tell", kind: "idea", words: "More cats", about: "" }, null, T0 + 5));
  log.push(await store.notesSince("ann", T0 - 1), await store.notesSince(null, T0 - 1), await store.notesSince(null, T0 + 5));
  await act({ action: "fault", words: "Error: one" }, null, T0);
  await act({ action: "fault", words: "Error: two" }, null, T0 + 1);
  await act({ action: "fault", words: "Error: one" }, null, T0 + 2);
  await act({ action: "finish", id: 1 }, "me", T0);
  const r = await act({ action: "read" }, "me", T0 + DAY_MS);
  if (r.ok) { const { tallies, notes, faults } = r.desk as Desk; log.push(tallies, notes, faults); }
  return log;
}
