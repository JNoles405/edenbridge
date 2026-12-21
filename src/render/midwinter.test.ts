import { describe, expect, it } from "vitest";
import type { Building } from "@/game";
import { drawBuilding } from "./buildings";

/** A canvas stand-in that records the fill colour of every arc it fills. */
function recorder() {
  const fills: string[] = [];
  let arcs = 0, style = "";
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(_t, k) {
      if (k === "fillStyle") return style;
      if (k === "arc") return () => { arcs++; };
      if (k === "fill") return () => { if (arcs) fills.push(style); arcs = 0; };
      if (k === "beginPath") return () => { arcs = 0; };
      if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop() {} });
      if (k === "measureText") return () => ({ width: 10 });
      if (k === "getTransform") return () => ({ a: 1, d: 1 });
      return () => {};
    },
    set(_t, k, v) { if (k === "fillStyle") style = String(v); return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, fills };
}

const LANTERNS = ["#ff5a4a", "#ffd34a", "#5ad1ff", "#7cff7a", "#ff8ad8"];
const house: Building = { id: 4, type: "house", level: 1, x: 10, y: 10 };

describe("Midwinter lanterns", () => {
  it("hangs coloured lanterns on a home during the festival, and glows after dark", () => {
    const on = recorder(), off = recorder();
    const lights = drawBuilding(on.ctx, house, { t: 0, glow: 1, sun: 0, active: true, midwinter: true });
    drawBuilding(off.ctx, house, { t: 0, glow: 1, sun: 0, active: true });
    const count = (f: string[]) => f.filter((c) => LANTERNS.includes(c)).length;
    expect(count(on.fills)).toBeGreaterThanOrEqual(5);
    expect(count(off.fills)).toBe(0);
    expect(lights.length).toBeGreaterThan(drawBuilding(recorder().ctx, house, { t: 0, glow: 1, sun: 0, active: true }).length);
  });
  it("leaves workplaces plain", () => {
    const r = recorder();
    drawBuilding(r.ctx, { id: 5, type: "quarry", level: 1, x: 3, y: 3 }, { t: 0, glow: 1, sun: 0, active: true, midwinter: true });
    expect(r.fills.filter((c) => LANTERNS.includes(c)).length).toBe(0);
  });
});
