// What the loading screen looks like. It stands alone so that the server can send
// it with the first page, before any of the game's program has arrived.

import Image from "next/image";
import type { ReactNode } from "react";

export function LoadingView({ share = 0, tip = "", away, children }: { share?: number; tip?: string; away?: boolean; children?: ReactNode }) {
  return (
    <div className={`absolute inset-0 z-[60] grid place-items-center overflow-hidden bg-[#0b0804] p-6 text-stone-200 transition-opacity duration-500 motion-reduce:transition-none ${away ? "pointer-events-none opacity-0" : ""}`}>
      <Image src="/town.jpg" alt="" fill priority sizes="100vw" className="object-cover opacity-45" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(11,8,4,0.85),rgba(11,8,4,0)_26rem)]" />
      <div className="relative w-full max-w-xs text-center">
        <Image src="/icon-192.png" alt="" width={88} height={88} priority className="mx-auto" />
        <h1 className="mt-3 font-display text-4xl text-amber-100">Edenbridge</h1>
        <div role="progressbar" aria-label="Loading the town" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} className="mt-5 h-2.5 overflow-hidden rounded-full border border-amber-300/50 bg-black/70">
          <div className="h-full origin-left bg-amber-300 transition-transform duration-300" style={{ transform: `scaleX(${Math.max(0.02, share)})` }} />
        </div>
        <p className="mt-3 min-h-10 text-sm text-stone-200">{tip}</p>
        <div className="h-10">{children}</div>
      </div>
    </div>
  );
}
