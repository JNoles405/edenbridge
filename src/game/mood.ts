import { guildWonderMood, guildWonderWork } from "./guildwonders";
import { heirloomMood, heirloomOutputMult } from "./heirlooms";
import { stewardMood } from "./steward";
import { storyMood, storyOutputMult } from "./story";
import { trophyMood } from "./trophies";
import { hallMood } from "./hall";
import { gamesMood } from "./gamesday";
import { underMood } from "./under";
import { saleMood } from "./saleroom";
import { courtMood } from "./court";
import { starMood } from "./night";
import { bandMood } from "./band";
import { clockMood } from "./clock";
import { marshMult } from "./marsh";
import { letterMood, letterMult } from "./letters";
import { treasureMood } from "./treasure";
import { findsMood, findsMult } from "./finds";
import { friendsMood } from "./favours";
import { wishesMood } from "./wishes";
import { lanternMood } from "./lantern";
import { fieldMult } from "./fields";
import { parkMood } from "./animals";
import { worksMood } from "./works";
import { wonderMood } from "./wonders";
import { disasterMult } from "./omens";
import { lawMoods, lawWorkMult } from "./laws";
import { specBeauty, specMood } from "./specs";
import { dressBeauty } from "./looks";
import { councilWorkMult } from "./council";
import { mayorWorkMult } from "./factions";
import { siteMult, springMood } from "./explore";
import { WORLD_EVENTS, worldEventAt, worldMood, worldOutputMult } from "./worldevents";
import { weatherMult } from "./weather";
import { rushMood } from "./pace";
import { pathMood } from "./paths";
import { landMult } from "./lands";
import { legacyMult } from "./legacy";
import { folkMood, folkMult } from "./townsfolk";
import { modifierMult } from "./dilemmas";
import {
  BUILDINGS, CONTENTMENT_BASE, CONTENTMENT_START, CONTENTMENT_TAU_MS, CONTENT_FED, CONTENT_HARMONY_CAP, CONTENT_HARMONY_PER,
  CONTENT_HUNGER, CONTENT_IDLE, CONTENT_PER_STRIKE,
  IDLE_GRACE, MOOD_BEST, MOOD_STEADY, MOOD_WORST, STRIKE_AFTER_MS, STRIKE_BELOW,
  STRIKE_ENDS_AT, STRIKE_PAY_PER_WORKER, CONTENT_PER_FIRE, CONTENT_PER_FLOOD, SILT_MULT, CONTENT_SICK, CONTENT_COLD, CONTENT_HEAT, CONTENT_SPRING, CONTENT_VARIED, BEAUTY_CAP, HEAT_SHADE, NIGHT_SHIFT_MULT, CONTENT_PER_SHIFT, NIGHT_SHIFT_MOOD_CAP, levelScale, isHome, SMOKE_MOOD, TREAT_GOODS, TREAT_MOOD, type Treat,
} from "./config";
import { seasonAt } from "./seasons";
import { stockMult } from "./livestock";
import { watchMoods } from "./watch";
import { PLAYS, showOn } from "./theatre";
import { lordWorkMult } from "./warlord";
import { festivalMood } from "./festival";
import { fairMood } from "./fairs";
import { familyMult, weddingMood } from "./weddings";
import { COMMON_LAW_MOOD, hasTech, techOutput, TOWN_CRIERS_MOOD } from "./research";
import { WOLF_MULT, wolvesAbout } from "./visitors";
import { chronicle } from "./chronicle";
import { skillMult } from "./school";
import { heroHere, heroMult, tavernMood } from "./heroes";
import { giftMood, giftMult } from "./apprentice";
import { ribbonMood } from "./bloom";
import { dollMood } from "./capsule";
import { DISHES, menuMood, menuMult, menuNow } from "./kitchen";
import { relicMood, relicMult } from "./relics";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, Building, GameState } from "./sim";
import { fineMood } from "./homes";

const TREAT_LABEL: Record<Treat, string> = { fruit: "Fresh fruit", honey: "Honey for the table", cheese: "Good cheese" };

export interface MoodFactor { label: string; value: number }

export const contentmentOf = (s: GameState) => s.contentment ?? CONTENTMENT_START;

/** Work speed at a mood: x1 in the steady band, up to MOOD_BEST at 100, down to MOOD_WORST at 0. */
export function workMult(c: number) {
  const [lo, hi] = MOOD_STEADY;
  if (c > hi) return 1 + (MOOD_BEST - 1) * (Math.min(100, c) - hi) / (100 - hi);
  if (c < lo) return MOOD_WORST + (1 - MOOD_WORST) * Math.max(0, c) / lo;
  return 1;
}

/**
 * What a building actually turns out relative to its report: 0 on strike, on fire or flooded,
 * the mood multiplier (times the season's, for farms and woodcutters) for
 * workplaces, 1 for homes and the Town Hall. `t` picks the season.
 */
export function outputMult(s: GameState, b: Building, t = s.time) {
  if (b.strike || b.fire || b.flood) return 0;
  if (!BUILDINGS[b.type].workers) return 1;
  const silt = b.silt !== undefined && t < b.silt ? SILT_MULT : 1;
  const wolves = b.type === "woodcutter" && wolvesAbout(s, t) && !heroHere(s, "ranger", t) ? WOLF_MULT : 1;
  const shift = b.nightShift ? NIGHT_SHIFT_MULT : 1;
  return workMult(contentmentOf(s)) * guildWonderWork(s) * lordWorkMult(s) * stockMult(s, b.type) * techOutput(s, b.type, seasonAt(s, t).index) * silt * (b.field ? fieldMult(s, b, t) : 1) * wolves * shift * skillMult(s, b.type) * weatherMult(s, b.type, t) * modifierMult(s, b.type, t) * legacyMult(s) * landMult(s, b.type) * folkMult(s, b.type) * familyMult(s, b.type) * letterMult(s, b.type) * disasterMult(s, b.type, t) * worldOutputMult(b.type, t) * lawWorkMult(s, !!BUILDINGS[b.type].consumes) * councilWorkMult(s) * siteMult(s, b) * mayorWorkMult(s, b.type) * marshMult(s, b) * storyOutputMult(s, b.type) * findsMult(s, b.type) * heirloomOutputMult(s, b.type) * heroMult(s, b.type, t) * relicMult(s, b.type) * menuMult(s, b.type, t) * giftMult(s, b.type);
}

/**
 * The parts of the town's target mood, for the simulation and the HUD alike.
 * `fed` is the share of the bread need met (1 when nobody needs bread);
 * `warm` the share of the winter firewood need met (1 outside winter).
 */
export function moodFactors(s: GameState, a: Analysis, fed: number, t: number, warm = 1): MoodFactor[] {
  const out: MoodFactor[] = [{ label: "Base", value: CONTENTMENT_BASE }];
  const beauty = s.buildings.reduce((n, b) => n + (b.level >= 1 ? BUILDINGS[b.type].beauty ?? 0 : 0), 0) + specBeauty(s) + dressBeauty(s);
  if (beauty > 0) out.push({ label: beauty >= BEAUTY_CAP ? "A beautiful town" : "Town beauty", value: Math.min(BEAUTY_CAP, beauty) });
  if (fineMood(s) > 0) out.push({ label: "Pride in fine streets", value: fineMood(s) });
  if (hasTech(s, "town_criers")) out.push({ label: "Town criers", value: TOWN_CRIERS_MOOD });
  if (hasTech(s, "common_law")) out.push({ label: "Common law", value: COMMON_LAW_MOOD });
  if (wonderMood(s)) out.push({ label: "Hanging Gardens", value: wonderMood(s) });
  if (pathMood(s)) out.push({ label: "Path of Faith", value: pathMood(s) });
  if (folkMood(s)) out.push({ label: "Sister Ada's blessing", value: folkMood(s) });
  out.push(...lawMoods(s));
  if (specMood(s)) out.push({ label: "Inns", value: specMood(s) });
  if (tavernMood(s, a)) out.push({ label: "Good company at the tavern", value: tavernMood(s, a) });
  if (menuMood(s, t)) out.push({ label: `On the menu: ${DISHES[menuNow(s, t)!].name.toLowerCase()}`, value: menuMood(s, t) });
  if (dollMood(s, t)) out.push({ label: "A rag doll, found again", value: dollMood(s, t) });
  if (ribbonMood(s, t)) out.push({ label: "A blue ribbon at the show", value: ribbonMood(s, t) });
  if (giftMood(s)) out.push({ label: "Good teachers", value: giftMood(s) });
  if (relicMood(s)) out.push({ label: "Saints in the museum", value: relicMood(s) });
  if (weddingMood(s, t)) out.push({ label: "A wedding today", value: weddingMood(s, t) });
  if (springMood(s)) out.push({ label: "Hot springs", value: springMood(s) });
  if (storyMood(s)) out.push({ label: "The town's story", value: storyMood(s) });
  if (stewardMood(s)) out.push({ label: "The steward's open door", value: stewardMood(s) });
  if (trophyMood(s)) out.push({ label: "Pride in the trophy hall", value: trophyMood(s) });
  out.push(...underMood(s, t));
  if (courtMood(s)) out.push({ label: "A fair court", value: courtMood(s) });
  if (starMood(s)) out.push({ label: "The stars by name", value: starMood(s) });
  if (saleMood(s)) out.push({ label: "Rarities to walk past", value: saleMood(s) });
  if (gamesMood(s, t)) out.push({ label: `We beat ${s.games!.last!.town} at the games`, value: gamesMood(s, t) });
  if (hallMood(s)) out.push({ label: "A handsome Great Hall", value: hallMood(s) });
  if (guildWonderMood(s)) out.push({ label: "The guild's Lantern Oak", value: guildWonderMood(s) });
  if (worksMood(s)) out.push({ label: "The cathedral", value: worksMood(s) });
  // An idle park (no road to it, say) cheers nobody.
  const park = s.buildings.find((b) => b.type === "park"), pleased = park && a.reports.get(park.id)?.connected ? parkMood(s) : 0;
  if (pleased) out.push({ label: "The animal park", value: pleased });
  if (friendsMood(s)) out.push({ label: "Friends among the neighbours", value: friendsMood(s) });
  if (lanternMood(s)) out.push({ label: "A good lantern market", value: lanternMood(s) });
  if (wishesMood(s)) out.push({ label: "Wishes come true", value: wishesMood(s) });
  if (findsMood(s)) out.push({ label: "Full baskets", value: findsMood(s) });
  if (letterMood(s)) out.push({ label: "Friends far away", value: letterMood(s) });
  if (treasureMood(s)) out.push({ label: "The lost treasures", value: treasureMood(s) });
  if (heirloomMood(s)) out.push({ label: "Family heirlooms", value: heirloomMood(s) });
  if (worldMood(t)) out.push({ label: WORLD_EVENTS[worldEventAt(t)!.id].name, value: worldMood(t) });
  let homes = 0, harmonySum = 0, unshaded = 0, smoky = 0, breadNeeded = false;
  for (const b of s.buildings) {
    const r = a.reports.get(b.id);
    if (!r?.active) continue;
    const residents = (BUILDINGS[b.type].residents ?? 0) * levelScale(b.level);
    if (isHome(b.type)) {
      homes += residents;
      harmonySum += r.harmony * residents;
      unshaded += (1 - Math.min(1, r.harmony / HEAT_SHADE)) * residents;
      if (r.smoke > 0) smoky += residents;
      if ((r.consumes.bread ?? 0) > 0) breadNeeded = true;
    }
  }
  if (breadNeeded) {
    const f = Math.max(0, Math.min(1, fed));
    out.push({ label: f >= 1 ? "Well fed" : `Food (${Math.round(f * 100)}% fed)`, value: CONTENT_FED * f + CONTENT_HUNGER * (1 - f) });
  }
  if (breadNeeded && s.varied) out.push({ label: "Varied food (bread and fish)", value: CONTENT_VARIED });
  if (homes > 0) for (const g of TREAT_GOODS) {
    const share = s.treats?.[g] ?? 0;
    if (share > 0.01) out.push({ label: TREAT_LABEL[g], value: TREAT_MOOD * share });
  }
  if (homes > 0) {
    out.push({ label: "Harmony at home", value: Math.min(CONTENT_HARMONY_CAP, (harmonySum / homes) * CONTENT_HARMONY_PER) });
    if (smoky > 0) out.push({ label: `Smoky homes (${Math.round((smoky / homes) * 100)}% of residents)`, value: SMOKE_MOOD * (smoky / homes) });
  }
  const season = seasonAt(s, t).season;
  if (season === "spring") out.push({ label: "Spring air", value: CONTENT_SPRING });
  if (season === "summer" && homes > 0 && unshaded > 0) {
    out.push({ label: `Summer heat (${Math.round((1 - unshaded / homes) * 100)}% shaded)`, value: CONTENT_HEAT * unshaded / homes });
  }
  if (season === "winter" && homes > 0) {
    const w = Math.max(0, Math.min(1, warm));
    out.push(w >= 1 ? { label: "Warm hearths", value: 0 } : { label: `Cold (${Math.round(w * 100)}% warm)`, value: CONTENT_COLD * (1 - w) });
  }
  const idle = Math.max(0, a.idle - IDLE_GRACE);
  if (idle > 0 && a.residents > 0) out.push({ label: "No work", value: CONTENT_IDLE * idle / a.residents });
  const strikes = s.buildings.filter((b) => b.strike).length;
  if (strikes) out.push({ label: strikes > 1 ? `${strikes} strikes` : "A strike", value: CONTENT_PER_STRIKE * strikes });
  if (a.sick > 0 && a.residents > 0) out.push({ label: `Sickness (${a.sick} ill)`, value: CONTENT_SICK * a.sick / a.residents });
  const shifts = s.buildings.filter((b) => b.nightShift && b.level >= 1).length;
  const rush = rushMood(s);
  if (rush) out.push({ label: rush.n > 1 ? `${rush.n} rushed workshops` : "A rushed workshop", value: rush.value });
  if (shifts) out.push({ label: shifts > 1 ? `${shifts} night shifts` : "A night shift", value: Math.max(NIGHT_SHIFT_MOOD_CAP, CONTENT_PER_SHIFT * shifts) });
  const fires = s.buildings.filter((b) => b.fire).length;
  if (fires) out.push({ label: fires > 1 ? `${fires} fires` : "A fire", value: CONTENT_PER_FIRE * fires });
  const floods = s.buildings.filter((b) => b.flood).length;
  if (floods) out.push({ label: floods > 1 ? `${floods} flooded` : "A flood", value: CONTENT_PER_FLOOD * floods });
  out.push(...watchMoods(s, t));
  const show = showOn(s, t);
  if (show) out.push({ label: `At the theatre: ${PLAYS[show.play].name}`, value: show.mood });
  if (bandMood(s, t)) out.push({ label: "Music on the green", value: bandMood(s, t) });
  if (clockMood(s)) out.push({ label: "The town clock", value: clockMood(s) });
  if (festivalMood(s, t)) out.push({ label: "Festival", value: festivalMood(s, t) });
  if (fairMood(s, t)) out.push({ label: "A fair on the green", value: fairMood(s, t) });
  return out;
}

export const moodTarget = (f: MoodFactor[]) => Math.max(0, Math.min(100, f.reduce((n, x) => n + x.value, 0)));

/**
 * Move the mood `dt` ms toward its target, then start or end strikes.
 * Called by step() after production; mutates `s`.
 */
export function stepMood(s: GameState, a: Analysis, fed: number, t: number, dt: number, warm = 1) {
  const target = moodTarget(moodFactors(s, a, fed, t, warm));
  const c0 = contentmentOf(s);
  // Exact exponential approach, so one long step equals many short ones while the target holds.
  const c = target + (c0 - target) * Math.exp(-dt / CONTENTMENT_TAU_MS);
  s.contentment = c;
  s.fed = fed;
  s.warm = warm;

  if (c >= STRIKE_ENDS_AT) {
    for (const b of s.buildings) delete b.strike;
  }
  if (c < STRIKE_BELOW && !hasTech(s, "common_law")) {
    s.grievance = (s.grievance ?? 0) + dt;
    if (s.grievance >= STRIKE_AFTER_MS) {
      s.grievance = 0;
      // The biggest working crew walks out first (ties: the oldest building).
      let pick: Building | null = null, most = 0;
      for (const b of s.buildings) {
        const staffed = a.reports.get(b.id)?.staffed ?? 0;
        if (!b.strike && staffed > most) { pick = b; most = staffed; }
      }
      if (pick) {
        pick.strike = { since: t + dt };
        chronicle(s, t + dt, `The ${BUILDINGS[pick.type].name.toLowerCase()} crew went on strike.`);
      }
    }
  } else {
    s.grievance = 0;
  }
}

/** Coins that settle a strike at once. */
export function strikePay(a: Analysis, b: Building) {
  return STRIKE_PAY_PER_WORKER * Math.max(1, a.reports.get(b.id)?.staffed ?? 0);
}


