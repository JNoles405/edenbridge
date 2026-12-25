// GET: this account's city. PUT: save it ({ state, baseVersion }).
// See docs/SERVER_PLAN.md (phase 1) and src/server/cities.ts.

import { saveCity, type SaveRequest } from "@/server/cities";
import { cityStore, currentOwner, socialStore } from "@/server/setup";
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
  let body: SaveRequest;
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
  return Response.json(r, { status: r.ok ? 200 : "conflict" in r ? 409 : 400 });
}
