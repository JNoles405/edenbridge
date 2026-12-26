"use client";

// A piece of land that is not the town: its own canvas, drawn by the game's own
// renderer, with moving about, pinching, laying paths and putting buildings
// down. The settlement (holding.tsx) and the shared island (isle.tsx) use it.

import { useEffect, useRef, useState } from "react";
import { BUILDINGS, CENTER, MAP_SIZE, type Analysis, type BuildingType, type GameState, type TerrainMap } from "@/game";
import { centerOn, drawFrame, screenToTile, type Camera } from "@/render/renderer";

export type GroundTool<T extends BuildingType> = { kind: "none" } | { kind: "build"; type: T | "road" } | { kind: "move"; id: number };
export interface GroundFx { weatherFx?: boolean; villagers?: boolean; colourBlind?: boolean }
/** Squares outlined on the ground, such as whose a building is. */
export interface GroundEdge { x: number; y: number; size: number; colour: string }

const clock = () => Date.now();
const inside = (t: { x: number; y: number }, m: { x: number; y: number }, n: number) => t.x >= m.x && t.x < m.x + n && t.y >= m.y && t.y < m.y + n;

function drawEdges(ctx: CanvasRenderingContext2D, edges: GroundEdge[], cam: Camera) {
  const d = window.devicePixelRatio || 1, w = ctx.canvas.width / d, h = ctx.canvas.height / d;
  const at = (x: number, y: number): [number, number] => { const p = centerOn(x, y); return [(p.x - cam.x) * cam.zoom + w / 2, (p.y - cam.y) * cam.zoom + h / 2]; };
  ctx.save();
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.lineWidth = Math.max(1.5, 2.5 * cam.zoom);
  ctx.lineJoin = "round";
  for (const e of edges) {
    ctx.beginPath();
    for (const [x, y] of [[e.x, e.y], [e.x + e.size, e.y], [e.x + e.size, e.y + e.size], [e.x, e.y + e.size]]) ctx.lineTo(...at(x, y));
    ctx.closePath();
    ctx.strokeStyle = e.colour;
    ctx.stroke();
  }
  ctx.restore();
}

export function useGround<T extends BuildingType>({ view, layout, land, tool, picked, mark, edges, blocker, fx, onRoad, onRoadEnd, onPut, onPick, onDrop, onEscape, say }: {
  view: GameState | null; layout: Analysis | null; land: TerrainMap | null; tool: GroundTool<T>; picked: number | null;
  /** The spot advised for the building in hand. */
  mark: { x: number; y: number; type: T } | null; edges?: GroundEdge[];
  blocker: (type: T | "road", x: number, y: number, id: number) => string | null; fx: GroundFx;
  onRoad: (x: number, y: number) => void; onRoadEnd?: () => void; onPut: (type: T, x: number, y: number) => void; onPick: (id: number | null) => void;
  /** The tool is put away. */
  onDrop: () => void; onEscape: () => void; say: (text: string) => void;
}) {
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null), camera = useRef<Camera>({ ...centerOn(CENTER + 3, CENTER + 1.5), zoom: 0.95 });
  const held = tool.kind === "build" ? tool.type : tool.kind === "move" ? (view?.buildings.find((b) => b.id === tool.id)?.type as T | undefined) : undefined;
  const shown = mark && tool.kind === "build" && tool.type === mark.type ? mark : null;
  /** Where the held building would stand for a tile under the finger. */
  const spotAt = (t: { x: number; y: number }) => {
    if (!held) return null;
    const n = BUILDINGS[held].size, off = Math.floor((n - 1) / 2), on = !!shown && inside(t, shown, n), x = on ? shown!.x : t.x - off, y = on ? shown!.y : t.y - off;
    const why = blocker(held, x, y, tool.kind === "move" ? tool.id : 0);
    return { type: held, x, y, why, valid: !why };
  };
  const ghost = hover ? spotAt(hover) : null;

  const frame = useRef({ view, layout, land, ghost, hover, picked, moving: null as number | null, mark: null as { x: number; y: number; size: number } | null, edges, fx });
  useEffect(() => {
    frame.current = { view, layout, land, ghost, hover: held ? null : hover, picked, moving: tool.kind === "move" ? tool.id : null, mark: shown && { x: shown.x, y: shown.y, size: BUILDINGS[shown.type].size }, edges, fx };
  });
  const there = !!view && !!land;
  useEffect(() => {
    const el = canvas.current;
    if (!el || !there) return;
    const ctx = el.getContext("2d")!;
    let raf = 0;
    const resize = () => { const d = window.devicePixelRatio || 1; el.width = el.clientWidth * d; el.height = el.clientHeight * d; };
    resize();
    window.addEventListener("resize", resize);
    const loop = () => {
      const f = frame.current;
      if (f.view && f.layout && f.land) drawFrame(ctx, { state: f.view, analysis: f.layout, terrain: f.land, now: clock(), camera: camera.current, hover: f.hover, ghost: f.ghost as never, selectedId: f.picked, movingId: f.moving, landMode: null, exploreMode: false, suggest: f.mark, settlers: true, ...f.fx });
      if (f.edges?.length) drawEdges(ctx, f.edges, camera.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [there]);

  const leave = useRef(onEscape);
  useEffect(() => { leave.current = onEscape; });
  useEffect(() => {
    // Ahead of the town's own shortcuts, which must not act on a town that cannot be seen.
    const key = (e: KeyboardEvent) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement | null)?.tagName ?? "")) return; e.stopImmediatePropagation(); if (e.key === "Escape") leave.current(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);

  // ------------------------------------------------------------- fingers
  const fingers = useRef(new Map<number, { x: number; y: number }>()), drag = useRef<{ x: number; y: number; moved: boolean; road: string | null } | null>(null), spread = useRef(0);
  const tileAt = (e: { clientX: number; clientY: number }) => { const r = canvas.current!.getBoundingClientRect(); return screenToTile(camera.current, r.width, r.height, e.clientX - r.left, e.clientY - r.top); };
  const zoomAt = (px: number, py: number, k: number) => {
    const r = canvas.current!.getBoundingClientRect(), cam = camera.current, mx = px - r.left - r.width / 2, my = py - r.top - r.height / 2, wx = mx / cam.zoom + cam.x, wy = my / cam.zoom + cam.y;
    cam.zoom = Math.min(2.6, Math.max(0.35, cam.zoom * k));
    cam.x = wx - mx / cam.zoom;
    cam.y = wy - my / cam.zoom;
  };
  /** The path is put down when the finger is lifted, or when a second one makes it a pinch. */
  const endRoad = () => { if (drag.current?.road) onRoadEnd?.(); drag.current = null; };
  const down = (e: React.PointerEvent) => {
    if (e.button === 2) { onDrop(); return; }
    (e.target as Element).setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size > 1) { const [a, b] = [...fingers.current.values()]; spread.current = Math.hypot(a.x - b.x, a.y - b.y); endRoad(); return; }
    const t = tileAt(e), painting = tool.kind === "build" && tool.type === "road";
    setHover(t);
    drag.current = { x: e.clientX, y: e.clientY, moved: false, road: painting ? `${t.x},${t.y}` : null };
    if (painting) onRoad(t.x, t.y);
  };
  const go = (e: React.PointerEvent) => {
    const was = fingers.current.get(e.pointerId);
    if (was) fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (was && fingers.current.size > 1) {
      const [a, b] = [...fingers.current.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (spread.current) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / spread.current);
      camera.current.x -= (e.clientX - was.x) / 2 / camera.current.zoom;
      camera.current.y -= (e.clientY - was.y) / 2 / camera.current.zoom;
      spread.current = d;
      return;
    }
    const t = tileAt(e), d = drag.current;
    setHover((h) => (h && h.x === t.x && h.y === t.y ? h : t));
    if (!d || !was) return;
    if (d.road) {
      // Fast fingers skip tiles: walk there one step at a time, so the path has no gaps.
      let [x, y] = d.road.split(",").map(Number);
      while (x !== t.x || y !== t.y) { if (Math.abs(t.x - x) >= Math.abs(t.y - y)) x += Math.sign(t.x - x); else y += Math.sign(t.y - y); onRoad(x, y); }
      d.road = `${t.x},${t.y}`;
      return;
    }
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > (e.pointerType === "touch" ? 10 : 5)) d.moved = true;
    if (d.moved) { camera.current.x -= (e.clientX - was.x) / camera.current.zoom; camera.current.y -= (e.clientY - was.y) / camera.current.zoom; }
  };
  const up = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId);
    const d = drag.current;
    if (d?.road) { endRoad(); return; }
    drag.current = null;
    if (!d || d.moved || !view || !layout) return;
    const t = tileAt(e), at = spotAt(t);
    if (at) {
      if (at.why) say(at.why);
      else if (at.type !== "road") onPut(at.type as T, at.x, at.y);
      return;
    }
    // A roof covers the ground behind it: what is tapped is the house that is seen there, else the tile itself.
    const idAt = (x: number, y: number) => (x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE ? layout.occupancy[y * MAP_SIZE + x] : 0);
    const houseAt = (id: number) => id > 0 && view.buildings.some((o) => o.id === id && o.type !== "road");
    const here = idAt(t.x, t.y), front = idAt(t.x + 1, t.y + 1);
    onPick((houseAt(here) ? here : houseAt(front) ? front : here) || null);
  };

  const ground = (
    <canvas ref={canvas} className="h-full w-full touch-none select-none" onPointerDown={down} onPointerMove={go} onPointerUp={up} onPointerCancel={(e) => { fingers.current.delete(e.pointerId); endRoad(); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setHover(null); }} onWheel={(e) => zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015))} onContextMenu={(e) => e.preventDefault()} />
  );
  /** Looks at a tile. */
  const look = (x: number, y: number) => { const p = centerOn(x, y); camera.current.x = p.x; camera.current.y = p.y; };
  return { ground, ghost, held, look };
}
