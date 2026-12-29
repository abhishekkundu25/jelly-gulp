import type { Colour, Shape } from "../contract.ts";
import { HALVES, Mesh, type Gpu, type Uniforms } from "../picture/gl.ts";
import { bean, sweet } from "./bean.ts";
import type { Form } from "./form.ts";
import { gummy } from "./gummy.ts";
import { candy, weed } from "./plants.ts";
import { shark } from "./shark.ts";
import common from "./shaders/common.glsl?raw";
import creatureFragment from "./shaders/creature.frag.glsl?raw";
import creatureVertex from "./shaders/creature.vert.glsl?raw";
import full from "./shaders/full.vert.glsl?raw";
import glowFragment from "./shaders/glow.frag.glsl?raw";
import glowVertex from "./shaders/glow.vert.glsl?raw";
import seaFragment from "./shaders/sea.frag.glsl?raw";
import showFragment from "./shaders/show.frag.glsl?raw";
import { shrimp } from "./shrimp.ts";
import { whale } from "./whale.ts";
import { you } from "./you.ts";

/** How a kind is made, how high its body is there, and how far it turns its face to whoever looks, as an angle. */
interface Kind { readonly make: () => Form; readonly tall: number; readonly shows: number; /** It bends up and down, and not to the eye and away. */ readonly isWavy?: boolean }
const KINDS = {
  bean: { make: bean, tall: 1.0, shows: 0.42 }, shrimp: { make: shrimp, tall: 1.05, shows: 0.30 }, gummy: { make: gummy, tall: 0.94, shows: 0.30 },
  sweet: { make: sweet, tall: 1.0, shows: 0.2 }, shark: { make: shark, tall: 0.66, shows: 0.34 }, whale: { make: whale, tall: 0.67, shows: 0.22 }, you: { make: you, tall: 1.08, shows: 0.46 },
  weed: { make: weed, tall: 2, shows: 0.2, isWavy: true }, candy: { make: candy, tall: 1.6, shows: 0 },
} satisfies Record<string, Kind>;
export type KindId = keyof typeof KINDS;

/** A skin at rest, 1 high, as the contract says, with what its places are made of. */
export interface Skin extends Shape { readonly finish: Uint8Array | Float32Array }
const made = new Map<KindId, Skin>();
/** The skin of a kind, the same one each time. */
export function shapeOf(kind: KindId): Skin {
  let skin = made.get(kind);
  if (!skin) {
    const { make, tall } = KINDS[kind], { position, normal, colour, place, index } = make();
    made.set(kind, (skin = { position: Float32Array.from(position, (v) => v / tall), normal: Float32Array.from(normal), paint: Uint8Array.from(colour), finish: Float32Array.from(place, (v, i) => (i % 4 === 0 && place[i + 1] === 0 ? v / tall : v)), index: Uint32Array.from(index) }));
  }
  return skin;
}

/** The one sign of the game, the same in all seas. `gold`: 1 it fits, -1 it is about as large as you. `cold`: it is larger. `tail`: only that is gold. */
export interface Sign { readonly gold: number; readonly cold: number; readonly tail: number }
export const SIGNS = { food: { gold: 1, cold: 0, tail: 0 }, even: { gold: -1, cold: 0, tail: 0 }, large: { gold: 0, cold: 1, tail: 0 }, sock: { gold: 0, cold: 1, tail: 1 }, none: { gold: 0, cold: 0, tail: 0 } } as const satisfies Record<string, Sign>;

/** One creature as it is drawn. Places are beside the middle of the view. */
export interface Drawn extends Sign {
  readonly kind: KindId;
  readonly x: number; readonly y: number; readonly width: number;
  readonly heading: number; readonly roll: number; readonly bend: number; readonly beat: number;
  readonly dye: Colour;
  /** How far away it is, 0 to 1: that much of it is water. */
  readonly far: number;
}
/** Light around a creature, or shade. */
interface Patch { readonly x: number; readonly y: number; readonly wide: number; readonly high: number; readonly way: number; readonly much: number; readonly dye: Colour }

/** Many of one shape, whose own numbers are sent for each picture. */
class Many {
  readonly mesh = new Mesh();
  count = 0;
  private place = new Float32Array(64);
  private way = new Float32Array(64);
  private look = new Float32Array(64);
  private dye = new Float32Array(64);
  add(place: readonly number[], way: readonly number[], look: readonly number[], dye: readonly number[]): void {
    const i = 4 * this.count++;
    if (i + 4 > this.place.length) for (const key of ["place", "way", "look", "dye"] as const) { const more = new Float32Array(2 * this[key].length); more.set(this[key]), (this[key] = more); }
    this.place.set(place, i), this.way.set(way, i), this.look.set(look, i), this.dye.set(dye, i);
  }
  send(): Mesh {
    const n = 4 * this.count;
    return this.mesh.send("eachPlace", this.place, 4, n).send("eachWay", this.way, 4, n).send("eachLook", this.look, 4, n).send("eachDye", this.dye, 4, n);
  }
}

/** Light that is drawn over the finished picture, so as it is seen. */
const GOLD: Colour = [1.0, 0.89, 0.46], SHADE: Colour = [0, 0, 0];

/**
 * All of the sea that is not juice: `behind` is the water with what is far, at half the size. The page shows it, and each jelly bends it.
 * `uniforms` are those of the picture: uView, uSea, uTime, uTall, uPixel, the colours of the water, uSweets and uNoise.
 */
export function createLooks(gpu: Gpu, uniforms: Uniforms) {
  const behind = gpu.target(4, 4, { format: HALVES, filter: "linear", samples: 4 }), shared: Uniforms = { ...uniforms, uBehind: { value: behind.texture }, uBody: { value: [1, 2, 0] } };
  const text = (own: string, isShown = false): string => `${isShown ? "#define SHOWN\n" : ""}${common}\n${own}`, over = { over: true, side: "both" } as const;
  const sea = gpu.pass({ vertex: text(full), fragment: text(seaFragment), uniforms: shared }), show = gpu.pass({ vertex: text(full), fragment: text(showFragment, true), uniforms: shared });
  const near = gpu.pass({ vertex: text(creatureVertex), fragment: text(creatureFragment, true), uniforms: shared, ...over }), far = gpu.pass({ vertex: text(creatureVertex), fragment: text(creatureFragment), uniforms: shared, defines: { FAR: 1 }, ...over });
  const glow = gpu.pass({ vertex: text(glowVertex), fragment: text(glowFragment), uniforms: shared, ...over });
  const many = new Map<string, Many>(), patches = new Many();
  patches.mesh.send("position", Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3).send("index", Uint32Array.of(0, 1, 2, 0, 2, 3), 1);
  const manyOf = (kind: KindId, layer: number): Many => {
    const name = `${kind}/${layer}`;
    let one = many.get(name);
    if (!one) {
      const { position, normal, paint, finish, index } = shapeOf(kind);
      many.set(name, (one = new Many()));
      one.mesh.send("position", position, 3).send("normal", normal, 3).send("paint", paint, 4).send("finish", finish, 4).send("index", index, 1);
    }
    return one;
  };
  /** One after the other as they are given, those of a kind that follow each other in one go. */
  function draw(all: readonly Drawn[], pass: typeof near): void {
    let layer = 0;
    for (let i = 0; i < all.length; layer++) {
      const { kind } = all[i]!, { tall, shows, isWavy = false }: Kind = KINDS[kind], some = manyOf(kind, 100 * Number(pass === far) + layer);
      some.count = 0;
      for (; i < all.length && all[i]!.kind === kind; i++) {
        const { x, y, width, heading, roll, bend, beat, dye, gold, cold, tail, far } = all[i]!;
        some.add([x, y, width, roll], [Math.cos(heading), Math.sin(heading), bend, beat], [gold, cold, tail, far], [...dye, Number(isWavy)]);
      }
      shared["uBody"]!.value = [1 / tall, 2 / tall, shows];
      gpu.copies(pass, some.send(), some.count);
    }
  }
  function drawPatches(all: readonly Patch[]): void {
    if (!all.length) return;
    patches.count = 0;
    for (const { x, y, wide, high, way, much, dye } of all) patches.add([x, y, wide, high], [Math.cos(way), Math.sin(way), much, 0], [0, 0, 0, 0], [...dye, 0]);
    gpu.copies(glow, patches.send(), all.length);
  }
  /** What fits glows into the water around it. What is large takes light away there. */
  const around = (all: readonly Drawn[], pixel: number): Patch[] => all.flatMap(({ kind, x, y, width, heading, gold, cold, tail }) => {
    const { tall } = KINDS[kind], long = width / tall, out: Patch[] = [], more = Math.max(0.62 * width, 7 * pixel);
    if (cold > 0) out.push({ x, y, wide: 1.45 * long, high: 1.15 * width, way: heading, much: 0.34 * cold, dye: SHADE });
    if (gold > 0) out.push({ x, y, wide: long + 1.1 * more, high: 0.5 * width + 1.3 * more, way: heading, much: 0.85 * gold, dye: GOLD });
    if (tail > 0) out.push({ x: x - 0.80 * long * Math.cos(heading), y: y - 0.80 * long * Math.sin(heading), wide: 0.62 * long, high: 0.95 * width, way: heading, much: tail, dye: GOLD });
    return out;
  });
  return {
    resize(width: number, height: number): void { gpu.resize(behind, Math.max(1, width >> 1), Math.max(1, height >> 1)); },
    /** `distant` is drawn into the sea, and so are the meals in your belly, which one sees through you. `all` lies on it, in this order. */
    draw(distant: readonly Drawn[], all: readonly Drawn[], pixel: number): void {
      gpu.into(behind, { keep: true }), gpu.draw(sea, 3), draw(distant, far);
      gpu.into(null, { keep: true }), gpu.draw(show, 3), drawPatches(around(all, pixel)), draw(all, near);
    },
  };
}
