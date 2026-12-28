"use client";

// A visit to another player's town (game/postcard.ts): the town itself, drawn as
// its owner sees it, to look round and to lend a hand in.

import { useEffect, useMemo, useRef, useState } from "react";
import { FAIRS, FIRST_HALL, HALL_TOWNHALL, HELPS_PER_DAY, analyze, helpGiven, homeFair, terrainOf, townSeen, walkFair, type FairStall, type GameState, type GuestFair, type Postcard, type Result } from "@/game";
import { centerOn, drawFrame, type Camera } from "@/render/renderer";
import { call, callMany } from "./call";
import { CrestBadge } from "./crest";
import { HallVisit } from "./hall";
import { Glyph } from "./glyph";
import { fmt } from "./ui";

type Town = Postcard & { name: string; helped?: boolean };
type Listed = { fair: GuestFair; hostName: string; stalls: (FairStall & { from: string })[] };
const clock = () => Date.now();
const BAR = "pointer-events-auto frame shadow-2xl";

export function VisitTown({ onMaze, owner, state, apply, flash, onClose, weatherFx, villagers, colourBlind }: {
  /** Into the hedge maze of this town. */ onMaze: () => void; owner: string; state: GameState; apply: (run: (s: GameState) => Result) => boolean; flash: (text: string, good?: boolean) => void; onClose: () => void; weatherFx?: boolean; villagers?: boolean; colourBlind?: boolean;
}) {
  const [town, setTown] = useState<Town | null>(null), [error, setError] = useState<string | null>(null), [fair, setFair] = useState<Listed | null>(null), [helped, setHelped] = useState(false), [hall, setHall] = useState(false);
  useEffect(() => {
    let gone = false;
    void callMany([{ action: "visit", owner }, "fairs"]).then(([v, f]) => {
      if (gone) return;
      if (!v.ok) return setError(v.error);
      if (f.ok) setFair((f.fairs as Listed[]).find((x) => x.fair.host === owner) ?? null);
      const t = v.town as Town;
      setHelped(!!t.helped);
      setTown(t);
    });
    return () => { gone = true; };
  }, [owner]);

  const view = useMemo(() => {
    if (!town) return null;
    try {
      const s = townSeen(town, town.name, fair && homeFair(town.seed, fair.fair, fair.stalls), clock()), terrain = terrainOf(s);
      return { s, terrain, analysis: analyze(s, terrain) };
    } catch {
      return null;
    }
  }, [town, fair]);
  const canvas = useRef<HTMLCanvasElement>(null), camera = useRef<Camera>({ x: 0, y: 0, zoom: 0.9 }), look = useRef({ weatherFx, villagers, colourBlind });
  useEffect(() => { look.current = { weatherFx, villagers, colourBlind }; });
  useEffect(() => {
    const el = canvas.current;
    if (!el || !view) return;
    const ctx = el.getContext("2d")!, hall = view.s.buildings.find((b) => b.type === "townhall");
    if (hall) Object.assign(camera.current, centerOn(hall.x + 2.5, hall.y + 2.5));
    let raf = 0;
    const resize = () => { const d = window.devicePixelRatio || 1; el.width = el.clientWidth * d; el.height = el.clientHeight * d; };
    resize();
    window.addEventListener("resize", resize);
    const loop = () => {
      try {
        drawFrame(ctx, { state: view.s, analysis: view.analysis, terrain: view.terrain, now: clock(), camera: camera.current, hover: null, ghost: null, selectedId: null, movingId: null, landMode: null, exploreMode: false, settlers: true, photo: { season: null }, ...look.current });
      } catch {
        // A save from a newer version may hold something this one cannot draw.
        return setError("This town cannot be shown here");
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [view]);
  useEffect(() => {
    // Ahead of the town's own shortcuts, which must not act on a town that cannot be seen.
    const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape") { if (hall) setHall(false); else onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose, hall]);

  const fingers = useRef(new Map<number, { x: number; y: number }>()), spread = useRef(0);
  const zoomAt = (px: number, py: number, k: number) => {
    const r = canvas.current!.getBoundingClientRect(), cam = camera.current, mx = px - r.left - r.width / 2, my = py - r.top - r.height / 2, wx = mx / cam.zoom + cam.x, wy = my / cam.zoom + cam.y;
    cam.zoom = Math.min(2.6, Math.max(0.35, cam.zoom * k));
    cam.x = wx - mx / cam.zoom;
    cam.y = wy - my / cam.zoom;
  };
  const down = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size > 1) { const [a, b] = [...fingers.current.values()]; spread.current = Math.hypot(a.x - b.x, a.y - b.y); }
  };
  const go = (e: React.PointerEvent) => {
    const was = fingers.current.get(e.pointerId), cam = camera.current;
    if (!was) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const n = fingers.current.size;
    if (n > 1) {
      const [a, b] = [...fingers.current.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (spread.current) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / spread.current);
      spread.current = d;
    }
    cam.x -= (e.clientX - was.x) / n / cam.zoom;
    cam.y -= (e.clientY - was.y) / n / cam.zoom;
  };
  const up = (e: React.PointerEvent) => { fingers.current.delete(e.pointerId); };

  const help = async () => {
    const r = await call({ action: "help", owner });
    if (!r.ok) return flash(r.error);
    setHelped(true);
    if (apply((s) => helpGiven(s, clock()))) flash("🤝 You lent a hand", true);
  };
  const now = state.time, open = !!fair && now >= fair.fair.opensAt && now < fair.fair.endsAt, walked = !!fair && !!state.fairWalks?.last.includes(fair.fair.id);
  return (
    <div className="absolute inset-0 z-20 bg-slate-950">
      {view && !error && <canvas ref={canvas} role="img" aria-label={`The town of ${town!.name}`} className="h-full w-full touch-none select-none" onPointerDown={down} onPointerMove={go} onPointerUp={up} onPointerCancel={up} onWheel={(e) => zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015))} />}
      {(!view || error) && <p className="absolute inset-0 grid place-items-center text-stone-300">{error ?? (town ? "This town cannot be shown here" : "Travelling…")}</p>}
      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
        {town ? (
          <div className={`${BAR} flex min-w-0 items-center gap-2 px-3 py-1.5`}>
            <CrestBadge crest={town.crest} size={28} />
            <span className="min-w-0"><b className="block truncate font-display text-lg leading-tight text-amber-100">{town.name}</b><span className="block text-xs text-stone-300">{town.title} · {fmt(town.residents)} people · {town.achievements} honours</span></span>
          </div>
        ) : <span />}
        <button onClick={onClose} className="pointer-events-auto h-10 shrink-0 rounded-xl btn-main px-4 text-sm font-semibold shadow-2xl">Go home</button>
      </div>
      {town && !error && (
        <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-wrap items-end justify-center gap-2 pb-[env(safe-area-inset-bottom)] sm:bottom-4">
          <button disabled={helped} onClick={() => void help()} title={`Up to ${HELPS_PER_DAY} towns a day. You both earn a little`} className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl btn-main px-4 text-sm font-semibold shadow-2xl disabled:opacity-60"><Glyph id="hands" fallback="" size={18} />{helped ? "You helped today" : "Lend a hand"}</button>
          {town.townhall >= HALL_TOWNHALL && <button onClick={() => setHall(true)} className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl btn-main px-4 text-sm font-semibold shadow-2xl"><Glyph id="candle" fallback="" size={18} /> See the Great Hall</button>}
          {view?.s.buildings.some((b) => b.type === "maze" && b.level >= 1) && <button onClick={onMaze} className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl btn-main px-4 text-sm font-semibold shadow-2xl"><Glyph id="leaf" fallback="" size={18} /> Try the maze</button>}
          {open && <button disabled={walked} onClick={() => { if (apply((s) => walkFair(s, fair.fair, clock()))) flash("🎀 A ribbon from the fair, and a full purse", true); }} className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl btn-main px-4 text-sm font-semibold shadow-2xl disabled:opacity-60"><Glyph id="tent" fallback="" size={18} />{walked ? "Ribbon won" : `Walk round the ${FAIRS[fair.fair.theme].name.toLowerCase()}`}</button>}
        </div>
      )}
      {hall && town && <HallVisit name={town.name} out={town.hall ?? FIRST_HALL.out} onClose={() => setHall(false)} />}
    </div>
  );
}
