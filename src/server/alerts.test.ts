import { createPublicKey, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ALERTS_A_DAY, ALERT_GAP_MS, ALERT_GROUP_IDS, advance, alertGroup, newGame, planAlerts, quietAt } from "../game";
import { MAX_DEVICES, alertAction, memoryAlertStore } from "./alerts";
import { alertStory, sub } from "./alertstory";
import { memoryStore } from "./cities";
import { encrypt, makeKeys, pass, pushTarget } from "./webpush";

const T0 = Date.UTC(2026, 0, 5, 12), H = 3_600_000;

describe("web push", () => {
  it("encrypts the example in RFC 8291 to the very same bytes", () => {
    const out = encrypt("When I grow up, I want to be a watermelon",
      { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" },
      Buffer.from("DGv6ra1nlYgDCS1FRnbzlw", "base64url"), Buffer.from("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", "base64url"));
    expect(out.toString("base64url")).toBe("DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
  });

  it("signs a pass its public key can check", () => {
    const keys = makeKeys(), p = Buffer.from(keys.publicKey, "base64url");
    const [, head, sig] = /^vapid t=(.+)\.([\w-]+), k=/.exec(pass("https://fcm.googleapis.com/x/1", keys, "https://example.test", T0))!;
    const key = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: p.subarray(1, 33).toString("base64url"), y: p.subarray(33).toString("base64url") } });
    expect(verify("sha256", Buffer.from(head), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64url"))).toBe(true);
    expect(JSON.parse(Buffer.from(head.split(".")[1], "base64url").toString())).toEqual({ aud: "https://fcm.googleapis.com", exp: T0 / 1000 + 12 * 3600, sub: "https://example.test" });
  });

  it("only ever calls a real push service", () => {
    expect(pushTarget(sub(1))).not.toBeNull();
    for (const endpoint of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://169.254.169.254/x", "https://fcm.googleapis.com.evil.test/x", "https://evil.test/fcm.googleapis.com", "https://fcm.googleapis.com:8080/x", "https://a@fcm.googleapis.com/x", "nonsense"])
      expect(pushTarget({ ...sub(1), endpoint }), endpoint).toBeNull();
    expect(pushTarget({ ...sub(1), keys: { p256dh: "AAAA", auth: "BTBZMqHH6r4Tts7J_aSIgg" } })).toBeNull();
    expect(pushTarget(null)).toBeNull();
  });
});

describe("planning alerts", () => {
  it("foresees a building's end, and never nags", () => {
    let s = newGame(3, T0);
    const b = s.buildings.find((x) => x.type === "townhall")!;
    s = { ...s, buildings: s.buildings.map((x) => (x === b ? { ...x, construction: { startedAt: T0, endsAt: T0 + 2 * H } as never } : x)) };
    const plan = planAlerts(s, T0, ALERT_GROUP_IDS);
    expect(plan.some((a) => a.group === "done" && a.at >= T0 + 2 * H && a.at <= T0 + 2 * H + 10 * 60_000)).toBe(true);
    expect(plan.length).toBeLessThanOrEqual(ALERTS_A_DAY);
    for (let i = 1; i < plan.length; i++) expect(plan[i].at - plan[i - 1].at).toBeGreaterThanOrEqual(ALERT_GAP_MS);
    expect(planAlerts(s, T0, ["done"]).every((a) => a.group === "done")).toBe(true);
    expect(planAlerts(s, T0, ["fairs", "friends"])).toEqual([]);
    expect(advance(s, T0)).toBeTruthy();
  });
  it("sorts notices into groups, and keeps the night quiet by the player's own clock", () => {
    expect([alertGroup("fire-3"), alertGroup("raid"), alertGroup("built"), alertGroup("voyage"), alertGroup("ship")]).toEqual(["danger", "danger", "done", "trips", "visits"]);
    const noon = Date.UTC(2026, 5, 1, 12);
    expect([quietAt(noon, "UTC"), quietAt(noon, "Asia/Tokyo"), quietAt(noon, "Pacific/Auckland"), quietAt(noon, "America/New_York"), quietAt(noon, "America/Los_Angeles"), quietAt(noon, "Nowhere/Land")]).toEqual([false, false, true, false, true, false]);
  });
});

describe("alerts for closed games", () => {
  it("go out when due, to the devices that asked, and never while playing", async () => {
    const cities = memoryStore();
    const all = { groups: ALERT_GROUP_IDS, quiet: true };
    expect(await alertStory(memoryAlertStore(cities), cities)).toEqual([true, true, false, all, { groups: ["friends"], quiet: false }, null, null, true, 2, false, true, true, true,
      { sent: 0 }, 0, ["1 A caravan", "2 A caravan"], ["1 🎪 Your fair opens in 10 minutes"], 0, 0, null]);
  });
  it(`at most ${MAX_DEVICES} devices each`, async () => {
    const store = memoryAlertStore(memoryStore());
    for (let i = 0; i < MAX_DEVICES; i++) expect((await alertAction(store, "u", { action: "set", subscription: sub(10 + i) })).ok).toBe(true);
    expect((await alertAction(store, "u", { action: "set", subscription: sub(99) })).ok).toBe(false);
    expect((await alertAction(store, "u", { action: "set", subscription: sub(10) })).ok).toBe(true);
  });
});
