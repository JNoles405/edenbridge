// The town ledger: every building in one list, with its people and whatever is
// wrong with it, and one button that puts everybody idle to work. Pure.

import type { Result } from "./commands";
import { BUILDINGS, BUILD_GROUPS, RESOURCE_META, isHome, isWay, type BuildingType, type Resource } from "./config";
import { advance, analyze, jobsAt, type Analysis, type Building, type GameState } from "./sim";

/** A good this workplace uses and the stores are out of. */
const outOf = (s: GameState, a: Analysis, b: Building): Resource | null =>
  isHome(b.type) ? null : (Object.keys(a.reports.get(b.id)?.consumes ?? {}) as Resource[]).find((r) => s.resources[r] < 1) ?? null;

/** What is wrong with a building, the worst first, or null. */
export function wrongWith(s: GameState, a: Analysis, b: Building): string | null {
  const r = a.reports.get(b.id);
  if (b.fire) return "On fire";
  if (b.flood) return "Flooded";
  if (b.strike) return "On strike";
  if (b.level < 1 || !r) return null;
  if (!r.connected && !isWay(b.type)) return "No road to the Town Hall";
  if (r.jobs > 0 && !r.staffed) return "Nobody works here";
  const out = r.jobs > 0 ? outOf(s, a, b) : null;
  if (out) return `Out of ${RESOURCE_META[out].label.toLowerCase()}`;
  return null;
}

export interface LedgerRow { type: BuildingType; group: string; all: Building[]; jobs: number; staffed: number; trouble: number }
/** The town's buildings by kind, in the order of the build menu. Roads and walls are left out. */
export function ledgerOf(s: GameState, a: Analysis): LedgerRow[] {
  const rows = new Map<BuildingType, LedgerRow>();
  for (const b of s.buildings) {
    if (isWay(b.type) || b.type === "wall") continue;
    const row = rows.get(b.type) ?? { type: b.type, group: BUILD_GROUPS.find((g) => g.types.includes(b.type))?.id ?? "homes", all: [], jobs: 0, staffed: 0, trouble: 0 }, r = a.reports.get(b.id);
    row.all.push(b);
    row.jobs += r?.jobs ?? 0;
    row.staffed += r?.staffed ?? 0;
    if (wrongWith(s, a, b)) row.trouble++;
    rows.set(b.type, row);
  }
  const order = ["townhall", ...BUILD_GROUPS.flatMap((g) => g.types)];
  for (const row of rows.values()) row.all.sort((p, q) => q.level - p.level || p.id - q.id);
  return [...rows.values()].sort((p, q) => order.indexOf(p.type) - order.indexOf(q.type));
}

/** Food first, then raw goods, then the rest. */
const FIRST = ["food", "production", "crafts", "iron"].flatMap((id) => BUILD_GROUPS.find((g) => g.id === id)!.types);
const turn = (t: BuildingType) => (FIRST.includes(t) ? FIRST.indexOf(t) : FIRST.length);

/** Empty jobs that somebody could take now, in the order they are filled: places that have run out of what they use come last. */
export function openJobs(s: GameState, a: Analysis): { b: Building; n: number }[] {
  return s.buildings.flatMap((b) => {
    if (!BUILDINGS[b.type].workers || b.level < 1 || b.fire || b.flood || b.strike || !a.reports.get(b.id)?.connected) return [];
    const n = jobsAt(b.type, b.level) - (b.workers ?? 0);
    return n > 0 ? [{ b, n, dry: outOf(s, a, b) ? 1 : 0 }] : [];
  }).sort((p, q) => p.dry - q.dry || turn(p.b.type) - turn(q.b.type) || p.b.id - q.b.id);
}

/** Put idle people into the empty jobs. */
export function fillJobs(state: GameState, now: number): Result {
  const s = advance(state, now), a = analyze(s), open = openJobs(s, a);
  if (!open.length) return { ok: false, error: "There are no empty jobs" };
  if (a.idle < 1) return { ok: false, error: "Nobody is idle: build more homes" };
  const next = structuredClone(s);
  let left = a.idle;
  for (const { b, n } of open) {
    const go = Math.min(n, left);
    next.buildings.find((x) => x.id === b.id)!.workers = (b.workers ?? 0) + go;
    if (!(left -= go)) break;
  }
  return { ok: true, state: next };
}
