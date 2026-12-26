// Guild wonders: one huge building a whole guild raises together, by its hall
// on the world map. Any member may begin one; everybody sends goods; when a
// stage has all it wants, the masons raise it by themselves. Finished, it
// helps every member's town for as long as they are in the guild. The server
// keeps the shared record (server/guildwonders.ts); this is the rules. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { ORDER_VALUE, type Resource } from "./config";
import { advance, type GameState } from "./sim";

export const GUILD_WONDER_IDS = ["bazaar", "oak", "forge"] as const;
export type GuildWonderId = (typeof GUILD_WONDER_IDS)[number];
export const isGuildWonder = (v: unknown): v is GuildWonderId => (GUILD_WONDER_IDS as readonly unknown[]).includes(v);

/** Hours the masons need for each stage once its goods are in. */
export const RAISE_HOURS = [12, 16, 20, 24];
export const WONDER_STAGES = RAISE_HOURS.length;
/** What it asks for grows with the guild's members when it is begun, from this many. */
export const WONDER_MIN_SCALE = 2;

export const BAZAAR_PAY = 0.08, OAK_MOOD = 5, FORGE_WORK = 0.05;
/** For everybody who gave, when it is finished. */
export const GIVER_REPUTATION = 10;

type Needs = [Resource, number][];
export const GUILD_WONDERS: Record<GuildWonderId, { name: string; icon: string; blurb: string; effect: string; stages: { name: string; needs: Needs }[] }> = {
  bazaar: {
    name: "The Golden Bazaar", icon: "🕌", blurb: "Terraces of stalls under a golden dome, where every road ends.", effect: "Orders, ships and caravans pay 8% more in every member's town",
    stages: [
      { name: "The terraces", needs: [["stone", 1400], ["wood", 900], ["bread", 200]] },
      { name: "The arcades", needs: [["stone", 1200], ["planks", 600], ["tools", 80]] },
      { name: "The awnings", needs: [["planks", 700], ["wool", 500], ["cloth", 400]] },
      { name: "The golden dome", needs: [["stone", 1500], ["glass", 350], ["tools", 250]] },
    ],
  },
  oak: {
    name: "The Lantern Oak", icon: "🌳", blurb: "The oldest tree there is, with stairs, halls and a thousand lanterns in its branches.", effect: "+5 mood in every member's town",
    stages: [
      { name: "The roots and the stair", needs: [["wood", 1500], ["stone", 700], ["bread", 200]] },
      { name: "The first landings", needs: [["planks", 800], ["wood", 900], ["fruit", 300]] },
      { name: "The halls in the crown", needs: [["planks", 900], ["cloth", 350], ["fish", 500]] },
      { name: "The thousand lanterns", needs: [["glass", 500], ["honey", 250], ["wood", 1500]] },
    ],
  },
  forge: {
    name: "The Titan Forge", icon: "⚒️", blurb: "A mountain with a fire in it, and a hammer nobody can lift alone.", effect: "Every workplace in every member's town turns out 5% more",
    stages: [
      { name: "The hollow hill", needs: [["stone", 1700], ["wood", 900], ["fish", 150]] },
      { name: "The furnaces", needs: [["stone", 1500], ["iron", 500], ["wood", 1200]] },
      { name: "The chimneys", needs: [["stone", 1700], ["planks", 500], ["iron", 700]] },
      { name: "The titan's hammer", needs: [["iron", 1100], ["tools", 300], ["ale", 350]] },
    ],
  },
};

/** As the server keeps it. `stage` counts stages whose goods are all in; the masons are done with the last of them at `readyAt`. */
export interface GuildWonder { kind: GuildWonderId; scale: number; stage: number; got: number[]; readyAt: number }

export const wonderScale = (members: number) => Math.max(WONDER_MIN_SCALE, members);
/** What the stage being gathered for wants in all, or an empty list when every stage has its goods. */
export const wonderNeeds = (w: Pick<GuildWonder, "kind" | "scale" | "stage">): Needs => (GUILD_WONDERS[w.kind].stages[w.stage]?.needs ?? []).map(([r, n]) => [r, n * w.scale]);
/** Stages standing now: 0 (a marked-out site) to WONDER_STAGES. */
export const wonderStands = (w: Pick<GuildWonder, "stage" | "readyAt">, now: number) => Math.max(0, w.stage - (w.readyAt > now ? 1 : 0));
export const wonderDone = (w: Pick<GuildWonder, "stage" | "readyAt">, now: number) => wonderStands(w, now) >= WONDER_STAGES;

/** Why a gift cannot be taken, or which of the stage's goods it is. */
export function wonderGift(w: GuildWonder, good: unknown, now: number): { error: string } | { index: number; need: number } {
  if (w.stage >= WONDER_STAGES) return { error: "It has all it needs" };
  if (w.readyAt > now) return { error: "The masons are at work: the next stage opens when they are done" };
  const needs = wonderNeeds(w), index = needs.findIndex(([r]) => r === good);
  if (index < 0) return { error: "It does not need that now" };
  if (w.got[index] >= needs[index][1]) return { error: "There is enough of that already" };
  return { index, need: needs[index][1] };
}

const has = (s: GameState, k: GuildWonderId) => !!s.guild?.wonders?.includes(k);
export const guildWonderPay = (s: GameState) => (has(s, "bazaar") ? 1 + BAZAAR_PAY : 1);
export const guildWonderMood = (s: GameState) => (has(s, "oak") ? OAK_MOOD : 0);
export const guildWonderWork = (s: GameState) => (has(s, "forge") ? 1 + FORGE_WORK : 1);

/** The wonder is finished: thanks for everybody who gave, a tenth of what they gave in coins. */
export function wonderThanks(state: GameState, list: { kind: GuildWonderId; value: number }[], now: number): Result {
  if (!list.length) return { ok: false, error: "Nothing to thank you for yet" };
  const next = structuredClone(advance(state, now));
  for (const w of list) {
    next.reputation = (next.reputation ?? 0) + GIVER_REPUTATION;
    next.resources.coins += Math.round(w.value / 10);
    chronicle(next, now, `${GUILD_WONDERS[w.kind].name} is finished, and this town's name is cut into it.`);
  }
  return { ok: true, state: next };
}
export const giftWorth = (good: Resource) => ORDER_VALUE[good] ?? 1;
