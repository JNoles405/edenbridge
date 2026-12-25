import { describe, expect, it } from "vitest";
import { newGame, analyze, type GameState } from "./sim";
import { alongStreet, dressBeauty, dressPlan, dressUp, FORMS, formOf, keepPrizes, setForm } from "./looks";

const T = 1_700_000_000_000;
/** Two cottages on one street, a third on its own, and a statue. */
function town(): GameState {
  const s = newGame(7, T);
  s.resources.coins = 5000;
  const hall = s.buildings.find((b) => b.type === "townhall")!;
  s.buildings = [hall];
  const add = (type: "house" | "road" | "statue" | "ornament", x: number, y: number) => { s.buildings.push({ id: s.nextId, type, level: 1, x, y, ...(type === "house" ? {} : {}) }); return s.nextId++; };
  for (let x = 2; x < 8; x++) add("road", x, 4);
  add("house", 2, 2); add("house", 5, 5); add("house", 12, 2); add("statue", 14, 6); add("ornament", 15, 8);
  return s;
}
const homes = (s: GameState) => s.buildings.filter((b) => b.type === "house");
const ok = (r: ReturnType<typeof dressUp>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("looks", () => {
  it("paints one roof, a street, or every cottage", () => {
    const s = town(), [a, b, c] = homes(s), an = analyze(s);
    expect(alongStreet(s, an, a.id).filter((o) => o.type === "house").map((o) => o.id)).toEqual([a.id, b.id]);
    expect(dressPlan(s, an, a.id, "roof", { roof: "teal" }, "one").ids).toEqual([a.id]);
    expect(dressPlan(s, an, a.id, "roof", { roof: "teal" }, "kind").ids).toEqual([a.id, b.id, c.id]);
    const plan = dressPlan(s, an, a.id, "roof", { roof: "teal" }, "street"), next = ok(dressUp(s, a.id, "roof", { roof: "teal" }, "street", T));
    expect(homes(next).map((h) => h.dress?.roof)).toEqual(["teal", "teal", undefined]);
    expect(s.resources.coins - next.resources.coins).toBeCloseTo(plan.coins, 0);
    expect(homes(s)[0].dress).toBeUndefined();
    expect(dressUp(next, a.id, "roof", { roof: "teal" }, "street", T).ok).toBe(false);
  });
  it("takes a look off for nothing, and leaves the rest", () => {
    const s = town(), [a] = homes(s);
    let n = ok(dressUp(s, a.id, "roof", { roof: "rose" }, "one", T));
    n = ok(dressUp(n, a.id, "flag", { flag: "pole", hue: "honey" }, "one", T));
    expect(dressBeauty(n)).toBeGreaterThan(0);
    const coins = n.resources.coins;
    n = ok(dressUp(n, a.id, "flag", {}, "one", T));
    expect(homes(n)[0].dress).toEqual({ roof: "rose" });
    expect(n.resources.coins).toBeCloseTo(coins, 5);
    n = ok(dressUp(n, a.id, "roof", {}, "one", T));
    expect(homes(n)[0].dress).toBeUndefined();
  });
  it("refuses looks it does not know", () => {
    const s = town(), [a] = homes(s);
    expect(dressUp(s, a.id, "roof", { roof: "toString" as never }, "one", T).ok).toBe(false);
    expect(dressUp(s, a.id, "flag", { flag: "pole" }, "one", T).ok).toBe(false);
  });
  it("carves a new figure, and keeps a prize for those who won it", () => {
    const s = town(), st = s.buildings.find((b) => b.type === "statue")!, orn = s.buildings.find((b) => b.type === "ornament")!;
    const n = ok(setForm(s, st.id, "lion", T));
    expect(formOf(n.buildings.find((b) => b.id === st.id)!)!.form.key).toBe("statue_lion");
    expect(setForm(s, orn.id, "ark", T).ok).toBe(false);
    expect(setForm(keepPrizes(s, ["drowned"]), orn.id, "ark", T).ok).toBe(true);
    expect(setForm(s, orn.id, "constructor", T).ok).toBe(false);
    for (const all of Object.values(FORMS)) for (const f of Object.values(all!)) expect(f.name).toBeTruthy();
  });
});
