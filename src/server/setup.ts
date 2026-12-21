// The two things a cloud save needs that this repository cannot make on its
// own: who the player is (sign-in) and where cities live (the database).
// Both stay null until the owner has created the Clerk app and the Neon
// database and the packages are installed (docs/SERVER_SETUP.md). Until then
// every cloud route answers 503 and the game saves in the browser only.

import type { CityStore } from "./cities";

/** The signed-in player's account id, or null. Wired to Clerk in setup step 4. */
export async function currentOwner(): Promise<string | null> {
  return null;
}

/** The city store, or null when no database is configured. Wired to Neon in setup step 4. */
export function cityStore(): CityStore | null {
  return null;
}
