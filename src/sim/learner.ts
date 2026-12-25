// A new player who does what the steward says and nothing else: builds what the
// goal's "Show me" points at, staffs what stands idle, collects the reward.
// It looks in every ten seconds and keeps a log, so the first hour can be timed.

import {
  BUILDINGS, advance, analyze, assignWorkers, buildersOf, canAfford, claimGoal, currentGoal, declineOrder, fulfilOrder, goalMet, jobsAt, layLane, place, playPastime, startExpedition, startResearch, suggestSpot, upgrade, upgradeBlocker, upgradeCost, TECHS,
  type BuildingType, type GameState, type Result,
} from "@/game";

export interface Step { goal: string; at: number; /** Seconds spent only waiting. */ idle: number; why: Record<string, number> }

export function firstHour(start: GameState, minutes = 60): { s: GameState; steps: Step[] } {
  let s = start;
  const t0 = s.time, steps: Step[] = [], tick = 10_000;
  let idle = 0, why: Record<string, number> = {};
  const go = (r: Result) => { if (r.ok) s = r.state; return r.ok; };
  for (let now = t0 + tick; now <= t0 + minutes * 60_000; now += tick) {
    s = advance(s, now);
    const g = currentGoal(s);
    if (!g) break;
    for (const b of s.buildings) {
      const free = analyze(s).idle, want = b.level >= 1 && BUILDINGS[b.type].workers ? jobsAt(b.type, b.level) - (b.workers ?? 0) : 0;
      if (want > 0 && free > 0) go(assignWorkers(s, b.id, (b.workers ?? 0) + Math.min(want, free), now));
    }
    if (goalMet(s, analyze(s)) && go(claimGoal(s, now))) { steps.push({ goal: g.title, at: Math.round((now - t0) / 1000), idle, why }); idle = 0; why = {}; continue; }
    const wait = (w: string) => { idle += tick / 1000; why[w] = (why[w] ?? 0) + tick / 1000; };
    const a = analyze(s), show = g.show;
    const put = (t: BuildingType) => {
      if (a.buildersBusy >= buildersOf(s)) return wait("builders");
      if (!canAfford(s.resources, upgradeCost(t, 1))) return wait(`cost of ${t}`);
      const p = suggestSpot(s, t);
      if (!p || !go(place(s, t, p.x, p.y, now))) return wait(`no spot for ${t}`);
      if (!p.road) go(layLane(s, s.buildings.at(-1)!.id, now));
    };
    if (!show) wait("nothing to press");
    else if ("build" in show) {
      const mine = s.buildings.filter((b) => b.type === show.build), [have, want] = g.progress(s, a), coming = mine.filter((b) => b.construction).length;
      if (coming && want - have <= coming) wait("building");
      else if (want >= 200) { if (mine.length < 4) put(show.build); else wait("stock"); }
      else if (show.build === "quarry" && mine.length > 1) put("house");
      else put(show.build);
    } else if ("select" in show) {
      const b = s.buildings.find((x) => x.type === show.select && x.construction) ?? s.buildings.find((x) => x.type === show.select)!;
      if (b.construction) wait("building");
      else { const no = upgradeBlocker(s, b.id); if (no) wait(no); else if (!go(upgrade(s, b.id, now))) wait(`cost of ${show.select}`); }
    } else if ("panel" in show && show.panel === "orders") {
      const i = (s.orders ?? []).findIndex((o) => o.order && canAfford(s.resources, o.order.wants));
      if (i < 0 || !go(fulfilOrder(s, i, now))) { wait("goods for an order"); const o = (s.orders ?? []).findIndex((x) => x.order); if (o >= 0 && idle % 300 === 0) go(declineOrder(s, o, now)); }
    } else if ("game" in show) {
      if (show.game !== "mine") go(playPastime(s, show.game, 20, now));
    } else if ("panel" in show && show.panel === "research") {
      if (!Object.keys(TECHS).some((t) => go(startResearch(s, t as keyof typeof TECHS, now)))) wait("research");
    } else if ("panel" in show && show.panel === "expeditions") {
      if (!go(startExpedition(s, "scouts", now))) wait("cost of the party");
    } else if ("panel" in show && show.panel === "mood") {
      if (s.buildings.filter((b) => b.type === "garden").length < 8) put("garden"); else wait("mood");
    } else wait("nothing to press");
  }
  return { s, steps };
}
