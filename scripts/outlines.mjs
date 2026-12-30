// The outlines of kinds, black on white and nothing else, at the size that they have in the game: node scripts/outlines.mjs [name] [kind:width ...] → .shots/<name>.png
// Whoever is not known by that alone is like somebody else.
import { mkdirSync } from "node:fs";
import { bring, coming, kindOf, shapeOf } from "../src/looks/shapes.ts";
import { chromium } from "./silent.mjs";
await bring(await coming());
const [name = "outlines", ...asked] = process.argv.slice(2), all = (asked.length ? asked : ["you:2.2", "bean:0.5", "shrimp:0.75", "gummy:1.2", "shark:1.9", "eel:1.5", "corsair:2.5", "croc:3.6", "whale:3.6", "lochie:3.6", "|", "puffer:1.3", "puffer:1.7", "carp:3.6", "seahorse:3.6", "turtle:3.6", "|", "silver:1.6", "narwhal:3.6", "manta:3.6", "sunfish:3.6"]);
/** Points of the page for one unit, when you are nearly as large as you get in a sea. */
const UNIT = 34, WIDE = 1440;
const drawn = all.map((one) => {
  if (one === "|") return null;
  const [kind, width = "1"] = one.split(":"), { position, index } = shapeOf(kind), { shows, stands = 0, tall, lure } = kindOf(kind), c = Math.cos(shows), s = Math.sin(shows), C = Math.cos(stands), S = Math.sin(stands), points = [];
  for (let i = 0; i < position.length / 3; i++) { const [x, y, z] = position.slice(3 * i, 3 * i + 3), a = x * C - y * S, b = x * S + y * C; points.push([(a * c - z * s) * width * UNIT, -b * width * UNIT]); }
  // What it carries before it is seen just as well.
  const index_ = [...index];
  if (lure) { const { position, index } = shapeOf("lantern"), first = points.length; for (let i = 0; i < position.length; i += 3) points.push([((lure[0] / tall) * c + (lure[2] / tall) * position[i]) * width * UNIT, -(lure[1] / tall + (lure[2] / tall) * position[i + 1]) * width * UNIT]); index_.push(...[...index].map((k) => k + first)); }
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y), left = Math.min(...xs), top = Math.min(...ys);
  return { kind, width, wide: Math.max(...xs) - left, high: Math.max(...ys) - top, points: points.map(([x, y]) => [x - left, y - top]), index: index_ };
});
let x = 24, y = 24, high = 0;
for (const one of drawn) { if (!one || x + one.wide > WIDE - 24) (y += high + 44), (x = 24), (high = 0); if (!one) continue; Object.assign(one, { x, y }), (x += one.wide + 34), (high = Math.max(high, one.high)); }
const height = Math.ceil(y + high + 40), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: WIDE, height }, deviceScaleFactor: 1 });
await page.setContent(`<body style="margin:0;background:#fff"><canvas width=${WIDE} height=${height}></canvas>`), await page.evaluate((drawn) => {
  const pen = document.querySelector("canvas").getContext("2d");
  pen.font = "13px system-ui", pen.lineWidth = 0.7;
  for (const { kind, width, x, y, high, points, index } of drawn) {
    pen.fillStyle = pen.strokeStyle = "#111";
    for (let i = 0; i < index.length; i += 3) { pen.beginPath(); for (let k = 0; k < 3; k++) { const [a, b] = points[index[i + k]]; pen[k ? "lineTo" : "moveTo"](x + a, y + b); } pen.closePath(), pen.fill(), pen.stroke(); }
    pen.fillStyle = "#888", pen.fillText(`${kind} ${width}`, x, y + high + 18);
  }
}, drawn.filter(Boolean));
mkdirSync(".shots", { recursive: true }), await page.screenshot({ path: `.shots/${name}.png` }), await browser.close();
