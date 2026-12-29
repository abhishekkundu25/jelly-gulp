import { FAR, FRY, SIDE, type Look, type Part } from "./forms.ts";

const PI = Math.PI;
/** The lights of the other great forms. */
const ROSE = { skin: [0.99, 0.965, 0.95], fins: [255, 128, 172], rims: [255, 214, 150], shines: 0.75, shimmer: [1, 0.76, 0.40, 1], traits: [0, 0, 0, 0], full: 1.06 } as const;
const PEARL = { skin: [0.93, 0.965, 1.0], fins: [140, 180, 255], rims: [250, 250, 255], shines: 0.6, shimmer: [0.80, 0.90, 1.0, 0.9], traits: [0, 0, 0.5, 0], full: 1.16 } as const;
const NIGHT = { skin: [0.95, 0.94, 1.0], fins: [150, 96, 255], rims: [255, 214, 128], shines: 0.85, shimmer: [1, 0.78, 0.30, 1], traits: [0, 0, 0, 0], full: 1.20 } as const;
const HORN = { at: [0.74, 0.34, 0], way: 0.80, long: 0.50, wide: 0.115, twist: 1 } as const;
const CURL = { at: [0.50, 0.42, 0], way: 1.25, long: 1.25, wide: 0.105, curl: 5.2 } as const;
/** The veil: two long halves that part. */
const veil = (x: number, up: number, low: number, spread = 0.80): Part[] => [{ at: [x, 0.02, -0.01], way: 2.42, long: up, spread, foot: 0.04, curl: 0.34, tongues: 3, wave: 0.12, rays: 8, full: 2.2, rows: 48, steps: 18 }, { at: [x, -0.02, 0.01], way: -2.50, long: low, spread, foot: 0.04, curl: -0.22, tongues: 3, wave: 0.12, rays: 8, full: 2.2, rows: 48, steps: 18 }];
/** Ribbons that flow apart. */
const ribbons = (x: number, long: number, wide: number): Part[] => ([[2.15, 0.82, 0.62], [2.72, 1, 0.22], [-2.80, 1.06, -0.12], [-2.22, 0.88, -0.55]] as const).map(([way, much, curl], i): Part => ({ at: [x, 0.03 - 0.02 * i, -0.02 + 0.01 * i], way, long: long * much, spread: wide, foot: 0.03, curl, wave: 0.26, rays: 3, full: 2.0, rows: 30, steps: 26 }));

/** What you become after the first one, in the order in which it comes. It is loaded while the first sea is played. */
export const LATER: readonly Look[] = [
  { ...FRY, shimmer: [1, 0.78, 0.32, 1], rims: [255, 206, 104], shines: 0.55, name: "Long Fins", high: 1.0, long: 0.56, eyes: 1.06,
    tail: [{ at: [-0.77, 0, 0], way: PI, long: 1.55, spread: 1.55, foot: 0.045, notch: 0.60, wave: 0.16, rays: 11, full: 3, rows: 48, steps: 14 }],
    back: [{ at: [-0.04, 0.27, 0], way: 2.08, long: 1.08, spread: 0.62, foot: 0.32, curl: 0.62, wave: 0.08, rays: 9, rows: 36, steps: 12 }], belly: [{ at: [-0.34, -0.22, 0], way: -2.42, long: 0.74, spread: 0.55, foot: 0.13, curl: -0.5 }],
    far: [{ ...FAR, long: 0.46 }, { at: [0.86, -0.30, -0.12], way: -0.95, long: 0.40, spread: 0.10, foot: 0.022, curl: -0.95, wave: 0, rays: 1 }], near: [{ ...SIDE, long: 0.92, spread: 0.85, curl: -0.40 }, { at: [0.82, -0.33, 0.16], way: -1.05, long: 0.46, spread: 0.10, foot: 0.022, curl: -0.95, wave: 0, rays: 1 }] },
  { ...FRY, shimmer: [1, 0.80, 0.36, 0.9], rims: [255, 220, 150], shines: 0.45, name: "Curl", high: 1.0, long: 0.58, eyes: 1.0,
    tail: [{ at: [-0.79, 0, 0], way: PI, long: 0.90, spread: 2.0, foot: 0.045, notch: 0.44, wave: 0.10, rays: 11, full: 3, rows: 48, steps: 14 }],
    horns: [CURL], back: [{ at: [-0.20, 0.27, 0], way: 2.2, long: 0.48, spread: 0.62, foot: 0.20, curl: 0.45, rays: 6, rows: 32, steps: 12 }], belly: [{ at: [-0.36, -0.22, 0], way: -2.45, long: 0.44, spread: 0.6, foot: 0.12, curl: -0.4 }],
    far: [{ ...FAR, long: 0.44 }], near: [{ ...SIDE, long: 0.56 }] },
  { ...FRY, shimmer: [1, 0.80, 0.36, 0.9], rims: [255, 220, 150], shines: 0.45, traits: [1, 0, 0, 0], name: "Shield", high: 1.03, long: 0.60, eyes: 0.96,
    tail: [{ at: [-0.81, 0, 0], way: PI, long: 0.86, spread: 2.1, foot: 0.05, notch: 0.36, wave: 0.08, rays: 11, full: 3, rows: 48, steps: 14 }],
    horns: [{ ...CURL, at: [0.62, 0.38, 0], long: 0.95, wide: 0.09 }], back: [{ at: [-0.26, 0.27, 0], way: 2.2, long: 0.56, spread: 0.62, foot: 0.22, curl: 0.45, rays: 6, rows: 32, steps: 12 }], belly: [{ at: [-0.36, -0.22, 0], way: -2.45, long: 0.44, spread: 0.6, foot: 0.12, curl: -0.4 }],
    far: [{ ...FAR, long: 0.46 }], near: [{ ...SIDE, long: 0.58 }] },
  { ...ROSE, name: "Veil", high: 0.94, long: 0.92, eyes: 0.96,
    tail: veil(-1.13, 1.35, 1.60),
    back: [{ at: [-0.02, 0.30, 0], way: 1.92, long: 0.92, spread: 0.62, foot: 0.40, curl: 0.75, wave: 0.07, rays: 12, full: 3.2, tongues: 5, lean: -0.20, rows: 64, steps: 14 }], belly: [{ at: [-0.36, -0.22, 0], way: -2.2, long: 0.86, spread: 0.55, foot: 0.24, curl: -0.65, tongues: 3, rays: 8, wave: 0.06, rows: 40, steps: 12 }],
    far: [{ ...FAR, long: 0.70, spread: 0.6, curl: -0.4 }], near: [{ ...SIDE, long: 0.86, spread: 0.75, curl: -0.45 }] },
  { ...ROSE, name: "Sugar Horn", high: 0.94, long: 0.96, eyes: 0.94,
    tail: veil(-1.17, 1.35, 1.60),
    back: [{ at: [-0.10, 0.30, 0], way: 2.0, long: 0.80, spread: 0.62, foot: 0.36, curl: 0.75, wave: 0.07, rays: 12, full: 3.2, tongues: 5, lean: -0.20, rows: 64, steps: 14 }], belly: [{ at: [-0.36, -0.22, 0], way: -2.2, long: 0.86, spread: 0.55, foot: 0.24, curl: -0.65, tongues: 3, rays: 8, wave: 0.06, rows: 40, steps: 12 }],
    far: [{ ...FAR, long: 0.70, spread: 0.6, curl: -0.4 }], near: [{ ...SIDE, long: 0.86, spread: 0.75, curl: -0.45 }], horns: [HORN] },
  { ...ROSE, traits: [0, 1, 0, 0], name: "Wings", high: 0.94, long: 0.98, eyes: 0.92,
    tail: veil(-1.19, 0.95, 1.15),
    back: [{ at: [-0.52, 0.20, 0], way: 2.3, long: 0.44, spread: 0.62, foot: 0.18, curl: 0.5, rays: 6, tongues: 2 }], belly: [{ at: [-0.56, -0.16, 0], way: -2.4, long: 0.46, spread: 0.55, foot: 0.16, curl: -0.5, rays: 5 }],
    far: [{ at: [0.16, 0.16, -0.30], way: 1.72, long: 1.60, spread: 0.46, foot: 0.32, curl: 0.95, out: -0.2, rays: 9, full: 2.0, rows: 48, steps: 16 }], near: [{ at: [0.16, -0.14, 0.36], way: -1.75, long: 1.65, spread: 0.46, foot: 0.30, curl: -0.95, out: 0.2, rays: 9, full: 2.0, rows: 48, steps: 16 }], horns: [HORN] },
  { ...PEARL, name: "Moon", high: 1.30, long: 1.00, eyes: 0.86,
    tail: veil(-1.20, 2.15, 2.40, 1.0), back: [{ at: [-0.30, 0.52, 0], way: 1.78, long: 1.75, spread: 0.42, foot: 0.34, curl: 0.62, rays: 9, full: 2.4, wave: 0.05, rows: 44, steps: 18 }, { at: [0.24, 0.56, 0], way: 1.75, long: 0.60, spread: 0.95, foot: 0.44, curl: 0.55, tongues: 6, rays: 10, full: 5, lean: 0.1, wave: 0.03, rows: 72, steps: 11 }], belly: [{ at: [-0.30, -0.52, 0], way: -1.78, long: 1.60, spread: 0.42, foot: 0.34, curl: -0.62, rays: 9, full: 2.4, wave: 0.05, rows: 44, steps: 18 }],
    far: [{ ...FAR, long: 0.95, spread: 0.7, curl: -0.4 }], near: [{ ...SIDE, at: [0.16, -0.14, 0.50], long: 1.10, spread: 0.9, curl: -0.45 }] },
  { ...PEARL, traits: [0, 0, 1, 0], name: "Moonlight", high: 1.36, long: 1.04, eyes: 0.84,
    tail: veil(-1.24, 2.20, 2.45, 1.0), back: [{ at: [-0.30, 0.52, 0], way: 1.78, long: 2.00, spread: 0.42, foot: 0.34, curl: 0.62, rays: 9, full: 2.4, wave: 0.05, rows: 44, steps: 18 }, { at: [0.24, 0.56, 0], way: 1.75, long: 0.60, spread: 0.95, foot: 0.44, curl: 0.55, tongues: 6, rays: 10, full: 5, lean: 0.1, wave: 0.03, rows: 72, steps: 11 }], belly: [{ at: [-0.30, -0.52, 0], way: -1.78, long: 1.85, spread: 0.42, foot: 0.34, curl: -0.62, rays: 9, full: 2.4, wave: 0.05, rows: 44, steps: 18 }],
    far: [{ ...FAR, long: 0.95, spread: 0.7, curl: -0.4 }], near: [{ ...SIDE, at: [0.16, -0.14, 0.50], long: 1.10, spread: 0.9, curl: -0.45 }] },
  { ...PEARL, traits: [0, 0, 1, 0], name: "Fluke", high: 1.34, long: 1.22, eyes: 0.80,
    tail: [{ at: [-1.42, 0.05, -0.02], way: 2.02, long: 2.30, spread: 0.62, foot: 0.08, curl: 0.95, out: -0.1, rays: 9, full: 2, rows: 48, steps: 18 }, { at: [-1.42, -0.03, 0.02], way: -2.08, long: 2.30, spread: 0.62, foot: 0.08, curl: -0.80, out: 0.1, rays: 9, full: 2, rows: 48, steps: 18 }], back: [{ at: [-0.30, 0.52, 0], way: 1.78, long: 1.85, spread: 0.42, foot: 0.34, curl: 0.62, rays: 9, full: 2.4, wave: 0.05, rows: 44, steps: 18 }, { at: [0.24, 0.56, 0], way: 1.75, long: 0.60, spread: 0.95, foot: 0.44, curl: 0.55, tongues: 6, rays: 10, full: 5, lean: 0.1, wave: 0.03, rows: 72, steps: 11 }], belly: [{ at: [-0.30, -0.52, 0], way: -1.78, long: 1.70, spread: 0.42, foot: 0.34, curl: -0.62, rays: 9, full: 2.4, wave: 0.05, rows: 44, steps: 18 }],
    far: [{ ...FAR, long: 0.95, spread: 0.7, curl: -0.4 }], near: [{ ...SIDE, at: [0.16, -0.14, 0.50], long: 1.10, spread: 0.9, curl: -0.45 }] },
  { ...NIGHT, name: "King", high: 1.1, long: 1.62, eyes: 0.7,
    tail: ribbons(-1.80, 2.5, 0.18),
    back: [{ at: [-0.22, 0.42, 0], way: 2.00, long: 1.35, spread: 0.75, foot: 0.72, curl: 0.85, wave: 0.10, rays: 14, full: 3.0, tongues: 6, lean: 0.25, rows: 72, steps: 16 }], belly: [{ at: [-0.56, -0.24, 0], way: -2.45, long: 1.25, spread: 0.22, foot: 0.05, curl: -0.4, wave: 0.18, rays: 3, rows: 30, steps: 22 }],
    far: [{ ...FAR, long: 0.95, spread: 0.45, curl: -0.4 }], near: [{ ...SIDE, long: 1.15, spread: 0.60, curl: -0.5 }] },
  { ...NIGHT, traits: [0, 0, 0, 1], name: "Lantern", high: 1.12, long: 1.66, eyes: 0.68,
    tail: ribbons(-1.84, 2.6, 0.21),
    back: [{ at: [-0.22, 0.42, 0], way: 2.00, long: 1.35, spread: 0.75, foot: 0.72, curl: 0.85, wave: 0.10, rays: 14, full: 3.0, tongues: 6, lean: 0.25, rows: 72, steps: 16 }], belly: [0.1, -0.25, -0.60].map((x, i): Part => ({ at: [x, -0.40 + 0.09 * i, 0], way: -2.1 - 0.12 * i, long: 0.95 + 0.12 * i, spread: 0.16, foot: 0.04, curl: -0.5, wave: 0.16, rays: 2, rows: 26, steps: 20 })),
    far: [{ ...FAR, long: 0.95, spread: 0.45, curl: -0.4 }], near: [{ ...SIDE, long: 1.15, spread: 0.60, curl: -0.5 }] },
  { ...NIGHT, traits: [0, 0, 0, 1], name: "Crown", high: 1.16, long: 1.72, eyes: 0.66,
    tail: ribbons(-1.90, 2.8, 0.25),
    back: [{ at: [0.52, 0.40, 0], way: 1.50, long: 0.86, spread: 1.1, foot: 0.26, curl: 0.10, tongues: 5, rays: 5, full: 6, wave: 0.02, rows: 72, steps: 12 }, { at: [-0.30, 0.34, 0], way: 2.15, long: 1.10, spread: 0.70, foot: 0.44, curl: 0.80, wave: 0.10, rays: 12, full: 3.0, tongues: 5, lean: 0.25, rows: 64, steps: 16 }], belly: [0.1, -0.25, -0.60].map((x, i): Part => ({ at: [x, -0.40 + 0.09 * i, 0], way: -2.1 - 0.12 * i, long: 0.95 + 0.12 * i, spread: 0.16, foot: 0.04, curl: -0.5, wave: 0.16, rays: 2, rows: 26, steps: 20 })),
    far: [{ ...FAR, long: 1.0, spread: 0.45, curl: -0.4 }], near: [{ ...SIDE, long: 1.2, spread: 0.60, curl: -0.5 }] },
];
