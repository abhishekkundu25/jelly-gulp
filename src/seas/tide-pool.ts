import type { Sea } from "../contract.ts";

/** Morning light through shallow water, and bubbles. */
export const tidePool = (seed: number): Sea => ({
  id: "tide-pool", name: "Tide Pool", seed, tall: 115,
  lives: [
    { kind: "bean", sizes: [0.05, 1.6], shoal: [5, 8], often: 5, flees: 0.25 },
    { kind: "shrimp", sizes: [0.4, 3.2], shoal: [4, 6], often: 3, flees: 0.7 },
    { kind: "gummy", sizes: [0.7, 12], shoal: [3, 5], often: 3, flees: 0.5 },
    { kind: "shark", sizes: [1.2, 16], shoal: [1, 1], often: 1, hunts: true },
  ],
  giant: { kind: "whale", width: 12 },
  look: {
    water: [[0.75, 0.97, 0.94], [0.38, 0.83, 0.86], [0.12, 0.55, 0.68]],
    ground: [0.98, 0.86, 0.68],
    light: [1.0, 0.97, 0.86],
    juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
  },
});
