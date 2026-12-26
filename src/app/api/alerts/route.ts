// POST { action, ... }: this device's alerts (src/server/alerts.ts).

import { alertAction } from "@/server/alerts";
import { alertStore, currentOwner, siteAddress } from "@/server/setup";
import { push } from "@/server/webpush";

export async function POST(request: Request) {
  const store = alertStore();
  if (!store) return Response.json({ ok: false, error: "Alerts are not set up yet" }, { status: 503 });
  const owner = await currentOwner();
  if (!owner) return Response.json({ ok: false, error: "Sign in first" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  if (body.action === "test") {
    const d = (await store.devices(owner)).find((x) => x.endpoint === body.endpoint);
    if (!d) return Response.json({ ok: false, error: "Turn alerts on for this device first" }, { status: 400 });
    const r = await push(d, { title: "🏰 Edenbridge", body: "Alerts work on this device.", tag: "test" }, await store.keys(), siteAddress(), Date.now(), true);
    if (r === "gone") await store.dropDevice(d.endpoint);
    return Response.json(r === "sent" ? { ok: true } : { ok: false, gone: r === "gone", error: "The browser's alert service did not take it. Try again in a minute" });
  }
  const r = await alertAction(store, owner, body);
  return Response.json(r, { status: r.ok ? 200 : 400 });
}
