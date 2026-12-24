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
//          /?only=map_  bake just the sprites whose names start so (or a list: map_,wall_); the rest of the manifest stays
//          /?sheet=<dir> contact sheet of every .gltf in an asset folder
//          /?chars       animated character atlases from characters.json
//          /?clips=<character> preview every animation clip (4 frames each)
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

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

// Snow: white on what faces up, nothing elsewhere (but still hiding what is behind it).
const SNOW = new THREE.ShaderMaterial({
  blending: THREE.NoBlending,
  vertexShader: "varying vec3 n; void main() { n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec3 n;
    void main() {
      vec3 m = normalize(n);
      float a = 0.94 * smoothstep(0.3, 0.55, m.y);
      float light = 0.84 + 0.16 * clamp(dot(m, normalize(vec3(-6.0, 9.0, 1.5))), 0.0, 1.0);
      gl_FragColor = vec4(vec3(light * 0.98, light * 0.99, light) * a, a);
    }`,
});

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
 * `x`/`z` offset it in game tiles from the footprint centre. `origin` keeps the
 * model's own origin on the footprint centre, instead of centring its bounds.
 * `only` draws just the named part, turned by `spin` degrees about its own Z
 * (the windmill's sails, one sprite per frame); the bounds stay the whole model's.
 */
async function place(url, { tiles = 1, fill = 0.9, k, height, rotate = 0, lift = 0, x = 0, z = 0, hide = [], pin, origin = false, only, spin = 0 } = {}) {
  const pins = [];
  const model = await load(url);
  model.rotation.y = (rotate * Math.PI) / 180;
  model.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.metalness = 0;
      o.material.roughness = 1;
    }
    // Parts drawn by the game instead (e.g. windmill sails), and where they go.
    if (pin && o.name.includes(pin) && !pins.length) pins.push(o);
    if (hide.some((h) => o.name.includes(h))) o.visible = false;
  });
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  // Sized by scale k, by model height in tiles, or by ground footprint.
  const scale = k ?? (height ? height / size.y : (tiles * fill) / Math.max(size.x, size.z));
  if (origin) model.position.set(0, lift, 0);
  else model.position.set(-(box.min.x + box.max.x) / 2, -box.min.y + lift, -(box.min.z + box.max.z) / 2);
  if (only) {
    let part = null;
    model.traverse((o) => { if (!part && o.name.includes(only)) part = o; });
    if (!part) throw new Error(`no part ${only}`);
    const keep = new Set();
    part.traverse((o) => keep.add(o));
    model.traverse((o) => { if (o.isMesh && !keep.has(o)) o.material.visible = false; });
    part.rotateZ((spin * Math.PI) / 180);
  }
  const holder = new THREE.Group();
  holder.add(model);
  holder.scale.setScalar(scale);
  holder.position.set(x, 0, z);
  return { holder, size, height: size.y * scale, pins };
}

/**
 * Render a sprite spec: one model (`file`) or several (`parts`). Returns a
 * cropped canvas and the anchor (footprint centre) in it, in sprite pixels.
 */
async function render(root, spec, snowed = false) {
  const parts = spec.parts ?? [spec];
  const group = new THREE.Group();
  let height = 0, size = null;
  const pinned = [];
  for (const part of parts) {
    const r = await place(`${root}/${part.file}`, part);
    pinned.push(...r.pins);
    group.add(r.holder);
    height = Math.max(height, r.height);
    size ??= r.size;
  }
  scene.add(group);
  group.updateMatrixWorld(true);
  // A pinned part: its centre and its own X/Y axes (scaled to its radius) on
  // screen, relative to the footprint centre, in sprite pixels.
  const toPx = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * CANVAS - ORIGIN[0], (1 - p.y) / 2 * CANVAS - ORIGIN[1]]; };
  const pins = pinned.map((o) => {
    const b = new THREE.Box3().setFromObject(o);
    const c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    const r = Math.max(sz.x, sz.y, sz.z) / 2;
    const e = o.matrixWorld.elements;
    const ax = new THREE.Vector3(e[0], e[1], e[2]).normalize().multiplyScalar(r), ay = new THREE.Vector3(e[4], e[5], e[6]).normalize().multiplyScalar(r);
    const at = toPx(c), u = toPx(c.clone().add(ax)), v = toPx(c.clone().add(ay));
    const round = (a) => a.map((n) => +n.toFixed(1));
    return { at: round(at), u: round([u[0] - at[0], u[1] - at[1]]), v: round([v[0] - at[0], v[1] - at[1]]) };
  });
  renderer.render(scene, camera);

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
  let snow = null;
  if (snowed) {
    scene.overrideMaterial = SNOW;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    snow = document.createElement("canvas");
    snow.width = out.width;
    snow.height = out.height;
    snow.getContext("2d").drawImage(src, -x0, -y0);
  }
  scene.remove(group);
  return {
    snow,
    canvas: out,
    ax: ORIGIN[0] - x0,
    ay: ORIGIN[1] - y0,
    size: [size.x, size.y, size.z].map((v) => +v.toFixed(3)),
    height: +height.toFixed(3), // in tiles
    pins,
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

/** Save a picture; returns a short hash of it. */
async function save(key, canvas) {
  const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
  const res = await fetch(`/save/${key}.png`, { method: "POST", body: blob });
  if (!res.ok) throw new Error(`save ${key}: ${res.status}`);
  // The hash goes in the picture's URL, so a cached copy of an older bake is never used.
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-1", await blob.arrayBuffer()));
  return [...sum.slice(0, 4)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function bake(only = "") {
  const models = await fetch("/models.json").then((r) => r.json());
  const heads = only.split(","), named = (key) => heads.some((h) => key.startsWith(h));
  const wanted = Object.entries(models.sprites).filter(([key]) => named(key));
  const manifest = { spr: SPR, sprites: {} };
  if (only) {
    const old = (await fetch("/sprites/manifest.json").then((r) => r.json())).sprites;
    // Same order as models.json, so a later full bake changes nothing; what models.json dropped goes.
    for (const key of Object.keys(models.sprites)) if (old[key] || named(key)) manifest.sprites[key] = old[key];
  }
  let n = 0;
  for (const [key, m] of wanted) {
    status(`Baking ${key} (${++n}/${wanted.length})`);
    // The base name decides: "house_a" covers house_a_2 and house_a_3.
    const r = await render(`/assets/${models.root}`, m, [key, key.replace(/_[23]$/, "")].some((k) => models.snowed.includes(k)));
    const v = await save(key, r.canvas);
    const snow = r.snow ? await save(`${key}__snow`, r.snow) : undefined;
    manifest.sprites[key] = { v, ...(snow ? { snow } : {}), w: r.canvas.width, h: r.canvas.height, ax: r.ax, ay: r.ay, height: r.height, ...(r.pins.length ? { pin: r.pins[0] } : {}) };
    show(r, key);
  }
  await fetch("/save/manifest.json", { method: "POST", body: JSON.stringify(manifest, null, 1) });
  status(`Done: ${n} sprites written to public/sprites`);
  window.bakeDone = n;
}

// --------------------------------------------------------------- characters
//
// Rigged KayKit characters share one skeleton (Rig_Medium); the animation
// clips live in separate files and play on any of them. A plain clone() breaks
// skinning, so characters are cloned with SkeletonUtils.
//
// Each character becomes one atlas: a row per (animation, facing), a column
// per frame, every cell the same size with the feet at the same anchor. Two
// facings are baked, toward the camera-right (tile +x) and away-right (tile
// -y); the game mirrors them for the other two.

const gltfCache = new Map();
const loadGltf = (url) => {
  if (!gltfCache.has(url)) gltfCache.set(url, loader.loadAsync(url));
  return gltfCache.get(url);
};

async function character(root, spec, def) {
  const g = await loadGltf(`${root}/${def.files[spec.model]}`);
  const model = SkeletonUtils.clone(g.scene);
  model.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.metalness = 0;
      o.material.roughness = 1;
      o.frustumCulled = false;
    }
    if (spec.hide?.some((h) => o.name.includes(h))) o.visible = false;
  });
  // "tool" goes in the right hand, "off" in the left.
  for (const [name, hand] of [[spec.tool, "handslotr"], [spec.off, "handslotl"]]) {
    if (!name) continue;
    const tool = (await loadGltf(`${root}/${def.files[name]}`)).scene.clone(true);
    tool.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.metalness = 0; o.material.roughness = 1; } });
    // GLTFLoader strips dots from node names: "handslot.r" becomes "handslotr".
    model.getObjectByName(hand).add(tool);
  }
  const holder = new THREE.Group();
  holder.add(model);
  holder.scale.setScalar((spec.height ?? def.height) / def.modelHeight);
  return { holder, model };
}

async function clips(root, def) {
  const all = [];
  for (const f of def.animations) all.push(...(await loadGltf(`${root}/${def.files[f]}`)).animations);
  return all;
}

/** Render one frame of a posed character into a fixed-size cell. */
function cellOf(holder, cell, anchor) {
  scene.add(holder);
  renderer.render(scene, camera);
  scene.remove(holder);
  const out = document.createElement("canvas");
  out.width = cell[0];
  out.height = cell[1];
  out.getContext("2d").drawImage(renderer.domElement, ORIGIN[0] - anchor[0], ORIGIN[1] - anchor[1], cell[0], cell[1], 0, 0, cell[0], cell[1]);
  return out;
}

const FACINGS = { se: Math.PI / 2, ne: Math.PI };

/** `only`: bake just these characters (a prefix), keeping the rest of the manifest. A character may have its own cell, anchor and animations. */
async function bakeCharacters(preview, only = "") {
  const def = await fetch("/characters.json").then((r) => r.json());
  const root = `/assets/${def.root}`;
  const all = await clips(root, def);
  const clip = (name) => all.find((c) => c.name === name) ?? (() => { throw new Error(`no clip ${name}`); })();
  if (preview) {
    const spec = def.characters[preview];
    const { holder, model } = await character(root, spec, def);
    const mixer = new THREE.AnimationMixer(model);
    for (const c of all) {
      mixer.stopAllAction();
      mixer.clipAction(c).play();
      for (let i = 0; i < 4; i++) {
        mixer.setTime((c.duration * i) / 4);
        model.rotation.y = FACINGS.se;
        show({ canvas: cellOf(holder, def.cell, def.anchor) }, `${c.name} ${i}`);
      }
    }
    status(`Clips for ${preview}: ${all.length}`);
    return;
  }
  const manifest = { spr: SPR, cell: def.cell, anchor: def.anchor, anims: def.anims, facings: Object.keys(FACINGS), characters: only ? (await fetch("/sprites/characters.json").then((r) => r.json())).characters : {} };
  for (const [key, spec] of Object.entries(def.characters)) {
    if (!only.split(",").some((o) => key.startsWith(o))) continue;
    const anims = Object.entries(spec.anims ?? def.anims), cell = spec.cell ?? def.cell, anchor = spec.anchor ?? def.anchor;
    status(`Baking character ${key}`);
    const { holder, model } = await character(root, spec, def);
    const mixer = new THREE.AnimationMixer(model);
    const cols = Math.max(...anims.map(([, a]) => a.frames));
    const atlas = document.createElement("canvas");
    atlas.width = cols * cell[0];
    atlas.height = anims.length * 2 * cell[1];
    const actx = atlas.getContext("2d");
    anims.forEach(([, a], ai) => {
      const c = clip(a.clip);
      mixer.stopAllAction();
      mixer.clipAction(c).play();
      Object.values(FACINGS).forEach((rot, fi) => {
        for (let i = 0; i < a.frames; i++) {
          // A fall ends on the ground, and stays there.
          mixer.setTime(a.once ? (c.duration * i * 0.999) / (a.frames - 1) : (c.duration * i) / a.frames);
          model.rotation.y = rot;
          actx.drawImage(cellOf(holder, cell, anchor), i * cell[0], (ai * 2 + fi) * cell[1]);
        }
      });
    });
    const blob = await new Promise((ok) => atlas.toBlob(ok, "image/png"));
    const res = await fetch(`/save/char_${key}.png`, { method: "POST", body: blob });
    if (!res.ok) throw new Error(`save ${key}: ${res.status}`);
    manifest.characters[key] = { w: atlas.width, h: atlas.height, ...(spec.cell ? { cell, anchor, anims: Object.fromEntries(anims.map(([k, a]) => [k, { frames: a.frames, fps: a.fps, ...(a.once ? { once: true } : {}) }])) } : {}) };
    show({ canvas: atlas }, key);
  }
  await fetch("/save/characters.json", { method: "POST", body: JSON.stringify(manifest, null, 1) });
  status(`Done: ${Object.keys(manifest.characters).length} characters written to public/sprites`);
  window.bakeDone = Object.keys(manifest.characters).length;
}

const params = new URLSearchParams(location.search);
(params.has("sheet") ? sheet(params.get("sheet"))
  : params.has("chars") ? bakeCharacters(null, params.get("chars"))
  : params.has("clips") ? bakeCharacters(params.get("clips"))
  : bake(params.get("only") ?? "")).catch((e) => {
  status(`Error: ${e.message}`);
  window.bakeError = e.message;
  console.error(e);
});
