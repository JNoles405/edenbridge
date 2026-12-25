"use client";

// Shaping the land (game/shape.ts): the row of tools under the map while it is on.

import { TOOLS, TOOL_IDS, groundDone, groundOf, type GameState, type Tool } from "@/game";
import { fmtTime } from "./ui";

const PRICE: Record<Tool, string> = { plant: "30 coins", clear: "15 a tree square, 40 rock", dig: "60 coins", fill: "40 coins, 5 stone" };

export function ShapeBar({ state, tool, now, onTool, onStop, onDone }: { state: GameState; tool: Tool; now: number; onTool: (t: Tool) => void; onStop: () => void; onDone: () => void }) {
  const left = groundOf(state).length;
  return (
    <div className="pointer-events-auto w-full max-w-xl rounded-2xl bg-slate-950/85 p-2 text-xs text-stone-200 shadow-2xl backdrop-blur-md">
      <div className="flex gap-1.5">
        {TOOL_IDS.map((t) => (
          <button key={t} onClick={() => onTool(t)} aria-pressed={t === tool} title={`${TOOLS[t].hint}. ${PRICE[t]} a square`}
            className={`flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1 font-medium ${t === tool ? "bg-amber-300 text-slate-950" : "bg-white/10 text-stone-100 hover:bg-white/20"}`}>
            <span aria-hidden>{TOOLS[t].icon}</span><span className="truncate">{TOOLS[t].name}</span>
          </button>
        ))}
        <button onClick={onDone} className="rounded-lg bg-white/10 px-3 font-semibold text-stone-100 hover:bg-white/20">Done</button>
      </div>
      <p className="mt-1.5 px-1 text-stone-300">{TOOLS[tool].hint}. <span className="text-amber-200">{PRICE[tool]}</span>{tool === "clear" ? "" : " a square"}.</p>
      {left > 0 && (
        <p className="mt-1 flex items-center justify-between gap-2 px-1 text-stone-300">
          <span>👷 {left} {left === 1 ? "square" : "squares"} to go, done in {fmtTime((groundDone(state) - now) / 1000)}</span>
          {left > 1 && <button onClick={onStop} className="shrink-0 rounded-lg bg-white/10 px-2 py-1 hover:bg-white/20">Call it off</button>}
        </p>
      )}
    </div>
  );
}
