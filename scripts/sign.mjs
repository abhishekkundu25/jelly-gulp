// The one sign, held against each other: node scripts/sign.mjs [sea] → .shots/sign.jpg and numbers. Rows are what the light says, once from near by and once with
// a body of 20 points; columns are how it is seen: as it is, in grey, by three sorts of colour blind eyes, and blurred.
import { chromium } from "./silent.mjs";
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });
page.on("pageerror", (error) => console.log(String(error).slice(0, 2000)));
await page.goto(process.env.URL ?? "http://localhost:5293/bench/looks.html"), await page.waitForFunction(() => window.bench);
const { numbers, sheet } = await page.evaluate(async (sea) => {
  const { bench } = window, canvas = document.querySelector("canvas"), KINDS = ["bean", "gummy", "shrimp", "shark"], SIGNS = ["food", "even", "large", "sock"];
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), non = (v) => ((c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055))(Math.min(1, Math.max(0, v)));
  // How eyes without one of the three sorts of cones see it (Machado, Oliveira and Fernandes 2009).
  const EYES = {
    "as it is": [1, 0, 0, 0, 1, 0, 0, 0, 1], "in grey": [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
    protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  };
  const seen = (data, m) => { const out = new Uint8ClampedArray(data.length); for (let i = 0; i < data.length; i += 4) { const [r, g, b] = [0, 1, 2].map((k) => lin(data[i + k] / 255)); for (let k = 0; k < 3; k++) out[i + k] = 255 * non(m[3 * k] * r + m[3 * k + 1] * g + m[3 * k + 2] * b); out[i + 3] = 255; } return out; };
  const lab = ([r, g, b]) => { const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.026 * l + 0.7828 * m - 0.8087 * s]; };
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  /** Four kinds beside each other, each with a body of `size` points, in a strip of the canvas, in light and in deep water and before the ground. */
  const PLACES = { high: 60, low: 6.5, ground: 0.4 };
  function shoot(sign, size, where, juices) {
    const tall = 14.8, unit = size ? size / (innerHeight / tall) : 1.5, step = size ? 3.2 * unit : 4.6;
    bench.draw({ sea, x: 100, y: PLACES[where] + (where === "high" ? 4 : 0), tall, time: 7, all: KINDS.map((kind, i) => ({ kind, x: 100 + (i - 1.5) * step, y: PLACES[where] + (where === "high" ? 4 : 0), width: unit, sign, juice: juices[i], beat: 1 + i })) });
    const wide = Math.ceil((4 * step * canvas.height) / tall), high = Math.ceil((1.9 * unit * canvas.height) / tall), copy = new OffscreenCanvas(wide, high), to = copy.getContext("2d");
    to.drawImage(canvas, (canvas.width - wide) / 2, (canvas.height - high) / 2, wide, high, 0, 0, wide, high);
    return to.getImageData(0, 0, wide, high);
  }
  const MIXED = ["lemon", "raspberry", "orange", "grape"], page = document.createElement("canvas"), names = Object.keys(EYES), WIDE = 520, HIGH = 88, to = Object.assign(page, { width: 90 + WIDE * (names.length + 0), height: 30 + 16 * HIGH + 10 }).getContext("2d");
  to.fillStyle = "#101820", to.fillRect(0, 0, page.width, page.height), (to.fillStyle = "#fff"), (to.font = "16px system-ui");
  names.forEach((name, i) => to.fillText(name, 100 + WIDE * i, 20));
  let row = 0;
  for (const [size, where] of [[0, "low"], [20, "high"], [20, "low"], [20, "ground"]]) for (const sign of SIGNS) {
    to.fillStyle = "#fff", to.fillText(sign, 8, 30 + HIGH * row + 40), to.fillText(size ? `20, ${where}` : "", 8, 30 + HIGH * row + 60);
    const parts = [shoot(sign, size, where, MIXED)];
    names.forEach((name, i) => { let x = 90 + WIDE * i; for (const shot of parts) { const part = new OffscreenCanvas(shot.width, shot.height), much = Math.min((HIGH - 4) / shot.height, (WIDE - 10) / shot.width); part.getContext("2d").putImageData(new ImageData(seen(shot.data, EYES[name]), shot.width, shot.height), 0, 0), to.drawImage(part, x, 30 + HIGH * row, shot.width * much, shot.height * much), (x += (WIDE - 6) / parts.length); } });
    row++;
  }
  // How far apart the signs are at 20 points: for each kind and juice the light of its body, and that of the ring of water around it.
  const juicy = Object.keys(bench.JUICES).filter((name) => !["clear", "mint", "vanilla"].includes(name)), numbers = [];
  const found = {}, MIDDLE = [6, 16, 0, 22];
  for (const where of Object.keys(PLACES)) for (const sign of SIGNS) for (const juice of juicy) {
    const shot = shoot(sign, 20, where, [juice, juice, juice, juice]), step = shot.width / 4;
    KINDS.forEach((kind, k) => {
      if (kind === "shrimp") return;
      for (const [eye, m] of Object.entries(EYES)) {
        const data = seen(shot.data, m), mean = (from, until) => { const sum = [0, 0, 0]; let n = 0; for (let y = 0; y < shot.height; y++) for (let x = Math.floor(k * step); x < (k + 1) * step; x++) { const r = Math.hypot(x - (k + 0.5) * step - MIDDLE[k], y - shot.height / 2); if (r < from || r > until) continue; const i = 4 * (y * shot.width + x); for (let c = 0; c < 3; c++) sum[c] += lin(data[i + c] / 255); n++; } return lab(sum.map((v) => v / n)); };
        ((found[`${where} ${eye} ${kind}`] ??= {})[sign] ??= []).push({ juice, body: mean(0, 15), ring: mean(24, 34) });
      }
    });
  }
  // The worst pair over all juices: bodies and rings together.
  const PAIRS = [["food", "even"], ["food", "large"], ["even", "large"]], worst = {};
  for (const [where, signs] of Object.entries(found)) for (const [a, b] of PAIRS) for (const one of signs[a]) for (const other of signs[b]) {
    const eye = where.split(" ").slice(1, -1).join(" "), key = `${a}/${b} ${eye}`, apart = Math.hypot(far(one.body, other.body), far(one.ring, other.ring));
    if (!worst[key] || apart < worst[key].apart) worst[key] = { apart, where, juices: `${one.juice}/${other.juice}`, light: `${one.body[0].toFixed(2)}/${other.body[0].toFixed(2)}` };
  }
  for (const [key, { apart, where, juices, light }] of Object.entries(worst)) numbers.push(`${key.padEnd(22)} ${apart.toFixed(3)}  ${where}, ${juices}, light ${light}`);
  return { numbers, sheet: page.toDataURL("image/jpeg", 0.93) };
}, process.argv[2] ?? "tide-pool");
(await import("node:fs")).writeFileSync(".shots/sign.jpg", Buffer.from(sheet.split(",")[1], "base64"));
console.log(numbers.join("\n"));
await browser.close();
