"use client";
// The town crest on screen (game/crest.ts, drawn by render/crest.ts): a small
// badge, and the designer.

import { useEffect, useRef, useState } from "react";
import { CHARGES, DIVISIONS, SHAPES, TINCTURES, parseCrest, type Crest } from "@/game";
import { drawCrest } from "@/render/crest";

export function CrestBadge({ crest, size = 24, className = "" }: { crest: Crest | string | null | undefined; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const c = typeof crest === "string" ? parseCrest(crest) : crest ?? null;
  const code = c ? JSON.stringify(c) : "";
  useEffect(() => {
    const el = ref.current;
    if (!el || !c) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(size * dpr);
    el.height = Math.round(size * dpr);
    const ctx = el.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawCrest(ctx, c, size / 2, size / 2, size * 0.92);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, size]);
  if (!c) return null;
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size }} className={`inline-block shrink-0 ${className}`} />;
}

export function CrestDesigner({ crest, townName, onSave, onCancel }: { crest: Crest; townName: string; onSave: (c: Crest) => void; onCancel: () => void }) {
  const [c, setC] = useState<Crest>(crest);
  const set = (k: keyof Crest, v: number) => setC((x) => ({ ...x, [k]: v }));
  const chip = (on: boolean) => `rounded-lg px-2 py-1 text-xs ${on ? "bg-amber-300/30 ring-1 ring-amber-200 text-amber-50" : "bg-white/5 text-stone-300 hover:bg-white/10"}`;
  const swatches = (k: "field" | "second" | "tint") => (
    <div className="flex flex-wrap gap-1.5">
      {TINCTURES.map((t, i) => (
        <button key={t.name} title={t.name} aria-label={t.name} aria-pressed={c[k] === i} onClick={() => set(k, i)}
          className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-slate-950 ${c[k] === i ? "ring-2 ring-amber-200" : "ring-1 ring-white/20"}`} style={{ background: t.hex }} />
      ))}
    </div>
  );
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-amber-200/30 bg-slate-950/95 p-4 text-stone-200 shadow-2xl">
        <h2 className="font-display text-2xl text-amber-100">🛡️ The crest of {townName}</h2>
        <p className="mt-1 text-xs text-stone-400">Shown by your town&apos;s name, on the world map and in guild lists.</p>
        <div className="my-3 flex justify-center"><CrestBadge crest={c} size={120} /></div>
        <div className="space-y-3 text-sm">
          <div><div className="mb-1 text-xs text-stone-400">Shape</div><div className="flex flex-wrap gap-1.5">{SHAPES.map((s, i) => <button key={s} className={chip(c.shape === i)} onClick={() => set("shape", i)}>{s}</button>)}</div></div>
          <div><div className="mb-1 text-xs text-stone-400">Field</div>{swatches("field")}</div>
          <div><div className="mb-1 text-xs text-stone-400">Division</div><div className="flex flex-wrap gap-1.5">{DIVISIONS.map((s, i) => <button key={s} className={chip(c.division === i)} onClick={() => set("division", i)}>{s}</button>)}</div></div>
          {c.division > 0 && <div><div className="mb-1 text-xs text-stone-400">Second colour</div>{swatches("second")}</div>}
          <div><div className="mb-1 text-xs text-stone-400">Charge</div><div className="flex flex-wrap gap-1">{CHARGES.map((g, i) => <button key={i} className={`${chip(c.charge === i)} w-9 text-base`} aria-label={g || "None"} onClick={() => set("charge", i)}>{g || "—"}</button>)}</div></div>
          {c.charge > 0 && <div><div className="mb-1 text-xs text-stone-400">Behind the charge</div>{swatches("tint")}</div>}
        </div>
        <div className="mt-4 flex gap-2">
          <button onClick={onCancel} className="flex-1 rounded-xl bg-white/10 py-2 text-stone-100 hover:bg-white/20">Cancel</button>
          <button onClick={() => onSave(c)} className="flex-1 rounded-xl bg-amber-400 py-2 font-semibold text-slate-950 hover:bg-amber-300">Raise the banner</button>
        </div>
      </div>
    </div>
  );
}
