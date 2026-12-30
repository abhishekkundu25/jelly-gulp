import type { GameEvent } from "../contract.ts";
import { clamp, dice } from "../core.ts";
import type { voices } from "./voices.ts";

type Gulp = Extract<GameEvent, { kind: "gulp" }>;
type Band = ReturnType<typeof voices>;

const rate = 16000, tau = Math.PI * 2;
const buffer = (seconds: number, channels = 1) => new AudioBuffer({ length: seconds * rate, sampleRate: rate, numberOfChannels: channels });
const neck = buffer(.21), ripple = buffer(.32), juice = buffer(.32), full = buffer(.87, 2);
const air = dice(713);

// A pocket opening under pressure. The short pitch fall settles into a
// round fundamental, with a second, smaller pocket just behind it.
const skin = neck.getChannelData(0), drops = juice.getChannelData(0);
let water = 0;
for (let i = 0; i < drops.length; i++) {
  const t = i / rate;
  water += .36 * (air() * 2 - 1 - water);
  if (i < skin.length) {
    const phase = tau * (196 * t + 3.8 * (1 - Math.exp(-t / .009)));
    skin[i] = (.68 * Math.sin(phase) + .32 * Math.sin(.5 * phase) + .19 * Math.sin(2 * phase)) * Math.exp(-t / .096)
      + (.45 * Math.sin(tau * t * (612 + 4100 * t)) + .18 * water) * Math.exp(-t / .018);
  }
  const phase = tau * (147 * t - 1.34 * (1 - Math.exp(-t / .021)));
  drops[i] = (.78 * Math.sin(phase) + .23 * Math.sin(2 * phase)) * Math.exp(-t / .16)
    + water * .42 * Math.exp(-t / .058);
}
const shoal = ripple.getChannelData(0);
shoal.set(skin);
for (const [data, delay, hz] of [[skin, .031, 424], [drops, .023, 520], [drops, .061, 375], [shoal, .082, 298], [shoal, .158, 392]] as const) {
  for (let i = rate * delay; i < data.length; i++) {
    const t = i / rate - delay;
    data[i] += .2 * Math.sin(tau * t * (hz + 1450 * t)) * Math.exp(-t / .019);
  }
}

// One centred low note. Its upper partials spread out gently to either side.
for (let side = 0; side < 2; side++) {
  const out = full.getChannelData(side);
  for (let i = 0; i < out.length; i++) {
    const p = tau * i / rate;
    out[i] = .56 * Math.sin(98 * p) + .23 * Math.sin((195 + side * 2) * p) + .13 * Math.sin((294 + side) * p);
  }
}

// Rules-only replays have no body clock.
const SNAP = .17;
type Beat = Extract<GameEvent, { kind: "snap" | "pop" }>;
interface Bite {
  gulp?: Gulp;
  at: number;
  x: number;
  big: boolean;
  group?: boolean;
  speed: number;
  note: number;
  weight: number;
  closed: boolean;
  snap: boolean;
  pop: boolean;
}

export function meals(band: Band, pitch: (step: number) => number, hasBeats: boolean) {
  const waiting: Bite[] = [], random = dice(171);
  let last = -2, count = 0, reward = 0, nextPull = 0, lastSnap = -1;

  function take(at: number, gulp: Gulp, x: number, size: number) {
    // The lips stay open while another fish is already on its way in.
    // Only the last fish in that mouthful gives us the snap and belly wave.
    const previous = waiting.at(-1);
    const group = !!previous?.gulp && !previous.closed;
    if (group) waiting.pop();
    const big = ["puffer", "shark", "corsair", "croc"].includes(gulp.of);
    const weight = big ? 1 : gulp.of === "bean" ? gulp.weight * .29 : clamp(gulp.weight + .12);
    const degree = (big ? 4 : (weight < .3 ? 7 : 5) + Math.min(group ? 3 : 7, gulp.row)) - Math.round(2 * size);
    const hz = pitch(degree) / 2;
    const speed = hz / 196 * (.981 + .038 * random());
    const note = hz / 294 * (.994 + .012 * random());
    if (at - last > .8 || !gulp.row) count = 0;
    last = at;
    count++;
    reward = 0;
    if (at >= nextPull) {
      if (group) band.noise(at, x, 380, 770, .072, .13, .12, "pull");
      else band.noise(at, x, 290 * speed, Math.min(1530, 1150 * speed), .068 + .038 * weight, .096, .014, "pull");
      nextPull = at + (group ? .32 : .13);
    }
    waiting.push({ gulp, at, x, big, group, speed, note, weight, closed: false, snap: false, pop: false });
  }

  function beat(e: Beat) {
    const index = waiting.findIndex(b => b.gulp?.row === e.row && b.gulp.colour === e.colour && !b[e.kind] && (e.kind === "pop" || !b.closed));
    if (index < 0) return;
    // The face can see another fish coming before the next gulp arrives.
    if (e.isAmong) {
      waiting.splice(index, 1);
      return;
    }
    const bite = waiting[index]!;
    bite[e.kind] = true;
    if (!bite.big && bite.gulp?.of !== "bean") bite.weight = clamp(e.weight + .15);
  }

  function land(at: number, big = false) {
    band.hit(at, 0, pitch(0) / 196, big ? .245 : .19, full, .074, .155, "pull");
    reward = 0;
    count = 0;
    nextPull = at + .24;
  }

  function step(at: number) {
    let snap: Bite | undefined, pop: Bite | undefined;
    for (let i = waiting.length - 1; i >= 0; i--) {
      const bite = waiting[i]!, age = at - bite.at;
      const timed = !hasBeats || !bite.gulp;
      if (age > 1.5) { waiting.splice(i, 1); continue; }
      if (!bite.closed && (bite.snap || (timed && age >= SNAP - .0001))) {
        bite.closed = true;
        snap ??= bite;
      }
      if (bite.pop || (timed && age >= SNAP + .25 - .0001)) {
        pop ??= bite;
        waiting.splice(i, 1);
      }
    }
    if (snap) {
      const level = (.27 + .24 * snap.weight + (snap.gulp?.isFeast ? .045 : 0)) * (at - lastSnap < .085 ? .76 : 1);
      band.hit(at, snap.x, snap.speed, level, snap.group ? ripple : neck, .003, snap.group ? .114 : .055, "snap");
      lastSnap = at;
    }
    if (pop) {
      const { x, note, big, weight } = pop;
      band.hit(at, x * .35, note, .115 + .15 * weight, juice, .009, .082, "belly");
      if (big) land(at, true);
      else if (!hasBeats && count >= 5 && !waiting.length) reward = at + .24;
    }
    if (reward && at >= reward) land(at);
  }

  function feast(at: number) {
    // Taking a hunter from behind closes the lips at the end of the stretch.
    waiting.push({ at: at - SNAP, x: 0, big: true, speed: .66 + .044 * random(), note: pitch(0) / 294, weight: 1, closed: false, snap: true, pop: false });
  }

  function clear() {
    waiting.length = 0;
    last = lastSnap = -2;
    count = reward = nextPull = 0;
  }
  return { take, beat, land, feast, step, clear };
}
