"use client";

// Pictures of goods: one sheet rendered in Blender (scripts/props/edenbridge_goods.py),
// six to a row, in the order of RESOURCES.

import { RESOURCES, RESOURCE_META, type Resource } from "@/game";
import sheet from "@/assets/goods.png";

const COLS = 6, ROWS = Math.ceil(RESOURCES.length / COLS);

export function ResIcon({ r, size = 22 }: { r: Resource; size?: number }) {
  const i = RESOURCES.indexOf(r);
  return (
    <span role="img" aria-label={RESOURCE_META[r].label} className="inline-block shrink-0 align-middle"
      style={{
        width: size, height: size, backgroundImage: `url(${sheet.src})`, backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
        backgroundPosition: `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`,
      }} />
  );
}
