import type { Colour, Creature, Current, GameEvent, Spring, Truth, Water } from "../contract.ts";
import { parts } from "../rules/parts.ts";
import { clamp, dice, ease, noseX, noseY } from "../core.ts";
import { closing, SIDES } from "../rules/boost.ts";
import type { Juice } from "./juice.ts";
import { groundAt } from "../seas/ground.ts";
import { createWeeds } from "./weed.ts";

/** The ribbons of a dash: points along each, seconds that they last, and how wide they are, in your widths. */
export const RIBBON = { joints: 24, lasts: 0.46, wide: 0.105 } as const;
/** Plum, dark cherry and ember. */
const CHERRY: readonly Colour[] = [[0.20, 0.03, 0.17], [0.22, 0.025, 0.10], [0.95, 0.42, 0.14]];
const FOAM: Colour = [0.86, 0.97, 1.0], SAND: Colour = [1.0, 0.90, 0.72], SPECK: Colour = [0.95, 1.0, 0.92];
/** Drops of juice that fly about when somebody bursts. */
const DROPS = 1000;
/** So many clouds of juice, drops of it and bubbles there may be at once. */
export const MOST = { clouds: 260, drops: 110, spray: 300, bubbles: 240, grains: 170, rings: 26 } as const;
/** Numbers of each: where, how fast, how large, how old, how long it lives, its colour, and one of its own. */
const X = 0, Y = 1, VX = 2, VY = 3, SIZE = 4, AGE = 5, LIFE = 6, RED = 7, OWN = 10;
export const EACH = 11;

export interface Floats { readonly data: Float32Array; count: number }
export interface Clouds extends Water {
  /** What flies about when somebody bursts. It is fetched while one plays: nobody bursts in the first seconds. */
  readonly juice: Juice | null;
  /** What is drawn, `EACH` numbers for one. */
  readonly clouds: Floats;
  readonly drops: Floats;
  /** Water in the air: it falls, and is gone where it gets back in. */
  readonly spray: Floats;
  readonly bubbles: Floats;
  /** Sand and specks that show how the water moves, and the ripples behind whoever swims. */
  readonly grains: Floats;
  readonly rings: Floats;
  /** Two clear ribbons behind whoever dashes: `RIBBON.joints` points of each, in the sea, with the way to their edge. */
  readonly ribbons: { readonly path: Float32Array; readonly much: number };
}

/** Juice that billows, drops of it, bubbles, and how the water moves around all that swims. */
export function createWater(): Clouds {
  const random = dice(97), of = (most: number): Floats => ({ data: new Float32Array(EACH * most), count: 0 }), clouds = of(MOST.clouds), drops = of(MOST.drops), spray = of(MOST.spray), bubbles = of(MOST.bubbles), grains = of(MOST.grains), rings = of(MOST.rings);
  /** Water that was pushed away from somewhere, and somebody that drags it along. */
  const pushes: { x: number; y: number; strong: number; wide: number; age: number }[] = [], swimmers: { x: number; y: number; vx: number; vy: number; width: number }[] = [];
  let juice: Juice | null = null, rehearsing: Juice | null = null;
  /** Rings that run over the surface from where somebody went through it, and what stands out of it (`Water.waves`). */
  const rippled: { x: number; strong: number; size: number; age: number }[] = [], waves = new Float32Array(24);
  let currents: readonly Current[] = [];
  const carries: [number, number] = [0, 0];
  let springs: readonly Spring[] = [], tall = 1e9, tint: Colour = FOAM;
  /** Where you were while you dashed, the last first: your middle, and the way aside from there to your fins. */
  const passed: { x: number; y: number; offX: number; offY: number; much: number; age: number }[] = [], path = new Float32Array(8 * RIBBON.joints), ribbons = { path, much: 0 };
  let silver = 0;
  let time = 0, trail = 0, unit = 1, wake = 0, side = 1, was = 0, flicked = 9, specks = 0;
  /** The giant, as the water feels it: how strong it draws before one sees it, and where it is. */
  const draw = { much: 0, side: 1 }, large = { x: 0, y: 0, vx: 0, width: 0 };

  function add(to: Floats, x: number, y: number, vx: number, vy: number, size: number, life: number, [r, g, b]: Colour): void {
    const { data, count } = to;
    // The oldest one goes when there is no room.
    let at = count;
    if (count * EACH >= data.length) { let oldest = -1; at = 0; for (let i = 0; i < count; i++) { const old = data[EACH * i + AGE]! / data[EACH * i + LIFE]!; if (old > oldest) (oldest = old), (at = i); } } else to.count++;
    data.set([x, y, vx, vy, size, 0, life, r, g, b, random()], EACH * at);
  }
  const drop = (x: number, y: number, vx: number, vy: number, size: number, life: number, dye: Colour): void => add(drops, x, y, vx, vy, size, life, dye);
  const bubble = (x: number, y: number, size: number): void => add(bubbles, x + size * (random() - 0.5), y, (random() - 0.5) * unit, random() * unit, size, 3 + 3 * random(), [1, 1, 1]);

  function flow(x: number, y: number, out: [number, number]): void {
    // Slow, large turns that never end.
    const a = 0.31 / unit, b = 0.53 / unit, slow = 0.10 * unit;
    let u = slow * (Math.sin(b * y + 0.31 * time) + 0.6 * Math.cos(a * x - 1.7 * a * y + 0.2 * time)), v = slow * (Math.sin(b * x - 0.27 * time) + 0.6 * Math.cos(1.6 * a * x + a * y - 0.23 * time));
    // Before the giant comes the whole sea goes its way, and around it the water is drawn along, most of all in its wake.
    if (draw.much > 0.01) u += draw.side * draw.much * unit * (4.4 + 1.6 * Math.sin(0.5 * x / unit + 2.1 * time)), v += draw.much * unit * 1.5 * Math.sin(0.62 * x / unit - 3.1 * time + 0.4 * y / unit);
    if (large.width) {
      const dx = ((x - large.x) * Math.sign(large.vx || 1)) / large.width, dy = (y - large.y) / large.width, behind = dx < 0 ? Math.exp(0.42 * dx) : Math.exp(-1.6 * dx * dx), much = behind * Math.exp(-1.5 * dy * dy);
      if (much > 0.01) u += 0.85 * large.vx * much, v += Math.abs(large.vx) * 0.55 * much * (dx > -0.4 ? 1.4 * dy : Math.sin(4.2 * dx + 5 * time) * 0.8);
    }
    if (currents.length && parts.later!.driftAt(currents, x, y, unit, carries)) u += carries[0], v += carries[1];
    for (const { x: at, wide, isJet, blows } of springs) { const off = (x - at) / (0.5 * wide); if (Math.abs(off) < 1.6) v += (isJet ? 15 : 5) * unit * blows * Math.exp(-off * off * 1.4), u -= off * 0.8 * unit * blows; }
    for (const push of pushes) {
      const dx = x - push.x, dy = y - push.y, far = Math.hypot(dx, dy) || 1e-6, near = far / push.wide, much = (push.strong * near * Math.exp(-0.5 * near * near) * Math.exp(-push.age / 0.35)) / far;
      u += dx * much, v += dy * much;
    }
    for (const one of swimmers) {
      const dx = (x - one.x) / one.width, dy = (y - one.y) / one.width, much = 0.55 * Math.exp(-(dx * dx + dy * dy) / 0.8);
      if (much > 0.01) u += one.vx * much, v += one.vy * much;
    }
    out[0] = u, out[1] = v;
  }

  /** Whoever bursts leaves its juice in the water: that flies about in tongues and drops, in its colour and what lies beside that, and hangs there for seconds. */
  function burst(x: number, y: number, width: number, colour: number, heading: number, juices: readonly Colour[], view: Truth["view"]): void {
    const n = juices.length, beside = (step: number): number => (colour + step + n) % n;
    pushes.push({ x, y, strong: 5 * width, wide: 0.9 * width, age: 0 }), juice?.wear(juices), juice?.burst({ x, y, width, heading, colours: [beside(-1), colour, colour, beside(1), beside(2)], drops: DROPS }, view);
    for (let i = 0; i < 14; i++) bubble(x + 0.6 * width * (random() - 0.5), y + 0.5 * width * (random() - 0.5), width * (0.03 + 0.07 * random()));
  }
  /** Water flies up where somebody goes through the surface: a crown to both sides, that leans to where it goes, and a tongue in the middle. */
  function crown(x: number, width: number, speed: number, vx: number): void {
    const hard = clamp(speed / (14 * width), 0.15, 1.15), tongues = 5 + Math.round(4 * hard), each = Math.round(5 + 11 * hard), high = Array.from({ length: tongues }, () => 0.55 + 0.45 * random());
    for (let t = 0; t < tongues; t++) {
      // Thin tongues that stand around it like a crown, each as high as it likes. What is higher up in one goes faster, so it is drawn out and tears.
      const turn = (t + 0.5) / tongues * 2 - 1 + 0.12 * (random() - 0.5), lean = 0.92 * turn;
      for (let i = 0; i < each; i++) {
        const up = (i + 0.6 * random()) / each, fast = width * (2.0 + 11.5 * hard * high[t]!) * (0.18 + 0.82 * up);
        add(spray, x + width * (0.62 * turn + 0.10 * (random() - 0.5)), tall - 0.12 * width, fast * Math.sin(lean) + 0.20 * vx + 0.5 * width * (random() - 0.5), fast * Math.cos(lean) + 0.6 * width * (random() - 0.5), width * (0.045 + 0.060 * (1 - up) * hard + (i === each - 1 ? 0.045 : 0.02 * random())), 3, tint);
      }
    }
    // Between them a low rim holds together, and fine drops fly out everywhere.
    for (let i = 0; i < 26 * hard; i++) { const turn = 2 * random() - 1, fast = width * (1.5 + 3.4 * hard * random()); add(spray, x + 0.8 * width * turn, tall - 0.1 * width, fast * Math.sin(1.1 * turn) + 0.15 * vx, fast * Math.cos(1.1 * turn), width * (0.07 + 0.04 * random()), 3, tint); }
    for (let i = 0; i < 24 * hard; i++) { const turn = 2.2 * (random() - 0.5), fast = width * (5 + 11 * hard * random()); add(spray, x + 0.5 * width * turn, tall, fast * Math.sin(turn), fast * Math.cos(turn), width * (0.018 + 0.03 * random()), 3, tint); }
    rippled.push({ x, strong: hard, size: width, age: 0 }), rippled.length > 3 && rippled.shift();
  }
  /** All of the air that somebody takes down with it. */
  function foam(x: number, y: number, width: number, speed: number, vx: number): void {
    const hard = clamp(speed / (14 * width), 0.1, 1.1);
    for (let i = 0; i < 12 + 44 * hard; i++) { const down = random(); bubble(x + 0.5 * width * (random() - 0.5) * (1 + 1.5 * (1 - down)) + 0.05 * vx * down, y - down * width * 2.6 * hard, width * (0.03 + 0.10 * random() ** 2)); }
    pushes.push({ x, y: y - 0.4 * width, strong: 6 * width * hard, wide: 0.8 * width, age: 0 });
  }
  /** What stands out of the surface: the head of a jet, and rings that run away from a splash. */
  function surface(dt: number, spouts: readonly Spring[]): void {
    waves.fill(0);
    spouts.slice(0, 3).forEach(({ x, wide, blows, isJet }, i) => waves.set([x, 0.55 * wide, (isJet ? 0.42 * wide : 0.10 * unit) * blows * (1 + 0.12 * Math.sin(17 * time + i)), 0], 4 * i));
    rippled.forEach((one, i) => { one.age += dt; const { x, strong, size, age } = one; waves.set([x, size * (0.42 + 0.5 * age), size * 0.62 * strong * Math.exp(-1.5 * age) * clamp(9 * age), size * 5.2 * age], 12 + 4 * i); });
    while (rippled[0] && rippled[0].age > 3) rippled.shift();
  }
  const nose = (one: Creature): readonly [number, number] => [one.x + 0.65 * one.width * noseX(one), one.y + 0.65 * one.width * noseY(one)];

  /** Silver bubbles from both sides as you shoot off. Never a cloud, and nothing out of the tail: one would think of something else. */
  function puff(one: Creature): void {
    const { x, y, width } = one, cos = noseX(one), sin = noseY(one);
    pushes.push({ x: x - 0.95 * width * cos, y: y - 0.95 * width * sin, strong: 3.2 * width, wide: 0.45 * width, age: 0 });
    for (let i = 0; i < 8; i++) { const off = (i % 2 ? 0.34 : -0.34) * width * (0.8 + 0.4 * random()), back = width * (0.1 + 0.5 * random()); add(bubbles, x - back * cos - off * sin, y - back * sin + off * cos, 0.3 * one.speed * cos, 0.3 * one.speed * sin, width * (0.015 + 0.03 * random()), 0.6 + 0.6 * random(), [1, 1, 1]); }
  }
  /** What one sees of a dash: from behind your fins two clear ribbons that close behind you, where the pearls are (src/rules/boost.ts), and silver bubbles between them. */
  function streams({ you }: Truth, dt: number): void {
    for (const one of passed) one.age += dt;
    while (passed.length && passed.at(-1)!.age > RIBBON.lasts) passed.pop();
    if (you.dash > 0.05) {
      const cos = noseX(you), sin = noseY(you), off = SIDES.aside * you.width, x = you.x - SIDES.behind * you.width * cos, y = you.y - SIDES.behind * you.width * sin;
      passed.unshift({ x, y, offX: -off * sin, offY: off * cos, much: you.dash, age: 0 });
      // They run after you for a moment and stay behind then.
      for (silver += dt * 46 * you.dash; silver > 1; silver--) { const back = random() * dt * you.speed, aside = 1.5 * (random() - 0.5); add(bubbles, x - back * cos - aside * off * sin, y - back * sin + aside * off * cos, 0.35 * you.speed * cos, 0.35 * you.speed * sin, you.width * (0.012 + 0.035 * random() ** 2), 0.5 + 0.8 * random(), [1, 1, 1]); }
    }
    // Once no more is added it fades as a whole, before it is too short to be a ribbon.
    ribbons.much = passed.length > 2 ? Math.max(...passed.map(({ much }) => much)) * clamp((passed.length - 2) / 5) * clamp(1 - passed[0]!.age / (0.6 * RIBBON.lasts)) : 0;
    if (!ribbons.much) return;
    // As many points as are asked for, evenly in time.
    const { joints, lasts, wide } = RIBBON, from = passed[0]!.age, long = Math.min(lasts, passed.at(-1)!.age) - from, at = (since: number, side: number): readonly [number, number] => {
      const age = from + since;
      let i = 0;
      while (i < passed.length - 2 && passed[i + 1]!.age < age) i++;
      const a = passed[i]!, b = passed[i + 1]!, t = clamp((age - a.age) / Math.max(1e-6, b.age - a.age)), aside = side * closing(age);
      return [a.x + (b.x - a.x) * t + (a.offX + (b.offX - a.offX) * t) * aside, a.y + (b.y - a.y) * t + (a.offY + (b.offY - a.offY) * t) * aside];
    };
    for (const n of [0, 1]) for (let i = 0; i < joints; i++) {
      const u = i / (joints - 1), side = n ? 1 : -1, [x, y] = at(u * long, side), [ax, ay] = at(Math.max(0, u - 0.04) * long, side), [bx, by] = at(Math.min(1, u + 0.04) * long, side), far = Math.hypot(bx - ax, by - ay) || 1e-6, much = wide * you.width * Math.sin(Math.PI * clamp(0.10 + 0.9 * u)) ** 0.7;
      path.set([x, y, (-(by - ay) / far) * much, ((bx - ax) / far) * much], 4 * (n * joints + i));
    }
  }
  const ring = (x: number, y: number, size: number, life: number): void => add(rings, x, y, 0, 0, size, life, FOAM);
  const grain = (x: number, y: number, vx: number, vy: number, size: number, life: number, dye: Colour): void => add(grains, x, y, vx, vy, size, life, dye);

  function happens(event: GameEvent, { view, you, creatures, inside, sea: { look: { juices } } }: Truth): void {
    if (event.kind === "dash" && event.state === "begins") {
      // The first squeeze presses a short thread of juice out of the belly. It draws together into a pearl, and the others follow.
      const cos = noseX(you), sin = noseY(you), back = (SIDES.behind + 0.06) * you.width, off = SIDES.aside * you.width;
      juice?.wear(juices), juice?.burst({ x: you.x - back * cos + off * sin * -1, y: you.y - back * sin + off * cos * -1, width: 0.10 * you.width, long: 0.80 * you.width, heading: Math.atan2(sin, cos), colours: [0], drops: 50, fast: 0, lasts: 0.01 }, view);
    } else if (event.kind === "snap") {
      // A bubble or two get out between the lips as they close.
      const [x, y] = nose(you), cos = noseX(you), sin = noseY(you);
      for (let i = Math.round(random() + event.weight); i > 0; i--) bubble(x + 0.35 * you.width * cos, y + 0.35 * you.width * sin - 0.1 * you.width, you.width * (0.03 + 0.04 * random()));
    } else if (event.kind === "content") {
      const [x, y] = nose(you);
      for (let i = 0; i < 7; i++) bubble(x + 0.35 * you.width * noseX(you), y + 0.35 * you.width * noseY(you) - 0.1 * you.width, you.width * (0.03 + 0.06 * random()));
    } else if (event.kind === "leap") crown(event.x, event.width, 0.55 * event.speed, you.speed * Math.cos(you.heading)), foam(event.x, event.y - event.width, event.width, 0.5 * event.speed, 0);
    else if (event.kind === "splash") crown(event.x, event.width, event.speed, you.speed * Math.cos(you.heading)), foam(event.x, event.y, event.width, event.speed, you.speed * Math.cos(you.heading));
    else if (event.kind === "arm" && event.state === "bitten") {
      // The juice of liquorice: dark cherry with plum and a spark of ember in it, round and thick. Never red alone.
      pushes.push({ x: event.x, y: event.y, strong: 4 * you.width, wide: 0.8 * you.width, age: 0 }), juice?.wear([...juices.slice(0, 5), ...CHERRY]), juice?.burst({ x: event.x, y: event.y, width: 0.7 * you.width, heading: you.heading, colours: [5, 6, 5, 6, 6, 7], drops: 220, fast: 10, lasts: 1.6 }, view);
      for (let i = 0; i < 14; i++) bubble(event.x, event.y, you.width * (0.03 + 0.07 * random()));
    } else if (event.kind === "burst") burst(event.x, event.y, event.width, event.colour, you.heading, juices, view);
    else if (event.kind === "press") {
      // A little of its juice is pressed out through the cracks.
      const one = inside && creatures.find(({ id }) => id === inside.by);
      if (one) for (let i = 0; i < 2 + 7 * event.part ** 2; i++) { const way = 6.2832 * random(); drop(one.x + 0.5 * one.width * Math.cos(way), one.y + 0.5 * one.width * Math.sin(way), 2.6 * one.width * Math.cos(way), 2.6 * one.width * Math.sin(way), one.width * (0.02 + 0.03 * random()), 0.7 + 0.5 * random(), juices[one.colour]!); }
    } else if (event.kind === "sock" && event.state === "done") {
      const [x, y] = nose(you);
      pushes.push({ x, y, strong: 2.5 * you.width, wide: 0.6 * you.width, age: 0 });
      for (let i = 0; i < 6; i++) bubble(x, y, you.width * (0.03 + 0.06 * random()));
    } else if (event.kind === "spat" || event.kind === "bump") for (let i = 0; i < 5; i++) bubble(you.x, you.y, you.width * (0.03 + 0.05 * random()));
    else if (event.kind === "rush") pushes.push({ x: you.x, y: you.y, strong: 3 * you.width, wide: you.width, age: 0 });
  }
  // ---- What the current does to small ones, and to weed
  const weed = createWeeds(flow), tumbles = new Map<number, number>(), spins = new Map<number, number>(), /** To which side each looked as that began: turning round meanwhile does not turn it over to the other side. */ ways = new Map<number, number>();
  function tumble({ creatures }: Truth, dt: number): void {
    const isCalm = draw.much < 0.05 && !large.width;
    if (isCalm && !tumbles.size) return;
    for (const one of creatures) {
      if (one.heldBy || one.fit !== "food") continue;
      flow(one.x, one.y, speeds);
      // Crumbs only: whoever is as large as you were when the sea began keeps its way.
      const strong = clamp((Math.hypot(...speeds) - 1.6) / 3) * clamp((1.05 - one.width) / 0.25), was = tumbles.get(one.id) ?? 0;
      if (!strong && !was) continue;
      let spin = spins.get(one.id) ?? 0;
      const way = ways.get(one.id) ?? (one.roll < 0 ? -1 : 1);
      // Over and over as long as it is strong, and then upright again, the short way.
      const upright = 6.2832 * Math.round(was / 6.2832);
      spin += (strong > 0.05 ? (Math.sign(speeds[0]) * way * -(5 + 6 * one.seed) * strong - spin) * 3 : 26 * (upright - was) - 6 * spin) * dt;
      const now = was + spin * dt;
      if (!strong && Math.abs(now - upright) < 0.02 && Math.abs(spin) < 0.1) tumbles.delete(one.id), spins.delete(one.id), ways.delete(one.id);
      else tumbles.set(one.id, now), spins.set(one.id, spin), ways.set(one.id, way);
    }
    if (tumbles.size > 60) for (const id of [...tumbles.keys()]) if (!creatures.some((one) => one.id === id)) tumbles.delete(id), spins.delete(id), ways.delete(id);
  }
  const speeds: [number, number] = [0, 0];
  function move(list: Floats, dt: number, follows: number, rises: number): void {
    const { data } = list, part = ease(dt, follows);
    for (let i = list.count - 1; i >= 0; i--) {
      const a = EACH * i;
      if ((data[a + AGE]! += dt) >= data[a + LIFE]!) { list.count--, data.copyWithin(a, EACH * list.count, EACH * (list.count + 1)); continue; }
      flow(data[a + X]!, data[a + Y]!, speeds);
      data[a + VX]! += (speeds[0] - data[a + VX]!) * part, data[a + VY]! += (speeds[1] + rises * unit - data[a + VY]!) * part;
      data[a + X]! += data[a + VX]! * dt, data[a + Y]! += data[a + VY]! * dt;
    }
  }

  /** What flies in the air falls, and what comes back to the water is gone. Bubbles are gone at the surface. */
  function rains(dt: number): void {
    const { data } = spray, gone = (list: Floats, a: number): void => { list.count--, list.data.copyWithin(a, EACH * list.count, EACH * (list.count + 1)); };
    for (let i = spray.count - 1; i >= 0; i--) {
      const a = EACH * i;
      data[a + VY]! -= 25 * unit * dt, data[a + VX]! *= Math.exp(-0.5 * dt), data[a + X]! += data[a + VX]! * dt, data[a + Y]! += data[a + VY]! * dt;
      if ((data[a + AGE]! += dt) >= data[a + LIFE]! || (data[a + Y]! < tall - 0.3 * unit && data[a + VY]! < 0)) gone(spray, a);
    }
    for (let i = bubbles.count - 1; i >= 0; i--) if (bubbles.data[EACH * i + Y]! > tall - 0.05 * unit) gone(bubbles, EACH * i);
  }
  /** Bubbles rise in the springs, jets spout, and whoever is out of the water drips. */
  function wets(dt: number, { view, you }: Truth): void {
    const low = Math.max(0, view.y - 0.55 * view.tall), high = Math.min(tall, view.y + 0.55 * view.tall);
    for (const { x, wide, isJet, blows, gathers } of springs) {
      if (Math.abs(x - view.x) > 0.6 * view.wide + wide) continue;
      for (let n = dt * (isJet ? 26 * gathers + 60 * blows : 16); n > random(); n--) if (high > low) bubble(x + wide * (random() + random() - 1) * (isJet ? 0.45 : 0.5), low + (high - low) * (isJet && blows ? random() : 0.35 * random()), unit * (isJet ? 0.03 + 0.10 * random() ** 2 : 0.05 + 0.16 * random() ** 3));
      if (isJet && blows > 0.1 && view.y + 0.6 * view.tall > tall) for (let n = dt * 120 * blows; n > random(); n--) { const off = random() + random() - 1; add(spray, x + 0.4 * wide * off, tall + 0.2 * unit, unit * (5.5 * off + 1.4 * (random() - 0.5)), unit * (5 + 9 * blows * random()), unit * (0.05 + 0.10 * random() ** 2), 3, tint); }
    }
    // Fine bubbles run along in the currents.
    for (const one of currents) for (let n = dt * 16; n > random(); n--) { const x = view.x + 1.2 * view.wide * (random() - 0.5); if (x > one.from && x < one.to) bubble(x, parts.later!.lineAt(one, x)[0] + 0.40 * one.wide * (random() + random() - 1), unit * (0.02 + 0.07 * random() ** 3)); }
    if (you.y > tall) for (let n = dt * 46; n > random(); n--) add(spray, you.x - 0.9 * you.width * noseX(you) * random(), you.y - 0.9 * you.width * noseY(you) * random() - 0.3 * you.width, 0.55 * you.speed * Math.cos(you.heading) + unit * (random() - 0.5), 0.55 * you.speed * Math.sin(you.heading) + unit * (random() - 0.5), unit * (0.02 + 0.06 * random() ** 2), 3, tint);
  }

  return {
    async load() { const { Juice } = await import("./juice.ts"); if (!juice) rehearsing ??= new Juice(); },
    // Nobody sees it, and the game does not move it, until its rehearsal is over.
    prepare() { if (rehearsing?.prepare()) (juice = rehearsing), (rehearsing = null); return !rehearsing; },
    get juice() { return juice; },
    ribbons, clouds, drops, spray, waves, bubbles, flow, grains, rings, weeds: weed.shown, tumbles,
    step(dt, truth, events) {
      const { you } = truth;
      if (events.some(({ kind }) => kind === "arrived")) {
        const by = unit / you.width;
        for (const { data, count } of [clouds, drops, bubbles, grains, rings]) for (let i = 0; i < count; i++) for (const k of [X, Y, VX, VY, SIZE]) data[EACH * i + k]! /= by;
        pushes.length = 0, juice?.shrinks(by);
      }
      time += dt, unit = you.width;
      currents = truth.currents ?? [], springs = truth.springs ?? [], tall = truth.tall, tint = truth.sea.look.water[0].map((v) => 0.45 * v + 0.55) as unknown as Colour;
      for (const event of events) happens(event, truth);
      const { giant, view, creatures } = truth, body = creatures.find(({ id }) => id === giant.id && giant.id > 0);
      draw.side = giant.side, draw.much += ((giant.state === "current" ? 1 : 0) - draw.much) * ease(dt, giant.state === "current" ? 0.7 : 1.1);
      large.width = body && !body.heldBy ? body.width : 0;
      if (body) large.x = body.x, large.y = body.y, large.vx = body.speed * Math.cos(body.heading);
      // Behind you the water ripples, now to one side, now to the other. And a flick gives a puff.
      const fast = you.speed / you.width, cos = Math.cos(you.heading), sin = Math.sin(you.heading);
      flicked += dt;
      if (!you.heldBy && !you.sockOf && truth.phase === "running") {
        if (fast - was > 2.3 && fast > 4 && flicked > 0.7) flicked = 0, you.dash < 0.05 && puff(you);
        for (wake += fast > 2 ? you.speed * dt : 0; wake > 0.62 * you.width; wake -= 0.62 * you.width) side = -side, ring(you.x - 1.05 * you.width * cos - side * 0.16 * you.width * sin, you.y - 1.05 * you.width * sin + side * 0.16 * you.width * cos, you.width * (0.13 + 0.016 * fast), 0.8);
      }
      was += (fast - was) * ease(dt, 0.12);
      // Specks everywhere, so that one sees the water move, and sand where it runs over the ground.
      for (specks += dt * 16; specks > 1; specks--) grain(view.x + view.wide * (1.1 * random() - 0.55), view.y + view.tall * (1.1 * random() - 0.55), 0, 0, view.tall * (0.0011 + 0.0018 * random()), 3 + 3 * random(), SPECK);
      const runs = draw.much + (large.width ? clamp(1.6 - (large.y - 0.5 * large.width) / large.width) * clamp(Math.abs(large.vx) / (2 * unit)) : 0);
      if (runs > 0.1 && view.y - 0.5 * view.tall < 3) for (let n = runs * dt * 60 * random() * 2.6; n > random(); n--) { const x = large.width ? large.x - 1.2 * large.width * (random() - 0.1) * Math.sign(large.vx || 1) : view.x + view.wide * (random() - 0.5); grain(x, groundAt(x), draw.side * unit * 2, unit * (0.8 + 2.4 * random()), unit * (0.025 + 0.045 * random()), 1 + 1.4 * random(), SAND); }
      if (draw.much > 0.3 && random() < dt * 22) bubble(view.x - draw.side * 0.55 * view.wide + view.wide * 0.6 * random() * draw.side, view.y + view.tall * (random() - 0.5), you.width * (0.04 + 0.08 * random()));
      swimmers.length = 0;
      for (const one of [you, ...truth.creatures]) if (!one.heldBy && one.width > 0.6 * you.width && swimmers.length < 8 && one.id !== giant.id) swimmers.push({ x: one.x, y: one.y, vx: one.speed * Math.cos(one.heading), vy: one.speed * Math.sin(one.heading), width: one.width });
      for (const push of pushes) push.age += dt;
      while (pushes[0] && pushes[0].age > 1.6) pushes.shift();
      // A few small ones behind whoever swims fast.
      trail += dt * clamp(you.speed / you.width - 4.5, 0, 6) * (you.rush > 0 ? 3.5 : 0.8);
      for (; trail > 1; trail--) bubble(you.x - 0.9 * you.width * noseX(you), you.y - 0.9 * you.width * noseY(you), you.width * (0.02 + 0.045 * random()));
      move(clouds, dt, 0.16, 0.05), move(drops, dt, 0.24, -0.25), move(bubbles, dt, 0.20, 1.3), rains(dt), surface(dt, springs.filter(({ x }) => Math.abs(x - truth.view.x) < 0.8 * truth.view.wide)), wets(dt, truth), move(grains, dt, 0.10, -0.10), move(rings, dt, 0.5, 0);
      streams(truth, dt);
      juice?.step(dt, view, flow, swimmers.map((one) => ({ ...one, radius: 0.5 * one.width, joined: false })));
      weed.step(dt, truth, swimmers), tumble(truth, dt);
    },
  };
}
export const AT = { X, Y, SIZE, AGE, LIFE, RED, OWN } as const;
