// The feasts of the year: four weeks of the real calendar (besides Midwinter,
// midwinter.ts) when the town is dressed for the day and somebody comes with a
// small story in four parts, one a day. Each part asks for something, and
// there are two ways to answer. Hear it to its end within the week and the
// town has a keepsake that cannot be had any other way. Pure: the dates come
// from `now` (UTC).

import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { ORDER_VALUE, type Resource, type ResourceBag } from "./config";
import { DAY_MS, dayOf, nextDayIn } from "./daily";
import { midwinterEdge } from "./midwinter";
import { contentmentOf } from "./mood";
import { scenarioOf } from "./scenarios";
import { advance, type GameState } from "./sim";

export type FeastId = "blossom" | "midsummer" | "moon" | "lantern";
export const FEAST_DAYS = 7, FEAST_TOWNHALL = 2;
const PAY = 1.8, REP = 3, LAST_REP = 10, MOOD = 3;

interface Way { say: string; wants: ResourceBag; then: string }
interface Scene { text: string; ways: [Way, Way] }
export interface FeastDay { name: string; icon: string; /** First day: month 0-11, day. */ from: [number, number]; blurb: string; keepsake: string; form: string; end: string; scenes: Scene[] }

export const FEASTS_OF_YEAR: Record<FeastId, FeastDay> = {
  blossom: {
    name: "The flower week", icon: "💐", from: [4, 1], blurb: "Barrows of flowers in every street, and a pole to dance round.", keepsake: "The May swing", form: "swing",
    end: "On the last night the ribbons came down, and the swing stayed up. Nobody has asked who it belongs to.",
    scenes: [
      { text: "A girl walks in from the hills with a branch of blossom taller than she is. “It wants a pole,” says Maybeth, and looks at the roof of the Town Hall.", ways: [
        { say: "Fell a tall straight fir", wants: { wood: 60 }, then: "It takes eleven people to stand it up, and one goat to nearly knock it down." },
        { say: "Have the carpenters turn one", wants: { planks: 22 }, then: "It is as smooth as a spoon. Maybeth ties the branch to the top herself." } ] },
      { text: "The pole is up, and nobody will be first to dance. They stand about and look at their boots. “They are hungry,” says Maybeth. “Nobody dances hungry.”", ways: [
        { say: "Bake for the whole green", wants: { bread: 40 }, then: "By the second loaf old Bram is dancing. By the third he is leading." },
        { say: "Fry fish by the pole", wants: { fish: 45 }, then: "The cats come first, then the children, and then there is no room left to stand." } ] },
      { text: "Two brothers who have not spoken since the flood have each brought a ribbon, and it is the same red. Neither will tie his next to the other's.", ways: [
        { say: "Build them a bench to sulk on", wants: { planks: 24 }, then: "It is a short bench. By sunset they are arguing about the flood, which is a kind of talking." },
        { say: "Set a stone between the two", wants: { stone: 50 }, then: "They lean on it, one each side. In the evening one of them passes the other a cup over the top." } ] },
      { text: "Maybeth must go: there is a valley further on with no blossom in it yet. “I need something to remember you by,” she says. “No. You do.” She has drawn it on the back of her hand: a seat for two.", ways: [
        { say: "Make it of good timber", wants: { planks: 34 }, then: "She is the first to sit in it. She is too short to touch the ground, and very pleased about it." },
        { say: "Make it of whole branches", wants: { wood: 95 }, then: "One of the branches is still alive. It will flower every May, whatever anybody does." } ] },
    ],
  },
  midsummer: {
    name: "Midsummer night", icon: "☀️", from: [5, 20], blurb: "A fire that must not go out, and wreaths to float on the river.", keepsake: "The sun that stayed up", form: "sunstone",
    end: "The shortest night came and went, and the fire was still in. The sun looked over the hill to see who had kept its place.",
    scenes: [
      { text: "“The sun is tired,” says a man with soot in his eyebrows. “All year up and down. On the shortest night somebody has to mind the light for it.” His name is Corvin, and he has brought one match.", ways: [
        { say: "Build him a proper fire", wants: { wood: 70 }, then: "He walks round it three times before he strikes the match. It would have been a pity to waste it." },
        { say: "Give him a ring of stones first", wants: { stone: 55 }, then: "“Somebody here has met a fire before,” says Corvin, and lays each stone twice." } ] },
      { text: "Seven wreaths go on the river tonight, one for each wish. Six are made. The seventh keeps falling apart, and it is the miller's daughter's, and she will not say what the wish is.", ways: [
        { say: "Weave it with straw", wants: { grain: 65 }, then: "It floats as far as the bend and stops there, as if it were waiting for somebody. She goes to see." },
        { say: "Give it a little raft", wants: { planks: 20 }, then: "It sails past all the others. She tells you the wish then, now that it cannot hear." } ] },
      { text: "In the deep of the night the watchers nod. Corvin has not slept for three days. “Sing,” he says, “or eat, but do not lie down.”", ways: [
        { say: "Bring out the bread", wants: { bread: 42 }, then: "They toast it on sticks and count the stars, and lose count, and start again. Nobody sleeps." },
        { say: "Bring out the smoked fish", wants: { fish: 50 }, then: "An owl comes for its share. It stays until morning, like a guest who does not want to be rude." } ] },
      { text: "It is a quarter to dawn, and the last log is thin. Corvin turns out his pockets. “Anything,” he says.", ways: [
        { say: "The woodpile, all of it", wants: { wood: 110 }, then: "It goes up like a shout. When the sun rises it looks, for a moment, second best." },
        { say: "Grandmother's good table", wants: { planks: 38 }, then: "“It wobbled,” says Grandmother. The flames are blue at the edges, where the polish was." } ] },
    ],
  },
  moon: {
    name: "The harvest moon", icon: "🌙", from: [8, 22], blurb: "Pumpkins at the gates, straw men in the fields, and a table laid for the moon.", keepsake: "The hare in the moon", form: "hare",
    end: "The moon went down behind the mill with a full plate. In the grass by the table was a round, flattened place, and it was still warm.",
    scenes: [
      { text: "Every plate on the long table is full but one. “That is the moon's,” says the oldest farmer, Aud. “It lights the whole harvest and nobody ever thanks it.” There is no table big enough for the guest.", ways: [
        { say: "Build a longer one", wants: { planks: 24 }, then: "It runs from the well to the bakery door. The cat walks along it to make sure of it." },
        { say: "Lay it on millstones", wants: { stone: 55 }, then: "It will never be moved again, says Aud, so it had better be a good party." } ] },
      { text: "In the morning the moon's plate is empty. Everybody looks at the dog. The dog looks at the field, where the barley is moving, and there is no wind.", ways: [
        { say: "Fill the plate again", wants: { bread: 42 }, then: "You sit up to watch. At midnight you blink, once, and the plate is clean." },
        { say: "Leave a sheaf beside it", wants: { grain: 70 }, then: "In the morning the sheaf is a nest. Whoever slept in it folded it very neatly." } ] },
      { text: "There are tracks: two long, two short. “Hare,” says Aud. “The one that lives up there. It has come down, and now it cannot get home.” The straw men have all turned to face the hill.", ways: [
        { say: "Raise a tower of straw", wants: { grain: 80 }, then: "From the top you could nearly touch it. In the night something light goes up, and does not come down." },
        { say: "Raise a ladder", wants: { wood: 85 }, then: "Forty rungs. The dew lies on every one in the morning, but for thirty-nine small dry places." } ] },
      { text: "Tonight the moon rises enormous and orange, and there is a shape in it, asleep. Aud takes off her hat. “It ought to know it can come again,” she says.", ways: [
        { say: "Carve it in stone", wants: { stone: 95 }, then: "The mason works from memory, and swears that he never saw it. He has got the ears exactly right." },
        { say: "Carve it in fine wood, and gild it", wants: { planks: 38 }, then: "They hang a small gold star beside it, so that it will know which window is ours." } ] },
    ],
  },
  lantern: {
    name: "Lantern night", icon: "🏮", from: [10, 5], blurb: "A light at every corner, for whoever is still on the road.", keepsake: "The light that came home", form: "stonelight",
    end: "There is a lamp on the river stairs now that nobody lights. It is lit every evening all the same.",
    scenes: [
      { text: "The evenings are long, and Wen the ferryman is late. His wife, Ilse, has put a lamp in the window. “One lamp looks like any window,” she says. “He has to know that it is us.”", ways: [
        { say: "Put up posts for more lamps", wants: { wood: 65 }, then: "By the end of the week you could read a letter in any street in town. Several people do." },
        { say: "Make frames for paper ones", wants: { planks: 22 }, then: "The children paint them. There are fish, and moons, and one very good likeness of the mayor." } ] },
      { text: "A peddler has come down the river road. He saw a boat, he says, a day behind him, going round and round in the fog. He is blue with cold, and he will not sit down.", ways: [
        { say: "Hot bread, and then talk", wants: { bread: 42 }, then: "With his mouth full he remembers the bend, and the dead willow. It is only nine miles." },
        { say: "Fish soup, a whole pot", wants: { fish: 50 }, then: "He draws you the river on the table with the spoon. Ilse puts her finger on one place, and leaves it there." } ] },
      { text: "“Then we send the light to him,” says Ilse. She has folded a boat out of a love letter. It is a very small boat. The river is very wide.", ways: [
        { say: "Build a hundred little rafts", wants: { planks: 30 }, then: "They go round the bend together, all alight, like a town going for a walk." },
        { say: "Light a beacon on the stones", wants: { stone: 75 }, then: "The fog turns gold as far as the mill. Somewhere out in it, a dog barks twice." } ] },
      { text: "In the smallest hour there is a knock of wood on stone. It is a ferry, and at the front of it stands a paper boat with a candle in it, still burning. “I followed this,” says Wen. “It seemed to know the way.”", ways: [
        { say: "Give the light a house of stone", wants: { stone: 100 }, then: "The candle is a stub no longer than a thumb. It has not burned down since." },
        { say: "Give the light a feast", wants: { bread: 62 }, then: "It sits at the head of the table, between Ilse and Wen, and everybody is careful not to breathe on it." } ] },
    ],
  },
};
export const FEAST_IDS = Object.keys(FEASTS_OF_YEAR) as FeastId[];

export interface HeldFeast { id: FeastId; year: number; /** Which way each part went. */ ways: number[]; /** The day of the last one. */ last: number }

const starts = (id: FeastId, year: number) => Date.UTC(year, ...FEASTS_OF_YEAR[id].from);
/** The feast on now, its year and its end. */
export function feastOn(now: number): { id: FeastId; year: number; at: number; ends: number } | null {
  const year = new Date(now).getUTCFullYear();
  for (const id of FEAST_IDS) { const at = starts(id, year); if (now >= at && now < at + FEAST_DAYS * DAY_MS) return { id, year, at, ends: at + FEAST_DAYS * DAY_MS }; }
  return null;
}
export interface YearDay { id: FeastId | "midwinter"; at: number; ends: number; on: boolean }
/** The year's feasts from now on, the next one (or the one that is on) first. */
export function yearAhead(now: number): YearDay[] {
  const y = new Date(now).getUTCFullYear(), mid = midwinterEdge(now);
  const out: YearDay[] = FEAST_IDS.map((id) => { const at = starts(id, y), ends = at + FEAST_DAYS * DAY_MS, next = now < ends ? at : starts(id, y + 1); return { id, at: next, ends: next + FEAST_DAYS * DAY_MS, on: now >= next }; });
  out.push(mid.open ? { id: "midwinter", at: now, ends: mid.at, on: true } : { id: "midwinter", at: mid.at, ends: mid.at + 16 * DAY_MS, on: false });
  return out.sort((a, b) => a.at - b.at);
}

/** What has been heard of the feast that is on. */
export function heldNow(s: GameState, now: number): HeldFeast | null {
  const f = feastOn(now);
  return f && (s.feast?.id === f.id && s.feast.year === f.year ? s.feast : { id: f.id, year: f.year, ways: [], last: -1 });
}
const hallOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
/** What an answer asks of a town of this size, and what comes back. */
export function wayCost(s: GameState, w: Way): { wants: ResourceBag; coins: number } {
  const k = 0.5 + 0.5 * hallOf(s), wants = Object.fromEntries(Object.entries(w.wants).map(([r, v]) => [r, Math.round((v as number) * k)])) as ResourceBag;
  return { wants, coins: Math.round(Object.entries(wants).reduce((n, [r, v]) => n + (v as number) * (ORDER_VALUE[r as Resource] ?? 1), 0) * PAY) };
}
/** Why the next part cannot be answered now, or null. */
export function feastBlocker(s: GameState, now: number): string | null {
  const h = heldNow(s, now);
  if (!h) return "No feast is on";
  if (s.challenge || scenarioOf(s)) return "Feasts are for your own town";
  if (hallOf(s) < FEAST_TOWNHALL) return `Needs Town Hall ${FEAST_TOWNHALL}`;
  if (h.ways.length >= FEASTS_OF_YEAR[h.id].scenes.length) return "The story has been told";
  return h.last === dayOf(now, s) ? `The story goes on ${nextDayIn(now, s)}` : null;
}
/** Enough days left to hear it all? */
export const inTime = (s: GameState, now: number) => { const f = feastOn(now), h = heldNow(s, now); return !f || !h || FEASTS_OF_YEAR[h.id].scenes.length - h.ways.length <= dayOf(f.ends - 1, s) - dayOf(now, s) + (h.last === dayOf(now, s) ? 0 : 1); };

export function answerFeast(state: GameState, way: number, now: number): Result {
  const s = structuredClone(advance(state, now)), why = feastBlocker(s, now);
  if (why) return { ok: false, error: why };
  if (way !== 0 && way !== 1) return { ok: false, error: "That is not an answer" };
  const h = structuredClone(heldNow(s, now)!), f = FEASTS_OF_YEAR[h.id], { wants, coins } = wayCost(s, f.scenes[h.ways.length].ways[way]);
  if (!canAfford(s.resources, wants)) return { ok: false, error: "Not enough goods" };
  for (const [r, v] of Object.entries(wants) as [Resource, number][]) s.resources[r] -= v;
  s.resources.coins += coins;
  h.ways.push(way);
  h.last = dayOf(now, s);
  s.feast = h;
  const last = h.ways.length === f.scenes.length;
  s.reputation = (s.reputation ?? 0) + (last ? LAST_REP : REP);
  s.contentment = Math.min(100, contentmentOf(s) + MOOD);
  if (last) {
    const first = !s.keepsakes?.[h.id];
    s.keepsakes = { ...s.keepsakes, [h.id]: s.keepsakes?.[h.id] ?? h.year };
    chronicle(s, now, first ? `${f.name}: ${f.end}` : `${f.name} was kept again, as it was in ${s.keepsakes[h.id]}.`);
  }
  return { ok: true, state: s };
}
