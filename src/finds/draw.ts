import type { Colour, Truth, View } from "../contract.ts";
import { smooth } from "../core.ts";
import { SIGNS, type Drawn, type Patch, type Shown } from "../looks/draw.ts";
import { lookOf } from "../looks/shapes.ts";
import { FEAST, type Piece, type Shine } from "./find.ts";
import { SPRINKLES } from "./sweets.ts";
import type { Now } from "./watch.ts";

const CLEAR: Colour = [0.95, 0.98, 1], WARM: Colour = [1.0, 0.90, 0.72], MANY = 26;
/** One piece as it is drawn, beside the middle of the view. */
export function drawn({ kind, x, y, width, pitch = 0, roll = 1, bend = 0, beat = 0, tall = 0, isFirm = false, dye = CLEAR, heart, gold = 0 }: Piece, view: Pick<View, "x" | "y">): Drawn {
  return { ...SIGNS.none, kind: lookOf(kind), x: x - view.x, y: y - view.y, width: Math.max(1e-3, width), heading: isFirm ? 0 : roll >= 0 ? pitch : Math.PI - pitch, ...(isFirm && { tumbled: pitch }), roll, bend, beat, dye, far: tall, gold, seed: isFirm ? -1 : 0.37, ...(heart && { heart }) };
}
export const lit = ({ x, y, size, much, light = WARM }: Shine, view: Pick<View, "x" | "y">): Patch => ({ x: x - view.x, y: y - view.y, wide: size, high: size, way: 0, light, much: Math.max(0, much) });

/** Sprinkles that open around you like a flower, and sink slowly. */
function* feast({ you, dark }: Truth, since: number): Generator<Piece> {
  const t = since / FEAST, opens = 1 - (1 - Math.min(1, 1.6 * t)) ** 3, w = you.width;
  for (let i = 0; i < MANY; i++) {
    const own = (0.618 * i) % 1, a = 2.4 * i + 0.9 * t, r = w * (0.9 + 1.7 * own) * opens;
    yield { kind: dark ? "sparkle" : "sprinkle", x: you.x + r * Math.cos(a), y: you.y + 0.85 * r * Math.sin(a) + w * (0.5 * opens - 1.1 * t * t), width: w * (0.075 + 0.055 * ((0.37 * i) % 1)) * smooth(0, 0.08, t) * smooth(1, 0.62, t), isFirm: true, dye: SPRINKLES[i % SPRINKLES.length]! };
  }
}
/** The one that is about just now, among all that swims here. */
export function shownOf({ play, since }: Now, truth: Truth, time: number): Partial<Shown> {
  const { view, you } = truth, all: Drawn[] = [], self: Drawn[] = [], patches = (play.shines?.(time, since) ?? []).map((one) => lit(one, view));
  for (const one of play.pieces(time, since)) (one.isBefore ? self : all).push(drawn(one, view));
  if (since >= 0) {
    for (const one of feast(truth, since)) (one.y < you.y ? self : all).push(drawn(one, view));
    // One warm light that comes and goes as slowly as a breath.
    patches.push(lit({ x: you.x, y: you.y, size: 5 * you.width, much: 0.40 * Math.sin(Math.PI * Math.min(1, since / FEAST)) ** 2 }, view));
  }
  return { all, self, flashes: { patches, still: 0 } };
}
