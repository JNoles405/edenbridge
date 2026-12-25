// The player who tries everything (src/sim/fuzz.ts), for as long as you like:
//   node scripts/fuzz.mjs [first seed = 0] [seeds = 20] [steps = 40]
// Prints each kind of fault once, with the seed to run again, and then the
// commands that never once worked, which is what was not tested.
import { rolldown } from "rolldown";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";

const src = fileURLToPath(new URL("../src", import.meta.url)), out = join(tmpdir(), `edenbridge-fuzz-${process.pid}.mjs`);
const bundle = await rolldown({ input: join(src, "sim/fuzz.ts"), platform: "node", resolve: { alias: { "@": src } } });
await bundle.write({ file: out, format: "esm" });
const { fuzz } = await import(pathToFileURL(out).href);
const [from = 0, count = 20, steps = 40] = process.argv.slice(2).map(Number), found = new Map(), ok = new Set(), tried = new Set();
for (let seed = from; seed < from + count; seed++) {
  const r = fuzz(seed, steps);
  for (const k in r.ok) ok.add(k);
  for (const k in r.tried) tried.add(k);
  for (const f of r.finds) { const k = f.fault.replace(/\d+/g, "#"); if (!found.has(k)) { found.set(k, f); console.log(`seed ${f.seed} step ${f.step} after ${f.after}\n  ${f.fault}`); } }
}
console.log(`${count} towns, ${found.size} kinds of fault. Never worked: ${[...tried].filter((k) => !ok.has(k)).join(", ") || "none"}`);
process.exitCode = found.size ? 1 : 0;
