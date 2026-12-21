// The town chronicle: a short history of what happened and when, written as
// it happens (by advance() and by commands). Kept to the last CHRONICLE_MAX
// entries so saves stay small.

import { SEASON_META } from "./config";
import { seasonAt } from "./seasons";
import type { GameState } from "./sim";

export interface ChronicleEntry {
  t: number;
  /** Year and season when it happened, e.g. "Year 2, summer". */
  when: string;
  text: string;
}

export const CHRONICLE_MAX = 80;

/** Record an event. Mutates `s`; call it only on a state you own. */
export function chronicle(s: GameState, t: number, text: string) {
  const season = seasonAt(s, t);
  const entry = { t, when: `Year ${season.year}, ${SEASON_META[season.season].label.toLowerCase()}`, text };
  s.chronicle = [...(s.chronicle ?? []), entry].slice(-CHRONICLE_MAX);
}
