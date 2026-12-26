// What happened to the town while nobody was watching: told by comparing how it
// was left with how it is now, worst first. Pure, and nothing is stored.

import { BUILDINGS, RESOURCE_META, isWay, type Resource } from "./config";
import { contentmentOf } from "./mood";
import type { Building, GameState } from "./sim";

export interface AwayNews {
  icon: string;
  text: string;
  /** Bad things, and those that still need somebody. */
  bad: boolean;
  /** The building to go to. */
  id?: number;
}

const nameOf = (b: Building) => BUILDINGS[b.type].name.toLowerCase();
const goods = (bag: Partial<Record<Resource, number>>) => (Object.entries(bag) as [Resource, number][]).filter(([, n]) => n >= 1).map(([r, n]) => `${Math.round(n)} ${RESOURCE_META[r].label.toLowerCase()}`).join(", ");

export function awayNews(before: GameState, after: GameState): AwayNews[] {
  const now: AwayNews[] = [], past: AwayNews[] = [], good: AwayNews[] = [], old = new Map(before.buildings.map((b) => [b.id, b])), left = new Set(after.buildings.map((b) => b.id));
  const since = before.time, real = after.buildings.filter((b) => !isWay(b.type));
  /** One line for one building, one line for many of a kind. */
  const each = (to: AwayNews[], list: Building[], icon: string, one: (b: Building) => string, many: (n: number) => string, bad = true) => {
    if (list.length > 2) to.push({ icon, text: many(list.length), bad, id: list[0].id });
    else for (const b of list) to.push({ icon, text: one(b), bad, id: b.id });
  };
  each(now, real.filter((b) => b.fire && !b.fire.doused), "🔥", (b) => `The ${nameOf(b)} is on fire`, (n) => `${n} buildings are on fire`);
  each(now, real.filter((b) => b.strike), "✊", (b) => `The crew of the ${nameOf(b)} is on strike`, (n) => `${n} crews are on strike`);
  each(now, real.filter((b) => b.flood), "🌊", (b) => `The ${nameOf(b)} is under water`, (n) => `${n} buildings are under water`);
  if (after.raid) now.push({ icon: "🗡️", text: "Bandits are on the road to the town", bad: true });
  if (after.resources.bread < 1 && after.resources.fish < 1) now.push({ icon: "🍞", text: "There is no bread and no fish left", bad: true });

  each(past, real.filter((b) => b.level < (old.get(b.id)?.level ?? 0)), "🏚️", (b) => `The ${nameOf(b)} burned, and fell to level ${b.level}`, (n) => `${n} buildings burned, and lost a level`);
  const gone = before.buildings.filter((b) => !isWay(b.type) && !left.has(b.id)).length;
  if (gone) past.push({ icon: "🏚️", text: gone === 1 ? "A building burned to the ground" : `${gone} buildings burned to the ground`, bad: true });
  const raid = after.lastRaid, theft = after.lastTheft;
  if (raid && raid.at > since) {
    if (raid.held) good.push({ icon: "🛡️", text: "Bandits came, and were driven off", bad: false });
    else past.push({ icon: "🗡️", text: `Bandits broke in${raid.lost && goods(raid.lost) ? ` and took ${goods(raid.lost)}` : ""}`, bad: true });
  }
  if (theft && theft.at > since) {
    const at = after.buildings.find((b) => b.id === theft.id), where = at ? ` at the ${nameOf(at)}` : "";
    if (theft.caught) good.push({ icon: "🏮", text: `The watch caught a thief${where}`, bad: false, id: at?.id });
    else past.push({ icon: "🦝", text: `A thief${where} took ${goods({ [theft.res]: theft.n }) || "nothing much"}`, bad: true, id: at?.id });
  }
  const mood = Math.round(contentmentOf(after) - contentmentOf(before)), sick = (after.sick ?? 0) - (before.sick ?? 0);
  if (mood <= -10) past.push({ icon: "😟", text: `People are less happy: ${mood} mood`, bad: true });
  if (sick >= 3) past.push({ icon: "🤒", text: `${sick} more people are ill`, bad: true });
  each(good, real.filter((b) => b.level > (old.get(b.id)?.level ?? 0)), "🔨", (b) => ((old.get(b.id)?.level ?? 0) ? `The ${nameOf(b)} was raised to level ${b.level}` : `The ${nameOf(b)} is finished`), (n) => `${n} buildings were finished or raised`, false);
  const chores = (after.chores?.count ?? 0) - (before.chores?.count ?? 0);
  if (chores > 0) good.push({ icon: "👑", text: `Your steward saw to ${chores} ${chores === 1 ? "chore" : "chores"}`, bad: false });
  return [...now, ...past, ...good];
}
