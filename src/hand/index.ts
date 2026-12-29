import type { Truth, Wish } from "../contract.ts";
import { clamp, ease, smooth } from "../core.ts";

const HAND = {
  /** Nearer than this to the pointer it rests, in your widths, and so much farther, as a part of the shorter side of the picture, it swims with all its might. */
  rests: 0.3, all: 0.2,
  /** A pointer that trembles by less than so many points of the page does not count, and seconds over which it is smoothed. */
  tremble: 9, smooth: 0.03,
  /** Whoever asks for something quite different all at once gets so much more for a moment. */
  flick: 0.35, fades: 0.28, sudden: 0.9,
  /** A finger pushes: so many points of the page until it counts, and until it is all. */
  least: 5, most: 46,
} as const;
const KEYS: Record<string, readonly [number, number]> = { ArrowRight: [1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowDown: [0, -1], KeyS: [0, -1], ArrowUp: [0, 1], KeyW: [0, 1] };

/** Turns what a mouse, a finger or keys do into a wish. A mouse shows a place, a finger pushes, wherever it lies. */
export function createHand() {
  let used: "mouse" | "finger" | "keys" | null = null, atX = 0, atY = 0, isKnown = false, isFirst = true;
  /** Where the pointer is without its trembling. */
  let x = 0, y = 0, flick = 0, slowX = 0, slowY = 0;
  /** All that is held just now to dash: the button of a mouse, keys, a second finger. */
  const holds = new Set<string | number>();
  const finger = { isDown: false, id: 0, x: 0, y: 0, middleX: 0, middleY: 0 }, down = new Set<string>();
  function wanted(dt: number, truth: Truth, toSea: (x: number, y: number, truth: Truth) => readonly [number, number]): Wish | null {
    if (used === "keys") {
      let sumX = 0, sumY = 0;
      for (const code of down) (sumX += KEYS[code]![0]), (sumY += KEYS[code]![1]);
      const far = Math.hypot(sumX, sumY);
      return far ? { x: sumX / far, y: sumY / far } : null;
    }
    if (used === "finger") {
      if (!finger.isDown) return null;
      const dx = finger.x - finger.middleX, dy = finger.middleY - finger.y, far = Math.hypot(dx, dy);
      if (far < HAND.least) return null;
      const much = smooth(0, HAND.most, far) / far;
      return { x: dx * much, y: dy * much };
    }
    if (!isKnown) return null;
    // As if the pointer pulled it on a short string: trembling does not move it.
    const offX = atX - x, offY = atY - y, long = Math.hypot(offX, offY), part = isFirst ? 1 : ease(dt, HAND.smooth) * Math.max(0, 1 - HAND.tremble / (long || 1));
    (x += offX * part), (y += offY * part), (isFirst = false);
    const { you } = truth, [seaX, seaY] = toSea(x, y, truth), toX = seaX - you.x, toY = seaY - you.y, far = Math.hypot(toX, toY), much = clamp((far - HAND.rests * you.width) / (HAND.all * Math.min(truth.view.wide, truth.view.tall)));
    // Where the pointer is it stops, and does not glide past.
    return much > 0 ? { x: (toX / far) * Math.sqrt(much), y: (toY / far) * Math.sqrt(much) } : { x: 0, y: 0 };
  }
  return {
    mouse(toX: number, toY: number): void { (used = "mouse"), (atX = toX), (atY = toY), (isKnown = true); },
    /** The first finger steers, any other one dashes, and so does one on the button for that. Tells whether this one has just begun to steer. */
    touch(kind: "down" | "move" | "up", toX: number, toY: number, id = 0, isButton = false): boolean {
      if (kind === "up") holds.delete(id);
      if (kind === "down" && (isButton || (finger.isDown && finger.id !== id))) return holds.add(id), false;
      if (kind !== "down" && finger.id !== id) return false;
      if (kind === "down") Object.assign(finger, { isDown: true, id, x: toX, y: toY, middleX: toX, middleY: toY }), (used = "finger");
      if (kind === "up") return (finger.isDown = false);
      if (!finger.isDown) return false;
      (finger.x = toX), (finger.y = toY);
      // The middle comes along, so that the way back is always short.
      const dx = toX - finger.middleX, dy = toY - finger.middleY, far = Math.hypot(dx, dy);
      if (far > HAND.most) (finger.middleX += dx * (1 - HAND.most / far)), (finger.middleY += dy * (1 - HAND.most / far));
      return kind === "down";
    },
    hold(what: string, isDown: boolean): void { isDown ? holds.add(what) : holds.delete(what); },
    /** Whether the key means something here. */
    key(code: string, isDown: boolean): boolean {
      if (code === "Space" || code.startsWith("Shift")) return this.hold(code, isDown), true;
      if (!KEYS[code]) return false;
      isDown ? (down.add(code), (used = "keys")) : down.delete(code);
      return true;
    },
    drop(): void { down.clear(), holds.clear(), (finger.isDown = false); },
    wish(dt: number, truth: Truth, toSea: (x: number, y: number, truth: Truth) => readonly [number, number]): Wish | null {
      const wish = wanted(dt, truth, toSea), toX = wish?.x ?? 0, toY = wish?.y ?? 0, part = ease(dt, 0.12);
      flick *= 1 - ease(dt, HAND.fades);
      if (flick < 0.1 && Math.hypot(toX, toY) > 0.75 && Math.hypot(toX - slowX, toY - slowY) > HAND.sudden) flick = 1;
      slowX += (toX - slowX) * part, slowY += (toY - slowY) * part;
      const dash = holds.size > 0;
      return wish || dash ? { x: toX * (1 + HAND.flick * flick), y: toY * (1 + HAND.flick * flick), ...(dash && { dash }) } : null;
    },
  };
}
export type Hand = ReturnType<typeof createHand>;
