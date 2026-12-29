import type { Sea } from "../contract.ts";

/** Warm water at noon. Still empty but for beans. */
export const coralGarden = (seed: number): Sea => ({
  id: "coral-garden", name: "Coral Garden", seed, tall: 90,
  lives: [
    { kind: "bean", sizes: [0.3, 0.6], shoal: [5, 9], often: 5 },
    { kind: "fish", sizes: [0.6, 6], shoal: [1, 4], often: 4 },
  ],
  giant: { kind: "fish", width: 12 },
  look: {
    water: [[1.0, 0.86, 0.80], [0.98, 0.60, 0.62], [0.62, 0.30, 0.55]],
    ground: [1.0, 0.80, 0.72],
    light: [1.0, 0.97, 0.86],
    juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
  },
});
