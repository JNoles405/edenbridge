// POST { action, ... }: notes to the maker, step counts and faults from any
// player, signed in or not, and the desk itself for the maker (src/server/desk.ts).

import { deskAction } from "@/server/desk";
import { currentOwner, deskStore, isMaker } from "@/server/setup";

export async function POST(request: Request) {
  const store = deskStore();
  if (!store) return Response.json({ ok: false, error: "This is not set up yet" }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 8000) throw new Error("too long");
    body = JSON.parse(text);
  } catch {
    return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  // Counts and faults are never tied to a player: do not even ask who it is.
  const owner = body.action === "count" || body.action === "fault" ? null : await currentOwner();
  const r = await deskAction(store, owner, isMaker(owner), body, Date.now());
  return Response.json(r.ok || body.action !== "read" ? r : { ...r, you: owner }, { status: r.ok ? 200 : 400 });
}
