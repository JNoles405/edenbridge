import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOLDER_KEY, TownHold } from "./onetab";

/** Just enough of the Web Locks API for one lock: ifAvailable, steal and query. */
function fakeLocks() {
  let holder: { reject: (e: Error) => void } | null = null;
  const request = (_: string, o: LockOptions, cb: (l: Lock | null) => unknown) => new Promise((resolve, reject) => {
    queueMicrotask(() => {
      if (holder && !o.steal) return resolve(cb(null));
      holder?.reject(new Error("AbortError"));
      const me = { reject };
      holder = me;
      void Promise.resolve(cb({} as Lock)).then((v) => { if (holder === me) holder = null; resolve(v); });
    });
  });
  const query = async () => ({ held: holder ? [{ name: "edenbridge.town" }] : [] });
  return { request, query } as unknown as LockManager;
}

function browser(withLocks = true) {
  const data = new Map<string, string>();
  const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  const locks = withLocks ? fakeLocks() : undefined;
  return {
    data,
    open(id: string) {
      const page = { visible: true, hold: null as unknown as TownHold, close: () => {} };
      page.hold = new TownHold({ id, locks, storage, visible: () => page.visible });
      page.close = page.hold.subscribe(() => {});
      return page;
    },
  };
}
const settle = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

describe("one tab plays the town", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("a second tab pauses and may not save", async () => {
    const b = browser(), one = b.open("one");
    await settle();
    const two = b.open("two");
    await settle(2000);
    expect([one.hold.status, two.hold.status]).toEqual(["mine", "other"]);
    expect([one.hold.owns(), two.hold.owns()]).toEqual([true, false]);
  });

  it("Play here moves the town, and the first tab can take it back", async () => {
    const b = browser(), one = b.open("one");
    await settle();
    const two = b.open("two");
    await settle(2000);
    two.hold.take();
    await settle(3000);
    expect([one.hold.status, two.hold.status]).toEqual(["other", "mine"]);
    one.hold.take();
    await settle(3000);
    expect([one.hold.status, two.hold.status]).toEqual(["mine", "other"]);
  });

  it("a paused tab carries on when the other closes, but only once it is on screen", async () => {
    const b = browser(), one = b.open("one");
    await settle();
    const two = b.open("two");
    await settle(2000);
    two.visible = false;
    one.close();
    await settle(5000);
    expect(two.hold.status).toBe("other");
    two.visible = true;
    await settle(3100);
    expect(two.hold.status).toBe("mine");
  });

  it("reloading the playing tab does not hand the town to a paused one beside it", async () => {
    const b = browser(), one = b.open("one");
    await settle();
    const two = b.open("two");
    await settle(2000);
    one.close();
    await settle(1500);
    const again = b.open("one again");
    await settle(10_000);
    expect([again.hold.status, two.hold.status]).toEqual(["mine", "other"]);
  });

  it("a reload gets the town back although the old page lets go late", async () => {
    const b = browser(), old = b.open("old");
    await settle();
    const fresh = b.open("fresh");
    await settle(250);
    expect(fresh.hold.status).toBe("waiting");
    old.close();
    await settle(200);
    expect(fresh.hold.status).toBe("mine");
  });

  it("a tab that has not yet heard it lost the town still may not save", async () => {
    const b = browser(), one = b.open("one");
    await settle();
    b.data.set(HOLDER_KEY, "two");
    expect(one.hold.owns()).toBe(false);
    expect(one.hold.status).toBe("other");
  });

  it("clearing the storage does not pause the only tab", async () => {
    const b = browser(), one = b.open("one");
    await settle();
    b.data.clear();
    expect(one.hold.owns()).toBe(true);
  });

  it("without Web Locks the newest tab plays and the older one pauses at its next save", async () => {
    const b = browser(false), one = b.open("one"), two = b.open("two");
    await settle();
    expect([one.hold.owns(), two.hold.owns()]).toEqual([false, true]);
    await settle(5000);
    expect([one.hold.status, two.hold.status]).toEqual(["other", "mine"]);
  });
});
