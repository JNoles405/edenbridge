// What the browser does with its own save when the player signs in
// (docs/SERVER_PLAN.md, phase 1). Pure, so every case is tested.

import type { GameState } from "../game";
import type { StoredCity } from "./cities";

/** Which account, and which cloud version, this browser's save was last synced with. */
export interface CloudLink {
  owner: string;
  version: number;
}

export type SignInAction =
  /** Nothing in the cloud yet: upload this browser's city as the first version. */
  | { kind: "upload" }
  /** This browser holds the latest version: keep playing it. */
  | { kind: "keep-local" }
  /** Another device saved since: load the cloud city. */
  | { kind: "take-remote" }
  /** Two different cities (this browser's was never synced to this account): the player chooses. */
  | { kind: "ask" }
  /** No city anywhere: start a new one. */
  | { kind: "new" };

export function onSignIn(owner: string, local: GameState | null, link: CloudLink | null, remote: StoredCity | null): SignInAction {
  if (!remote) return local ? { kind: "upload" } : { kind: "new" };
  if (!local) return { kind: "take-remote" };
  if (link?.owner === owner) return link.version >= remote.version ? { kind: "keep-local" } : { kind: "take-remote" };
  // A save from before cloud saves, or one synced to a different account.
  return link ? { kind: "take-remote" } : { kind: "ask" };
}
