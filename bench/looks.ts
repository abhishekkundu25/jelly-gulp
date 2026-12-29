// A bench for looks alone, without any rules: scripts/still.mjs, sign.mjs and looks-cost.mjs draw with `window.bench`. Needs `npx vite --port 5293 --strictPort`.
import type { Colour } from "../src/contract.ts";
import { createLooks, SIGNS, type Drawn, type KindId } from "../src/looks/draw.ts";
import { noise } from "../src/looks/noise.ts";
import { BYTES, createGpu, type Uniforms } from "../src/picture/gl.ts";

const canvas = document.querySelector("canvas")!, gpu = createGpu(canvas);
const lin = (hex: string): Colour => [1, 3, 5].map((i) => ((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))(parseInt(hex.slice(i, i + 2), 16) / 255)) as unknown as Colour;
const POOL = { uHigh: lin("#93e8dc"), uMiddle: lin("#3fb9c6"), uLow: lin("#16809f"), uGround: lin("#ffe0d0"), uLight: [1.08, 1.0, 0.82] as Colour, sweets: ["#ff6fae", "#7fe69a", "#9a86ff", "#5cc8ff"].map(lin) };
const uniforms: Uniforms = {
  uView: { value: [0, 0, 1, 1] }, uSea: { value: [1, 1] }, uTime: { value: 0 }, uTall: { value: 90 }, uPixel: { value: 0.01 },
  uHigh: { value: POOL.uHigh }, uMiddle: { value: POOL.uMiddle }, uLow: { value: POOL.uLow }, uGround: { value: POOL.uGround }, uLight: { value: POOL.uLight }, uSweets: { value: POOL.sweets.flat() },
  uNoise: { value: gpu.texture(32, 32, { format: BYTES, data: noise(32), filter: "linear", layers: 32 }) },
};
const looks = createLooks(gpu, uniforms);

const JUICES: Record<string, Colour> = { raspberry: [1, 0.30, 0.46], orange: [1, 0.60, 0.16], lemon: [1, 0.90, 0.26], lime: [0.55, 0.92, 0.30], sky: [0.36, 0.70, 1], grape: [0.74, 0.46, 1], clear: [0.90, 0.985, 0.99], currant: [0.42, 0.20, 0.72], mint: [0.42, 0.86, 0.56], vanilla: [1, 0.93, 0.80] };
type Asked = Partial<Drawn> & { kind: KindId; x: number; y: number; width: number; sign?: keyof typeof SIGNS; juice?: string; left?: boolean };
/** Places in the sea become places beside the middle of the view. */
const put = (all: readonly Asked[], [vx, vy]: readonly number[]): Drawn[] => all.map(({ sign = "none", juice = "clear", left = false, x, y, ...one }) => ({ heading: left ? Math.PI : 0, roll: left ? -1 : 1, bend: 0, beat: 1, far: 0, dye: JUICES[juice]!, ...SIGNS[sign], ...one, x: x - vx!, y: y - vy! }));

function draw({ x, y, tall, time = 0, far = [], plants = [], meals = [], all }: { x: number; y: number; tall: number; time?: number; all: Asked[] } & Partial<Record<"far" | "plants" | "meals", Asked[]>>): void {
  const width = Math.round(innerWidth * devicePixelRatio), height = Math.round(innerHeight * devicePixelRatio), wide = (tall * width) / height, pixel = tall / height;
  if (canvas.width !== width || canvas.height !== height) canvas.width = width, canvas.height = height;
  looks.resize(width, height);
  uniforms["uView"]!.value = [x, y, wide, tall], uniforms["uSea"]!.value = [2 / wide, 2 / tall], uniforms["uTime"]!.value = time, uniforms["uPixel"]!.value = pixel;
  const at = [x, y];
  looks.draw({ far: put(far, at), plants: put(plants, at), all: put(all, at), meals: put(meals, at) }, pixel);
}
Object.assign(window, { bench: { draw, finish: gpu.finish, uniforms, JUICES } });
