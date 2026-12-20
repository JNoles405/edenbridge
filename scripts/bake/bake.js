// Renders glTF models from the game's isometric camera and saves them as sprites.
//
// Camera: the game's tiles are 64x32 px (2:1), which is an orthographic view
// from 45° azimuth and 30° elevation. Game tile x runs along three's +X and
// tile y along +Z, so the camera sits on the +X/+Z side looking back.
//
// Scale: one game tile is 1 unit; at 1x one unit along a tile edge spans
// 64/2/cos(45°) = 45.25 px of screen. Sprites are rendered at SPR x that for
// sharp high-DPI output, and the game draws them at 1/SPR.
//
// Modes:   /            bake everything in models.json into public/sprites
//          /?sheet=<dir> contact sheet of every .gltf in an asset folder
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const SPR = 2;
const PX_PER_UNIT = (64 / 2 / Math.SQRT1_2) * SPR; // 90.5 px per tile unit
const CANVAS = 1024;
const ORIGIN = [CANVAS / 2, CANVAS * 0.72]; // where the footprint centre lands
const status = (s) => (document.getElementById("status").textContent = s);

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(CANVAS, CANVAS);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 0);

// Orthographic camera framed so world (0,0,0) projects to ORIGIN.
const half = CANVAS / 2 / PX_PER_UNIT;
const offX = (ORIGIN[0] - CANVAS / 2) / PX_PER_UNIT;
const offY = (CANVAS / 2 - ORIGIN[1]) / PX_PER_UNIT;
const camera = new THREE.OrthographicCamera(-half - offX, half - offX, half - offY, -half - offY, -100, 100);
const elev = (30 * Math.PI) / 180;
camera.position.set(Math.cos(elev) * Math.SQRT1_2, Math.sin(elev), Math.cos(elev) * Math.SQRT1_2).multiplyScalar(20);
camera.lookAt(0, 0, 0);

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xf4f1e6, 0x6b5a46, 1.35));
// The game lights everything from the upper left of the screen: world -X.
const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
sun.position.set(-6, 9, 1.5);
scene.add(sun);

const loader = new GLTFLoader();
const cache = new Map();
async function load(url) {
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then((g) => g.scene));
  return (await cache.get(url)).clone(true);
}

/**
 * Place one model, centred on its ground footprint. Sized by `height` (tiles
 * tall), or by `tiles`
 * (its widest ground extent fills tiles × fill game tiles) or by `k` (game
 * tiles per model unit, to keep several parts at one consistent scale).
 * `x`/`z` offset it in game tiles from the footprint centre.
 */
async function place(url, { tiles = 1, fill = 0.9, k, height, rotate = 0, lift = 0, x = 0, z = 0 } = {}) {
  const model = await load(url);
  model.rotation.y = (rotate * Math.PI) / 180;
  model.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.metalness = 0;
      o.material.roughness = 1;
    }
  });
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  // Sized by scale k, by model height in tiles, or by ground footprint.
  const scale = k ?? (height ? height / size.y : (tiles * fill) / Math.max(size.x, size.z));
  model.position.set(-(box.min.x + box.max.x) / 2, -box.min.y + lift, -(box.min.z + box.max.z) / 2);
  const holder = new THREE.Group();
  holder.add(model);
  holder.scale.setScalar(scale);
  holder.position.set(x, 0, z);
  return { holder, size, height: size.y * scale };
}

/**
 * Render a sprite spec: one model (`file`) or several (`parts`). Returns a
 * cropped canvas and the anchor (footprint centre) in it, in sprite pixels.
 */
async function render(root, spec) {
  const parts = spec.parts ?? [spec];
  const group = new THREE.Group();
  let height = 0, size = null;
  for (const part of parts) {
    const r = await place(`${root}/${part.file}`, part);
    group.add(r.holder);
    height = Math.max(height, r.height);
    size ??= r.size;
  }
  scene.add(group);
  renderer.render(scene, camera);
  scene.remove(group);

  // Crop to the drawn pixels.
  const src = renderer.domElement;
  const tmp = document.createElement("canvas");
  tmp.width = tmp.height = CANVAS;
  const tctx = tmp.getContext("2d");
  tctx.drawImage(src, 0, 0);
  const { data } = tctx.getImageData(0, 0, CANVAS, CANVAS);
  let x0 = CANVAS, y0 = CANVAS, x1 = -1, y1 = -1;
  for (let y = 0; y < CANVAS; y++)
    for (let x = 0; x < CANVAS; x++)
      if (data[(y * CANVAS + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
  if (x1 < 0) throw new Error(`nothing drawn for ${url}`);
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(CANVAS - 1, x1 + 2); y1 = Math.min(CANVAS - 1, y1 + 2);
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext("2d").drawImage(tmp, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return {
    canvas: out,
    ax: ORIGIN[0] - x0,
    ay: ORIGIN[1] - y0,
    size: [size.x, size.y, size.z].map((v) => +v.toFixed(3)),
    height: +height.toFixed(3), // in tiles
  };
}

function show(r, caption) {
  const fig = document.createElement("figure");
  const img = new Image();
  img.src = r.canvas.toDataURL();
  img.width = r.canvas.width / SPR;
  fig.append(img);
  const cap = document.createElement("figcaption");
  cap.textContent = caption;
  fig.append(cap);
  document.getElementById("sheet").append(fig);
}

async function sheet(dir) {
  const list = await fetch(`/sheet-${dir.replace(/[^a-z0-9]+/gi, "_")}.json`).then((r) => r.json());
  for (const f of list) {
    status(`Rendering ${f}`);
    const r = await render(`/assets/${dir}`, { file: f, tiles: 2 });
    show(r, `${f.replace(".gltf", "")} ${r.size.join("×")}`);
  }
  status(`Sheet: ${list.length} models at 2 tiles wide`);
}

async function bake() {
  const models = await fetch("/models.json").then((r) => r.json());
  const manifest = { spr: SPR, sprites: {} };
  let n = 0;
  for (const [key, m] of Object.entries(models.sprites)) {
    status(`Baking ${key} (${++n}/${Object.keys(models.sprites).length})`);
    const r = await render(`/assets/${models.root}`, m);
    const blob = await new Promise((ok) => r.canvas.toBlob(ok, "image/png"));
    const res = await fetch(`/save/${key}.png`, { method: "POST", body: blob });
    if (!res.ok) throw new Error(`save ${key}: ${res.status}`);
    manifest.sprites[key] = { w: r.canvas.width, h: r.canvas.height, ax: r.ax, ay: r.ay, height: r.height };
    show(r, key);
  }
  await fetch("/save/manifest.json", { method: "POST", body: JSON.stringify(manifest, null, 1) });
  status(`Done: ${n} sprites written to public/sprites`);
  window.bakeDone = n;
}

const params = new URLSearchParams(location.search);
(params.has("sheet") ? sheet(params.get("sheet")) : bake()).catch((e) => {
  status(`Error: ${e.message}`);
  window.bakeError = e.message;
  console.error(e);
});
