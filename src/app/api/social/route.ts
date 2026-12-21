// POST { action, ... }: visits, helping neighbours, guilds, the market and
// invites. Every rule is in src/server/social.ts; this only signs the caller in.

import { socialAction } from "@/server/social";
import { cityStore, currentOwner, socialStore } from "@/server/setup";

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
  return Response.json(r, { status: r.ok ? 200 : 400 });
}
