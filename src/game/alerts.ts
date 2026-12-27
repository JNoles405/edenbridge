// Alerts for a player who is away: what will happen in the town over the next
// day, worked out by letting a copy of it run on (the simulation is the same
// one that catches the town up later). Pure; src/server/alerts.ts keeps the
// list and sends each when its time comes.

import { FAIRS, type GuestFair } from "./fairs";
import { notices } from "./notices";
import { advance, type GameState } from "./sim";

export const ALERT_GROUPS = {
  danger: { name: "Danger", note: "Bandits on the road, fire, strikes, storms and sickness" },
  done: { name: "Work finished", note: "Buildings and research" },
  trips: { name: "Coming home", note: "Boats, armies, explorers and the barge" },
  visits: { name: "Visitors", note: "Trade ships, races and family news" },
  fairs: { name: "Fairs", note: "Ten minutes before your fair, or one you have a stall at" },
  friends: { name: "Friends", note: "A caravan from another player arrives" },
} as const;
export type AlertGroup = keyof typeof ALERT_GROUPS;
export const ALERT_GROUP_IDS = Object.keys(ALERT_GROUPS) as AlertGroup[];
export const isAlertGroup = (v: unknown): v is AlertGroup => typeof v === "string" && Object.hasOwn(ALERT_GROUPS, v);

export interface Alert { at: number; group: AlertGroup; title: string; body: string; tag: string }

const MIN = 60_000, HOUR = 60 * MIN;
/** How far ahead alerts are worked out. */
export const ALERT_AHEAD_MS = 24 * HOUR;
/** At most this many a day from the town itself, this far apart, and this far apart in one group. */
export const ALERTS_A_DAY = 6;
export const ALERT_GAP_MS = 45 * MIN;
export const ALERT_GROUP_GAP_MS = 4 * HOUR;
/** Fairs are announced this long before they open; the sender looks every five minutes. */
export const FAIR_NOTICE_MS = 12 * MIN;

/** Which group a notice belongs to, by its tag (notices.ts). */
export function alertGroup(tag: string): AlertGroup {
  if (/^(fire|strike)-|^(raid|omen|wolves|lord|camp)$/.test(tag)) return "danger";
  if (/^work-|^(built|research)$/.test(tag)) return "done";
  if (/^(expedition|packet|survey|march|voyage|scouts|journey|aid)$/.test(tag)) return "trips";
  return "visits";
}

/** What the town will have to say over the next day, thinned so that it never nags. */
export function planAlerts(state: GameState, now: number, groups: readonly AlertGroup[], ahead = ALERT_AHEAD_MS): Alert[] {
  const wanted = new Set(groups), out: Alert[] = [], last: Partial<Record<AlertGroup, number>> = {};
  if (!(["danger", "done", "trips", "visits"] as const).some((g) => wanted.has(g))) return out;
  let s = advance(state, now), t = now, any = -Infinity;
  while (t < now + ahead && out.length < ALERTS_A_DAY) {
    // Raids give half an hour's warning, so look often at first; later on, coarser will do.
    t += t - now < 8 * HOUR ? 10 * MIN : 20 * MIN;
    const next = advance(s, t);
    for (const n of notices(s, next)) {
      const group = alertGroup(n.tag);
      if (!wanted.has(group) || t - any < ALERT_GAP_MS || t - (last[group] ?? -Infinity) < ALERT_GROUP_GAP_MS) continue;
      out.push({ at: t, group, title: n.title, body: n.body, tag: n.tag });
      any = last[group] = t;
    }
    s = next;
  }
  return out;
}

/** Alerts for fairs this player hosts or has a stall at. */
export function fairAlerts(owner: string, fairs: { fair: GuestFair; hostName: string; stall: boolean }[], now: number): Alert[] {
  return fairs.flatMap(({ fair, hostName, stall }) => {
    const mine = fair.host === owner, name = FAIRS[fair.theme].name;
    if (!mine && !stall) return [];
    const list: Alert[] = [
      { at: fair.opensAt - FAIR_NOTICE_MS, group: "fairs", tag: `fair-${fair.id}`, title: `🎪 ${mine ? "Your fair" : `The fair at ${hostName}`} opens in 10 minutes`, body: mine ? `${name}: come and walk round it with your guests.` : `${name}: your stall is there. Come and look round.` },
      { at: fair.endsAt, group: "fairs", tag: `fair-${fair.id}`, title: "🎪 The fair is over", body: mine ? "Come and count the takings." : `Your stall at ${hostName} has sold out. Come and collect the takings.` },
    ];
    return list.filter((a) => a.at > now);
  });
}

/** Is it between ten at night and eight in the morning there? */
export function quietAt(t: number, tz: string): boolean {
  let h: number;
  try {
    h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(t));
  } catch {
    return false;
  }
  return h >= 22 || h < 8;
}
