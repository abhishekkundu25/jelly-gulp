// Two versions side by side in the same run: node scripts/compare.mjs <old> <new> [--seconds 150] [--size phone] [--seed 7] [--look]
// A version is a commit, or `now` for the files as they are, or `now` with words replaced in them: "now|path|from|to" (for a quick "what if").
// Tells for each moment by how many points the pictures differ, whether the runs are still the same, and what each picture costs the graphics chip: both in turns, waited for, the quickest
// fifth. A version against itself has to differ by nothing. `--look` keeps the three moments that differ most in .shots/compare: old, new, and where, three times as large.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { rolldown } from "rolldown";
import { build } from "vite";
import * as browsers from "./silent.mjs";
const args = process.argv.slice(2), text = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), seconds = Number(text("seconds", 150)), seed = Number(text("seed", 7)), only = text("size", ""), kind = text("in", "chromium"), names = args.filter((one, i) => !one.startsWith("--") && (i === 0 || !args[i - 1].startsWith("--") || args[i - 1] === "--look"));
const SIZES = { desk: [1440, 900, 2], phone: [390, 844, 3] }, root = resolve(".builds/compare");
rmSync(root, { recursive: true, force: true }), mkdirSync(root, { recursive: true });
for (const [i, name] of names.entries()) {
  const from = join(root, `from${i}`), [what, ...changes] = name.split("|");
  mkdirSync(from);
  if (what === "now") for (const one of ["src", "index.html", "vite.config.ts", "package.json", "tsconfig.json", "public"]) existsSync(one) && cpSync(one, join(from, one), { recursive: true });
  else execFileSync("sh", ["-c", `git archive ${JSON.stringify(what)} | tar -x -C ${JSON.stringify(from)}`]);
  symlinkSync(resolve("node_modules"), join(from, "node_modules"));
  for (let k = 0; k < changes.length; k += 3) {
    const file = join(from, changes[k]), was = readFileSync(file, "utf8");
    if (!was.includes(changes[k + 1])) throw new Error(`Not in ${changes[k]}: ${changes[k + 1]}`);
    writeFileSync(file, was.replace(changes[k + 1], () => changes[k + 2]));
  }
  await build({ root: from, configFile: join(from, "vite.config.ts"), logLevel: "error", build: { outDir: join(root, String(i)), emptyOutDir: true } });
}
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const server = createServer((request, response) => {
  const path = request.url.split("?")[0], file = join(root, path.endsWith("/") ? `${path}index.html` : path);
  if (path === "/") return void response.writeHead(200, { "content-type": "text/html" }).end("<body style=margin:0>");
  existsSync(file) ? response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file)) : response.writeHead(404).end();
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const browser = await browsers[kind].launch();
try {
  for (const [size, [width, height, ratio]] of Object.entries(SIZES)) {
    if (only && only !== size) continue;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
    page.on("pageerror", (error) => (console.log(String(error)), (process.exitCode = 1)));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const { rows, kept } = await page.evaluate(async ({ count, seconds, seed, code, look }) => {
      const sides = [], at = (list, part) => [...list].sort((a, b) => a - b)[Math.floor(part * (list.length - 1))];
      for (let i = 0; i < count; i++) {
        const frame = Object.assign(document.createElement("iframe"), { src: `/${i}/?still&seed=${seed}` });
        frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0", document.body.append(frame);
        await new Promise((done) => (frame.onload = done));
        const own = frame.contentWindow;
        while (!own.gulp) await new Promise((next) => setTimeout(next, 10));
        own.eval(code);
        const canvas = own.document.querySelector("canvas"), gl = canvas.getContext("webgl2");
        // Its own hands: they are the same, and each sees its own run.
        sides.push({ own, gl, canvas, by: own.eval("hands").HANDS.good(seed), one: new Uint8Array(4) });
      }
      const wait = ({ gl, one }) => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
      const rows = [], kept = [], known = ["burst", "pull", "swallowed", "rush", "arrived", "giant"];
      let after = 0;
      for (let i = 0; i < 60 * seconds; i++) {
        let told = [];
        for (const side of sides) { const { gulp } = side.own, events = gulp.step(1 / 60, side.by(gulp.rules, 1 / 60)); told = events.map(({ kind }) => kind).filter((kind) => known.includes(kind)); gulp.draw(1 / 60, events); }
        if (told.length) after = 14;
        if (i % 300 !== 150 && !told.length && !(after > 0 && --after === 0)) { if (i % 60 === 0) sides.forEach(wait), await new Promise((next) => setTimeout(next)); continue; }
        const pictures = sides.map((side) => { side.own.gulp.draw(0); const { gl, canvas } = side, list = new Uint8Array(4 * canvas.width * canvas.height); gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, list); return list; });
        const times = sides.map(() => []);
        for (let k = 0; k < 30; k++) for (let s = 0; s < sides.length; s++) { const side = sides[(s + k) % sides.length], from = performance.now(); side.own.gulp.draw(0), wait(side), times[(s + k) % sides.length].push(performance.now() - from); }
        const [a, b = a] = pictures, { width, height } = sides[0].canvas;
        let few = 0, far = 0, worst = 0, x = 0, y = 0;
        for (let p = 0; p < a.length; p += 4) { const d = Math.max(Math.abs(a[p] - b[p]), Math.abs(a[p + 1] - b[p + 1]), Math.abs(a[p + 2] - b[p + 2])); if (d > 2) few++; if (d > 8) far++; if (d > worst) (worst = d), (x = (p / 4) % width), (y = Math.floor(p / 4 / width)); }
        const states = sides.map(({ own: { gulp: { rules: { truth } } } }) => JSON.stringify([truth.you.x, truth.you.y, truth.you.width, truth.creatures.length, truth.depth])), row = { time: i / 60, what: `${told.join(", ") || sides[0].own.gulp.rules.truth.phase}`, cost: times.map((list) => at(list, 0.2)), few: (400 * few) / a.length, far: (400 * far) / a.length, worst, same: states.every((one) => one === states[0]) };
        rows.push(row);
        if (look && worst > 2) {
          // Where most of it is: the tile with the largest sum.
          const TILE = 220, w = Math.ceil(width / TILE), sums = new Map();
          for (let p = 0; p < a.length; p += 16) { const d = Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]); if (d > 4) { const key = Math.floor(((p / 4) % width) / TILE) + w * Math.floor(Math.floor(p / 4 / width) / TILE); sums.set(key, (sums.get(key) ?? 0) + d); } }
          const [most] = [...sums].sort((c, d) => d[1] - c[1])[0] ?? [0], x0 = Math.min((most % w) * TILE, width - TILE), y0 = Math.min(Math.floor(most / w) * TILE, height - TILE), sheet = Object.assign(document.createElement("canvas"), { width: 9 * TILE, height: 3 * TILE }), pen = sheet.getContext("2d");
          pen.imageSmoothingEnabled = false;
          for (let s = 0; s < 3; s++) { const image = new ImageData(TILE, TILE); for (let v = 0; v < TILE; v++) for (let u = 0; u < TILE; u++) { const from = 4 * (x0 + u + width * (y0 + TILE - 1 - v)), to = 4 * (u + TILE * v); for (let c = 0; c < 3; c++) image.data[to + c] = s === 0 ? a[from + c] : s === 1 ? b[from + c] : 8 * Math.abs(a[from + c] - b[from + c]); image.data[to + 3] = 255; } const small = new OffscreenCanvas(TILE, TILE); small.getContext("2d").putImageData(image, 0, 0), pen.drawImage(small, 3 * TILE * s, 0, 3 * TILE, 3 * TILE); }
          kept.push({ far: row.few, name: `${row.time.toFixed(1)}`, url: sheet.toDataURL("image/png") }), kept.sort((c, d) => d.far - c.far), kept.splice(3);
        }
        await new Promise((next) => setTimeout(next));
      }
      return { rows, kept };
    }, { count: names.length, seconds, seed, code, look: args.includes("--look") });
    const mean = (k) => rows.reduce((sum, { cost }) => sum + cost[k], 0) / rows.length, dear = (k) => Math.max(...rows.map(({ cost }) => cost[k])), change = (k, of) => (k ? ` (${((100 * of(k)) / of(0) - 100).toFixed(0)} %)` : "");
    console.log(`${size}: ${rows.length} moments, middle ${names.map((_, k) => `${mean(k).toFixed(2)}${change(k, mean)}`).join(" -> ")} ms; dearest ${names.map((_, k) => `${dear(k).toFixed(2)}${change(k, dear)}`).join(" -> ")} ms; runs ${rows.every(({ same }) => same) ? "the same" : `part at ${rows.find(({ same }) => !same).time.toFixed(1)} s`}; at most ${Math.max(...rows.map(({ few }) => few)).toFixed(2)} % of the points differ, ${Math.max(...rows.map(({ far }) => far)).toFixed(2)} % clearly, by ${Math.max(...rows.map(({ worst }) => worst))} of 255 at most`);
    for (const { time, what, cost, few, far, worst } of [...rows].sort((a, b) => b.cost[0] - a.cost[0]).slice(0, 4)) console.log(`  dear at ${time.toFixed(1)} s, ${what}: ${cost.map((ms) => ms.toFixed(2)).join(" -> ")} ms, ${few.toFixed(2)} % differ, ${far.toFixed(2)} % clearly (${worst})`);
    for (const { time, what, few, far, worst } of [...rows].sort((a, b) => b.far - a.far).slice(0, 3)) if (worst > 2) console.log(`  differs at ${time.toFixed(1)} s, ${what}: ${few.toFixed(2)} %, ${far.toFixed(2)} % clearly, by ${worst}`);
    if (kept.length) mkdirSync(".shots/compare", { recursive: true });
    for (const { name, url } of kept) writeFileSync(`.shots/compare/${size}-${name}.png`, Buffer.from(url.split(",")[1], "base64")), console.log(`  .shots/compare/${size}-${name}.png`);
    await page.close();
  }
} finally { await browser.close(), server.close(); }
