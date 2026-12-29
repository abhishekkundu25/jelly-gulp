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
import layFragment from "./shaders/lay.frag.glsl?raw";
import netFragment from "./shaders/net.frag.glsl?raw";
import raysFragment from "./shaders/rays.frag.glsl?raw";
import seaFragment from "./shaders/sea.frag.glsl?raw";
import showFragment from "./shaders/show.frag.glsl?raw";
import { shrimp } from "./shrimp.ts";
import { whale } from "./whale.ts";
import { you } from "./you.ts";

/** How a kind is made, how high its body is there, and how far it turns its face to whoever looks, as an angle. */
interface Kind { readonly make: () => Form; readonly tall: number; readonly shows: number; /** Where in it the light in its middle is, and how large. */ readonly heart?: readonly [x: number, y: number, size: number]; /** It bends up and down, and not to the eye and away. */ readonly isWavy?: boolean }
const KINDS = {
  bean: { make: bean, tall: 1.0, shows: 0.42 }, shrimp: { make: shrimp, tall: 1.05, shows: 0.30 }, gummy: { make: gummy, tall: 0.94, shows: 0.30, heart: [0.36, 0, 0.30] },
  sweet: { make: sweet, tall: 1.0, shows: 0.2 }, shark: { make: shark, tall: 0.66, shows: 0.34, heart: [0.40, -0.02, 0.24] }, whale: { make: whale, tall: 0.67, shows: 0.22 }, you: { make: you, tall: 1.08, shows: 0.46, heart: [0.28, -0.03, 0.35] },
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
  /** The light in its middle. */
  readonly heart?: Colour;
  /** Its own small differences, 0 to 1. Plants have -1. */
  readonly seed?: number;
  /** How far away it is, 0 to 1: that much of it is water. */
  readonly far: number;
}
/** Light around a creature, and how much light it takes there. */
interface Patch { readonly x: number; readonly y: number; readonly wide: number; readonly high: number; readonly way: number; readonly light: Colour; readonly much: number; readonly takes?: number }

const PARTS = ["place", "way", "look", "dye", "heart"] as const, NAMES = { place: "eachPlace", way: "eachWay", look: "eachLook", dye: "eachDye", heart: "eachHeart" } as const;
type Part = (typeof PARTS)[number];
/** Many of one shape, whose own numbers are sent for each picture. */
class Many {
  readonly mesh = new Mesh();
  count = 0;
  private numbers = Object.fromEntries(PARTS.map((part) => [part, new Float32Array(64)])) as Record<Part, Float32Array>;
  add(own: Record<Part, readonly number[]>): void {
    const i = 4 * this.count++;
    for (const part of PARTS) {
      if (i + 4 > this.numbers[part].length) { const more = new Float32Array(2 * i); more.set(this.numbers[part]), (this.numbers[part] = more); }
      this.numbers[part].set(own[part], i);
    }
  }
  send(): Mesh {
    for (const part of PARTS) this.mesh.send(NAMES[part], this.numbers[part], 4, 4 * this.count);
    return this.mesh;
  }
}

const GOLD: Colour = [1.0, 0.66, 0.20], VIOLET: Colour = [0.46, 0.10, 1.0], DARK: Colour = [0, 0, 0], AURA: Colour = [1, 0.90, 0.78], NOTHING = [0, 0, 0, 0] as const;
const light = (dye: Colour): Colour => dye.map((v) => v ** 2.2) as unknown as Colour, mixed = (a: Colour, b: Colour, part: number): Colour => a.map((v, i) => v + (b[i]! - v) * part) as unknown as Colour;

/** What is drawn, one after the other as it is given. */
export interface Shown {
  /** Far away between the hills. */
  readonly far: readonly Drawn[];
  /** What stands on the ground. */
  readonly plants: readonly Drawn[];
  readonly all: readonly Drawn[];
  /** In your belly. */
  readonly meals: readonly Drawn[];
}

/**
 * All of the sea that is not juice: `behind` is the water with the hills and what is far, at half the size. The page shows it, and each jelly bends it.
 * `uniforms` are those of the picture: uView, uSea, uTime, uTall, uPixel, the colours of the water, uSweets and uNoise.
 */
export function createLooks(gpu: Gpu, uniforms: Uniforms) {
  const linear = { format: HALVES, filter: "linear" } as const, behind = gpu.target(4, 4, { ...linear, samples: 4 }), glow = gpu.target(4, 4, linear), rays = gpu.target(4, 4, linear), net = gpu.target(512, 512, { ...linear, repeats: true });
  const shared: Uniforms = { ...uniforms, uBehind: { value: behind.texture }, uGlow: { value: glow.texture }, uRays: { value: rays.texture }, uNet: { value: net.texture }, uBody: { value: [1, 2, 0] }, uHeart: { value: [0, 0, 1, 0] } };
  const text = (own: string, ...defines: string[]): string => `${defines.map((name) => `#define ${name}\n`).join("")}${common}\n${own}`, over = { over: true, side: "both" } as const;
  const whole = (own: string, more: { over?: boolean; adds?: boolean } = {}, ...defines: string[]) => gpu.pass({ vertex: text(full), fragment: text(own, ...defines), uniforms: shared, ...more });
  const netPass = whole(netFragment, {}, "TILE"), water = whole(seaFragment), ground = whole(seaFragment, { over: true }, "NEAR"), show = whole(showFragment, {}, "SHOWN"), raysPass = whole(raysFragment), lay = whole(layFragment, { adds: true });
  const near = gpu.pass({ vertex: text(creatureVertex), fragment: text(creatureFragment, "SHOWN"), uniforms: shared, ...over }), far = gpu.pass({ vertex: text(creatureVertex), fragment: text(creatureFragment, "FAR"), uniforms: shared, ...over });
  const glowPass = gpu.pass({ vertex: text(glowVertex), fragment: text(glowFragment), uniforms: shared, adds: true, side: "both" });
  const many = new Map<string, Many>(), patches = new Many();
  patches.mesh.send("position", Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3).send("index", Uint32Array.of(0, 1, 2, 0, 2, 3), 1);
  const manyOf = (kind: KindId, turn: number): Many => {
    const name = `${kind}/${turn}`;
    let one = many.get(name);
    if (!one) {
      const { position, normal, paint, finish, index } = shapeOf(kind);
      many.set(name, (one = new Many()));
      one.mesh.send("position", position, 3).send("normal", normal, 3).send("paint", paint, 4).send("finish", finish, 4).send("index", index, 1);
    }
    return one;
  };
  let turn = 0;
  /** The light of what fits swells and sinks softly, for eyes that do not tell gold from grey. */
  const breath = (seed: number): number => 0.84 + 0.16 * Math.sin(2.6 * (shared["uTime"]!.value as number) + 6.283 * seed);
  /** Those of a kind that follow each other go in one go. */
  function draw(all: readonly Drawn[], pass: typeof near): void {
    for (let i = 0; i < all.length; ) {
      const { kind } = all[i]!, { tall, shows, isWavy = false, heart: place }: Kind = KINDS[kind], [hx, hy, size] = place ?? [0, 0, 1], some = manyOf(kind, turn++);
      some.count = 0;
      for (; i < all.length && all[i]!.kind === kind; i++) {
        const { x, y, width, heading, roll, bend, beat, dye, gold, cold, tail, far, seed = 0.5, heart = place && cold > 0 ? mixed(DARK, VIOLET, 0.34 * cold) : DARK } = all[i]!;
        some.add({ place: [x, y, width, roll], way: [Math.cos(heading), Math.sin(heading), bend, beat], look: [gold > 0 ? gold * breath(seed) : gold, cold, tail * breath(seed), far], dye: [...dye, Number(isWavy)], heart: [...heart, seed] });
      }
      shared["uBody"]!.value = [1 / tall, 2 / tall, shows], shared["uHeart"]!.value = [hx / tall, hy / tall, size / tall, 0];
      gpu.copies(pass, some.send(), some.count);
    }
  }
  /** What each one throws into the water around it, and on what is near. What fits is a lamp, what is large takes light away. */
  const around = (all: readonly Drawn[], pixel: number): Patch[] => all.flatMap(({ kind, x, y, width, heading, gold, cold, tail, dye, heart, seed = 0.5 }) => {
    const { tall } = KINDS[kind], long = width / tall, out: Patch[] = [], more = Math.max(0.62 * width, 7 * pixel), own = light(dye), at = { x, y, way: heading };
    if (cold > 0) out.push({ ...at, wide: 1.6 * long, high: 1.5 * width, light: VIOLET, much: 0.10 * cold, takes: 0.55 * cold });
    if (gold > 0) out.push({ ...at, wide: long + 1.5 * more, high: 0.5 * width + 1.8 * more, light: mixed(GOLD, own, 0.15), much: 0.86 * gold * breath(seed) ** 2, takes: 0.42 * gold });
    if (gold < 0) out.push({ ...at, wide: 1.2 * long, high: 1.1 * width, light: own, much: 0.10 });
    if (heart) out.push({ ...at, wide: 1.7 * long, high: 1.7 * width, light: AURA, much: 0.42 });
    if (tail > 0) out.push({ x: x - 0.80 * long * Math.cos(heading), y: y - 0.80 * long * Math.sin(heading), way: heading, wide: 0.72 * long, high: 1.1 * width, light: GOLD, much: 1.1 * tail * breath(seed) ** 2, takes: 0.42 * tail });
    return out;
  });
  function drawGlow(all: readonly Patch[]): void {
    gpu.into(glow), (patches.count = 0);
    for (const { x, y, wide, high, way, much, light, takes = 0 } of all) patches.add({ place: [x, y, wide, high], way: [Math.cos(way), Math.sin(way), much, takes], look: NOTHING, dye: [...light, 0], heart: NOTHING });
    gpu.copies(glowPass, patches.send(), patches.count);
  }
  return {
    resize(width: number, height: number): void { for (const [target, part] of [[behind, 2], [rays, 4], [glow, 8]] as const) gpu.resize(target, Math.ceil(width / part), Math.ceil(height / part)); },
    draw({ far: distant, plants, all, meals }: Shown, pixel: number): void {
      turn = 0;
      gpu.into(net, { keep: true }), gpu.draw(netPass, 3), drawGlow(around(all, pixel));
      gpu.into(behind, { keep: true }), gpu.draw(water, 3), draw(distant, far), gpu.draw(ground, 3);
      gpu.into(rays, { keep: true }), gpu.draw(raysPass, 3);
      gpu.into(null, { keep: true }), gpu.draw(show, 3), draw(plants, near), draw(all, near), draw(meals, near), gpu.draw(lay, 3);
    },
  };
}
