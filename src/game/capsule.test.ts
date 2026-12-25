import { describe, expect, it } from "vitest";
import { BOOK_REPUTATION, CAPSULE_MS, DOLL_MOOD, PURSE_COINS, SEASON_MS, advance, buryCapsule, capsuleNews, dollMood, migrate, newGame, openCapsule, townThen, type GameState } from "./index";
import { runCommand } from "../server/commands";

const T0 = 1_750_000_000_000;
const town = (): GameState => { const s = newGame(7, T0); s.buildings.find((b) => b.type === "townhall")!.level = 5; s.buildings.push({ id: 900, type: "statue", level: 2, x: 0, y: 0, form: "lion" }); return s; };
const must = (r: ReturnType<typeof openCapsule>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the time capsule", () => {
  it("keeps the town as it stood, through a save, for a year", () => {
    const s = town();
    expect(capsuleNews(newGame(7, T0), T0)).toBeNull();
    expect(capsuleNews(s, T0)).toBe("bury");
    expect(buryCapsule(s, "   ", "purse", T0).ok).toBe(false);
    let b = must(buryCapsule(s, " Hello, whoever you are ", "purse", T0));
    expect(b.capsule!.note).toBe("Hello, whoever you are");
    expect(capsuleNews(b, T0)).toBeNull();
    expect(buryCapsule(b, "again", "book", T0).ok).toBe(false);
    expect(openCapsule(b, T0 + CAPSULE_MS - 1).ok).toBe(false);
    b = migrate(JSON.parse(JSON.stringify(b)));
    b.buildings = b.buildings.filter((x) => x.id !== 900);
    const due = advance(b, T0 + CAPSULE_MS), up = must(openCapsule(b, T0 + CAPSULE_MS));
    expect(capsuleNews(due, T0 + CAPSULE_MS)).toBe("dig");
    expect(up.resources.coins - due.resources.coins).toBeCloseTo(5 * PURSE_COINS);
    const then = townThen(up, up.capsule!);
    expect(then.buildings).toEqual(s.buildings.filter((x) => x.level >= 1).map(({ id, type, x, y, level, form }) => ({ id, type, x, y, level, ...(form ? { form } : {}) })));
    expect(openCapsule(up, T0 + CAPSULE_MS).ok).toBe(false);
    expect(capsuleNews(up, T0 + CAPSULE_MS + 1)).toBeNull();
    expect(buryCapsule(up, "another", "book", T0 + CAPSULE_MS).ok).toBe(true);
  });
  it("gives back what was put in", () => {
    const t = T0 + CAPSULE_MS, open = (k: "book" | "doll") => must(openCapsule(must(buryCapsule(town(), "x", k, T0)), t));
    expect(open("book").reputation).toBe((advance(town(), t).reputation ?? 0) + BOOK_REPUTATION);
    expect(dollMood(open("doll"), t)).toBe(DOLL_MOOD);
    expect(dollMood(open("doll"), t + SEASON_MS)).toBe(0);
  });
  it("takes nothing silly from the wire", () => {
    expect(runCommand(town(), "buryCapsule", ["x".repeat(500), "purse"], T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(town(), "buryCapsule", ["hello", "sword"], T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(town(), "buryCapsule", ["hello", "doll"], T0).ok).toBe(true);
  });
});
