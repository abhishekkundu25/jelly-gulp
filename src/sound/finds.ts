import type { voices } from "./voices.ts";

// Three overlapping drops in the local scale. The order follows the motion
// of the find, with a wider pause for things that open slowly or answer.
export const chords: Record<string, readonly [number, number, number]> = {
  "golden-shrimp": [3, 5, 8],
  "clams-pearl": [0, 3, 7],
  "bottle-ship": [1, 5, 8],
  twin: [6, 3, 1],
  leaf: [1, 4, 6],
  marble: [8, 5, 2],
  duck: [5, 2, 7],
  "bubble-fish": [2, 5, 9],
  "frozen-shrimp": [8, 6, 3],
  penguin: [7, 4, 2],
  "music-box": [5, 8, 10],
  captain: [3, 0, 6],
  "rainbow-flyer": [2, 6, 9],
  balloon: [1, 5, 10],
  "fallen-star": [10, 7, 3],
  "moon-jelly": [0, 4, 7],
  "little-whale": [0, 1, 5],
  answer: [6, 5, 1],
  "glass-ship": [3, 7, 9],
  "party-submarine": [4, 1, 8],
  "little-door": [3, 1, 7],
  "dragons-egg": [1, 4, 9],
  "krakens-bear": [5, 0, 4],
  "last-bean": [0, 3, 5],
};

export function finds({ tone }: ReturnType<typeof voices>, pitch: (n: number) => number) {
  let notes: readonly number[] = [], next = 0, side = 0, spacing = 0, index = 0;
  return {
    found(at: number, id: string, x: number) {
      notes = chords[id] ?? [];
      index = 0;
      side = x * .6;
      next = at;
      spacing = id === "music-box" ? .226 : id === "answer" || id === "clams-pearl" ? .29 : .098;
    },
    step(at: number) {
      if (index >= notes.length || at < next) return;
      const hz = pitch(notes[index]), x = side + (index === 1 ? -.32 : index === 2 ? .32 : 0);
      tone(at, x, hz, hz > 600 ? .049 : .065, .042, .47, hz * .977, .029);
      if (index === 0) tone(at, -x, hz * 2.008, .016, .012, .19);
      index++;
      next += spacing;
    },
    clear() { notes = []; },
  };
}
