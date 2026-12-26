// One social action, or several in one request (src/server/social.ts).

export type Reply = { ok: true; [k: string]: unknown } | { ok: false; error: string };

export async function call(body: Record<string, unknown>): Promise<Reply> {
  try {
    const res = await fetch("/api/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return await res.json();
  } catch {
    return { ok: false, error: "Could not reach the server" };
  }
}

/** A reply for each action, in order. */
export async function callMany(actions: (string | Record<string, unknown>)[]): Promise<Reply[]> {
  const r = await call({ action: "many", list: actions.map((a) => (typeof a === "string" ? { action: a } : a)) });
  return r.ok ? (r.replies as Reply[]) : actions.map(() => r);
}
