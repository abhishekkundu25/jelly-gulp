import { clamp, mix } from "../core.ts";
import { Body } from "./body.ts";
import { MODULE } from "./module.ts";
import { MOST_BODIES } from "./rows.ts";
import { ALONG, AROUND, type Skin } from "./skin.ts";

// The solved flesh of up to eight bodies, one for each of the rows that the picture has (native/src/flesh.rs). Each hangs on the spine
// of a `Body`, which swims as it always did, and tells the picture only how far it is from where that alone would have it.

/** Sizes of the lists in native/src/flesh.rs. */
const SLICES = 12, PER = 25, NODES = SLICES * PER, POSE = 12, BODY = 52, PAIRS = 16, SHOWN = ALONG * (AROUND + 1), /** One more, on which a kind is measured. */ ALL = MOST_BODIES + 1;

/** Everything that can be tuned: widths and seconds of a body that is 1 wide. */
export const FLESH = {
  /** Steps in each step of the rules. */
  steps: 4,
  /** The stuff, as in the snake: how hard it is to bend, to press together, how thick it runs, and how it gives slowly. */
  shear: 16, bulk: 4200, viscosity: 0.03, slow: 2.5,
  /** Its core holds on to the spine: swings a second, and how much of that is lost. */
  holds: 22, damps: 0.25,
  /** A larger one swings slower: so much for each time that it is larger. */
  larger: 0.42,
  /** How far it may ever be off, in widths. */
  limit: 0.25,
  /** How much wider a slice gets around a meal, and how the swell that a meal sends on runs from the mouth to the tail: how much wider, how long it is, in how many seconds. */
  meal: 0.55, swell: { much: 0.62, long: 0.20, goes: 0.42 },
  /** How much of a jolt the flesh feels beside its spine, as `jelly` is a half. */
  heavy: 5.0,
} as const;

export interface Exports {
  readonly memory: WebAssembly.Memory;
  flesh_address(of: number): number;
  flesh_lay(body: number, finds: number): void;
  flesh_kick(): void;
  flesh_scale(by: number, x: number, y: number): void;
  flesh_run(steps: number, dt: number, pairs: number): void;
  flesh_show(dt: number): void;
  juice_address(of: number): number;
  juice_empty(): void;
  juice_pour(count: number, x: number, y: number, wide: number, speed: number, red: number, green: number, blue: number): number;
  juice_drink(count: number): number;
  juice_blow(count: number, x: number, y: number, wide: number, size: number): void;
  juice_step(dt: number, steps: number): void;
  juice_show(): void;
}

/** What each kind is like: where its slices lie, how thick it is there, and how its flesh lies by itself. */
interface Cut { readonly ends: number; readonly high: Float32Array; readonly low: Float32Array; readonly side: Float32Array; still: Float32Array | null }

export class Flesh {
  readonly code: Exports;
  readonly x: Float32Array;
  readonly speed: Float32Array;
  private readonly still: Float32Array;
  private readonly pose: Float32Array;
  private readonly body: Float32Array;
  private readonly isOn: Uint32Array;
  private readonly pair: Uint32Array;
  private readonly kicks: Float32Array;
  private readonly kickOf: Uint32Array;
  /** For each body the middle of each station, and then the twelve places around it, four numbers each: how far it is off. */
  readonly out: Float32Array;
  readonly pressed: Float32Array;
  private readonly cuts = new WeakMap<Skin, Cut>();
  private readonly of: (Body | null)[] = Array.from({ length: MOST_BODIES }, () => null);
  private pairs = 0;
  /** Numbers in there are beside this place of the sea. */
  private fromX = 0; private fromY = 0;
  /** How soft it is: 0 the fish by itself, a half as it should be, 1 a balloon full of water. */
  jelly = 0.5;
  private readonly swells: { age: number; much: number }[][] = Array.from({ length: MOST_BODIES + 1 }, () => []);
  /** How many times as soft as it should be. */
  get soft(): number { return 2 * this.jelly; }

  constructor() {
    const code = (this.code = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(MODULE, (letter) => letter.charCodeAt(0)))).exports as unknown as Exports);
    const floats = (of: number, length: number): Float32Array => new Float32Array(code.memory.buffer, code.flesh_address(of), length), words = (of: number, length: number): Uint32Array => new Uint32Array(code.memory.buffer, code.flesh_address(of), length);
    this.x = floats(0, 4 * NODES * ALL), this.speed = floats(1, 4 * NODES * ALL), this.still = floats(2, 4 * NODES * ALL), this.pose = floats(3, POSE * SLICES * ALL);
    this.body = floats(4, BODY * ALL), this.isOn = words(4, BODY * ALL), this.pair = words(5, 4 * PAIRS), this.kicks = floats(6, 8), this.kickOf = words(6, 8), this.out = floats(7, 4 * SHOWN * MOST_BODIES), this.pressed = floats(8, PAIRS);
  }

  private cutOf(skin: Skin): Cut {
    let cut = this.cuts.get(skin);
    if (cut) return cut;
    const at = (s: number, k: number): number => { const u = clamp(s) * (ALONG - 1), i = Math.min(ALONG - 2, Math.floor(u)); return skin.radius[AROUND * i + k]! * (1 - u + i) + skin.radius[AROUND * (i + 1) + k]! * (u - i); };
    // It ends where the body gets as thin as the root of a tail.
    let last = ALONG - 1;
    while (last > 8 && skin.radius[AROUND * last]! + skin.radius[AROUND * last + 6]! < 0.16) last--;
    const ends = last / (ALONG - 1), high = new Float32Array(SLICES), low = new Float32Array(SLICES), side = new Float32Array(SLICES);
    for (let i = 0; i < SLICES; i++) { const s = (ends * i) / (SLICES - 1); high[i] = Math.max(0.11, at(s, 0)), low[i] = Math.max(0.11, at(s, 6)), side[i] = Math.max(0.11, 0.5 * (at(s, 3) + at(s, 9))); }
    this.cuts.set(skin, (cut = { ends, high, low, side, still: null }));
    return cut;
  }

  /** Where the spine has the slices of a body now, how large its cells want to be, and how hard it is. */
  private tell(slot: number, of: Body): void {
    const { pose, body } = this, cut = this.cutOf(of.skin), { ends, high, low, side } = cut, w = of.width, first = BODY * slot, slow = w ** -FLESH.larger, hard = w * w * slow * slow, own = 6.2832 * FLESH.holds * slow;
    body[first] = FLESH.shear * hard * mix(1, 0.5, clamp(this.soft - 1)), body[first + 1] = FLESH.bulk * hard, body[first + 2] = FLESH.viscosity * w * w * slow, body[first + 3] = FLESH.slow * hard;
    body[first + 4] = own * own, body[first + 5] = 2 * FLESH.damps * own, body[first + 6] = w;
    of.jelly = this.soft;
    const sizes = first + 12, long = (of.long * ends) / (SLICES - 1);
    for (let i = 0; i < SLICES; i++) {
      const s = (ends * i) / (SLICES - 1), [x, y, z] = of.place(s), { ox, oy, oz, ax, ay, az } = of.frame(s), up = 0.5 * (high[i]! - low[i]!) * w, back = 0.25 * (high[i]! + low[i]!) * w, aside = 0.5 * side[i]! * w, a = POSE * (SLICES * slot + i);
      let bx = ay * oz - az * oy, by = az * ox - ax * oz, bz = ax * oy - ay * ox;
      const size = Math.hypot(bx, by, bz) || 1;
      bx *= aside / size, by *= aside / size, bz *= aside / size;
      pose[a] = x - this.fromX + up * ox, pose[a + 1] = y - this.fromY + up * oy, pose[a + 2] = z + up * oz, pose[a + 4] = bx, pose[a + 5] = by, pose[a + 6] = bz, pose[a + 8] = back * ox, pose[a + 9] = back * oy, pose[a + 10] = back * oz;
      if (i === SLICES - 1) continue;
      const here = (i + 0.5) / (SLICES - 1);
      let more = 1 + of.lump(ends * here) * FLESH.meal;
      for (const { age, much } of this.swells[slot]!) more += much * Math.exp(-(((here + 0.05 - 1.15 * age) / FLESH.swell.long) ** 2));
      body[sizes + 3 * i] = long, body[sizes + 3 * i + 1] = 0.25 * (side[i]! + side[i + 1]!) * w * more, body[sizes + 3 * i + 2] = 0.125 * (high[i]! + low[i]! + high[i + 1]! + low[i + 1]!) * w * more;
    }
    body[first + 48] = ends, body[first + 49] = Math.min(1, this.soft) * (of.over ? 0.35 : 1), body[first + 50] = FLESH.limit * mix(1, 2.2, clamp(this.soft - 1)), body[first + 11] = FLESH.heavy * this.soft * slow * slow;
  }

  /** Finds out once for each kind how its flesh lies by itself, on a straight one. That takes a few milliseconds, so it is best done before anybody plays. */
  measure(skin: Skin): Float32Array {
    const cut = this.cutOf(skin);
    if (cut.still) return cut.still;
    // In the last rows, which are given back as they were.
    const slot = MOST_BODIES, of = new Body(skin, { x: this.fromX, y: this.fromY, vx: 0, vy: 0, pitch: 0, roll: 1, bend: 0, width: 1, mouth: 0, gape: 0.2, aims: 0 }, [1, 1, 1]), { pose, body } = this, { ends, high, low, side } = cut, { long } = skin, first = BODY * slot;
    this.tell(slot, of);
    for (let i = 0; i < SLICES; i++) { const a = POSE * (SLICES * slot + i); pose.fill(0, a, a + POSE), (pose[a] = (-long * ends * i) / (SLICES - 1)), (pose[a + 1] = 0.5 * (high[i]! - low[i]!)), (pose[a + 6] = 0.5 * side[i]!), (pose[a + 9] = 0.25 * (high[i]! + low[i]!)); }
    for (let i = 0; i < SLICES - 1; i++) body[first + 12 + 3 * i] = (long * ends) / (SLICES - 1);
    return this.code.flesh_lay(slot, 1), (cut.still = this.still.slice(4 * NODES * slot, 4 * NODES * (slot + 1)));
  }

  /** From now on this body has flesh, in these rows. */
  takes(slot: number, of: Body): void {
    this.still.set(this.measure(of.skin), 4 * NODES * slot), (this.of[slot] = of);
    this.isOn[BODY * slot + 7] = 1, this.lay(slot);
  }
  /** It lies quite still where its spine is. */
  lay(slot: number): void { const of = this.of[slot]; if (of) this.tell(slot, of), this.code.flesh_lay(slot, 0); }
  leaves(slot: number): void { (this.of[slot] = null), (this.swells[slot]!.length = 0), (this.isOn[BODY * slot + 7] = 0); }

  /** All of a slice and what is around it is pushed one way, and away from its middle, in widths of the body a second. `s` from nose to tail, 0 to 1. */
  kick(slot: number, s: number, wide: number, x: number, y: number, z: number, out: number): void {
    const { kicks } = this, of = this.of[slot];
    if (!of) return;
    const w = of.width, { ends } = this.cutOf(of.skin), slices = SLICES - 1;
    this.kickOf[0] = slot, kicks[1] = (s / ends) * slices, kicks[2] = (wide / (of.skin.long * ends)) * slices, kicks[3] = out * w * this.soft, kicks[4] = x * w * this.soft, kicks[5] = y * w * this.soft, kicks[6] = z * w * this.soft, this.code.flesh_kick();
  }

  /** A swell runs through it from its mouth to its tail. */
  swell(slot: number, much: number): void { const all = this.swells[slot]!; all.push({ age: 0, much: much * FLESH.swell.much * this.soft }), all.length > 3 && all.shift(); }

  /** Two that may touch in the next steps. */
  meets(a: number, b: number): void { if (this.pairs < PAIRS) this.pair[4 * this.pairs] = a, this.pair[4 * this.pairs++ + 1] = b; }
  parts(): void { this.pairs = 0; }

  /** All is so many times smaller. */
  shrinks(by: number): void { this.code.flesh_scale(1 / by, 0, 0), (this.fromX /= by), (this.fromY /= by); }

  /** One step of the rules, when all spines have taken theirs. */
  step(dt: number, nearX: number, nearY: number): void {
    // Small numbers, or there would be noise in them after a long way.
    if (Math.abs(nearX - this.fromX) + Math.abs(nearY - this.fromY) > 40) this.code.flesh_scale(1, this.fromX - nearX, this.fromY - nearY), (this.fromX = nearX), (this.fromY = nearY);
    for (const all of this.swells) { for (const one of all) one.age += dt / FLESH.swell.goes; if (all[0] && all[0].age > 1.4) all.shift(); }
    this.of.forEach((of, slot) => of && this.tell(slot, of)), this.code.flesh_run(FLESH.steps, dt / FLESH.steps, this.pairs);
  }
  show(dt: number): void { this.code.flesh_show(dt); }
}
