// A whole fight with the kraken in the game, played by a hand of code: node scripts/fight.mjs [hand] [seed] [--size 390x844] [--name fight] [--big: each picture by itself, in full] → .shots/<name>.jpg: how each arm comes, rolls up, reaches, lies there and is bitten off, and the end.
// Needs `npx vite --port 5377 --strictPort`, or GAME.
import { mkdirSync, writeFileSync } from "node:fs";
import { rolldown } from "rolldown";
import { chromium } from "./silent.mjs";
const args = process.argv.slice(2), text = (key, usual) => (args.includes(`--${key}`) ? args[args.indexOf(`--${key}`) + 1] : usual), [hand = "middle", seed = "51"] = args.filter((one, i) => !one.startsWith("--") && !(args[i - 1] ?? "").startsWith("--")), [width, height] = text("size", "1200x750").split("x").map(Number), name = text("name", "fight"), columns = width > height ? 6 : 12;
const { output: [{ code }] } = await (await rolldown({ input: "tests/hands.ts", platform: "browser", logLevel: "silent" })).generate({ format: "iife", name: "hands" });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height } });
page.on("pageerror", (e) => console.log("ERROR", String(e).slice(0, 400))), await page.routeWebSocket(/.*/, () => {});
await page.goto(`${process.env.GAME ?? "http://localhost:5377/"}?still&seed=${seed}&runs=9&depth=11&width=1.38`), await page.waitForFunction(() => window.gulp, null, { timeout: 60000 }), await page.addScriptTag({ content: code });
const all = await page.evaluate(async ([hand, seed, big]) => {
  const { rules, step, draw } = window.gulp, { truth } = rules, by = window.hands.HANDS[hand](seed), canvas = document.querySelector("canvas"), out = [], told = [], w = big ? canvas.width : 480, h = Math.round((w * canvas.height) / canvas.width);
  await window.gulp.ready.meets(["kraken", "arm", "tip", "calf"]); for (let i = 0; i < 3000 && window.gulp.prepare() < 1; i++) await new Promise((r) => setTimeout(r, 4));
  rules.press(), document.getElementById("wake")?.remove();
  let time = 0, label = "";
  const keep = (what) => { const copy = Object.assign(document.createElement("canvas"), { width: w, height: h }), pen = copy.getContext("2d"); pen.drawImage(canvas, 0, 0, w, h), (pen.font = "600 17px system-ui"), (pen.fillStyle = "#fff"), pen.fillText(`${time.toFixed(1)} s  ${what}`, 10, h - 12); const said = document.querySelector(".say.on")?.textContent; if (said) pen.fillText(`"${said}"`, 10, h - 34); out.push(copy.toDataURL("image/jpeg", 0.85)); };
  const due = [];
  for (; time < 260; time += 1 / 60) {
    const events = step(1 / 60, by(rules, 1 / 60));
    for (const e of events) {
      if (e.kind === "arm") { told.push(`${time.toFixed(1)} ${e.state} ${e.left}`); for (const [state, wait, what] of [["comes", 1.0, "comes in"], ["winds", 0.8, "rolls up"], ["reaches", 0.22, "reaches"], ["misses", 0.5, "lies there"], ["bitten", 0.10, "bitten off"], ["bitten", 0.55, "draws back"], ["holds", 0.2, "has you"], ["holds", 0.8, "its mouth comes"], ["ends", 0.6, "lets go"]]) if (e.state === state) due.push([time + wait, what]); }
      if (["swallowed", "spat", "won", "ready", "over"].includes(e.kind)) told.push(`${time.toFixed(1)} ${e.kind}`), due.push([time + 0.25, e.kind]);
      if (e.kind === "giant" && e.state === "rests") due.push([time + 1.5, "sinks"], [time + 4, "at its bed"]);
      if (e.kind === "sock" && truth.giant.id === e.id) due.push([time + (e.state === "begins" ? 1.3 : 0.4), "swallowed"]);
    }
    if (!time) due.push([1.5, "there it is"]);
    // The picture is drawn each time, so that all that glides on in it is as it would be.
    draw(1 / 60, events), due.sort((a, b) => a[0] - b[0]);
    while (due[0] && due[0][0] <= time) (label = due.shift()[1]), keep(label);
    if (events.some(({ kind }) => kind === "won")) { for (let i = 0; i < 40; i++) draw(1 / 60, step(1 / 60, null)), (time += 1 / 60); keep("won"); break; }
  }
  return { out, told };
}, [hand, Number(seed), args.includes("--big")]);
console.log(all.told.join("; "));
if (args.includes("--big")) { mkdirSync(`.shots/${name}`, { recursive: true }), all.out.forEach((url, i) => writeFileSync(`.shots/${name}/${String(i).padStart(2, "0")}.jpg`, Buffer.from(url.split(",")[1], "base64"))), await browser.close(), process.exit(); }
const sheet = await browser.newPage({ viewport: { width: 2400, height: 300 } });
await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${columns},1fr);gap:2px}img{width:100%;display:block}</style>${all.out.map((url) => `<img src="${url}">`).join("")}`), await sheet.waitForTimeout(300);
mkdirSync(".shots", { recursive: true }), await sheet.screenshot({ path: `.shots/${name}.jpg`, type: "jpeg", quality: 88, fullPage: true }), await browser.close();
