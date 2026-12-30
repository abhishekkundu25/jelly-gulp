import { clockOf } from "../body/clock.ts";
import { lasts, type GameEvent, type Truth } from "../contract.ts";
import { clamp, dice, smooth } from "../core.ts";
import { FIT, GIANT, SOCK } from "../rules/numbers.ts";
import { beds, seas } from "./beds.ts";
import { calls } from "./calls.ts";
import { details } from "./details.ts";
import { finds } from "./finds.ts";
import { meals } from "./meals.ts";
import { voices } from "./voices.ts";

export function score(ctx: BaseAudioContext, hasBeats = false) {
  const band = voices(ctx), { tone, noise, plop } = band, random = dice(9102);
  let scale: readonly number[] = seas[0][1], root: number = 196;
  let place = 0, from = 0, crossed = -6, answer = 0;
  let hunter = 0, puffer = false, inside = false, won = false;
  let throat = 1, bellyLeft = 0;
  const variation = dice(118);
  let wind: ReturnType<typeof tone>, stretch: ReturnType<typeof tone>;
  let holding = false, nextJet = 0, jetX = 0;
  let reveal = -1, note = 0, form = 0;
  let spray = 0, sprayAt = 0;
  const chord = [0, 3, 5, 6, 8, 10], when = [.2, .39, .62, .89, 1.14, 1.38];
  const pitch = (n: number) => root * 2 ** (Math.floor(n / 5) + scale[n % 5]! / 12);

  const eating = meals(band, pitch, hasBeats), giants = calls(band, pitch), bed = beds(band, pitch);

  const small = details(band, pitch), shelf = finds(band, pitch);
  const mood = (at: number) => from + (place - from) * smooth(0, 6, at - crossed);
  function cross(at: number, to: 1 | 2) {
    from = mood(at);
    place = to;
    crossed = at;
    bed.cross(at);
    const level = to === 1 ? .074 : .104, spread = to === 1 ? .58 : .84;
    const low = to === 1 ? pitch(3) / 2 : root / 2;
    tone(at, 0, low, 1.8 * level, .115, .38, low * 1.36, .058);
    tone(at + .025, -spread, root, level, .31, .53, root * .96, .115);
    answer = to;
  }

  function answerCross(at: number) {
    const to = answer, level = to === 1 ? .074 : .104;
    tone(at, to === 1 ? .58 : .84, pitch(3), level, .32, .55);
    tone(at + .069, -.28, pitch(to === 1 ? 5 : 7), level * .73, .29, .48);
    if (to === 2) tone(at + .124, .45, pitch(5), .065, .32, .65);
    answer = 0;
  }

  // The Crown stands open before the body reports "evolved". Start low,
  // then bring the tips in from both sides, all reaching full light together.
  const crown = [
    // Start, degree in the evening scale, pan, level
    [.46, 0, .12, .103], [.78, 3, -.39, .081], [1.08, 5, .53, .074],
    [1.38, 7, -.67, .065], [1.65, 8, .75, .054], [1.86, 10, -.84, .039],
  ] as const;

  function openCrown(at: number, elapsed: number) {
    const part = crown[note];
    if (!part || elapsed < part[0]) return;
    const [, degree, x, level] = part, hz = pitch(degree);
    const rise = Math.max(.04, 2.22 - elapsed);
    if (!note) tone(at, 0, root / 2, .112, rise, 1.04, root * .34, .42);
    tone(at, x, hz, level, rise, .99 - .06 * note, hz * .97, .12);
    if (note >= 3) tone(at, -x, hz * 1.002, level * .52, rise, .67);
    note++;
  }

  // The colour travels from the belly out to both fin tips.
  // The body supplies the final beat when the fins finish opening.
  function open(at: number) {
    const long = lasts(form) > 1;
    const x = (.15 + .15 * note) * (long ? 1.18 : .87) * (note % 2 ? -1 : 1);
    const hz = pitch(chord[note]!);
    const level = long ? (.10 + .009 * note) * (196 / root) ** .17 : .118 * (1 - .083 * note);
    const attack = long ? .5 - .025 * note : .34;
    tone(at, x, hz, level, attack, long ? 1.03 : .76, hz * .94, .105);
    tone(at + .058, -x, hz * 1.003, level * .72, attack + .04, long ? .96 : .67, hz * 1.035, .12);
    if (long && note === 0) tone(at, 0, root / 2, .167, 1.98, 1.03, root * .4, .29);
    note++;
  }

  function opened(at: number, to: number) {
    const long = lasts(to) > 1, level = long ? .16 : .1;
    tone(at, 0, root, level, long ? .09 : .19, .72);
    tone(at, -.81, pitch(3), level * .73, long ? .09 : .18, .69);
    tone(at + (long ? .02 : .055), .81, pitch(5), level * .69, long ? .09 : .21, .73);
    reveal = -1;
  }

  function dash(at: number, x: number, state: "begins" | "ends" | "empty", size: number) {
    holding = state === "begins";
    jetX = x;
    if (holding) {
      nextJet = at;
      tone(at, x, 125 - size * 34, .261, .016, .092, 298, .024);
    } else if (state === "empty") {
      plop(at, x, .83, .155);
      plop(at + .087, x, 1.16, .087);
    }
  }

  // Overlapping little washes keep the jet moving without a repeating loop.
  function jet(at: number, power: number, breath: number) {
    if (at < nextJet || power <= 0) return;
    const center = 880 - 570 * breath, level = (.076 + .143 * breath) * Math.sqrt(power);
    noise(at, jetX, center, center + 320 + 170 * random(), level, .123, .104);
    nextJet = at + .117 + random() * .051;
  }

  function splash(at: number, x: number, strength: number) {
    plop(at, x, .71, .65 * strength);
    tone(at, x, 88, .47 * strength, .014, .17, 367, .032);
    for (const side of [-1, 1]) noise(at + .012 + side * .011, .85 * side, 520, 1950, .64 * strength, .063, .16);
    sprayAt = at;
    spray = strength;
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
    hit.source.frequency.setValueCurveAtTime(curve, at + .001, 2 / frequency);
  }

  function swallow(at: number, width: number) {
    throat = clamp((1.7 / width) ** .42, .68, 1.2) * (.94 + .12 * variation());
    // Align the snap after the droplet's 19 ms of suction with the lips.
    const close = at + .25, speed = .54 * throat;
    plop(close - .019 / speed, 0, speed, .34);
    tone(close, 0, 68 * throat, .2, .029, .126, 281 * throat, .052);
    band.inside(close, true);
  }

  // Follow the bulge down the throat, then draw breath into the cheeks.
  function belly(at: number, remaining: number) {
    if (bellyLeft > .68 && remaining <= .68) {
      const gulp = tone(at, 0, 136, .178, .061, .084);
      gulp?.source.frequency.setValueCurveAtTime(Float32Array.of(113, 192, 228, 136, 87, 78, 94).map(hz => hz * throat), at, .24);
    }
    if (bellyLeft > .42 && remaining <= .42) {
      tone(at, 0, 234 * throat, .094, .30, .054, 83 * throat, .2);
      noise(at, 0, 170, 680, .16, .31, .045);
    }
    bellyLeft = remaining;
  }

  function spit(at: number, x: number, way: number, arm: boolean) {
    const side = way * (arm ? .56 : .29);
    const puff = arm ? noise(at, x, 370, 1620, .225, .076, .083) : noise(at, x, 1270, 320, .245, .031, .066);
    puff?.pan.pan.setValueAtTime(x, at).linearRampToValueAtTime(clamp(x + side, -.94, .94), at + .17);
    if (arm) return;
    const rate = throat * (.93 + .14 * variation());
    plop(at, x, .97 * rate, .33);
    tone(at + .021, x + side, 363 * rate, .155, .033, .059, 99 * rate, .049);
    // Two little shakes of the head at 4.6 Hz, dying away under the pearl.
    const shake = tone(at + .2, x - side, 141 * rate, .054, .048, .137);
    shake?.source.frequency.setValueCurveAtTime(Float32Array.of(141, 191, 141, 105, 141, 165, 141, 124, 141).map(hz => hz * rate), at + .2, 2 / 4.6);
  }

  function shadow(at: number, giant: Truth["giant"]) {
    bed.hush(at);
    if (giant.of === "corsair") {
      // Leave a gap in the reef so there is no answer to the falling call.
      tone(at, -.58 * giant.side, pitch(3) / 4, .225, .86, .85, root / 2, .53);
      noise(at, -.35 * giant.side, 290, 138, .13, .88, .65);
    } else {
      giants.sing(at, giant.of, -.74 * giant.side, false);
    }
  }

  function hear(at: number, truth: Truth, events: readonly GameEvent[]) {
    band.trim(at);
    const { you, view, giant, creatures, phase } = truth;
    const growth = clamp((you.width - 1) / Math.max(1, truth.sea.giant.width / FIT.sock - 1));
    const pan = (x: number) => clamp(1.6 * (x - view.x) / view.wide, -.82, .82);
    const song = events.find(e => e.kind === "song");
    const quiet = phase === "rests";
    const level = quiet || won ? 12 : truth.depth % 12;
    [root, scale] = seas[level];
    for (const e of events) {
      switch (e.kind) {
        case "start":
        case "arrived":
          giants.clear();
          small.clear();
          shelf.clear();
          eating.clear();
          holding = false;
          if (e.kind === "start") band.fade(at);
          if (!won || !quiet) bed.begin(at);
          won = false;
          spray = answer = from = place = 0;
          reveal = -1;
          break;
        case "cross":
          if (e.to === 1 || e.to === 2) cross(at, e.to);
          break;
        case "gulp":
          eating.take(at, e, pan(e.x), growth);
          break;
        case "snap":
        case "pop":
          if ("row" in e) eating.beat(e);
          break;
        case "content":
          eating.land(at);
          break;
        case "dash":
          dash(at, pan(e.x), e.state, growth);
          break;
        case "find":
          if (e.state === "found") {
            bed.hush(at);
            shelf.found(at, e.id, pan(e.x));
          }
          break;
        case "bait":
        case "ride":
        case "arm":
        case "ice":
        case "hint":
        case "light":
        case "sip":
          small.cue(at, e, "x" in e ? pan(e.x) : 0);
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
          const one = creatures.find(c => c.id === e.id);
          if (one?.kind === "arm") break;
          hunter = e.id;
          const side = one ? Math.sign(one.x - you.x) * .75 : 0;
          puffer = one?.kind === "puffer";
          if (one?.kind === "angler" && events.some(c => c.kind === "bait" && c.id === hunter)) {
            wind = undefined;
            break;
          }
          wind = puffer ? tone(at, side, 106, .19, .72, .94) : tone(at, side, 96, .236, .69, .68, 66, .47);
          noise(at, side, 195, puffer ? 900 : 620, .23, .58, .31);
          break;
        }
        case "swallowed": {
          giants.clear();
          eating.clear();
          holding = false;
          inside = true;
          swallow(at, creatures.find(c => c.id === e.by)?.width ?? 1.7);
          break;
        }
        case "spat": {
          const x = pan(you.x);
          spit(at, x, Math.sign(you.vx), creatures.find(c => c.id === e.id)?.kind === "arm");
          small.cue(at, e, x);
          break;
        }
        case "leap":
        case "splash": {
          const x = pan(e.x), speed = clamp(Math.abs(e.speed) / (17 * e.width));
          if (e.kind === "leap") {
            noise(at, x, 460, 2140, .19 + .18 * speed, .082, .13);
            tone(at, x, pitch(5), .12, .11, .14, pitch(0) / 2, .12);
          } else splash(at, x, .27 + .39 * speed);
          break;
        }
        case "giant":
          if (e.state === "shadow" && !song && !truth.songs?.length) shadow(at, giant);
          if (e.state === "rests") giants.clear();
          if (e.state === "current") noise(at, -.5 * giant.side, 174, 455, .34, .9, .7);
          break;
        case "ready":
          tone(at, 0, pitch(3), .15, .14, .48);
          break;
        case "sock": {
          const whale = e.id === giant.id;
          if (e.state === "begins") {
            giants.clear();
            const long = whale ? GIANT.stretch : SOCK.long;
            stretch = tone(at, 0, pitch(7), whale ? .27 : .17, long * .89, .16, 93, long * .8);
            noise(at, -.17, 290, 1200, .23, long * .71, long * .15);
          } else {
            if (stretch) band.release(stretch, at);
            stretch = undefined;
            if (e.state === "done" && !whale) eating.feast(at);
          }
          break;
        }
        case "evolve":
          if (e.to <= truth.depth) break;
          reveal = at;
          form = e.to;
          note = 0;
          break;
        case "evolved":
          if (!won && reveal >= 0) opened(at, e.form);
          break;
        case "pull":
          eating.clear();
          holding = false;
          if (won) break;
          plop(at + .15, 0, .46, .171);
          tone(at, 0, root / 2, .214, .31, .51, root * .37, .115);
          break;
        case "won":
          won = true;
          giants.clear();
          small.clear();
          shelf.clear();
          spray = answer = hunter = 0;
          band.fade(at);
          noise(at + .23, 0, 168, 920, .157, .8, .67);
          bed.begin(at + 1.12);
          break;
        case "over":
          tone(at + .13, 0, root, .155, .16, .57);
          tone(at + .27, .4, pitch(e.isBest ? 5 : 3), .14, .12, .39);
          break;
      }
    }
    if (inside !== !!truth.inside) band.inside(at, inside = !!truth.inside);
    if (truth.inside) belly(at, truth.inside.left);
    // A saved run or a crossing while muted has no chord to announce it.
    if (truth.place !== undefined && truth.place !== place) from = place = truth.place;
    if (hunter) {
      const one = creatures.find(c => c.id === hunter);
      if (one?.mood === "winds") {
        if (puffer && wind) {
          const part = one.part;
          wind.source.frequency.setTargetAtTime(106 + 116 * part + 18 * Math.sin(11 * part), at, .042);
        }
      } else {
        if (wind && puffer) wind.source.frequency.setTargetAtTime(99, at, .065);
        if (wind) band.release(wind, at, puffer ? .21 : undefined);
        if (one?.mood === "rushes") noise(at, pan(one.x), 1010, 245, puffer ? .3 : .51, .058, .17);
        hunter = 0;
      }
    }
    if (spray && at - sprayAt >= .061) {
      if (spray === 1) tone(Math.max(at, sprayAt + .112), .18, pitch(5), .25, .082, .28, pitch(3), .028);
      for (const side of [-1, 1]) plop(Math.max(at, sprayAt + .19 + side * .053), .7 * side, 1.24 + side * .27, .28 * spray);
      spray = 0;
    }
    eating.step(at);
    shelf.step(at);
    if (answer && at - crossed >= .04) answerCross(Math.max(at, crossed + .086));
    if (quiet || won) {
      bed.play(at, 12, 0);
      if (won && reveal >= 0) openCrown(at, at - reveal);
      return;
    }
    if ((holding || you.dash > .1) && !inside && phase === "running") jet(at, you.dash, you.breath);
    if (phase === "running" && !inside && !you.sockOf) {
      const ring = song ?? truth.songs?.[0];
      if (ring) {
        const dx = ring.x - you.x, distance = Math.hypot(dx, ring.y - you.y) / view.wide;
        const near = smooth(5, .25, distance), x = clamp(1.9 * dx / view.wide, -.91, .91);
        if (song) {
          bed.hush(at);
          giants.sing(at, "blue", x, giant.state === "rests", near);
        } else giants.guide(at, "blue", x, near);
      } else if (giant.state === "rests" && giant.bed !== undefined) {
        const x = clamp(1.9 * (giant.bed - you.x) / view.wide, -.91, .91);
        // Where the rules time the rings, let them time the repeats too.
        if (truth.songs) {
          if (events.some(e => e.kind === "giant" && e.state === "rests")) giants.sing(at, giant.of, x, true);
          giants.guide(at, giant.of, x, 1);
        } else giants.guide(at, giant.of, x);
      }
      giants.step(at);
      small.step(at, truth, pan);
      bed.play(at, level, mood(at));
    }
    if (reveal >= 0 && phase === "pulling") {
      // Only the opening stretches. The first colour still appears at 0.2 s.
      const elapsed = at - reveal, stretch = lasts(form);
      if (note < chord.length && elapsed >= .2 + stretch * (when[note]! - .2)) open(at);
      if (!hasBeats && elapsed >= .2 + 1.45 * stretch) opened(at, form);
    }
  }

  function rest(at: number) {
    band.clear(at);
    small.clear();
    shelf.clear();
    giants.clear();
    inside = false;
    bellyLeft = 0;
    throat = 1;
    eating.clear();
    holding = false;
    wind = stretch = undefined;
    spray = answer = hunter = nextJet = 0;
    bed.begin(at);
    reveal = -1;
  }
  return { hear, rest, get most() { return band.most; }, get mostMeals() { return band.mostMeals; } };
}
