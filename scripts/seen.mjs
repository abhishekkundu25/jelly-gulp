// How well you are seen everywhere: node scripts/seen.mjs [--sheet]. Part of `npm run check`.
// For the top, the middle and the ground of every place of the game, and of every land that is still to come, you are drawn, in a dark sea by nothing but your own light, and along your outline, fins and all, the colours just
// inside are held against the water just outside (as far apart as eyes find them, OKLab, times 100). Told is what the weaker quarter of your outline has: below `LEAST` one loses you.
import { mkdirSync, writeFileSync } from "node:fs";
import { serveSource } from "./serve.mjs";
import { chromium } from "./silent.mjs";
/** How many great fish you have swallowed before each of the lands that are still to come, or are only drawn (docs/levels.md): you are what you have become by then. */
const FORMS = { coral: 1, reef: 1, kelp: 2, kelpwood: 2, soda: 3, well: 3, ice: 4, icecave: 4, wreck: 5, hold: 5, blue: 6, bluedeep: 6, midnight: 7, moonwell: 7, road: 8, strait: 8, deep: 9, abyss: 9, trench: 10, cave: 10, storm: 11, eye: 11, evening: 11 };
const LEAST = 8, server = process.env.URL ? null : await serveSource(), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1.5 });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 800)));
await page.goto(process.env.URL ?? `${server.url}bench/looks.html`), await page.waitForFunction(() => window.bench, null, { timeout: 60000 });
const { rows, sheet } = await page.evaluate(async (FORMS) => {
  const { draw, shapeOf, kindOf, LANDS } = window.bench, { SEAS } = await import("/src/seas/index.ts"), { lookIn, groundAt } = await import("/src/seas/ground.ts"), { darkOf } = await import("/src/rules/dark.ts"), { formOf } = await import("/src/looks/forms.ts"), { youOf } = await import("/src/looks/shapes.ts"), canvas = document.querySelector("canvas"), TALL = 14.3, WIDTH = 1.3, X = 100;
  const places = [...SEAS.flatMap((make, form) => { const sea = make(7); return sea.places.map((place, i) => ({ name: `${sea.name}, ${place.id}`, dark: sea.dark, look: lookIn(sea, i), high: Math.min(place.tall, 40), form })); }), ...Object.entries(LANDS).filter(([id]) => id !== "tide").map(([id, look]) => ({ form: FORMS[id], name: `land ${id}`, look, high: 30 }))];
  // Where the outline of what you are is: the same bends as swims.glsl, with its beat at 0.
  const { shows } = kindOf("you"), outlineOf = (form) => {
    const { position, index } = shapeOf(youOf(form)), tall = 1.08 * formOf(form).high, nose = 1 / tall, long = 2 / tall, scale = (900 / TALL) * WIDTH, at = [];
    for (let i = 0; i < position.length; i += 3) { const back = Math.max(nose - position[i], 0), calm = back / long, much = 0.17 * long * calm * calm, swing = much * Math.sin(-2.1 * calm), slope = (2 * much / Math.max(back, 0.05)) * Math.sin(-2.1 * calm) - ((much * 2.1) / long) * Math.cos(-2.1 * calm), c = 1 / Math.hypot(1, slope), x = position[i] + slope * c * position[i + 2], z = swing + c * position[i + 2]; at.push([720 + scale * (Math.cos(shows) * x - Math.sin(shows) * z), -scale * position[i + 1]]); }
    return { at, index };
  };
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lab = (r, g, b) => { const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.026 * l + 0.7828 * m - 0.8087 * s]; }, far = (a, b) => 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const copy = new OffscreenCanvas(1440, 900), pen = copy.getContext("2d", { willReadFrequently: true }), W = 288, H = 180, out = new OffscreenCanvas(3 * W + 330, places.length * H), ink = out.getContext("2d"), rows = [];
  (ink.fillStyle = "#0c1420"), ink.fillRect(0, 0, out.width, out.height);
  for (const [n, { name, look, high, form, dark }] of places.entries()) {
    const found = [], { at, index } = outlineOf(form);
    for (const [k, y] of [high - 1.3, 0.5 * high, groundAt(X) + 1.2].entries()) {
      const middle = Math.max(0.40 * TALL, Math.min(high - 0.30 * TALL, y));
      // Nobody and nothing beside you, only the water, the light and the hills: what stands there is somewhere else the next moment.
      draw({ look, night: dark && darkOf({ sea: { dark }, form, you: { x: X, y, width: WIDTH }, creatures: [], inside: null }), bare: true, x: X, y: middle, tall: TALL, high, time: 7, all: [{ kind: "you", self: { form, grown: 1, part: 0, rises: 0 }, heart: [1.25, 0.27, 0.12], x: X, y, width: WIDTH, heading: 0, beat: 0, bend: 0 }] });
      pen.drawImage(canvas, 0, 0, 1440, 900);
      const { data } = pen.getImageData(0, 0, 1440, 900), low = 450 - (900 / TALL) * (y - middle), mask = new OffscreenCanvas(1440, 900), brush = mask.getContext("2d");
      for (let i = 0; i < index.length; i += 3) { brush.beginPath(); for (let j = 0; j < 3; j++) { const [px, py] = at[index[i + j]]; brush[j ? "lineTo" : "moveTo"](px, low + py); } brush.closePath(), brush.fill(), brush.stroke(); }
      const shape = brush.getImageData(0, 0, 1440, 900).data, isIn = (x, y) => shape[4 * (Math.round(y) * 1440 + Math.round(x)) + 3] > 127, colour = (x, y) => { const i = 4 * (Math.min(899, Math.max(0, Math.round(y))) * 1440 + Math.round(x)); return lab(lin(data[i] / 255), lin(data[i + 1] / 255), lin(data[i + 2] / 255)); }, all = [];
      for (let py = Math.max(12, Math.floor(low - 170)); py < Math.min(888, low + 170); py += 2) for (let px = 440; px < 1000; px += 2) {
        if (!isIn(px, py) || (isIn(px + 2, py) && isIn(px - 2, py) && isIn(px, py + 2) && isIn(px, py - 2))) continue;
        let nx = 0, ny = 0;
        for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) if (!isIn(px + dx, py + dy)) nx += dx, ny += dy;
        const size = Math.hypot(nx, ny);
        if (!size) continue;
        const around = [6, 8, 10].map((d) => colour(px + (d * nx) / size, py + (d * ny) / size)), water = [0, 1, 2].map((c) => around.reduce((sum, one) => sum + one[c], 0) / 3);
        all.push(Math.max(...[0, 2, 4, 6].map((d) => far(colour(px - (d * nx) / size, py - (d * ny) / size), water))));
      }
      all.sort((a, b) => a - b), found.push(all[Math.floor(all.length / 4)]);
      ink.drawImage(copy, 720 - 240, Math.max(0, Math.min(600, low - 150)), 480, 300, 330 + k * W, n * H, W - 3, H - 3), (ink.fillStyle = "#fff"), (ink.font = "600 20px system-ui"), ink.fillText(found[k].toFixed(1), 340 + k * W, n * H + 26);
    }
    ink.fillText(name, 12, n * H + 95), rows.push([name, ...found]);
  }
  const blob = await out.convertToBlob({ type: "image/jpeg", quality: 0.9 });
  return { rows, sheet: await new Promise((done) => { const reader = new FileReader(); reader.onload = () => done(reader.result), reader.readAsDataURL(blob); }) };
}, FORMS);
mkdirSync(".shots", { recursive: true }), writeFileSync(".shots/seen.jpg", Buffer.from(sheet.split(",")[1], "base64"));
let bad = false;
for (const [name, ...all] of rows) { const isBad = Math.min(...all) < LEAST; bad ||= isBad; console.log(`${isBad ? "BAD " : "ok  "}${name.padEnd(28)} ${["top", "middle", "ground"].map((where, i) => `${where} ${all[i].toFixed(1).padStart(5)}`).join("   ")}`); }
console.log(`at least ${LEAST} everywhere`), await browser.close(), await server?.close(), process.exit(bad ? 1 : 0);
