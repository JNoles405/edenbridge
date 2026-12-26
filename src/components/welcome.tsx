"use client";

// The page behind an invite link (app/i/[town]).

import Image from "next/image";
import { useRouter } from "next/navigation";
import { INVITE_GIFT, INVITE_TOWNHALL } from "@/game/invites";
import type { Resource } from "@/game";
import { CrestBadge } from "./crest";
import { keepInvite } from "./invite";
import { ResIcon } from "./goods";

export function Welcome({ owner, town }: { owner: string; town: { name: string; title: string; residents: number; crest: string | null; guild: string | null } | null }) {
  const router = useRouter();
  const start = () => {
    if (town) keepInvite({ owner, name: town.name });
    router.push("/");
  };
  return (
    <main className="relative grid h-dvh place-items-center overflow-hidden bg-[#0b0804] p-4 text-stone-200">
      <Image src="/town.jpg" alt="" fill priority sizes="100vw" className="object-cover opacity-45" />
      <div className="relative w-full max-w-sm frame p-5 text-center shadow-2xl">
        <Image src="/icon-192.png" alt="" width={72} height={72} className="mx-auto" />
        {town ? (
          <>
            <h1 className="mt-3 font-display text-2xl text-amber-100">{town.name} invites you</h1>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-stone-400"><CrestBadge crest={town.crest} size={22} />{town.title} · {town.residents.toLocaleString("en")} residents</p>
            {town.guild && <p className="mt-0.5 text-sm text-stone-400">of the guild {town.guild}</p>}
          </>
        ) : <h1 className="mt-3 font-display text-2xl text-amber-100">Come and build a town</h1>}
        <div className="rule my-3" />
        <p className="text-sm text-stone-300">Found your own town in Edenbridge: lay the roads, raise the houses, and trade, visit and hold fairs with the towns around you.</p>
        {town && (
          <div className="mt-3 rounded-xl tile p-3 text-sm">
            <p className="text-stone-300">Your welcome gift</p>
            <p className="mt-1.5 flex justify-center gap-4 text-stone-100">{(Object.entries(INVITE_GIFT) as [Resource, number][]).map(([r, v]) => <span key={r} className="flex items-center gap-1"><ResIcon r={r} size={24} />{v}</span>)}</p>
            <p className="mt-1.5 text-xs text-stone-400">It comes when you sign in, and there is more for both towns at Town Hall {INVITE_TOWNHALL}.</p>
          </div>
        )}
        <button onClick={start} className="mt-4 w-full rounded-xl btn-main py-2.5 font-semibold">Start building</button>
      </div>
    </main>
  );
}
