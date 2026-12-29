export type Point = readonly [x: number, y: number, z: number];
export type Dye = readonly [red: number, green: number, blue: number];

/** What a place of a skin is made of. */
export interface Paint {
  /** As bytes. Without it the skin has the dye that each one of its kind is given. */
  readonly dye?: Dye;
  /** How much of the dye that is given comes instead of it all the same, 0 to 1. */
  readonly share?: number;
  /** How much it is pudding and not clear jelly, and how much sugar lies on it, 0 to 1. A fin has there how far out it is. */
  readonly milk?: number;
  readonly sugar?: number;
}

/** As what a skin hangs loose, see `Petal`, and how much at each place along it, 0 to 1. Where it is 0 it is the body itself. */
export interface Loosely { readonly as: 0 | 1 | 2; readonly much: (along: number) => number }
/** Where a skin is, by how far along it and how far round. */
export type Surface = (along: number, angle: number) => Point;
export interface Petal {
  readonly way: number; readonly long: number; readonly spread: number;
  /** Half as wide as its foot, how far its tip leans to the eye, how deep it is cut in the middle, and how it bends. */
  readonly foot?: number; readonly out?: number; readonly notch?: number; readonly curl?: number; readonly wave?: number;
  /** So many soft tongues its rim runs out in, and how much higher or lower it is at its end than where it begins. */
  readonly tongues?: number; /** Its sides come out of its foot as softly as its middle. */ readonly isLeaf?: boolean; readonly lean?: number;
  readonly rays?: number; /** The more, the squarer. */ readonly full?: number; readonly paint?: Paint | ((along: number, out: number) => Paint); /** Its dye at the rim, if that is another one than at the foot. */ readonly rim?: Dye; readonly rows?: number; readonly steps?: number;
  /** As what it hangs loose: 0 the tail, 1 a fin above or below, 2 one at its side. */ readonly hangs?: 0 | 1 | 2;
}
export interface Leaf {
  readonly way: number; readonly long: number; /** Half as wide as it is. */ readonly wide: number; readonly out?: number; readonly curl?: number;
  /** How thick it is, as a part of its width. */ readonly thick?: number; readonly paint?: Paint; readonly hangs?: 0 | 1 | 2;
}

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** What stands upright on a triangle. */
export function across(p: Point, q: Point, s: Point): Point {
  const u = sub(q, p), v = sub(s, p);
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

/** What the shader tells apart: a round body, a string on it such as a mouth, a thin fin (1 at its rim to 2), an eye, a light, a facet of rock candy, the lips of a mouth that can open, and what one sees in there. */
export const LAMP = 3.3;
const BODY = 0, STRING = 0.3, FIN = 1, EYE = 3, FACET = 4, LIPS = 5, INSIDE = 6;

/**
 * The shape of a creature as it lies straight: its nose at x = 1, the end of its tail at x = -1, y up, z to whoever looks. What is
 * put in later is drawn over what was put in before, since nothing here has a depth.
 */
export class Form {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly colour: number[] = [];
  readonly place: number[] = [];
  /** How far out it is on something that hangs loose, and what that is, as `Shape.loose` says. */
  readonly loose: number[] = [];
  readonly index: number[] = [];
  /** Where in `index` the skin of the body itself is, from its nose to its tail. */
  body: readonly [from: number, to: number] = [0, 0];
  /** Where the middle of its mouth is, and how thick its lips are when that is open. */
  lips: readonly [x: number, y: number, thick: number] | null = null;
  /** Where in `index` each eye begins. */
  readonly eyes: number[] = [];

  /** What was put in and is not worked out yet: some thousands of points take longer than a picture may wait. */
  private readonly work: Generator<void>[] = [];
  /** Some work of its own, which comes after all that was put in before. */
  later(work: Generator<void>): this { this.work.push(work); return this; }
  /** Works out a little more of it, a ring of a skin or so. True when all is there. */
  goes(): boolean {
    while (this.work[0]?.next().done) this.work.shift();
    return !this.work.length;
  }
  /** Changes what `put` has put in, once that is worked out: `change` is told the number of the first point of that. Whoever changes points goes this way, since nothing is there before. */
  changed(put: (form: this) => void, change: (from: number) => void): this {
    let from = 0;
    this.later((function* (form: Form): Generator<void> { from = form.position.length / 3; })(this)), put(this);
    return this.later((function* (): Generator<void> { change(from); })());
  }
  /** All that `put` puts in hangs only so much as loosely as it would, and at least so much. */
  eased(by: number, least: number, put: (form: this) => void): this { return this.changed(put, (from) => { for (let i = 2 * from; i < this.loose.length; i += 2) this.loose[i] = Math.max(least, by * this.loose[i]!); }); }

  private point([x, y, z]: Point, [a, b, c]: Point, { dye, share = 0, milk = 0, sugar = 0 }: Paint, deep: number, what: number, out = 0, which = 0): void {
    this.position.push(x, y, z), this.normal.push(a, b, c);
    dye ? this.colour.push(dye[0], dye[1], dye[2], Math.round(255 * share)) : this.colour.push(255, 255, 255, 255), this.place.push(deep, what, milk, sugar), this.loose.push(out, which);
  }

  /**
   * A closed skin of rings from the nose to the tail. `at` is asked with how far along it is, 0 to 1, and how far round, as an
   * angle from the top; `deep` is half of how thick it is in its middle, for the light that goes through it. The rings lie closer
   * towards both ends, so that these are round. A ring at an end may be a point or a flat edge, and in a loop the last one is the first one. What `hangs` loose is no part of the body itself: see `Petal`.
   * `Loosely` it is body in one place and hangs more and more in another, without a seam.
   */
  skin(rows: number, round: number, at: Surface, deep: (along: number) => number, paint: (along: number, angle: number) => Paint = () => ({}), hangs?: 0 | 1 | 2 | Loosely, isLoop = false): this { return this.later(this.skins(rows, round, at, deep, paint, hangs, isLoop)); }
  private *skins(rows: number, round: number, at: Surface, deep: (along: number) => number, paint: (along: number, angle: number) => Paint = () => ({}), hangs?: 0 | 1 | 2 | Loosely, isLoop = false): Generator<void> {
    const first = this.position.length / 3, wide = round + 1, all = (rows + 1) * wide, places: Point[] = [], alongAt = (r: number): number => (isLoop ? r / rows : 0.5 - 0.5 * Math.cos((Math.PI * r) / rows)), angleAt = (i: number): number => (2 * Math.PI * (i % round)) / round;
    for (let r = 0; r <= rows; r++) { for (let i = 0; i <= round; i++) places.push(at(alongAt(r), angleAt(i))); yield; }
    const isPoint = (r: number): boolean => { const [x, y, z] = places[r * wide]!; return places.slice(r * wide, (r + 1) * wide).every(([a, b, c]) => Math.hypot(a - x, b - y, c - z) < 1e-6); }, starts = isPoint(0), ends = isPoint(rows);
    /** Places that share a normal: the two ends of a ring, a whole ring that is a point, and both sides of a flat edge. */
    const alike = (k: number): number[] => {
      const r = Math.floor(k / wide), i = (k % wide) % round, isEnd = r === 0 || r === rows;
      if (isEnd && isLoop) return [i, rows * wide + i];
      if (isEnd && (r ? ends : starts)) return Array.from({ length: round }, (_, j) => r * wide + j);
      return isEnd ? [r * wide + i, r * wide + ((round - i) % round)] : [r * wide + i];
    };
    const sum = new Float64Array(3 * all), corners: number[] = [];
    for (let r = 0; r < rows; r++) for (let i = 0; i < round; i++) {
      const a = r * wide + i, b = a + wide;
      if (r > 0 || !starts) corners.push(a, b, a + 1);
      if (r + 1 < rows || !ends) corners.push(a + 1, b, b + 1);
    }
    let room = 0;
    for (let i = 0; i < corners.length; i += 3) {
      const [p, q, s] = [places[corners[i]!]!, places[corners[i + 1]!]!, places[corners[i + 2]!]!], n = across(p, q, s);
      room += p[0] * (q[1] * s[2] - q[2] * s[1]) + p[1] * (q[2] * s[0] - q[0] * s[2]) + p[2] * (q[0] * s[1] - q[1] * s[0]);
      for (let k = i; k < i + 3; k++) { const c = corners[k]!, home = c - (c % wide) + ((c % wide) % round); for (let d = 0; d < 3; d++) sum[3 * home + d]! += n[d]!; }
      if (i % 600 === 0) yield;
    }
    // Whichever way it was wound, its outside is outside.
    const out = Math.sign(room) || 1;
    for (let k = 0; k < all; k++) {
      const n = [0, 0, 0], along = alongAt(Math.floor(k / wide));
      for (const j of alike(k)) for (let d = 0; d < 3; d++) n[d]! += sum[3 * j + d]!;
      const long = (Math.hypot(...n) || 1) * out;
      this.point(places[k]!, [n[0]! / long, n[1]! / long, n[2]! / long], paint(along, angleAt(k % wide)), deep(along), BODY, hangs === undefined ? 0 : typeof hangs === "object" ? hangs.much(along) : Math.max(along, 0.01), typeof hangs === "object" ? hangs.as : hangs);
      if (k % wide === 0) yield;
    }
    const from = this.index.length;
    for (const corner of corners) this.index.push(first + corner);
    if ((hangs === undefined || typeof hangs === "object") && corners.length > this.body[1] - this.body[0]) this.body = [from, this.index.length];
  }

  /** A flipper, a leg or a fluke: a leaf of jelly, thick at its root and bent like a sickle. */
  leaf([x, y, z]: Point, { way, long, wide, out = 0, curl = 0, thick = 0.30, paint = {}, hangs = 2 }: Leaf): this {
    return this.skin(26, 20, (u, a) => {
      const turned = way + curl * u, half = wide * capped(u, 0.42, 0.62), along = long * u;
      return [x + along * Math.cos(turned) - half * Math.cos(a) * Math.sin(turned), y + along * Math.sin(turned) + half * Math.cos(a) * Math.cos(turned), z + out * u + thick * half * Math.sin(a)];
    }, () => 0.10, () => paint, hangs);
  }

  /** A round ball, drawn out along its axes. */
  ball([x, y, z]: Point, [a, b, c]: Point, paint: Paint = {}, rows = 14, round = 20): this { return this.later(this.balls([x, y, z], [a, b, c], paint, rows, round)); }
  private balls([x, y, z]: Point, [a, b, c]: Point, paint: Paint, rows: number, round: number): Generator<void> {
    const r = (u: number): number => 2 * Math.sqrt(Math.max(0, u * (1 - u)));
    return this.skins(rows, round, (u, w) => [x + a * (1 - 2 * u), y + b * r(u) * Math.cos(w), z + c * r(u) * Math.sin(w)], (u) => c * r(u), () => paint);
  }

  /** A string along a line, thinner towards both ends. One that `hangs` loose is no part of the body itself: see `Petal`. */
  string(at: (along: number) => Point, size: number, paint: Paint = {}, rows = 16, hangs?: 0 | 1 | 2): this { return this.later(this.strings(at, size, paint, rows, hangs)); }
  private *strings(at: (along: number) => Point, size: number, paint: Paint, rows: number, hangs?: 0 | 1 | 2): Generator<void> {
    const all = sub(at(1), at(0)).map(Math.abs), least = all.indexOf(Math.min(...all)), aside: Point = [Number(least === 0), Number(least === 1), Number(least === 2)], unit = (p: Point): Point => { const long = Math.hypot(...p) || 1; return [p[0] / long, p[1] / long, p[2] / long]; };
    const from = this.place.length;
    yield* this.skins(rows, 8, (u, w) => {
      const p = at(u), way = sub(at(Math.min(1, u + 0.01)), at(Math.max(0, u - 0.01))), x = unit(across([0, 0, 0], way, aside)), y = unit(across([0, 0, 0], way, x)), r = size * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 4)), c = r * Math.cos(w), s = r * Math.sin(w);
      return [p[0] + c * x[0] + s * y[0], p[1] + c * x[1] + s * y[1], p[2] + c * x[2] + s * y[2]];
    }, () => size, () => paint, hangs);
    for (let i = from + 1; i < this.place.length; i += 4) this.place[i] = STRING;
  }

  /** A thin fin like a petal: from its foot it spreads around `way`, an angle, and its rim is round. Rays of light run outwards in it. */
  petal(foot: Point, { way, long, spread, foot: wide = 0.03, out = 0, notch = 0, curl = 0, wave = 0.03, rays = 5, full = 2.4, paint = {}, rows = 20, steps = 8, hangs = 1, tongues = 0, lean = 0, isLeaf = false, rim }: Petal): this {
    return this.veil((s, t) => {
      const k = 2 * s - 1, reach = long * Math.max(1e-3, 1 - Math.abs(k) ** full) ** 0.5 * (1 - notch * Math.exp(-((k / 0.42) ** 2))) * (1 + lean * k) * (tongues ? 0.80 + 0.20 * Math.abs(Math.cos(Math.PI * tongues * s)) ** 0.7 : 1), turned = way + 0.5 * spread * k + curl * t;
      return [foot[0] - Math.sin(way) * wide * k + Math.cos(turned) * reach * t, foot[1] + Math.cos(way) * wide * k + Math.sin(turned) * reach * t, foot[2] + out * t + wave * t * Math.sin(4.2 * k + 2.6 * t)];
    }, { rays, full, paint: rim && typeof paint !== "function" && paint.dye ? (_, t) => ({ ...paint, dye: paint.dye!.map((v, i) => Math.round(v + (rim[i]! - v) * t ** 2.4)) as unknown as Dye }) : paint, rows, steps, hangs, isLeaf });
  }

  /** The same thin skin of light over any place: `at` is asked with how far it is along its foot and how far out, both 0 to 1. */
  veil(at: (along: number, out: number) => Point, how: Pick<Petal, "rays" | "full" | "paint" | "rows" | "steps" | "hangs" | "isLeaf"> = {}): this { return this.later(this.veils(at, how)); }
  private *veils(at: (along: number, out: number) => Point, { rays = 5, full = 2.4, paint = {}, rows = 20, steps = 8, hangs = 1, isLeaf = false }: Pick<Petal, "rays" | "full" | "paint" | "rows" | "steps" | "hangs" | "isLeaf">): Generator<void> {
    const first = this.position.length / 3, e = 1e-3;
    for (let r = 0; r <= rows; r++) for (let i = 0; i <= steps; i++) {
      const s = 0.5 - 0.5 * Math.cos((Math.PI * r) / rows), t = i / steps, n = across([0, 0, 0], sub(at(Math.min(1, s + e), t), at(Math.max(0, s - e), t)), sub(at(s, Math.min(1, t + e)), at(s, Math.max(0, t - e)))), size = Math.hypot(...n) || 1;
      this.point(at(s, t), [n[0] / size, n[1] / size, n[2] / size], { ...(typeof paint === "function" ? paint(s, t) : paint), sugar: isLeaf ? t * Math.max(0, 1 - Math.abs(2 * s - 1) ** full) ** 0.5 : t }, rays * s, FIN + Math.min(1 - t, 0.5 * Math.max(0, 1 - Math.abs(2 * s - 1) ** full) ** 0.5), Math.max(t, 0.01), hangs);
      if (r < rows && i < steps) { const k = first + r * (steps + 1) + i, below = k + steps + 1; this.index.push(k, below, k + 1, k + 1, below, below + 1); }
      if (i === steps) yield;
    }
  }

  /**
   * A mouth on the round front of a skin that can open (src/body/mouth.glsl). Shut it is a line, `thin`, `low` below the nose and as `wide` to each side, all as
   * angles seen from the middle of that front, and its ends go `up`. The front goes until `cap` along the skin. Open its lips are a ring, `thick`, whose middle
   * lies `along` that skin, and `rises` so much nearer to the nose, 0 to 1. The middle of that front is as high as `axis`: some carry their head up. If it `fits`, the line lies on the
   * skin as that really is and not on a ball.
   */
  mouth(at: Surface, { cap, wide, low, up, along, rises, thin, thick, dye, axis = 0, fits = false }: { readonly fits?: boolean; readonly axis?: number; readonly cap: number; readonly wide: number; readonly low: number; readonly up: number; readonly along: number; readonly rises: number; readonly thin: number; readonly thick: number; readonly dye: Dye }): this { return this.later(this.mouths(at, { cap, wide, low, up, along, rises, thin, thick, dye, axis, fits })); }
  private *mouths(at: Surface, { cap, wide, low, up, along, rises, thin, thick, dye, axis, fits }: { readonly fits: boolean; readonly axis: number; readonly cap: number; readonly wide: number; readonly low: number; readonly up: number; readonly along: number; readonly rises: number; readonly thin: number; readonly thick: number; readonly dye: Dye }): Generator<void> {
    const ROUND = 44, TUBE = 12, DEEP = 4, [x, y] = at(along, Math.PI), [middle, below] = at(cap, Math.PI), [, , aside] = at(cap, Math.PI / 2), size = [1 - middle, axis - below, aside] as const;
    this.lips = [x, axis + (1 - rises) * (y - axis), thick];
    /** On the front, which is an ellipsoid as well as one can see: a place, what stands upright on it, and the way up along it. */
    const line = (k: number): readonly [at: Point, out: Point, up: Point] => {
      const turn = wide * k, high = up * k * k - low, way = [Math.cos(high) * Math.cos(turn), Math.sin(high), -Math.cos(high) * Math.sin(turn)] as const, far = 1 / Math.hypot(...way.map((v, i) => v / size[i]!)), p = way.map((v) => v * far), n = p.map((v, i) => v / size[i]! ** 2), long = Math.hypot(...n), [a, b, c] = n.map((v) => v / long) as [number, number, number], flat = Math.hypot(a, c);
      if (!fits) return [[middle + p[0]!, axis + p[1]!, p[2]!], [a, b, c], [(-a * b) / flat, flat, (-c * b) / flat]];
      // Where the real skin is in that direction.
      const side = Math.hypot(way[1], way[2]), wanted = Math.atan2(way[2], way[1]);
      let u = along, turn_ = wanted;
      for (let n = 0; n < 8; n++) {
        let near = 0, far_ = 0.6;
        for (let i = 0; i < 24; i++) { u = 0.5 * (near + far_); const [px, py, pz] = at(u, turn_); (px - middle) * side > Math.hypot(py - axis, pz) * way[0] ? (near = u) : (far_ = u); }
        const [, py, pz] = at(u, turn_); turn_ += Math.atan2(Math.sin(wanted - Math.atan2(pz, py - axis)), Math.cos(wanted - Math.atan2(pz, py - axis)));
      }
      const e = 0.002, q = at(u, turn_), out = across([0, 0, 0], sub(at(u + e, turn_), at(Math.max(0, u - e), turn_)), sub(at(u, turn_ + 0.02), at(u, turn_ - 0.02))), size_ = (Math.hypot(...out) || 1) * (out[0] * way[0] + out[1] * way[1] + out[2] * way[2] < 0 ? -1 : 1), [nx, ny, nz] = out.map((v) => v / size_) as [number, number, number], level = Math.hypot(nx, nz) || 1;
      return [q, [nx, ny, nz], [(-nx * ny) / level, level, (-nz * ny) / level]];
    };
    const form = this, grid = function* (rows: number, what: number, place: (turn: number, r: number) => readonly [Point, Point]): Generator<void> {
      const first = form.position.length / 3;
      for (let i = 0; i <= ROUND; i++) { for (let r = 0; r <= rows; r++) { const [p, n] = place((2 * Math.PI * i) / ROUND, r / rows); form.point(p, n, { dye, milk: middle, sugar: fits ? -aside / (1 - middle) : 0 }, r / rows, what, i / ROUND, 4); } yield; }
      for (let i = 0; i < ROUND; i++) for (let r = 0; r < rows; r++) { const k = first + i * (rows + 1) + r, next = k + rows + 1; form.index.push(k, next, k + 1, k + 1, next, next + 1); }
    };
    yield* grid(DEEP, INSIDE, (turn, r) => { const [p, n] = line(r * Math.cos(turn)); return [p, n]; });
    yield* grid(TUBE, LIPS, (turn, r) => {
      const k = Math.cos(turn), [p, n, b] = line(k), side = Math.sin(turn) < -1e-6 ? -1 : 1, size = thin * Math.sqrt(Math.max(0, 1 - Math.abs(k) ** 3)), c = side * size * Math.cos(2 * Math.PI * r), s = size * Math.sin(2 * Math.PI * r);
      // It hardly stands out of the skin, or it would stick out where that turns away.
      const way: Point = [b[0] * side * Math.cos(2 * Math.PI * r) + n[0] * Math.sin(2 * Math.PI * r), b[1] * side * Math.cos(2 * Math.PI * r) + n[1] * Math.sin(2 * Math.PI * r), b[2] * side * Math.cos(2 * Math.PI * r) + n[2] * Math.sin(2 * Math.PI * r)];
      return [[p[0] + c * b[0] + 0.3 * s * n[0], p[1] + c * b[1] + 0.3 * s * n[1], p[2] + c * b[2] + 0.3 * s * n[2]], way];
    });
  }

  /** A light under the skin. It is loose as an eye is, so it stays round. In a row light runs along from one to the next, `turn` is its place in that, above 0 to 1. Below 0 to -1 the row fills with light as it winds up, from the smallest to the largest. 2: a bulb, which is bright by itself. */
  lamp(at: Point, size: number, dye: Dye, turn = 0): this { return this.later(this.lamps(at, size, dye, turn)); }
  private *lamps(at: Point, size: number, dye: Dye, turn: number): Generator<void> {
    const from = this.place.length;
    yield* this.beads(at, size, dye, 8, 12);
    for (let i = from; i < this.place.length; i += 4) this.place[i + 1] = LAMP, this.place[i + 3] = turn;
  }

  private *beads(at: Point, size: number, dye: Dye, rows: number, round: number): Generator<void> {
    const from = this.loose.length;
    yield* this.balls(at, [size, size, size], { dye }, rows, round);
    for (let i = from; i < this.loose.length; i += 2) this.loose[i] = size, this.loose[i + 1] = 3;
  }

  /** A small glossy bead, or a white one with a dark bead in it. A heavy `lid` that lies slanting over it, 0 to 1, makes it mean. */
  eye(at: Point, size: number, { isWhite = false, lid = 0 } = {}): this { return this.later(this.looks(at, size, isWhite, lid)); }
  private *looks(at: Point, size: number, isWhite: boolean, lid: number): Generator<void> {
    const from = this.place.length;
    this.eyes.push(this.index.length);
    yield* this.beads(at, size, isWhite ? [255, 255, 255] : [20, 10, 14], 16, 24);
    for (let i = from + 1; i < this.place.length; i += 4) this.place[i] = EYE, this.place[i + 1] = lid;
  }

  /** A flat facet with these corners, brighter along its edges. */
  facet(corners: readonly Point[], paint: Paint): this { return this.later(this.facets(corners, paint)); }
  private *facets(corners: readonly Point[], paint: Paint): Generator<void> {
    const first = this.position.length / 3, n = corners.length, middle = [0, 1, 2].map((d) => corners.reduce((sum, p) => sum + p[d]!, 0) / n) as unknown as Point;
    const [a, b] = [corners[0]!, corners[1]!], u = [a[0] - middle[0], a[1] - middle[1], a[2] - middle[2]] as const, v = [b[0] - middle[0], b[1] - middle[1], b[2] - middle[2]] as const;
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, long = (Math.hypot(...m) || 1) * (m[2] < 0 ? -1 : 1), normal: Point = [m[0] / long, m[1] / long, m[2] / long];
    this.point(middle, normal, paint, 1, FACET);
    for (const corner of corners) this.point(corner, normal, paint, 0, FACET);
    for (let i = 0; i < n; i++) this.index.push(first, first + 1 + i, first + 1 + ((i + 1) % n));
  }
}

/** A smooth line through some values that lie evenly between 0 and 1. */
export function through(...values: number[]): (t: number) => number {
  const last = values.length - 1;
  return (t) => {
    const at = Math.max(0, Math.min(0.99999, t)) * last, i = Math.floor(at), u = at - i, b = values[i]!, c = values[i + 1]!, a = values[i - 1] ?? 2 * b - c, d = values[i + 2] ?? 2 * c - b;
    return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
  };
}
export const smooth = (from: number, to: number, x: number): number => ((t) => t * t * (3 - 2 * t))(Math.max(0, Math.min(1, (x - from) / (to - from))));
export const hill = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2));
/** Rounds the ends of a body: 0 at both ends, 1 further in than `front` and `back`. */
export const capped = (u: number, front: number, back = 0): number => Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - u / front) ** 2)) * (back ? Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (1 - u) / back) ** 2)) : 1);
/** A mouth: a line across the front of a skin, whose ends go up its sides. */
export const smile = (at: Surface, along: number, wide: number, up: number) => (t: number): Point => { const k = 2 * t - 1; return at(along + up * k * k, Math.PI + wide * k); };
export const mixed = (a: Dye, b: Dye, part: number): Dye => [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part, a[2] + (b[2] - a[2]) * part];
