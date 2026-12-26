// GET: send the alerts that are due. Vercel calls it every five minutes
// (vercel.json). It takes nothing from the caller and an alert is taken off
// the list before it is sent, so it does no harm for anybody else to call it.

import { connection } from "next/server";
import { sendDue } from "@/server/alerts";
import { alertsChanged, nextAlert } from "@/server/bell";
import { alertStore, siteAddress } from "@/server/setup";
import { push } from "@/server/webpush";

export async function GET() {
  await connection();
  const now = Date.now(), at = await nextAlert(), store = alertStore();
  if (!store || at === null || at > now) return Response.json({ ok: true, sent: 0 });
  const r = await sendDue(store, now, (to, a, keys) => push(to, { title: a.title, body: a.body, tag: a.tag }, keys, siteAddress(), now, a.group === "danger" || a.group === "fairs"));
  alertsChanged();
  return Response.json({ ok: true, ...r });
}
