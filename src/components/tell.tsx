"use client";

// "Tell us": a player's note to the maker of the game (server/desk.ts).

import { useState } from "react";
import type { GameState } from "@/game";
import { Rich } from "./glyph";
import { Sheet } from "./scenarios";

const KINDS = [["problem", "🔧 Something is wrong", "What happened, and what did you expect?"], ["idea", "💡 An idea", "What would make the game better?"], ["other", "💬 Something else", "Write anything you like"]] as const;
const MAX = 1000;

export function TellSheet({ state, onClose, flash }: { state: GameState; onClose: () => void; flash: (m: string, good?: boolean) => void }) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("problem");
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    setBusy(true);
    setError(null);
    const hall = state.buildings.find((b) => b.type === "townhall")?.level ?? 0;
    const about = `Town Hall ${hall}, ${state.buildings.length} buildings, screen ${innerWidth}x${innerHeight}${matchMedia("(pointer: coarse)").matches ? ", touch" : ""}${state.challenge ? ", in a scenario" : ""}`;
    try {
      const r = await (await fetch("/api/desk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "tell", kind, words, about }) })).json();
      if (!r.ok) return setError(r.error);
      flash("💬 Sent. Thank you: every note is read", true);
      onClose();
    } catch {
      setError("Could not reach the server. Your words are still here: try again in a moment.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet label="Tell us" onClose={onClose}>
      <div className="flex items-center gap-3">
        <h2 className="font-display text-2xl text-amber-200">Tell us</h2>
        <button onClick={onClose} aria-label="Close" className="ml-auto h-9 w-9 rounded-lg btn-plain">✕</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="What is it about?">
        {KINDS.map(([k, label]) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`rounded-lg px-3 py-1.5 text-sm ${kind === k ? "btn-main font-semibold" : "btn-plain"}`}><Rich>{label}</Rich></button>
        ))}
      </div>
      <textarea value={words} onChange={(e) => setWords(e.target.value)} maxLength={MAX} aria-label="Your note" placeholder={KINDS.find((k) => k[0] === kind)![2]}
        className="mt-3 h-36 w-full resize-none rounded-xl bg-veil/10 p-3 text-base text-stone-100 placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-amber-300/60 sm:text-sm" />
      {error && <p className="text-xs text-rose-300">{error}</p>}
      <button onClick={send} disabled={busy || words.trim().length < 3} className="mt-2 min-h-10 w-full rounded-xl btn-main py-2 text-sm font-semibold disabled:opacity-50">{busy ? "Sending..." : "Send"}</button>
      <p className="mt-2 text-[11px] text-stone-400">It goes to the maker of the game with your town&apos;s level, its size, your screen&apos;s size and, if you are signed in, your town&apos;s name. Please leave out passwords and addresses.</p>
    </Sheet>
  );
}
