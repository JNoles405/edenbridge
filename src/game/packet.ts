// The packet barge: a trading barge that keeps a timetable. It lies at the
// town's landing from the turn of spring, summer and autumn, leaves 95 minutes
// in whether it is full or not, and is home two minutes before the season is
// out (in winter it lies in the ice). It has room for three crates of goods
// the town makes, and brings building materials for every crate that was
// filled. Three full barges earn a keystone, which makes one upgrade cost
// less stone, timber and tools. Pure: the crates are a roll on the seed and
// the season's number.

import { ORDER_VALUE, SEASON_MS, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import { grossOutput } from "./orders";
import { seasonEpoch } from "./seasons";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, Building, GameState } from "./sim";

const MIN = 60_000;
/** Into the season: when it leaves, and when it is home. A ship at the harbour has sailed by then. */
export const PACKET_LEAVES = 95 * MIN, PACKET_BACK = 118 * MIN;
/** What comes back is worth this many times what went. */
export const PACKET_RATE = 1.35;
/** Full barges to a keystone, keystones a town can keep, and what one takes off an upgrade's materials. */
export const KEYSTONE_BARGES = 3, KEYSTONE_MAX = 3, KEYSTONE_OFF = 0.3;
/** Building materials it brings, and the Town Hall level each needs. */
export const PACKET_BRINGS: [Resource, number][] = [["planks", 1], ["stone", 1], ["tools", 5]];

export interface PacketCrate { good: Resource; amount: number; gives: Resource; brings: number; full?: boolean }
export interface Packet {
  /** Which season it belongs to, counted from the first spring. */
  slot: number;
  crates: PacketCrate[];
  leavesAt: number;
  backAt: number;
  /** What it brought, once it is home: goods stored, coins for what would not fit, and whether it earned a keystone. */
  home?: { goods: ResourceBag; coins: number; full: boolean; keystone: boolean };
}

const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
const runs = (slot: number) => ((slot % 4) + 4) % 4 !== 3;
const slotAt = (s: GameState, t: number) => Math.floor((t - seasonEpoch(s)) / SEASON_MS);

/** The landing it lies at: the first with a crew and a road. */
export const packetLanding = (s: GameState, a: Analysis): Building | undefined =>
  s.buildings.find((b) => b.type === "landing" && b.level >= 1 && !b.fire && !b.strike && a.reports.get(b.id)?.active && a.reports.get(b.id)!.staffed > 0);

/** The barge while it can be loaded. */
export const packetIn = (s: GameState, t = s.time) => (s.packet && t < s.packet.leavesAt ? s.packet : null);

/** The next time a barge is ready to load, strictly after `t`. */
export function nextPacketIn(s: GameState, t: number) {
  let k = slotAt(s, t) + 1;
  while (!runs(k)) k++;
  return seasonEpoch(s) + k * SEASON_MS;
}

/** When the timetable next moves. */
export function nextPacket(s: GameState, t: number) {
  const p = s.packet;
  if (!p && !s.buildings.some((b) => b.type === "landing")) return Infinity;
  let at = nextPacketIn(s, t);
  if (p) for (const x of [p.leavesAt, p.backAt]) if (x > t) at = Math.min(at, x);
  return at;
}

/** The crates of this season's barge, for the town as it stands. */
export function makePacket(s: GameState, a: Analysis, slot: number): Packet {
  const r = (k: number) => roll(s.seed, slot, 460 + k), th = Math.max(1, a.townhallLevel), start = seasonEpoch(s) + slot * SEASON_MS;
  const mats = PACKET_BRINGS.filter(([, l]) => th >= l).map(([g]) => g), gross = grossOutput(a);
  // It takes what the town makes, but never the materials it brings.
  const made = (Object.keys(gross) as Resource[]).filter((g) => !mats.includes(g)).map((g, i) => ({ g, k: r(10 + i) })).sort((x, y) => x.k - y.k).map((x) => x.g);
  const goods = [...new Set<Resource>([...made, "wood", "grain", "fish"])].slice(0, 3);
  const crates = goods.map((good, i): PacketCrate => {
    const each = ORDER_VALUE[good] ?? 1, worth = Math.max(35 * th, Math.min(100 * th, (gross[good] ?? 0) * each * (2 + 1.5 * r(i))));
    const amount = Math.min(round5(worth / each), Math.floor((a.storage * 0.8) / 5) * 5), gives = mats[(((slot + i) % mats.length) + mats.length) % mats.length];
    return { good, amount, gives, brings: Math.max(1, Math.round((amount * each * PACKET_RATE) / (ORDER_VALUE[gives] ?? 1))) };
  });
  return { slot, crates, leavesAt: start + PACKET_LEAVES, backAt: start + PACKET_BACK };
}

/** Move the timetable to `t`. Mutates `s`. */
export function resolvePacket(s: GameState, a: Analysis, t: number) {
  const p = s.packet;
  if (p && !p.home && t >= p.backAt) {
    const goods: ResourceBag = {}, full = p.crates.every((c) => c.full);
    let coins = 0;
    for (const c of p.crates) if (c.full) {
      const fits = Math.max(0, Math.min(c.brings, Math.floor(a.storage - s.resources[c.gives])));
      s.resources[c.gives] += fits;
      if (fits) goods[c.gives] = (goods[c.gives] ?? 0) + fits;
      // What the stores have no room for is sold on the wharf at its plain worth.
      coins += Math.floor((c.brings - fits) * (ORDER_VALUE[c.gives] ?? 1));
    }
    s.resources.coins += coins;
    let keystone = false;
    if (full && (s.keystones ?? 0) < KEYSTONE_MAX) {
      s.fullBarges = (s.fullBarges ?? 0) + 1;
      if (s.fullBarges >= KEYSTONE_BARGES) {
        s.fullBarges = 0;
        s.keystones = (s.keystones ?? 0) + 1;
        keystone = true;
        chronicle(s, t, "The barge came home with a cut keystone for the town's builders.");
      }
    }
    p.home = { goods, coins, full, keystone };
  }
  const slot = slotAt(s, t);
  if (!runs(slot) || p?.slot === slot || t >= seasonEpoch(s) + slot * SEASON_MS + PACKET_LEAVES || !packetLanding(s, a)) return;
  s.packet = makePacket(s, a, slot);
}

/** An upgrade's cost with a keystone: less of everything but coins. */
export const keystoneCost = (cost: ResourceBag): ResourceBag =>
  Object.fromEntries((Object.entries(cost) as [Resource, number][]).map(([r, v]) => [r, r === "coins" ? v : Math.ceil(v * (1 - KEYSTONE_OFF))]));
