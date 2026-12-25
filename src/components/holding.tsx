"use client";

// Going to the second settlement (holding.ts): its own island, drawn by the
// game's own renderer, with a small build bar and one line that always says
// what is worth doing next. The town's canvas rests while this one is open.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BUILDINGS, CENTER, COLONY_TIERS, HOLDINGS, HOLDING_SITES, HOLDING_TOP, MAP_SIZE, analyze, buildHolding, canAfford, chooseSite, clearHolding, colonyCap, colonyLoad, growColony, holdingBlocker, holdingCost, holdingFit, holdingMs, holdingNext, holdingSpot,
  holdingStaffed, holdingSum, holdingTerrain, holdingTypes, holdingView, isHolding, joinHolding, moveHolding, raiseBlocker, raiseHolding, supplyColony, type Analysis, type Building, type GameState, type HoldingSite, type HoldingType, type ResourceBag,
} from "@/game";
import { centerOn, drawFrame, screenToTile, type Camera } from "@/render/renderer";
import type { Result } from "@/game/commands";
import { ColonyCard, type ColonyOrder } from "./colony";
import { usePhone } from "./phone";
import { BuildingThumb } from "./thumb";
import { Cost, fmtTime } from "./ui";
import { DO, Goods, Line } from "./ventures";

type Tool = { kind: "none" } | { kind: "build"; type: HoldingType | "road" } | { kind: "move"; id: number };
/** The time, read when something is pressed. */
const clock = () => Date.now();
const CARD = "pointer-events-auto rounded-2xl border border-white/10 bg-slate-950/85 text-stone-200 shadow-2xl backdrop-blur-md";
const GREY = "rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-stone-100 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40";

/** What a building does at a level, in words and goods. */
function Does({ type, level, fit = 1 }: { type: HoldingType; level: number; fit?: number }) {
  const d = HOLDINGS[type], pct = (n: number) => `${Math.round(n * 100)}%`;
  return (
    <>
      {d.makes && <Line label="Wagon"><Goods bag={Object.fromEntries(Object.entries(d.makes).map(([r, v]) => [r, Math.round((v as number) * level * fit)])) as ResourceBag} /><span className="text-stone-300">more every three hours</span></Line>}
      {d.folk && <Line label="Homes">Room for {Math.round(d.folk * level * fit)} more people</Line>}
      {d.bread && <Line label="Larder">{d.bread * level} bread every three hours</Line>}
      {d.mood && <Line label="Mood">Their goodwill settles {d.mood * level} higher</Line>}
      {d.arms && <Line label="Arms">{d.arms * level} more of them will fight</Line>}
      {d.haul && <Line label="Wagon">{pct(d.haul * level)} more goods on every load</Line>}
      {d.hands && <Line label="Work">{d.hands * level} people</Line>}
    </>
  );
}

function SitePicker({ name, onPick, onClose }: { name: string; onPick: (site: HoldingSite) => void; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-slate-950/90 p-4">
      <div className="w-full max-w-xl text-stone-200">
        <div className="flex items-center justify-between"><h2 className="font-display text-2xl text-amber-100">Where did {name} settle?</h2><button onClick={onClose} aria-label="Close" className="h-9 w-9 rounded-lg bg-white/10">✕</button></div>
        <p className="mt-1 text-sm text-stone-300">You can go there and build it yourself. Each place has buildings the other does not. This cannot be changed later.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(Object.keys(HOLDING_SITES) as HoldingSite[]).map((k) => (
            <button key={k} onClick={() => onPick(k)} className="rounded-2xl border border-white/10 bg-white/5 p-3 text-left hover:border-amber-300/60 hover:bg-white/10">
              <BuildingThumb type={k === "coast" ? "vjetty" : "vadit"} w={200} h={104} className="mx-auto" />
              <b className="mt-2 block text-amber-100">{HOLDING_SITES[k].icon} {HOLDING_SITES[k].name}</b>
              <span className="mt-1 block text-xs text-stone-300">{HOLDING_SITES[k].text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HoldingVisit({ state, analysis, now, apply, say, sound, onColony, onClose, weatherFx, villagers, colourBlind }: {
  state: GameState; analysis: Analysis; now: number; apply: (r: Result) => boolean; say: (text: string, good?: boolean) => void; sound: (name: "place" | "hammer" | "coin" | "fanfare") => void;
  onColony: (o: ColonyOrder) => void; onClose: () => void; weatherFx?: boolean; villagers?: boolean; colourBlind?: boolean;
}) {
  const c = state.colony, site = c?.town?.site, phone = usePhone();
  const view = useMemo(() => holdingView(state), [state]);
  const layout = useMemo(() => (view ? analyze(view) : null), [view]);
  const seed = state.seed, land = useMemo(() => (site ? holdingTerrain({ seed }, { site }) : null), [seed, site]);
  const [tool, setTool] = useState<Tool>({ kind: "none" }), [picked, setPicked] = useState<number | null>(null), [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [mark, setMark] = useState<{ x: number; y: number; type: HoldingType } | null>(null), [ledger, setLedger] = useState(false), [sure, setSure] = useState<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null), camera = useRef<Camera>({ ...centerOn(CENTER + 3, CENTER + 1.5), zoom: 0.95 });

  const held = tool.kind === "build" ? tool.type : tool.kind === "move" ? view?.buildings.find((b) => b.id === tool.id)?.type : undefined;
  const shown = mark && tool.kind === "build" && tool.type === mark.type ? mark : null;
  /** Where the held building would stand for a tile under the finger. */
  const spotAt = (t: { x: number; y: number }) => {
    if (!held) return null;
    const n = BUILDINGS[held].size, off = Math.floor((n - 1) / 2);
    let x = t.x - off, y = t.y - off;
    if (shown && t.x >= shown.x && t.x < shown.x + n && t.y >= shown.y && t.y < shown.y + n) { x = shown.x; y = shown.y; }
    const why = holdingBlocker(state, held as HoldingType | "road", x, y, tool.kind === "move" ? tool.id : 0);
    return { type: held, x, y, why, valid: !why };
  };
  const ghost = hover ? spotAt(hover) : null;

  const frame = useRef({ view, layout, land, ghost, hover, picked, moving: null as number | null, mark: null as { x: number; y: number; size: number } | null, weatherFx, villagers, colourBlind });
  useEffect(() => {
    frame.current = { view, layout, land, ghost, hover: held ? null : hover, picked, moving: tool.kind === "move" ? tool.id : null, mark: shown && { x: shown.x, y: shown.y, size: BUILDINGS[shown.type].size }, weatherFx, villagers, colourBlind };
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el || !site) return;
    const ctx = el.getContext("2d")!;
    let raf = 0;
    const resize = () => { const d = window.devicePixelRatio || 1; el.width = el.clientWidth * d; el.height = el.clientHeight * d; };
    resize();
    window.addEventListener("resize", resize);
    const loop = () => {
      const f = frame.current;
      if (f.view && f.layout && f.land) drawFrame(ctx, { state: f.view, analysis: f.layout, terrain: f.land, now: clock(), camera: camera.current, hover: f.hover, ghost: f.ghost as never, selectedId: f.picked, movingId: f.moving, landMode: null, exploreMode: false, suggest: f.mark, settlers: true, weatherFx: f.weatherFx, villagers: f.villagers, colourBlind: f.colourBlind });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [site]);

  const leave = useRef(() => {});
  useEffect(() => { leave.current = () => { if (tool.kind !== "none") setTool({ kind: "none" }); else if (picked) setPicked(null); else if (ledger) setLedger(false); else onClose(); }; });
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
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  const road = (x: number, y: number) => {
    const r = buildHolding(latest.current, "road", x, y, clock());
    if (r.ok) { latest.current = r.state; apply(r); }
  };
  const down = (e: React.PointerEvent) => {
    if (e.button === 2) { setTool({ kind: "none" }); return; }
    (e.target as Element).setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size > 1) { const [a, b] = [...fingers.current.values()]; spread.current = Math.hypot(a.x - b.x, a.y - b.y); drag.current = null; return; }
    const t = tileAt(e), painting = tool.kind === "build" && tool.type === "road";
    setHover(t);
    drag.current = { x: e.clientX, y: e.clientY, moved: false, road: painting ? `${t.x},${t.y}` : null };
    if (painting) road(t.x, t.y);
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
      while (x !== t.x || y !== t.y) { if (Math.abs(t.x - x) >= Math.abs(t.y - y)) x += Math.sign(t.x - x); else y += Math.sign(t.y - y); road(x, y); }
      d.road = `${t.x},${t.y}`;
      return;
    }
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > (e.pointerType === "touch" ? 10 : 5)) d.moved = true;
    if (d.moved) { camera.current.x -= (e.clientX - was.x) / camera.current.zoom; camera.current.y -= (e.clientY - was.y) / camera.current.zoom; }
  };
  const up = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId);
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || d.road || !view || !layout) return;
    const t = tileAt(e), at = spotAt(t);
    if (at && tool.kind === "build" && at.type !== "road") {
      if (at.why) { say(at.why); return; }
      if (apply(buildHolding(state, at.type as HoldingType, at.x, at.y, clock()))) { sound("hammer"); setTool({ kind: "none" }); setMark(null); }
      return;
    }
    if (at && tool.kind === "move") {
      if (at.why) { say(at.why); return; }
      if (apply(moveHolding(state, tool.id, at.x, at.y, clock()))) { sound("place"); setTool({ kind: "none" }); }
      return;
    }
    setSure(null);
    setLedger(false);
    // A roof covers the ground behind it: what is tapped is the house that is seen there, else the tile itself.
    const idAt = (x: number, y: number) => (x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE ? layout.occupancy[y * MAP_SIZE + x] : 0);
    const houseAt = (id: number) => id > 0 && view.buildings.some((o) => o.id === id && o.type !== "road");
    const here = idAt(t.x, t.y), front = idAt(t.x + 1, t.y + 1);
    setPicked((houseAt(here) ? here : houseAt(front) ? front : here) || null);
  };

  if (!c) return null;
  if (!view || !c.town || !site) return <SitePicker name={c.name} onClose={onClose} onPick={(k) => { if (apply(chooseSite(state, k, clock()))) sound("fanfare"); }} />;

  const sum = holdingSum(state), next = holdingNext(state, analysis.townhallLevel), b: Building | undefined = picked === null ? undefined : c.town.buildings.find((x) => x.id === picked), load = colonyLoad(state, c, analysis.horses), staffed = holdingStaffed(c, sum);
  const take = (type: HoldingType | "road") => { setPicked(null); setLedger(false); setMark(null); setTool(tool.kind === "build" && tool.type === type ? { kind: "none" } : { kind: "build", type }); };
  /** The steward's advice, done or shown. */
  const follow = () => {
    if (!next) return;
    if (next.do === "lane") { if (apply(joinHolding(state, next.id, clock()))) sound("place"); }
    else if (next.do === "raise") { if (apply(raiseHolding(state, next.id, clock()))) sound("hammer"); }
    else if (next.do === "supply") { if (apply(supplyColony(state, clock()))) sound("coin"); }
    else if (next.do === "grow") { if (apply(growColony(state, clock()))) sound("fanfare"); }
    else if (next.do === "build") {
      const at = holdingSpot(state, next.type), half = BUILDINGS[next.type].size / 2;
      setPicked(null);
      setLedger(false);
      setTool({ kind: "build", type: next.type });
      if (at) { setMark({ ...at, type: next.type }); const p = centerOn(at.x + half, at.y + half); camera.current.x = p.x; camera.current.y = p.y; }
    }
  };
  const label: Record<string, string> = { lane: "Lay the path", raise: "Raise it", supply: "Send bread", grow: "Build it up", build: "Show me where" };
  const price = next?.do === "raise" ? holdingCost(next.type, (c.town.buildings.find((x) => x.id === next.id)?.level ?? 0) + 1) : next?.do === "build" ? holdingCost(next.type, 1) : next?.do === "grow" ? COLONY_TIERS[c.tier + 1].cost : null;
  const works = c.town.buildings.filter((x) => x.construction).sort((x, y) => x.construction!.endsAt - y.construction!.endsAt)[0];

  return (
    <div className="absolute inset-0 z-20 bg-slate-950">
      <canvas ref={canvas} className="h-full w-full touch-none select-none" onPointerDown={down} onPointerMove={go} onPointerUp={up} onPointerCancel={(e) => { fingers.current.delete(e.pointerId); drag.current = null; }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") setHover(null); }} onWheel={(e) => zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015))} onContextMenu={(e) => e.preventDefault()} />

      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
        <button onClick={() => { setPicked(null); setTool({ kind: "none" }); setLedger(!ledger); }} aria-expanded={ledger} className={`${CARD} min-w-0 px-3 py-1.5 text-left`}>
          <b className="block truncate text-sm text-amber-100">{c.name} <span className="font-normal text-stone-300">· {COLONY_TIERS[c.tier].name}</span></b>
          <span className="block text-xs tabular-nums text-stone-200">👥 {c.folk}/{colonyCap(state, c)} · 🏠 {sum.used}/{sum.room} · 🛒 {fmtTime((c.next - now) / 1000)} <span className="text-amber-200">{ledger ? "▴" : "▾"}</span></span>
        </button>
        <button onClick={onClose} className="pointer-events-auto h-10 shrink-0 rounded-xl bg-amber-400 px-4 text-sm font-semibold text-slate-950 shadow-2xl hover:bg-amber-300">Go home</button>
      </div>

      {ledger && (
        <div className={`${CARD} absolute left-2 top-16 max-h-[70%] w-[min(20rem,calc(100%-1rem))] overflow-y-auto p-3 sm:left-4 sm:top-20`}>
          {staffed < 1 && <p className="rounded-lg bg-amber-400/15 p-2 text-xs text-amber-100">The buildings want {sum.hands} workers and {Math.floor(c.folk * 0.6)} can come, so they run at {Math.round(staffed * 100)}%. More people live here with more cottages and more bread.</p>}
          <ColonyCard state={state} analysis={analysis} now={now} onOrder={onColony} />
        </div>
      )}

      {b && (
        <div className={`${CARD} absolute inset-x-2 bottom-2 max-h-[60%] overflow-y-auto p-3 sm:inset-x-auto sm:right-4 sm:top-20 sm:bottom-auto sm:w-80`}>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-xl text-amber-100">{b.id === 1 ? "Meeting house" : BUILDINGS[b.type].name}</h3>
            <button onClick={() => setPicked(null)} aria-label="Close" className="h-8 w-8 rounded-lg text-stone-300 hover:bg-white/10">✕</button>
          </div>
          {b.id === 1 ? (
            <>
              <p className="text-xs text-stone-300">The middle of {c.name}. Every building needs a path that leads here.</p>
              <Line label="Next load"><Goods bag={load} /></Line>
              <button onClick={() => { setPicked(null); setLedger(true); }} className={DO}>Bread, trade and taxes</button>
            </>
          ) : isHolding(b.type) ? (() => {
            const type = b.type, fit = holdingFit(state, type, b.x, b.y, b.id), why = raiseBlocker(c, b), cost = holdingCost(type, Math.min(HOLDING_TOP, b.level + 1)), cut = !layout?.reports.get(b.id)?.connected;
            return (
              <>
                <p className="text-xs text-stone-300">{BUILDINGS[type].blurb}</p>
                {b.construction ? <Line label={b.level ? "Raising" : "Building"}><b className="tabular-nums">{fmtTime((b.construction.endsAt - now) / 1000)}</b> left</Line> : <Line label="Level">{b.level} of {HOLDING_TOP}</Line>}
                {cut && <><p className="mt-2 rounded-lg bg-rose-500/20 p-2 text-xs text-rose-100">No path leads to it, so it does nothing.</p><button onClick={() => { if (apply(joinHolding(state, b.id, clock()))) sound("place"); }} className={DO}>Lay the path</button></>}
                <Does type={type} level={Math.max(1, b.level)} fit={fit} />
                {fit !== 1 && <Line label="Spot"><span className={fit > 1 ? "text-emerald-200" : "text-amber-200"}>{fit > 1 ? "+" : "−"}{Math.abs(Math.round((fit - 1) * 100))}% from where it stands</span></Line>}
                {b.level >= 1 && b.level < HOLDING_TOP && !b.construction && (
                  <div className="mt-2 border-t border-white/10 pt-1">
                    <Line label={`Level ${b.level + 1}`}><Cost cost={cost} have={state.resources} size={18} /></Line>
                    <button disabled={!!why || !canAfford(state.resources, cost)} onClick={() => { if (apply(raiseHolding(state, b.id, clock()))) sound("hammer"); }} className={DO}>{why ?? (canAfford(state.resources, cost) ? `Raise it · ${fmtTime(holdingMs(type, b.level + 1) / 1000)}` : "Not enough resources")}</button>
                  </div>
                )}
                <div className="mt-2 flex gap-2">
                  <button onClick={() => { setTool({ kind: "move", id: b.id }); setPicked(null); }} className={GREY}>Move</button>
                  <button onClick={() => { if (sure !== b.id) { setSure(b.id); return; } if (apply(clearHolding(state, b.id, clock()))) { setPicked(null); setSure(null); } }} className={GREY}>{sure === b.id ? "Really? Half comes back" : "Take down"}</button>
                </div>
              </>
            );
          })() : (
            <><p className="text-xs text-stone-300">A path to the meeting house.</p><button onClick={() => { if (apply(clearHolding(state, b.id, clock()))) setPicked(null); }} className={`${GREY} mt-2`}>Take it up</button></>
          )}
        </div>
      )}

      {!(b && phone) && (
        <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-col items-center gap-2 sm:bottom-4">
          {held ? (
            <div className={`${CARD} w-full max-w-xl px-3 py-2`}>
              <div className="flex items-center gap-2">
                <b className="truncate text-sm text-amber-100">{tool.kind === "move" ? "Move the " : ""}{held === "road" ? "Path" : BUILDINGS[held].name}</b>
                {tool.kind === "build" && <Cost cost={held === "road" ? BUILDINGS.road.cost : holdingCost(held as HoldingType, 1)} have={state.resources} size={18} />}
                <button onClick={() => { setTool({ kind: "none" }); setMark(null); }} className={`${GREY} ml-auto shrink-0`}>{held === "road" ? "Done" : "Cancel"}</button>
              </div>
              {held === "road" ? <p className="text-xs text-stone-300">Drag across the ground to lay it.</p> : (
                <>
                  <p className="text-xs text-stone-300">{BUILDINGS[held].blurb}</p>
                  {tool.kind === "build" && !phone && <Does type={held as HoldingType} level={1} fit={ghost?.valid ? holdingFit(state, held as HoldingType, ghost.x, ghost.y) : 1} />}
                  {HOLDINGS[held as HoldingType].best && <Line label="Best">{HOLDINGS[held as HoldingType].best}{ghost?.valid && holdingFit(state, held as HoldingType, ghost.x, ghost.y, tool.kind === "move" ? tool.id : 0) !== 1 ? <b className="text-emerald-200"> · here {Math.round(holdingFit(state, held as HoldingType, ghost.x, ghost.y, tool.kind === "move" ? tool.id : 0) * 100)}%</b> : null}</Line>}
                  {ghost?.why && <p className="mt-1 text-xs text-rose-200">{ghost.why}</p>}
                </>
              )}
            </div>
          ) : next && (
            <div className={`${CARD} flex w-full max-w-xl items-center gap-3 px-3 py-2`}>
              <span className="min-w-0 flex-1 text-xs sm:text-sm">{next.do === "wait" && works ? <>The builders are on the {BUILDINGS[works.type].name.toLowerCase()}: <b className="tabular-nums">{fmtTime((works.construction!.endsAt - now) / 1000)}</b> left.</> : next.text}{price && <span className="mt-1 block"><Cost cost={price} have={state.resources} size={16} /></span>}</span>
              {label[next.do] && <button onClick={follow} disabled={next.do !== "build" && !!price && !canAfford(state.resources, price)} className="shrink-0 rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:bg-white/10 disabled:text-stone-400">{label[next.do]}</button>}
            </div>
          )}
          {!(held && phone) && <nav className={`${CARD} no-scrollbar flex max-w-full gap-1.5 overflow-x-auto p-1.5 sm:gap-2 sm:p-2`} aria-label="Build">
            {(["road", ...holdingTypes(site)] as (HoldingType | "road")[]).map((t) => {
              const n = c.town!.buildings.filter((x) => x.type === t).length, d = t === "road" ? null : HOLDINGS[t], full = !!d && ((d.limit !== undefined && n >= d.limit) || sum.used >= sum.room), on = tool.kind === "build" && tool.type === t;
              return (
                <button key={t} disabled={full} onClick={() => take(t)} aria-pressed={on} title={BUILDINGS[t].blurb}
                  className={`flex h-[5.4rem] w-[5.6rem] shrink-0 flex-col items-center rounded-xl border px-1 pb-1 text-center sm:h-[6.4rem] sm:w-28 ${on ? "border-amber-300 bg-amber-300/15" : "border-white/5 bg-white/5 hover:bg-white/10"} disabled:opacity-40`}>
                  <BuildingThumb type={t} w={phone ? 70 : 96} h={phone ? 40 : 56} />
                  <span className="w-full truncate text-[11px] font-semibold text-stone-100 sm:text-xs">{t === "road" ? "Path" : BUILDINGS[t].name}</span>
                  <span className="flex w-full justify-center truncate text-[10px] text-stone-300 sm:text-[11px]">{full ? (d!.limit !== undefined && n >= d!.limit ? "All built" : "No room") : <Cost cost={t === "road" ? BUILDINGS.road.cost : { coins: d!.cost.coins }} have={state.resources} size={13} />}</span>
                </button>
              );
            })}
          </nav>}
        </div>
      )}
    </div>
  );
}
