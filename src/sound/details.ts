import type { GameEvent, Truth } from "../contract.ts";
import { clamp, dice, smooth } from "../core.ts";
import type { voices } from "./voices.ts";

type Detail = Extract<GameEvent, { kind: "bait" | "ride" | "arm" | "ice" | "light" | "hint" | "sip" | "spat" }>;

export function details({ tone, noise, plop, release }: ReturnType<typeof voices>, pitch: (n: number) => number) {
  const random = dice(670), spread = new Set<number>();
  let lure: ReturnType<typeof tone>[] = [];
  let current = 0;
  let coil: ReturnType<typeof tone>;
  let sliding = false, nextSlide = 0, nextBubble = 0, check = 0;
  let beam = 0, glints = 0, ribbon = false, lightX = 0;
  let spilled = 0, spillX = 0;
  let recovered = 0, lastPearl = -1, nextHint = 0;

  function cue(at: number, e: Detail, x: number) {
    switch (e.kind) {
      case "bait":
        for (const note of lure) if (note && note.end > at) release(note, at, .026);
        lure = [];
        tone(at, x, pitch(0) / 2, .19, .047, .23, pitch(5), .061);
        noise(at, x, 140, 490, .31, .39, .14);
        break;
      case "ride":
        if (e.state === "begins") {
          current = at;
          tone(at, x, pitch(3) / 2, .085, .24, .34, pitch(0) / 2, .16);
        } else {
          tone(at, x, pitch(0) / 2, .055, .16, .29, pitch(3) / 2, .14);
        }
        break;
      case "arm": {
        if (coil && coil.end > at) release(coil, at, .06);
        coil = undefined;
        switch (e.state) {
          case "comes": {
            const glide = tone(at, x, 69, .162, .68, .44, 125, .51);
            glide?.pan.pan.setValueAtTime(x, at).linearRampToValueAtTime(.54 * x, at + 1.3);
            noise(at, x, 370, 155, .184, .61, .39);
            break;
          }
          case "winds":
            coil = tone(at, x, 72, .203, 1.04, 2.1);
            noise(at, x, 145, 650, .21, .98, .32);
            break;
          case "reaches":
            noise(at, x, 360, 1620, .44, .087, .174);
            tone(at, x, 83, .18, .071, .19, 196, .061);
            break;
          case "misses": {
            const slap = tone(at, x, 183, .266, .008, .149);
            slap?.source.frequency.setValueCurveAtTime(Float32Array.of(183, 79, 95, 123, 87, 79, 93, 87), at, .24);
            noise(at, x, 1090, 180, .37, .006, .082);
            break;
          }
          case "bitten": {
            // The tip's ordinary gulp supplies the wet centre. The five
            // bites report four down to zero remaining, even after a retry.
            const hz = pitch(7 - e.left);
            noise(at, x, 2540, 720, .39, .003, .032);
            noise(at + .026, -.56 * x, 620, 1880, .28, .041, .105);
            tone(at + .039, x, hz, .144, .061, .29, hz * .89, .024);
            break;
          }
          case "holds":
            plop(at, x, .65, .27);
            tone(at, x, 65, .14, .41, .21, 153, .26);
            break;
          case "ends":
            for (const side of [-1, 1]) {
              const start = at + (side + 1) * .16;
              tone(start, side * .73, pitch(side + 1) / 2, .12, .14, .55, pitch(4), .16);
              noise(start, side * .73, 770, 145, .19, .19, .31);
            }
            break;
        }
        break;
      }
      case "hint":
        if (at >= nextHint) {
          tone(at, 0, pitch(6), .06, .044, .135, pitch(5), .028);
          nextHint = at + 1.5;
        }
        break;
      case "ice":
        sliding = e.state === "slide";
        if (e.state === "crack") {
          noise(at, x, 2800, 390, .51, .003, .056);
          tone(at, x, pitch(5), .17, .004, .14, pitch(12), .013);
          tone(at + .072, -x, pitch(9), .09, .007, .33, pitch(11), .018);
        } else if (sliding) {
          nextSlide = at;
          tone(at, x, pitch(8), .077, .14, .27, pitch(4), .11);
        }
        break;
      case "light":
        if (e.of === "angler") {
          lure = [
            tone(at, x, pitch(6), .115, .14, .24, pitch(8), .08),
            tone(at + .33, x, pitch(6) * 1.01, .088, .11, .27),
          ];
        } else {
          ribbon = e.of === "ribbon";
          lightX = x;
          beam = at;
          glints = ribbon ? 6 : 3;
        }
        break;
      case "spat":
        recovered = 0;
        // The lost pearl falls in pitch. Each drop picked up afterwards
        // answers one step higher.
        tone(at + .19, x, pitch(5), e.pearls ? .097 : .068, .009, .133, pitch(8), .059);
        spillX = x;
        spilled = e.pearls ? at + .29 : 0;
        break;
      case "sip":
        plop(at, x, 1.28 + .3 * random(), .108);
        if (e.lost) {
          if (at - lastPearl > 1.4) recovered = 0;
          lastPearl = at;
          tone(at, x, pitch(3 + Math.min(6, recovered++)), .091, .026, .136);
        }
        break;
    }
  }

  function step(at: number, { you, tall, springs, creatures, view, carried = 0 }: Truth, pan: (x: number) => number) {
    if (spilled && at >= spilled) {
      plop(at, spillX - .21, 1.66 + .17 * random(), .091);
      plop(at + .13 + .06 * random(), spillX + .19, 1.32 + .14 * random(), .072);
      spilled = 0;
    }
    // Follow the visible curl through feints and longer second chances.
    if (coil) {
      const arm = creatures.find(c => c.kind === "arm" && c.mood === "winds");
      if (arm) {
        const p = arm.part;
        coil.source.frequency.setTargetAtTime(72 + 115 * p + 11 * Math.sin(15 * p), at, .052);
      } else if (at > coil.at) {
        if (coil.end > at) release(coil, at, .093);
        coil = undefined;
      }
    }
    if (at >= current && carried > .19) {
      const x = .63 * Math.sin(at * 1.44);
      noise(at, x, 215 + 130 * random(), 310 + 510 * carried, .18 * carried, .34, .35);
      current = at + .34 + .19 * random();
    }
    if (glints && at >= beam) {
      const n = (ribbon ? 6 : 3) - glints--;
      tone(at, lightX * (1 - .13 * n), pitch((ribbon ? 4 : 6) + n), .075, .021, .126);
      beam = at + (ribbon ? .094 : .06);
    }
    if (sliding && at >= nextSlide) {
      noise(at, pan(you.x), 1070, 1650 + 720 * random(), .11 + .07 * clamp(you.speed / 8), .086, .103);
      nextSlide = at + .137;
    }
    if (springs?.length && at >= nextBubble && you.y <= tall) {
      nextBubble = at + .08;
      for (const { x, wide, blows, isJet } of springs) {
        const lift = blows * smooth(1.25, .55, Math.abs(you.x - x) / (.5 * wide + .25 * you.width));
        if (lift < .1) continue;
        const rate = .88 + 1.1 * clamp(you.y / tall) + random() * .26;
        plop(at, pan(x) + .41 * (random() - .5), rate, lift * (isJet ? .22 : .139));
        nextBubble = at + (isJet ? .074 : .147) + random() * .079;
        break;
      }
    }
    // A hood can open when we drift close, even without a rush.
    if (at < check) return;
    check = at + .089;
    for (const c of creatures) {
      if (c.blown === undefined || c.kind === "puffer") continue;
      if (c.blown < .1) spread.delete(c.id);
      if (c.blown < .24 || spread.has(c.id) || Math.abs(c.x - view.x) > view.wide * .56 || Math.abs(c.y - view.y) > view.tall * .56) continue;
      spread.add(c.id);
      const x = pan(c.x), hood = c.kind === "seal" || c.kind === "newt";
      noise(at, x, hood ? 180 : 430, hood ? 610 : 1320, .22, .18, .133);
      tone(at, x, hood ? 171 : 138, .14, .21, .17, hood ? 89 : 239, .13);
      break;
    }
  }

  function clear() {
    spread.clear();
    coil = undefined;
    lure = [];
    current = 0;
    sliding = false;
    glints = spilled = recovered = nextBubble = check = nextHint = 0;
  }
  return { cue, step, clear };
}
