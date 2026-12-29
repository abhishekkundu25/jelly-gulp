// Everybody as a shadow, whom one has to know from that alone: node scripts/shadows.mjs kind=width ... → .shots/shadows.png. All in one scale, `you` at 1 and 2.1 first.
import { writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const asked = process.argv.slice(2).map((one) => one.split("=")), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
page.on("pageerror", (error) => console.log(String(error).slice(0, 2000)));
await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
const shot = await page.evaluate((asked) => {
  const { shapeOf, kindOf } = window.bench, canvas = Object.assign(document.createElement("canvas"), { width: 1600, height: 1150 }), to = canvas.getContext("2d");
  to.fillStyle = "#cfe6f2", to.fillRect(0, 0, 1600, 1150);
  let x = 30, y = 40, row = 0;
  const unit = Number(asked.find(([k]) => k === "unit")?.[1] ?? 44);
  for (const [kind, width] of asked.filter(([k]) => k !== "unit")) {
    const { position, index } = shapeOf(kind), { shows } = kindOf(kind), size = unit * Number(width), c = Math.cos(shows), s = Math.sin(shows), px = [], py = [];
    for (let i = 0; i < position.length; i += 3) px.push(size * (c * position[i] - s * position[i + 2])), py.push(-size * position[i + 1]);
    const from = Math.min(...px), wide = Math.max(...px) - from, top = Math.min(...py), high = Math.max(...py) - top;
    if (x + wide > 1580) x = 30, y += row + 44, row = 0;
    to.fillStyle = to.strokeStyle = "#0b1f33", to.lineWidth = 0.7;
    for (let i = 0; i < index.length; i += 3) { to.beginPath(); const [a, b, d] = [index[i], index[i + 1], index[i + 2]]; for (const [k, n] of [["moveTo", a], ["lineTo", b], ["lineTo", d]]) to[k](x + px[n] - from, y + py[n] - top); to.closePath(), to.fill(), to.stroke(); }
    to.font = "15px system-ui", to.fillText(`${kind}  ${width}`, x, y + high + 20), (x += wide + 40), (row = Math.max(row, high));
  }
  return canvas.toDataURL("image/png");
}, asked);
writeFileSync(".shots/shadows.png", Buffer.from(shot.split(",")[1], "base64"));
await browser.close();
