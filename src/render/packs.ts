// Pictures by name, out of the packs scripts/pack.mjs makes: a few large files,
// each holding many WebP pictures. A picture that is in no pack, or whose pack is
// older than the picture (as in development, after a bake), or whose pack fails
// to load, comes as its own PNG from /sprites instead.

import { loadImage } from "./assets";

interface Pack { file: string; early?: boolean; /** Where each picture starts, its length, and the hash of the PNG it was made from. */ has: Record<string, [number, number, string]> }
type Done = (img: HTMLImageElement) => void;

/** How many packs load at once: few, so the first ones, with the town's buildings in them, are whole soon. */
const AT_ONCE = 3;

let index: Promise<Map<string, Pack>> | null = null;
const loads = new Map<Pack, Promise<Blob>>();
const waiting: { pack: Pack; go: () => void }[] = [];
let busy = 0;

function readIndex() {
  return (index ??= fetch("/packs/index.json")
    .then((r) => (r.ok ? (r.json() as Promise<{ packs: Pack[] }>) : { packs: [] }))
    .catch(() => ({ packs: [] as Pack[] }))
    .then(({ packs }) => {
      // All the early packs are wanted: ask for them in the order of the list, buildings first.
      for (const p of packs) if (p.early) open(p).catch(() => {});
      return new Map(packs.flatMap((p) => Object.keys(p.has).map((k) => [k, p] as const)));
    }));
}

function next() {
  while (busy < AT_ONCE && waiting.length) { busy++; waiting.shift()!.go(); }
}

function open(pack: Pack) {
  let load = loads.get(pack);
  if (!load) {
    load = new Promise<void>((go) => {
      // Something wanted now (a room, the snow) goes ahead of what is only being fetched early.
      if (pack.early) waiting.push({ pack, go }); else waiting.unshift({ pack, go });
      next();
    })
      .then(() => fetch(`/packs/${pack.file}`))
      .then((r) => { if (!r.ok) throw new Error(`${pack.file}: ${r.status}`); return r.blob(); })
      .finally(() => { busy--; next(); });
    loads.set(pack, load);
  }
  return load;
}

/** Fetch a picture by name ("house_a", "char_farmer", "house_a__snow"). `v`, if given, is the hash of its PNG. */
export async function loadArt(key: string, done: Done, v?: string) {
  const single = () => loadImage(`/sprites/${key}.png${v ? `?v=${v}` : ""}`, done);
  const pack = (await readIndex()).get(key), at = pack?.has[key];
  if (!pack || !at || (v && at[2] !== v)) { single(); return; }
  try {
    const url = URL.createObjectURL((await open(pack)).slice(at[0], at[0] + at[1], "image/webp"));
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); done(img); };
    img.onerror = () => { URL.revokeObjectURL(url); single(); };
    img.src = url;
  } catch { single(); }
}
