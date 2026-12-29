// A bench for looks alone, without any rules: scripts/still.mjs, sign.mjs and looks-cost.mjs draw with `window.bench`. Needs `npx vite --port 5293 --strictPort`.
import type { Colour, Scene, Weed } from "../src/contract.ts";
import { createLooks, SIGNS, weedShown, type Drawn } from "../src/looks/draw.ts";
import { noise } from "../src/looks/noise.ts";
import type { LookId } from "../src/looks/shapes.ts";
import { BYTES, createGpu, type Uniforms } from "../src/picture/gl.ts";
import { tidePool } from "../src/seas/tide-pool.ts";
import { createWeedLayer } from "../src/water/layer.ts";

const canvas = document.querySelector("canvas")!, gpu = createGpu(canvas), { look } = tidePool(7);
const light = (colour: Colour): Colour => colour.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as unknown as Colour;
const uniforms: Uniforms = {
  uView: { value: [0, 0, 1, 1] }, uSea: { value: [1, 1] }, uDrift: { value: [0, 1] }, uGroundAt: { value: [0, 0, 1] }, uGrown: { value: 1 }, uTime: { value: 0 }, uTall: { value: 90 }, uPixel: { value: 0.01 },
  uHigh: { value: light(look.water[0]) }, uMiddle: { value: light(look.water[1]) }, uLow: { value: light(look.water[2]) }, uGround: { value: light(look.ground) }, uLight: { value: light(look.light) }, uSweets: { value: look.hills.flatMap(light) },
  uNoise: { value: gpu.texture(32, 32, { format: BYTES, data: noise(32), filter: "linear", layers: 32 }) },
};
const looks = createLooks(gpu, uniforms), behind = createWeedLayer(gpu, looks.shared, false, weedShown), before = createWeedLayer(gpu, looks.shared, true, weedShown);

const JUICES: Record<string, Colour> = { raspberry: [1, 0.30, 0.46], orange: [1, 0.60, 0.16], lemon: [1, 0.90, 0.26], lime: [0.55, 0.92, 0.30], sky: [0.36, 0.70, 1], grape: [0.74, 0.46, 1], clear: [0.90, 0.985, 0.99], currant: [0.42, 0.20, 0.72], mint: [0.42, 0.86, 0.56], vanilla: [1, 0.93, 0.80] };
type Asked = Partial<Drawn> & { kind: LookId; x: number; y: number; width: number; sign?: keyof typeof SIGNS; juice?: string };
/** Places in the sea become places beside the middle of the view. */
const put = (all: readonly Asked[], [vx, vy]: readonly number[]): Drawn[] => all.map(({ sign = "none", juice = "clear", x, y, ...one }) => ({ heading: 0, roll: 1, bend: 0, beat: 1, far: 0, dye: JUICES[juice]!, ...SIGNS[sign], ...one, x: x - vx!, y: y - vy! }));

function draw({ x, y, tall, time = 0, far = [], stones = [], weeds = [], all }: { x: number; y: number; tall: number; time?: number; weeds?: Weed[]; all: Asked[] } & Partial<Record<"far" | "stones", Asked[]>>): void {
  const width = Math.round(innerWidth * devicePixelRatio), height = Math.round(innerHeight * devicePixelRatio), wide = (tall * width) / height, pixel = tall / height, at = [x, y], tell = (name: string, value: number | number[]): void => void (uniforms[name]!.value = value);
  if (canvas.width !== width || canvas.height !== height) canvas.width = width, canvas.height = height;
  looks.resize(width, height);
  tell("uView", [x, y, wide, tall]), tell("uSea", [2 / wide, 2 / tall]), tell("uDrift", [x, 1]), tell("uGroundAt", [0.31 * x, 0.83 * x + 1, 1]), tell("uTime", time), tell("uPixel", pixel);
  const scene = { truth: { view: { x, y, wide, tall } }, water: { weeds } } as unknown as Scene;
  looks.draw({ far: put(far, at), stones: put(stones, at), all: put(all, at) }, pixel, undefined, (isBefore) => (isBefore ? before : behind).draw(scene));
}
Object.assign(window, { bench: { draw, finish: gpu.finish, uniforms, JUICES } });
