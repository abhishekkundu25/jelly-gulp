// The faces of all kinds beside each other, each head as large as the next: node scripts/faces.mjs [kind,kind ...] [--columns 8] → .shots/faces.jpg. Of each kind three: calm, in fright just before it goes in, and as somebody larger than you.
// The eyes are found in the shape itself. Whoever has none is left out.
import { mkdirSync, writeFileSync } from "node:fs";
import { serveSource } from "./serve.mjs";
import { chromium } from "./silent.mjs";
const args = process.argv.slice(2), columns = Number(args.includes("--columns") ? args[args.indexOf("--columns") + 1] : 6), asked = args[0] && !args[0].startsWith("--") ? args[0].split(",") : null;
const server = await serveSource(), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 150, height: 150 }, deviceScaleFactor: 2 });
page.on("pageerror", (error) => console.log("ERROR", String(error).slice(0, 400)));
await page.goto(`${server.url}bench/looks.html`), await page.waitForFunction(() => window.bench, null, { timeout: 60000 });
const { url, told } = await page.evaluate(async ([asked, columns]) => {
  const { draw, shapeOf } = window.bench, { bring, coming } = await import("/src/looks/shapes.ts"), FIRST = ["bean", "shrimp", "gummy", "silver", "parasol", "puffer", "eel", "carp", "shark", "corsair", "whale"], late = await coming();
  await bring(late);
  const kinds = asked ?? [...FIRST, ...late.filter((kind) => !FIRST.includes(kind))], canvas = document.querySelector("canvas"), S = 150, told = [], heads = [];
  for (const kind of kinds) {
    const { position, loose, finish } = shapeOf(kind), eyes = [];
    // Its eyes were put in last, and both are alike. Lamps along its side are made as eyes are, and come before them.
    for (let i = loose.length / 2 - 1; i >= 0; i--) { if (loose[2 * i + 1] !== 3) { if (eyes.length) break; continue; } if (eyes.length && Math.abs(loose[2 * i] - eyes[0][3]) > 1e-4) break; eyes.push([position[3 * i], position[3 * i + 1], position[3 * i + 2], loose[2 * i]]); }
    if (!eyes.length || ["arm", "tip", "wreck", "ribs", "ship", "submarine"].includes(kind)) continue;
    const near = eyes.filter(([, , z]) => z >= 0), far = eyes.filter(([, , z]) => z < 0), mean = (all, k) => all.reduce((sum, one) => sum + one[k], 0) / (all.length || 1), eyeX = mean(near.length ? near : eyes, 0), eyeY = mean(near.length ? near : eyes, 1), radius = mean(eyes, 3);
    // As high as the trunk is at its eyes.
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < position.length / 3; i++) if (finish[4 * i + 1] < 0.5 && loose[2 * i + 1] !== 3 && Math.abs(position[3 * i] - eyeX) < 0.05) low = Math.min(low, position[3 * i + 1]), high = Math.max(high, position[3 * i + 1]);
    const tall = Math.max(high - low, 4 * radius), y = Number.isFinite(low) ? 0.5 * (low + high) : eyeY;
    heads.push({ kind, x: eyeX, y, tall }), told.push([kind, radius / tall, far.length ? Math.hypot(mean(far, 0) - eyeX, mean(far, 1) - eyeY, mean(far, 2) - mean(near, 2)) / (2 * radius) : 0]);
  }
  const rows = Math.ceil(heads.length / columns), sheet = Object.assign(document.createElement("canvas"), { width: columns * 3 * S + (columns - 1) * 8, height: rows * (S + 18) }), pen = sheet.getContext("2d");
  pen.fillStyle = "#123", pen.fillRect(0, 0, sheet.width, sheet.height), pen.font = "13px sans-serif";
  heads.forEach(({ kind, x, y, tall }, n) => {
    const left = (n % columns) * (3 * S + 8), top = Math.floor(n / columns) * (S + 18), W = 2.2;
    [["food", 0], ["food", 1], ["large", 0]].forEach(([sign, startled], k) => {
      draw({ x: 100 + (x + 0.10 * tall) * W, y: 30 + y * W, tall: 2.0 * tall * W, high: 90, time: 7, all: [{ kind, x: 100, y: 30, width: W, sign, startled, heading: 0, roll: 1, beat: 0.6, juice: "lemon" }] });
      pen.drawImage(canvas, left + k * S, top, S, S);
    });
    pen.fillStyle = "#fff", pen.fillText(kind, left + 4, top + S + 13);
  });
  return { url: sheet.toDataURL("image/jpeg", 0.92), told };
}, [asked, columns]);
mkdirSync(".shots", { recursive: true }), writeFileSync(".shots/faces.jpg", Buffer.from(url.split(",")[1], "base64"));
console.log(told.map(([kind, size, apart]) => `${kind.padEnd(12)} eye ${size.toFixed(3)} of its head, ${apart ? `${apart.toFixed(2)} of their own widths apart` : "one to be seen"}`).join("\n")), await browser.close(), await server.close(), process.exit(0);
