// How the flesh rings after a push, as swings a second and the seconds until a fifth is left: node bench/swings.ts [kind] [width]
import { Body } from "../src/body/body.ts";
import { Flesh } from "../src/body/flesh.ts";
import { skinOf } from "../src/body/skin.ts";
import { bring, coming, shapeOf } from "../src/looks/shapes.ts";
await bring(await coming());
const kind = process.argv[2] ?? "you", w = Number(process.argv[3] ?? 1), flesh = new Flesh(), lead = { x: 0, y: 0, vx: 0, vy: 0, pitch: 0, roll: 1, bend: 0, width: w, mouth: 0, gape: 0.2, aims: 0, isLed: true }, body = new Body(skinOf(shapeOf(kind)), lead, [1, 0, 0]);
flesh.takes(0, body);
const ring = (name: string, push: () => void, place: number, axis: number): void => {
  flesh.lay(0), push();
  const all: number[] = [];
  for (let n = 0; n < 240; n++) flesh.step(1 / 120, 0, 0), n & 1 && (flesh.show(1 / 60), all.push((100 * flesh.out[4 * (32 * place + 6) + axis]!) / w));
  let turns = 0;
  const signs: number[] = [];
  for (let i = 1; i < all.length; i++) if (all[i]! * all[i - 1]! < 0 && Math.abs(all[i]! - all[i - 1]!) > 0.02) turns++, signs.push(i / 60);
  const most = Math.max(...all.map(Math.abs)), last = all.findLastIndex((v) => Math.abs(v) > 0.2 * most) / 60;
  console.log(name.padEnd(10), "most", most.toFixed(1), "swings", signs.length > 2 ? ((signs.length - 1) / 2 / (signs.at(-1)! - signs[0]!)).toFixed(1) : "-", "a second, a fifth after", last.toFixed(2), " ", all.filter((_, i) => i % 3 === 2).slice(0, 26).map((v) => v.toFixed(0)).join(" "));
};
ring("upwards", () => flesh.kick(0, 0.3, 0.5, 0, 3, 0, 0), 7, 1), ring("ahead", () => flesh.kick(0, 0.3, 0.5, 3, 0, 0, 0), 7, 0), ring("taller", () => flesh.kick(0, 0.3, 0.4, 0, 0, 0, 3), 7, 1);
