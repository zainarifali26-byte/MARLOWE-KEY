// Resize the raw Unsplash downloads into web-ready WebP files in public/img.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const RAW = "C:/Users/zaina/Desktop/MARLOWE-KEY-raw";
const OUT = new URL("../public/img/", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
mkdirSync(OUT, { recursive: true });

const big = ["hero-dusk", "la-palms", "malibu-sunset", "malibu-aerial", "la-sunrise"];
const all = [
  "hero-dusk", "dusk-windows", "glow-house", "white-night", "white-pool", "concrete-lit",
  "living-fire", "couch-window", "kitchen", "dining", "bedroom", "staircase", "pool-loungers",
  "la-palms", "la-sunrise", "malibu-aerial", "malibu-sunset", "agent-woman", "agent-man",
];

for (const name of all) {
  const w = big.includes(name) ? 2200 : 1500;
  await sharp(`${RAW}/${name}.jpg`).resize({ width: w, withoutEnlargement: true }).webp({ quality: 76 }).toFile(`${OUT}${name}.webp`);
  await sharp(`${RAW}/${name}.jpg`).resize({ width: 640 }).webp({ quality: 70 }).toFile(`${OUT}${name}-sm.webp`);
  console.log("ok", name);
}
