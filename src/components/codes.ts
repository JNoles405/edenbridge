// Short codes to send to a friend: a street design or a scenario as one line of
// text, or the end of a link. The code is found inside whatever is pasted, so
// the whole message will do.

import { checkDesign, checkMade, checkPaper, type BuildingType, type Design, type Made, type Paper } from "@/game";
import { fromBase64Url, toBase64Url } from "./transfer";

export function toCode(prefix: string, value: unknown): string {
  return `${prefix}.${toBase64Url(new TextEncoder().encode(JSON.stringify(value)))}`;
}
export function fromCode(prefix: string, text: string): unknown {
  const m = new RegExp(`${prefix}\\.([A-Za-z0-9_-]+)`).exec(text);
  if (!m) return null;
  try { return JSON.parse(new TextDecoder().decode(fromBase64Url(m[1]))) as unknown; } catch { return null; }
}

const STREET = "STREET1";
/** Places are two letters each, base 36, gathered by kind. */
export function designCode(d: Design): string {
  const kinds: Record<string, string> = {};
  for (const [t, x, y] of d.parts) kinds[t] = (kinds[t] ?? "") + x.toString(36) + y.toString(36);
  return toCode(STREET, [d.name, d.w, d.h, kinds]);
}
export function readDesign(text: string): Design | null {
  const v = fromCode(STREET, text);
  if (!Array.isArray(v) || !v[3] || typeof v[3] !== "object") return null;
  const parts: Design["parts"] = [];
  for (const [t, at] of Object.entries(v[3] as Record<string, unknown>)) {
    if (typeof at !== "string" || at.length > 400) return null;
    for (let i = 0; i + 1 < at.length; i += 2) parts.push([t as BuildingType, parseInt(at[i], 36), parseInt(at[i + 1], 36)]);
  }
  return checkDesign({ name: v[0], w: v[1], h: v[2], parts });
}
export const designLink = (d: Design) => `${location.origin}/?street=${designCode(d)}`;

const TOWN = "TOWN1";
export const madeCode = (m: Made) => toCode(TOWN, [m.name, m.story, m.seed, m.land, m.season, m.minutes, m.town, m.hall, m.stores, m.trouble, m.every, m.force, m.bans, m.stars]);
export function readMade(text: string): Made | null {
  const v = fromCode(TOWN, text);
  if (!Array.isArray(v)) return null;
  const [name, story, seed, land, season, minutes, town, hall, stores, trouble, every, force, bans, stars] = v as unknown[];
  return checkMade({ name, story, seed, land, season, minutes, town, hall, stores, trouble, every, force, bans, stars });
}
export const madeLink = (m: Made) => `${location.origin}/?scenario=${madeCode(m)}`;

const PAPER = "PAPER1";
export const paperLink = (p: Paper) => `${location.origin}/?paper=${toCode(PAPER, p)}`;
export const readPaper = (text: string): Paper | null => checkPaper(fromCode(PAPER, text));
