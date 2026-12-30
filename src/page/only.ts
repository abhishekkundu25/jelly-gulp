import type { GameEvent, Truth } from "../contract.ts";
import { grovesIn } from "../seas/ground.ts";
import { solidsIn } from "../seas/stands.ts";

/** What only one level has: what to do with it is said the first time that it is near, until one has done it. */
export interface Only { readonly id: string; readonly text: string; /** One may be there by chance: that counts only once it has been said. */ readonly isPlace?: boolean; isNear(truth: Truth): boolean; isDone(truth: Truth, events: readonly GameEvent[]): boolean }
/** Whether a room of the wreck is so many of your widths away, or you are in it. */
const cabinAt = (truth: Truth, far: number): boolean => { const { you } = truth; return solidsIn(truth, you.x - 20, you.x + 20).some(({ kind, x, long, under }) => kind === "cabin" && long > 1 && you.y < under && Math.abs(x - you.x) < long + far * you.width); };
/** Whether one of a kind is that near in the picture, or one that hunts. */
const sees = ({ creatures, you, view }: Truth, kind: string, far: number, hunts = false): boolean => creatures.some((one) => one.kind === kind && (!hunts || one.fit !== "food") && Math.hypot(one.x - you.x, one.y - you.y) < far * you.width && Math.abs(one.x - view.x) < 0.45 * view.wide);
/** Whether a wall with caves is so many of your widths away, or you are in it. */
const wallAt = (truth: Truth, far: number): boolean => { const { you } = truth; return solidsIn(truth, you.x - 16, you.x + 16).some(({ kind, x, long }) => kind === "wall" && Math.abs(x - you.x) < long + far * you.width); };
/** How many of a great shoal are that near to you, in your widths. */
const among = ({ creatures, you, sea }: Truth, far: number): number => { const kinds = new Set(sea.places.flatMap(({ lives }) => lives.filter(({ habit }) => habit === "swarms").map(({ kind }) => kind))); return kinds.size ? creatures.filter(({ kind, x, y }) => kinds.has(kind) && Math.hypot(x - you.x, y - you.y) < far * you.width).length : 0; };

export const ONLY: readonly Only[] = [
  { id: "hide", isPlace: true, text: "Hide between the stems", isNear: (truth) => grovesIn(truth, truth.you.x - 7 * truth.you.width, truth.you.x + 7 * truth.you.width).length > 0, isDone: ({ shade, sea, place }) => shade > 0.7 && !!sea.places[place]!.ground.groves },
  { id: "lift", text: "Ride the bubbles up", isNear: ({ springs = [], you }) => springs.some(({ x }) => Math.abs(x - you.x) < 7 * you.width), isDone: (_, events) => events.some(({ kind }) => kind === "leap") },
  { id: "ice", text: "Rush up: the ice breaks", isNear: ({ creatures, you, view, cracks }) => !!cracks && creatures.some(({ kind, x, y }) => kind === "snowfin" && y > you.y + 0.6 * you.width && y > view.y + 0.3 * view.tall && Math.abs(x - you.x) < 5 * you.width), isDone: ({ cracks }) => !!cracks && [...cracks.values()].some((much) => much >= 1) },
  { id: "swarm", isPlace: true, text: "Hide in the shoal: swim calmly", isNear: (truth) => among(truth, 9) > 14 && among(truth, 4) < 8, isDone: (truth) => among(truth, 4) > 14 },
  { id: "room", isPlace: true, text: "Slip in through a window", isNear: (truth) => cabinAt(truth, 6) && !cabinAt(truth, 0), isDone: (truth) => cabinAt(truth, 0) },
  { id: "lure", text: "One light hangs on a rod: leave it", isNear: (truth) => sees(truth, "angler", 8, true), isDone: () => false },
  { id: "ride", text: "Let the current carry you", isNear: ({ currents = [], carried = 0 }) => currents.length > 0 && carried > 0.15, isDone: ({ carried = 0 }) => carried > 0.8 },
  { id: "ship", text: "Snap the ship from below", isNear: (truth) => sees(truth, "ship", 9), isDone: (_, events) => events.some((event) => event.kind === "gulp" && event.of === "ship") },
  { id: "cave", isPlace: true, text: "Caves are safe: slip in", isNear: (truth) => wallAt(truth, 5), isDone: (truth) => wallAt(truth, 0) },
];
