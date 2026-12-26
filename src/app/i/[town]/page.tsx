// An invite link: /i/<town>. Shows whose town it is and lets the friend start.
// Anyone may open it, so it says no more than the world map does.

import type { Metadata } from "next";
import { Suspense } from "react";
import { Welcome } from "@/components/welcome";
import { SHARE_PICTURE } from "../../share";
import { socialStore } from "@/server/setup";

type Params = Promise<{ town: string }>;

async function host(params: Params) {
  const owner = decodeURIComponent((await params).town).slice(0, 64), store = socialStore();
  const p = await store?.profile(owner).catch(() => null);
  const guild = p?.guildId ? await store!.guild(p.guildId).catch(() => null) : null;
  return { owner, town: p ? { name: p.name, title: p.title, residents: p.residents, crest: p.crest ?? null, guild: guild && `${guild.name} [${guild.tag}]` } : null };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { town } = await host(params);
  const title = town ? `${town.name} invites you to Edenbridge` : "Come and build a town in Edenbridge";
  const description = `Found your own town next door${town ? ` to ${town.name}` : ""}. A welcome gift is waiting.`;
  return { title, description, robots: { index: false }, openGraph: { title, description, siteName: "Edenbridge", type: "website", images: [SHARE_PICTURE] }, twitter: { card: "summary_large_image", title, description } };
}

async function Invitation({ params }: { params: Params }) {
  const { owner, town } = await host(params);
  return <Welcome owner={owner} town={town} />;
}

export default function Page({ params }: { params: Params }) {
  return <Suspense fallback={<main className="h-full bg-[#0b0804]" />}><Invitation params={params} /></Suspense>;
}
