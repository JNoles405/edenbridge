"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BUILDINGS, CENTER, MAP_SIZE, RESOURCES, advance, analyze, assignWorkers, declineOrder, fulfilOrder, migrate, checkPlacement, demolish, generateTerrain, move,
  netRates, newGame, place, upgrade, upgradeCost, canAfford,
  type BuildingType, type GameState, type ResourceBag, type Result,
} from "@/game";
import { centerOn, drawFrame, screenToTile, type Camera, type Ghost } from "@/render/renderer";
import { AwayModal, BuildMenu, Inspector, OrdersBoard, TopBar, fmt } from "./ui";

const SAVE_KEY = "edenbridge.save.v1";

function load(): { state: GameState; away: { seconds: number; gains: ResourceBag } | null } {
  const now = Date.now();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as GameState;
      if (saved.version === 1) {
        const state = advance(migrate(saved), now);
        const seconds = (now - saved.time) / 1000;
        const gains: ResourceBag = {};
        for (const r of RESOURCES) gains[r] = state.resources[r] - saved.resources[r];
        return { state, away: seconds > 60 ? { seconds, gains } : null };
      }
    }
  } catch {
    // Corrupt save: fall through to a new game.
  }
  return { state: newGame(Math.floor(Math.random() * 2 ** 31), now), away: null };
}

type Mode = { kind: "none" } | { kind: "build"; type: BuildingType } | { kind: "move"; id: number };

export default function Game() {
  const [state, setState] = useState<GameState | null>(null);
  const [away, setAway] = useState<{ seconds: number; gains: ResourceBag } | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: "none" });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState<{ msg: string; good: boolean } | null>(null);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [now, setNow] = useState(0); // set on mount: Date.now() during prerender is an error in Next 16
  const [menuOpen, setMenuOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera>({ ...centerOn(CENTER + 1.5, CENTER + 1.5), zoom: 1.1 });

  // Load once on the client (localStorage is not available during SSR).
  useEffect(() => {
    const l = load();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    setState(l.state);
    setAway(l.away);
    setNow(Date.now());
  }, []);

  // Clock: settle the simulation once a second and save.
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setState((s) => (s ? advance(s, t) : s));
    }, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (state) localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }, [state]);

  const terrain = useMemo(() => (state ? generateTerrain(state.seed) : null), [state]);
  const analysis = useMemo(() => (state ? analyze(state) : null), [state]);
  const rates = useMemo(() => (state && analysis ? netRates(state, analysis) : null), [state, analysis]);

  const flash = useCallback((msg: string, good = false) => {
    const t = { msg, good };
    setToast(t);
    setTimeout(() => setToast((m) => (m === t ? null : m)), 2200);
  }, []);

  const apply = useCallback((r: Result, quiet = false) => {
    if (r.ok) setState(r.state);
    else if (!quiet) flash(r.error);
    return r.ok;
  }, [flash]);

  // Ghost footprint follows the cursor, centred on it.
  const ghostAt = useCallback((hover: { x: number; y: number } | null): Ghost | null => {
    if (!state || !hover) return null;
    const type = mode.kind === "build" ? mode.type : mode.kind === "move" ? state.buildings.find((b) => b.id === mode.id)?.type : undefined;
    if (!type) return null;
    const off = Math.floor((BUILDINGS[type].size - 1) / 2);
    const x = hover.x - off, y = hover.y - off;
    let valid: boolean;
    if (mode.kind === "move") {
      const without = { ...state, buildings: state.buildings.filter((b) => b.id !== mode.id) };
      valid = checkPlacement(without, type, x, y) === null;
    } else {
      valid = checkPlacement(state, type, x, y) === null && canAfford(state.resources, upgradeCost(type, 1));
    }
    return { type, x, y, valid };
  }, [state, mode]);
  const ghost = useMemo(() => ghostAt(hover), [ghostAt, hover]);

  // Render loop reads the latest values through a ref.
  const frame = useRef({ state, analysis, terrain, ghost, hover, selectedId, movingId: null as number | null });
  useEffect(() => {
    frame.current = { state, analysis, terrain, ghost, hover, selectedId, movingId: mode.kind === "move" ? mode.id : null };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);
    const loop = () => {
      const f = frame.current;
      if (f.state && f.analysis && f.terrain) {
        drawFrame(ctx, {
          state: f.state, analysis: f.analysis, terrain: f.terrain, now: Date.now(), camera: camera.current,
          hover: f.hover, ghost: f.ghost, selectedId: f.selectedId, movingId: f.movingId,
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // ------------------------------------------------------------------ input
  const drag = useRef<{ sx: number; sy: number; cx: number; cy: number; moved: boolean; painting: boolean; last: string } | null>(null);

  const tileAt = (e: { clientX: number; clientY: number }) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return screenToTile(camera.current, r.width, r.height, e.clientX - r.left, e.clientY - r.top);
  };

  const paintRoad = (x: number, y: number) => {
    setState((s) => {
      if (!s) return s;
      const r = place(s, "road", x, y, Date.now());
      return r.ok ? r.state : s;
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button === 2) {
      setMode({ kind: "none" });
      return;
    }
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const painting = mode.kind === "build" && mode.type === "road";
    const t = tileAt(e);
    setHover(t);
    drag.current = { sx: e.clientX, sy: e.clientY, cx: camera.current.x, cy: camera.current.y, moved: false, painting, last: `${t.x},${t.y}` };
    if (painting) paintRoad(t.x, t.y);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const t = tileAt(e);
    setHover((h) => (h && h.x === t.x && h.y === t.y ? h : t));
    const d = drag.current;
    if (!d) return;
    if (d.painting) {
      // Pointer events skip tiles when the mouse moves fast: walk a 4-connected
      // path from the last painted tile so the road never has gaps.
      let [lx, ly] = d.last.split(",").map(Number);
      while (lx !== t.x || ly !== t.y) {
        if (Math.abs(t.x - lx) >= Math.abs(t.y - ly)) lx += Math.sign(t.x - lx);
        else ly += Math.sign(t.y - ly);
        paintRoad(lx, ly);
      }
      d.last = `${t.x},${t.y}`;
      return;
    }
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) > 5) d.moved = true;
    if (d.moved) {
      camera.current.x = d.cx - dx / camera.current.zoom;
      camera.current.y = d.cy - dy / camera.current.zoom;
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || d.painting || !state || !analysis) return;
    const t = tileAt(e);
    // Use the release point, not the hover state: a tap on a touchscreen has no hover.
    const ghost = ghostAt(t);
    if (mode.kind === "build" && ghost) {
      // Build mode stays on after placing, so repeats are one click each.
      apply(place(state, mode.type, ghost.x, ghost.y, Date.now()));
      return;
    }
    if (mode.kind === "move" && ghost) {
      if (apply(move(state, mode.id, ghost.x, ghost.y, Date.now()))) setMode({ kind: "none" });
      return;
    }
    const inside = t.x >= 0 && t.y >= 0 && t.x < MAP_SIZE && t.y < MAP_SIZE;
    const id = inside ? analysis.occupancy[t.y * MAP_SIZE + t.x] : 0;
    setSelectedId(id || null);
  };

  const onWheel = (e: React.WheelEvent) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    const cam = camera.current;
    const mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
    const wx = mx / cam.zoom + cam.x, wy = my / cam.zoom + cam.y;
    cam.zoom = Math.min(2.6, Math.max(0.35, cam.zoom * Math.exp(-e.deltaY * 0.0015)));
    cam.x = wx - mx / cam.zoom;
    cam.y = wy - my / cam.zoom;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMode({ kind: "none" });
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selected = state?.buildings.find((b) => b.id === selectedId) ?? null;

  return (
    <div className="relative h-dvh w-full select-none overflow-hidden bg-slate-950">
      <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full touch-none ${mode.kind !== "none" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onPointerLeave={() => setHover(null)} onWheel={onWheel} onContextMenu={(e) => e.preventDefault()} />

      {!state && <div className="absolute inset-0 grid place-items-center font-display text-3xl text-amber-100">Edenbridge</div>}

      {state && analysis && rates && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
          <TopBar state={state} analysis={analysis} rates={rates} onMenu={() => setMenuOpen((v) => !v)}
            ordersOpen={ordersOpen} onOrders={() => setOrdersOpen((v) => !v)} />

          <div className="flex flex-1 items-start justify-between gap-3 py-3">
            <div>
              {ordersOpen && (
                <OrdersBoard state={state} now={now} onClose={() => setOrdersOpen(false)}
                  onDecline={(i) => apply(declineOrder(state, i, Date.now()))}
                  onDeliver={(i) => {
                    const o = state.orders?.[i]?.order;
                    if (o && apply(fulfilOrder(state, i, Date.now()))) flash(`Delivered: +${fmt(o.coins)} coins, +${o.reputation} reputation`, true);
                  }} />
              )}
            </div>
            {selected && mode.kind === "none" && (
              <Inspector state={state} analysis={analysis} building={selected} now={now}
                onUpgrade={() => apply(upgrade(state, selected.id, Date.now()))}
                onAssign={(n) => apply(assignWorkers(state, selected.id, n, Date.now()))}
                onMove={() => setMode({ kind: "move", id: selected.id })}
                onDemolish={() => {
                  if (confirm(`Demolish this ${BUILDINGS[selected.type].name}? Nothing is refunded.`)) {
                    if (apply(demolish(state, selected.id, Date.now()))) setSelectedId(null);
                  }
                }}
                onClose={() => setSelectedId(null)} />
            )}
          </div>

          <div className="flex flex-col items-center gap-2">
            {mode.kind !== "none" && (
              <div className="pointer-events-auto rounded-full bg-slate-950/80 px-4 py-1.5 text-sm text-stone-200 backdrop-blur">
                {mode.kind === "build"
                  ? mode.type === "road" ? "Drag to paint roads" : `Placing ${BUILDINGS[mode.type].name} — click to build`
                  : "Click a new spot to move it"}
                <span className="text-stone-400"> · Esc or right-click to stop</span>
              </div>
            )}
            <BuildMenu state={state} analysis={analysis} active={mode.kind === "build" ? mode.type : null}
              onPick={(t) => { setSelectedId(null); setMode(t ? { kind: "build", type: t } : { kind: "none" }); }} />
          </div>
        </div>
      )}

      {toast && (
        <div className={`pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-medium text-white shadow-lg ${toast.good ? "bg-emerald-600/90" : "bg-rose-600/90"}`}>
          {toast.msg}
        </div>
      )}

      {menuOpen && (
        <div className="absolute left-3 top-16 z-10 w-64 rounded-2xl border border-white/10 bg-slate-950/90 p-3 text-sm text-stone-200 shadow-2xl backdrop-blur">
          <p className="mb-2 text-stone-400">Your city is saved in this browser.</p>
          <button className="w-full rounded-xl bg-rose-500/20 py-2 text-rose-200 hover:bg-rose-500/30"
            onClick={() => {
              if (confirm("Start a new city? Your current city will be lost.")) {
                localStorage.removeItem(SAVE_KEY);
                setState(newGame(Math.floor(Math.random() * 2 ** 31), Date.now()));
                setSelectedId(null);
                setMenuOpen(false);
              }
            }}>Start a new city</button>
        </div>
      )}

      {away && <AwayModal seconds={away.seconds} gains={away.gains} onClose={() => setAway(null)} />}
    </div>
  );
}
