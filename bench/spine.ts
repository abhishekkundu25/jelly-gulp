// How a spine swims by itself, without a page: node bench/spine.ts [kind] [width] [speed]. Its tail beside a straight line through its head, in its widths, and as swings a second.
import { Body } from "../src/body/body.ts";
import { skinOf } from "../src/body/skin.ts";
import { bring, coming, shapeOf } from "../src/looks/shapes.ts";
await bring(await coming());
const [kind = "you", width = "1", speed = "3"] = process.argv.slice(2), w = Number(width), v = Number(speed) * w, h = 1 / 120;
const lead = { x: 0, y: 0, vx: v, vy: 0, pitch: 0, roll: 1, bend: 0, width: w, mouth: 0, gape: 0.2, aims: 0, isLed: true }, body = new Body(skinOf(shapeOf(kind)), lead, [1, 0, 0]);
let x = 0;
const at: number[][] = [];
for (let n = 0; n < 480; n++) { (x += v * h), body.step({ ...lead, x }, h); if (n >= 180 && n % 2) at.push([0.3, 0.6, 0.8, 1].map((s) => body.place(s)[1] / w)); }
const quick = [0, 1, 2, 3].map((k) => Math.max(...at.slice(1).map((one, i) => Math.abs(one[k]! - at[i]![k]!))) * 60);
const power = [0, 0, 0, 0]; { const y = at.map((one) => one[3]!), mean = y.reduce((a, b) => a + b) / y.length; for (let f = 1; f < 70; f++) { let c = 0, s = 0; y.forEach((value, k) => { const u = (value - mean) * (0.5 - 0.5 * Math.cos((6.2832 * k) / y.length)); c += u * Math.cos((6.2832 * f * k) / y.length), s += u * Math.sin((6.2832 * f * k) / y.length); }); const often = (f * 60) / y.length; power[often < 2 ? 0 : often < 4 ? 1 : often < 8 ? 2 : 3]! += c * c + s * s; } }
const all = power.reduce((a, b) => a + b);
console.log(kind.padEnd(6), "width", width, "speed", speed, "| from top to bottom at 0.3 0.6 0.8 1:", [0, 1, 2, 3].map((k) => (Math.max(...at.map((one) => one[k]!)) - Math.min(...at.map((one) => one[k]!))).toFixed(2)).join(" "), "| widths a second:", quick.map((q) => q.toFixed(1)).join(" "), "| tail at 0-2 2-4 4-8 8+ a second:", power.map((p) => `${Math.round((100 * p) / all)}%`).join(" "));
