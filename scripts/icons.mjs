// Cuts the app and browser-tab icons from the emblem (scripts/props/icon.sh renders it and calls this).
//   node scripts/icons.mjs <emblem.png> <small.png>
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const [emblem, small] = process.argv.slice(2);
const G = "#d8af45";

/** The menus' look: near-black with a warm glow behind, and a gold line round it. */
const ground = (px, { round = 0, line = 0, inset = 0 }) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100">
<defs><radialGradient id="g" cx=".5" cy=".52" r=".62"><stop offset="0" stop-color="#7a4f1c"/><stop offset=".5" stop-color="#33200d"/><stop offset="1" stop-color="#0c0804"/></radialGradient></defs>
<rect width="100" height="100" rx="${round}" fill="url(#g)"/>
${line ? `<rect x="${inset + line / 2}" y="${inset + line / 2}" width="${100 - 2 * inset - line}" height="${100 - 2 * inset - line}" rx="${Math.max(0, round - inset - line / 2)}" fill="none" stroke="${G}" stroke-width="${line}"/>` : ""}
</svg>`);

/** One icon: the art, `fill` of the square across, over the ground. */
async function icon(px, art, fill, look) {
  const w = Math.round(px * fill), d = Math.round((px - w) / 2);
  const top = await sharp(art).trim().resize(w, w, { fit: "contain", background: "#0000", kernel: "lanczos3" }).sharpen(px < 64 ? { sigma: 0.6 } : { sigma: 0.4 }).png().toBuffer();
  return sharp(ground(px, look)).resize(px, px).composite([{ input: top, left: d, top: d }]).png({ compressionLevel: 9 }).toBuffer();
}

const framed = { round: 20, line: 2.6, inset: 2.4 };
writeFileSync("public/icon-512.png", await icon(512, emblem, 0.82, framed));
writeFileSync("public/icon-192.png", await icon(192, emblem, 0.82, framed));
// Phones cut these to their own shape, so they fill the square and keep the art well inside.
writeFileSync("public/icon-maskable-512.png", await icon(512, emblem, 0.62, {}));
writeFileSync("public/apple-icon.png", await sharp(await icon(180, emblem, 0.8, {})).flatten({ background: "#0c0804" }).png().toBuffer());

// The .ico holds a picture for each tab size: a 6-byte head, 16 bytes about each, then the PNGs.
const sizes = [16, 32, 48], pics = await Promise.all(sizes.map((s) => icon(s, small, s === 16 ? 1 : 0.94, { round: 20 })));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((s, i) => {
  const o = 6 + 16 * i;
  head.writeUInt8(s, o);
  head.writeUInt8(s, o + 1);
  head.writeUInt16LE(1, o + 4);
  head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(pics[i].length, o + 8);
  head.writeUInt32LE(at, o + 12);
  at += pics[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([head, ...pics]));
console.log("icons written");
