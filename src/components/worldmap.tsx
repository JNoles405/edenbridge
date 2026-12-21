"use client";

// The world map (src/game/world.ts): the player's town among its neighbours,
// the caravan markets and other players' villages, on a parchment map that
// can be dragged and zoomed. Caravans on the road move along it.

import { useEffect, useMemo, useRef, useState } from "react";
import { caravanPositions, roll, worldPlaces, type GameState, type OtherTown, type Place } from "@/game";

const VIEW = 64; // world units across at zoom 1

/** Scenery scattered over the map: woods, hills and lakes, decided by the seed. */
function scenery(seed: number, span: number, keepClear: { x: number; y: number }[]) {
  const out: { x: number; y: number; kind: "tree" | "hill" | "lake"; r: number }[] = [];
  for (let i = 0; i < 260; i++) {
    const x = (roll(seed, i, 89) - 0.5) * span, y = (roll(seed, i, 97) - 0.5) * span;
    if (keepClear.some((p) => Math.hypot(x - p.x, y - p.y) < 5)) continue;
    const k = roll(seed, i, 101);
    out.push({ x, y, kind: k < 0.6 ? "tree" : k < 0.9 ? "hill" : "lake", r: 0.6 + roll(seed, i, 103) * 1.4 });
  }
  return out;
}

export function WorldMap({ state, townhall, now, others, me, onPlace, onClose }: {
  state: GameState; townhall: number; now: number;
  others: OtherTown[]; me: string | null;
  onPlace: (p: Place) => void; onClose: () => void;
}) {
  const places = useMemo(() => worldPlaces(state, townhall, others, me), [state, townhall, others, me]);
  const span = useMemo(() => Math.max(120, ...places.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y)) * 2 + 20)), [places]);
  const decor = useMemo(() => scenery(state.seed, span, places), [state.seed, span, places]);
  const caravans = caravanPositions(state, places, now);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const [picked, setPicked] = useState<Place | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number; moved: boolean } | null>(null);

  const w = VIEW / view.zoom;
  const toWorld = (dx: number, dy: number) => {
    const r = svg.current?.getBoundingClientRect();
    const k = r ? w / Math.min(r.width, r.height) : 0.1;
    return [dx * k, dy * k];
  };
  // Wheel zoom (not passive, so the page does not scroll).
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setView((v) => ({ ...v, zoom: Math.min(4, Math.max(0.25, v.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))) }));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const label = (p: Place) => p.kind === "home" ? "#fde68a" : p.kind === "player" ? "#bae6fd" : p.locked ? "#a8a29e" : "#fef3c7";
  const fs = 1.6 / Math.sqrt(view.zoom);

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-slate-950/70 p-3 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between pb-2">
        <h2 className="font-display text-2xl text-amber-100">The wide world</h2>
        <div className="flex gap-1">
          <button onClick={() => setView((v) => ({ ...v, zoom: Math.min(4, v.zoom * 1.3) }))} className="h-8 w-8 rounded-lg bg-white/10 text-stone-100 hover:bg-white/20" aria-label="Zoom in">+</button>
          <button onClick={() => setView((v) => ({ ...v, zoom: Math.max(0.25, v.zoom / 1.3) }))} className="h-8 w-8 rounded-lg bg-white/10 text-stone-100 hover:bg-white/20" aria-label="Zoom out">−</button>
          <button onClick={() => setView({ x: 0, y: 0, zoom: 1 })} className="h-8 rounded-lg bg-white/10 px-2 text-xs text-stone-100 hover:bg-white/20">Home</button>
          <button onClick={onClose} className="h-8 w-8 rounded-lg bg-white/10 text-stone-100 hover:bg-white/20" aria-label="Close">✕</button>
        </div>
      </div>
      <div className="relative mx-auto min-h-0 w-full max-w-3xl flex-1 overflow-hidden rounded-2xl border border-amber-200/20 shadow-2xl">
        <svg ref={svg} className="h-full w-full touch-none select-none" viewBox={`${view.x - w / 2} ${view.y - w / 2} ${w} ${w}`} preserveAspectRatio="xMidYMid slice"
          onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); drag.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y, moved: false }; }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const [dx, dy] = toWorld(e.clientX - d.px, e.clientY - d.py);
            if (Math.abs(e.clientX - d.px) + Math.abs(e.clientY - d.py) > 4) d.moved = true;
            setView((v) => ({ ...v, x: d.x - dx, y: d.y - dy }));
          }}
          onPointerUp={() => { setTimeout(() => (drag.current = null), 0); }}>
          <defs>
            <radialGradient id="parch" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#e9dcb4" />
              <stop offset="100%" stopColor="#c9b27c" />
            </radialGradient>
          </defs>
          <rect x={-span} y={-span} width={span * 2} height={span * 2} fill="url(#parch)" />
          {decor.map((d, i) => d.kind === "lake"
            ? <ellipse key={i} cx={d.x} cy={d.y} rx={d.r * 1.8} ry={d.r} fill="#8fb3c4" opacity={0.7} />
            : d.kind === "hill"
              ? <path key={i} d={`M${d.x - d.r} ${d.y} L${d.x} ${d.y - d.r * 1.1} L${d.x + d.r} ${d.y} Z`} fill="#a48a5c" stroke="#6b5434" strokeWidth={0.12} />
              : <circle key={i} cx={d.x} cy={d.y} r={d.r * 0.55} fill="#6f8a4e" stroke="#4d6234" strokeWidth={0.1} />)}
          {/* Roads and bridges to linked places. */}
          {places.filter((p) => p.kind !== "home").map((p) => (
            <line key={`r${p.key}`} x1={0} y1={0} x2={p.x} y2={p.y} stroke={p.linked ? "#7a5a34" : "#7a5a34"} strokeOpacity={p.linked ? 0.85 : 0.25}
              strokeWidth={p.linked ? 0.35 : 0.2} strokeDasharray={p.kind === "player" ? "0.6 0.8" : p.linked ? undefined : "0.8 0.8"} />
          ))}
          {caravans.map((c) => (
            <text key={`c${c.id}`} x={c.x} y={c.y} fontSize={fs * 1.3} textAnchor="middle" dominantBaseline="central">{c.heading === "out" ? "🐎" : "💰"}</text>
          ))}
          {places.map((p) => (
            <g key={p.key} className="cursor-pointer" opacity={p.locked ? 0.55 : 1}
              onClick={() => { if (!drag.current?.moved) setPicked(p); }}>
              <circle cx={p.x} cy={p.y} r={p.kind === "home" ? 2.2 : 1.6} fill={p.kind === "home" ? "#b45309" : p.kind === "player" ? "#0e7490" : "#57534e"}
                stroke="#fef3c7" strokeWidth={0.25} />
              <text x={p.x} y={p.y} fontSize={p.kind === "home" ? 2.2 : 1.7} textAnchor="middle" dominantBaseline="central">{p.icon}</text>
              <text x={p.x} y={p.y + (p.kind === "home" ? 3.6 : 3)} fontSize={fs} textAnchor="middle" fill={label(p)} stroke="#1c1917" strokeWidth={0.35}
                paintOrder="stroke" fontWeight={600}>{p.name}{p.locked ? " 🔒" : ""}</text>
            </g>
          ))}
        </svg>
        {picked && (
          <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/10 bg-slate-950/90 p-3 text-sm text-stone-200">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-amber-100">{picked.icon} {picked.name}</div>
                <div className="text-xs text-stone-400">{picked.note}{picked.locked ? " · opens at a higher Town Hall" : ""}</div>
              </div>
              <button onClick={() => setPicked(null)} className="text-stone-400 hover:text-stone-100" aria-label="Close">✕</button>
            </div>
            {picked.kind !== "home" && !picked.locked && (
              <button onClick={() => onPlace(picked)} className="mt-2 w-full rounded-lg bg-amber-400 py-1.5 font-semibold text-slate-950 hover:bg-amber-300">
                {picked.kind === "player" ? "Visit" : picked.kind === "market" ? "Send a caravan" : "Trade"}
              </button>
            )}
            {picked.kind === "home" && <button onClick={onClose} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 hover:bg-white/20">Go home</button>}
          </div>
        )}
      </div>
      <p className="mx-auto mt-2 w-full max-w-3xl text-[11px] text-stone-400">
        {others.length ? `${others.length} other ${others.length === 1 ? "village" : "villages"} nearby.` : "Other players' villages appear here once accounts are switched on."} Drag to look around; scroll or use +/− to zoom.
      </p>
    </div>
  );
}
