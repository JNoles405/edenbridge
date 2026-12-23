// Sprite baker server.
//
// Serves the bake page, Three.js and the raw asset packs in .assets/, and
// writes the PNGs and manifest the page posts back into public/sprites/.
//
//   npm run bake          then open http://localhost:4510 in a browser.
//
// The page renders every model in scripts/bake/models.json from the game's
// isometric camera and saves it. Nothing here ships with the game.
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, normalize, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(ROOT, "public", "sprites");
const MOUNTS = {
  "/three/": join(ROOT, "node_modules", "three") + "/",
  "/assets/": join(ROOT, ".assets") + "/",
  "/sprites/": join(ROOT, "public", "sprites") + "/",
  "/": join(ROOT, "scripts", "bake") + "/",
};
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json",
  ".gltf": "model/gltf+json", ".glb": "model/gltf-binary", ".bin": "application/octet-stream", ".png": "image/png",
};

function resolve(url) {
  const path = decodeURIComponent(new URL(url, "http://x").pathname);
  for (const [prefix, dir] of Object.entries(MOUNTS)) {
    if (!path.startsWith(prefix)) continue;
    const file = normalize(join(dir, path.slice(prefix.length) || "index.html"));
    if (!file.startsWith(normalize(dir))) return null; // no escaping the mount
    return file;
  }
  return null;
}

function body(req) {
  return new Promise((ok, fail) => {
    const parts = [];
    req.on("data", (c) => parts.push(c));
    req.on("end", () => ok(Buffer.concat(parts)));
    req.on("error", fail);
  });
}

createServer(async (req, res) => {
  try {
    if (req.method === "POST") {
      // POST /save/<name>.png or /save/manifest.json
      const name = decodeURIComponent(req.url.replace(/^\/save\//, ""));
      if (!/^[a-z0-9_\-]+\.(png|json)$/.test(name)) { res.writeHead(400).end("bad name"); return; }
      await mkdir(OUT, { recursive: true });
      await writeFile(join(OUT, name), await body(req));
      res.writeHead(200).end("ok");
      return;
    }
    const file = resolve(req.url);
    if (!file) { res.writeHead(404).end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(data);
  } catch (e) {
    res.writeHead(e.code === "ENOENT" ? 404 : 500).end(String(e.message));
  }
}).listen(4510, () => console.log("Sprite baker on http://localhost:4510"));
