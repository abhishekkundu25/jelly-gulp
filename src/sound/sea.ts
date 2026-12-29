import { clockOf } from "../body/clock.ts";
import type { GameEvent, Truth } from "../contract.ts";
import { clamp, dice } from "../core.ts";
import { FIT, GIANT, SOCK } from "../rules/numbers.ts";
import { voices, type Voice } from "./voices.ts";

const morning = [0, 2, 4, 7, 9], coral = [0, 3, 5, 7, 10];
const tide = [0, 3, 5, 2, 4, 3, 1, 5, 3, 2, 0, 4];
const garden = [0, 4, 3, 6, 3, 1, 5, 4, 0, 3, 2, 1];
type Meal = Extract<GameEvent, { kind: "gulp" }>;

export function score(ctx: BaseAudioContext) {
  const band = voices(ctx), { tone, noise, plop } = band, random = dice(9102);
  let scale = morning, tune = tide, root = 196, beat = 0, nextWave = 0, nextNote = 0;
  let hunter = 0, wind: Voice | undefined, stretch: Voice | undefined, inside = false;
  let pending: Meal | undefined, count = 0, nextMeal = 0;
  let reveal = -1, note = 0;
  const chord = [0, 3, 5, 7, 9, 10, 8, 5, 3], when = [.21, .37, .58, .86, 1.19, 1.6, 2.09, 2.72, 3.54];
  const pitch = (n: number) => root * 2 ** (Math.floor(n / 5) + scale[n % 5]! / 12);

  function bed(at: number, growth: number) {
    if (at >= nextWave) {
      const x = random() * 1.5 - .75;
      noise(at, x, 210 + 170 * random(), 650 + 250 * random(), .135, 1.3, 1.2);
      nextWave = at + 1.7 + random();
    }
    if (at >= nextNote) {
      const d = tune[beat++ % tune.length]!, x = .7 * Math.sin(beat * 2.4);
      tone(at, x, pitch(d) * (growth > .55 ? .5 : 1), .052, .71, .88);
      if (beat % 3 === 1) tone(at + .29, -x, pitch(3 + d) / 2, .039, .86, 1.08);
      nextNote = at + 2.3 + random() * 2.6;
    }
  }

  // A shoal has one soft downbeat. Keep the largest meal and let the little
  // ones follow in the gaps, even when the rules give them all in one step.
  function eat(at: number, x: number, growth: number, meal: Meal) {
    const size = 1.32 - .34 * meal.weight - .32 * growth + .105 * (random() - .5);
    const d = Math.min(6, meal.row) + (meal.row > 6 ? tune[meal.row % tune.length]! % 3 : 0);
    const level = (.29 + .095 * meal.weight) * (meal.isFeast ? 1.19 : 1);
    plop(at, x, size, level);
    const hz = pitch(d) * (growth > .7 ? .5 : 1);
    tone(at + .026, x, hz, .156 + .061 * meal.weight, .009, .071 + .034 * growth, hz * .82);
    if (count > 1 || meal.isFeast) plop(at + .058, -.55 * x, size * 1.19, .16);
    if (count > 3 || meal.isFeast) tone(at + .115, -.6 * x, pitch(d + 2), .098, .013, .094);
    nextMeal = at + (count > 1 ? .14 : .083);
    pending = undefined;
    count = 0;
  }

  function splash(at: number, x: number, strength: number) {
    plop(at, x, .71, .65 * strength);
    tone(at, x, 88, .47 * strength, .014, .17, 367, .032);
    for (const side of [-1, 1]) {
      noise(at + .012 + side * .011, .85 * side, 520, 1950, .64 * strength, .063, .16);
      plop(at + .19 + side * .053, .7 * side, 1.24 + side * .27, .28 * strength);
    }
  }

  function bump(at: number, x: number, width: number, speed: number) {
    const frequency = clockOf(width), hz = 74 + 46 * frequency;
    const hit = tone(at, x, hz, .16 + .16 * clamp(speed / 9), .012, .33 / frequency);
    if (!hit) return;
    const curve = new Float32Array(72);
    for (let i = 0; i < curve.length; i++) {
      const t = i / (curve.length - 1);
      curve[i] = hz * (1 + .48 * Math.cos(4 * Math.PI * t) * Math.exp(-5 * t));
    }
    (hit.source as OscillatorNode).frequency.setValueCurveAtTime(curve, at + .001, 2 / frequency);
  }

  function hear(at: number, truth: Truth, events: readonly GameEvent[]) {
    band.trim(at);
    const { you, view, giant, creatures, phase } = truth;
    const growth = clamp((you.width - 1) / Math.max(1, truth.sea.giant.width / FIT.sock - 1));
    const pan = (x: number) => clamp(1.6 * (x - view.x) / view.wide, -.82, .82);
    const day = truth.sea.id === "tide-pool";
    root = day ? 196 : 220;
    scale = day ? morning : coral;
    tune = day ? tide : garden;
    if (inside !== !!truth.inside) band.inside(at, inside = !!truth.inside);
    for (const e of events) {
      switch (e.kind) {
        case "start":
        case "arrived":
          beat = 0;
          nextWave = at + .16;
          nextNote = at + .36;
          reveal = -1;
          break;
        case "gulp":
          if (!pending || e.isFeast || (!pending.isFeast && e.weight >= pending.weight)) pending = e;
          count++;
          break;
        case "sip":
          plop(at, pan(e.x), 1.28 + .3 * random(), .108);
          break;
        case "rush":
          noise(at, 0, 290, 1300, .31, .2, .4);
          tone(at, 0, pitch(5), .16, .14, .34, root, .07);
          break;
        case "knock":
        case "bump":
          bump(at, pan(e.x), you.width, e.kind === "bump" ? e.speed : 7);
          break;
        case "seen": {
          hunter = e.id;
          const one = creatures.find(c => c.id === hunter);
          const side = one ? Math.sign(one.x - you.x) * .75 : 0;
          wind = tone(at, side, 96, .236, .69, .68, 66, .47);
          noise(at, side, 195, 620, .23, .58, .31);
          break;
        }
        case "swallowed":
          pending = undefined;
          count = 0;
          plop(at, 0, .54, .67);
          tone(at, 0, 64, .41, .029, .275, 281, .059);
          break;
        case "press":
          tone(at, .19 * (random() - .5), 139 + 242 * e.part, .31, .012, .063, 91 + 65 * e.part, .024);
          break;
        case "burst":
          splash(at, 0, 1);
          tone(at + .112, .18, pitch(5), .25, .082, .28, pitch(3), .028);
          break;
        case "spat":
          plop(at, 0, .77, .4);
          noise(at, -.3, 1100, 300, .36, .044, .133);
          break;
        case "leap":
        case "splash":
          noise(at, pan(e.x), 540, 1570, .27, .048, .091);
          if (e.kind === "splash") plop(at, pan(e.x), .93, .31);
          break;
        case "giant":
          if (e.state === "shadow") {
            tone(at, -.48 * giant.side, root * .5, .26, .65, .74, root * .39, .45);
            tone(at + .32, .28 * giant.side, pitch(3) * .5, .14, .64, .59, root * .56, .39);
          }
          if (e.state === "current") noise(at, -.5 * giant.side, 174, 455, .34, .9, .7);
          break;
        case "ready":
          tone(at, 0, pitch(3), .15, .14, .48);
          break;
        case "sock": {
          const whale = e.id === giant.id;
          if (e.state === "begins") {
            const long = whale ? GIANT.stretch : SOCK.long;
            stretch = tone(at, 0, pitch(7), whale ? .27 : .17, long * .89, .16, 93, long * .8);
            noise(at, -.17, 290, 1200, .23, long * .71, long * .15);
          } else {
            if (stretch) band.release(stretch, at);
            stretch = undefined;
            if (e.state === "done" && !whale) plop(at, 0, .72, .54);
          }
          break;
        }
        case "pull":
          reveal = at;
          note = 0;
          pending = undefined;
          count = 0;
          plop(at + .072, 0, .46, .81);
          tone(at + .087, 0, root / 3, .54, .045, .51, 257, .041);
          break;
        case "over":
          tone(at + .13, 0, root, .155, .16, .57);
          tone(at + .27, .4, pitch(e.isBest ? 5 : 3), .14, .12, .39);
          break;
      }
    }
    if (hunter) {
      const one = creatures.find(c => c.id === hunter);
      if (one?.mood !== "winds") {
        if (wind) band.release(wind, at);
        if (one?.mood === "rushes") noise(at, pan(one.x), 1010, 245, .51, .058, .17);
        hunter = 0;
      }
    }
    if (pending && at >= nextMeal) eat(at, pan(pending.x), growth, pending);
    if (phase === "running" && !inside && !you.sockOf) bed(at, growth);
    if (reveal >= 0 && phase === "pulling" && note < chord.length && at - reveal >= when[note]!) {
      const hz = pitch(chord[note]!), x = Math.sin(2.34 * note) * .86;
      tone(at, x, hz, .22, .24, .78, hz * .98, .13);
      tone(at + .095, -x, hz * 1.004, .135, .24, .67);
      note++;
    }
  }

  function rest(at: number) {
    band.clear(at);
    inside = false;
    pending = wind = stretch = undefined;
    hunter = count = nextMeal = nextWave = nextNote = 0;
    reveal = -1;
  }
  return { hear, rest, get most() { return band.most; } };
}
