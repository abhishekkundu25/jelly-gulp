import { clamp, mix } from "../core.ts";
import { clockOf, follow, type Swing } from "./clock.ts";
import { Body } from "./body.ts";
import { MODULE } from "./module.ts";
import { MOST_BODIES } from "./rows.ts";
import { ALONG, AROUND, type Skin } from "./skin.ts";

// The solved flesh of up to eight bodies, one for each of the rows that the picture has (native/src/flesh.rs). Each hangs on the spine
// of a `Body` and tells the picture only how far it is from where that alone would have it.
//
// The core of it is where the spine is, without a motion of its own. All around that is jelly, and that swings by itself as a bell does: how hard it is
// is not chosen but tuned, for each kind once, so that it swings by the clock of its size (clock.ts). It is so thick that this goes to and fro two or three times,
// and since thickness takes more of what is quicker, anything quicker is gone at once.

/** Sizes of the lists in native/src/flesh.rs. */
const SLICES = 12, PER = 25, NODES = SLICES * PER, POSE = 12, BODY = 52, PAIRS = 16, SHOWN = ALONG * (AROUND + 1), /** One more, on which a kind is measured. */ ALL = MOST_BODIES + 1, /** So many steps of measuring at a time, and of finding out how it lies. */ RUNS = 12, FINDS = 40;

/** Everything that can be tuned: widths and seconds of a body that is 1 wide. */
export const FLESH = {
  /** Steps in each step of the rules. */
  steps: 4,
  /** How hard it is to press together, as times how hard it is to bend, and how thick it runs: how much of a swing that takes. */
  bulk: 160, thick: 0.021,
  /** How often it gets taller and slimmer and back, its quickest swing that one sees, as times its clock. */
  taller: 1.15,
  /** How much the water takes of that, for each swing. */
  quiets: 0.05,
  /** How far it may ever be off, in widths. */
  limit: 0.25,
  /** How much of the swing of its outline one sees of yours, when it is only swimming that sets that off. */
  yours: 0.45,
  /** And of all of its swinging when you have become long: a circle flings that out farther. From which length on, and over how much more of it. */
  long: { much: 0.76, from: 2.7, over: 0.4 },
  /** How much wider a slice gets around a meal, and how the swell that a meal sends on runs from the mouth to the tail: how much wider, how long it is, in how many seconds. */
  meal: 0.30, swell: { much: 0.62, long: 0.20, goes: 0.42 },
} as const;

export interface Exports {
  readonly memory: WebAssembly.Memory;
  flesh_address(of: number): number;
  flesh_lay(body: number): void;
  flesh_find(body: number, from: number, to: number): number;
  flesh_kick(): void;
  flesh_scale(by: number, x: number, y: number): void;
  flesh_run(steps: number, dt: number, pairs: number): void;
  flesh_show(): void;
  juice_address(of: number): number;
  juice_empty(): void;
  juice_pour(count: number, x: number, y: number, wide: number, speed: number, red: number, green: number, blue: number): number;
  juice_drink(count: number): number;
  juice_blow(count: number, x: number, y: number, wide: number, size: number): void;
  juice_step(dt: number, steps: number): void;
  juice_show(): void;
}

/** What each kind is like: where its slices lie, how thick it is there, and how its flesh lies by itself. */
interface Cut { readonly ends: number; readonly high: Float32Array; readonly low: Float32Array; readonly side: Float32Array; still: Float32Array | null; /** How hard its flesh is, so that one of width 1 would swing once a second. */ hard: number }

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
    this.cuts.set(skin, (cut = { ends, high, low, side, still: null, hard: 1 }));
    return cut;
  }

  /** Where the spine has the slices of a body now, how large its cells want to be, and how hard it is. */
  private tell(slot: number, of: Body): void {
    const { pose, body } = this, cut = this.cutOf(of.skin), { ends, high, low, side } = cut, w = of.width, first = BODY * slot, often = clockOf(w) * mix(1, 0.75, clamp(this.soft - 1)), shear = cut.hard * (often * w) ** 2;
    body[first] = shear, body[first + 1] = FLESH.bulk * shear, body[first + 2] = (FLESH.thick * shear) / often, body[first + 3] = 0, body[first + 4] = FLESH.quiets * 6.2832 * often, body[first + 5] = 6.2832 * often, body[first + 6] = w;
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
      let more = 1 + of.lump(ends * here) * FLESH.meal * (of.skin.lips ? 0.15 : 1);
      let swell = 0;
      for (const { age, much } of this.swells[slot]!) swell = Math.max(swell, much * Math.exp(-(((here + 0.05 - 1.15 * age) / FLESH.swell.long) ** 2)));
      more = (more + swell) * (1 - of.pressed(ends * here));
      body[sizes + 3 * i] = long, body[sizes + 3 * i + 1] = 0.25 * (side[i]! + side[i + 1]!) * w * more, body[sizes + 3 * i + 2] = 0.125 * (high[i]! + low[i]! + high[i + 1]! + low[i + 1]!) * w * more;
    }
    body[first + 48] = ends, body[first + 49] = Math.min(1, this.soft) * (of.over ? 0.35 : of.isYours ? mix(1, FLESH.long.much, clamp((of.skin.long - FLESH.long.from) / FLESH.long.over)) : 1), body[first + 51] = of.isYours ? FLESH.yours : 1, body[first + 50] = FLESH.limit * mix(1, 2.2, clamp(this.soft - 1));
  }

  /** The one that is being measured, a little at a time. */
  private open: { readonly skin: Skin; readonly goes: Iterator<void>; isOn: number } | null = null;
  /** Finds out once for each kind how its flesh lies by itself, on a straight one. */
  measure(skin: Skin): Float32Array {
    if (this.open?.skin !== skin) this.open = null;
    while (!this.measures(skin));
    return this.cutOf(skin).still!;
  }
  /** Does a little of that, much less than a millisecond, and tells whether it is done. Whoever has been begun is done first. */
  measures(skin: Skin): boolean {
    if (this.cutOf(skin).still) return true;
    this.open ??= { skin, goes: this.measuring(skin), isOn: 0 };
    // Nobody else moves meanwhile, nor this one later with the others.
    const { isOn, open } = this, own = BODY * MOST_BODIES + 7, are = Array.from({ length: MOST_BODIES }, (_, slot) => isOn[BODY * slot + 7]!);
    are.forEach((_, slot) => (isOn[BODY * slot + 7] = 0)), (isOn[own] = open.isOn);
    const { done = false } = open.goes.next();
    (open.isOn = isOn[own]!), (isOn[own] = 0), are.forEach((is, slot) => (isOn[BODY * slot + 7] = is));
    if (done) this.open = null;
    return done && open.skin === skin;
  }
  private *measuring(skin: Skin): Generator<void, void> {
    const cut = this.cutOf(skin);
    let still: Float32Array;
    cut.hard = 1;
    const slot = MOST_BODIES, of = new Body(skin, { x: this.fromX, y: this.fromY, vx: 0, vy: 0, pitch: 0, roll: 1, bend: 0, width: 1, mouth: 0, gape: 0.2, aims: 0, isLed: true }, [1, 1, 1]), { pose, body } = this, { ends, high, low, side } = cut, { long } = skin, first = BODY * slot;
    this.tell(slot, of);
    for (let i = 0; i < SLICES; i++) { const a = POSE * (SLICES * slot + i); pose.fill(0, a, a + POSE), (pose[a] = (-long * ends * i) / (SLICES - 1)), (pose[a + 1] = 0.5 * (high[i]! - low[i]!)), (pose[a + 6] = 0.5 * side[i]!), (pose[a + 9] = 0.25 * (high[i]! + low[i]!)); }
    for (let i = 0; i < SLICES - 1; i++) body[first + 12 + 3 * i] = (long * ends) / (SLICES - 1);
    // Struck once it gets taller and slimmer and swings: it is made harder or softer until that is as often as it should be.
    const node = 4 * (NODES * slot + 4 * PER + 2), place = POSE * (SLICES * slot + 4) + 1, base = pose[place]! - 2 * pose[place + 8]!;
    for (let n = 0; n < 4; n++) {
      if (n) this.harden(slot, cut.hard);
      this.isOn[first + 7] = 0;
      for (let from = 0; !this.code.flesh_find(slot, from, from + FINDS); from += FINDS) yield;
      (still = this.still.slice(4 * NODES * slot, 4 * NODES * (slot + 1)));
      const rest = base + still[4 * (4 * PER + 2) + 1]! * pose[place + 8]!, dt = 1 / 480;
      this.isOn[first + 7] = 1, this.code.flesh_lay(slot), (this.kickOf[0] = slot), this.kicks.set([4, 3, 1, 0, 0, 0, 0], 1), this.code.flesh_kick();
      let was = 0, crossed = -1, half = 0, runs = 0;
      for (let t = 0; t < 1.5 && !half; t += dt) {
        this.code.flesh_run(1, dt, 0);
        const now = this.x[node + 1]! - rest;
        if (t > 0.02 && was * now < 0) crossed < 0 ? (crossed = t) : (half = t - crossed);
        was = now;
        if (++runs % RUNS === 0) yield;
      }
      if (half) cut.hard *= ((FLESH.taller * clockOf(1) * 2 * half)) ** 2;
      this.isOn[first + 7] = 0;
      if (n === 3) cut.still = still;
    }
  }

  /** How hard the one is that is being measured. */
  private harden(slot: number, hard: number): void {
    const { body } = this, first = BODY * slot, often = clockOf(1), shear = hard * often ** 2;
    body[first] = shear, body[first + 1] = FLESH.bulk * shear, body[first + 2] = (FLESH.thick * shear) / often;
  }

  /** From now on this body has flesh, in these rows. */
  takes(slot: number, of: Body): void {
    this.still.set(this.measure(of.skin), 4 * NODES * slot), (this.of[slot] = of);
    this.isOn[BODY * slot + 7] = 1, this.out.fill(0, 4 * SHOWN * slot, 4 * SHOWN * (slot + 1)), this.lay(slot);
  }
  /** It goes on as before in a skin that is between two others: as hard as the one it had. */
  goesOver(skin: Skin, from: Skin): void { const { still, hard } = this.cutOf(from); Object.assign(this.cutOf(skin), { still, hard }); }
  /** It has become another one. */
  becomes(slot: number): void { const of = this.of[slot]; if (of) this.still.set(this.measure(of.skin), 4 * NODES * slot), this.lay(slot); }
  /** It lies quite still where its spine is. What one saw of it until now fades. */
  lay(slot: number): void {
    const of = this.of[slot], at = 4 * SHOWN * slot;
    if (of) this.rest.set(this.out.subarray(at, at + 4 * SHOWN), at), (this.rests[slot] = { at: 1, speed: 0 }), this.tell(slot, of), this.code.flesh_lay(slot);
  }
  private readonly rest = new Float32Array(4 * SHOWN * MOST_BODIES);
  private readonly rests: Swing[] = Array.from({ length: MOST_BODIES }, () => ({ at: 0, speed: 0 }));
  leaves(slot: number): void { (this.of[slot] = null), (this.swells[slot]!.length = 0), (this.isOn[BODY * slot + 7] = 0); }

  /** All of a slice and what is around it is pushed one way, and away from its middle, in widths of the body a second for one that is 1 wide: a slower one swings as far. `s` from nose to tail, 0 to 1. */
  kick(slot: number, s: number, wide: number, x: number, y: number, z: number, out: number): void {
    const { kicks } = this, of = this.of[slot];
    if (!of) return;
    const w = of.width, { ends } = this.cutOf(of.skin), slices = SLICES - 1, soft = this.soft * (clockOf(w) / clockOf(1));
    this.kickOf[0] = slot, kicks[1] = (s / ends) * slices, kicks[2] = (wide / (of.skin.long * ends)) * slices, kicks[3] = out * w * soft, kicks[4] = x * w * soft, kicks[5] = y * w * soft, kicks[6] = z * w * soft, this.code.flesh_kick();
  }

  /** A swell runs through it from its mouth to its tail. */
  swell(slot: number, much: number): void { const all = this.swells[slot]!; all.push({ age: 0, much: much * FLESH.swell.much * this.soft }), all.length > 3 && all.shift(); }

  /** Two that may touch in the next steps. */
  meets(a: number, b: number): void { if (this.pairs < PAIRS) this.pair[4 * this.pairs] = a, this.pair[4 * this.pairs++ + 1] = b; }
  parts(): void { this.pairs = 0; }

  /** All is so many times smaller. */
  shrinks(by: number): void { (this.open = null), this.code.flesh_scale(1 / by, 0, 0), (this.fromX /= by), (this.fromY /= by); }

  /** One step of the rules, when all spines have taken theirs. */
  step(dt: number, nearX: number, nearY: number): void {
    // Small numbers, or there would be noise in them after a long way.
    if (Math.abs(nearX - this.fromX) + Math.abs(nearY - this.fromY) > 40) (this.open = null), this.code.flesh_scale(1, this.fromX - nearX, this.fromY - nearY), (this.fromX = nearX), (this.fromY = nearY);
    for (const all of this.swells) { for (const one of all) one.age += dt / FLESH.swell.goes; if (all[0] && all[0].age > 1.4) all.shift(); }
    this.of.forEach((of, slot) => of && this.tell(slot, of)), this.code.flesh_run(FLESH.steps, dt / FLESH.steps, this.pairs);
  }
  show(dt: number): void {
    this.code.flesh_show();
    const { out, rest, rests, of } = this;
    rests.forEach((one, slot) => {
      if (!one.at || !of[slot]) return;
      if (follow(one, 0, 1.5 * of[slot].clock, dt), one.at < 0.002) one.at = 0;
      for (let i = 4 * SHOWN * slot, end = i + 4 * SHOWN; i < end; i++) out[i]! += rest[i]! * one.at;
    });
  }
}
