// Frame orchestration. Layers, back to front:
// sky -> ground (cached) -> animated water -> season wash (snow) -> roads +
// highlights -> depth-sorted objects -> particles -> cloud shadows -> season
// grade -> night tint + lights -> fireflies -> cloud bodies -> birds -> output
// popups -> falling snow/leaves/petals -> vignette -> intro reveal.

import { isMidwinter } from "../game/midwinter";
import { drawFireworks, lifeDraws } from "./life";
import { clockGoing, hoursAt, nextOrnament, inQuarterDress, groundOf, plansOf, isWork, pavedOf, waterworks, festivalOn, isWay, stockOf, watchReach, ballistaSpots, wheelSide, wetPlots, weatherAt, PLOT, PLOTS, buyablePlots, landOf, plotXY, seenPlots, scoutable, siteMarks, SITES, campsAt, BUILDINGS, MAP_SIZE, seasonAt, wellBonus, leveeBonus, SMOKE, SMOKE_RADIUS, VISITOR_META, type Analysis, type Building, type BuildingType, type GameState, type Season, type TerrainMap, type Who } from "@/game";
import { drawSprite, loadSprites } from "./sprites";
import { beginFrame, endFrame } from "./ready";
import { drawBirds, drawFireflies } from "./wings";
import { drawCharacter, isFelled, loadCharacters, treeFx, updateWorkers, workerDraws } from "./people";
import { cartAt, cartRoutes, drawCart } from "./carts";
import { drawShip, shipAt } from "./ships";
import { drawSaying, drawFollowed } from "./folk";
import { drawThoughts, noThoughts } from "./wishers";
import { drawBarges, drawBridges, drawPacket, packetAt } from "./river";
import { drawHorse, heroDraws, riderDraws } from "./horses";
import { drawBuilding, drawCamp, drawGate, drawReeds, drawLamp, drawRoads, drawPaving, drawStreetLamp, emojiBubble, fireFx, hasLamp, progressBar, scaffolding, strikeSign, warnBadge, type Light } from "./buildings";
import { critterDraws, petsAbout } from "./critters";
import { petDraws } from "./pets";
import { yearDraws } from "./year";
import { drawLand } from "./lands";
import { balloonDraws, type Ride } from "./balloon";
import { herdDraws, penCount } from "./herd";
import { drawErrand, findDraws, holeDraws, lostDraws, parkDraws } from "./ages";
import { cropLook } from "./fields";
import { badgeOn, badgeSpot, siteRadius, siteSpot } from "./badges";
import { patrolDraws } from "./patrol";
import { bandDraws } from "./band";
import { stageDraws } from "./stage";
import { weddingDraws } from "./wedding";
import { campSpot, siegeDraws } from "./siege";
import { drillDraws } from "./drill";
import { festivalDraws, festivalSpots } from "./festival";
import { errandDraws, updateErrands } from "./errands";
import { fairSpots, guestFairDraws } from "./guestfair";
import { lanternDraws, lanternSpots } from "./lantern";
import { markQuarters, quarterDraws } from "./quarters";
import { daylight, multiplyColor } from "./daylight";
import { loadFx } from "./fx";
import { drawWeather, fogAt, wetness } from "./weather";
import { drawSeasonFall, drawSeasonGround, seasonGrade, scene, setScene } from "./seasonArt";
import { P, TH, TW, hash, poly, tileDiamond, type Ctx } from "./draw";
import {
  completionBurst, drawCloudBodies, drawCloudShadows, drawParticles, drawPopups,
  bush, drawWalker, stump, dustBurst, rock, spawnPopups, dropPopups, tree, treeShadow, updateWalkers, walkerPos, walkers,
} from "./effects";
import { skaterDraws } from "./winter";
import { ORIGIN_X, PAD_TOP, drawIce, drawWater, groundCanvas } from "./terrainArt";
import { drawPlotShade } from "./plotShade";

export { TW, TH };

export interface Camera { x: number; y: number; zoom: number }

export interface Ghost { type: BuildingType; x: number; y: number; valid: boolean; /** A plan, not a building: shown in blue. */ plan?: boolean }

export interface FrameInput {
  state: GameState;
  analysis: Analysis;
  terrain: TerrainMap;
  now: number;
  camera: Camera;
  hover: { x: number; y: number } | null;
  ghost: Ghost | null;
  /** The box being dragged round a street to copy (tiles, both ends in). */
  /** Town districts outlined, while they are being laid out. */
  marked?: boolean;
  box?: { x0: number; y0: number; x1: number; y1: number } | null;
  /** A street design under the pointer: its pieces, and whether each would fit. */
  stamp?: { type: BuildingType; x: number; y: number; ok: boolean }[] | null;
  selectedId: number | null;
  movingId: number | null;
  /** Show which plots can be bought, with the price. */
  landMode?: { price: string; drain: string } | null;
  /** Explore mode: plots that can be scouted glow blue. */
  exploreMode?: boolean;
  /** Display settings (default on). */
  weatherFx?: boolean;
  /** Blue/orange in place of green/red, and a cross on bad spots. */
  colourBlind?: boolean;
  villagers?: boolean;
  /** The person being looked at (folk.ts). */
  person?: Who | null;
  /** Along with somebody in the street (walk.ts): no marks over the town. */
  walking?: boolean;
  /** Something said in the street, and by whom, while the mayor walks there. */
  saying?: { who: Who; text: string } | null;
  /** The second settlement (holding.ts): the land round it is only dimmed, not lost in fog. */
  settlers?: boolean;
  /** Photo mode: no marks over the town, and the season to show it in (null: as it is). */
  photo?: { season: Season | null } | null;
  /** One picture on a canvas of its own (capsule.tsx): it leaves the live town's memory of pops, dust and time alone. */
  still?: boolean;
  /** A ride in the balloon: no marks, and what is hidden in the town (balloon.ts). */
  ride?: Ride | null;
  /** The steward's suggested spot for "Show me" (guide.ts), drawn as a pulsing outline. */
  suggest?: { x: number; y: number; size: number; /** Lines this many tiles out, to count by: the start of a treasure map. */ grid?: number } | null;
}

export function screenToTile(cam: Camera, w: number, h: number, sx: number, sy: number) {
  const wx = (sx - w / 2) / cam.zoom + cam.x;
  const wy = (sy - h / 2) / cam.zoom + cam.y;
  const a = wx / (TW / 2), b = wy / (TH / 2);
  return { x: Math.floor((a + b) / 2), y: Math.floor((b - a) / 2) };
}

export function centerOn(x: number, y: number) {
  const [px, py] = P(x, y);
  return { x: px, y: py };
}

// --------------------------------------------------------- per-frame memory

let lastT = 0;
let seenSeed = -1;
/** Last seen level per building, to detect placements and completions. */
const prevLevels = new Map<number, number>();
/** When each building last "popped" (placed or levelled up). */
const popAt = new Map<number, number>();
let forestTiles: [number, number][] = [];

function trackChanges(state: GameState, t: number) {
  const first = seenSeed !== state.seed;
  if (first) {
    seenSeed = state.seed;
    dropPopups();
    prevLevels.clear();
    forestTiles = [];
  }
  const alive = new Set<number>();
  for (const b of state.buildings) {
    alive.add(b.id);
    const prev = prevLevels.get(b.id);
    if (!first && !isWay(b.type)) {
      const s = BUILDINGS[b.type].size;
      if (prev === undefined) {
        popAt.set(b.id, t);
        dustBurst(b.x + s / 2, b.y + s / 2, 10);
      } else if (b.level > prev) {
        popAt.set(b.id, t);
        completionBurst(b.x + s / 2, b.y + s / 2, s);
      }
    }
    prevLevels.set(b.id, b.level);
  }
  for (const id of prevLevels.keys()) if (!alive.has(id)) prevLevels.delete(id);
}

/** Squash-and-stretch pop: 0.6 -> overshoot 1.08 -> 1 over 450 ms. */
function popScale(t: number, id: number) {
  const at = popAt.get(id);
  if (at === undefined) return 1;
  const f = (t - at) / 450;
  if (f >= 1) {
    popAt.delete(id);
    return 1;
  }
  const c = 1.70158 + 1;
  return 0.6 + 0.4 * (1 + c * Math.pow(f - 1, 3) + 1.70158 * Math.pow(f - 1, 2));
}

// -------------------------------------------------------------------- frame

export function drawFrame(ctx: Ctx, f: FrameInput) {
  beginFrame();
  loadSprites(); // once; a no-op after the first frame
  loadFx();
  loadCharacters();
  const t = performance.now();
  const dt = f.still ? 0 : lastT ? Math.min(100, t - lastT) : 16;
  if (!f.still) lastT = t;
  const { width, height } = ctx.canvas;
  const dpr = window.devicePixelRatio || 1;
  const w = width / dpr, h = height / dpr;
  const cam = f.camera, z = cam.zoom;
  const day = daylight(f.now);
  const glow = day.lights;

  if (!f.still) trackChanges(f.state, t);
  const real = seasonAt(f.state, f.now), posed = f.photo?.season ?? null, season = posed ? { ...real, season: posed } : real;
  drawLand(f.state.island);
  setScene(season.season, posed ? Infinity : f.now - real.startsAt);
  /** Bars, badges and bubbles over the buildings: not in a photo. */
  const marks = !f.photo && !f.ride && !f.walking;

  // Sky.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#2a5470");
  sky.addColorStop(0.6, "#173247");
  sky.addColorStop(1, "#0b1822");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (w / 2 - cam.x * z), dpr * (h / 2 - cam.y * z));
  const view = { x0: cam.x - w / 2 / z, y0: cam.y - h / 2 / z, x1: cam.x + w / 2 / z, y1: cam.y + h / 2 / z };
  const PADV = 140;
  const visible = (px: number, py: number) => px > view.x0 - PADV && px < view.x1 + PADV && py > view.y0 - PADV && py < view.y1 + PADV * 1.6;

  // Ground.
  const g = groundCanvas(f.state.seed, f.terrain);
  ctx.drawImage(g.canvas, -ORIGIN_X, -PAD_TOP, g.canvas.width / g.scale, g.canvas.height / g.scale);
  const ice = scene.season === "winter" ? scene.fade : 0;
  drawWater(ctx, f.state.seed, f.terrain, t, visible, ice >= 1);
  drawSeasonGround(ctx);
  drawIce(ctx, f.state.seed, f.terrain, ice);

  // Land the town does not own lies under a shadow; in land mode, the plots for sale glow.
  const tags: [number, number][] = [];
  {
    const own = new Set(landOf(f.state));
    const sale = f.landMode ? new Set(buyablePlots(f.state)) : null;
    const seen = seenPlots(f.state), scouts = f.exploreMode ? new Set(scoutable(f.state)) : null;
    // Land nobody has scouted lies under a thicker fog (explore.ts). Its edges are soft.
    drawPlotShade(ctx, "fog", "8,12,22", 0.35, (p) => f.settlers || f.still ? (own.has(p) ? 0 : 0.16) : (own.has(p) || sale?.has(p) || scouts?.has(p) ? 0 : seen.has(p) ? 0.34 : 0.62));
    for (let p = 0; p < PLOTS * PLOTS; p++) {
      if (own.has(p)) continue;
      const { px, py } = plotXY(p);
      const forSale = sale?.has(p), toScout = scouts?.has(p);
      if (forSale || toScout) poly(ctx, tileDiamond(px * PLOT, py * PLOT, PLOT), forSale ? "rgba(250,210,90,0.22)" : "rgba(90,170,250,0.32)",
        forSale ? "rgba(255,225,120,0.9)" : "rgba(140,200,255,0.9)", 1.5);
      if (f.state.scouting?.plot === p) poly(ctx, tileDiamond(px * PLOT, py * PLOT, PLOT), "rgba(140,200,255,0.12)", "rgba(140,200,255,0.9)", 2);
      if (forSale && f.landMode) tags.push(P(px * PLOT + PLOT / 2, py * PLOT + PLOT / 2));
    }
  }

  // Marsh not yet drained: muddy ground with puddles and reeds (marsh.ts). Drawn under the fog, so unseen marsh stays hidden.
  const drainTags: [number, number][] = [];
  {
    const own = new Set(landOf(f.state));
    const marsh = new Set(f.settlers || f.still ? [] : wetPlots(f.state));
    if (marsh.size) drawPlotShade(ctx, "marsh", "70,78,40", 0.8, (p) => (marsh.has(p) ? 0.46 : 0));
    for (const p of marsh) {
      const { px, py } = plotXY(p);
      if (!visible(...P(px * PLOT + PLOT / 2, py * PLOT + PLOT / 2))) continue;
      for (let k = 0; k < 7; k++) {
        const fx = px * PLOT + 0.6 + hash(p, k) * (PLOT - 1.4), fy = py * PLOT + 0.6 + hash(k, p) * (PLOT - 1.4);
        const [cx, cy] = P(fx, fy);
        ctx.fillStyle = "rgba(90,120,130,0.55)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, 9 + hash(p, k + 9) * 9, 4 + hash(p, k + 19) * 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let k = 0; k < 16; k++) {
        const fx = px * PLOT + 0.4 + hash(p, k + 40) * (PLOT - 0.8), fy = py * PLOT + 0.4 + hash(k + 40, p) * (PLOT - 0.8);
        drawReeds(ctx, fx, fy, 0.75 + hash(p, k + 70) * 0.5, Math.sin(t / 900 + k) * 0.1);
      }
      if (f.landMode && own.has(p)) drainTags.push(P(px * PLOT + PLOT / 2, py * PLOT + PLOT / 2));
    }
  }

  // Roads and ground highlights.
  // Walls join up with their neighbours, and gates turn to face the wall.
  const walls = new Set<number>();
  for (const b of f.state.buildings) if (b.type === "wall" && b.id !== f.movingId) walls.add(b.y * 1000 + b.x);
  const mounts = new Set(ballistaSpots(f.state)), hall = f.state.buildings.find((b) => b.type === "townhall");
  /** Ballistas point away from the Town Hall. */
  const mountOf = (b: Building): [number, number] | undefined => {
    if (!hall || !mounts.has(b.id)) return undefined;
    const dx = b.x - hall.x - 1.5, dy = b.y - hall.y - 1.5;
    return Math.abs(dx) >= Math.abs(dy) ? [dx < 0 ? -1 : 1, 0] : [0, dy < 0 ? -1 : 1];
  };
  const works = waterworks(f.state), ductAt = (x: number, y: number) => works.tiles.get(y * MAP_SIZE + x);
  const wallAt = (x: number, y: number) => walls.has(y * 1000 + x);
  const roads = f.state.buildings.filter((b) => b.type === "road" && b.id !== f.movingId);
  const spans = f.state.buildings.filter((b) => b.type === "bridge" && b.id !== f.movingId);
  const roadAt = new Set([...roads, ...spans].map((b) => b.y * 1000 + b.x));
  // Barges, then the bridges over them.
  const ship = shipAt(f.state, f.terrain, f.now), frozen = season.season === "winter";
  const packet = packetAt(f.state, f.analysis, f.terrain, f.now);
  if (!frozen) drawBarges(ctx, f.state, f.analysis, f.terrain, t, visible, packet);
  if (packet && visible(...P(packet.x, packet.y))) drawPacket(ctx, packet, t, frozen);
  const ways = new Set([...roads, ...spans].map((b) => b.y * MAP_SIZE + b.x));
  drawBridges(ctx, spans, ways, f.terrain, ship, frozen, visible);
  drawRoads(ctx, roads.filter((b) => visible(...P(b.x + 0.5, b.y + 0.5))), (x, y) => roadAt.has(y * 1000 + x));
  for (const grade of [2, 3]) drawPaving(ctx, roads.filter((b) => pavedOf(b) === grade && visible(...P(b.x + 0.5, b.y + 0.5))), grade, (x, y) => roadAt.has(y * 1000 + x));
  // Puddles on the roads while it rains, drying in the hour after.
  const wet = f.weatherFx === false ? 0 : wetness(f.state, f.now);
  if (wet > 0.02) {
    for (const b of f.state.buildings) {
      if (b.type !== "road" || hash(b.id, 11) > 0.4) continue;
      const ox = 0.25 + hash(b.id, 12) * 0.5, oy = 0.25 + hash(b.id, 13) * 0.5, size = 0.12 + hash(b.id, 14) * 0.14;
      const [cx, cy] = P(b.x + ox, b.y + oy);
      if (!visible(cx, cy)) continue;
      const rx = size * TW * (0.6 + 0.4 * wet), ry = rx * (TH / TW);
      ctx.fillStyle = `rgba(120,150,180,${0.55 * wet})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(225,238,250,${0.45 * wet})`;
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.25, cy - ry * 0.25, rx * 0.35, ry * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Silted farms show dark wet earth; flooded buildings stand in rippling water.
  for (const b of f.state.buildings) {
    const s = BUILDINGS[b.type].size;
    if (b.silt !== undefined && b.silt > f.now && !b.flood) poly(ctx, tileDiamond(b.x, b.y, s, 0.05), "rgba(70,48,28,0.28)");
    if (!b.flood || !visible(...P(b.x + s / 2, b.y + s / 2))) continue;
    const pool = new Path2D(), q = [P(b.x - 0.5, b.y - 0.5), P(b.x + s + 0.5, b.y - 0.5), P(b.x + s + 0.5, b.y + s + 0.5), P(b.x - 0.5, b.y + s + 0.5)];
    const mid = (i: number): [number, number] => [(q[i % 4][0] + q[(i + 1) % 4][0]) / 2, (q[i % 4][1] + q[(i + 1) % 4][1]) / 2];
    pool.moveTo(...mid(0));
    for (let i = 1; i <= 4; i++) pool.bezierCurveTo((mid(i - 1)[0] + q[i % 4][0] * 3) / 4, (mid(i - 1)[1] + q[i % 4][1] * 3) / 4, (mid(i)[0] + q[i % 4][0] * 3) / 4, (mid(i)[1] + q[i % 4][1] * 3) / 4, ...mid(i));
    ctx.fillStyle = "rgba(40,115,205,0.72)";
    ctx.fill(pool);
    ctx.strokeStyle = "rgba(200,232,255,0.85)";
    ctx.lineWidth = 1.4;
    ctx.stroke(pool);
    for (let k = 0; k < 3; k++) {
      const p = (t / 2200 + k / 3 + hash(b.id, 3)) % 1;
      const [cx, cy] = P(b.x + s / 2, b.y + s / 2);
      ctx.strokeStyle = `rgba(225,242,255,${0.55 * (1 - p)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, (s * 0.5 + p * 0.5) * TW * 0.5, (s * 0.5 + p * 0.5) * TH * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const ring = (x: number, y: number, s: number, r: number, fill: string, stroke: string, lw = 1.5) =>
    poly(ctx, [P(x - r, y - r), P(x + s + r, y - r), P(x + s + r, y + s + r), P(x - r, y + s + r)], fill, stroke, lw);
  const sel = f.selectedId != null ? f.state.buildings.find((b) => b.id === f.selectedId) : undefined;
  if (sel) {
    const def = BUILDINGS[sel.type];
    if (def.harmonyRadius) ring(sel.x, sel.y, def.size, def.harmonyRadius, "rgba(255,170,220,0.16)", "rgba(255,170,220,0.7)");
    if (def.douses) ring(sel.x, sel.y, def.size, def.douses + wellBonus(f.state), "rgba(80,160,255,0.24)", "rgba(150,205,255,0.95)");
    if (def.watches) ring(sel.x, sel.y, def.size, watchReach(sel.level), "rgba(255,205,110,0.16)", "rgba(255,215,130,0.9)");
    if (def.holds) ring(sel.x, sel.y, def.size, def.holds + leveeBonus(f.state), "rgba(225,120,30,0.26)", "rgba(255,170,60,1)", 2.5);
    if (def.likes) ring(sel.x, sel.y, def.size, 2, "rgba(140,220,255,0.12)", "rgba(140,220,255,0.6)");
    if (SMOKE[sel.type]) ring(sel.x, sel.y, def.size, SMOKE_RADIUS, "rgba(90,90,90,0.18)", "rgba(170,170,170,0.7)");
  }
  if (f.ghost) {
    const def = BUILDINGS[f.ghost.type], s = def.size, { x, y } = f.ghost;
    // The ground shows no tiles, so a faint grid round the spot helps to line things up.
    ctx.lineWidth = 1;
    for (let k = -4; k <= s + 4; k++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.26 * (1 - Math.max(0, -k, k - s) / 5)})`;
      ctx.beginPath();
      if (x + k >= 0 && x + k <= MAP_SIZE) { ctx.moveTo(...P(x + k, Math.max(0, y - 4))); ctx.lineTo(...P(x + k, Math.min(MAP_SIZE, y + s + 4))); }
      if (y + k >= 0 && y + k <= MAP_SIZE) { ctx.moveTo(...P(Math.max(0, x - 4), y + k)); ctx.lineTo(...P(Math.min(MAP_SIZE, x + s + 4), y + k)); }
      ctx.stroke();
    }
    if (def.harmonyRadius) ring(x, y, s, def.harmonyRadius, "rgba(255,170,220,0.12)", "rgba(255,170,220,0.55)");
    if (def.douses) ring(x, y, s, def.douses + wellBonus(f.state), "rgba(80,160,255,0.22)", "rgba(150,205,255,0.95)");
    if (def.watches) ring(x, y, s, def.watches, "rgba(255,205,110,0.14)", "rgba(255,215,130,0.8)");
    if (def.holds) ring(x, y, s, def.holds + leveeBonus(f.state), "rgba(225,120,30,0.24)", "rgba(255,170,60,1)", 2.5);
    if (def.likes) ring(x, y, s, 2, "rgba(140,220,255,0.1)", "rgba(140,220,255,0.5)");
    if (SMOKE[f.ghost.type]) ring(x, y, s, SMOKE_RADIUS, "rgba(90,90,90,0.16)", "rgba(170,170,170,0.65)");
    const cb = f.colourBlind;
    poly(ctx, tileDiamond(x, y, s),
      f.ghost.valid ? (cb || f.ghost.plan ? "rgba(70,150,255,0.35)" : "rgba(90,220,120,0.35)") : (cb ? "rgba(255,150,30,0.42)" : "rgba(240,80,80,0.4)"),
      f.ghost.valid ? (cb || f.ghost.plan ? "#5aa8ff" : "#5ad878") : (cb ? "#ff9a1e" : "#f05050"), 2);
    if (cb && !f.ghost.valid) {
      // A cross, so a bad spot never relies on colour alone.
      const d = tileDiamond(x, y, s);
      ctx.strokeStyle = "#ff9a1e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(...d[0]); ctx.lineTo(...d[2]);
      ctx.moveTo(...d[1]); ctx.lineTo(...d[3]);
      ctx.stroke();
    }
  } else if (f.suggest?.grid) {
    const { x, y, grid: n } = f.suggest;
    ctx.lineWidth = 1;
    for (let k = -n; k <= n + 1; k++) {
      ctx.strokeStyle = `rgba(255,255,255,${k === 0 || k === 1 ? 0.6 : 0.3 * (1 - Math.abs(k) / (n + 4))})`;
      ctx.beginPath();
      if (x + k >= 0 && x + k <= MAP_SIZE) { ctx.moveTo(...P(x + k, Math.max(0, y - n))); ctx.lineTo(...P(x + k, Math.min(MAP_SIZE, y + n + 1))); }
      if (y + k >= 0 && y + k <= MAP_SIZE) { ctx.moveTo(...P(Math.max(0, x - n), y + k)); ctx.lineTo(...P(Math.min(MAP_SIZE, x + n + 1), y + k)); }
      ctx.stroke();
    }
  }
  if (f.hover && !f.ghost) {
    poly(ctx, tileDiamond(f.hover.x, f.hover.y), "rgba(255,255,255,0.14)", "rgba(255,255,255,0.6)", 1.5);
  }

  // What the labourers have been told to do: marked squares, and one of the gang at the first.
  const gang = f.photo ? [] : groundOf(f.state);
  gang.forEach((j, i) => {
    const x = j.n % MAP_SIZE, y = Math.floor(j.n / MAP_SIZE);
    if (!visible(...P(x + 0.5, y + 0.5))) return;
    const c = j.to === "water" ? "90,180,235" : j.to === "forest" ? "120,210,90" : "235,200,120";
    poly(ctx, tileDiamond(x, y, 1, 0.06), `rgba(${c},${i ? 0.22 : 0.4})`, `rgba(${c},0.95)`, 1.25);
  });
  if (f.marked) markQuarters(ctx, f.state);
  if (f.box) {
    const { x0, y0, x1, y1 } = f.box;
    poly(ctx, [P(x0, y0), P(x1 + 1, y0), P(x1 + 1, y1 + 1), P(x0, y1 + 1)], "rgba(96,176,255,0.2)", "#aad7ff", 2.5);
  }
  for (const p of f.stamp ?? []) poly(ctx, tileDiamond(p.x, p.y, BUILDINGS[p.type].size, 0.05), p.ok ? "rgba(70,150,255,0.35)" : f.colourBlind ? "rgba(255,150,30,0.42)" : "rgba(240,80,80,0.4)", p.ok ? "#aad7ff" : f.colourBlind ? "#ff9a1e" : "#f05050", 1.5);
  // Town plans: blue chalk on the ground, and the building standing there like a ghost (below).
  const plans = f.photo ? [] : plansOf(f.state).filter((p) => visible(...P(p.x + 0.5, p.y + 0.5)));
  for (const p of plans) poly(ctx, tileDiamond(p.x, p.y, BUILDINGS[p.type].size, 0.05), "rgba(96,176,255,0.3)", "rgba(170,215,255,0.9)", 1.25);
  for (const p of plans) if (p.type === "road") { ctx.globalAlpha = 0.5; drawRoads(ctx, [p], () => false); ctx.globalAlpha = 1; }

  // Depth-sorted object layer.
  const night = day.sun < 0.05;
  const midwinter = isMidwinter(f.now);
  updateWalkers(f.state, f.analysis, dt, night, { now: f.now, phase: day.phase });
  updateWorkers(f.state, f.analysis, f.terrain, t, dt, night);
  if (f.villagers !== false) updateErrands(f.state, f.analysis, f.now, day.phase, t, dt);
  const lights: Light[] = [];
  type Obj = { depth: number; draw: () => void };
  const objs: Obj[] = [];
  /** Trees and rocks a road has cut away. */
  const cutAt = (x: number, y: number) => roadAt.has(y * 1000 + x);
  const collectForest = forestTiles.length === 0;
  // All tree shadows in one path and one fill, under everything else.
  if (day.sun > 0.02) {
    ctx.beginPath();
    for (let y = 0; y < MAP_SIZE; y++)
      for (let x = 0; x < MAP_SIZE; x++) {
        if (f.terrain[y * MAP_SIZE + x] !== "forest" || cutAt(x, y) || !visible(...P(x + 0.5, y + 0.5))) continue;
        if (isFelled(y * MAP_SIZE + x, t)) continue;
        const hh = hash(x, y);
        treeShadow(ctx, x + 0.3, y + 0.35, hh);
        if (hh > 0.35) treeShadow(ctx, x + 0.75, y + 0.72, hash(y, x));
      }
    ctx.fillStyle = `rgba(20,40,10,${0.3 * day.sun})`;
    ctx.fill();
  }
  for (let y = 0; y < MAP_SIZE; y++)
    for (let x = 0; x < MAP_SIZE; x++) {
      const tt = f.terrain[y * MAP_SIZE + x];
      if (tt === "forest" && collectForest) forestTiles.push([x, y]);
      if ((tt !== "forest" && tt !== "rock") || cutAt(x, y)) continue;
      if (!visible(...P(x + 0.5, y + 0.5))) continue;
      const hh = hash(x, y);
      if (tt === "forest") {
        objs.push({
          depth: x + y + 1,
          draw: () => {
            // A felled tile loses both its trees (people.ts decides when).
            const fx = treeFx(y * MAP_SIZE + x, t);
            if (fx.stump) stump(ctx, x + 0.3, y + 0.35);
            else tree(ctx, x + 0.3, y + 0.35, hh, t, fx);
            if (hh > 0.35) {
              if (fx.stump) stump(ctx, x + 0.75, y + 0.72);
              else tree(ctx, x + 0.75, y + 0.72, hash(y, x), t, fx);
            } else bush(ctx, x + 0.72, y + 0.7, hash(y, x));
          },
        });
      } else objs.push({ depth: x + y + 1, draw: () => rock(ctx, x, y, hh) });
    }
  // Aqueducts stepping over a road or a wall.
  for (const p of works.spans) if (visible(...P(p.x + 0.5, p.y + 0.5))) objs.push({ depth: p.x + p.y + 1.02, draw: () => drawSprite(ctx, `aqueduct_${p.alongX ? "x" : "y"}2${p.wet ? "_wet" : ""}`, p.x + 0.5, p.y + 0.5) });
  for (const plain of f.state.buildings) {
    if (plain.id === f.movingId) continue;
    const b = inQuarterDress(f.state, plain);
    if (b.type === "road") {
      if (b.gate && visible(...P(b.x + 0.5, b.y + 0.5))) objs.push({ depth: b.x + b.y + 1, draw: () => drawGate(ctx, b, wallAt) });
      // Paved streets have the better lamps.
      const fine = pavedOf(b) > 1;
      if (!b.gate && hasLamp(b.x, b.y) && visible(...P(b.x, b.y))) {
        objs.push({ depth: b.x + b.y + 0.5, draw: () => (fine ? drawStreetLamp : drawLamp)(ctx, b.x, b.y, glow) });
        if (glow > 0) lights.push([b.x + 0.2, b.y + 0.2, fine ? 24 : 20, fine ? 58 : 44]);
      }
      continue;
    }
    if (b.type === "bridge") continue;
    const s = BUILDINGS[b.type].size;
    if (!visible(...P(b.x + s / 2, b.y + s / 2))) continue;
    const rep = f.analysis.reports.get(b.id);
    objs.push({
      // The middle of its footprint: whatever stands before it is past this, whatever is behind falls short, at any size.
      depth: b.x + b.y + s,
      draw: () => {
        if (b.id === f.selectedId) poly(ctx, tileDiamond(b.x, b.y, s), "rgba(255,225,120,0.25)", "#ffd866", 2);
        const k = popScale(t, b.id);
        const [ax, ay] = P(b.x + s / 2, b.y + s / 2);
        if (k !== 1) {
          ctx.save();
          ctx.translate(ax, ay);
          ctx.scale(2 - k, k);
          ctx.translate(-ax, -ay);
        }
        let staged = false;
        if (b.level === 0 && b.construction) {
          poly(ctx, tileDiamond(b.x, b.y, s, 0.08), "#b89a6a");
          // A new building rises through three construction-stage models.
          const c = b.construction, p = (f.now - c.startedAt) / (c.endsAt - c.startedAt);
          const stage = p < 0.34 ? "stage_a" : p < 0.67 ? "stage_b" : "stage_c";
          staged = drawSprite(ctx, stage, b.x + s / 2, b.y + s / 2, s / 2);
          if (!staged) {
            ctx.globalAlpha = 0.35;
            drawBuilding(ctx, b, { t, glow: 0, sun: 0, active: false });
            ctx.globalAlpha = 1;
          }
        } else {
          lights.push(...drawBuilding(ctx, b, { t, glow, sun: day.sun, active: !!rep?.active, season: season.season, festival: (f.state.festivalUntil ?? 0) > f.now, midwinter, wallAt, ductAt, head: works.heads.has(b.y * MAP_SIZE + b.x), fed: works.fed.has(b.id), mount: b.type === "wall" ? mountOf(b) : undefined, crop: b.type === "farm" ? cropLook(f.state, b, f.now, season.season === "winter") : undefined, stock: stockOf(b.type) ? penCount(f.state, b) : undefined, wheel: b.type === "watermill" ? wheelSide(f.terrain, b.x, b.y) : undefined, hour: b.type === "clock" && clockGoing(f.state) ? hoursAt(day.phase) : undefined }));
          // A night shift keeps the lamps lit.
          if (b.nightShift && glow > 0 && rep?.active) lights.push([b.x + s / 2, b.y + s / 2, 18, 40 + s * 8]);
        }
        if (k !== 1) ctx.restore();
        if (b.construction) {
          const p = staged
            ? Math.min(1, Math.max(0, (f.now - b.construction.startedAt) / (b.construction.endsAt - b.construction.startedAt)))
            // A great work's own model shows its scaffolding.
            : isWork(b.type) ? Math.min(1, Math.max(0, (f.now - b.construction.startedAt) / (b.construction.endsAt - b.construction.startedAt)))
            : scaffolding(ctx, b, f.now);
          if (marks) progressBar(ctx, P(b.x + s / 2, b.y + s / 2, 34 + s * 12), p);
          // Occasional dust from the work site.
          const slot = Math.floor((t + hash(b.id, 9) * 1300) / 1300);
          if (hash(b.id, slot) > 0.5 && popAt.get(-b.id) !== slot) {
            popAt.set(-b.id, slot);
            dustBurst(b.x + 0.2 + hash(slot, b.id) * (s - 0.4), b.y + s - 0.2, 2);
          }
        } else if (!marks) {
          // Nothing over the roofs.
        } else {
          const badge = badgeOn(f.state, f.analysis, b, f.now), at = badge && badgeSpot(b, badge);
          if (!at) {
            // It has nothing to say.
          } else if (badge === "cut") warnBadge(ctx, at, t);
          else if (badge === "strike") strikeSign(ctx, at, t);
          else if (badge === "ripe") emojiBubble(ctx, at, "🌾", t, "#fbbf24");
          else if (badge === "visitor") emojiBubble(ctx, at, VISITOR_META[f.state.visitor!.kind].icon, t, f.state.visitor!.kind === "wolves" ? "#f43f5e" : "#a78bfa");
          else emojiBubble(ctx, at, badge === "wolves" ? "🐺" : "💰", t, "#f43f5e");
        }
        if (b.fire) {
          // Flames along the roof line, a few per building depending on its size.
          const z = 16 + s * 9, pts: [number, number][] = [];
          for (let i = 0; i < 1 + s; i++) pts.push(P(b.x + (i + 0.5) * s / (1 + s), b.y + s / 2 + (i % 2 ? 0.2 : -0.2), z));
          fireFx(ctx, pts, t, b.fire.doused, hash(b.id, 5));
          lights.push([b.x + s / 2, b.y + s / 2, z, b.fire.doused ? 30 : 60 + s * 10]);
        }
      },
    });
  }
  const park = f.state.park?.homes.length ? f.state.buildings.find((b) => b.type === "park" && b.level >= 1 && b.id !== f.movingId) : undefined;
  if (park && visible(...P(park.x + 2, park.y + 2))) objs.push(...parkDraws(ctx, park, f.state, t, season.season === "winter"));
  objs.push(...findDraws(ctx, f.state, t, visible), ...lostDraws(ctx, f.state, t), ...holeDraws(ctx, f.state));
  if (f.villagers !== false) objs.push(...workerDraws(ctx, t, night, visible));
  // Grazing animals (herd.ts), kept in while a fair or a camp is on their grass; boats and ducks (life.ts).
  if (season.season !== "winter") {
    const stalls = festivalOn(f.state, f.now) ? [...festivalSpots(f.state, f.analysis, f.terrain)] : [];
    if (f.state.guestFair && f.now < f.state.guestFair.endsAt) stalls.push(...fairSpots(f.state, f.analysis, f.terrain).map(([x, y]) => ({ part: "food" as const, x, y })));
    if (!f.ghost) stalls.push(...lanternSpots(f.state, f.analysis, f.terrain, f.now).map(([x, y]) => ({ part: "food" as const, x, y })));
    const camp = f.state.lord?.stage === "march" ? campSpot(f.state, f.analysis, f.terrain) : null;
    objs.push(...herdDraws(ctx, f.state, f.analysis, f.terrain, t, visible, (x, y) => stalls.some((o) => Math.abs(o.x - x) < 3 && Math.abs(o.y - y) < 3) || (!!camp && x >= camp.x && y >= camp.y && x < camp.x + 5 && y < camp.y + 5)));
  }
  objs.push(...lifeDraws(ctx, f.state, f.terrain, t, season.season === "winter", visible, ship ?? packet));
  if (ship && visible(...P(ship.x, ship.y))) objs.push({ depth: ship.x + ship.y + 0.6, draw: () => drawShip(ctx, ship, t) });
  // Carts carry goods along the roads by day (carts.ts).
  if (f.villagers !== false && !night) for (const r of cartRoutes(f.state, f.analysis)) {
    const horse = f.analysis.horses > 0, c = cartAt(r, t, horse);
    if (!visible(...P(c.x, c.y))) continue;
    objs.push({ depth: c.x + c.y + 0.03, draw: () => drawCart(ctx, r, t, horse) });
    if (horse) {
      const way = c.laden ? 0.5 : -0.5, x = c.x + c.dx * way, y = c.y + c.dy * way;
      objs.push({ depth: x + y + 0.03, draw: () => drawHorse(ctx, "horse", x, y, c.dx * way, c.dy * way, t + r.seed * 90, 260) });
    }
  }
  // Masterpieces by the workshops (year.ts).
  const about = yearDraws(ctx, f.state, f.analysis, f.terrain, f.now, visible);
  objs.push(...about.objs);
  lights.push(...about.lights);
  objs.push(...balloonDraws(ctx, f.state, f.now, t, glow, f.ride ?? null, !!f.ghost));
  // The planned festival: stalls, musicians and the crowd (festival.ts).
  const fest = festivalDraws(ctx, f.state, f.analysis, f.terrain, f.now, t, f.villagers !== false, visible);
  objs.push(...fest.objs);
  lights.push(...fest.lights);
  // A guest fair: other towns' stalls (guestfair.ts).
  objs.push(...quarterDraws(ctx, f.state, f.analysis, f.terrain, visible));
  const guests = guestFairDraws(ctx, f.state, f.analysis, f.terrain, f.now, t, f.villagers !== false, visible);
  objs.push(...guests.objs);
  lights.push(...guests.lights);
  // The lantern market (lantern.ts).
  if (!f.ghost) {
    const eve = lanternDraws(ctx, f.state, f.analysis, f.terrain, f.now, t, f.villagers !== false, visible);
    objs.push(...eve.objs);
    lights.push(...eve.lights);
  }
  // The rival lord's camp (siege.ts).
  const siege = siegeDraws(ctx, f.state, f.analysis, f.terrain, t, visible);
  objs.push(...siege.objs);
  lights.push(...siege.lights);
  // Soldiers drilling in their yards (drill.ts).
  if (f.villagers !== false) objs.push(...drillDraws(ctx, f.state, t, night, visible));
  // Skaters on the river while it is frozen (winter.ts).
  if (ice > 0.8 && f.villagers !== false) objs.push(...skaterDraws(ctx, f.state, f.terrain, t, day.sun, (x, y) => ways.has(Math.floor(y) * MAP_SIZE + Math.floor(x)) || (!!packet && Math.hypot(packet.x - x, packet.y - y) < 2), visible));
  // A play at the theatre (stage.ts).
  if (f.villagers !== false) objs.push(...bandDraws(ctx, f.state, f.now, t, night, visible), ...stageDraws(ctx, f.state, f.now, t, night, visible, lights), ...weddingDraws(ctx, f.state, f.now, t, night, visible, lights));
  // The night watch on its rounds, and thieves (patrol.ts).
  if (f.villagers !== false) objs.push(...patrolDraws(ctx, f.state, f.analysis, f.now, t, night, visible, lights));
  // Pets in the streets and wild animals in the woods (critters.ts).
  if (f.villagers !== false) objs.push(...critterDraws(ctx, f.state, f.analysis, f.terrain, t, day.sun, visible));
  if (f.villagers !== false) objs.push(...petDraws(ctx, f.state, f.analysis, f.now, t, day.sun, visible));
  // Riders from the stables, and the field on race day (horses.ts).
  if (f.villagers !== false) objs.push(...riderDraws(ctx, f.state, f.analysis, f.now, t, night, visible), ...heroDraws(ctx, f.state, f.analysis, f.now, t, visible));
  if (f.villagers !== false) objs.push(...errandDraws(ctx, t, night, visible, lights));
  for (const wk of f.villagers === false ? [] : walkers) {
    const { x, y } = walkerPos(wk);
    if (!visible(...P(x, y))) continue;
    objs.push({ depth: x + y + 0.02, draw: () => drawWalker(ctx, wk, t) });
    if (wk.lantern) lights.push([x, y, 10, 34]);
  }
  if (gang[0] && f.villagers !== false) {
    const x = gang[0].n % MAP_SIZE, y = Math.floor(gang[0].n / MAP_SIZE), cutting = gang[0].to === "grass";
    for (const [who, dx, dy, k] of [["woodcutter", 0.18, 0.86, 0], ["farmer", 0.9, 0.3, 260]] as const) if (visible(...P(x, y))) objs.push({ depth: x + y + 1.3, draw: () => drawCharacter(ctx, who, cutting ? "chop" : "tend", dx < 0.5 ? 0.4 : -0.6, dx < 0.5 ? -0.6 : 0.4, t + k, ...P(x + dx, y + dy)) });
  }
  for (const p of [...plans, ...(f.stamp ?? []).map((q) => ({ ...q, id: -1 }))]) if (p.type !== "road") {
    const s = BUILDINGS[p.type].size, fake: Building = { id: p.id, type: p.type, level: 1, x: p.x, y: p.y };
    objs.push({
      depth: p.x + p.y + s,
      draw: () => {
        ctx.globalAlpha = 0.5;
        if (p.type === "bridge") drawBridges(ctx, [fake], ways, f.terrain, null, false, () => true);
        else drawBuilding(ctx, fake, { t, glow: 0, sun: 0, active: false, season: season.season, wheel: p.type === "watermill" ? wheelSide(f.terrain, p.x, p.y) : undefined });
        ctx.globalAlpha = 1;
      },
    });
  }
  if (f.ghost) {
    const gh = f.ghost, s = BUILDINGS[gh.type].size;
    objs.push({
      depth: gh.x + gh.y + s * 2 - 0.5,
      draw: () => {
        ctx.globalAlpha = 0.72;
        const fake: Building = { id: -1, type: gh.type, level: 1, x: gh.x, y: gh.y, form: gh.type === "ornament" ? nextOrnament(f.state)?.id : undefined };
        if (gh.type === "road") drawRoads(ctx, [fake], () => false);
        else if (gh.type === "bridge") drawBridges(ctx, [fake], ways, f.terrain, null, false, () => true);
        else drawBuilding(ctx, fake, { t, glow: 0, sun: 0, active: false, wheel: gh.type === "watermill" ? wheelSide(f.terrain, gh.x, gh.y) : undefined });
        ctx.globalAlpha = 1;
      },
    });
  }
  objs.sort((a, b) => a.depth - b.depth);
  for (const o of objs) o.draw();
  if (f.villagers !== false && !f.photo && !f.ride && !f.ghost && !night) drawThoughts(ctx, f.state, f.analysis, f.now, t, f.person ?? null, f.camera.zoom, visible);
  else noThoughts();
  if (f.person && f.villagers !== false) drawFollowed(ctx, f.person, t);
  if (!f.photo && !f.ride) drawErrand(ctx, f.state, t);
  if (f.saying && f.villagers !== false) drawSaying(ctx, f.saying.who, f.saying.text, f.camera.zoom);

  // The steward's suggested spot: a pulsing gold diamond round the footprint, with an arrow above.
  if (f.suggest) {
    const { x, y, size } = f.suggest, pulse = 0.55 + 0.45 * Math.sin(t / 220);
    const c = [P(x, y), P(x + size, y), P(x + size, y + size), P(x, y + size)];
    ctx.save();
    ctx.strokeStyle = `rgba(252, 211, 77, ${pulse})`;
    ctx.fillStyle = `rgba(252, 211, 77, ${0.12 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    c.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const [ax, ay] = P(x + size / 2, y + size / 2), bob = Math.sin(t / 300) * 4;
    ctx.fillStyle = "#fcd34d";
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay - 18 + bob);
    ctx.lineTo(ax - 9, ay - 34 + bob);
    ctx.lineTo(ax + 9, ay - 34 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Fireworks while a festival runs (life.ts).
  if ((f.state.festivalUntil ?? 0) > f.now) drawFireworks(ctx, f.state, t, day.sun);
  drawParticles(ctx, dt);
  // Bandit camps (camps.ts): three tents round a fire at the plot's centre.
  const camps = campsAt(f.state, f.now);
  // Testing hook (like window.edenPhase): where the camps are, in tiles and on screen.
  (window as { edenCamps?: unknown }).edenCamps = camps.map((c) => {
    const [x, y] = P(plotXY(c.plot).px * PLOT + PLOT / 2, plotXY(c.plot).py * PLOT + PLOT / 2);
    const p = ctx.getTransform().transformPoint({ x, y });
    return { ...c, screen: [Math.round(p.x / devicePixelRatio), Math.round(p.y / devicePixelRatio)] };
  });
  // The same for the pets.
  (window as { edenPets?: unknown }).edenPets = petsAbout().map((c) => {
    const p = ctx.getTransform().transformPoint({ x: c.px, y: c.py - 5 });
    return { name: c.name, coat: c.coat, home: c.home, x: c.x, y: c.y, screen: [Math.round(p.x / devicePixelRatio), Math.round(p.y / devicePixelRatio)] };
  });
  for (const c of camps) {
    const { px, py } = plotXY(c.plot);
    const cx0 = px * PLOT + PLOT / 2, cy0 = py * PLOT + PLOT / 2;
    if (!visible(...P(cx0, cy0))) continue;
    drawCamp(ctx, cx0, cy0, t, c.id);
  }
  // Known sites (explore.ts): a marker at the plot's centre.
  for (const k of f.settlers || !marks ? [] : siteMarks(f.state)) {
    const [cx, cy] = siteSpot(k.plot);
    if (!visible(cx, cy)) continue;
    const r = siteRadius(f.camera.zoom);
    ctx.fillStyle = k.owned ? "rgba(20,60,40,0.8)" : "rgba(20,13,6,0.8)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `${Math.round(r * 1.2)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(SITES[k.kind].icon, cx, cy + 1);
  }
  // Price tags on plots for sale, above everything on the ground.
  const tagged: [number, number, string, string][] = f.landMode ? [...tags.map(([x, y]) => [x, y, f.landMode!.price, "#fde68a"] as [number, number, string, string]), ...drainTags.map(([x, y]) => [x, y, `💧 Drain: ${f.landMode!.drain}`, "#a7f3d0"] as [number, number, string, string])] : [];
  for (const [cx, cy, text, color] of tagged) {
    const k = 1 / Math.min(1, f.camera.zoom);
    ctx.font = `600 ${Math.round(12 * k)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 14 * k;
    ctx.fillStyle = "rgba(20,13,6,0.85)";
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - 10 * k, w, 20 * k, 10 * k);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(text, cx, cy + 0.5);
  }
  // Cloud shadows fall only on the island, not on the sky around it.
  ctx.save();
  ctx.beginPath();
  for (const [px, py] of tileDiamond(0, 0, MAP_SIZE)) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.clip();
  if (!f.still) drawCloudShadows(ctx, f.state.seed, dt, day.sun);
  ctx.restore();

  // Season light, then night: tint everything, then add warm light where it is emitted.
  const grade = seasonGrade();
  if (grade.strength > 0.01) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = grade.color;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
  if (day.strength > 0.01) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = multiplyColor(day);
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
  if (glow > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [lx, ly, lz, r] of lights) {
      const [sx, sy] = P(lx, ly, lz);
      const lg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      lg.addColorStop(0, `rgba(255,190,110,${0.42 * glow})`);
      lg.addColorStop(0.4, `rgba(255,150,70,${0.16 * glow})`);
      lg.addColorStop(1, "rgba(255,140,60,0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(sx, sy + r * 0.15, r, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    drawFireflies(ctx, forestTiles, t, glow);
  }

  if (!f.still) drawCloudBodies(ctx, z, day.strength);
  drawBirds(ctx, t, dt, view, day.sun);
  if (marks) {
    if (!f.settlers) spawnPopups(f.state, f.analysis, t);
    drawPopups(ctx, dt, z);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSeasonFall(ctx, w, h, dt, t, midwinter && (!posed || posed === "winter"));
  // A season chosen for a photo comes with a clear sky: today's rain may not belong to it.
  if (f.weatherFx !== false && !posed) {
    const kind = weatherAt(f.state, f.now).kind;
    drawWeather(ctx, w, h, dt, t, kind, f.state.lightning?.at, f.now, fogAt(day.phase, season.season, kind));
  }

  // Vignette.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const vg = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.hypot(width, height) * 0.62);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(5,10,20,0.45)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, width, height);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  endFrame();
}
