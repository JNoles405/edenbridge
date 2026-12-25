// Great works: what a town that has everything does next. Three of them, at
// Town Hall 10, each too big to pay for at once. The site is marked out like
// any building; then each of its four stages wants goods, handed over as the
// town has them, and when all are in the masons work for hours by themselves.
// Every finished stage helps the whole town for good. Pure.

import { chronicle } from "./chronicle";
import type { BuildingType, Resource, ResourceBag } from "./config";
import type { Result } from "./commands";
import { advance, type Building, type GameState } from "./sim";

export const WORK_TYPES = ["cathedral", "palace", "lighthouse"] as const satisfies readonly BuildingType[];
export type Work = (typeof WORK_TYPES)[number];
export const isWork = (t: BuildingType): t is Work => (WORK_TYPES as readonly BuildingType[]).includes(t);

export const WORKS_TOWNHALL = 10;
/** Level 1 is the marked-out site; each stage adds one. */
export const WORK_TOP = 5;
export const STAGE_HOURS = [6, 10, 14, 18];
export const STAGE_REPUTATION = 5;
/** Per finished stage. */
export const CATHEDRAL_MOOD = 2, PALACE_TAX = 0.04, LIGHTHOUSE_CARGO = 0.08;

export interface WorkStage { name: string; wants: ResourceBag }
export const WORKS: Record<Work, { icon: string; stages: WorkStage[]; done: string }> = {
  cathedral: {
    icon: "⛪", done: "The cathedral is finished. The bells were rung until somebody had to be sent up to stop them.",
    stages: [
      { name: "The crypt and the floor", wants: { stone: 9000, wood: 4000 } },
      { name: "The walls and pillars", wants: { stone: 12000, planks: 3000, iron: 600 } },
      { name: "The roof and windows", wants: { planks: 5000, glass: 900, tools: 400 } },
      { name: "The towers and bells", wants: { coins: 40000, stone: 8000, iron: 1200, fine: 200 } },
    ],
  },
  palace: {
    icon: "🏰", done: "The palace is finished. The crown sent a chair, in case it should ever visit.",
    stages: [
      { name: "The terraces", wants: { stone: 10000, planks: 2500 } },
      { name: "The great hall", wants: { stone: 9000, planks: 5000, tools: 400 } },
      { name: "The wings", wants: { planks: 5000, glass: 1100, cloth: 800 } },
      { name: "The dome and gilding", wants: { coins: 60000, iron: 1000, fine: 300, books: 150 } },
    ],
  },
  lighthouse: {
    icon: "🗼", done: "The lighthouse is lit. Ships that had never heard of the town are asking what it is called.",
    stages: [
      { name: "The rock and the footing", wants: { stone: 11000, wood: 3000 } },
      { name: "The lower tower", wants: { stone: 10000, iron: 700, tools: 300 } },
      { name: "The upper tower", wants: { stone: 7000, planks: 4000, iron: 900 } },
      { name: "The lantern", wants: { coins: 40000, glass: 1500, iron: 800, fine: 150 } },
    ],
  },
};

/** What the finished stages of a work do at a level, in the player's words. */
export function workEffect(w: Work, level: number) {
  const n = Math.max(0, level - 1);
  return w === "cathedral" ? `+${CATHEDRAL_MOOD * n} mood` : w === "palace" ? `+${Math.round(PALACE_TAX * n * 100)}% taxes` : `+${Math.round(LIGHTHOUSE_CARGO * n * 100)}% cargo on every boat`;
}
const stagesDone = (s: GameState, w: Work) => s.buildings.reduce((n, b) => (b.type === w ? Math.max(n, b.level - 1) : n), 0);
export const worksMood = (s: GameState) => CATHEDRAL_MOOD * stagesDone(s, "cathedral");
export const worksTaxMult = (s: GameState) => 1 + PALACE_TAX * stagesDone(s, "palace");
export const worksCargoMult = (s: GameState) => 1 + LIGHTHOUSE_CARGO * stagesDone(s, "lighthouse");

/** The stage a site gathers for, or null while the masons work or when it is finished. */
export const stageOf = (b: Building): WorkStage | null => (isWork(b.type) && !b.construction && b.level >= 1 ? WORKS[b.type].stages[b.level - 1] ?? null : null);
/** What a stage still wants. */
export function stillWanted(s: GameState, b: Building): [Resource, number, number][] {
  const st = stageOf(b), given = s.works?.[b.type as Work] ?? {};
  return st ? (Object.entries(st.wants) as [Resource, number][]).map(([r, n]) => [r, given[r] ?? 0, n]) : [];
}
export const workReady = (s: GameState) => s.buildings.some((b) => isWork(b.type) && stillWanted(s, b).some(([r, g, n]) => g < n && s.resources[r] >= Math.min(n - g, n * 0.1)));

/** Hand over as much of one good as the town has and the stage wants. The last of it sets the masons to work. */
export function giveToWork(state: GameState, id: number, good: Resource, now: number): Result & { started?: boolean; gave?: number } {
  const s = advance(state, now), b = s.buildings.find((x) => x.id === id);
  if (!b || !isWork(b.type)) return { ok: false, error: "No great work here" };
  if (!stageOf(b)) return { ok: false, error: b.construction ? "The masons are at work" : "It is finished" };
  const row = stillWanted(s, b).find(([r]) => r === good);
  if (!row || row[1] >= row[2]) return { ok: false, error: "They have all they need of that" };
  const gave = Math.min(Math.floor(s.resources[good]), row[2] - row[1]);
  if (gave < 1) return { ok: false, error: "The stores are empty" };
  const next = structuredClone(s), type = b.type, given = { ...next.works?.[type], [good]: row[1] + gave };
  next.resources[good] -= gave;
  next.works = { ...next.works, [type]: given };
  const started = WORKS[type].stages[b.level - 1] && (Object.entries(WORKS[type].stages[b.level - 1].wants) as [Resource, number][]).every(([r, n]) => (given[r] ?? 0) >= n);
  if (started) {
    delete next.works[type];
    next.buildings.find((x) => x.id === id)!.construction = { toLevel: b.level + 1, startedAt: now, endsAt: now + STAGE_HOURS[b.level - 1] * 3_600_000 };
  }
  return { ok: true, state: next, started, gave };
}

/** A stage is finished: the town hears of it. Called from advance(). Mutates `s`. */
export function workFinished(s: GameState, b: Building, t: number) {
  if (!isWork(b.type) || b.level < 2) return;
  s.reputation = (s.reputation ?? 0) + STAGE_REPUTATION;
  chronicle(s, t, b.level >= WORK_TOP ? WORKS[b.type].done : `At the ${b.type}, the masons finished ${WORKS[b.type].stages[b.level - 2].name.toLowerCase()}.`);
}
