import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { drawn } from "./glyph";

const read = (f: string) => readFileSync(`src/game/${f}.ts`, "utf8");

describe("the notices' icons", () => {
  it("has a gold drawing for everything a notice can carry", () => {
    const found = new Set<string>();
    // What inbox.ts writes itself, then the lists it reads an icon from.
    for (const l of read("inbox").split("\n").filter((x) => /\badd\("/.test(x))) for (const m of l.matchAll(/"(\p{Extended_Pictographic}\uFE0F?)"/gu)) found.add(m[1]);
    for (const f of ["visitors", "dilemmas", "story", "townsfolk", "vale", "weddings", "pets", "scenarios", "expeditions", "advisor", "omens", "worldevents"]) for (const m of read(f).matchAll(/icon: (?:[^"\n]*\? )?"([^"]+)"(?: : "([^"]+)")?/g)) for (const e of m.slice(1)) if (e) found.add(e);
    for (const m of read("warlord").matchAll(/LORD = .*icon: "([^"]+)"/g)) found.add(m[1]);
    expect(found.size).toBeGreaterThan(50);
    expect([...found].filter((e) => !drawn(e))).toEqual([]);
  });
});
