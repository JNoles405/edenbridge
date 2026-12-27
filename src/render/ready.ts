// Whether the town is ready to be looked at. While the loading screen is up,
// frames are drawn behind it, and every picture a frame asked for and did not
// have is noted here. The first frame that lacks nothing is the one to show.

let open = false, listed = false, framed = false;
let lacking = new Set<string>(), frame: Set<string> | null = null;
const listeners: ((key: string) => void)[] = [];

/** Told of each picture the town is waiting for, once. */
export const onWant = (f: (key: string) => void) => { listeners.push(f); };
const told = new Set<string>();

export function beginFrame() { if (!open) frame = new Set(); }
export function endFrame() {
  if (!frame) return;
  lacking = frame;
  frame = null;
  framed = listed;
}
/** A picture was wanted for this frame and is not here yet. Free of charge once the town is shown. */
export function lacks(key: string) {
  if (!frame) return;
  frame.add(key);
  if (!told.has(key)) { told.add(key); for (const f of listeners) f(key); }
}
/** The list of pictures is known: from now on a frame without gaps counts. */
export const listKnown = () => { listed = true; };

export const townReady = () => open || (framed && lacking.size === 0);
/** Show the town, whatever is still missing: it is no longer watched. */
export function showTown() { open = true; frame = null; lacking.clear(); }
