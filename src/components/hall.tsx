"use client";

// The Great Hall: look round it, furnish it, and show the season's guest in.
// Drag a piece to move it; tap one to turn it or put it away. A visitor to
// another town sees the same room and can only look.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  HALL_CELLS, HALL_MOOD, HALL_MOST, HALL_TOWNHALL, HALL_TROPHIES, HOPES, FURNITURE, FURNITURE_IDS, TASTES, canAfford, firstPlace, guestPay, hallGuest, hallMood, hallOf, hasTrophy, insideOf, misfit, nameOfPiece, hallShow, spanOf, spare, tasteOf, whereOf,
  type Analysis, type GameState, type HallPiece, type PieceId,
} from "@/game";
import { bayUnder, cellUnder, drawHall, guests, hitHall, type Guest } from "@/render/hall";
import { ROOM_H, ROOM_W } from "@/render/inside";
import { SpritePic } from "./board";
import { Mark } from "./glyph";
import { Cost } from "./ui";

const NOBODY: Guest[] = [];
const picOf = (id: HallPiece["id"]) => (id.startsWith("t_") ? `trophy_${id.slice(2)}` : `hall_${id}_a`);
const SHELL = "pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-2 backdrop-blur-sm sm:p-3";

/** The room itself. With `onOut` it can be rearranged. */
function Room({ out, cast, picked, onPick, onOut }: { out: HallPiece[]; cast: Guest[]; picked: number | null; onPick?: (i: number | null) => void; onOut?: (out: HallPiece[]) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), [ready, setReady] = useState(false);
  const drag = useRef<{ i: number; from: [number, number]; off: [number, number]; ghost: { piece: HallPiece; fits: boolean } | null } | null>(null);
  const scene = useRef({ out, cast, picked, edit: !!onOut });
  useEffect(() => { scene.current = { out, cast, picked, edit: !!onOut }; });
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, last = 0, shown = false;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      if (t - last < 33) return;
      last = t;
      const k = (c.clientWidth * (window.devicePixelRatio || 1)) / ROOM_W, w = Math.round(ROOM_W * k), h = Math.round(ROOM_H * k), s = scene.current, d = drag.current;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, ROOM_W, ROOM_H);
      if (drawHall(ctx, { out: s.out, cast: s.cast, held: d?.ghost ? d.i : s.picked, ghost: d?.ghost, grid: !!d?.ghost }, still ? 0 : t, Date.now()) && !shown) { shown = true; setReady(true); }
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);
  const point = (e: React.PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(), k = ROOM_W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  const down = (e: React.PointerEvent) => {
    if (!onOut) return;
    const p = point(e), i = hitHall(out, ...p);
    if (i < 0) return onPick?.(null);
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const [c, r] = cellUnder(...p);
    // A tall piece is taken by its head as well: its foot follows from where it stands.
    drag.current = { i, from: p, off: whereOf(out[i].id) === "wall" ? [0, 0] : [c - out[i].at[0], r - out[i].at[1]], ghost: null };
    onPick?.(i);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !out[d.i]) return;
    const p = point(e), was = out[d.i];
    if (!d.ghost && Math.hypot(p[0] - d.from[0], p[1] - d.from[1]) < 8) return;
    let at: [number, number];
    if (whereOf(was.id) === "wall") at = bayUnder(...p);
    else {
      const [c, r] = cellUnder(...p), [w, h] = spanOf(was), hold = (v: number, most: number) => Math.max(0, Math.min(most, Math.round(v)));
      at = [hold(c - d.off[0], HALL_CELLS - w), hold(r - d.off[1], HALL_CELLS - h)];
    }
    const piece = { ...was, at };
    d.ghost = { piece, fits: !misfit(piece, out.filter((_, j) => j !== d.i)) };
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.ghost?.fits) onOut?.(out.map((q, j) => (j === d.i ? d.ghost!.piece : q)));
  };
  return (
    <div className="relative">
      <canvas ref={ref} role="img" aria-label="The Great Hall" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}
        className={`mx-auto block w-full select-none ${onOut ? "cursor-grab touch-none active:cursor-grabbing" : ""}`} style={{ aspectRatio: `${ROOM_W} / ${ROOM_H}`, maxWidth: `calc(50dvh * ${ROOM_W / ROOM_H})` }} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-stone-400">Opening the doors…</p>}
    </div>
  );
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
}

function Head({ title, note, onClose }: { title: string; note?: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 px-4 py-2">
      <div className="min-w-0"><h2 className="truncate font-display text-xl leading-tight text-amber-100">{title}</h2>{note && <p className="text-xs text-stone-300">{note}</p>}</div>
      <button onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 rounded-lg text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
    </div>
  );
}

/** Another town's hall, to look at. */
export function HallVisit({ name, out, onClose }: { name: string; out: HallPiece[]; onClose: () => void }) {
  useEscape(onClose);
  return (
    <div role="dialog" aria-modal="true" aria-label={`The Great Hall of ${name}`} className={SHELL} onClick={onClose}>
      <div className="w-full max-w-2xl frame pb-4 text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <Head title="The Great Hall" note={`${name}, ${new Set(out.map((p) => p.id)).size} different things on show`} onClose={onClose} />
        <div className="px-2"><Room out={out} cast={NOBODY} picked={null} /></div>
      </div>
    </div>
  );
}

export function HallView({ state, analysis, now, onBuy, onArrange, onRound, onClose }: {
  state: GameState; analysis: Analysis; now: number; onBuy: (id: PieceId) => void; onArrange: (out: HallPiece[]) => boolean; onRound: () => void; onClose: () => void;
}) {
  const h = hallOf(state), th = analysis.townhallLevel, [at, setPicked] = useState<number | null>(null), [tab, setTab] = useState<"have" | "buy">("buy");
  const picked = at !== null && h.out[at] ? at : null, piece = picked === null ? null : h.out[picked];
  useEscape(onClose);
  // People keep their places while you look, and step aside only for furniture.
  const [people] = useState(() => { const b = state.buildings.find((x) => x.type === "townhall"); return b ? insideOf(state, analysis, b, now) : []; });
  const cast = useMemo(() => guests(h.out, people), [h.out, people]);
  const guest = state.challenge ? null : hallGuest(state, th, now), pay = guest && guestPay(h, guest, th), likes = guest ? tasteOf(h, guest.taste) : 0;
  const change = useCallback((out: HallPiece[]) => { onArrange(out); }, [onArrange]);
  const others = h.out.filter((_, j) => j !== picked);
  /** Turned where it stands, or in the nearest place where it fits turned. */
  const turned = useMemo(() => {
    if (!piece || whereOf(piece.id) === "wall") return null;
    const { turn, ...rest } = piece, base: HallPiece = turn ? rest : { ...rest, turn: true };
    let best: HallPiece | null = null, d = Infinity;
    for (let i = 0; i < HALL_CELLS; i++) for (let j = 0; j < HALL_CELLS; j++) {
      const p = { ...base, at: [i, j] as [number, number] }, q = Math.hypot(i - piece.at[0], j - piece.at[1]);
      if (q < d && !misfit(p, h.out.filter((o) => o !== piece))) { best = p; d = q; }
    }
    return best;
  }, [piece, h.out]);
  const stored: { id: HallPiece["id"]; n: number }[] = [
    ...FURNITURE_IDS.map((id) => ({ id, n: spare(h, id) })).filter((x) => x.n > 0),
    ...HALL_TROPHIES.filter((t) => hasTrophy(state, t) && !h.out.some((p) => p.id === `t_${t}`)).map((t) => ({ id: `t_${t}` as const, n: 1 })),
  ];
  const hopes = (id: HallPiece["id"]) => !!guest && (id.startsWith("t_") ? guest.taste === "grand" : (FURNITURE[id as PieceId].taste as string[]).includes(guest.taste));
  const open = th >= HALL_TOWNHALL;
  return (
    <div role="dialog" aria-modal="true" aria-label="The Great Hall" className={SHELL} onClick={onClose}>
      <div className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden frame text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <Head title="The Great Hall" note={state.hall ? `${hallShow(h)} different things on show, +${hallMood(state)} mood (up to +${HALL_MOOD})` : "The more there is to see, the prouder the town"} onClose={onClose} />
        <div className="px-2"><Room out={h.out} cast={cast} picked={picked} onPick={setPicked} onOut={open ? change : undefined} /></div>
        <div className="flex min-h-11 flex-wrap items-center justify-center gap-2 px-3 pb-1 text-sm" aria-live="polite">
          {piece ? (
            <>
              <b className="text-amber-100">{nameOfPiece(piece.id)}</b>
              {whereOf(piece.id) !== "wall" && !piece.id.startsWith("t_") && <button disabled={!turned} onClick={() => turned && change(h.out.map((q, j) => (j === picked ? turned : q)))} className="min-h-9 rounded-lg btn-plain px-3 text-xs font-semibold disabled:opacity-40">Turn it</button>}
              <button onClick={() => { change(others); setPicked(null); setTab("have"); }} className="min-h-9 rounded-lg btn-plain px-3 text-xs font-semibold">Put it away</button>
            </>
          ) : <span className="text-xs text-stone-400">{open ? "Drag a piece to move it. Tap it to turn it or put it away." : `The hall can be furnished from Town Hall ${HALL_TOWNHALL}.`}</span>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {guest && pay && (
            <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl tile p-3 text-sm">
              <div className="min-w-0 flex-1 basis-56">
                <p><b className="text-amber-100">{guest.name}</b> <span className="italic">“{guest.hope}”</span></p>
                <p className="mt-0.5 text-xs text-stone-300">Hopes for {TASTES[guest.taste]}: <b className={likes >= HOPES ? "text-emerald-300" : "text-amber-300"}>{Math.min(likes, HOPES)} of {HOPES}</b> <Mark e="💛" />. Leaves at the end of the season.</p>
              </div>
              <button onClick={onRound} className="min-h-9 rounded-lg btn-main px-3 text-xs font-semibold">Show them round · +{pay.coins} coins{pay.glad ? ", +1 reputation" : ""}</button>
            </div>
          )}
          {open && (
            <>
              <div className="mb-2 flex gap-1.5">
                {([["buy", "Order something"], ["have", `Put away (${stored.reduce((n, x) => n + x.n, 0)})`]] as const).map(([id, label]) => (
                  <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)} className={`min-h-9 flex-1 rounded-lg px-3 text-xs font-semibold ${tab === id ? "chosen" : "btn-plain"}`}>{label}</button>
                ))}
              </div>
              {tab === "have" ? (stored.length ? (
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  {stored.map(({ id, n }) => {
                    const spot = h.out.length < HALL_MOST ? firstPlace(h, id) : null;
                    return (
                      <button key={id} disabled={!spot} onClick={() => { if (spot && onArrange([...h.out, spot])) setPicked(h.out.length); }} className="flex flex-col items-center rounded-xl tile p-2 text-center text-xs hover:bg-veil/10 disabled:opacity-50">
                        <SpritePic name={picOf(id)} size={52} /><span className="mt-1 leading-tight">{nameOfPiece(id)}{n > 1 ? ` ×${n}` : ""}{hopes(id) && <> <Mark e="💛" /></>}</span><span className="text-stone-400">{spot ? "Set it out" : "No room"}</span>
                      </button>
                    );
                  })}
                </div>
              ) : <p className="py-3 text-center text-xs text-stone-400">Nothing is put away. Trophies the town wins can stand here too.</p>) : (
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {FURNITURE_IDS.map((id) => {
                    const can = canAfford(state.resources, FURNITURE[id].cost), has = h.own[id] ?? 0;
                    return (
                      <button key={id} disabled={!can || has >= 8} onClick={() => { const was = h.out.length; onBuy(id); setPicked(was); }} className="flex flex-col items-center rounded-xl tile p-2 text-center text-xs hover:bg-veil/10 disabled:opacity-60">
                        <SpritePic name={`hall_${id}_a`} size={52} /><span className="mt-1 font-semibold leading-tight">{FURNITURE[id].name}{has ? <span className="font-normal text-stone-400"> ({has})</span> : ""}{hopes(id) && <> <Mark e="💛" /></>}</span>
                        <span className="mt-1"><Cost cost={FURNITURE[id].cost} have={state.resources} size={14} /></span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function HallCard({ state, analysis, now, onOpen }: { state: GameState; analysis: Analysis; now: number; onOpen: () => void }) {
  const g = hallGuest(state, analysis.townhallLevel, now);
  if (!g) return null;
  const n = tasteOf(hallOf(state), g.taste);
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🕯️" /> {g.name} is at the door</div>
      <p className="mt-1 text-xs italic text-stone-300">“{g.hope}”</p>
      <p className="mt-1 text-xs text-stone-300">{n >= HOPES ? "The Great Hall has just what they hope for." : `They hope for ${TASTES[g.taste]}: ${n} of ${HOPES} in the Great Hall so far.`}</p>
      <button onClick={onOpen} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">Open the Great Hall</button>
    </div>
  );
}
