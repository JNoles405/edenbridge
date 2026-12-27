// Packs the game's pictures for the web: every PNG in public/sprites becomes a
// WebP, and those are joined into a few large files in public/packs, with a list
// of what lies where (public/packs/index.json). One request for a hundred
// pictures instead of a hundred. Runs before every build ("prebuild"); its output
// is not in git. src/render/packs.ts reads it, and falls back to the PNG of any
// picture that is missing here or newer than its pack.
//
//   npm run pack

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), FROM = join(ROOT, "public", "sprites"), TO = join(ROOT, "public", "packs");
/** About how large a pack may grow: small enough that the first buildings show early. */
const FULL = 450_000;
const hash = (b) => createHash("sha1").update(b).digest("hex").slice(0, 8);

/** Which pack a picture goes in. Packs load in this order; those after "|" only when something in them is wanted. */
const ORDER = ["start", "town", "people", "life", "fx", "map", "|", "snow", "hall", "under"];
const groupOf = (key) =>
  // What a new town shows before anything is built: the loading screen waits for this, so it stays small.
  /^(townhall|house_a|house_b|woodcutter|farm|reeds|duck|boat|lamp|streetlamp|brazier|(broad|bush|tree|rock|lanterns|fly|carry)_\w+|pet_(deer|stag|fox)_\w+|char_villager_[a-d])$/.test(key) && !key.endsWith("__snow") ? "start"
  : /^(room_|char_in_)/.test(key) ? key // seen one at a time, when a door is opened
  : key.startsWith("hall_") ? "hall"
  : key.startsWith("under_") ? "under"
  : key.endsWith("__snow") ? "snow"
  : key.startsWith("char_") ? "people"
  : key.startsWith("fx_") ? "fx"
  : /^(map_|find_|game_|packet)/.test(key) ? "map"
  : /^(pet|herd|zoo|fly|rider|horse|fest|pennant|won|orn|ship)/.test(key) ? "life"
  : "town";

mkdirSync(TO, { recursive: true });
// sharp comes with Next.js, as an optional part. Without it the game still works, one PNG at a time.
const sharp = await import("sharp").then((m) => m.default, () => null);
if (!sharp) {
  writeFileSync(join(TO, "index.json"), JSON.stringify({ packs: [] }));
  console.warn("No sharp here, so the pictures are not packed: the game will load each PNG by itself.");
  process.exit(0);
}

const started = Date.now();
const listed = Object.keys(JSON.parse(readFileSync(join(FROM, "manifest.json"), "utf8")).sprites);
const files = readdirSync(FROM).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4));
// In the order of the manifest, which starts with the buildings of a young town.
const place = new Map(listed.map((k, i) => [k, i]));
files.sort((a, b) => (place.get(a) ?? 1e9) - (place.get(b) ?? 1e9) || (a < b ? -1 : 1));

const art = new Map();
let png = 0;
for (let i = 0; i < files.length; i += 16) {
  await Promise.all(files.slice(i, i + 16).map(async (key) => {
    const raw = readFileSync(join(FROM, `${key}.png`));
    png += raw.length;
    const [soft, exact] = await Promise.all([
      sharp(raw).webp({ quality: 90, alphaQuality: 100, smartSubsample: true }).toBuffer(),
      sharp(raw).webp({ lossless: true }).toBuffer(),
    ]);
    art.set(key, { v: hash(raw), data: exact.length <= soft.length ? exact : soft });
  }));
}

const groups = new Map();
for (const key of files) { const g = groupOf(key); groups.set(g, [...(groups.get(g) ?? []), key]); }
const names = [...ORDER.filter((g) => groups.has(g)), ...[...groups.keys()].filter((g) => !ORDER.includes(g))];
const early = new Set(ORDER.slice(0, ORDER.indexOf("|")));

rmSync(TO, { recursive: true, force: true });
mkdirSync(TO, { recursive: true });
const packs = [];
const write = (name, keys) => {
  const data = Buffer.concat(keys.map((k) => art.get(k).data)), file = `${name}-${hash(data)}.bin`;
  let at = 0;
  const has = {};
  for (const k of keys) { const { v, data: d } = art.get(k); has[k] = [at, d.length, v]; at += d.length; }
  writeFileSync(join(TO, file), data);
  packs.push({ file, early: early.has(name) || undefined, has });
};
for (const name of names) {
  let some = [], size = 0;
  for (const k of groups.get(name)) {
    if (size && early.has(name) && size + art.get(k).data.length > FULL) { write(name, some); some = []; size = 0; }
    some.push(k);
    size += art.get(k).data.length;
  }
  write(name, some);
}
writeFileSync(join(TO, "index.json"), JSON.stringify({ packs }));
const mb = (n) => `${(n / 1e6).toFixed(1)} MB`, first = packs.filter((p) => p.early);
const size = (p) => Object.values(p.has).reduce((n, x) => n + x[1], 0);
console.log(`Packed ${files.length} pictures, ${mb(png)} of PNG, into ${packs.length} files, ${mb(packs.reduce((n, p) => n + size(p), 0))}. At the start: ${first.length} files, ${mb(first.reduce((n, p) => n + size(p), 0))}. ${Date.now() - started} ms.`);
