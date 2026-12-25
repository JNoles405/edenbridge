"use client";

// A small picture of a building, drawn by the game's own renderer, so a card
// always shows what will stand on the map.

import { useEffect, useRef } from "react";
import { BUILDINGS, WORK_TOP, isWork, type BuildingType } from "@/game";
import { drawBuilding, spriteKey } from "@/render/buildings";
import { TH, TW, P, hash, type Ctx } from "@/render/draw";
import { drawSpriteAt, hasSprite, spriteBox, type SpriteLook } from "@/render/sprites";

/** A tile of grass with a road across it. */
function road(ctx: Ctx) {
  const area = (color: string, ...pts: [number, number][]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(...P(x, y));
    ctx.fill();
  };
  area("#6f9f3f", [0, 0], [1, 0], [1, 1], [0, 1]);
  area("#a98a5a", [0, 0.16], [1, 0.16], [1, 0.84], [0, 0.84]);
  area("#d2b684", [0, 0.21], [1, 0.21], [1, 0.79], [0, 0.79]);
  ctx.fillStyle = "rgba(120,92,55,0.45)";
  for (let i = 0; i < 14; i++) {
    const [x, y] = P(0.06 + 0.88 * hash(i, 3), 0.28 + 0.44 * hash(i, 8));
    ctx.beginPath();
    ctx.ellipse(x, y, 1.5, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** One sprite, fitted to its card: a banner, an ornament, a painted roof. */
export function SpriteThumb({ id, look, w, h, className }: { id: string; look?: SpriteLook; w: number; h: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const paint = () => {
      const ctx = ref.current?.getContext("2d"), box = spriteBox(id);
      if (!ctx) return;
      if (!box) { if (tries++ < 40) timer = setTimeout(paint, 400); return; }
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const k = Math.min(w / box.w, h / box.h);
      drawSpriteAt(ctx, id, (w - box.w * k) / 2 + box.ax * k, (h - box.h * k) / 2 + box.ay * k, k, look);
    };
    paint();
    return () => clearTimeout(timer);
  }, [id, look, w, h]);
  return <canvas ref={ref} width={w * 2} height={h * 2} aria-hidden style={{ width: w, height: h }} className={className} />;
}

export function BuildingThumb({ type, w, h, className }: { type: BuildingType; w: number; h: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const paint = () => {
      const ctx = ref.current?.getContext("2d");
      if (!ctx) return;
      // A great work shows what it will be, not the building site.
      const b = { id: 1, type, level: isWork(type) ? WORK_TOP : 1, x: 0, y: 0 };
      const key = spriteKey(b), box = key ? spriteBox(key) : null;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (key && box) {
        // One picture: fill the card with it.
        const k = Math.min(w / box.w, h / box.h);
        drawSpriteAt(ctx, key, (w - box.w * k) / 2 + box.ax * k, h - box.h * k + box.ay * k, k);
      } else if (!key) {
        // Built up from several, or lying flat: fit the footprint and what stands on it.
        const size = BUILDINGS[type].size, tall = type === "road" ? 0 : size > 1 ? 14 : 24;
        const k = Math.min(w / (size * TW), h / (size * TH + tall), 1.5);
        ctx.translate(w / 2, h - size * TH * k);
        ctx.scale(k, k);
        if (type === "road") road(ctx);
        else drawBuilding(ctx, b, { t: 0, glow: 0, sun: 0, active: false, season: "summer" });
      }
      // Sprites arrive in the background: draw again until this one is there (a few times for those made of several).
      if (tries++ < 40 && !(key ? box : hasSprite("well") && tries > 6)) timer = setTimeout(paint, 500);
    };
    paint();
    return () => clearTimeout(timer);
  }, [type, w, h]);
  return <canvas ref={ref} width={w * 2} height={h * 2} aria-hidden style={{ width: w, height: h }} className={className} />;
}
