"use client";

// Handing something to a friend: the phone's own share sheet where there is one,
// the clipboard elsewhere, and a box to copy from by hand when neither is allowed.

import { useState } from "react";
import { DO } from "./ventures";
import { Rich } from "./glyph";

const touch = () => window.matchMedia("(pointer: coarse)").matches && typeof navigator.share === "function";

export function ShareButton({ text, label, quiet }: { text: string; label: string; /** A lesser button, beside others. */ quiet?: boolean }) {
  const [done, setDone] = useState<"copied" | "by hand" | null>(null);
  const share = async () => {
    if (touch()) {
      try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); setDone("copied"); setTimeout(() => setDone(null), 2500); } catch { setDone("by hand"); }
  };
  return (
    <>
      <button onClick={share} className={quiet ? "mt-2 w-full rounded-lg btn-plain py-1.5 text-sm" : DO}><span aria-live="polite"><Rich>{done === "copied" ? "✓ Copied: paste it to a friend" : label}</Rich></span></button>
      {done === "by hand" && <textarea readOnly value={text} rows={5} onFocus={(e) => e.target.select()} aria-label="Copy this" className="mt-2 w-full select-text rounded-lg bg-black/40 p-2 text-xs text-stone-200" />}
    </>
  );
}
