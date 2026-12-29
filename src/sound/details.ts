import type { GameEvent, Truth } from "../contract.ts";
import { clamp, dice, smooth } from "../core.ts";
import type { voices } from "./voices.ts";

export type Detail =
  | { kind: "bait"; id: number; x: number; y: number }
  | { kind: "ride"; state: "begins" | "ends"; x: number; y: number }
  | { kind: "arm"; state: "comes" | "winds" | "reaches" | "misses" | "bitten" | "holds" | "ends"; x?: number }
  | { kind: "ice"; state: "slide" | "crack" | "off"; x: number }
  | { kind: "light"; of: string; x: number }
  | { kind: "hint" }
  | { kind: "sip"; lost?: boolean; x: number };

export function details({ tone, noise, plop, release }: ReturnType<typeof voices>, pitch: (n: number) => number) {
  const random = dice(670), spread = new Set<number>();
  let lure: ReturnType<typeof tone>[] = [];
  let current = 0;
  let sliding = false, nextSlide = 0, nextBubble = 0, check = 0;
  let beam = 0, glints = 0, ribbon = false, lightX = 0;
  let recovered = 0, lastPearl = -1, nextHint = 0;

  function cue(at: number, e: Detail | Extract<GameEvent, { kind: "spat" }>, x: number) {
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
      case "arm":
        if (e.state === "winds") {
          tone(at, x, 94, .23, .53, .36, 61, .29);
          noise(at, x, 160, 560, .18, .42, .21);
        } else if (e.state === "reaches") {
          noise(at, x, 440, 1460, .38, .076, .17);
          tone(at, x, 83, .18, .071, .19, 196, .061);
        } else if (e.state === "misses") {
          noise(at, x, 790, 180, .24, .17, .24);
        } else if (e.state === "bitten") {
          plop(at, x, .78, .49);
          tone(at + .061, x, pitch(3), .18, .089, .32, pitch(0), .057);
        }
        break;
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
        tone(at + .13, -.36, pitch(5), .135, .011, .19, pitch(8), .036);
        tone(at + .28, .39, pitch(3), .101, .021, .29);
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

  function step(at: number, { you, tall, springs, creatures, view, carried = 0 }: Pick<Truth, "you" | "tall" | "springs" | "creatures" | "view"> & { carried?: number }, pan: (x: number) => number) {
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
    lure = [];
    current = 0;
    sliding = false;
    glints = recovered = nextBubble = check = nextHint = 0;
  }
  return { cue, step, clear };
}
