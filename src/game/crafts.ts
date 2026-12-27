// The pottery and the vineyard. Neither makes a good to store: crockery makes
// the homes round the pottery pay better, and wine keeps a festival going. Pure.

import { FESTIVAL_MS } from "./config";
import type { Building, GameState } from "./sim";

/** Homes with no more than this many tiles between them and a pottery eat off its plates. */
export const POT_REACH = 7;
export const potTax = (level: number) => 0.06 + 0.01 * level;
/** What wine adds to a festival's length at a vineyard level, up to WINE_MOST. */
export const wineLength = (level: number) => Math.min(WINE_MOST, 0.2 + 0.04 * level);
export const WINE_MOST = 0.6;

const works = (b: Building) => b.level >= 1 && (b.workers ?? 0) > 0 && !b.fire && !b.flood && !b.strike;
export const potteries = (s: GameState) => (s.resources.wood >= 1 && s.resources.stone >= 1 ? s.buildings.filter((b) => b.type === "pottery" && works(b)) : []);
/** The best vineyard with fruit to press and bottles to fill, by level; 0 for none. */
export const wineLevel = (s: GameState) => (s.resources.fruit >= 1 && s.resources.glass >= 1 ? s.buildings.reduce((n, b) => (b.type === "vineyard" && works(b) ? Math.max(n, b.level) : n), 0) : 0);
export const festivalLength = (s: GameState) => { const l = wineLevel(s); return Math.round(FESTIVAL_MS * (1 + (l ? wineLength(l) : 0))); };
