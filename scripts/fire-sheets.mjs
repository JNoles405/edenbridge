// Builds the game's flame sprite sheets from the Fire VFX Pack by Dolkyns
// (itch.io, free; its licence allows use and modification inside a game, credit
// optional, but not passing the files on by themselves). The pack lives in
// .assets/fire-vfx/ (git-ignored). Each 256 px frame is cropped to the box that
// holds the flame in every frame, then scaled down so the game ships small
// sheets rather than the pack's own files.
//
//   node scripts/fire-sheets.mjs
//
// Writes public/sprites/fx_<name>.png and public/sprites/fx.json.

import sharp from "sharp";
import { writeFileSync } from "node:fs";

const PACK = ".assets/fire-vfx/Fire VFX Pack 256";
const SHEETS = {
  flame: { file: `${PACK}/01 Real Flame/Orange/spritesheet/real_flame_orange_6x4.png`, rows: 4, height: 80 },
  ground: { file: `${PACK}/02 Ground Flame/Orange/spritesheet/ground_flame_orange_6x4.png`, rows: 4, height: 56 },
};
const COLS = 6, CELL = 256, FPS = 24;

const out = { fps: FPS, sheets: {} };
for (const [name, def] of Object.entries(SHEETS)) {
  const { data, info } = await sharp(def.file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const frames = COLS * def.rows;
  // The union of every frame's opaque pixels, in cell coordinates.
  let x0 = CELL, y0 = CELL, x1 = 0, y1 = 0;
  for (let f = 0; f < frames; f++) {
    const cx = (f % COLS) * CELL, cy = Math.floor(f / COLS) * CELL;
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        if (data[((cy + y) * info.width + cx + x) * 4 + 3] < 12) continue;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
  }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const h = def.height, w = Math.round((cw / ch) * h);
  const tiles = [];
  for (let f = 0; f < frames; f++) {
    const left = (f % COLS) * CELL + x0, top = Math.floor(f / COLS) * CELL + y0;
    const buf = await sharp(def.file).extract({ left, top, width: cw, height: ch }).resize(w, h).png().toBuffer();
    tiles.push({ input: buf, left: (f % COLS) * w, top: Math.floor(f / COLS) * h });
  }
  await sharp({ create: { width: w * COLS, height: h * def.rows, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(tiles).png({ compressionLevel: 9 }).toFile(`public/sprites/fx_${name}.png`);
  out.sheets[name] = { w, h, cols: COLS, frames };
  console.log(name, `${cw}x${ch} -> ${w}x${h}, ${frames} frames`);
}
writeFileSync("public/sprites/fx.json", JSON.stringify(out, null, 1) + "\n");
