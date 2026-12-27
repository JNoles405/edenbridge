"use client";

// Treasure maps (game/treasure.ts): the pieces, the map being followed with its
// picture or its words, and the case of what was dug up. The picture is the
// town itself, drawn by the game and browned like old paper.

import { useEffect, useRef } from "react";
import {
  BOOSTS, MAP_KINDS, PIECES, TREASURES, TREASURE_COINS, TREASURE_IDS, TREASURE_MOOD, analyze, canJoin, mapClue, treasureOf,
  type Dug, type GameState, type TerrainMap, type TreasureMap,
} from "@/game";
import { P, type Ctx } from "@/render/draw";
import { drawFrame } from "@/render/renderer";
import { boostPic } from "./boosts";
import { Mark } from "./glyph";
import { ResIcon } from "./goods";
import { Sheet } from "./scenarios";
import { SpriteThumb } from "./thumb";
import { PANEL, fmt } from "./ui";
import { DO } from "./ventures";

const W = 340, H = 230, ZOOM = 1.15;
/** The torn edge of the paper. */
const EDGE = "polygon(1% 4%,9% 1%,18% 3%,31% 0%,44% 2%,58% 0%,71% 3%,84% 1%,97% 3%,99% 14%,97% 29%,100% 43%,98% 58%,99% 74%,97% 88%,99% 97%,86% 99%,72% 97%,59% 100%,43% 98%,29% 100%,15% 97%,3% 99%,1% 84%,3% 69%,0% 53%,2% 38%,0% 22%)";

/** What people, carts, time of day and season change is left out: only what stands there. */
function Picture({ state, terrain, map }: { state: GameState; terrain: TerrainMap; map: TreasureMap }) {
  const ref = useRef<HTMLCanvasElement>(null), latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  useEffect(() => {
    const paint = () => {
      const c = ref.current, ctx = c?.getContext("2d") as Ctx | null | undefined;
      if (!c || !ctx) return;
      const w = window as { edenPhase?: number }, was = w.edenPhase, [x, y] = P(map.px + 0.5, map.py + 0.5), dpr = c.width / W;
      // The holes already dug, and what lies about, are not on an old map.
      const town: GameState = { ...latest.current, treasure: undefined, finds: undefined };
      w.edenPhase = 0.35;
      drawFrame(ctx, { state: town, analysis: analyze(town, terrain), terrain, now: town.time, camera: { x, y, zoom: ZOOM }, hover: null, ghost: null, selectedId: null, movingId: null, photo: { season: "summer" }, villagers: false, weatherFx: false, still: true });
      if (was === undefined) delete w.edenPhase; else w.edenPhase = was;
      const [mx, my] = P(map.x + 0.5, map.y + 0.5), cx = W / 2 + (mx - x) * ZOOM, cy = H / 2 + (my - y) * ZOOM;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (map.kind === "picture") {
        // The cross, in ink: the one mark somebody made on the paper.
        ctx.lineCap = "round";
        for (const [width, colour] of [[8, "rgba(255,240,205,0.85)"], [4.5, "#a3201c"]] as const) {
          ctx.lineWidth = width;
          ctx.strokeStyle = colour;
          ctx.beginPath();
          ctx.moveTo(cx - 13, cy - 8); ctx.lineTo(cx + 13, cy + 8);
          ctx.moveTo(cx + 13, cy - 8); ctx.lineTo(cx - 13, cy + 8);
          ctx.stroke();
        }
      }
      ctx.restore();
    };
    const again = [0, 700, 2500].map((ms) => setTimeout(paint, ms));
    return () => again.forEach(clearTimeout);
  }, [terrain, map.n, map.x, map.y, map.px, map.py, map.kind]);
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return (
    <div className="mt-3 p-1.5" style={{ background: "#dcc389", clipPath: EDGE }}>
      <canvas ref={ref} width={W * dpr} height={H * dpr} role="img" aria-label="An old picture of a corner of your town" className="block w-full" style={{ aspectRatio: `${W} / ${H}`, filter: "sepia(0.75) saturate(0.85) contrast(0.95) brightness(1.08)" }} />
    </div>
  );
}

/** The three places for the pieces of the next map. */
function Pieces({ n }: { n: number }) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      {Array.from({ length: PIECES }, (_, i) => (
        <span key={i} className={`grid h-16 place-items-center rounded-xl tile ${i < n ? "" : "opacity-30"}`}>{i < n ? <SpriteThumb id="map_piece" w={62} h={46} /> : <span className="text-xs text-stone-400">Missing</span>}</span>
      ))}
    </div>
  );
}

export function TreasurePanel({ state, terrain, onJoin, onDig, onStart, onClose }: {
  state: GameState; terrain: TerrainMap; onJoin: () => void; onDig: () => void; onStart: (id: number) => void; onClose: () => void;
}) {
  const t = treasureOf(state), m = t.map, clue = m && mapClue(state, m), th = analyze(state, terrain).townhallLevel, last = m?.holes.at(-1);
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div><h2 className="font-display text-2xl text-amber-200">Treasure maps</h2><p className="text-xs text-stone-400">{m ? MAP_KINDS[m.kind].name : `${t.pieces} of ${PIECES} pieces`}{m && t.pieces > 0 ? ` · ${t.pieces} ${t.pieces === 1 ? "piece" : "pieces"} spare` : ""}</p></div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      {m && clue ? (
        <>
          <p className="mt-2 text-sm text-stone-300">{MAP_KINDS[m.kind].how}</p>
          {(m.kind === "picture" || m.kind === "torn") && <Picture state={state} terrain={terrain} map={m} />}
          {clue.lines.length > 0 && <ol className="mt-3 space-y-1.5 rounded-xl p-3 text-sm text-[#4a2f16]" style={{ background: "#e6d09b" }}>{clue.lines.map((l) => <li key={l}>{l}</li>)}</ol>}
          {clue.start !== undefined && <button onClick={() => onStart(clue.start!)} className="mt-2 min-h-10 w-full rounded-xl btn-plain text-sm">Show where to start</button>}
          <button onClick={onDig} className={DO}>Pick a spot to dig</button>
          <p className="mt-2 text-xs text-stone-400">{last ? `The last hole was ${Math.round(Math.hypot(m.x - last[0], m.y - last[1]))} tiles from the treasure. ` : ""}A wrong hole costs {TREASURE_COINS.hole * th} coins and tells you how far off it was. It is on your own land, on open grass.</p>
        </>
      ) : (
        <>
          <Pieces n={t.pieces} />
          {canJoin(state) ? <button onClick={onJoin} className={DO}>Join the pieces</button>
            : <p className="mt-3 text-sm text-stone-300">Three torn pieces make a map to something buried in your town.</p>}
          <h3 className="mb-1 mt-3 text-xs sect">Where pieces turn up</h3>
          <ul className="space-y-1 text-sm text-stone-300">
            <li>The long trek always brings one, the scouts one time in two. <span className="text-stone-400">Notices, Expeditions</span></li>
            <li>The old mine: come home from the second floor or deeper.</li>
            <li>Cast a line: a good catch, often enough.</li>
          </ul>
        </>
      )}
      <h3 className="mb-1 mt-4 text-xs sect">Dug up: {t.found.length} of {TREASURE_IDS.length}</h3>
      <div className="grid grid-cols-4 gap-1.5">
        {TREASURE_IDS.map((id) => {
          const own = t.found.includes(id);
          return <span key={id} title={own ? `${TREASURES[id].name}. ${TREASURES[id].text}` : "Not found yet"} className="grid h-16 place-items-center rounded-xl tile"><span className={own ? "" : "opacity-25 brightness-0 invert"}><SpriteThumb id={`treasure_${id}`} w={52} h={48} /></span></span>;
        })}
      </div>
      <p className="mt-1.5 text-xs text-stone-400">{t.found.length >= TREASURE_IDS.length ? `All eight are in the case: +${TREASURE_MOOD} mood for good.` : `All eight give +${TREASURE_MOOD} mood for good.`}</p>
    </aside>
  );
}

export function TreasureCard({ state, onOpen, onJoin }: { state: GameState; onOpen: () => void; onJoin: () => void }) {
  const m = treasureOf(state).map;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🧩" /> {m ? MAP_KINDS[m.kind].name : "Three pieces of a map"}</div>
      <p className="mt-1 text-xs text-stone-300">{m ? "Something is buried in your town. Follow the map and dig." : "They fit together, and they show a place you know."}</p>
      <button onClick={m ? onOpen : onJoin} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{m ? "Look at the map" : "Join the pieces"}</button>
    </div>
  );
}

/** Up it comes. */
export function TreasureFound({ dug, onClose }: { dug: Dug; onClose: () => void }) {
  const x = TREASURES[dug.found!];
  return (
    <Sheet label="Treasure" onClose={onClose}>
      <div className="text-center">
        <p className="text-sm text-stone-300">{dug.fresh ? "The spade hit something." : "Another one, almost the same."}</p>
        <div className="my-3 grid place-items-center"><SpriteThumb id={`treasure_${dug.found}`} w={170} h={150} /></div>
        <h2 className="font-display text-2xl text-amber-200">{x.name}</h2>
        <p className="mt-1 text-sm text-stone-300">{x.text}</p>
        <p className="mt-3 flex items-center justify-center gap-4 text-sm font-semibold text-stone-100"><span className="inline-flex items-center gap-1"><ResIcon r="coins" size={22} />+{fmt(dug.coins)}</span>{dug.boost && <span className="inline-flex items-center gap-1"><SpriteThumb id={boostPic(dug.boost)} w={22} h={28} />{BOOSTS[dug.boost].name}</span>}</p>
        <button onClick={onClose} className={DO}>Put it in the case</button>
      </div>
    </Sheet>
  );
}
