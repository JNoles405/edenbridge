import { describe, expect, it } from "vitest";
import { newGame } from "./sim";
import { INVITE_GIFT, INVITE_HOST, INVITE_ROOTED, hearInvite, hostThanks, meetHost, readInvite, rootedDue, takeRooted } from "./invites";
import { inbox } from "./inbox";

const T0 = Date.UTC(2026, 0, 1);
const good = (r: ReturnType<typeof hearInvite>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("invites", () => {
  it("a new town is welcomed, then thanked again once its hall has grown", () => {
    const s = newGame(1, T0), heard = good(hearInvite(s, { owner: "ann", name: "Annford" }, T0));
    expect(s.invited).toBeUndefined();
    expect(inbox(heard).some((i) => i.id === "invited" && i.ask)).toBe(true);
    const met = good(meetHost(heard, { owner: "ann", name: "Annford", guild: { id: 1, name: "River Folk", tag: "RF" }, gift: true }, T0));
    expect(met.resources.coins - s.resources.coins).toBeCloseTo(INVITE_GIFT.coins!, 0);
    expect(met.invited?.guild?.tag).toBe("RF");
    expect(meetHost(met, { owner: "bea", name: "Beaham", gift: true }, T0).ok).toBe(false);
    expect(hearInvite(met, { owner: "bea", name: "Beaham" }, T0).ok).toBe(false);
    expect(takeRooted(met, T0).ok).toBe(false);
    const grown = structuredClone(met);
    grown.buildings.find((b) => b.type === "townhall")!.level = 2;
    expect(rootedDue(grown)).toBe(true);
    const rooted = good(takeRooted(grown, T0));
    expect(rooted.resources.coins - grown.resources.coins).toBeCloseTo(INVITE_ROOTED.coins!, 0);
    expect(takeRooted(rooted, T0).ok).toBe(false);
    expect(inbox(good(readInvite(rooted))).some((i) => i.id === "invited")).toBe(false);
  });

  it("an old town gets the introduction but no gifts", () => {
    const s = newGame(1, T0), met = good(meetHost(s, { owner: "ann", name: "Annford", gift: false }, T0));
    expect(met.resources.coins).toBeCloseTo(s.resources.coins, 0);
    met.buildings.find((b) => b.type === "townhall")!.level = 5;
    expect(rootedDue(met)).toBe(false);
  });

  it("the host is paid for each friend", () => {
    const s = newGame(1, T0), r = good(hostThanks(s, ["Beaham", "Cyton"], T0));
    expect(r.resources.coins - s.resources.coins).toBeCloseTo(2 * INVITE_HOST.coins, 0);
    expect(r.reputation).toBe(2 * INVITE_HOST.reputation);
    expect(hostThanks(s, [], T0).ok).toBe(false);
  });
});
