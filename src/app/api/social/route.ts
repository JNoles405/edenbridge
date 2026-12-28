// POST { action, ... }: visits, helping neighbours, guilds, the market and
// invites. Every rule is in src/server/social.ts; this only signs the caller in.

import { after } from "next/server";
import { RESOURCE_META, type Convoy } from "@/game";
import { alertsChanged } from "@/server/bell";
import { socialAction } from "@/server/social";
import { alertStore, cityStore, currentOwner, socialStore } from "@/server/setup";

export async function POST(request: Request) {
  const store = socialStore(), cities = cityStore();
  if (!store || !cities) return Response.json({ ok: false, error: "Neighbours are not set up yet" }, { status: 503 });
  const owner = await currentOwner();
  if (!owner) return Response.json({ ok: false, error: "Sign in first" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  const r = await socialAction(store, cities, owner, body, Date.now());
  // Tell the other player when a caravan reaches them, if they are away.
  const alerts = alertStore();
  if (r.ok && body.action === "convoy" && alerts) after(async () => {
    const c = r.convoy as Convoy;
    if (!(await alerts.devices(c.recipient)).some((d) => d.groups.includes("friends"))) return;
    await alerts.queue(c.recipient, { at: c.arriveAt, group: "friends", tag: `caravan-${c.id}`, title: "🐪 A caravan is at the gate", body: `${(await store.profile(owner))?.name ?? "A friend"} sent you ${c.amount.toLocaleString("en")} ${RESOURCE_META[c.good].label.toLowerCase()}.` });
    alertsChanged();
  });
  // A turn at dice goes to the other player's phone; the page has no use for it.
  if (r.ok && r.tell) {
    const { to, title, body: text } = r.tell as { to: string; title: string; body: string };
    delete r.tell;
    if (alerts) after(async () => {
      if (!(await alerts.devices(to)).some((d) => d.groups.includes("friends"))) return;
      await alerts.queue(to, { at: Date.now(), group: "friends", tag: `dice-${owner}`, title, body: text });
      alertsChanged();
    });
  }
  return Response.json(r, { status: r.ok ? 200 : 400 });
}
