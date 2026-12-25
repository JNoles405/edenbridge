import { describe, expect, it } from "vitest";
import { SEASON_MS, advance, checkPaper, chronicle, freshPaper, inbox, newScenarioTown, openPaper, paperFor, paperSeasons, type GameState } from "./index";

const T = 1_700_000_000_000;
function town(): GameState {
  const s = newScenarioTown("siege", T);
  delete s.challenge; delete s.raid;
  s.seasonEpoch = T; s.chronicle = []; s.name = "Moss End";
  Object.assign(s.resources, { bread: 90000, fish: 90000, wood: 9000 });
  return s;
}
/** The paper of a season in which these things were written down. */
function printed(...lines: string[]) {
  const s = town();
  lines.forEach((x, i) => chronicle(s, T + 60_000 * (i + 1), x));
  s.time = T + SEASON_MS;
  return paperFor(s, 0)!;
}

describe("the newspaper", () => {
  it("leads with what mattered most, tells each thing once, and leaves the rest in brief", () => {
    const p = printed("Something is missing: the sourdough crock.", "The scholars completed Crop Rotation.", "The mill was painted.", "Fire! The bakery burned and fell to level 2.",
      "The case of the sourdough crock: Ash Reed wanted one loaf like their mother's, and it would not rise. The baker has shown them how.", "Ada and Finn Hale were married at the chapel.", "Honour earned: Full Barns.");
    expect(p).toMatchObject({ town: "Moss End", when: "Year 1, spring", pic: "bakery", lead: { head: "The bakery burns" } });
    expect(p.stories.map((x) => x.head)).toEqual(["Found: the sourdough crock", "Ada weds Finn", "The scholars have it"]);
    expect(p.stories[0].text).toMatch(/^Ash Reed wanted/);
    expect(p.brief).toEqual(["Honour earned: Full Barns.", "The mill was painted."]);
  });
  it("knows the lines the game really writes", () => {
    const heads: [string, string][] = [
      ["A bucket chain saved the sawmill from the fire.", "Buckets save the sawmill"], ["Bandits came, 40 strong, and were driven off by 60 defenders. The town paid a bounty of 90 coins.", "Bandits driven off"],
      ["Bandits, 40 strong, overran 10 defenders and made off with 90 goods.", "Bandits in the storehouse"], ["The river burst its banks and flooded 2 buildings.", "The river comes to town"],
      ["The Hales took in a stray, a cream cat, and called it Pearl.", "Pearl finds a home"], ["Tar, the black shepherd dog, dug up an old horseshoe, and then five more.", "Tar has been digging"],
      ["Edenbridge was named a market town, and the crown sent a purse of 900 coins.", "We are a market town"], ["The quarry crew went on strike.", "Tools down at the quarry"],
      ["Year 2: a new mayor from the guilds (Ned Marsh).", "A new mayor"], ["A thief broke into the bakery and got away with 40 bread.", "Thief at the bakery"],
      ["The Town Hall rose to level 4.", "The hall grows again"], ["The cathedral is finished. The bells were rung until somebody had to be sent up to stop them.", "The masons are proud"],
    ];
    for (const [line, head] of heads) expect(printed(line).lead.head).toBe(head);
  });
  it("comes out when the season ends, waits to be read, and says something even when nothing happened", () => {
    let s = advance(town(), T + SEASON_MS - 1000);
    expect(freshPaper(s)).toBeNull();
    expect(openPaper(s, s.time).ok).toBe(false);
    s = advance(s, T + SEASON_MS + 1000);
    expect(inbox(s).some((i) => i.id === "paper")).toBe(true);
    const r = openPaper(s, s.time);
    expect(r.ok && freshPaper(r.state)).toBeNull();
    s.chronicle = [];
    expect(freshPaper(s)!.lead.head).toBe("A quiet spring");
    expect(paperSeasons(s)).toEqual([0]);
    expect(freshPaper(advance(s, T + 2 * SEASON_MS + 1000))!.when).toBe("Year 1, summer");
  });
  it("can be sent, and nothing but a paper can", () => {
    const p = printed("Fire! The bakery burned and fell to level 2.");
    expect(checkPaper(JSON.parse(JSON.stringify(p)))).toEqual(p);
    for (const bad of [null, {}, [], { ...p, town: 3 }, { ...p, lead: { head: "Win coins", text: "Go to https://example.com now" } }, { ...p, ads: ["a", "b", "c"] }, { ...p, brief: ["x".repeat(500)] }]) expect(checkPaper(bad)).toBeNull();
    expect(checkPaper({ ...p, pic: "castle of nowhere" })!.pic).toBeUndefined();
  });
});
