// GET: this account's city. PUT: save it ({ state, baseVersion }).
// See docs/SERVER_PLAN.md (phase 1) and src/server/cities.ts.

import { after } from "next/server";
import { planFor } from "@/server/alerts";
import { alertsChanged } from "@/server/bell";
import { saveCity, type SaveRequest } from "@/server/cities";
import { alertStore, cityStore, currentOwner, socialStore } from "@/server/setup";
import { updateProfile } from "@/server/social";

const off = () => Response.json({ ok: false, error: "Cloud saves are not set up yet" }, { status: 503 });

export async function GET() {
  const store = cityStore();
  if (!store) return off();
  const owner = await currentOwner();
  if (!owner) return Response.json({ ok: false, error: "Sign in first" }, { status: 401 });
  return Response.json({ ok: true, city: await store.get(owner) });
}

export async function PUT(request: Request) {
  const store = cityStore();
  if (!store) return off();
  const owner = await currentOwner();
  if (!owner) return Response.json({ ok: false, error: "Sign in first" }, { status: 401 });
  let body: SaveRequest & { leaving?: boolean };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  const r = await saveCity(store, owner, body, Date.now());
  // Keep the public profile (name, title, size) in step; a failure here must not lose the save.
  const social = socialStore();
  if (r.ok && social) {
    const s = JSON.parse(body.state);
    await updateProfile(social, owner, s, typeof s.name === "string" ? s.name : null, Date.now())
      .catch((e) => console.error("The public profile was not saved:", e instanceof Error ? e.message : "unknown"));
  }
  // The player is going: work out what to tell them about while they are away. Takes a second or two, so after the answer.
  const alerts = alertStore();
  if (r.ok && body.leaving === true && social && alerts) after(async () => {
    try {
      if (await planFor(alerts, social, owner, JSON.parse(body.state), Date.now())) alertsChanged();
    } catch (e) {
      console.error("Alerts were not planned:", e instanceof Error ? e.message : "unknown");
    }
  });
  return Response.json(r, { status: r.ok ? 200 : "conflict" in r ? 409 : 400 });
}
