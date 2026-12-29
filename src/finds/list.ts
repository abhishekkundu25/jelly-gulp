import { loadForms } from "../looks/forms.ts";
import type { Find } from "./find.ts";

/** One of the 24, as the shelf tells of it (docs/finds.md). The words are what somebody reads who has not found it yet. */
export interface Entry {
  readonly id: string; /** From 0 on, as `Truth.depth`. */ readonly level: number; readonly name: string; readonly hint: string;
  /** It comes only where one sees the ground, or only from this place of its level on. */
  readonly isLow?: boolean; readonly from?: number; /** Only where one sees the surface. */ readonly isHigh?: boolean; /** Also at the bed of the great fish, since it lies there. */ readonly isAtBed?: boolean;
  /** Its file, once it has been made. */
  readonly load?: () => Promise<{ readonly find: Find }>;
}
export const LIST: readonly Entry[] = [
  { id: "golden-shrimp", level: 0, name: "Golden Shrimp", hint: "One of them is in a hurry.", isLow: true, load: () => import("./all/golden-shrimp.ts") },
  { id: "clams-pearl", level: 0, name: "The Clam's Pearl", hint: "It is shy. Wait.", isLow: true, load: () => import("./all/clams-pearl.ts") },
  { id: "bottle-ship", level: 1, name: "Ship in a Bottle", hint: "Knock three times.", isLow: true, load: () => import("./all/bottle-ship.ts") },
  { id: "twin", level: 1, name: "Your Twin", hint: "Who is copying you?", load: async () => (await loadForms(), import("./all/twin.ts")) },
  { id: "leaf", level: 2, name: "The Leaf that Looks", hint: "Hide, and look around.", isLow: true, load: () => import("./all/leaf.ts") },
  { id: "marble", level: 2, name: "The Lost Marble", hint: "Follow what rolls.", isLow: true, load: () => import("./all/marble.ts") },
  { id: "duck", level: 3, name: "Rubber Duck", hint: "It never dives.", isHigh: true, load: () => import("./all/duck.ts") },
  { id: "bubble-fish", level: 3, name: "The Bubble Fish", hint: "Somebody sleeps in there.", isLow: true, load: () => import("./all/bubble-fish.ts") },
  { id: "frozen-shrimp", level: 4, name: "Frozen Shrimp", hint: "Something is in the ice.", load: () => import("./all/frozen-shrimp.ts") },
  { id: "penguin", level: 4, name: "The Sugar Penguin", hint: "Slide along.", isHigh: true, load: () => import("./all/penguin.ts") },
  { id: "music-box", level: 5, name: "The Music Box", hint: "Turn it.", isLow: true, load: () => import("./all/music-box.ts") },
  { id: "captain", level: 5, name: "The Captain", hint: "Somebody still steers.", load: () => import("./all/captain.ts") },
  { id: "rainbow-flyer", level: 6, name: "Rainbow Flyer", hint: "Only in the air.", isHigh: true, load: () => import("./all/rainbow-flyer.ts") },
  { id: "balloon", level: 6, name: "The Red Balloon", hint: "Somebody let go of it.", isHigh: true, load: () => import("./all/balloon.ts") },
  { id: "fallen-star", level: 7, name: "The Fallen Star", hint: "One of them is not a fish.", isLow: true, load: () => import("./all/fallen-star.ts") },
  { id: "moon-jelly", level: 7, name: "The Moon Jelly", hint: "Be dark yourself.", load: () => import("./all/moon-jelly.ts") },
  { id: "little-whale", level: 8, name: "The Little Whale", hint: "It has lost its mother.", load: () => import("./all/little-whale.ts") },
  { id: "answer", level: 8, name: "The Answer", hint: "Listen to the end.", load: () => import("./all/answer.ts") },
  { id: "glass-ship", level: 9, name: "The Glass Ship", hint: "Look up into the sun.", isHigh: true, load: () => import("./all/glass-ship.ts") },
  { id: "party-submarine", level: 9, name: "The Party Submarine", hint: "Something is on in there.", load: () => import("./all/party-submarine.ts") },
  { id: "little-door", level: 10, name: "The Little Door", hint: "Who lives there?", load: () => import("./all/little-door.ts") },
  { id: "dragons-egg", level: 10, name: "The Dragon's Egg", hint: "Keep it warm.", load: () => import("./all/dragons-egg.ts") },
  { id: "krakens-bear", level: 11, name: "The Kraken's Bear", hint: "Even it has one.", isLow: true, from: 1, isAtBed: true, load: () => import("./all/krakens-bear.ts") },
  { id: "last-bean", level: 11, name: "The Last Bean", hint: "Somebody has come all this way with you.", load: () => import("./all/last-bean.ts") },
];
export const LEVELS = 12;
