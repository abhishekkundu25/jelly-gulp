// A bench for looks alone, without any rules: scripts/still.mjs, sign.mjs and looks-cost.mjs draw with `window.bench`. Needs `npx vite --port 5293 --strictPort`.
import { lightAt } from "../src/rules/dark.ts";
import type { Dark, Colour, Scene, Sea, SeaLook, Weed } from "../src/contract.ts";
import { createLooks, madeShown, SIGNS, weedShown, type Drawn } from "../src/looks/draw.ts";
import { numbersOf, SEA_NUMBERS } from "../src/looks/light.ts";
import { noise } from "../src/looks/noise.ts";
import { loadSeas } from "../src/seas/index.ts";
import { loadForms } from "../src/looks/forms.ts";
import { bring, coming, kindOf, LOOKS, shapeOf, type LookId } from "../src/looks/shapes.ts";
import { BYTES, createGpu, type Uniforms } from "../src/picture/gl.ts";
import { coralGarden } from "../src/seas/coral-garden.ts";
import { sodaSprings } from "../src/seas/soda-springs.ts";
import { tidePool } from "../src/seas/tide-pool.ts";
import floats from "../src/water/float.frag.glsl?raw";
import { EACH } from "../src/water/index.ts";
import { LANDS, type LandId } from "../src/seas/lands.ts";
import { standing } from "../src/looks/stands.ts";
import { createWaterLayer, createWeedLayer } from "../src/water/layer.ts";

/** Blue and deep, until the places of the last levels have a look of their own. */
const deep: Sea = { ...tidePool(7), id: "deep", look: { ...tidePool(7).look, water: [[0.42, 0.80, 0.95], [0.12, 0.48, 0.80], [0.04, 0.22, 0.52]], light: [0.90, 0.98, 1.0], ground: [0.80, 0.86, 0.94], hills: [[0.34, 0.50, 0.98], [0.30, 0.70, 0.95], [0.46, 0.44, 0.96], [0.30, 0.62, 1.00]] } };
const canvas = document.querySelector("canvas")!, gpu = createGpu(canvas), SEAS = [tidePool(7), coralGarden(7), sodaSprings(7), deep];
const uniforms: Uniforms = {
  uView: { value: [0, 0, 1, 1] }, uSea: { value: [1, 1] }, uDrift: { value: [0, 1] }, uGroundAt: { value: [0, 0, 1] }, uGrown: { value: 1 }, uTime: { value: 0 }, uTall: { value: 90 }, uPixel: { value: 0.01 }, uWaves: { value: new Float32Array(24) },
  ...Object.fromEntries(SEA_NUMBERS.map((name) => [name, { value: [] }])),
  uNoise: { value: gpu.texture(32, 32, { format: BYTES, data: noise(32), filter: "linear", layers: 32 }) },
};
const looks = createLooks(gpu, uniforms, LOOKS, true), behind = createWeedLayer(gpu, looks.shared, false, weedShown), before = createWeedLayer(gpu, looks.shared, true, weedShown), floating = createWaterLayer(gpu, looks.shared, madeShown(floats), false);

const JUICES: Record<string, Colour> = { raspberry: [1, 0.30, 0.46], orange: [1, 0.60, 0.16], lemon: [1, 0.90, 0.26], lime: [0.55, 0.92, 0.30], sky: [0.36, 0.70, 1], grape: [0.74, 0.46, 1], clear: [0.90, 0.985, 0.99], currant: [0.42, 0.20, 0.72], mint: [0.42, 0.86, 0.56], vanilla: [1, 0.93, 0.80] };
type Asked = Partial<Drawn> & { kind: LookId; x: number; y: number; width: number; sign?: keyof typeof SIGNS; juice?: string };
/** Places in the sea become places beside the middle of the view. */
const put = (all: readonly Asked[], [vx, vy]: readonly number[]): Drawn[] => all.map(({ sign = "none", juice = "clear", x, y, ...one }) => ({ heading: 0, roll: 1, bend: 0, beat: 1, far: 0, dye: JUICES[juice]!, ...SIGNS[sign], ...one, x: x - vx!, y: y - vy! }));

function draw({ look, land, bare = false, x, y, tall, time = 0, far = [], stones = [], weeds = [], all, sea = "tide-pool", high = 90, bubbles = [], drops = [], clouds = [], juice = null, drift = x, night }: { /** What glows in a dark sea, from `darkOf` in src/rules/dark.ts. */ night?: Dark; /** Any look at all. */ look?: SeaLook; /** One of src/seas/lands.ts, with all that stands there. */ land?: LandId; /** Without all that stands there. */ bare?: boolean; sea?: string; /** Where the pattern of the sea has come to. */ drift?: number; /** How high the water stands. */ high?: number; /** Each: where, how large, and its colour. */ bubbles?: number[][]; drops?: number[][]; clouds?: number[][]; /** Above for it, two waves, how high it stands, and the colours in it. */ juice?: { slosh: number[]; level: number; blobs: number[]; dyes: number[] } | null; x: number; y: number; tall: number; time?: number; weeds?: Weed[]; all: Asked[] } & Partial<Record<"far" | "stones", Asked[]>>): void {
  const width = Math.round(innerWidth * devicePixelRatio), height = Math.round(innerHeight * devicePixelRatio), wide = (tall * width) / height, pixel = tall / height, at = [x, y], tell = (name: string, value: number | number[]): void => void (uniforms[name]!.value = value);
  if (canvas.width !== width || canvas.height !== height) canvas.width = width, canvas.height = height;
  looks.resize(width, height);
  tell("uView", [x, y, wide, tall]), tell("uSea", [2 / wide, 2 / tall]), tell("uDrift", [drift, 1]), tell("uGroundAt", [0.31 * x, 0.83 * x + 1, 1]), tell("uTime", time), tell("uPixel", pixel);
  tell("uTall", high);
  for (const [name, value] of Object.entries(numbersOf(look ?? (land ? LANDS[land] : SEAS.find(({ id }) => id === sea)!.look), undefined, 0))) uniforms[name]!.value = value;
  const stood = (look || land) && !bare ? standing(look ?? LANDS[land!], { x, y, wide, tall }, high, time) : null;
  const list = (all: number[][]) => ({ data: Float32Array.from(all.flatMap(([x, y, size, r = 1, g = 1, b = 1], i) => [x!, y!, 0, 0, size!, 0.4, 1, r, g, b, (0.37 * i) % 1].slice(0, EACH))), count: all.length }), none = list([]);
  const wears = look ?? (land ? LANDS[land] : SEAS.find(({ id }) => id === sea)!.look), scene = { truth: { view: { x, y, wide, tall }, sea: { ...SEAS.find(({ id }) => id === sea)!, look: wears }, place: 0, borders: [], tall: high, springs: [], trail: [], you: { width: 1 } }, water: { weeds, clouds: none, drops: list(drops), bubbles: list(bubbles), grains: none, rings: none, ribbons: { much: 0, path: [] } } } as unknown as Scene;
  const you = all.find(({ kind }) => kind === "you"), self = all.filter((one) => one === you || (one.seed ?? 0) > 1);
  looks.draw({ ...(night && { dark: { much: night.much, at: (x1: number, y1: number) => lightAt(night, x1 + x, y1 + y), lamps: night.glows.map((one) => ({ x: one.x - x, y: one.y - y, wide: one.reach, high: one.reach, way: 0, light: one.light, much: one.much })) } }), flashes: { patches: stood?.shines ?? [], still: 0 }, far: [...(stood?.far ?? []), ...put(far, at)], stones: [...(stood?.near ?? []), ...put(stones, at)], all: put(all.filter((one) => !self.includes(one)), at), self: put(self, at), ...(you && juice && { inside: { level: [you.x - x + 0.1 * you.width * Math.cos(you.heading ?? 0), you.y - y + 0.1 * you.width * Math.sin(you.heading ?? 0), you.width, juice.level], slosh: juice.slosh, blobs: juice.blobs, dyes: juice.dyes } }), clouds: { count: clouds.length, place: Float32Array.from(clouds.flatMap(([cx, cy, size], i) => [cx! - x, cy! - y, size!, (0.37 * i) % 1])), dye: Float32Array.from(clouds.flatMap(([, , , r, g, b, much]) => [r!, g!, b!, much!])) } }, pixel, undefined, (isBefore) => (isBefore ? before : behind).draw(scene), () => floating.draw(scene));
}
await Promise.all([bring(await coming()).then((kinds) => kinds.forEach(shapeOf)), loadForms(), loadSeas()]);
Object.assign(window, { bench: { LANDS, standing, shapeOf, kindOf, draw, finish: gpu.finish, uniforms, JUICES } });
