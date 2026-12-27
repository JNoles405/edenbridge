"use client";

// The loading screen: over everything until the town can be drawn whole
// (render/ready.ts), then it fades away. It never keeps a player out: when
// nothing has come for a while it opens by itself, and a slow line gets a button.

import { useEffect, useState } from "react";
import { artHere } from "@/render/packs";
import { LoadingView } from "./loadingview";
import { showTown, townReady } from "@/render/ready";

/** Nothing new for this long: open anyway. Still loading after this long: offer the way in. */
const STUCK_MS = 20_000, SLOW_MS = 8_000, FADE_MS = 500;

const TIPS = [
  "Your town keeps working while you are away.",
  "Every workplace needs a road to the Town Hall.",
  "Homes near a park or a garden are happier.",
  "Build wells before summer: wooden buildings catch fire.",
  "Store bread and wood before winter.",
  "The ledger in the menu lists every building you have.",
  "Short of something? Ask a neighbour town for it in Trade.",
];

export function Loading() {
  const [share, setShare] = useState(0), [tip, setTip] = useState(""), [slow, setSlow] = useState(false), [stage, setStage] = useState<"up" | "fading" | "gone">("up");

  useEffect(() => {
    if (stage === "gone") return;
    if (stage === "fading") { const id = setTimeout(() => setStage("gone"), FADE_MS); return () => clearTimeout(id); }
    const from = performance.now();
    let best = 0, moved = from;
    const id = setInterval(() => {
      const t = performance.now(), here = artHere();
      // A tab in the background draws nothing, so nothing is stuck there.
      if (here > best || document.hidden) { best = Math.max(best, here); moved = t; }
      setShare(best);
      setTip((was) => was || TIPS[Math.floor(Date.now() / 60_000) % TIPS.length]);
      if (t - from > SLOW_MS) setSlow(true);
      if (townReady() || t - moved > STUCK_MS) { showTown(); setShare(1); setStage("fading"); }
    }, 80);
    return () => clearInterval(id);
  }, [stage]);

  if (stage === "gone") return null;
  return (
    <LoadingView share={share} tip={tip} away={stage === "fading"}>
      {slow && <button onClick={() => { showTown(); setStage("fading"); }} className="h-10 rounded-lg btn-plain px-4 text-sm">Go in now</button>}
    </LoadingView>
  );
}
