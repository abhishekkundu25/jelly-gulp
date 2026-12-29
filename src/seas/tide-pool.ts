import type { Sea } from "../contract.ts";

/** Morning light through shallow water, and bubbles. */
export const tidePool = (seed: number): Sea => ({
  id: "tide-pool", name: "Tide Pool", seed, tall: 115,
  // As wide as you are when it begins: 1. As wide as you are when the giant fits: almost 3.
  lives: [
    { kind: "bean", sizes: [0.48, 0.54], shoal: [4, 6], often: 4, flees: 0.25 },
    { kind: "shrimp", sizes: [0.70, 0.77], shoal: [3, 5], often: 3, flees: 0.6 },
    { kind: "gummy", sizes: [1.12, 1.22], shoal: [2, 4], often: 3, flees: 0.45 },
    { kind: "eel", sizes: [1.50, 1.60], shoal: [1, 1], often: 1, half: 2.7 },
    { kind: "shark", sizes: [1.85, 1.97], shoal: [1, 2], often: 2, hunts: true, flees: 0.3, half: 1.45 },
    // A stand-in, until there is one of its own for here.
    { kind: "croc", sizes: [3.4, 3.6], shoal: [1, 1], often: 2, hunts: true, half: 2.3 },
  ],
  giant: { kind: "whale", width: 5 },
  look: {
    water: [[0.58, 0.91, 0.86], [0.25, 0.73, 0.78], [0.09, 0.50, 0.62]],
    ground: [1.00, 0.92, 0.78],
    light: [1.0, 1.0, 0.92],
    hills: [[1.00, 0.44, 0.68], [0.50, 0.90, 0.60], [0.60, 0.53, 1.00], [0.36, 0.78, 1.00]],
    sky: [[1.00, 0.95, 0.84], [0.66, 0.90, 0.94], [0.37, 0.72, 0.92]],
    clouds: [[1.00, 0.98, 0.94], [0.79, 0.86, 0.95]],
    fizz: 0, terraces: 0,
    weed: [[0.36, 0.84, 0.52], [0.62, 0.92, 0.28]],
    juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
  },
});
