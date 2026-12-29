// Whether one can read the words everywhere: node scripts/words.mjs [url]. Part of `npm run check`.
// Before the ground, the middle and the top of the water of every place and of every land that is still to come, on a desk and on a phone, each line of the page is shown and the
// letters are held against what lies behind them: the brightest twentieth of it. As WCAG counts it, white letters need 4.5 to 1.
import { mkdirSync } from "node:fs";
import { serveSource } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const LEAST = 4.5, asked = process.argv.find((one) => one.startsWith("http")), server = asked ? null : await serveSource(), browser = await chromium.launch(), worst = new Map(), shots = [];
let isBad = false;
mkdirSync(".shots", { recursive: true });
await Promise.all([["desk", 1280, 800], ["phone", 390, 844]].map(async ([shape, width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (error) => (console.log("BAD ", String(error).slice(0, 300)), (isBad = true)));
  await page.goto(`${asked ?? server.url}?still&seed=7&width=1.05`), await page.waitForFunction(() => window.gulp?.finds), await page.addStyleTag({ content: "* { transition: none !important; animation: none !important }" });
  const places = await page.evaluate(async () => {
    const { SEAS } = await import("/src/seas/index.ts"), { lookIn } = await import("/src/seas/ground.ts"), { LANDS } = await import("/src/seas/lands.ts"), { rules, step } = window.gulp;
    window.looks = [...SEAS.flatMap((make) => { const sea = make(7); return sea.places.map((place, i) => [`${sea.name}, ${place.id}`, lookIn(sea, i)]); }), ...Object.entries(LANDS).map(([id, look]) => [`land ${id}`, look])];
    rules.press(), step(1 / 60, null), document.querySelector("#page").classList.remove("title");
    window.stands = (n, part) => {
      const { truth } = rules, { draw } = window.gulp, [, look] = window.looks[n];
      truth.sea = { ...truth.sea, places: truth.sea.places.map((place) => ({ ...place, look })) }, truth.creatures.length = 0;
      const low = 0.34 * truth.view.tall, high = truth.tall - 0.42 * truth.view.tall;
      truth.view.y = low + (high - low) * part, truth.you.y = truth.view.y, draw(0);
    };
    return window.looks.map(([name]) => name);
  });
  const LINES = { say: ["You grow into a new sea", ""], near: ["Hold to dash. It costs a little size.", "translate(50vw, 62vh) translateX(-50%)"], name: ["Veil", `translate(${width / 2}px, ${0.36 * height}px) translate(-50%, -50%)`], found: ["The Party Submarine", `translate(${width / 2}px, ${0.36 * height}px) translate(-50%, -50%)`], press: ["", ""] };
  for (const [n, place] of places.entries()) for (const [where, part] of [["ground", 0], ["middle", 0.5], ["top", 1]]) {
    await page.evaluate(([n, part]) => window.stands(n, part), [n, part]);
    for (const [line, [text, transform]] of Object.entries(LINES)) {
      const box = await page.evaluate(([line, text, transform]) => {
        const page = document.querySelector("#page"), one = page.querySelector(line === "press" ? ".press" : line === "name" || line === "found" ? ".name" : ".say");
        for (const other of page.children) other.style.visibility = other === one ? "visible" : "hidden";
        page.dataset.phase = line === "press" ? "running belly" : "running", one.classList.toggle("near", line === "near"), one.classList.toggle("find", line === "found"), one.classList.add("on"), (one.style.transform = transform), text && (one.textContent = text);
        const range = document.createRange(); range.selectNodeContents(line === "press" ? one.querySelector("b") : one);
        const { x, y, width, height } = range.getBoundingClientRect();
        return { x, y, width, height, isIn: x >= 0 && x + width <= innerWidth };
      }, [line, text, transform]);
      if (n === 1 && shape === "desk" && where === "ground") shots.push((await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64"));
      // What lies behind the letters, without them.
      await page.addStyleTag({ content: "#page.bare * { color: transparent !important }" }), await page.evaluate(() => document.querySelector("#page").classList.add("bare"));
      const png = (await page.screenshot({ clip: { x: Math.max(0, box.x), y: box.y, width: Math.min(box.width, width), height: box.height } })).toString("base64");
      const told = await page.evaluate(async (png) => {
        document.querySelector("#page").classList.remove("bare");
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), pen = new OffscreenCanvas(image.width, image.height).getContext("2d");
        pen.drawImage(image, 0, 0);
        const { data } = pen.getImageData(0, 0, image.width, image.height), lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), all = [];
        for (let i = 0; i < data.length; i += 4) all.push(0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]));
        all.sort((a, b) => a - b);
        return 1.05 / (all[Math.floor(0.95 * all.length)] + 0.05);
      }, png);
      const was = worst.get(place) ?? { much: Infinity };
      if (told < was.much) worst.set(place, { much: told, what: `${line} at the ${where} on a ${shape}` });
      if (!box.isIn) isBad = true, console.log(`BAD   ${line} is wider than the page on a ${shape}`);
    }
  }
}));
for (const [place, { much, what }] of worst) { const isLow = much < LEAST; isBad ||= isLow; console.log(`${isLow ? "BAD " : "ok  "}${place.padEnd(28)} at least ${much.toFixed(1)} to 1, ${what}`); }
console.log(`at least ${LEAST} to 1 everywhere`);
const sheet = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
await sheet.setContent(`<style>body{margin:0;display:grid;grid-template-columns:1fr 1fr}img{width:100%;display:block}</style>${shots.map((data) => `<img src="data:image/jpeg;base64,${data}">`).join("")}`), await sheet.waitForTimeout(200), await sheet.screenshot({ path: ".shots/words.jpg", type: "jpeg", quality: 88 });
await browser.close(), await server?.close(), process.exit(isBad ? 1 : 0);
