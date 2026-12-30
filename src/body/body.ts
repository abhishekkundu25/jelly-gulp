import { clamp, mix, smooth, noseX, noseY, wrap } from "../core.ts";
import { clockOf, follow, swing, type Swing } from "./clock.ts";
import { calm } from "./face.ts";
import { BODY_ROWS } from "./rows.ts";
import { ALONG, AROUND, EDGES, LIP, type Skin } from "./skin.ts";

// Soft bodies that swim: a spine, and a skin around it that makes room for what is inside. All of it is worked out in widths of the body.
//
// The spine is given, not solved: each of its joints points where the head pointed a little earlier, and one wave runs through it from the head to the tail.
// So it is as smooth as what the rules say, and has nothing in it that could ring. What swings is the flesh on it (flesh.ts), and a few swings of the whole body
// (longer, flatter, and what swims in it), all of them by the clock of its size (clock.ts). The shader (bodied.glsl) bends any shape along with that.

/** Joints of a spine, and how often a second one comes to lie along somebody whom it is pulled over. */
const JOINTS = 13, PULLS = 1.6;

/** Everything that can be tuned, in widths and seconds. */
export const FEEL = {
  /** The tail points where the head did so many seconds ago, up and down and round to the other side. A larger one by its clock. */
  late: { tips: 0.20, turns: 0.17, /** The end of a long tail comes round later still, by so many seconds, from this part of it on, and that begins with one so many widths long. */ ends: 0.055, from: 0.45, long: 2.7, /** And its head goes round itself, but for yours, which does as the rules say: so often a second, over how long it is. */ round: 2.3 },
  /**
   * A body bends where it is thin: so many times as easily where it is half as thick. Its skin on the inner side never gets shorter than this part of what it is,
   * and all of it together bends by no more than so many radians. A trunk is therefore nearly stiff, and the tail trails behind it.
   */
  bends: { thin: 2.4, inner: 0.5, most: 1.5 },
  /** It beats its tail: beats a second at rest and for each width a second, and never quicker than its clock. How far that swings its tail up and down (radians), slowly and fast, how much of a wave is in its length, and how much of that is towards whoever looks. */
  beat: { rest: 0.75, more: 0.42, least: 0.16, most: 0.50, wave: 0.45, deep: 0.55, nods: 0.04, soon: 0.3 },
  /** It leans into a turn, by so much for each radian a second, and so quickly. */
  lean: { much: 0.075, often: 1.2 },
  /** Along its length: longer as it shoots off. How much for each width a second, squared, how much of a swing is lost, and how far at most. */
  long: { much: 0.010, damp: 0.15, most: 0.12 },
  /** Pressed flat by a bump and a great gulp, the same way. A turn does not press it: it goes round as it is, and its tail trails. */
  flat: { damp: 0.18 },
  /** So much longer a jet makes it, and so much thinner where it is pressed: that runs from one place to another in so many seconds, and is so long. */
  press: { long: 0.06, much: 0.17, /** And so much more at first. */ first: 0.13, from: 0.10, to: 0.36, goes: 0.28, wide: 0.20 },
  /** Half as wide a meal is in widths of the body from which on it is a great one, and from which on wholly: only that presses all of it. */
  great: [0.27, 0.38],
  /** A meal goes from the mouth to the belly within so many seconds. */
  meal: { goes: 0.34, from: 0.06, to: 0.42, /** So long the mouth stays open for it. */ passes: 0.11 },
  mouth: { often: 5.0, damp: 0.75, snaps: 26 },
  /** How quickly its skin makes room for a meal, and lies down again behind it, as times its clock. */
  room: { out: 1.8, back: 1.0 },
  /** A push from inside: how far out it goes, and within how many seconds it is there and gone again. */
  poke: { out: 0.30, there: 0.055, gone: 0.36 },
  /** How far it swells as it is about to burst, and how fast its skin flies apart then, in widths a second. */
  strain: { swells: 0.15, flies: 7 },
  /** It blows itself up: how often that would swing, times its clock, and how much of a swing is lost. */
  puff: { often: 1.5, damp: 0.42 },
  /** How quickly it gets larger. */
  grows: 1.2,
  /** Whoever has been swallowed whole is drawn inwards within so many seconds, its tail so much later than its nose, to this place along the belly. And so long the ring of the lips needs to shut behind it. */
  drawn: { goes: 0.52, later: 0.12, /** Its head comes back in such a part of that time, and is laid close at once: a snout or a horn would stick out through your face. */ sooner: 0.72, tucks: 0.62, within: 0.13, middle: 0.40, shuts: 0.16, /** And it needs so long until it is as wide and as long as it is by itself. */ settles: 0.42 },
  /** What swims in it: how far it is left behind for each width a second, squared, and how it swings after. */
  inside: { much: 0.0060, damp: 0.12, most: 0.07 },
} as const;

/** What a body has to be told in each step. */
export interface Lead {
  /** Its middle. */
  readonly x: number; readonly y: number; readonly vx: number; readonly vy: number;
  /** How it lies, as in the contract. */
  readonly pitch: number; readonly roll: number; readonly bend: number; readonly width: number;
  /** How far the mouth is open, how wide that is (half of it, in widths), and where to: an angle beside where its nose points. */
  readonly mouth: number;
  readonly gape: number;
  readonly aims: number;
  /** Yours is where the hand has it, to the last bit. */
  readonly isLed: boolean;
}
interface Meal { age: number; readonly radius: number; /** Whether it has got to the belly. */ isIn: boolean }
/** Somebody pushes from inside: at a place along it, and which way as a place around it. */
interface Poke { readonly s: number; readonly k: number; readonly much: number; age: number }

/** One blow makes it swing, and many quickly one after the other do not add up. */
const strike = (one: Swing, speed: number): void => { if (Math.abs(speed) > Math.abs(one.speed) || speed * one.speed < 0) one.speed = speed; };

const bendings = new WeakMap<Skin, { readonly gives: Float64Array; readonly most: number }>();
/** Where a skin gives as it bends: how much of all of it has been bent up to each joint, 0 at the head to 1 at the tail, and how much that may be in all. */
function bendingOf(skin: Skin): { readonly gives: Float64Array; readonly most: number } {
  let bending = bendings.get(skin);
  if (bending) return bending;
  const { thin, inner, most } = FEEL.bends, link = skin.long / (JOINTS - 1), thick = Array.from({ length: JOINTS }, (_, i) => { const at = Math.round((i / (JOINTS - 1)) * (ALONG - 1)); let sum = 0; for (let k = 0; k < AROUND; k++) sum += skin.radius[AROUND * at + k]! / AROUND; return Math.max(0.10, sum); });
  // The head never bends, however thin its nose is, nor a place before the thickest one.
  const thickest = thick.indexOf(Math.max(...thick.slice(0, Math.ceil(0.75 * JOINTS)))), eases = Array.from({ length: JOINTS - 1 }, (_, i) => Math.max(thick[Math.max(i, thickest)]!, thick[Math.max(i + 1, thickest)]!) ** -thin * smooth(0, 0.32, i / (JOINTS - 1)));
  // Softly from link to link, so that it is a bow and no corner.
  for (let n = 0; n < 2; n++) { const was = [...eases]; for (let i = 0; i < eases.length; i++) eases[i] = 0.25 * was[Math.max(0, i - 1)]! + 0.5 * was[i]! + 0.25 * was[Math.min(eases.length - 1, i + 1)]!; }
  const all = eases.reduce((a, b) => a + b), gives = new Float64Array(JOINTS);
  let least: number = most;
  eases.forEach((ease, i) => { (gives[i + 1] = gives[i]! + ease / all), (least = Math.min(least, (inner * link) / Math.max(thick[i]!, thick[i + 1]!) / (ease / all))); });
  // A ball has no waist to bend in: it would fold.
  if (skin.ball) least *= 0.3;
  bendings.set(skin, (bending = { gives, most: least }));
  return bending;
}

export class Body {
  /** Yours is another one after each great fish. */
  skin: Skin;
  /** Where the joints are, x and y in turn. */
  readonly at = new Float64Array(2 * JOINTS);
  /** Up or down, that each joint points, without the wave. */
  private readonly pitches = new Float64Array(JOINTS);
  /** How far each joint is still beside where it belongs, after something else has held it: that fades. x, y and z in turn. */
  private readonly beside: readonly Swing[] = Array.from({ length: 3 * JOINTS }, () => ({ at: 0, speed: 0 }));
  /** Its middle as something heavy that is led by the rules: how fast that goes, and how it is flung about, without any jolt. */
  private readonly runs: readonly [Swing, Swing];
  private works = 0;
  /** The same towards whoever looks: only as it turns round it leaves the plane of the picture. */
  private readonly deep = new Float64Array(JOINTS);
  /** Where each joint looks: 0 to the right, half round to the left, and in between at whoever looks. */
  private readonly rounds = new Float64Array(JOINTS);
  /** How far each joint leans to whoever looks in a turn, which way its back looks, and which way it goes on ahead there. */
  private readonly roll = new Float64Array(JOINTS);
  private readonly leaning: Swing = { at: 0, speed: 0 };
  private readonly turning: Swing;
  /** Where the tail points, which is where the head did a little earlier: up and down, and round. */
  private readonly trails: Swing;
  private readonly trailing: Swing;
  /** The same for the end of a long tail. */
  private readonly ends: readonly [Swing, Swing];
  private readonly backs = new Float64Array(3 * JOINTS);
  private readonly ways = new Float64Array(3 * JOINTS);
  /** Which way is up at each joint, before it is set square to where that goes: it comes out of the same angles, so that it never turns over. */
  private readonly tops = new Float64Array(3 * JOINTS);
  /** How far the skin stands out, in widths, and how fast it moves. */
  readonly out = new Float32Array(ALONG * AROUND);
  private readonly speed = new Float32Array(ALONG * AROUND);
  /** So far out it has to stand at least, because something is in there. */
  private readonly held = new Float32Array(ALONG * AROUND).fill(-9);
  /** How far its fins are laid together at each station, 0 to 1: a tail goes in folded. */
  readonly folds = new Float32Array(ALONG);
  /** Colour along it. */
  readonly dye = new Float32Array(3 * ALONG);
  /** The colour that is its own: what a meal brings runs through it and fades into that. */
  own: readonly [number, number, number];
  readonly mouth: Swing = { at: 0, speed: 0 };
  private readonly stretch: Swing = { at: 0, speed: 0 };
  readonly size: Swing;
  private readonly flat: Swing = { at: 0, speed: 0 };
  /** How wide the mouth is when it is open, as half of that, and where it leans to: up is more than 0. */
  gape = 0.2;
  private keeps = 0;
  private readonly leans: Swing = { at: 0, speed: 0 };
  /** How far it lies over somebody: then its own jelly is only a veil. */
  private readonly covers = new Float32Array(ALONG);
  /** How far what swims in it has been left behind: heart and meals, and a little the eyes. Beside its place, in its widths. */
  readonly lags: readonly [Swing, Swing] = [{ at: 0, speed: 0 }, { at: 0, speed: 0 }];
  private readonly fins: Swing[] = [{ at: 0, speed: 0 }, { at: 0, speed: 0 }, { at: 0, speed: 0 }];
  private readonly meals: Meal[] = [];
  private readonly pokes: Poke[] = [];
  /** Who sits in it: where along it, how far to the back, and how large, in its widths. */
  within: { readonly s: number; readonly up: number; readonly radius: number } | null = null;
  /** Its face while it pulls itself over somebody, 0 to 1: both eyes together on the forehead, wide with effort, and so far behind the lip. */
  private face = 0;
  private slides = 0.34;
  /** How far its fins are laid against it, since there is no room, and how much light its meals have given it. */
  tucks = 0;
  /** How strongly a jet drives it, 0 to 1, and seconds since that began: its belly is pressed out like a tube, from its front to its back, and its eyes get narrow. */
  dash = 0;
  private dashes = 0;
  /** How far it is blown up to a ball, and how far it wants to be, 0 to 1. */
  readonly puff: Swing = { at: 0, speed: 0 };
  puffs = 0;
  /** How soft it is, as many times as it should be. */
  jelly = 1;
  /** Whether it is yours: one looks at that all the time, so its outline is calmer than that of the others, and more of its jelly is in its belly. */
  isYours = false;
  glow = 0;
  /** How near it is to bursting, 0 to 1, and how much of its bursting is over: less than 0 as long as it is whole. */
  strain = 0;
  bursts = -1;
  private beat = 0;
  private pushX = 0; private pushY = 0;
  time = 0;
  /** What its mouth and its eyes do. */
  readonly looks = calm();
  /** The one that it is stretching itself over, and how far it has got, 0 to 1. */
  over: { readonly prey: Body; part: number; readonly from: number; /** Where on that one its lips were at first. */ readonly start: number } | null = null;
  /**
   * Somebody has pulled itself over it to the end: it lies in that one just as it lay under the skin, and is drawn inwards from there. Where each of its joints lies: how far along
   * the spine of the other one, and beside that place on ahead, up and to the side, all in widths of that one. How far it has got, and as wide and long as it is at first and at last.
   */
  drawn: { readonly host: Body; readonly from: Float64Array; readonly wide: readonly [number, number]; age: number; part: number } | null = null;
  /** Whom it has just swallowed whole: its skin lies around that one, and gets tighter with it. */
  private filled: Body | null = null;
  /** It goes over from as long and wide as it was over somebody: its eyes and its fins grow with it, and do not jump. */
  private settles: { age: number; long: number; was: number } | null = null;
  /** The ring of its lips still closes behind that one: 1 as wide as it was, 0 shut. */
  private closes = 0;
  /** Where its nose is held, and how firmly, 0 to 1. */
  pulled: { readonly x: number; readonly y: number; readonly much: number } | null = null;
  /** How often it swings by itself, and how much slower that is than one that is 1 wide. */
  clock = 1;
  private slow = 1;

  /** Half as wide a mouth may open at most: no wider than the snout is, or all of a long one would be drawn in. */
  private readonly widest: number;
  /** With lips: half as wide they open at most, so that no more than half of the height of a head is mouth. Yours knows by itself. */
  readonly narrow: number;
  /** How far somebody passes its lips just now, 0 to 1: they give way. */
  passes = 0;
  /** As wide as its head is on average, in its widths: no mouth is wider than that. */
  readonly throat: number;
  constructor(skin: Skin, lead: Lead, dye: readonly [number, number, number]) {
    this.own = dye, this.skin = skin, this.narrow = lead.isLed ? 1 : skin.mouth, this.widest = 0.8 * Math.max(...skin.radius.subarray(0, AROUND * Math.max(2, Math.round((0.45 / skin.long) * (ALONG - 1))))), this.throat = Math.max(...Array.from({ length: Math.max(2, Math.round((0.45 / skin.long) * (ALONG - 1))) }, (_, i) => skin.radius.subarray(AROUND * i, AROUND * (i + 1)).reduce((a, b) => a + b, 0) / AROUND)), this.size = { at: lead.width, speed: 0 };
    this.runs = [{ at: lead.x, speed: lead.vx }, { at: lead.y, speed: lead.vy }], this.times(), this.pitches.fill(lead.pitch), this.rounds.fill(Math.acos(clamp(lead.roll, -1, 1))), this.turning = { at: this.rounds[0]!, speed: 0 }, this.trails = { at: lead.pitch, speed: 0 }, this.ends = [{ at: lead.pitch, speed: 0 }, { at: this.rounds[0]!, speed: 0 }], this.trailing = { at: this.rounds[0]!, speed: 0 };
    this.swims(lead, 0), this.frames();
    for (let i = 0; i < ALONG; i++) this.dye.set(dye, 3 * i);
  }
  get width(): number { return this.size.at; }
  /** From nose to tail as it is now. */
  get long(): number { return this.skin.long * this.width * (1 + this.stretch.at + this.blown); }
  /** How much longer it is because it is blown up. That is no stretch: it does not get thinner by it. */
  private get blown(): number { return (this.skin.ball?.longer ?? 0) * this.puff.at; }

  /** From its middle to its nose. */
  private get ahead(): number { return this.long * (this.skin.nose / this.skin.long); }

  /** Something so wide has gone in. */
  gulp(radius: number, dye: readonly [number, number, number], much = 0.3): void {
    this.meals.push({ age: 0, radius: Math.min(radius / this.width, 0.60), isIn: false });
    // The mouth stays open until it is through, and closes softly behind it.
    if (radius > 0.02) this.keeps = FEEL.meal.passes, this.gape = Math.max(this.gape, Math.min(0.40, 1.12 * radius / this.width + 0.03));
    else this.mouth.speed -= FEEL.mouth.snaps * 0.5;
    // Its colour begins at the mouth and runs through it.
    for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) this.dye[3 * i + k]! += (dye[k]! - this.dye[3 * i + k]!) * clamp(3 * much * (1 - i / 9));
    { const hard = 6.2832 * this.clock * this.isGreat(radius / this.width); strike(this.stretch, -0.02 * hard), strike(this.flat, 0.035 * hard); }
  }

  /** How far a meal, half as wide, is a great one, 0 to 1. */
  isGreat(half: number): number { return smooth(FEEL.great[0], FEEL.great[1], half); }

  /** A push from inside. `turn`: 0 to its back, 1.57 to whoever looks. */
  poke(s: number, turn: number, much: number): void {
    this.pokes.push({ s, k: (turn / 6.2832) * AROUND, much, age: 0 }), this.flat.speed += 0.38 * this.clock * Math.cos(2 * turn) * much, this.stretch.speed -= 0.18 * this.clock * much;
    if (this.pokes.length > 6) this.pokes.shift();
  }
  /** Something has run into it from a place in the sea: it gets shorter or flatter, and swings after. Where it is pressed in its flesh does the rest. */
  bump(x: number, y: number, much: number): void {
    const [mx, my] = this.place(0.35), { ox, oy, ax, ay } = this.frame(0.35), dx = x - mx, dy = y - my, up = dx * ox + dy * oy, ahead = dx * ax + dy * ay, hard = 6.2832 * this.clock * much;
    if (Math.abs(up) > Math.abs(ahead) * 0.7) strike(this.flat, -0.20 * hard);
    else strike(this.stretch, -0.12 * hard), strike(this.flat, 0.10 * hard);
  }
  /** Its skin tears all over and flies apart, first where it was pushed last: at a place along it, and that way round. */
  burst(s = 0.4, turn = 0): void {
    this.bursts = 0, this.within = null;
    for (let j = 0; j < this.speed.length; j++) {
      const along = ((Math.floor(j / AROUND) / (ALONG - 1) - s) * this.skin.long) / 0.45, off = Math.abs((j % AROUND) - (turn / 6.2832) * AROUND) % AROUND, aside = Math.min(off, AROUND - off) / 2.4;
      this.speed[j] = FEEL.strain.flies * (0.7 + 0.6 * Math.abs(Math.sin(12.9 * j))) * (0.45 + 1.7 * Math.exp(-along * along - aside * aside));
    }
  }

  /** It has pulled itself over the other one, and is going to be that large. Nothing moves by that: from as wide and as long as it is just now it goes over to what it is by itself. */
  takesOver(lead: Lead): void {
    this.settles = { age: 0, long: this.long, was: this.width }, this.over = null, this.closes = 1, this.pushX = this.pushY = 0, this.stands(lead), this.isHeld = true;
    for (let j = 0; j < this.speed.length; j++) this.speed[j]! *= 0.15;
  }

  /** It is in `host` from now on, and gets as wide as `ends` there. Nothing of it moves by that. */
  goesInto(host: Body, ends: number): void {
    const from = new Float64Array(4 * JOINTS), w = host.width;
    for (let i = 0; i < JOINTS; i++) {
      const x = this.at[2 * i]!, y = this.at[2 * i + 1]!, z = this.deep[i]!;
      let s = 0, least = Infinity;
      for (let n = 0; n <= 60; n++) { const [px, py, pz] = host.place(n / 60), far = Math.hypot(px - x, py - y, pz - z); if (far < least) least = far, s = n / 60; }
      const [px, py, pz] = host.place(s), { ox, oy, oz, ax, ay, az } = host.frame(s), dx = (x - px) / w, dy = (y - py) / w, dz = (z - pz) / w;
      from.set([s, dx * ax + dy * ay + dz * az, dx * ox + dy * oy + dz * oz, dx * (ay * oz - az * oy) + dy * (az * ox - ax * oz) + dz * (ax * oy - ay * ox)], 4 * i);
    }
    this.drawn = { host, from, wide: [this.width / w, ends], age: 0, part: 0 }, this.within = null, host.filled = this;
  }
  /** How much of it has melted in there, 0 to 1. */
  melts = 0;
  /** It has melted. */
  goesOut(): void { if (this.drawn?.host.filled === this) this.drawn.host.filled = null; }
  /** Along the spine of the one that it is in, nearer to its belly and shorter, its nose first and its tail last. */
  private sinks(dt: number): void {
    const drawn = this.drawn!, { host, from, wide: [first, last] } = drawn, { lay } = this, { goes, later, middle, sooner } = FEEL.drawn;
    drawn.age += dt, drawn.part = smooth(0, 1, drawn.age / goes);
    const w = host.width, half = (0.5 * last * (1 - this.melts) * this.skin.long * w) / host.long, a = from[0]!, b = from[4 * (JOINTS - 1)]!;
    this.size.at = w * mix(first, last, drawn.part) * (1 - this.melts), this.size.speed = 0, this.stretch.at *= Math.exp(-dt / (0.4 * goes)), this.stretch.speed = 0;
    for (let i = 0; i < JOINTS; i++) {
      const part = smooth(0, 1, (drawn.age - (later * i) / (JOINTS - 1)) / (goes * mix(sooner, 1, smooth(0, 8, i)))), s = mix(from[4 * i]!, middle + half * (2 * ((from[4 * i]! - a) / (b - a || 1)) - 1), part), [x, y, z] = host.place(s), { ox, oy, oz, ax, ay, az } = host.frame(s), k = w * (1 - part), ahead = k * from[4 * i + 1]!, up = k * from[4 * i + 2]!, side = k * from[4 * i + 3]!;
      this.at[2 * i] = lay[3 * i] = x + ahead * ax + up * ox + side * (ay * oz - az * oy), this.at[2 * i + 1] = lay[3 * i + 1] = y + ahead * ay + up * oy + side * (az * ox - ax * oz), this.deep[i] = lay[3 * i + 2] = z + ahead * az + up * oz + side * (ax * oy - ay * ox);
      // It keeps the side that it showed: one that is flat would turn its edge to whoever looks.
    }
    // Under a skin it has no face, only its colour. And its fins lie down against it, those of its tail last.
    for (let i = 0; i < ALONG; i++) { const s = i / (ALONG - 1), want = 0.85 * (this.skin.isFlat ? 1 : smooth(0.45, 0.80, s)) * smooth(0, 0.6 * goes, drawn.age - 0.6 * goes * s); this.covers[i] = -1, this.folds[i] = Math.max(this.folds[i]!, want); }
  }

  /** The same in a sea where all is so many times smaller. */
  shrinks(by: number): void {
    for (let i = 0; i < this.at.length; i++) this.at[i]! /= by;
    for (let i = 0; i < JOINTS; i++) this.deep[i]! /= by;
    for (const one of [this.size, ...this.runs, ...this.beside]) one.at /= by, one.speed /= by;
    if (this.settles) this.settles.long /= by, this.settles.was /= by;
    this.lipX /= by, this.lipY /= by;
  }

  private times(): void { this.clock = clockOf(this.width), this.slow = this.clock / 2.8; }
  /** It is somewhere else all of a sudden, which is no jolt. */
  stands(lead: Lead): void { Object.assign(this.runs[0], { at: lead.x, speed: lead.vx }), Object.assign(this.runs[1], { at: lead.y, speed: lead.vy }); }
  /** Somebody has held its spine until now: it goes to where it belongs from there. */
  private isHeld = false;

  step(lead: Lead, dt: number): void {
    this.isYours = lead.isLed;
    this.time += dt, this.glow *= Math.exp(-dt / 1.1);
    if (this.settles) {
      const { settles, stretch } = this, part = smooth(0, 1, (settles.age += dt) / FEEL.drawn.settles);
      this.size.at = mix(settles.was, lead.width, part), this.size.speed = 0;
      stretch.at = mix(settles.long, this.skin.long * lead.width, part) / (this.skin.long * this.size.at) - 1, stretch.speed = 0;
      if (part >= 1) this.settles = null;
    } else if (!this.drawn) follow(this.size, lead.width, FEEL.grows, dt);
    this.times(), this.closes = Math.max(0, this.closes - dt / FEEL.drawn.shuts);
    // How it is flung about comes from its middle as something heavy, which the rules lead: so it is smooth, whatever they do, and no difference of two pictures is in it.
    const { over, clock, runs } = this, w = this.width, heavy = 2.4 * clock, k = 6.2832 * heavy;
    follow(runs[0], lead.x, heavy, dt), follow(runs[1], lead.y, heavy, dt);
    this.pushX = (k * k * (lead.x - runs[0].at) - 2 * k * runs[0].speed) / w, this.pushY = (k * k * (lead.y - runs[1].at) - 2 * k * runs[1].speed) / w;
    const cos = noseX(lead), sin = noseY(lead), forward = this.pushX * cos + this.pushY * sin, { long, flat, inside, mouth } = FEEL;
    if (this.skin.opens) swing(this.puff, this.puffs, FEEL.puff.often * clock, FEEL.puff.damp, dt);
    if (!this.settles) swing(this.stretch, clamp(long.much * forward + FEEL.press.long * this.dash, -0.6 * long.most, long.most), clock, long.damp, dt);
    swing(this.flat, 0, clock, flat.damp, dt);
    swing(this.lags[0], clamp(-inside.much * this.pushX * this.jelly, -inside.most, inside.most), 0.8 * clock, inside.damp, dt), swing(this.lags[1], clamp(-inside.much * this.pushY * this.jelly, -inside.most, inside.most), 0.8 * clock, inside.damp, dt);
    this.keeps = Math.max(0, this.keeps - dt), this.dashes = this.dash > 0.02 ? this.dashes + dt : 0;
    swing(this.mouth, over ? 1 - smooth(0.93, 1, over.part) : this.skin.lips ? 0 : Math.max(lead.mouth, this.keeps > 0 ? 1 : 0), mouth.often, mouth.damp, dt), this.mouth.at = clamp(this.mouth.at, -0.30, 1.25);
    this.face += ((over ? 1 : 0) - this.face) * (1 - Math.exp(-dt / (over ? 0.05 : 0.17)));
    if (over) this.slides = mix(0.36, 0.60, smooth(0, 1, over.part));
    if (over) this.gape += (0.40 - this.gape) * (1 - Math.exp(-dt / 0.04));
    else if (lead.mouth > 0.02 && !this.keeps) this.gape += (Math.min(lead.gape, this.widest) - this.gape) * (1 - Math.exp(-dt / 0.02));
    swing(this.leans, over ? 0 : lead.mouth * clamp(lead.aims, -0.8, 0.8), 6, 0.6, dt);
    this.points(lead, dt);
    if (this.drawn) this.sinks(dt);
    else if (over) this.pull(dt);
    else this.swims(lead, dt);
    this.frames(dt), this.fill(), this.skins(dt), this.flows(dt);
  }

  /** Where each joint points: the head as the rules say, and the others as the one before them, a little later. */
  private points(lead: Lead, dt: number): void {
    const { pitches, rounds, roll, runs, slow, fins } = this, { late, beat, lean } = FEEL, side = lead.roll < 0 ? -1 : 1;
    // Whoever is knocked turns over and over: a whole turn more is none. And a long one needs longer to turn round, or its ends would fly.
    pitches[0]! += wrap(lead.pitch - pitches[0]!);
    if (lead.isLed) rounds[0] = Math.acos(clamp(lead.roll, -1, 1)), this.turning.at = rounds[0]!, this.turning.speed = 0;
    else follow(this.turning, Math.acos(clamp(lead.roll, -1, 1)), late.round / this.skin.long, dt), rounds[0] = this.turning.at;
    follow(this.trails, pitches[0]!, (0.35 * slow) / late.tips, dt), follow(this.trailing, rounds[0]!, (0.35 * Math.sqrt(slow)) / late.turns, dt);
    const [endUp, endRound] = this.ends, longer = clamp(this.skin.long - late.long, 0, 1.5);
    follow(endUp, this.trails.at, (0.35 * slow) / late.ends, dt), follow(endRound, this.trailing.at, (0.35 * Math.sqrt(slow)) / late.ends, dt);
    follow(this.leaning, this.over ? 0 : clamp(lean.much * lead.bend * side, -0.5, 0.5), lean.often * this.clock, dt);
    roll.fill(this.leaning.at);
    const fast = Math.hypot(runs[0].speed, runs[1].speed) / this.width;
    this.works += (clamp(fast / 5) - this.works) * (1 - Math.exp((-dt * slow) / beat.soon)), this.beat += 6.2832 * Math.min(1.15 * this.clock, (beat.rest + beat.more * fast) * slow) * dt;
    const ways = [Math.sin(this.beat - 5.4) * 0.9, 0.4 * Math.sin(0.55 * this.beat) - 0.03 * (this.pushX * noseX(lead) + this.pushY * noseY(lead)), Math.sin(0.5 * this.beat + 1)] as const;
    fins.forEach((fin, i) => swing(fin, clamp(ways[i]!, -1.2, 1.2), this.clock, 0.5, dt));
    // What it bends in all, on each joint as much as it gives there: the tail is where the head was, and beats. However hard the turn, it comes to its limit softly.
    const { gives, most } = bendingOf(this.skin), much = mix(beat.least, beat.most, this.works), tail = this.trails.at - pitches[0]!, aside = this.trailing.at - rounds[0]!;
    for (let i = 1; i < JOINTS; i++) {
      const s = i / (JOINTS - 1), beats = 1.7 * much * Math.sin(this.beat - 6.2832 * beat.wave * s);
      pitches[i] = pitches[0]! + most * Math.tanh((tail + beats) / most) * gives[i]!, rounds[i] = rounds[0]! + most * Math.tanh(aside / most) * gives[i]!;
      const behind = longer * smooth(late.from, 1, s);
      if (behind) pitches[i]! += behind * (endUp.at - this.trails.at), rounds[i]! += behind * (endRound.at - this.trailing.at);
    }
  }

  /** The spine: from its middle, where the rules have it, link by link along where the joints point, with the wave of its tail in that. */
  private swims(lead: Lead, dt: number): void {
    const { pitches, rounds, lay, tops } = this, nods = FEEL.beat.nods * mix(FEEL.beat.least, FEEL.beat.most, this.works) * Math.sin(this.beat + 0.6), link = this.long / (JOINTS - 1), middle = this.ahead / link;
    let x = 0, y = 0, z = 0, midX = 0, midY = 0, midZ = 0;
    const last = [0, 0, 0] as [number, number, number];
    for (let i = 0; i < JOINTS; i++) {
      const up = Math.sin(pitches[i]!);
      tops[3 * i] = -up * Math.cos(rounds[i]!), tops[3 * i + 1] = Math.cos(pitches[i]!), tops[3 * i + 2] = -up * Math.sin(rounds[i]!);
      if (i) {
        const pitch = 0.5 * (pitches[i - 1]! + pitches[i]!) - nods, round = 0.5 * (rounds[i - 1]! + rounds[i]!), flat = Math.cos(pitch) * link;
        last[0] = flat * Math.cos(round), last[1] = Math.sin(pitch) * link, last[2] = flat * Math.sin(round);
        if (middle > i - 1 && middle <= i) { const part = middle - i + 1; midX = x - last[0] * part, midY = y - last[1] * part, midZ = z - last[2] * part; }
        x -= last[0], y -= last[1], z -= last[2];
      }
      lay[3 * i] = x, lay[3 * i + 1] = y, lay[3 * i + 2] = z;
    }
    if (this.pulled) {
      // Somebody has its nose between the lips: that goes there, and what is behind it bends after.
      const { x, y, much } = this.pulled, dx = much * (x - (lay[0]! + lead.x - midX)), dy = much * (y - (lay[1]! + lead.y - midY));
      for (let i = 0; i < JOINTS; i++) { const near = Math.max(0, 1 - i / 5) ** 2; lay[3 * i]! += dx * near, lay[3 * i + 1]! += dy * near; }
    }
    for (let i = 0; i < JOINTS; i++) lay[3 * i]! += lead.x - midX, lay[3 * i + 1]! += lead.y - midY, lay[3 * i + 2]! -= midZ;
    this.lies(1.3 * this.clock, dt);
  }
  /** Its joints are where they belong (`lay`). When that has just become another place altogether they go there softly, from where they are. */
  private lies(often: number, dt: number): void {
    const { at, deep, beside, lay } = this;
    for (let i = 0; i < JOINTS; i++) for (let k = 0; k < 3; k++) {
      const one = beside[3 * i + k]!, to = lay[3 * i + k]!;
      // Whoever begins to stretch over somebody goes on as fast as it came.
      if (this.isHeld) (one.at = (k === 2 ? deep[i]! : at[2 * i + k]!) - to), (one.speed = this.over && k < 2 ? this.runs[k]!.speed : 0);
      else if (one.at) follow(one, 0, often, dt), Math.abs(one.at) < 1e-5 && (one.at = one.speed = 0);
      k === 2 ? (deep[i] = to + one.at) : (at[2 * i + k] = to + one.at);
    }
    this.isHeld = false;
  }
  private readonly lay = new Float64Array(3 * JOINTS);

  /** At each joint: which way it goes on ahead, and which way its back looks, with its lean. */
  private frames(dt = 0): void {
    const { at, deep, tops, roll, backs, ways, settles } = this;
    for (let i = 0; i < JOINTS; i++) {
      const p = Math.max(0, i - 1), q = Math.min(JOINTS - 1, i + 1);
      let ax = at[2 * p]! - at[2 * q]!, ay = at[2 * p + 1]! - at[2 * q + 1]!, az = deep[p]! - deep[q]!;
      const size = Math.hypot(ax, ay, az) || 1;
      ax /= size, ay /= size, az /= size;
      let ox = tops[3 * i]!, oy = tops[3 * i + 1]!, oz = tops[3 * i + 2]!;
      const slip = ox * ax + oy * ay + oz * az;
      ox -= slip * ax, oy -= slip * ay, oz -= slip * az;
      const high = Math.hypot(ox, oy, oz) || 1;
      ox /= high, oy /= high, oz /= high;
      // To its side, the one that is turned to whoever looks.
      let bx = ay * oz - az * oy, by = az * ox - ax * oz, bz = ax * oy - ay * ox;
      const near = bz < 0 ? -1 : 1, c = Math.cos(roll[i]!), s = near * Math.sin(roll[i]!) * Math.abs(bz);
      bx *= s, by *= s, bz *= s;
      let tx = c * ox + bx, ty = c * oy + by, tz = c * oz + bz;
      if (settles) {
        // Its back turns round its spine to where it belongs, from where that of the other one was, all of it the same way round. It never changes sides at once.
        const px = backs[3 * i]!, py = backs[3 * i + 1]!, pz = backs[3 * i + 2]!, on = px * tx + py * ty + pz * tz, across = ax * (py * tz - pz * ty) + ay * (pz * tx - px * tz) + az * (px * ty - py * tx), angle = Math.atan2(across, on), turn = (angle < -2.6 ? angle + 2 * Math.PI : angle) * (1 - Math.exp(-dt / (0.32 * FEEL.drawn.settles)));
        const cos = Math.cos(turn), sin = Math.sin(turn), dot = (px * ax + py * ay + pz * az) * (1 - cos);
        tx = px * cos + (ay * pz - az * py) * sin + ax * dot, ty = py * cos + (az * px - ax * pz) * sin + ay * dot, tz = pz * cos + (ax * py - ay * px) * sin + az * dot;
      }
      backs[3 * i] = tx, backs[3 * i + 1] = ty, backs[3 * i + 2] = tz, ways[3 * i] = ax, ways[3 * i + 1] = ay, ways[3 * i + 2] = az;
    }
  }
  private readonly is = { ox: 0, oy: 0, oz: 0, ax: 0, ay: 0, az: 0 };
  /** At a place from nose to tail: where its back looks (`o`) and where it goes on ahead (`a`). The same record each time. */
  frame(s: number): { readonly ox: number; readonly oy: number; readonly oz: number; readonly ax: number; readonly ay: number; readonly az: number } {
    const { backs, ways, is } = this, u = clamp(s) * (JOINTS - 1), i = 3 * Math.min(JOINTS - 2, Math.floor(u)), t = u - i / 3;
    is.ox = mix(backs[i]!, backs[i + 3]!, t), is.oy = mix(backs[i + 1]!, backs[i + 4]!, t), is.oz = mix(backs[i + 2]!, backs[i + 5]!, t);
    is.ax = mix(ways[i]!, ways[i + 3]!, t), is.ay = mix(ways[i + 1]!, ways[i + 4]!, t), is.az = mix(ways[i + 2]!, ways[i + 5]!, t);
    return is;
  }

  /** Over another one like a sock: the mouth runs along that from its tail to its nose, and what is over it lies as it lies. What has not got there yet hangs on in line with that tail. */
  private pull(dt: number): void {
    const { prey, part, from, start } = this.over!, { lay, tops } = this, full = prey.long * 1.06, long = mix(from, full, smooth(-0.15, 1.15, part)), rim = prey.long * mix(start, -0.03, part), link = long / (JOINTS - 1);
    this.stretch.at = long / (this.skin.long * this.width) - 1 - this.blown, this.stretch.speed = 0;
    const [endX, endY, endZ] = prey.place(1), [beforeX, beforeY, beforeZ] = prey.place(0.8), size = Math.hypot(endX - beforeX, endY - beforeY, endZ - beforeZ) || 1;
    for (let i = 0; i < JOINTS; i++) {
      const there = (rim + i * link) / prey.long, [x, y, z] = prey.place(there), out = (Math.max(0, there - 1) * prey.long) / size;
      lay[3 * i] = x + out * (endX - beforeX), lay[3 * i + 1] = y + out * (endY - beforeY), lay[3 * i + 2] = z + out * (endZ - beforeZ);
      const { ox, oy, oz } = prey.frame(there), soon = 1 - Math.exp(-dt / 0.08);
      tops[3 * i]! += (ox - tops[3 * i]!) * soon, tops[3 * i + 1]! += (oy - tops[3 * i + 1]!) * soon, tops[3 * i + 2]! += (oz - tops[3 * i + 2]!) * soon;
    }
    this.lies(PULLS, dt);
  }

  /** It begins to stretch over another one, from where its lips are now. */
  begins(prey: Body, /** So far along the other one its body goes: one that has lost its arms is shorter than its spine. */ ends = 1): void {
    let start = ends, least = Infinity;
    for (let s = 0.55; s <= ends + 1e-4; s += 0.03) { const [x, y] = prey.place(s), far = Math.hypot(x - this.at[0]!, y - this.at[1]!); if (far < least) least = far, start = s; }
    this.over = { prey, part: 0, from: this.long, start }, this.isHeld = true;
  }

  /** A place on its spine, from 0 at the nose to 1 at the tip of the tail. */
  place(s: number): readonly [x: number, y: number, z: number] {
    const { at, deep } = this, u = clamp(s) * (JOINTS - 1), i = Math.min(JOINTS - 2, Math.floor(u)), t = u - i, a = Math.max(0, i - 1), b = i, c = b + 1, d = Math.min(JOINTS - 1, i + 2);
    const p = (A: number, B: number, C: number, D: number): number => 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t);
    return [p(at[2 * a]!, at[2 * b]!, at[2 * c]!, at[2 * d]!), p(at[2 * a + 1]!, at[2 * b + 1]!, at[2 * c + 1]!, at[2 * d + 1]!), p(deep[a]!, deep[b]!, deep[c]!, deep[d]!)];
  }

  /** What is inside holds the skin out. */
  private fill(): void {
    const { held, meals, over, skin } = this, w = this.width;
    held.fill(-9);
    for (let i = 0; i < ALONG; i++) if (this.covers[i]! > 0) this.covers[i]! *= 0.955;
    for (let m = meals.length - 1; m >= 0; m--) {
      const meal = meals[m]!, { goes, from, to } = FEEL.meal, t = meal.age / goes;
      if (t > 2.6) { meals.splice(m, 1); continue; }
      // Yours has a round bulge of its own (mouth.glsl): held out by a ball from within its front would be flat, with a corner above and below.
      if (skin.lips) continue;
      const s = mix(from, to, 1 - (1 - clamp(t)) ** 1.7), still = 1 - smooth(1, 2.6, t), radius = meal.radius * mix(1.12, 1.0, clamp(t)) * still;
      for (let i = 0; i < ALONG; i++) {
        const away = ((i / (ALONG - 1) - s) * skin.long) / 1.25, there = radius * radius - away * away;
        if (there > 0) for (let k = 0; k < AROUND; k++) held[AROUND * i + k] = Math.max(held[AROUND * i + k]!, Math.sqrt(there) + 0.05 - skin.radius[AROUND * i + k]!);
      }
    }
    const { within, pokes } = this;
    if (within) {
      const up = within.up;
      // Whoever is in there is seen clearly: around it is only a thin wall.
      for (let i = 0; i < ALONG; i++) this.covers[i] = Math.max(this.covers[i]!, 0.80 * smooth(0.62, 0.45, Math.abs(i / (ALONG - 1) - within.s) * 1.6));
      for (let i = 0; i < ALONG; i++) {
        const away = (i / (ALONG - 1) - within.s) * skin.long / 1.15, there = within.radius ** 2 - away * away;
        if (there > 0) for (let k = 0; k < AROUND; k++) { const j = AROUND * i + k; held[j] = Math.max(held[j]!, Math.sqrt(there) + up * COS[k]! + 0.05 - skin.radius[j]!); }
      }
    }
    for (let n = pokes.length - 1; n >= 0; n--) {
      const poke = pokes[n]!, { out, there, gone } = FEEL.poke, high = out * poke.much * smooth(0, there, poke.age) * (1 - smooth(there, gone, poke.age));
      if (poke.age > gone) { pokes.splice(n, 1); continue; }
      for (let i = 0; i < ALONG; i++) {
        const away = ((i / (ALONG - 1) - poke.s) * skin.long) / 0.46;
        if (Math.abs(away) < 2.2) for (let k = 0; k < AROUND; k++) { const j = AROUND * i + k, off = Math.abs(k - poke.k) % AROUND, aside = Math.min(off, AROUND - off) / 1.9, much = high * Math.exp(-away * away - aside * aside); if (much > 0.02) held[j] = Math.max(held[j]!, much + 0.2 * Math.max(0, this.out[j]!)); }
      }
    }
    if (this.filled) {
      // Its skin lies close around what it has swallowed whole, wherever that is just now.
      const prey = this.filled, { from, part } = prey.drawn!, a = mix(from[0]!, FEEL.drawn.middle, part), b = mix(from[4 * (JOINTS - 1)]!, FEEL.drawn.middle, part), half = (0.5 * prey.skin.long * prey.width * part) / this.long, first = a - half, last = b + half;
      for (let i = 0; i < ALONG; i++) {
        const there = (i / (ALONG - 1) - first) / (last - first || 1);
        // Around it there is only a thin wall, so that one sees it until it has melted.
        this.covers[i] = Math.max(this.covers[i]!, 0.80 * smooth(-0.12, 0.08, there) * smooth(1.12, 0.92, there) * (1 - 0.9 * smooth(0.2, 0.9, prey.glow)));
        if (there < 0 || there > 1) continue;
        const u = there * (ALONG - 1), n = Math.min(ALONG - 2, Math.floor(u)), t = u - n;
        for (let k = 0; k < AROUND; k++) { const j = AROUND * i + k; held[j] = Math.max(held[j]!, (mix(prey.thick(n, k), prey.thick(n + 1, k), t) * prey.width * 1.04) / w + 0.03 - skin.radius[j]!); }
      }
    }
    if (over) {
      const { prey, part, start } = over, rim = prey.long * mix(start, -0.03, part), long = this.long, pw = prey.width;
      for (let i = 0; i < ALONG; i++) {
        const there = (rim + (i / (ALONG - 1)) * long) / prey.long;
        if (there > 1.02) break;
        this.covers[i]! += (smooth(1.0, 0.90, there) - this.covers[i]!) * 0.25;
        const u = clamp(there) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u)), t = u - a;
        for (let k = 0; k < AROUND; k++) held[AROUND * i + k] = (mix(prey.thick(a, k), prey.thick(a + 1, k), t) * pw * 1.05 + 0.045 * w) / w - skin.radius[AROUND * i + k]!;
      }
      // Its lip is an elastic ring: round and even, and always close around what it has reached.
      const u = clamp(rim / prey.long + 0.03) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u));
      let ring = 0;
      for (let k = 0; k < AROUND; k++) ring = Math.max(ring, mix(prey.thick(a, k), prey.thick(a + 1, k), u - a));
      const wide = Math.max(0.13, (ring * pw * 1.02) / w) - LIP, soon = 0.09;
      for (let j = 0; j < 4 * AROUND; j++) this.out[j]! += (wide - this.out[j]!) * soon, this.speed[j] = 0, held[j] = -9;
      // What it has reached of the other one is laid together, just before the rim gets there.
      // And nobody sees a face through the veil: where that has got to, the other one is only colour.
      for (let i = 0; i < ALONG; i++) prey.covers[i] = -Math.max(-prey.covers[i]!, smooth(rim - 0.24 * pw, rim - 0.06 * pw, (i / (ALONG - 1)) * prey.long));
      for (let i = 0; i < ALONG; i++) { const s = i / (ALONG - 1), want = (prey.skin.isFlat ? 0.72 : 0.80 * smooth(0.74, 0.86, s)) * smooth(rim - 0.35 * pw, rim + 0.05 * pw, s * prey.long); prey.folds[i]! += (want - prey.folds[i]!) * 0.22; }
    }
  }

  /** Half as wide the meal is that has just got to the belly, in its widths, or 0. Told once. */
  lands(): number {
    for (const meal of this.meals) if (!meal.isIn && meal.age > 0.55 * FEEL.meal.goes) return (meal.isIn = true), meal.radius;
    return 0;
  }
  lipX = 0; lipY = 0;
  /** Where the middle of a mouth that can open is, and the way straight into the belly from there, one long. */
  mouthAt(): readonly [x: number, y: number, inX: number, inY: number] {
    const { lipX, lipY } = this, [bx, by] = this.place(0.40), long = Math.hypot(bx - lipX, by - lipY) || 1;
    return [lipX, lipY, (bx - lipX) / long, (by - lipY) / long];
  }
  /** The ring of its lips just now: half as wide it is, and how far behind the nose it lies. */
  lips(): readonly [half: number, back: number] {
    const half = this.closes > 0 ? LIP * smooth(0, 1, this.closes) : this.over || this.skin.lips ? 0 : clamp(this.mouth.at, 0, 1.1) * Math.min(0.40, this.gape), e = Math.min(EDGES - 1.01, half * EDGES), i = Math.floor(e), { edges } = this.skin;
    return [half, edges[i]! + (edges[i + 1]! - edges[i]!) * (e - i)];
  }
  /** How much there is of its meals on their way in at a place from nose to tail, about 0 to 1. Its flesh makes room for that. */
  lump(s: number): number {
    let sum = 0;
    for (const { age, radius } of this.meals) { const { goes, from, to } = FEEL.meal, t = age / goes, away = ((s - mix(from, to, 1 - (1 - clamp(t)) ** 1.7)) * this.skin.long) / (0.10 + 0.7 * radius); sum = Math.max(sum, radius * 2 * Math.exp(-away * away) * (1 - smooth(0.9, 1.8, t))); }
    return sum;
  }

  /** How much thinner it is pressed there as it squirts, 0 to 1. */
  pressed(s: number): number {
    const { much, from, to, goes, wide, first } = FEEL.press, u = this.dashes;
    // The first squeeze is there at once and the hardest: that is what drives it.
    return this.dash ? (much * Math.max(this.dash, smooth(0, 0.035, u)) + first * smooth(0, 0.035, u) * smooth(0.24, 0.09, u)) * Math.exp(-(((s - mix(from, to, smooth(0, goes, this.dashes))) / wide) ** 2)) : 0;
  }

  /** How far out its skin is at a place of the grid, in its own widths. */
  private thick(i: number, k: number): number { const j = AROUND * i + k; return (this.skin.radius[j]! + this.out[j]!) * (1 - this.folds[i]! * Math.abs(COS[k]!)); }

  /** The skin makes room for what is inside, and lies down behind it. It does not swing: that is for the flesh. */
  private skins(dt: number): void {
    const { out, speed, held, clock, over, within } = this;
    if (this.bursts >= 0) { for (let j = 0; j < out.length; j++) (out[j]! += speed[j]! * dt), (speed[j]! *= Math.exp(-2 * dt)); return; }
    const full = FEEL.strain.swells * this.strain ** 1.5, isTight = !!over || !!within || !!this.filled, one = this.cell, { ball } = this.skin;
    for (let j = 0; j < out.length; j++) {
      const least = held[j]!, to = Math.max(full + (ball ? this.puff.at * ball.out[Math.floor(j / AROUND)]! : 0), least);
      if (ball && !isTight && this.puff.at > 0.01) { out[j]! += (to - out[j]!) * (1 - Math.exp(-dt / 0.03)), (speed[j] = 0); continue; }
      if (isTight && out[j]! < least) { const soon = out[j]! + (least - out[j]!) * 0.14; (speed[j] = 0), (out[j] = Math.min(3, soon)); continue; }
      one.at = out[j]!, one.speed = speed[j]!, follow(one, to, (to > out[j]! ? FEEL.room.out : FEEL.room.back) * clock, dt), (out[j] = Math.min(3, one.at)), (speed[j] = one.speed);
    }
  }
  private readonly cell: Swing = { at: 0, speed: 0 };
  /** Colour runs through it until it is everywhere. */
  private flows(dt: number): void {
    const { dye } = this, much = Math.min(0.24, 26 * dt * this.slow);
    for (let k = 0; k < 3; k++) for (let i = 1, before = dye[k]!; i < ALONG; i++) { const a = 3 * i + k, now = dye[a]!, after = dye[Math.min(3 * ALONG - 3 + k, a + 3)]!; dye[a] = now + much * (before + after - 2 * now), (before = now); if (i === 1) dye[k]! += much * (dye[a]! - dye[k]!); }
    const back = 1 - Math.exp(-0.9 * dt);
    for (let i = 0; i < 3 * ALONG; i++) dye[i]! += (this.own[i % 3]! - dye[i]!) * back;
    for (const poke of this.pokes) poke.age += dt;
    if (this.bursts >= 0) this.bursts = Math.min(1, this.bursts + dt / 0.42);
    for (const meal of this.meals) meal.age += dt * this.slow;
  }

  /** Writes all that the shader has to know into its rows of the texture, four numbers for each station. */
  write(to: Float32Array, row: number, fromX: number, fromY: number, off: Float32Array): void {
    const { out, dye, beat, fins, mouth } = this, wide = 4 * ALONG, first = row * BODY_ROWS * wide, w = this.width, slim = 1 / Math.sqrt(1 + (this.over ? 0 : this.settles ? this.stretch.at * smooth(0, 1, this.settles.age / FEEL.drawn.settles) : this.stretch.at)), deep = FEEL.beat.deep * mix(0.5, 1, clamp(0.25 * Math.hypot(this.runs[0].speed, this.runs[1].speed) / w));
    const { drawn } = this, tucked = drawn ? FEEL.drawn.tucks * smooth(0, FEEL.drawn.within, drawn.age) * (1 - drawn.part) : 0;
    // With its mouth open it turns a little to whoever looks, or one would see only the edge of it, and leans to where it goes.
    const faces = Math.max(0, mouth.at) * (0.35 + this.gape);
    for (let i = 0; i < ALONG; i++) {
      const s = i / (ALONG - 1), a = first + 4 * i, [x, y, z] = this.place(s), { ox, oy, oz, ax, ay, az } = this.frame(s), front = Math.max(0, 1 - s / 0.30) ** 2, lean = 0.42 * w * this.leans.at * front;
      to[a] = x + ox * lean - fromX, to[a + 1] = y + oy * lean - fromY, to[a + 2] = z + oz * lean + (this.over ? 0.34 : 0.05) * w * faces * front, to[a + 3] = w * mix(1, slim, smooth(0, 0.2, s)) * (1 - tucked * smooth(0.42, 0.22, s));
      // The tail also beats to its sides, which one sees as it gets shorter and longer.
      const beats = w * deep * 0.45 * s * s * s * Math.sin(beat - 5.0 * s + 1.2);
      to[a]! += beats * (ay * oz - az * oy), to[a + 1]! += beats * (az * ox - ax * oz), to[a + 2]! += beats * (ax * oy - ay * ox);
      to[a + wide] = ox, to[a + wide + 1] = oy, to[a + wide + 2] = oz, to[a + wide + 3] = this.folds[i]!;
      to[a + 2 * wide] = dye[3 * i]!, to[a + 2 * wide + 1] = dye[3 * i + 1]!, to[a + 2 * wide + 2] = dye[3 * i + 2]!, to[a + 2 * wide + 3] = this.covers[i]!;
      // What the flesh does beside that: all of the station, and each place around it beside that.
      const o = 4 * (ALONG * (AROUND + 1) * row + i), dx = off[o]!, dy = off[o + 1]!, dz = off[o + 2]!;
      to[a]! += dx, to[a + 1]! += dy, to[a + 2]! += dz;
      for (let k = 0; k < AROUND; k++) { const b = a + (4 + k) * wide, p = o + 4 * ALONG * (k + 1), per = 1 / Math.max(0.11, this.skin.radius[AROUND * i + k]!); to[b] = out[AROUND * i + k]!, to[b + 1] = (off[p]! - dx) * per, to[b + 2] = (off[p + 1]! - dy) * per, to[b + 3] = (off[p + 2]! - dz) * per; }
    }
    const a = first + 3 * wide;
    to[a] = mouth.at, to[a + 1] = this.skin.long, to[a + 2] = fins[0]!.at, to[a + 3] = fins[1]!.at, to[a + 4] = fins[2]!.at, to[a + 5] = this.skin.nose, to[a + 6] = this.over ? 1 : 0, to[a + 7] = this.gape, to[a + 8] = this.time % 1000, to[a + 9] = this.flat.at, to[a + 10] = this.strain, to[a + 11] = Math.max(0, this.bursts), to[a + 12] = this.face, to[a + 13] = this.slides, to[a + 14] = Math.cos(this.rounds[0]!) < 0 ? -1 : 1, to[a + 15] = this.skin.edge;
    // How far its skin is out where the two eyes sit on the forehead.
    for (const [n, back] of [0, 0.28].entries()) { const i = Math.min(ALONG - 1, Math.round(((this.slides + back) / this.skin.long) * (ALONG - 1))); to[a + 18 + n] = this.skin.radius[AROUND * i + 2]!; }
    to[a + 16] = this.tucks, to[a + 17] = this.glow, to[a + 20] = this.lags[0].at * w, to[a + 21] = this.lags[1].at * w, [to[a + 22], to[a + 23]] = this.lips();
    const { open, gape, pout, beam, cheeks, lookX, lookY, wide: stares, shut, happy, bulges } = this.looks;
    to[a + 24] = open, to[a + 25] = Math.min(gape, this.narrow * (1 + 0.55 * this.passes)), to[a + 26] = beam, to[a + 27] = cheeks, to[a + 28] = lookX, to[a + 29] = lookY, to[a + 30] = stares, to[a + 31] = Math.cos(this.rounds[0]!), to[a + 32] = shut, to[a + 33] = happy, to[a + 34] = pout, to[a + 35] = this.dash;
    to.set(bulges, a + 40), to[a + 44] = this.puff.at, to[a + 45] = this.narrow === 1 ? 1 : clamp(this.narrow / 0.22, 0.3, 0.99);
    // Its lips are where its flesh has the skin there.
    const { lips, nose, long, radius, ball } = this.skin;
    if (!lips) return;
    const s = (nose - lips[0]) / long, [x, y, z] = this.place(s), { ox, oy, oz } = this.frame(s), i = Math.round(s * (ALONG - 1)), below = 4 * (ALONG * ((AROUND + 1) * row + 1 + AROUND / 2) + i), here = 4 * (ALONG * (AROUND + 1) * row + i), part = clamp(-lips[1] / Math.max(0.11, radius[AROUND * i + AROUND / 2]!));
    const [dx, dy, dz] = [0, 1, 2].map((k) => mix(off[here + k]!, off[below + k]!, part)) as [number, number, number];
    this.lipX = x + w * lips[1] * ox + dx, this.lipY = y + w * lips[1] * oy + dy;
    to[a + 36] = this.lipX - fromX, to[a + 37] = this.lipY - fromY, to[a + 38] = z + w * lips[1] * oz + dz, to[a + 39] = w;
    // A ball bulges out before its own lips where they look (mouth.glsl), and there they have to be.
    if (ball) {
      const [mx, my, mz] = this.place(ball.middle), [hx, hy] = this.place(0), [bx, by] = this.place(3 / (ALONG - 1)), up = this.frame(1 / (ALONG - 1)), ahead = Math.hypot(hx - bx, hy - by) || 1, far = w * mix(ball.small, ball.large, this.puff.at), low = Math.max(0.16, (-0.9 * lips[1]) / ball.small - 0.2);
      const tx = (0.90 * (hx - bx)) / ahead - low * up.ox, ty = (0.90 * (hy - by)) / ahead - low * up.oy, tz = 0.44 - low * up.oz, size = far / Math.hypot(tx, ty, tz);
      this.lipX = mx + tx * size, this.lipY = my + ty * size, to[a + 36] = this.lipX - fromX, to[a + 37] = this.lipY - fromY, to[a + 38] = mz + tz * size;
    }
  }
}
const COS = Float32Array.from({ length: AROUND }, (_, k) => Math.cos((2 * Math.PI * k) / AROUND));
