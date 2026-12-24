// A battle as a picture, played from its report (game/army.ts): both sides walk
// on, archers loose, spears and horses meet in the middle, some fall, and the
// beaten side runs. The report decides everything; this only shows it. Figures
// stand for several soldiers each. Soldiers and riders are baked models
// (scripts/bake/characters.json, scripts/props/edenbridge_army.py).

import { TROOPS, lostPlace, sizeOf, type Battle, type Force, type Troop } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawHorse } from "./horses";
import { drawCharacter, VILLAGERS } from "./people";
import { drawSpriteAt, hasSprite } from "./sprites";

/** How long a showing takes. */
export const BATTLE_MS = 15_000;
const WHO = { ours: { spear: "soldier_spear", bow: "soldier_bow", horse: "lancer" }, theirs: { spear: "foe_spear", bow: "foe_bow", horse: "raider" } } as const;

interface Fig { kind: Troop | "militia"; ours: boolean; row: number; falls: number; seed: number }

/** At most `cap` figures for a force, every kind that came shown at least once. */
function figures(f: Force, cap: number, scale = 1) {
  const all = sizeOf(f), want = Math.min(cap, Math.ceil(all * scale));
  return all ? TROOPS.flatMap((t) => Array.from({ length: f[t] ? Math.max(1, Math.round((want * f[t]) / all)) : 0 }, () => t)) : [];
}

export function castOf(b: Battle): Fig[] {
  const side = (kinds: Fig["kind"][], ours: boolean, down: number): Fig[] => {
    const order = kinds.map((_, i) => i).sort((p, q) => hash(p + (ours ? 0 : 50), 31) - hash(q + (ours ? 0 : 50), 31)), lost = new Set(order.slice(0, Math.round(kinds.length * down)));
    return kinds.map((kind, i) => ({ kind, ours, row: kinds.length > 1 ? (((i * 0.618 + (ours ? 0 : 0.3)) % 1) - 0.5) * 2 : 0, falls: lost.has(i) ? 0.44 + 0.32 * hash(i + (ours ? 0 : 90), 37) : 9, seed: i + (ours ? 0 : 40) }));
  };
  const n = sizeOf(b.ours), mine: Fig["kind"][] = [...figures(b.ours, 12), ...Array.from({ length: b.support > 0 ? Math.min(5, 1 + Math.round(b.support / 25)) : 0 }, () => "militia" as const)];
  return [
    ...side(mine, true, n ? Math.min(0.7, (sizeOf(b.hurt) + sizeOf(b.dead)) / n) : b.won ? 0 : 0.4),
    ...side(figures(b.theirs, 15, 1 / 6), false, b.won ? 0.6 : 0.2),
  ];
}

const ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };

export function drawBattle(ctx: Ctx, w: number, h: number, b: Battle, cast: Fig[], u: number, t: number) {
  const zoom = Math.max(1.35, Math.min(2.3, h / 145)), half = w / zoom / 64, deep = h / zoom / 32;
  // The field: `s` runs across the picture, `d` towards the viewer, both in tiles, from its middle.
  const at = (s: number, d: number): [number, number] => [(s + d) / 2, (d - s) / 2];
  const px = (s: number, d: number) => P(...at(s, d));
  ctx.save();
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#6f9f43");
  sky.addColorStop(1, "#8abb55");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2, h * 0.56);
  ctx.scale(zoom, zoom);
  // Trodden earth where they meet, and tufts of darker grass.
  for (let i = 0; i < 26; i++) {
    const [x, y] = px((hash(i, 3) - 0.5) * 2.2 * half, (hash(i, 5) - 0.5) * 2 * deep), mud = i < 9;
    ctx.fillStyle = mud ? "rgba(150,120,70,0.16)" : "rgba(60,100,35,0.13)";
    ctx.beginPath();
    ctx.ellipse(mud ? x * 0.3 : x, mud ? y * 0.4 : y, 16 + hash(i, 7) * 26, 6 + hash(i, 9) * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const objs: { d: number; draw: () => void }[] = [];
  const thing = (key: string, s: number, d: number, k = 1) => { if (hasSprite(key)) objs.push({ d, draw: () => { const [x, y] = px(s, d); drawSpriteAt(ctx, key, x, y, k); } }); };
  const back = -deep * 0.62;
  for (let i = 0; i < 9; i++) thing(`tree_${i % 2 ? "b" : "a"}${i % 4}`, (i / 4 - 1) * half + (hash(i, 11) - 0.5) * 0.6, back - 0.4 - hash(i, 13) * 0.7);
  if (b.foe === "siege") { thing("siegecamp", half * 0.78, back + 0.5); thing("trebuchet", half * 0.42, back + 0.35); } else if (b.foe === "camp") thing("camp", half * 0.76, back + 0.5);
  else if (b.foe === "place") { thing(`map_lost_${lostPlace(b.where ?? 0)?.kind ?? "ruin"}`, half * 0.5, back + 0.45); thing("map_band", half * 0.92, back + 0.7); }
  else if (b.foe === "road") { thing("cart_xn", -half * 0.42, back + 0.45); thing("load_crates", -half * 0.42, back + 0.35); }
  else if (b.foe === "vale") { thing(`map_colony_${b.where ?? 1}`, -half * 0.6, back + 0.5); thing("map_band", half * 0.92, back + 0.7); }
  if (b.foe === "raid" || b.foe === "siege") { thing("house_a", -half * 0.86, back + 0.55); thing("watchtower", -half * 0.56, back + 0.45); }

  // Our catapults, behind the line.
  for (let i = 0; i < Math.min(4, b.engines ?? 0); i++) thing("engine_catapult_xp", -half * 0.84, deep * (0.72 - i * 0.34), 0.62);
  const over = u > 0.8;
  for (const f of cast) {
    const way = f.ours ? 1 : -1, lost = f.ours ? !b.won : b.won, down = u >= f.falls, wob = hash(f.seed, 41);
    const bow = f.kind === "bow", horse = f.kind === "horse", d = f.row * deep * 0.5 + deep * 0.14;
    const start = (bow ? 0.82 : horse ? 0.72 : f.kind === "militia" ? 0.6 : 0.5) * half * (0.9 + wob * 0.2), clash = 0.12 + wob * 0.85;
    const enter = ease(u / 0.16), go = bow ? 0 : ease((u - (horse ? 0.26 : 0.18)) / (horse ? 0.18 : 0.24));
    const when = Math.min(u, f.falls);
    let gap = start + (1 - enter) * half * 0.8 - (start - clash) * go;
    // Horses ride through, wheel and come again.
    if (horse && when > 0.44) gap -= Math.sin((when - 0.44) * 22 + f.seed) * 0.55;
    let s = -way * gap, face = way;
    const busy = u > 0.42 && u <= 0.8;
    if (horse && busy) face = Math.cos((when - 0.44) * 22 + f.seed) >= 0 ? way : -way;
    const flee = over && lost && !down ? (u - 0.8) / 0.2 : 0;
    if (flee) { s -= way * flee * half * 1.5; face = -way; }
    const [fx, fy] = face > 0 ? (flee ? [0, -1] : [1, 0]) : flee ? [-1, 0] : [0, 1];
    const moving = u < 0.16 || (!bow && u < 0.42), [x, y] = px(s, d);
    if (horse) {
      // A fallen rider's horse runs home without them.
      const off = down ? (u - f.falls) / 0.25 : 0;
      if (off < 1.6) objs.push({ d, draw: () => drawHorse(ctx, down ? "horse" : f.ours ? "lancer" : "raider", ...at(down ? s - way * off * half * 1.4 : s, d), ...(down ? (way > 0 ? [-1, 0] : [0, -1]) as [number, number] : [fx, fy] as [number, number]), over && !lost && !down ? 0 : t + f.seed * 90, 130) });
      continue;
    }
    const who = f.kind === "militia" ? VILLAGERS[f.seed % 4] : f.ours ? WHO.ours[f.kind] : WHO.theirs[f.kind];
    objs.push({ d: down ? d - 0.2 : d, draw: () => {
      if (f.kind === "militia") {
        if (down) return;
        drawCharacter(ctx, who, flee || moving ? "walk" : over ? "idle" : "chop", fx, fy, t * (flee ? 1.6 : 1) + f.seed * 170, x, y);
      } else if (down) drawCharacter(ctx, who, "fall", fx, fy, (u - f.falls) * BATTLE_MS, x, y);
      else drawCharacter(ctx, who, flee ? "run" : moving ? (u < 0.16 ? "walk" : "run") : over ? "cheer" : bow || busy ? "chop" : "idle", fx, fy, t + f.seed * 170, x, y);
    } });
    // Dust where feet meet.
    if (busy && !bow && !down && f.seed % 3 === 0) {
      const p = (t / 900 + wob) % 1;
      objs.push({ d: d + 0.05, draw: () => { ctx.fillStyle = `rgba(205,185,140,${0.3 * (1 - p)})`; ctx.beginPath(); ctx.ellipse(x - way * 6 * p, y - p * 5, 5 + p * 9, 3 + p * 4, 0, 0, Math.PI * 2); ctx.fill(); } });
    }
    if (bow && !down && u > 0.18 && u < 0.78) {
      const p = ((t / 1150 + wob) % 1) * 1.5;
      if (p < 1) {
        const s1 = way * (0.25 + 0.4 * hash(f.seed, Math.floor(t / 1150 + wob))) * half, [ax, ay] = [x + way * 5, y - 13], [bx, by] = px(s1, d), lift = 34;
        const ox = ax + (bx - ax) * p, oy = ay + (by - ay) * p - lift * 4 * p * (1 - p), slope = Math.atan2(by - ay - lift * 4 * (1 - 2 * p), bx - ax);
        objs.push({ d: d + 0.3, draw: () => { ctx.save(); ctx.translate(ox, oy); ctx.rotate(slope); drawSpriteAt(ctx, "arrow", 0, 0); ctx.restore(); } });
      }
    }
  }
  objs.sort((p, q) => p.d - q.d);
  for (const o of objs) o.draw();
  ctx.restore();
}
