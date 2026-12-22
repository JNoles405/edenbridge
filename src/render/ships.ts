// The ship that calls at the harbour: it sails down the river from the north
// edge of the map, lies at the quay while it trades, and sails on to the
// south. The pictures are Blender models (scripts/props/edenbridge_places.py).
// Purely visual: its place follows from the state and the clock.

import { BUILDINGS, type GameState, type TerrainMap } from "@/game";
import { P, type Ctx } from "./draw";
import { drawHeading } from "./horses";
import { riverLine } from "./life";

/** Time to sail in, and out. */
const SAIL_MS = 50_000;

export interface ShipView { x: number; y: number; moored: boolean; alpha: number }

/** Where the ship is now, or null when there is none to see. */
export function shipAt(s: GameState, terrain: TerrainMap, now: number): ShipView | null {
  const ship = s.ship;
  if (!ship || now < ship.arrivedAt || now > ship.leavesAt + SAIL_MS) return null;
  const quay = s.buildings.find((b) => b.type === "harbour");
  if (!quay) return null;
  const line = riverLine(terrain), rows = line.flatMap((x, y) => (x === null ? [] : [y]));
  if (rows.length < 10) return null;
  const y0 = rows[0], y1 = rows[rows.length - 1], half = BUILDINGS.harbour.size / 2;
  const mid = (y: number) => {
    // The middle of the river, evened out over three rows so the ship does not jerk at its steps.
    const at = (k: number) => line[Math.max(y0, Math.min(y1, k))] ?? line[y0]!;
    const k = Math.floor(y - 0.5), f = y - 0.5 - k, soft = (j: number) => (at(j - 1) + at(j) + at(j + 1)) / 3;
    return soft(k) * (1 - f) + soft(k + 1) * f;
  };
  const berth = Math.max(y0 + 1, Math.min(y1 - 1, quay.y + half));
  let y = berth, moored = true, alpha = 1;
  if (now < ship.arrivedAt + SAIL_MS) {
    const u = (now - ship.arrivedAt) / SAIL_MS;
    y = y0 + (berth - y0) * (1 - (1 - u) * (1 - u)); // slows to the quay
    moored = false;
    alpha = Math.min(1, u * 12);
  } else if (now > ship.leavesAt) {
    const u = (now - ship.leavesAt) / SAIL_MS;
    y = berth + (y1 - berth) * u * u;
    moored = false;
    alpha = Math.min(1, (1 - u) * 12);
  }
  // It lies in to the quay's side of the river.
  const near = Math.max(0, 1 - Math.abs(y - berth) / 3), side = Math.sign(quay.x + half - mid(berth));
  return { x: mid(y) + side * 0.35 * near, y, moored, alpha };
}

export function drawShip(ctx: Ctx, v: ShipView, t: number) {
  const [px, py] = P(v.x, v.y), bob = Math.sin(t / 900) * (v.moored ? 0.6 : 1.2);
  ctx.save();
  ctx.globalAlpha *= v.alpha;
  if (!v.moored) {
    // Her wake, trailing back up the river.
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1.2;
    for (const w of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(...P(v.x + w * 0.25, v.y + 0.6));
      ctx.quadraticCurveTo(...P(v.x + w * 0.4, v.y - 0.8), ...P(v.x + w * (0.75 + 0.08 * Math.sin(t / 300)), v.y - 2.2));
      ctx.stroke();
    }
  }
  drawHeading(ctx, v.moored ? "ship_moored" : "ship", 0, 1, px, py + bob);
  ctx.restore();
}
