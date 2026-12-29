// How well one sees what fits, everywhere: node scripts/glows.mjs [land ...]. For the top, the middle and the ground of every land a small fish is drawn once with the gold light of food around it and once without,
// and the water around it is held against itself (as far apart as eyes find them, OKLab, times 100): that much the light alone says. Needs `npx vite --port 5293 --strictPort`.
import { chromium } from "./silent.mjs";
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
console.log((await page.evaluate((only) => {
  const { draw, LANDS } = window.bench, canvas = document.querySelector("canvas"), pen = Object.assign(document.createElement("canvas"), { width: 960, height: 600 }).getContext("2d", { willReadFrequently: true });
  const lab = (r, g, b) => { const [R, G, B] = [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), l = Math.cbrt(0.4122 * R + 0.5363 * G + 0.0815 * B), m = Math.cbrt(0.2119 * R + 0.6807 * G + 0.1074 * B), s = Math.cbrt(0.0883 * R + 0.2817 * G + 0.63 * B); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
  return Object.keys(LANDS).filter((id) => !only.length || only.includes(id)).map((id) => {
    const high = 22, tall = 11.1, all = [[high - 5, high - 2.5], [high / 2, high / 2], [5.5, 3]].map(([middle, y]) => {
      const looks = ["food", "none"].map((sign) => { draw({ land: id, x: 100, y: middle, tall, high, time: 7, all: [{ kind: "flyer", sign, juice: "sky", x: 100, y, width: 0.6, heading: 0, beat: 1 }] }), pen.drawImage(canvas, 0, 0); return pen.getImageData(0, 0, 960, 600).data; }), found = [];
      for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283, x = Math.round(480 + 36 * (1.25 * Math.cos(a))), row = Math.round(300 - 54 * (y - middle) - 36 * 0.72 * Math.sin(a)), at = 4 * (960 * row + x), [p, q] = looks.map((data) => lab(data[at], data[at + 1], data[at + 2])); found.push(100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }
      return found.sort((a, b) => a - b)[10];
    });
    return `${id.padEnd(10)} top ${all[0].toFixed(1).padStart(5)}   middle ${all[1].toFixed(1).padStart(5)}   ground ${all[2].toFixed(1).padStart(5)}`;
  });
}, process.argv.slice(2))).join("\n")), await browser.close();
