// The flesh without a page: node bench/flesh.ts. A body at rest, one that stops, and one that is pushed.
import { Body } from "../src/body/body.ts";
import { Flesh, FLESH } from "../src/body/flesh.ts";
import { skinOf } from "../src/body/skin.ts";
import { shapeOf } from "../src/looks/shapes.ts";
const kind = process.argv[2] ?? "you", flesh = Object.assign(new Flesh(), { jelly: Number(process.argv[4] ?? 0.5) }), lead = { x: 0, y: 0, vx: 0, vy: 0, pitch: 0, roll: 1, bend: 0, width: Number(process.argv[3] ?? 1), mouth: 0, gape: 0.2, aims: 0 };
const body = new Body(skinOf(shapeOf(kind)), lead, [1, 0, 0]);
flesh.takes(0, body);
const h = 1 / 120, far = (): string => { flesh.show(1 / 60); let most = 0, sum = 0; for (let k = 1; k < 13; k++) for (let i = 0; i < 22; i++) { const a = 4 * (32 * k + i), d = Math.hypot(flesh.out[a]!, flesh.out[a + 1]!, flesh.out[a + 2]!); most = Math.max(most, d), sum += d; } return `${(100 * most / lead.width).toFixed(1)}/${(100 * sum / 264 / lead.width).toFixed(1)}`; };
const go = (name: string, seconds: number, each: () => void): void => { const all: string[] = []; for (let n = 0; n < seconds * 120; n++) { each(), flesh.step(h, 0, 0); if (n % 12 === 11) all.push(far()); } console.log(name, all.join(" ")); };
void FLESH;
go("frozen", 1, () => {});
go("rest", 2, () => body.step(lead, h));
let x = 0, v = 0; const w = lead.width;
const move = (to: number, a: number) => () => { v += Math.max(-a * h, Math.min(a * h, to - v)), (x += v * h), body.step({ ...lead, x, vx: v }, h); };
go("goes 4", 1, move(4 * w, 20 * w)), go("stops", 1.6, move(0, 40 * w));
const still = (): void => {};
flesh.lay(0), flesh.kick(0, 0.3, 0.5, 0, 3, 0, 0), go("pushed", 1.5, still), flesh.lay(0), flesh.kick(0, 0.3, 0.34, 0, 0, 0, 5), go("gulps", 1.5, still);
// Along the body, in calm swimming: how far each station is off, on average over a second, up and down and along.
flesh.lay(0); v = 0;
const each = new Float64Array(23), calm = move(2.5 * w, 6 * w);
for (let n = 0; n < 360; n++) { calm(), flesh.step(h, x, 0); if (n >= 240) { flesh.show(1 / 60); for (let i = 0; i < 23; i++) for (let k = 1; k < 13; k++) { const a = 4 * (32 * k + i); each[i]! += Math.hypot(flesh.out[a]!, flesh.out[a + 1]!) / 12 / 120 / w * 100; } } }
console.log("calm 2.5, along it", [...each].map((e) => e.toFixed(1)).join(" "));
