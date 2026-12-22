// One tab at a time plays the town. Every tab saves its own copy each second,
// so two open tabs would overwrite each other. The tab that plays holds a Web
// Lock, which the browser frees by itself when the tab closes or crashes, and
// writes its id to localStorage. The id is what `ownsTown` checks before each
// save: unlike losing the lock, it is seen at once, even by a tab that was
// frozen in the background and wakes up hours later.

export type Hold = "waiting" | "mine" | "other";

const LOCK = "edenbridge.town";
export const HOLDER_KEY = "edenbridge.tab.v1";
/** A reload can ask for the lock before the old page has let go of it, so ask a few times before giving up. */
const QUICK_TRIES = 6, QUICK_MS = 100;
/** A paused tab on screen looks this often whether the other tab has closed. */
const POLL_MS = 1000;
/** It must be free this many looks in a row: a reload of the playing tab lets go for a moment, and should get it back. */
const FREE_LOOKS = 3;

export interface HoldDeps {
  id: string;
  /** Missing on pages without https: then the newest tab plays, and an older one finds out at its next save. */
  locks: LockManager | undefined;
  storage: Pick<Storage, "getItem" | "setItem">;
  visible: () => boolean;
}

export class TownHold {
  status: Hold = "waiting";
  private listeners = new Set<() => void>();
  private release: (() => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private tries = 0;
  private free = 0;
  /** Counts starts and stops, so an answer that arrives late is ignored. */
  private run = 0;

  constructor(private deps: HoldDeps) {}

  /** For useSyncExternalStore: the first listener asks for the town, the last one lets go. */
  subscribe = (f: () => void) => {
    this.listeners.add(f);
    if (this.listeners.size === 1) { this.tries = 0; void this.ask(false); }
    return () => {
      this.listeners.delete(f);
      if (this.listeners.size === 0) this.stop("waiting");
    };
  };

  /** May this tab write the save? A missing id means the storage was cleared, not that another tab took over. */
  owns = () => {
    if (this.status !== "mine") return false;
    const holder = this.deps.storage.getItem(HOLDER_KEY);
    if (holder === null || holder === this.deps.id) return true;
    this.pause();
    return false;
  };

  /** "Play here": take the town from whichever tab has it. */
  take = () => void this.ask(true);

  private set(s: Hold) {
    if (this.status === s) return;
    this.status = s;
    this.listeners.forEach((f) => f());
  }

  private stop(s: Hold) {
    this.run++;
    clearTimeout(this.timer);
    this.release?.();
    this.release = null;
    this.set(s);
  }

  private pause() {
    this.stop("other");
    this.later(POLL_MS);
  }

  private later(ms: number) {
    // Without locks there is no telling whether the other tab is still open, so only "Play here" takes over.
    if (!this.deps.locks) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void (this.status === "other" ? this.look() : this.ask(false)), ms);
  }

  /** Paused: has the other tab gone? A tab in the background leaves the town for one that is on screen. */
  private async look() {
    const run = this.run;
    const { held } = await this.deps.locks!.query();
    if (run !== this.run) return;
    this.free = !this.deps.visible() || held?.some((l) => l.name === LOCK) ? 0 : this.free + 1;
    if (this.free >= FREE_LOOKS) void this.ask(false);
    else this.later(POLL_MS);
  }

  private claim() {
    this.deps.storage.setItem(HOLDER_KEY, this.deps.id);
    this.set("mine");
  }

  private async ask(steal: boolean) {
    clearTimeout(this.timer);
    this.free = 0;
    const run = ++this.run;
    const { locks } = this.deps;
    if (!locks) return this.claim();
    try {
      await locks.request(LOCK, steal ? { steal: true } : { ifAvailable: true }, (lock) => {
        if (run !== this.run) return;
        if (lock) {
          const held = new Promise<void>((r) => { this.release = r; });
          this.claim();
          return held;
        }
        if (this.status === "waiting" && ++this.tries < QUICK_TRIES) return this.later(QUICK_MS);
        this.set("other");
        this.later(POLL_MS);
      });
    } catch {
      // Another tab chose "Play here" and took the lock.
      if (run === this.run) this.pause();
    }
  }
}

let hold: TownHold | null = null;
/** This page's hold on the town (browser only). */
export const townHold = () => (hold ??= new TownHold({
  id: Math.random().toString(36).slice(2),
  locks: navigator.locks,
  storage: localStorage,
  visible: () => document.visibilityState === "visible",
}));
