"use client";

import { Rich } from "./glyph";

/** One line with an on/off switch. */
export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between rounded-xl tile px-3 py-2 text-sm hover:bg-veil/10">
      <span className="text-stone-200"><Rich>{label}</Rich></span>
      <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-amber-400" : "bg-veil/20"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}
