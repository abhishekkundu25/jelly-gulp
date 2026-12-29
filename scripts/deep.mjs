// Kinds of the last levels in the light of their own level: node scripts/deep.mjs <name> [columns] [sharp] kind:land:width:sign:tall[:beat:heading] ... → .shots/<name>.jpg. Without any kind: those of level 8.
// `tall`: how many units high the picture is, 14.3 as in the game. Several of a small one: kind*7. With so many arms: kraken~4. Needs `npx vite --port 5293 --strictPort`.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const [name = "deep", columns = "3", ...asked] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 2 });
page.on("pageerror", (error) => console.log(String(error).slice(0, 3000))), page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.text().slice(0, 1500)));
await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
const JUICE = { lantern: ["vanilla", "lemon", "vanilla"], tuna: ["sky", "sky"], glowworm: ["lime", "mint"], angler: ["grape"], queen: ["raspberry"], nautilus: ["orange"], ancient: ["orange"] };
const scenes = asked.map((one) => {
  const [who, land = "midnight", width = "1", sign = "large", tall = "14.3", beat = "1", heading = "0"] = one.split(":"), y = land === "deep" ? 60 : 7, x = 100, all = [];
  // Several creatures in one picture: kind,kind+x+y+width+sign
  who.split(",").forEach((part, n) => {
    const [kindMany, dx = "0", dy = "0", own = width, signed = sign] = part.split("+"), [whole, many = "1"] = kindMany.split("*"), [kind, arms] = whole.split("~"), juices = JUICE[kind] ?? ["sky"];
    for (let i = 0; i < Number(many); i++) { const a = 2.4 * i + n, r = i ? 0.75 * Number(tall) * 0.16 * Math.sqrt(i) : 0; all.push({ kind, ...(arms && { arms: Number(arms) }), x: x + Number(dx) + 1.5 * r * Math.cos(a), y: y + Number(dy) + r * Math.sin(a), width: Number(own) * (0.94 + 0.06 * (i % 3)), sign: signed, juice: juices[i % juices.length], beat: Number(beat) + 1.7 * i, heading: Number(heading) + (many === "1" ? 0 : 0.2 * Math.sin(3 * i)), seed: (0.37 * (i + n)) % 1 }); }
  });
  return { land, x, y, high: land === "deep" ? 115 : 70, tall: Number(tall), time: 7 + Number(beat), all };
});
const shot = await page.evaluate(([scenes, columns]) => {
  const W = 2400 / columns, H = (W * 600) / 960, sheet = Object.assign(document.createElement("canvas"), { width: 2400, height: H * Math.ceil(scenes.length / columns) }), to = sheet.getContext("2d"), canvas = document.querySelector("canvas");
  to.imageSmoothingQuality = "high", scenes.forEach((scene, i) => { window.bench.draw(scene), to.drawImage(canvas, (i % columns) * W, Math.floor(i / columns) * H, W - 3, H - 3); });
  return sheet.toDataURL("image/jpeg", 0.92);
}, [scenes, Number(columns)]);
mkdirSync(".shots", { recursive: true }), writeFileSync(`.shots/${name}.jpg`, Buffer.from(shot.split(",")[1], "base64")), await browser.close();
